BEGIN;
CREATE TABLE IF NOT EXISTS public.ds83_surveys (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 kind text NOT NULL CHECK (kind IN ('patient','professional')),
 subject_id text NOT NULL,
 channel text NOT NULL CHECK (channel IN ('whatsapp','email')),
 token_hash bytea NOT NULL UNIQUE,
 created_at timestamptz NOT NULL DEFAULT now(),
 created_by uuid NOT NULL,
 expires_at timestamptz NOT NULL DEFAULT (now()+interval '30 days'),
 answered_at timestamptz,
 answers jsonb
);
CREATE INDEX IF NOT EXISTS ds83_subject_idx ON public.ds83_surveys(kind,subject_id,created_at DESC);
ALTER TABLE public.ds83_surveys ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ds83_surveys FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.ds83_roster(p_kind text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT public.ds73_admin() THEN RAISE EXCEPTION 'Acceso reservado'; END IF;
 IF p_kind IS NULL OR p_kind NOT IN ('patient','professional') THEN RAISE EXCEPTION 'Tipo inválido'; END IF;
 RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('id',p->>'id','name',coalesce(nullif(p->>'name',''),nullif(btrim(concat_ws(' ',p->>'firstName',p->>'lastName')),''),'Sin nombre'),'phone',coalesce(p->>'phone',''),'email',coalesce(p->>'email',''))),'[]'::jsonb)
 FROM public.domus_app_state s CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(s.payload)='array' THEN s.payload ELSE '[]'::jsonb END) p
 WHERE s.key=CASE p_kind WHEN 'patient' THEN 'domus_patients_v2' ELSE 'domus_service_professionals_v1' END AND nullif(p->>'id','') IS NOT NULL);
END; $$;

CREATE OR REPLACE FUNCTION public.ds83_create(p_kind text,p_subject_id text,p_channel text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE t text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
BEGIN
 IF NOT public.ds73_admin() THEN RAISE EXCEPTION 'Acceso reservado'; END IF;
 IF p_subject_id IS NULL OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(public.ds83_roster(p_kind)) r WHERE r->>'id'=p_subject_id) THEN RAISE EXCEPTION 'Persona no registrada'; END IF;
 INSERT INTO public.ds83_surveys(kind,subject_id,channel,token_hash,created_by) VALUES(p_kind,p_subject_id,p_channel,sha256(convert_to(t,'UTF8')),auth.uid());
 RETURN t;
END; $$;

CREATE OR REPLACE FUNCTION public.ds83_history(p_kind text,p_subject_id text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT public.ds73_admin() THEN RAISE EXCEPTION 'Acceso reservado'; END IF;
 RETURN (SELECT coalesce(jsonb_agg(to_jsonb(r) ORDER BY r.created_at DESC),'[]'::jsonb) FROM (SELECT id,channel,created_at,expires_at,answered_at,answers FROM public.ds83_surveys WHERE kind=p_kind AND subject_id=p_subject_id) r);
END; $$;

CREATE OR REPLACE FUNCTION public.ds83_open(p_token text)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT kind FROM public.ds83_surveys WHERE length(p_token)=64 AND token_hash=sha256(convert_to(p_token,'UTF8')) AND answered_at IS NULL AND expires_at>now();
$$;

CREATE OR REPLACE FUNCTION public.ds83_submit(p_token text,p_answers jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE r public.ds83_surveys%ROWTYPE; n integer; i integer; k text;
BEGIN
 IF p_token IS NULL OR length(p_token)<>64 OR p_answers IS NULL OR jsonb_typeof(p_answers)<>'object' OR octet_length(p_answers::text)>16000 THEN RAISE EXCEPTION 'Solicitud inválida'; END IF;
 SELECT * INTO r FROM public.ds83_surveys WHERE token_hash=sha256(convert_to(p_token,'UTF8')) AND answered_at IS NULL AND expires_at>now() FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Enlace utilizado, inválido o vencido'; END IF;
 n:=CASE r.kind WHEN 'patient' THEN 4 ELSE 5 END;
 FOR i IN 1..n LOOP
  k:='q'||i;
  IF jsonb_typeof(p_answers->k) IS DISTINCT FROM 'number' OR coalesce(p_answers->>k,'') !~ '^[1-7]$' THEN RAISE EXCEPTION 'Completa las calificaciones de 1 a 7'; END IF;
 END LOOP;
 IF r.kind='patient' THEN
  IF jsonb_typeof(p_answers->'name') IS DISTINCT FROM 'string' OR length(btrim(p_answers->>'name')) NOT BETWEEN 1 AND 250 OR jsonb_typeof(p_answers->'rut') IS DISTINCT FROM 'string' OR length(btrim(p_answers->>'rut')) NOT BETWEEN 1 AND 30 OR coalesce(p_answers->>'recommend','') NOT IN ('Sí','No') THEN RAISE EXCEPTION 'Completa los antecedentes y recomendación'; END IF;
 END IF;
 IF p_answers ? 'comments' AND (jsonb_typeof(p_answers->'comments') IS DISTINCT FROM 'string' OR length(p_answers->>'comments')>3000) THEN RAISE EXCEPTION 'Comentarios inválidos'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_object_keys(p_answers) a WHERE a NOT IN ('q1','q2','q3','q4','comments') AND NOT (r.kind='patient' AND a IN ('name','rut','recommend')) AND NOT (r.kind='professional' AND a='q5')) THEN RAISE EXCEPTION 'Campo inválido'; END IF;
 UPDATE public.ds83_surveys SET answers=p_answers,answered_at=now() WHERE id=r.id;
 RETURN true;
END; $$;
REVOKE ALL ON FUNCTION public.ds83_roster(text),public.ds83_create(text,text,text),public.ds83_history(text,text),public.ds83_open(text),public.ds83_submit(text,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ds83_roster(text),public.ds83_create(text,text,text),public.ds83_history(text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ds83_open(text),public.ds83_submit(text,jsonb) TO anon,authenticated;
COMMIT;
