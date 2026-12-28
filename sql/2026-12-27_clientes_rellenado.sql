alter table public.pedidos
  add column if not exists cliente_id bigint references public.clientes(id) on delete set null,
  add column if not exists rellenado boolean not null default false;
create index if not exists pedidos_cliente_idx on public.pedidos(cliente_id);

create or replace function nuvora_privado.normalizar(valor text)
returns text language sql immutable set search_path='' as $$
  select trim(regexp_replace(translate(lower(coalesce(valor,'')),'áéíóúü','aeiouu'),'[[:space:]]+',' ','g'))
$$;
revoke all on function nuvora_privado.normalizar(text) from public,anon;

create or replace function public.comprar_nuvora(
  referencia uuid, cliente_web text, telefono text, direccion text, fecha date, cesta jsonb
) returns uuid language plpgsql security definer set search_path='' as $$
declare
  titular uuid;
  ficha bigint;
  coincidencias int;
  sin_celular int;
  destino text := nullif(trim(direccion),'');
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
  -- El bloqueo de la compra serializa las altas simultáneas.
  with candidatos as (
    select c.id, regexp_replace(coalesce(c.telefono,''),'[^0-9]','','g') as cel,
      nuvora_privado.normalizar(c.direccion) as domicilio
    from public.clientes c
    where nuvora_privado.normalizar(c.nombre)=nuvora_privado.normalizar(cliente_web)
  )
  select count(*) filter(where cel in (telefono,'52'||telefono,'521'||telefono)),
    count(*) filter(where cel=''),
    coalesce(min(id) filter(where cel in (telefono,'52'||telefono,'521'||telefono)
      and destino is not null and domicilio=nuvora_privado.normalizar(destino)),
      min(id) filter(where cel in (telefono,'52'||telefono,'521'||telefono)))
  into coincidencias,sin_celular,ficha from candidatos;
  if coincidencias=0 and sin_celular=0 then
    insert into public.clientes(nombre,telefono,direccion,tipo)
    values(trim(cliente_web),telefono,destino,'hogar') returning id into ficha;
  end if;
  insert into public.pedidos(usuario,cliente,productos,entrega,estado,total,anticipo,abonos,
    telefono_web,direccion_web,referencia_web,recibido_web,cliente_id,rellenado)
    values(titular,trim(cliente_web),detalle,fecha,'Pendiente',importe,0,0,
      telefono,destino,referencia,now(),ficha,coalesce(cesta->0->'rellenado'='true'::jsonb,false));
  return referencia;
end $$;
revoke all on function public.comprar_nuvora(uuid,text,text,text,date,jsonb) from public,authenticated;
grant execute on function public.comprar_nuvora(uuid,text,text,text,date,jsonb) to anon;
notify pgrst,'reload schema';

-- Solo la cuenta titular puede confirmar una ficha sin celular.
create or replace function public.confirmar_cliente_web(pedido bigint,ficha bigint)
returns void language plpgsql security invoker set search_path='' as $$
declare p public.pedidos%rowtype;
begin
  perform pg_advisory_xact_lock(82147149);
  select * into strict p from public.pedidos where id=pedido and referencia_web is not null
    and cliente_id is null for update;
  update public.clientes c set telefono=p.telefono_web,
    direccion=coalesce(nullif(trim(c.direccion),''),p.direccion_web)
    where c.id=ficha and coalesce(trim(c.telefono),'')=''
      and nuvora_privado.normalizar(c.nombre)=nuvora_privado.normalizar(p.cliente);
  if not found then raise exception 'Verifica la ficha del cliente'; end if;
  update public.pedidos set cliente_id=ficha where cliente_id is null
    and telefono_web=p.telefono_web
    and nuvora_privado.normalizar(cliente)=nuvora_privado.normalizar(p.cliente);
end $$;
grant execute on function nuvora_privado.normalizar(text) to authenticated;
revoke all on function public.confirmar_cliente_web(bigint,bigint) from public,anon;
grant execute on function public.confirmar_cliente_web(bigint,bigint) to authenticated;
notify pgrst,'reload schema';
