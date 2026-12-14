BEGIN;
ALTER TABLE public.video_meetings ADD COLUMN IF NOT EXISTS meeting_type text NOT NULL DEFAULT 'team' CHECK (meeting_type IN ('team','interview'));
CREATE OR REPLACE FUNCTION public.ds73_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM public.video_members WHERE auth_user_id=auth.uid() AND active AND role='admin');
$$;
REVOKE ALL ON FUNCTION public.ds73_admin() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ds73_admin() TO authenticated;
CREATE OR REPLACE FUNCTION public.ds73_create_meeting(p_title text,p_description text,p_starts_at timestamptz,p_duration_minutes integer,p_participant_ids text[],p_timezone text,p_meeting_type text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_id uuid; BEGIN
 IF NOT public.ds73_admin() OR p_meeting_type IS NULL OR p_meeting_type NOT IN ('team','interview') THEN RAISE EXCEPTION 'Tipo o acceso inválido'; END IF;
 v_id:=public.video_create_meeting(p_title,p_description,p_starts_at,p_duration_minutes,p_participant_ids,p_timezone);
 UPDATE public.video_meetings SET meeting_type=p_meeting_type WHERE id=v_id; RETURN v_id;
END; $$;
CREATE OR REPLACE FUNCTION public.ds73_update_meeting(p_meeting_id uuid,p_title text,p_description text,p_starts_at timestamptz,p_duration_minutes integer,p_participant_ids text[],p_timezone text,p_meeting_type text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_ok boolean; BEGIN
 IF NOT public.ds73_admin() OR p_meeting_type IS NULL OR p_meeting_type NOT IN ('team','interview') THEN RAISE EXCEPTION 'Tipo o acceso inválido'; END IF;
 IF EXISTS(SELECT 1 FROM public.video_meeting_minutes WHERE meeting_id=p_meeting_id) AND p_meeting_type='interview' THEN RAISE EXCEPTION 'Ya existe un acta; no se puede cambiar el tipo'; END IF;
 v_ok:=public.video_update_meeting(p_meeting_id,p_title,p_description,p_starts_at,p_duration_minutes,p_participant_ids,p_timezone);
 IF v_ok THEN UPDATE public.video_meetings SET meeting_type=p_meeting_type WHERE id=p_meeting_id; END IF; RETURN v_ok;
END; $$;
REVOKE ALL ON FUNCTION public.ds73_create_meeting(text,text,timestamptz,integer,text[],text,text),public.ds73_update_meeting(uuid,text,text,timestamptz,integer,text[],text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ds73_create_meeting(text,text,timestamptz,integer,text[],text,text),public.ds73_update_meeting(uuid,text,text,timestamptz,integer,text[],text,text) TO authenticated;
CREATE TABLE IF NOT EXISTS public.ds73_interviews (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), meeting_id uuid UNIQUE REFERENCES public.video_meetings(id) ON DELETE SET NULL,
 professional_id text, interview_date date NOT NULL, answers jsonb NOT NULL DEFAULT '{}'::jsonb,
 updated_at timestamptz NOT NULL DEFAULT now(), CHECK (jsonb_typeof(answers)='object')
);
CREATE INDEX IF NOT EXISTS ds73_interviews_prof_idx ON public.ds73_interviews(professional_id);
CREATE OR REPLACE FUNCTION public.ds73_validate_interview() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
DECLARE k text; v jsonb; lim integer; BEGIN
 IF NEW.meeting_id IS NOT NULL THEN
 SELECT (starts_at AT TIME ZONE timezone)::date INTO NEW.interview_date FROM public.video_meetings WHERE id=NEW.meeting_id AND meeting_type='interview';
 IF NOT FOUND THEN RAISE EXCEPTION 'La reunión no es una entrevista'; END IF; END IF;
 FOR k,v IN SELECT * FROM jsonb_each(NEW.answers) LOOP
 lim:=CASE WHEN k='expectations' THEN 500 WHEN k IN ('experience','homecare','motivation','stress','disagreement','complaint','trust','communes','other','schedule','interviewers') THEN 1000 WHEN k IN ('name','degree','residence') THEN 250 WHEN k IN ('years','availability','day','night','communication','complex','readiness') THEN 30 ELSE 0 END;
 IF lim=0 OR jsonb_typeof(v)<>'string' OR length(v#>>'{}')>lim THEN RAISE EXCEPTION 'Campo inválido: %',k; END IF;
 IF k IN ('communication','complex') AND (v#>>'{}') NOT IN ('','Bueno','Regular','Malo') THEN RAISE EXCEPTION 'Evaluación inválida'; END IF;
 IF k='readiness' AND (v#>>'{}') NOT IN ('','Inmediata','Requiere tiempo') THEN RAISE EXCEPTION 'Disponibilidad inválida'; END IF;
 IF k IN ('day','night') AND (v#>>'{}') NOT IN ('','Sí') THEN RAISE EXCEPTION 'Turno inválido'; END IF;
 END LOOP;
 NEW.updated_at:=now(); RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS ds73_validate_interview ON public.ds73_interviews;
CREATE TRIGGER ds73_validate_interview BEFORE INSERT OR UPDATE ON public.ds73_interviews FOR EACH ROW EXECUTE FUNCTION public.ds73_validate_interview();
-- Evita convertir en reunión de equipo una entrevista ya registrada.
CREATE OR REPLACE FUNCTION public.ds73_guard_type() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$ BEGIN
 IF NEW.meeting_type<>OLD.meeting_type AND EXISTS(SELECT 1 FROM public.ds73_interviews WHERE meeting_id=OLD.id) THEN RAISE EXCEPTION 'La entrevista ya tiene un formulario registrado'; END IF;
 RETURN NEW; END; $$;
DROP TRIGGER IF EXISTS ds73_guard_type ON public.video_meetings;
CREATE TRIGGER ds73_guard_type BEFORE UPDATE OF meeting_type ON public.video_meetings FOR EACH ROW EXECUTE FUNCTION public.ds73_guard_type();
-- Evita crear actas ordinarias en entrevistas incluso con un cliente antiguo.
CREATE OR REPLACE FUNCTION public.ds73_guard_minutes() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.video_meetings WHERE id=NEW.meeting_id AND meeting_type='interview') THEN RAISE EXCEPTION 'Esta reunión utiliza formulario privado de entrevista'; END IF; RETURN NEW; END; $$;
DROP TRIGGER IF EXISTS ds73_guard_minutes ON public.video_meeting_minutes;
CREATE TRIGGER ds73_guard_minutes BEFORE INSERT OR UPDATE ON public.video_meeting_minutes FOR EACH ROW EXECUTE FUNCTION public.ds73_guard_minutes();
CREATE TABLE IF NOT EXISTS public.ds73_cvs (professional_id text PRIMARY KEY, object_path text NOT NULL UNIQUE, file_name text NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.ds73_interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ds73_cvs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ds73_interviews,public.ds73_cvs FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE ON public.ds73_interviews,public.ds73_cvs TO authenticated;
DROP POLICY IF EXISTS ds73_admin_interviews ON public.ds73_interviews;
CREATE POLICY ds73_admin_interviews ON public.ds73_interviews FOR ALL TO authenticated USING(public.ds73_admin()) WITH CHECK(public.ds73_admin());
DROP POLICY IF EXISTS ds73_admin_cvs ON public.ds73_cvs;
CREATE POLICY ds73_admin_cvs ON public.ds73_cvs FOR ALL TO authenticated USING(public.ds73_admin()) WITH CHECK(public.ds73_admin());
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types) VALUES('domus-professional-cvs','domus-professional-cvs',false,10485760,ARRAY['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document']) ON CONFLICT(id) DO UPDATE SET public=false,file_size_limit=10485760,allowed_mime_types=EXCLUDED.allowed_mime_types;
DROP POLICY IF EXISTS ds73_cv_objects ON storage.objects;
CREATE POLICY ds73_cv_objects ON storage.objects FOR ALL TO authenticated USING(bucket_id='domus-professional-cvs' AND public.ds73_admin()) WITH CHECK(bucket_id='domus-professional-cvs' AND public.ds73_admin());
CREATE OR REPLACE FUNCTION public.ds73_meeting_type(p_meeting_id uuid) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$ SELECT meeting_type FROM public.video_meetings WHERE id=p_meeting_id; $$;
REVOKE ALL ON FUNCTION public.ds73_meeting_type(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ds73_meeting_type(uuid) TO service_role;
CREATE OR REPLACE FUNCTION public.ds73_sync_date() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN
 UPDATE public.ds73_interviews SET interview_date=(NEW.starts_at AT TIME ZONE NEW.timezone)::date WHERE meeting_id=NEW.id; RETURN NEW; END; $$;
DROP TRIGGER IF EXISTS ds73_sync_date ON public.video_meetings;
CREATE TRIGGER ds73_sync_date AFTER UPDATE OF starts_at,timezone ON public.video_meetings FOR EACH ROW EXECUTE FUNCTION public.ds73_sync_date();
COMMIT;
