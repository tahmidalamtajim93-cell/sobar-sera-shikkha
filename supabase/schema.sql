-- PixelCraft schema. All objects are prefixed pc_ so they never collide with other apps.
create table public.pc_profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  email text, full_name text not null default '', phone text not null default '',
  role text not null default 'customer' check (role in ('customer','admin')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table public.pc_categories(
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) > 0), slug text not null unique,
  sort int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table public.pc_products(
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 150), description text not null default '',
  category_id uuid references public.pc_categories(id) on delete set null,
  price numeric(10,2) not null default 0 check (price >= 0),
  discount_price numeric(10,2) check (discount_price >= 0 and discount_price < price),
  product_type text not null default '', file_format text not null default '', file_size bigint,
  file_path text, cover_url text,
  is_featured boolean not null default false, is_free boolean not null default false,
  status text not null default 'draft' check (status in ('draft','active','archived')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on public.pc_products(category_id);
create index on public.pc_products(status, created_at desc);

create table public.pc_product_images(
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.pc_products(id) on delete cascade,
  url text not null, sort int not null default 0, created_at timestamptz not null default now());
create index on public.pc_product_images(product_id);

create table public.pc_coupons(
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code = upper(code) and length(code) between 3 and 30),
  percent int not null check (percent between 1 and 100),
  active boolean not null default true, expires_at timestamptz, max_uses int check (max_uses > 0),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create table public.pc_orders(
  id uuid primary key default gen_random_uuid(),
  order_no bigint generated always as identity (start with 1001) unique,
  user_id uuid not null references public.pc_profiles(id),
  status text not null default 'pending' check (status in
    ('pending','awaiting_payment','paid','processing','completed','cancelled','refunded')),
  subtotal numeric(10,2) not null default 0, discount numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0, coupon_code text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index on public.pc_orders(user_id);
create index on public.pc_orders(status, created_at);

create table public.pc_order_items(
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.pc_orders(id) on delete cascade,
  product_id uuid not null references public.pc_products(id) on delete restrict,
  name text not null, unit_price numeric(10,2) not null, unique(order_id, product_id));
create index on public.pc_order_items(product_id);

create table public.pc_payments(
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.pc_orders(id) on delete cascade,
  user_id uuid not null references public.pc_profiles(id),
  method text not null check (method in ('bkash','nagad','bank')),
  trx_id text not null check (length(trim(trx_id)) between 4 and 60),
  sender text not null default '', amount numeric(10,2) not null,
  status text not null default 'submitted' check (status in ('submitted','approved','rejected')),
  note text not null default '',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create unique index pc_payments_trx on public.pc_payments(method, upper(trim(trx_id))) where status <> 'rejected';
create index on public.pc_payments(order_id);
create index on public.pc_payments(user_id);

create table public.pc_downloads(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.pc_profiles(id) on delete cascade,
  product_id uuid not null references public.pc_products(id) on delete cascade,
  created_at timestamptz not null default now());
create index on public.pc_downloads(user_id);

create table public.pc_reviews(
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.pc_products(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.pc_profiles(id) on delete cascade,
  author text not null default '', rating int not null check (rating between 1 and 5),
  comment text not null default '' check (length(comment) <= 1000),
  approved boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(product_id, user_id));

create table public.pc_settings(
  id int primary key default 1 check (id = 1),
  bkash text not null default '', nagad text not null default '', bank text not null default '',
  email text not null default '', phone text not null default '', about text not null default '',
  updated_at timestamptz not null default now());
insert into public.pc_settings(id) values (1);

create table public.pc_activity_logs(
  id bigint generated always as identity primary key,
  actor uuid, action text not null, entity text not null, details text not null default '',
  created_at timestamptz not null default now());

insert into public.pc_categories(name, slug, sort)
select n, trim(both '-' from regexp_replace(lower(n), '[^a-z0-9]+', '-', 'g')), i
from unnest(array['Logo Design','Social Media Posts','Facebook Covers','YouTube Thumbnails','Business Cards',
 'Flyers','Posters','Banners','Certificates','Brochures','Invitation Cards','Presentation Templates',
 'CV Templates','Other Digital Designs']) with ordinality as t(n,i);

-- ---------- functions ----------
create function public.pc_is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.pc_profiles where id = auth.uid() and role = 'admin') $$;

create function public.pc_touch() returns trigger language plpgsql set search_path = '' as
$$ begin new.updated_at = now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['pc_profiles','pc_categories','pc_products','pc_coupons','pc_orders','pc_payments','pc_reviews','pc_settings'] loop
    execute format('create trigger pc_touch before update on public.%I for each row execute function public.pc_touch()', t);
  end loop; end $$;

create function public.pc_new_user() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  insert into public.pc_profiles(id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name','')) on conflict (id) do nothing;
  return new;
end $$;
create trigger pc_on_auth_user_created after insert on auth.users for each row execute function public.pc_new_user();
insert into public.pc_profiles(id, email) select id, email from auth.users on conflict do nothing;

create function public.pc_log() returns trigger language plpgsql security definer set search_path = '' as
$$ declare r jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
begin
  insert into public.pc_activity_logs(actor, action, entity, details)
  values (auth.uid(), lower(tg_op), tg_table_name,
          concat_ws(' · ', r->>'name', r->>'code', '#' || (r->>'order_no'), r->>'trx_id', r->>'status'));
  return null;
end $$;
do $$ declare t text; begin
  foreach t in array array['pc_products','pc_categories','pc_coupons','pc_orders','pc_payments'] loop
    execute format('create trigger pc_log after insert or update or delete on public.%I for each row execute function public.pc_log()', t);
  end loop; end $$;

-- Prices are always computed here, never trusted from the browser.
create function public.pc_place_order(p_products uuid[], p_coupon text default null) returns uuid
language plpgsql security definer set search_path = '' as
$$ declare v_order uuid; v_sub numeric(10,2); v_pct int := 0; v_code text := nullif(upper(trim(p_coupon)),''); v_total numeric(10,2); v_n int;
begin
  if auth.uid() is null then raise exception 'Please log in first'; end if;
  select count(distinct x) into v_n from unnest(p_products) x;
  if coalesce(v_n,0) = 0 or v_n > 50 then raise exception 'Your cart is empty or too large'; end if;
  select coalesce(sum(case when is_free then 0 else coalesce(discount_price, price) end),0) into v_sub
    from public.pc_products where id = any(p_products) and status = 'active';
  if (select count(*) from public.pc_products where id = any(p_products) and status = 'active') <> v_n then
    raise exception 'A product in your cart is no longer available'; end if;
  if v_code is not null then
    select percent into v_pct from public.pc_coupons c where c.code = v_code and c.active
      and (c.expires_at is null or c.expires_at > now())
      and (c.max_uses is null or c.max_uses > (select count(*) from public.pc_orders o
            where o.coupon_code = c.code and o.status not in ('cancelled','refunded')))
      for update;
    if v_pct is null then raise exception 'Coupon is not valid'; end if;
  end if;
  v_total := round(v_sub * (100 - v_pct) / 100.0, 2);
  insert into public.pc_orders(user_id, status, subtotal, discount, total, coupon_code)
    values (auth.uid(), case when v_total = 0 then 'completed' else 'pending' end, v_sub, v_sub - v_total, v_total, v_code)
    returning id into v_order;
  insert into public.pc_order_items(order_id, product_id, name, unit_price)
    select v_order, id, name, case when is_free then 0 else coalesce(discount_price, price) end
    from public.pc_products where id = any(p_products);
  return v_order;
end $$;

create function public.pc_submit_payment(p_order uuid, p_method text, p_trx text, p_sender text) returns void
language plpgsql security definer set search_path = '' as
$$ declare o public.pc_orders;
begin
  select * into o from public.pc_orders where id = p_order and user_id = auth.uid() for update;
  if o.id is null then raise exception 'Order not found'; end if;
  if o.status <> 'pending' then raise exception 'Payment was already submitted for this order'; end if;
  insert into public.pc_payments(order_id, user_id, method, trx_id, sender, amount)
    values (o.id, o.user_id, p_method, trim(p_trx), trim(p_sender), o.total);
  update public.pc_orders set status = 'awaiting_payment' where id = o.id;
end $$;

create function public.pc_review_payment(p_payment uuid, p_approve boolean, p_note text default '') returns void
language plpgsql security definer set search_path = '' as
$$ declare p public.pc_payments;
begin
  if not public.pc_is_admin() then raise exception 'Admins only'; end if;
  select * into p from public.pc_payments where id = p_payment for update;
  if p.id is null or p.status <> 'submitted' then raise exception 'Payment already reviewed'; end if;
  update public.pc_payments set status = case when p_approve then 'approved' else 'rejected' end, note = p_note where id = p.id;
  update public.pc_orders set status = case when p_approve then 'completed' else 'pending' end
    where id = p.order_id and status = 'awaiting_payment';
end $$;

create function public.pc_can_download(p_product uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select auth.uid() is not null and (
  public.pc_is_admin()
  or exists(select 1 from public.pc_products where id = p_product and is_free and status = 'active')
  or exists(select 1 from public.pc_order_items i join public.pc_orders o on o.id = i.order_id
            where i.product_id = p_product and o.user_id = auth.uid() and o.status in ('paid','processing','completed'))) $$;

revoke execute on function public.pc_place_order(uuid[],text), public.pc_submit_payment(uuid,text,text,text),
  public.pc_review_payment(uuid,boolean,text), public.pc_can_download(uuid) from public, anon;
grant execute on function public.pc_place_order(uuid[],text), public.pc_submit_payment(uuid,text,text,text),
  public.pc_review_payment(uuid,boolean,text), public.pc_can_download(uuid) to authenticated;
revoke execute on function public.pc_new_user(), public.pc_log() from public, anon, authenticated;

-- ---------- row level security ----------
do $$ declare t text; begin
  foreach t in array array['pc_profiles','pc_categories','pc_products','pc_product_images','pc_coupons','pc_orders',
    'pc_order_items','pc_payments','pc_downloads','pc_reviews','pc_settings','pc_activity_logs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy pc_admin on public.%I for all to authenticated using (public.pc_is_admin()) with check (public.pc_is_admin())', t);
  end loop; end $$;

create policy pc_read on public.pc_categories for select using (true);
create policy pc_read on public.pc_settings for select using (true);
create policy pc_read on public.pc_products for select using (status = 'active');
create policy pc_own_bought on public.pc_products for select to authenticated using (public.pc_can_download(id));
create policy pc_read on public.pc_product_images for select using
  (exists(select 1 from public.pc_products p where p.id = product_id and p.status = 'active'));
create policy pc_read on public.pc_reviews for select using (approved or user_id = auth.uid());
create policy pc_write on public.pc_reviews for insert to authenticated with check
  (user_id = auth.uid() and not approved and public.pc_can_download(product_id));
create policy pc_own on public.pc_profiles for select to authenticated using (id = auth.uid());
create policy pc_own_edit on public.pc_profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
revoke insert, update, delete on public.pc_profiles from anon, authenticated;
grant update (full_name, phone) on public.pc_profiles to authenticated;  -- nobody can change their own role
create policy pc_own on public.pc_orders for select to authenticated using (user_id = auth.uid());
create policy pc_own on public.pc_order_items for select to authenticated using
  (exists(select 1 from public.pc_orders o where o.id = order_id and o.user_id = auth.uid()));
create policy pc_own on public.pc_payments for select to authenticated using (user_id = auth.uid());
create policy pc_own on public.pc_downloads for select to authenticated using (user_id = auth.uid());
create policy pc_add on public.pc_downloads for insert to authenticated with check
  (user_id = auth.uid() and public.pc_can_download(product_id));

-- ---------- storage ----------
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values
  ('pc-previews','pc-previews', true, 5242880, array['image/png','image/jpeg','image/webp']),
  ('pc-files','pc-files', false, 52428800, null);
create policy pc_admin_storage on storage.objects for all to authenticated
  using (bucket_id in ('pc-previews','pc-files') and public.pc_is_admin())
  with check (bucket_id in ('pc-previews','pc-files') and public.pc_is_admin());
create policy pc_buyer_download on storage.objects for select to authenticated using
  (bucket_id = 'pc-files' and exists(select 1 from public.pc_products p
     where p.file_path = storage.objects.name and public.pc_can_download(p.id)));

-- Public best-seller ranking: exposes only product ids and unit counts, no customer data.
create function public.pc_best_sellers() returns table(product_id uuid, units bigint)
language sql stable security definer set search_path = '' as
$$ select i.product_id, count(*) from public.pc_order_items i
   join public.pc_orders o on o.id = i.order_id join public.pc_products p on p.id = i.product_id
   where o.status in ('paid','processing','completed') and o.total > 0 and p.status = 'active'
   group by i.product_id order by 2 desc limit 20 $$;
grant execute on function public.pc_best_sellers() to anon, authenticated;
grant execute on function public.pc_is_admin() to anon, authenticated;

-- Applied later as migration "pixelcraft_table_grants": explicit table privileges (this project grants none by default).
revoke all on public.pc_profiles, public.pc_categories, public.pc_products, public.pc_product_images, public.pc_coupons,
  public.pc_orders, public.pc_order_items, public.pc_payments, public.pc_downloads, public.pc_reviews, public.pc_settings,
  public.pc_activity_logs from anon, authenticated;
grant select on public.pc_categories, public.pc_products, public.pc_product_images, public.pc_reviews, public.pc_settings to anon;
grant select on public.pc_profiles, public.pc_order_items, public.pc_payments, public.pc_downloads, public.pc_activity_logs to authenticated;
grant update (full_name, phone) on public.pc_profiles to authenticated;
grant select, insert, update, delete on public.pc_categories, public.pc_products, public.pc_product_images, public.pc_coupons, public.pc_reviews to authenticated;
grant select, update on public.pc_orders, public.pc_settings to authenticated;
grant insert on public.pc_downloads to authenticated;
