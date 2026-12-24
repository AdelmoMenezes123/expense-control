-- Expense Control: schema inicial para Supabase
-- Execute no SQL Editor do projeto Supabase.

create extension if not exists pgcrypto;

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  amount_cents bigint not null check (amount_cents <> 0),
  type text not null check (type in ('income', 'expense')),
  category text not null default 'Outros',
  payment_method text,
  installments_current integer check (installments_current is null or installments_current > 0),
  installments_total integer check (installments_total is null or installments_total > 0),
  transaction_date date not null default current_date,
  source text not null default 'manual',
  external_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (type = 'income' and amount_cents > 0)
    or (type = 'expense' and amount_cents < 0)
  ),
  check (
    installments_current is null
    or installments_total is null
    or installments_current <= installments_total
  )
);

create index if not exists transactions_user_date_idx
  on public.transactions (user_id, transaction_date desc);

-- Índice único completo (não parcial): o upsert com ON CONFLICT do app
-- precisa dele. Linhas com external_id nulo não conflitam entre si.
create unique index if not exists transactions_user_external_id_idx
  on public.transactions (user_id, source, external_id);

alter table public.transactions enable row level security;

drop policy if exists "Users can read own transactions" on public.transactions;
create policy "Users can read own transactions"
  on public.transactions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own transactions" on public.transactions;
create policy "Users can insert own transactions"
  on public.transactions
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own transactions" on public.transactions;
create policy "Users can update own transactions"
  on public.transactions
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own transactions" on public.transactions;
create policy "Users can delete own transactions"
  on public.transactions
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
