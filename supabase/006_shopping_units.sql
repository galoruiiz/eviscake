-- ============================================================
-- Evis Cake — Multiplicador de unidades en la lista de compras
-- Correr UNA SOLA VEZ en: Supabase Dashboard → SQL Editor → New query
-- (después de 005_shopping_list.sql).
-- ============================================================

-- Cuántas unidades se compraron; el gasto del ítem = paid_price × units
alter table shopping_items
  add column if not exists units integer not null default 1 check (units >= 1);
