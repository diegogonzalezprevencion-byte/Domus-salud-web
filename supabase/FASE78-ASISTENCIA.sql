BEGIN;
CREATE TABLE IF NOT EXISTS public.ds78_attendance_checks (
  evolution_id text PRIMARY KEY,
  confirmed boolean NOT NULL DEFAULT false,
  checked_at timestamptz NOT NULL DEFAULT now(),
  checked_by uuid NOT NULL
);
ALTER TABLE public.ds78_attendance_checks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ds78_attendance_checks FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION public.ds78_attendance_list()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF NOT public.ds73_admin() THEN RAISE EXCEPTION 'Acceso reservado a administradores'; END IF;
  RETURN (SELECT coalesce(jsonb_object_agg(evolution_id, confirmed), '{}'::jsonb) FROM public.ds78_attendance_checks);
END; $$;
CREATE OR REPLACE FUNCTION public.ds78_attendance_set(p_evolution_id text, p_confirmed boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
  IF NOT public.ds73_admin() THEN RAISE EXCEPTION 'Acceso reservado a administradores'; END IF;
  IF p_evolution_id IS NULL OR p_confirmed IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.domus_app_state s
    CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(s.payload)='array' THEN s.payload ELSE '[]'::jsonb END) e
    WHERE s.key='domus_evolutions_v1' AND e->>'id'=p_evolution_id
  ) THEN RAISE EXCEPTION 'Atención no válida'; END IF;
  INSERT INTO public.ds78_attendance_checks(evolution_id,confirmed,checked_at,checked_by)
  VALUES(p_evolution_id,p_confirmed,now(),auth.uid())
  ON CONFLICT(evolution_id) DO UPDATE SET confirmed=EXCLUDED.confirmed,checked_at=EXCLUDED.checked_at,checked_by=EXCLUDED.checked_by;
  RETURN p_confirmed;
END; $$;
REVOKE ALL ON FUNCTION public.ds78_attendance_list(), public.ds78_attendance_set(text,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.ds78_attendance_list(), public.ds78_attendance_set(text,boolean) TO authenticated;
COMMIT;
