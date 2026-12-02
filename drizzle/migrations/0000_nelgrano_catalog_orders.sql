CREATE TYPE public.app_role AS ENUM ('admin');
CREATE TABLE public.user_roles(id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role public.app_role not null, unique(user_id,role));
GRANT SELECT ON public.user_roles TO authenticated; GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_role ON public.user_roles FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
CREATE FUNCTION public.has_role(_user_id uuid,_role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) FROM public,anon; GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) TO authenticated,service_role;
CREATE FUNCTION public.limit_admins() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN PERFORM pg_advisory_xact_lock(714932); IF (SELECT count(*) FROM public.user_roles WHERE role='admin' AND user_id<>NEW.user_id)>=2 THEN RAISE EXCEPTION 'Limite de duas pessoas autorizadas'; END IF; RETURN NEW; END $$;
CREATE TRIGGER limit_admins BEFORE INSERT OR UPDATE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.limit_admins();
CREATE TABLE public.products(id uuid primary key default gen_random_uuid(),name text not null,description text not null default '',category text not null,variants jsonb not null,active boolean not null default true,image_url text,video_url text,illustrative boolean not null default true,sort_order integer not null default 0);
GRANT SELECT ON public.products TO anon; GRANT SELECT,INSERT,UPDATE,DELETE ON public.products TO authenticated; GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_products ON public.products FOR SELECT TO anon USING(active);
CREATE POLICY admin_product_read ON public.products FOR SELECT TO authenticated USING(active OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY admin_product_insert ON public.products FOR INSERT TO authenticated WITH CHECK((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY admin_product_update ON public.products FOR UPDATE TO authenticated USING((select public.has_role((select auth.uid()),'admin'))) WITH CHECK((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY admin_product_delete ON public.products FOR DELETE TO authenticated USING((select public.has_role((select auth.uid()),'admin')));
CREATE TABLE public.site_settings(id text primary key,title text not null,message text not null,active boolean not null default true);
GRANT SELECT ON public.site_settings TO anon; GRANT SELECT,UPDATE ON public.site_settings TO authenticated; GRANT ALL ON public.site_settings TO service_role;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY settings_read ON public.site_settings FOR SELECT TO anon,authenticated USING(true);
CREATE POLICY settings_edit ON public.site_settings FOR UPDATE TO authenticated USING((select public.has_role((select auth.uid()),'admin'))) WITH CHECK((select public.has_role((select auth.uid()),'admin')));
INSERT INTO public.site_settings VALUES('holiday','Um sabor especial para as suas festas.','Reservas de Natal e Réveillon abertas e limitadas. Garanta sua encomenda e celebre com Nelgrano. O pedido e a disponibilidade são confirmados pela equipe.',true);
CREATE TABLE public.orders(id uuid primary key default gen_random_uuid(),created_at timestamptz not null default now(),customer jsonb not null,items jsonb not null,original_data jsonb not null,subtotal integer not null,status text not null default 'Aguardando confirmação' CHECK(status IN('Aguardando confirmação','Confirmado','Entregue','Cancelado')),webhook_status text not null default 'pending',webhook_error text);
GRANT SELECT,UPDATE ON public.orders TO authenticated; GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_order_read ON public.orders FOR SELECT TO authenticated USING((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY admin_order_update ON public.orders FOR UPDATE TO authenticated USING((select public.has_role((select auth.uid()),'admin'))) WITH CHECK((select public.has_role((select auth.uid()),'admin')));
CREATE INDEX orders_created_idx ON public.orders(created_at desc);
CREATE TABLE public.order_history(id uuid primary key default gen_random_uuid(),order_id uuid references public.orders(id) on delete cascade not null,created_at timestamptz not null default now(),changed_by uuid,before_data jsonb not null,after_data jsonb not null);
GRANT SELECT ON public.order_history TO authenticated; GRANT ALL ON public.order_history TO service_role;
ALTER TABLE public.order_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY admin_history_read ON public.order_history FOR SELECT TO authenticated USING((select public.has_role((select auth.uid()),'admin')));
CREATE INDEX order_history_order_idx ON public.order_history(order_id,created_at desc);
CREATE FUNCTION public.audit_order() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN NEW.original_data=OLD.original_data; IF NEW.items IS DISTINCT FROM OLD.items OR NEW.customer IS DISTINCT FROM OLD.customer OR NEW.status IS DISTINCT FROM OLD.status THEN INSERT INTO public.order_history(order_id,changed_by,before_data,after_data) VALUES(OLD.id,auth.uid(),to_jsonb(OLD),to_jsonb(NEW)); END IF; RETURN NEW; END $$;
CREATE TRIGGER audit_order BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.audit_order();
INSERT INTO public.products(name,category,variants,sort_order) VALUES
('Carne de Sol na Nata','Tortas salgadas','[{"name":"Média","price":12500},{"name":"Grande","price":17000}]',1),
('Queijo do Reino','Tortas salgadas','[{"name":"Média","price":12500},{"name":"Grande","price":15000}]',2),
('Lombo com Barbecue','Tortas salgadas','[{"name":"Média","price":14000},{"name":"Grande","price":17000}]',3),
('Camarão','Tortas salgadas','[{"name":"Média","price":13000},{"name":"Grande","price":17000}]',4),
('Bacalhau','Tortas salgadas','[{"name":"Média","price":12000},{"name":"Grande","price":15000}]',5),
('Frango com Milho','Tortas salgadas','[{"name":"Média","price":10500},{"name":"Grande","price":14500}]',6),
('Frango Creme de Cebola','Tortas salgadas','[{"name":"Média","price":9500},{"name":"Grande","price":12500}]',7),
('Charque Cremoso','Tortas salgadas','[{"name":"Média","price":13000},{"name":"Grande","price":17000}]',8),
('Carne de Sol na Nata','Quiches','[{"name":"Unidade","price":912}]',9),
('Lombo com Barbecue','Quiches','[{"name":"Unidade","price":912}]',10),
('Charque Cremoso','Quiches','[{"name":"Unidade","price":912}]',11),
('Bacalhau','Quiches','[{"name":"Unidade","price":840}]',12),
('Camarão Creme de Queijo','Quiches','[{"name":"Unidade","price":935}]',13),
('Camarão','Quiches','[{"name":"Unidade","price":837}]',14),
('Frango com Creme de Cebola','Quiches','[{"name":"Unidade","price":887}]',15),
('Queijo do Reino','Quiches','[{"name":"Unidade","price":892}]',16),
('Alho-poró','Quiches','[{"name":"Unidade","price":837}]',17),
('Croissant de Frango','Semifolhados','[{"name":"Unidade","price":670}]',18),
('Croissant de Frango com Bacon','Semifolhados','[{"name":"Unidade","price":695}]',19),
('Croissant de Frango e Calabresa','Semifolhados','[{"name":"Unidade","price":695}]',20),
('Croissant de Calabresa e Queijo','Semifolhados','[{"name":"Unidade","price":670}]',21),
('Croissant de Queijo','Semifolhados','[{"name":"Unidade","price":670}]',22),
('Croissant de Queijo e Presunto','Semifolhados','[{"name":"Unidade","price":670}]',23),
('Croissant sem Recheio','Semifolhados','[{"name":"Unidade","price":550}]',24),
('Hambúrguer','Semifolhados','[{"name":"Unidade","price":660}]',25),
('Fraldinha de Charque','Semifolhados','[{"name":"Unidade","price":720}]',26),
('Fraldinha de Queijo','Semifolhados','[{"name":"Unidade","price":670}]',27),
('Fraldinha de Frango','Semifolhados','[{"name":"Unidade","price":670}]',28),
('Coxinha 150 g','Empadas, pastéis e outros','[{"name":"Unidade","price":440}]',29),
('Empada de Frango','Empadas, pastéis e outros','[{"name":"Unidade","price":550}]',30),
('Empada de Palmito','Empadas, pastéis e outros','[{"name":"Unidade","price":550}]',31),
('Empada de Queijo do Reino','Empadas, pastéis e outros','[{"name":"Unidade","price":590}]',32),
('Empada de Lombo com Barbecue','Empadas, pastéis e outros','[{"name":"Unidade","price":585}]',33),
('Empada de Camarão','Empadas, pastéis e outros','[{"name":"Unidade","price":580}]',34),
('Pastel de Forno de Queijo','Empadas, pastéis e outros','[{"name":"Unidade","price":750}]',35),
('Pastel de Forno de Frango','Empadas, pastéis e outros','[{"name":"Unidade","price":715}]',36),
('Bauru Semifolhado de Verdura','Empadas, pastéis e outros','[{"name":"Unidade","price":690}]',37),
('Bauru de Frango','Empadas, pastéis e outros','[{"name":"Unidade","price":670}]',38),
('Bauru Pizza','Empadas, pastéis e outros','[{"name":"Unidade","price":675}]',39);