CREATE TABLE public.business_settings (
  id text PRIMARY KEY DEFAULT 'main' CHECK (id = 'main'),
  instagram_handle text NOT NULL,
  instagram_url text NOT NULL CHECK (instagram_url ~ '^https://'),
  whatsapp_number text NOT NULL CHECK (whatsapp_number ~ '^[0-9]{12,13}$'),
  pickup_street text NOT NULL,
  pickup_number text NOT NULL,
  pickup_complement text NOT NULL DEFAULT '',
  pickup_neighborhood text NOT NULL,
  pickup_city text NOT NULL,
  pickup_state text NOT NULL CHECK (pickup_state ~ '^[A-Z]{2}$'),
  opening_hours jsonb NOT NULL CHECK (jsonb_typeof(opening_hours) = 'array' AND jsonb_array_length(opening_hours) = 7),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.business_settings TO anon;
GRANT SELECT, UPDATE ON public.business_settings TO authenticated;
GRANT ALL ON public.business_settings TO service_role;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY business_settings_read ON public.business_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY business_settings_edit ON public.business_settings FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

INSERT INTO public.business_settings (id, instagram_handle, instagram_url, whatsapp_number, pickup_street, pickup_number, pickup_complement, pickup_neighborhood, pickup_city, pickup_state, opening_hours)
VALUES ('main', '@nelgranossalgados', 'https://www.instagram.com/nelgranossalgados/', '5581997261968', 'Rua Plácido de Castro', '50', '', 'Caiúca', 'Caruaru', 'PE',
 '[{"day":"monday","open":true,"opens_at":"08:00","closes_at":"17:00"},
   {"day":"tuesday","open":true,"opens_at":"08:00","closes_at":"17:00"},
   {"day":"wednesday","open":true,"opens_at":"08:00","closes_at":"17:00"},
   {"day":"thursday","open":true,"opens_at":"08:00","closes_at":"17:00"},
   {"day":"friday","open":true,"opens_at":"08:00","closes_at":"17:00"},
   {"day":"saturday","open":false,"opens_at":null,"closes_at":null},
   {"day":"sunday","open":false,"opens_at":null,"closes_at":null}]'::jsonb);

CREATE TABLE public.private_settings (
  id text PRIMARY KEY DEFAULT 'main' CHECK (id = 'main'),
  datacrazy_webhook_url text NOT NULL CHECK (datacrazy_webhook_url ~ '^https://'),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.private_settings TO authenticated;
GRANT ALL ON public.private_settings TO service_role;
ALTER TABLE public.private_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY private_settings_read ON public.private_settings FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY private_settings_edit ON public.private_settings FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
INSERT INTO public.private_settings (id, datacrazy_webhook_url)
VALUES ('main', 'https://api.datacrazy.io/v1/crm/api/crm/integrations/webhook/business/45bf4308-8600-46c3-af20-7f2e53093c23');

CREATE FUNCTION public.touch_settings_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at := now(); RETURN NEW; END $$;
REVOKE EXECUTE ON FUNCTION public.touch_settings_updated_at() FROM public, anon, authenticated;
CREATE TRIGGER business_settings_touch BEFORE UPDATE ON public.business_settings FOR EACH ROW EXECUTE FUNCTION public.touch_settings_updated_at();
CREATE TRIGGER private_settings_touch BEFORE UPDATE ON public.private_settings FOR EACH ROW EXECUTE FUNCTION public.touch_settings_updated_at();