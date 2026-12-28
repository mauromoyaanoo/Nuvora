create table public.prospectos (
  id bigint primary key,
  nombre text not null,
  giro text not null,
  zona text not null,
  domicilio text not null,
  telefono text not null,
  whatsapp text not null default '' check (whatsapp = '' or whatsapp ~ '^[0-9]{10}$'),
  instagram text not null default '',
  correo text not null default '',
  estado text not null default 'Por contactar' check (estado in ('Por contactar','Contactado','Interesado','Cotizado','Cliente','Sin interés','No contactar')),
  seguimiento date,
  notas text not null default '',
  ultimo_contacto timestamptz
);
alter table public.prospectos enable row level security;
revoke all on public.prospectos from public, anon;
grant select, insert, update, delete on public.prospectos to authenticated;
create policy prospectos_propietario on public.prospectos for all to authenticated
using ((select public.acceso_nuvora())) with check ((select public.acceso_nuvora()));
