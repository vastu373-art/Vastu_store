-- VASTU complete Supabase schema. Run in SQL Editor. Safe to re-run.
create extension if not exists pgcrypto;
create table if not exists public.admins(user_id uuid primary key references auth.users(id) on delete cascade,created_at timestamptz not null default now());
create table if not exists public.products(id uuid primary key default gen_random_uuid(),name text not null check(char_length(name) between 1 and 120),price numeric(12,2) not null check(price>=0),category text not null,image_url text,description text default '',active boolean not null default true,created_at timestamptz not null default now());
create table if not exists public.product_media(id uuid primary key default gen_random_uuid(),product_id uuid not null references public.products(id) on delete cascade,media_type text not null check(media_type in('image','video')),media_url text not null,sort_order integer not null default 0,created_at timestamptz not null default now());
create table if not exists public.store_settings(id integer primary key default 1 check(id=1),whatsapp text default '',email text default '',cod_enabled boolean not null default true,online_enabled boolean not null default false,store_address text default '',delivery_fee numeric(12,2) not null default 0 check(delivery_fee>=0),minimum_order numeric(12,2) not null default 0 check(minimum_order>=0),announcement text default '');
alter table public.store_settings add column if not exists store_address text default '';
alter table public.store_settings add column if not exists delivery_fee numeric(12,2) not null default 0;
alter table public.store_settings add column if not exists minimum_order numeric(12,2) not null default 0;
alter table public.store_settings add column if not exists announcement text default '';
insert into public.store_settings(id) values(1) on conflict(id) do nothing;
create table if not exists public.orders(id uuid primary key default gen_random_uuid(),customer_name text not null check(char_length(customer_name) between 1 and 80),phone text not null check(char_length(phone) between 10 and 16),address text not null check(char_length(address) between 5 and 500),payment_method text not null default 'cod' check(payment_method='cod'),items jsonb not null,subtotal numeric(12,2) not null default 0 check(subtotal>=0),delivery_fee numeric(12,2) not null default 0 check(delivery_fee>=0),total numeric(12,2) not null check(total>=0),status text not null default 'new' check(status in('new','processing','shipped','completed','cancelled')),tracking_token text not null,created_at timestamptz not null default now());
alter table public.orders add column if not exists subtotal numeric(12,2) not null default 0;
alter table public.orders add column if not exists delivery_fee numeric(12,2) not null default 0;
alter table public.orders add column if not exists tracking_token text;
-- Existing legacy rows receive a random non-guessable token; customers cannot enumerate them.
update public.orders set tracking_token=encode(gen_random_bytes(32),'hex') where tracking_token is null;
alter table public.orders alter column tracking_token set not null;
do $$ begin if not exists(select 1 from pg_constraint where conname='orders_tracking_token_unique' and conrelid='public.orders'::regclass) then alter table public.orders add constraint orders_tracking_token_unique unique(tracking_token); end if; end $$;
alter table public.orders enable row level security;alter table public.admins enable row level security;alter table public.products enable row level security;alter table public.product_media enable row level security;alter table public.store_settings enable row level security;
drop policy if exists "Admins read own membership" on public.admins;create policy "Admins read own membership" on public.admins for select to authenticated using(user_id=auth.uid());
drop policy if exists "Public read active products" on public.products;create policy "Public read active products" on public.products for select to anon,authenticated using(active=true or exists(select 1 from public.admins a where a.user_id=auth.uid()));
drop policy if exists "Admins manage products" on public.products;create policy "Admins manage products" on public.products for all to authenticated using(exists(select 1 from public.admins a where a.user_id=auth.uid())) with check(exists(select 1 from public.admins a where a.user_id=auth.uid()));
drop policy if exists "Public read active product media" on public.product_media;create policy "Public read active product media" on public.product_media for select to anon,authenticated using(exists(select 1 from public.products p where p.id=product_media.product_id and p.active=true) or exists(select 1 from public.admins a where a.user_id=auth.uid()));
drop policy if exists "Admins manage product media" on public.product_media;create policy "Admins manage product media" on public.product_media for all to authenticated using(exists(select 1 from public.admins a where a.user_id=auth.uid())) with check(exists(select 1 from public.admins a where a.user_id=auth.uid()));
drop policy if exists "Public read store settings" on public.store_settings;create policy "Public read store settings" on public.store_settings for select to anon,authenticated using(true);
drop policy if exists "Admins update store settings" on public.store_settings;create policy "Admins update store settings" on public.store_settings for update to authenticated using(exists(select 1 from public.admins a where a.user_id=auth.uid())) with check(exists(select 1 from public.admins a where a.user_id=auth.uid()));
drop policy if exists "Public create COD order" on public.orders;create policy "Public create COD order" on public.orders for insert to anon,authenticated with check(payment_method='cod' and status='new' and char_length(customer_name) between 1 and 80 and char_length(phone) between 10 and 16 and char_length(address) between 5 and 500 and length(tracking_token)>=40);
drop policy if exists "Admins read orders" on public.orders;create policy "Admins read orders" on public.orders for select to authenticated using(exists(select 1 from public.admins a where a.user_id=auth.uid()));
drop policy if exists "Admins update orders" on public.orders;create policy "Admins update orders" on public.orders for update to authenticated using(exists(select 1 from public.admins a where a.user_id=auth.uid())) with check(exists(select 1 from public.admins a where a.user_id=auth.uid()));
-- Customer can retrieve only one order when both its UUID and private 256-bit token match.
create or replace function public.get_customer_order(p_order_id uuid,p_tracking_token text)
returns jsonb language sql security definer set search_path=public as $$
 select jsonb_build_object('id',o.id,'created_at',o.created_at,'status',o.status,'total',o.total,'items',o.items)
 from public.orders o where o.id=p_order_id and o.tracking_token=p_tracking_token limit 1;
$$;
revoke all on function public.get_customer_order(uuid,text) from public;
grant execute on function public.get_customer_order(uuid,text) to anon,authenticated;
-- Public read buckets; only approved admins can upload/update/delete objects.
insert into storage.buckets(id,name,public) values('product-images','product-images',true),('product-videos','product-videos',true) on conflict(id) do update set public=true;
drop policy if exists "VASTU public media read" on storage.objects;create policy "VASTU public media read" on storage.objects for select to anon,authenticated using(bucket_id in('product-images','product-videos'));
drop policy if exists "VASTU admins media insert" on storage.objects;create policy "VASTU admins media insert" on storage.objects for insert to authenticated with check(bucket_id in('product-images','product-videos') and exists(select 1 from public.admins a where a.user_id=auth.uid()));
drop policy if exists "VASTU admins media update" on storage.objects;create policy "VASTU admins media update" on storage.objects for update to authenticated using(bucket_id in('product-images','product-videos') and exists(select 1 from public.admins a where a.user_id=auth.uid())) with check(bucket_id in('product-images','product-videos') and exists(select 1 from public.admins a where a.user_id=auth.uid()));
drop policy if exists "VASTU admins media delete" on storage.objects;create policy "VASTU admins media delete" on storage.objects for delete to authenticated using(bucket_id in('product-images','product-videos') and exists(select 1 from public.admins a where a.user_id=auth.uid()));
-- Admin setup: create Auth user, then INSERT its UUID into public.admins. Never expose service_role keys.
-- IMPORTANT: online payment deliberately remains disabled; COD order totals still need server-side validation before live commercial use.
