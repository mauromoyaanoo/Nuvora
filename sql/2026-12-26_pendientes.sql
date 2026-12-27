create table if not exists public.pendientes (
  id uuid primary key default gen_random_uuid(),
  usuario uuid not null default auth.uid() references auth.users(id),
  tipo text not null check (tipo in ('Tarea','Compra','Entrega','Proyecto')),
  titulo text not null check (length(trim(titulo)) > 0),
  fecha date,
  urgente boolean not null default false,
  terminado boolean not null default false,
  creado timestamptz not null default now()
);
alter table public.pendientes enable row level security;
revoke all on public.pendientes from anon, public;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='pendientes' and policyname='propios') then
    create policy propios on public.pendientes for all to authenticated
    using ((select auth.uid()) = usuario) with check ((select auth.uid()) = usuario);
  end if;
end $$;
grant select, insert, update, delete on public.pendientes to authenticated;
