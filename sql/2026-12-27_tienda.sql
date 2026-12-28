-- Tienda de Nuvora. Las políticas privadas de pedidos siguen vigentes.
alter table public.pedidos
  add column if not exists telefono_web text,
  add column if not exists direccion_web text,
  add column if not exists referencia_web uuid,
  add column if not exists recibido_web timestamptz;
create unique index if not exists pedidos_ref_web on public.pedidos(referencia_web);
create index if not exists pedidos_recibidos on public.pedidos(recibido_web) where recibido_web is not null;

create or replace function public.catalogo_nuvora()
returns table(id bigint,nombre text,presentacion text,precio numeric)
language sql stable security definer set search_path='' as $$
  select p.id,p.nombre::text,p.presentacion::text,p.precio
  from public.productos p where p.precio>0
  order by p.nombre,p.id
$$;
revoke all on function public.catalogo_nuvora() from public,authenticated;
grant execute on function public.catalogo_nuvora() to anon;

create or replace function public.comprar_nuvora(
  referencia uuid, cliente_web text, telefono text, direccion text, fecha date, cesta jsonb
) returns uuid language plpgsql security definer set search_path='' as $$
declare
  titular uuid;
  hoy date := (now() at time zone 'America/Mexico_City')::date;
  detalle jsonb;
  importe numeric;
  cantidad_productos int;
begin
  if referencia is null or cliente_web is null or length(trim(cliente_web)) not between 2 and 90
     or cliente_web ~ '[[:cntrl:]]' or trim(cliente_web) ~ '^[=+@-]'
     or telefono is null or telefono !~ '^[0-9]{10}$' or length(direccion)>240
     or fecha is null or fecha not between hoy and hoy+60
     or cesta is null or jsonb_typeof(cesta)<>'array' or pg_column_size(cesta)>12000 then
    raise exception 'DATOS';
  end if;
  if jsonb_array_length(cesta) not between 1 and 50 then raise exception 'DATOS'; end if;
  perform pg_advisory_xact_lock(82147149);
  if exists(select from public.pedidos where referencia_web=referencia) then return referencia; end if;
  if (select count(*) from public.pedidos where recibido_web>now()-interval '10 minutes' and telefono_web=telefono)>=4
     or (select count(*) from public.pedidos where recibido_web>now()-interval '1 minute')>=30 then
    raise exception 'LIMITE';
  end if;
  select id into strict titular from auth.users where email_confirmed_at is not null and deleted_at is null;
  select jsonb_agg(jsonb_build_object('id',p.id::text,'nombre',p.nombre||' · '||p.presentacion,
           'cantidad',c.cantidad,'precio',p.precio,'costo',p.costo) order by p.id),
         sum(p.precio*c.cantidad),count(distinct p.id)
    into detalle,importe,cantidad_productos
    from jsonb_to_recordset(cesta) as c(id bigint,cantidad int,precio numeric)
    join public.productos p on p.id=c.id
    where p.precio>0 and c.precio=p.precio and c.cantidad between 1 and 99;
  if cantidad_productos<>jsonb_array_length(cesta) then raise exception 'CATALOGO'; end if;
  insert into public.pedidos(usuario,cliente,productos,entrega,estado,total,anticipo,abonos,
    telefono_web,direccion_web,referencia_web,recibido_web)
    values(titular,trim(cliente_web),detalle,fecha,'Pendiente',importe,0,0,
      telefono,nullif(trim(direccion),''),referencia,now());
  return referencia;
end $$;
revoke all on function public.comprar_nuvora(uuid,text,text,text,date,jsonb) from public,authenticated;
grant execute on function public.comprar_nuvora(uuid,text,text,text,date,jsonb) to anon;
notify pgrst,'reload schema';
