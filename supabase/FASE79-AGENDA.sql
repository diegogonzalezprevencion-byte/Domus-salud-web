BEGIN;
CREATE TABLE IF NOT EXISTS public.ds79_agenda (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id text NOT NULL REFERENCES public.video_members(id),
 professional_id text NOT NULL,
 patient_id text NOT NULL,
 visit_date date NOT NULL,
 visit_time time NOT NULL,
 amount integer NOT NULL CHECK (amount BETWEEN 0 AND 999999999),
 visit_status text NOT NULL DEFAULT 'scheduled' CHECK (visit_status IN ('scheduled','done','cancelled','failed')),
 payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending','paid')),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ds79_agenda_date_idx ON public.ds79_agenda(visit_date,owner_id);
ALTER TABLE public.ds79_agenda ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ds79_agenda FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT,UPDATE ON public.ds79_agenda TO authenticated;
CREATE OR REPLACE FUNCTION public.ds79_owner() RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT id FROM public.video_members WHERE auth_user_id=auth.uid() AND active AND role='admin' AND id LIKE 'admin:%' LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.ds79_owner() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ds79_owner() TO authenticated;
DROP POLICY IF EXISTS ds79_read ON public.ds79_agenda;
CREATE POLICY ds79_read ON public.ds79_agenda FOR SELECT TO authenticated USING (public.ds79_owner() IS NOT NULL);
DROP POLICY IF EXISTS ds79_insert ON public.ds79_agenda;
CREATE POLICY ds79_insert ON public.ds79_agenda FOR INSERT TO authenticated WITH CHECK (owner_id=public.ds79_owner());
DROP POLICY IF EXISTS ds79_update ON public.ds79_agenda;
CREATE POLICY ds79_update ON public.ds79_agenda FOR UPDATE TO authenticated USING (owner_id=public.ds79_owner()) WITH CHECK (owner_id=public.ds79_owner());
CREATE OR REPLACE FUNCTION public.ds79_validate() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE team text; valid boolean;
BEGIN
 IF TG_OP='UPDATE' THEN
  IF NEW.id<>OLD.id OR NEW.owner_id<>OLD.owner_id THEN RAISE EXCEPTION 'Identidad inmutable'; END IF;
 END IF;
 IF TG_OP='INSERT' OR (TG_OP='UPDATE' AND (NEW.professional_id<>OLD.professional_id OR NEW.patient_id<>OLD.patient_id)) THEN
  team:=CASE NEW.owner_id WHEN 'admin:admin-dgonzalez' THEN 'diego-gonzalez' WHEN 'admin:admin-rmunoz' THEN 'reina-munoz' WHEN 'admin:admin-cmeza' THEN 'catalina-meza' WHEN 'admin:admin-ccontreras' THEN 'consuelo-contreras' END;
  SELECT EXISTS (SELECT 1 FROM public.domus_app_state s CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(s.payload)='array' THEN s.payload ELSE '[]'::jsonb END) p WHERE s.key='domus_service_professionals_v1' AND p->>'id'=NEW.professional_id AND coalesce(p->>'supervisorTeamId',p->'teamAccess'->>0)=team AND coalesce(p->>'active','true')='true') INTO valid;
  IF NOT valid THEN RAISE EXCEPTION 'Profesional no asignado al administrador'; END IF;
  SELECT EXISTS (SELECT 1 FROM public.domus_app_state s CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(s.payload)='array' THEN s.payload ELSE '[]'::jsonb END) p WHERE s.key='domus_patients_v2' AND p->>'id'=NEW.patient_id AND (p->>'professionalId'=NEW.professional_id OR coalesce(p->'professionalIds','[]'::jsonb) ? NEW.professional_id)) INTO valid;
  IF NOT valid THEN RAISE EXCEPTION 'Paciente no asignado al profesional'; END IF;
 END IF;
 NEW.updated_at:=now(); RETURN NEW;
END; $$;
DROP TRIGGER IF EXISTS ds79_validate ON public.ds79_agenda;
CREATE TRIGGER ds79_validate BEFORE INSERT OR UPDATE ON public.ds79_agenda FOR EACH ROW EXECUTE FUNCTION public.ds79_validate();
COMMIT;
