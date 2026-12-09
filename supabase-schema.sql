-- Run this in Supabase SQL Editor.
-- 1) Create an Auth user for yourself in Supabase Dashboard > Authentication > Users.
-- 2) Copy that user's UUID and run the INSERT at the bottom.
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  details text not null,
  tag text default 'OUR FLEET',
  photo_url text,
  sort_order integer not null default 1,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.site_settings (
  id integer primary key check (id=1),
  phone text,
  whatsapp_number text,
  email text
);
insert into public.site_settings(id,phone,whatsapp_number,email)
values(1,'0326 5913619','923265913619','raotransportservices@gmail.com')
on conflict(id) do nothing;

create or replace function public.is_rao_admin()
returns boolean language sql stable security definer
set search_path = public
as $$ select exists(select 1 from public.admin_users where user_id = auth.uid()); $$;

alter table public.admin_users enable row level security;
alter table public.vehicles enable row level security;
alter table public.site_settings enable row level security;

create policy "Admins can read admin list" on public.admin_users
for select to authenticated using (public.is_rao_admin());

create policy "Public can read active vehicles" on public.vehicles
for select to anon, authenticated using (active = true or public.is_rao_admin());
create policy "Admins can insert vehicles" on public.vehicles
for insert to authenticated with check (public.is_rao_admin());
create policy "Admins can update vehicles" on public.vehicles
for update to authenticated using (public.is_rao_admin()) with check (public.is_rao_admin());
create policy "Admins can delete vehicles" on public.vehicles
for delete to authenticated using (public.is_rao_admin());

create policy "Public can read site settings" on public.site_settings
for select to anon, authenticated using (true);
create policy "Admins can insert site settings" on public.site_settings
for insert to authenticated with check (public.is_rao_admin());
create policy "Admins can update site settings" on public.site_settings
for update to authenticated using (public.is_rao_admin()) with check (public.is_rao_admin());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('vehicle-photos','vehicle-photos',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do nothing;
create policy "Public can view vehicle photos" on storage.objects
for select to anon, authenticated using (bucket_id='vehicle-photos');
create policy "Admins can upload vehicle photos" on storage.objects
for insert to authenticated with check (bucket_id='vehicle-photos' and public.is_rao_admin());
create policy "Admins can update vehicle photos" on storage.objects
for update to authenticated using (bucket_id='vehicle-photos' and public.is_rao_admin())
with check (bucket_id='vehicle-photos' and public.is_rao_admin());
create policy "Admins can delete vehicle photos" on storage.objects
for delete to authenticated using (bucket_id='vehicle-photos' and public.is_rao_admin());

-- After creating your Auth user, replace YOUR-AUTH-USER-UUID with its actual UUID:
-- insert into public.admin_users(user_id) values ('YOUR-AUTH-USER-UUID');
