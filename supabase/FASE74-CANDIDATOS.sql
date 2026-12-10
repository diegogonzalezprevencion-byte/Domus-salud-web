BEGIN;
-- Registro privado previo a la habilitación clínica; requiere DS73.
CREATE TABLE IF NOT EXISTS public.ds74_candidate_profiles (
 id text PRIMARY KEY DEFAULT ('candidate-' || gen_random_uuid()::text),
 first_name text NOT NULL CHECK (length(btrim(first_name)) BETWEEN 1 AND 120),
 last_name text NOT NULL CHECK (length(btrim(last_name)) BETWEEN 1 AND 120),
 degree text NOT NULL CHECK (length(btrim(degree)) BETWEEN 1 AND 250),
 residence text NOT NULL DEFAULT '' CHECK (length(residence)<=250),
 years text NOT NULL DEFAULT '' CHECK (length(years)<=30),
 created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ds74_candidate_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ds74_candidate_profiles FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.ds74_candidate_profiles TO authenticated;
DROP POLICY IF EXISTS ds74_read_candidates ON public.ds74_candidate_profiles;
CREATE POLICY ds74_read_candidates ON public.ds74_candidate_profiles FOR SELECT TO authenticated USING (public.ds73_admin());

-- Perfil e inicio de entrevista en una única transacción. La validación DS73 sigue activa.
CREATE OR REPLACE FUNCTION public.ds74_register_candidate(
 p_first_name text,p_last_name text,p_degree text,p_interview_id uuid,
 p_meeting_id uuid,p_interview_date date,p_answers jsonb,p_expected_updated_at timestamptz
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE v_candidate public.ds74_candidate_profiles%ROWTYPE;
 v_interview public.ds73_interviews%ROWTYPE;
 v_answers jsonb;
BEGIN
 IF NOT public.ds73_admin() THEN RAISE EXCEPTION 'Acceso reservado a administradores'; END IF;
 IF p_first_name IS NULL OR p_last_name IS NULL OR p_degree IS NULL OR p_interview_date IS NULL
 OR p_answers IS NULL OR jsonb_typeof(p_answers)<>'object' THEN RAISE EXCEPTION 'Antecedentes incompletos'; END IF;
 IF p_interview_id IS NOT NULL THEN
   SELECT * INTO v_interview FROM public.ds73_interviews WHERE id=p_interview_id FOR UPDATE;
   IF NOT FOUND OR v_interview.updated_at IS DISTINCT FROM p_expected_updated_at THEN RAISE EXCEPTION 'La entrevista cambió. Vuelve a abrirla antes de continuar'; END IF;
   IF v_interview.professional_id IS NOT NULL THEN RAISE EXCEPTION 'La entrevista ya está vinculada a un profesional'; END IF;
   IF v_interview.meeting_id IS DISTINCT FROM p_meeting_id THEN RAISE EXCEPTION 'Reunión no válida'; END IF;
 END IF;
 v_answers:=p_answers || jsonb_build_object('name',btrim(p_first_name)||' '||btrim(p_last_name),'degree',btrim(p_degree));
 INSERT INTO public.ds74_candidate_profiles(first_name,last_name,degree,residence,years)
 VALUES(btrim(p_first_name),btrim(p_last_name),btrim(p_degree),coalesce(v_answers->>'residence',''),coalesce(v_answers->>'years','')) RETURNING * INTO v_candidate;
 IF p_interview_id IS NULL THEN
   INSERT INTO public.ds73_interviews(meeting_id,professional_id,interview_date,answers)
   VALUES(p_meeting_id,v_candidate.id,p_interview_date,v_answers) RETURNING * INTO v_interview;
 ELSE
   UPDATE public.ds73_interviews SET professional_id=v_candidate.id,interview_date=p_interview_date,answers=v_answers
   WHERE id=p_interview_id RETURNING * INTO v_interview;
 END IF;
 RETURN jsonb_build_object('candidate',to_jsonb(v_candidate),'interview',to_jsonb(v_interview));
END; $$;
REVOKE ALL ON FUNCTION public.ds74_register_candidate(text,text,text,uuid,uuid,date,jsonb,timestamptz) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ds74_register_candidate(text,text,text,uuid,uuid,date,jsonb,timestamptz) TO authenticated;
COMMIT;
