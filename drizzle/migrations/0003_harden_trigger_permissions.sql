REVOKE EXECUTE ON FUNCTION public.assign_authorized_admin() FROM public,anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.audit_order() FROM public,anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.limit_admins() FROM public,anon,authenticated;