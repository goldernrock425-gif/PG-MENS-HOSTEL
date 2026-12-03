-- Run this complete script in Supabase Dashboard > SQL Editor > New query.
-- Admins are explicitly allow-listed by auth user UUID in public.admin_users.
create extension if not exists pgcrypto;
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create or replace function public.is_hostel_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.admin_users where user_id = auth.uid()); $$;

create table if not exists public.rooms (
 id uuid primary key default gen_random_uuid(),
 name text not null, description text, price numeric(10,2), photo_url text,
 available boolean not null default true, published boolean not null default false,
 sort_order integer not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.enquiries (
 id uuid primary key default gen_random_uuid(),
 name text not null, phone text not null, room_type text, message text,
 status text not null default 'new' check(status in ('new','contacted','closed')),
 created_at timestamptz not null default now()
);
create table if not exists public.residents (
 id uuid primary key default gen_random_uuid(),
 name text not null, phone text, room_label text, move_in date,
 created_at timestamptz not null default now()
);
create table if not exists public.payments (
 id uuid primary key default gen_random_uuid(),
 resident_name text not null, amount numeric(10,2) not null check(amount > 0),
 payment_date date not null, payment_status text not null default 'pending' check(payment_status in ('paid','pending')),
 note text, created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.rooms enable row level security;
alter table public.enquiries enable row level security;
alter table public.residents enable row level security;
alter table public.payments enable row level security;

drop policy if exists "Admins manage admin allowlist" on public.admin_users;
create policy "Admins manage admin allowlist" on public.admin_users for select to authenticated using (public.is_hostel_admin());
drop policy if exists "Public read published rooms" on public.rooms;
create policy "Public read published rooms" on public.rooms for select to anon, authenticated using (published = true or public.is_hostel_admin());
drop policy if exists "Admins manage rooms" on public.rooms;
create policy "Admins manage rooms" on public.rooms for all to authenticated using (public.is_hostel_admin()) with check (public.is_hostel_admin());
drop policy if exists "Public submit enquiry" on public.enquiries;
create policy "Public submit enquiry" on public.enquiries for insert to anon, authenticated with check (char_length(name) between 1 and 80 and char_length(phone) between 8 and 20 and char_length(coalesce(message,'')) <= 1500);
drop policy if exists "Admins manage enquiries" on public.enquiries;
create policy "Admins manage enquiries" on public.enquiries for all to authenticated using (public.is_hostel_admin()) with check (public.is_hostel_admin());
drop policy if exists "Admins manage residents" on public.residents;
create policy "Admins manage residents" on public.residents for all to authenticated using (public.is_hostel_admin()) with check (public.is_hostel_admin());
drop policy if exists "Admins manage payments" on public.payments;
create policy "Admins manage payments" on public.payments for all to authenticated using (public.is_hostel_admin()) with check (public.is_hostel_admin());

-- Public room-photo bucket; only admins may upload/update/delete.
insert into storage.buckets(id,name,public) values ('hostel-media','hostel-media',true) on conflict(id) do nothing;
drop policy if exists "Public view hostel media" on storage.objects;
create policy "Public view hostel media" on storage.objects for select to anon, authenticated using (bucket_id='hostel-media');
drop policy if exists "Admins upload hostel media" on storage.objects;
create policy "Admins upload hostel media" on storage.objects for insert to authenticated with check (bucket_id='hostel-media' and public.is_hostel_admin());
drop policy if exists "Admins update hostel media" on storage.objects;
create policy "Admins update hostel media" on storage.objects for update to authenticated using (bucket_id='hostel-media' and public.is_hostel_admin()) with check (bucket_id='hostel-media' and public.is_hostel_admin());
drop policy if exists "Admins delete hostel media" on storage.objects;
create policy "Admins delete hostel media" on storage.objects for delete to authenticated using (bucket_id='hostel-media' and public.is_hostel_admin());

-- Optional starter room records. Update names, prices and photos in the admin page.
insert into public.rooms(name,description,price,published,sort_order) values
 ('Shared room','Comfortable shared living',null,true,1),
 ('Double sharing','More room, more privacy',null,true,2),
 ('Private room','Your own personal space',null,true,3);
