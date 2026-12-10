-- Wishlist: productos que quiero comprar (links, fotos de Pinterest, etc.)
create table public.wishlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text,
  url text,
  image_url text,
  image_path text,
  price numeric,
  currency text not null default 'ARS',
  store text,
  category text,
  notes text,
  priority smallint not null default 2 check (priority between 1 and 3),
  bought boolean not null default false,
  created_at timestamptz not null default now()
);
create index wishlist_user_idx on public.wishlist(user_id);
alter table public.wishlist enable row level security;
create policy "own wishlist" on public.wishlist for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
