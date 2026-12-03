REVOKE ALL ON public.private_settings FROM anon, public;
REVOKE INSERT, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.private_settings FROM authenticated;
REVOKE INSERT, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.business_settings FROM anon, authenticated, public;
REVOKE UPDATE ON public.business_settings FROM anon;