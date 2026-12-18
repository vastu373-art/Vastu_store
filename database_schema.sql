-- VASTU starter database for Supabase (PostgreSQL)
-- Run in Supabase SQL Editor. Review policies before accepting real customer orders.
create extension if not exists pgcrypto;

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  price numeric(12,2) not null check (price >= 0),
  category text not null,
  image_url text,
  description text default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  whatsapp text default '',
  email text default '',
  cod_enabled boolean not null default true,
  online_enabled boolean not null default false
);
insert into public.store_settings(id) values (1) on conflict (id) do nothing;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(customer_name) between 1 and 80),
  phone text not null check (char_length(phone) between 10 and 16),
  address text not null check (char_length(address) between 5 and 500),
  payment_method text not null default 'cod' check (payment_method = 'cod'),
  items jsonb not null,
  total numeric(12,2) not null check (total >= 0),
  status text not null default 'new' check (status in ('new','processing','shipped','completed','cancelled')),
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;
alter table public.products enable row level security;
alter table public.store_settings enable row level security;
alter table public.orders enable row level security;

-- Public visitors can see active products only.
drop policy if exists "Public read active products" on public.products;
create policy "Public read active products" on public.products for select using (active = true or exists (select 1 from public.admins a where a.user_id = auth.uid()));
-- Only an admin can create, edit or delete products.
drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products for all using (exists (select 1 from public.admins a where a.user_id = auth.uid())) with check (exists (select 1 from public.admins a where a.user_id = auth.uid()));

-- Public can read non-secret store contact/checkout settings; only admins may change them.
drop policy if exists "Public read store settings" on public.store_settings;
create policy "Public read store settings" on public.store_settings for select using (true);
drop policy if exists "Admins update store settings" on public.store_settings;
create policy "Admins update store settings" on public.store_settings for update using (exists (select 1 from public.admins a where a.user_id = auth.uid())) with check (exists (select 1 from public.admins a where a.user_id = auth.uid()));

-- A customer can submit a COD order; customers cannot read or edit orders.
drop policy if exists "Public create COD order" on public.orders;
create policy "Public create COD order" on public.orders for insert with check (
  payment_method = 'cod' and status = 'new'
  and char_length(customer_name) between 1 and 80
  and char_length(phone) between 10 and 16
  and char_length(address) between 5 and 500
);
drop policy if exists "Admins read orders" on public.orders;
create policy "Admins read orders" on public.orders for select using (exists (select 1 from public.admins a where a.user_id = auth.uid()));
drop policy if exists "Admins update orders" on public.orders;
create policy "Admins update orders" on public.orders for update using (exists (select 1 from public.admins a where a.user_id = auth.uid())) with check (exists (select 1 from public.admins a where a.user_id = auth.uid()));

-- Admin membership is deliberately not self-service. Create the admin user in Supabase Auth,
-- then add their UUID to public.admins using the SQL Editor as the project owner.
-- Do NOT expose a service_role key in website files.


-- Product photo uploads (run after creating the public bucket).
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read product photos" on storage.objects;
create policy "Public read product photos" on storage.objects for select
using (bucket_id = 'product-images');

drop policy if exists "Admins upload product photos" on storage.objects;
create policy "Admins upload product photos" on storage.objects for insert
with check (bucket_id = 'product-images' and exists (select 1 from public.admins a where a.user_id = auth.uid()));

drop policy if exists "Admins update product photos" on storage.objects;
create policy "Admins update product photos" on storage.objects for update
using (bucket_id = 'product-images' and exists (select 1 from public.admins a where a.user_id = auth.uid()))
with check (bucket_id = 'product-images' and exists (select 1 from public.admins a where a.user_id = auth.uid()));

drop policy if exists "Admins delete product photos" on storage.objects;
create policy "Admins delete product photos" on storage.objects for delete
using (bucket_id = 'product-images' and exists (select 1 from public.admins a where a.user_id = auth.uid()));
