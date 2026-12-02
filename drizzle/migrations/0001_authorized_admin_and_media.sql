CREATE TABLE public.admin_emails(email text primary key);
GRANT ALL ON public.admin_emails TO service_role;
ALTER TABLE public.admin_emails ENABLE ROW LEVEL SECURITY;
INSERT INTO public.admin_emails VALUES('nelgranossalgados@gmail.com');
CREATE FUNCTION public.assign_authorized_admin() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN IF NEW.email_confirmed_at IS NOT NULL AND EXISTS(SELECT 1 FROM public.admin_emails WHERE email=lower(NEW.email)) THEN INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'admin') ON CONFLICT DO NOTHING; END IF; RETURN NEW; END $$;
CREATE TRIGGER assign_authorized_admin AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users FOR EACH ROW EXECUTE FUNCTION public.assign_authorized_admin();
CREATE POLICY admin_media_read ON storage.objects FOR SELECT TO authenticated USING(bucket_id='product-media' AND (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY admin_media_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id='product-media' AND (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY admin_media_delete ON storage.objects FOR DELETE TO authenticated USING(bucket_id='product-media' AND (select public.has_role((select auth.uid()),'admin')));