BEGIN;
CREATE TABLE IF NOT EXISTS public.ds84_staff (
 professional_id text PRIMARY KEY,
 category text NOT NULL CHECK (category IN ('TENS','Enfermería','Kinesiología','Medicina','Psicología','Terapia ocupacional','Fonoaudiología','Nutrición','Masoterapia','Educación','Cuidados','Otro')),
 display_name text NOT NULL CHECK (length(btrim(display_name)) BETWEEN 1 AND 250),
 profession text NOT NULL CHECK (length(btrim(profession)) BETWEEN 1 AND 250),
 masters text NOT NULL DEFAULT '' CHECK (length(masters)<=2000),
 diplomas text NOT NULL DEFAULT '' CHECK (length(diplomas)<=2000),
 specialties text NOT NULL DEFAULT '' CHECK (length(specialties)<=2000),
 photo text CHECK (photo IS NULL OR (length(photo)<=400023 AND photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$')),
 published boolean NOT NULL DEFAULT false,
 authorized boolean NOT NULL DEFAULT false,
 updated_at timestamptz NOT NULL DEFAULT now(),
 updated_by uuid NOT NULL,
 CHECK (NOT published OR (authorized AND photo IS NOT NULL))
);
ALTER TABLE public.ds84_staff ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ds84_staff FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.ds84_active_people()
RETURNS TABLE(id text, name text, profession text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT p->>'id', coalesce(nullif(btrim(concat_ws(' ',p->>'firstName',p->>'lastName')),''),nullif(p->>'name',''),'Sin nombre'), coalesce(p->>'profession','')
 FROM public.domus_app_state s
 CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(s.payload)='array' THEN s.payload ELSE '[]'::jsonb END) p
 WHERE s.key='domus_service_professionals_v1' AND nullif(p->>'id','') IS NOT NULL AND coalesce(p->>'active','true')='true';
$$;
REVOKE ALL ON FUNCTION public.ds84_active_people() FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.ds84_admin_list()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT public.ds73_admin() THEN RAISE EXCEPTION 'Acceso reservado'; END IF;
 RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'profession',p.profession,'profile',to_jsonb(f)) ORDER BY p.name),'[]'::jsonb)
 FROM public.ds84_active_people() p LEFT JOIN public.ds84_staff f ON f.professional_id=p.id);
END; $$;
CREATE OR REPLACE FUNCTION public.ds84_save(p_profile jsonb)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE k text:=p_profile->>'professional_id';
BEGIN
 IF NOT public.ds73_admin() THEN RAISE EXCEPTION 'Acceso reservado'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.ds84_active_people() p WHERE p.id=k) THEN RAISE EXCEPTION 'Profesional no activo'; END IF;
 INSERT INTO public.ds84_staff(professional_id,category,display_name,profession,masters,diplomas,specialties,photo,published,authorized,updated_by)
 VALUES(k,p_profile->>'category',btrim(p_profile->>'display_name'),btrim(p_profile->>'profession'),coalesce(p_profile->>'masters',''),coalesce(p_profile->>'diplomas',''),coalesce(p_profile->>'specialties',''),p_profile->>'photo',coalesce((p_profile->>'published')::boolean,false),coalesce((p_profile->>'authorized')::boolean,false),auth.uid())
 ON CONFLICT(professional_id) DO UPDATE SET category=EXCLUDED.category,display_name=EXCLUDED.display_name,profession=EXCLUDED.profession,masters=EXCLUDED.masters,diplomas=EXCLUDED.diplomas,specialties=EXCLUDED.specialties,photo=EXCLUDED.photo,published=EXCLUDED.published,authorized=EXCLUDED.authorized,updated_at=now(),updated_by=auth.uid();
 RETURN true;
END; $$;
CREATE OR REPLACE FUNCTION public.ds84_public_list()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce(jsonb_agg(jsonb_build_object('display_name',f.display_name,'profession',f.profession,'category',f.category,'masters',f.masters,'diplomas',f.diplomas,'specialties',f.specialties,'photo',f.photo) ORDER BY f.display_name),'[]'::jsonb)
 FROM public.ds84_staff f WHERE f.published AND f.authorized AND EXISTS(SELECT 1 FROM public.ds84_active_people() p WHERE p.id=f.professional_id);
$$;
REVOKE ALL ON FUNCTION public.ds84_admin_list(),public.ds84_save(jsonb),public.ds84_public_list() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ds84_admin_list(),public.ds84_save(jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ds84_public_list() TO anon,authenticated;
COMMIT;
