create table public.pedidos (
  id bigint generated always as identity primary key,
  usuario uuid not null default auth.uid(),
  cliente text not null check (trim(cliente) <> ''),
  productos jsonb not null check (jsonb_array_length(productos) > 0),
  entrega date not null,
  estado text not null check (estado in ('Pendiente','Solicitado','Entregado')),
  total numeric(14,2) not null check (total >= 0),
  anticipo numeric(14,2) not null default 0 check (anticipo >= 0),
  abonos numeric(14,2) not null default 0 check (abonos >= 0),
  check (anticipo + abonos <= total)
);
alter table public.pedidos enable row level security;
create policy propios on public.pedidos for all to authenticated
using (usuario = auth.uid()) with check (usuario = auth.uid());
grant select, insert, update, delete on public.pedidos to authenticated;
grant usage on sequence public.pedidos_id_seq to authenticated;
