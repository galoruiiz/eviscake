-- ============================================================
-- Evis Cake — Lista de compras del panel admin
-- Correr UNA SOLA VEZ en: Supabase Dashboard → SQL Editor → New query
-- (después de 001_schema.sql, que crea la función is_admin()).
-- ============================================================

create table if not exists shopping_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  quantity text not null default '',
  -- precio estimado de la línea completa (no por unidad); null = sin precio
  price numeric check (price is null or price >= 0),
  type text not null default 'otros'
    check (type in ('ingredientes', 'packaging', 'equipamiento', 'otros')),
  purchased boolean not null default false,
  -- lo que realmente se pagó (se carga al comprar); null = todavía no cargado
  paid_price numeric check (paid_price is null or paid_price >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_shopping_items_updated_at on shopping_items;
create trigger trg_shopping_items_updated_at
  before update on shopping_items
  for each row execute function set_updated_at();

-- Solo el admin puede ver y editar la lista (el público no tiene acceso)
alter table shopping_items enable row level security;

drop policy if exists "admin_manage_shopping_items" on shopping_items;
create policy "admin_manage_shopping_items" on shopping_items
  for all using (is_admin()) with check (is_admin());
