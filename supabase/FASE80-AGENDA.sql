BEGIN;

-- Mantener los registros existentes de DS79.
ALTER TABLE public.ds79_agenda
  ALTER COLUMN amount DROP NOT NULL,
  ALTER COLUMN visit_time DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS transport_amount integer
    CHECK (transport_amount BETWEEN 0 AND 999999999),
  ADD COLUMN IF NOT EXISTS comments text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS updated_by uuid;

-- Todos los administradores autenticados pueden gestionar la agenda global.
-- La vista personal filtra por responsable; no duplica registros.
DROP POLICY IF EXISTS ds79_insert ON public.ds79_agenda;
CREATE POLICY ds79_insert ON public.ds79_agenda
  FOR INSERT TO authenticated
  WITH CHECK (public.ds79_owner() IS NOT NULL);

DROP POLICY IF EXISTS ds79_update ON public.ds79_agenda;
CREATE POLICY ds79_update ON public.ds79_agenda
  FOR UPDATE TO authenticated
  USING (public.ds79_owner() IS NOT NULL)
  WITH CHECK (public.ds79_owner() IS NOT NULL);

-- Validar el responsable real del profesional y la existencia del paciente.
CREATE OR REPLACE FUNCTION public.ds79_validate()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
DECLARE team text; valid boolean; check_assignment boolean;
BEGIN
  IF public.ds79_owner() IS NULL THEN
    RAISE EXCEPTION 'Acceso reservado a administradores';
  END IF;

  IF TG_OP='UPDATE' THEN
    IF NEW.id<>OLD.id THEN
      RAISE EXCEPTION 'Identificador inmutable';
    END IF;
    check_assignment := NEW.owner_id IS DISTINCT FROM OLD.owner_id
      OR NEW.professional_id IS DISTINCT FROM OLD.professional_id
      OR NEW.patient_id IS DISTINCT FROM OLD.patient_id;
  ELSE
    check_assignment := true;
  END IF;

  IF cardinality(regexp_split_to_array(btrim(regexp_replace(NEW.comments, '[[:space:]]+', ' ', 'g')), ' ')) > 500 THEN
    RAISE EXCEPTION 'Máximo 500 palabras en comentarios';
  END IF;

  IF check_assignment THEN
    team := CASE NEW.owner_id
      WHEN 'admin:admin-dgonzalez' THEN 'diego-gonzalez'
      WHEN 'admin:admin-cmeza' THEN 'catalina-meza'
      WHEN 'admin:admin-rmunoz' THEN 'reina-munoz'
      WHEN 'admin:admin-ccontreras' THEN 'consuelo-contreras'
    END;

    IF team IS NULL OR NOT EXISTS (
      SELECT 1 FROM public.video_members
      WHERE id=NEW.owner_id AND active AND role='admin'
    ) THEN
      RAISE EXCEPTION 'Administrador responsable no disponible';
    END IF;

    SELECT EXISTS (
      SELECT 1 FROM public.domus_app_state s
      CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(s.payload)='array'
          THEN s.payload ELSE '[]'::jsonb END
      ) p
      WHERE s.key='domus_service_professionals_v1'
        AND p->>'id'=NEW.professional_id
        AND coalesce(nullif(p->>'supervisorTeamId',''),p->'teamAccess'->>0)=team
        AND coalesce(p->>'active','true')='true'
    ) INTO valid;
    IF NOT valid THEN
      RAISE EXCEPTION 'Profesional no asignado al administrador responsable';
    END IF;

    SELECT EXISTS (
      SELECT 1 FROM public.domus_app_state s
      CROSS JOIN LATERAL jsonb_array_elements(
        CASE WHEN jsonb_typeof(s.payload)='array'
          THEN s.payload ELSE '[]'::jsonb END
      ) p
      WHERE s.key='domus_patients_v2' AND p->>'id'=NEW.patient_id
    ) INTO valid;
    IF NOT valid THEN
      RAISE EXCEPTION 'Paciente no registrado';
    END IF;
  END IF;

  NEW.updated_at := now();
  NEW.updated_by := auth.uid();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS ds79_validate ON public.ds79_agenda;
CREATE TRIGGER ds79_validate BEFORE INSERT OR UPDATE ON public.ds79_agenda
  FOR EACH ROW EXECUTE FUNCTION public.ds79_validate();

COMMIT;
