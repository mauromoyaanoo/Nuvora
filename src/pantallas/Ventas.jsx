import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabase'

const mxn = n => Number(n).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })
const hoy = () => new Date().toLocaleDateString('en-CA')
const PAGOS = [['efectivo', 'Efectivo'], ['transferencia', 'Transferencia'], ['tarjeta', 'Tarjeta'], ['fiado', 'Fiado (por cobrar)']]
const PAGO = Object.fromEntries(PAGOS)
const SEL = '*, clientes(nombre, tipo), productos(nombre, presentacion)'
const sel = { font: 'inherit', padding: '12px 14px', borderRadius: 14, border: '1px solid var(--linea)', background: 'var(--campo)', color: 'inherit' }
const nuevo = () => ({ fecha: hoy(), cliente_id: '', producto_id: '', cantidad: '1', precio: '', forma_pago: 'efectivo' })

const filtros = { texto:'', desde:'', hasta:'', canal:'', pago:'', estado:'' }
const normalizar = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const folio = v => 'V-' + String(v.id).padStart(6,'0')
const canal = v => !v.cliente_id ? 'Mostrador' : ({ hogar:'Hogar', tienda:'Tienda' }[v.clientes?.tipo] || 'Sin dato')
const estado = v => v.forma_pago === 'fiado' ? 'Por cobrar' : 'Pagada'
const ordenar = (a,b) => b.fecha.localeCompare(a.fecha) || b.id-a.id

// Sin un vínculo directo, exigir coincidencia completa y no reutilizar ventas.
export function agrupar(ventas, pedidos, clientes) {
  const ids = new Map()
  for (const c of clientes) {
    const nombre = normalizar(c.nombre)
    ids.set(nombre, ids.has(nombre) ? null : c.id)
  }
  const clave = (id,fecha,p,n,precio) => [id,fecha,p,n,Math.round(precio*100)].join(':')
  const disponibles = new Map()
  for (const v of ventas) {
    const k = clave(v.cliente_id,v.fecha,v.producto_id,v.cantidad,v.precio)
    if (!disponibles.has(k)) disponibles.set(k,[])
    disponibles.get(k).push(v)
  }
  const grupos = []
  for (const p of pedidos) {
    const id = p.cliente_id ?? ids.get(normalizar(p.cliente))
    if (!id || !p.productos.length) continue
    const usadas = new Map()
    const filas = p.productos.map(x=>{
      const k = clave(id,p.entrega,x.id,x.cantidad,x.precio)
      const n = usadas.get(k) || 0
      usadas.set(k,n+1)
      return disponibles.get(k)?.at(-1-n)
    })
    if (filas.some(v=>!v)) continue
    for (const [k,n] of usadas) disponibles.get(k).length -= n
    grupos.push({codigo:'P-'+String(p.id).padStart(5,'0'), filas, pedido:p})
  }
  for (const libres of disponibles.values()) {
    for (const v of libres) grupos.push({codigo:folio(v), filas:[v]})
  }
  return grupos.sort((a,b)=>ordenar(a.filas[0],b.filas[0]))
}

async function historial(pedidos=false) {
  const filas = []
  for (;;) {
    const consulta = pedidos
      ? supabase.from('pedidos').select('id,cliente,cliente_id,entrega,productos').eq('estado','Entregado').order('id')
      : supabase.from('ventas').select(SEL).order('fecha', { ascending:false }).order('id', { ascending:false })
    const { data, error } = await consulta.range(filas.length, filas.length+499)
    if (error) return { error }
    filas.push(...data)
    if (data.length < 500) return { data:filas }
  }
}

export default function Ventas({config}) {
  const mostrador = config.canales.includes('mostrador')
  const inicial = () => ({...nuevo(),forma_pago:config.pagos[0]})
  const [q, filtrar] = useState(filtros)
  const [limite, ampliar] = useState(30)
  const [abierto, abrir] = useState(true)
  const cambiar = k => e => { filtrar({...q, [k]:e.target.value}); ampliar(30); setBorrar(null) }
  const [ventas, setVentas] = useState(null)
  const [clientes, setClientes] = useState([])
  const [productos, setProductos] = useState([])
  const [pedidos, setPedidos] = useState([])
  const grupos = useMemo(()=>agrupar(ventas || [],pedidos,clientes),[ventas,pedidos,clientes])
  const [error, setError] = useState('')
  const [f, setF] = useState(inicial)
  const [borrar, setBorrar] = useState(null)
  const set = k => e => setF({ ...f, [k]: e.target.value })

  useEffect(() => {
    Promise.all([
      historial(),
      supabase.from('clientes').select('id, nombre, tipo').order('nombre'),
      supabase.from('productos').select('id, nombre, presentacion, precio, stock'),
      historial(true),
    ]).then(([v, c, p, pedidos]) => {
      const e = v.error || c.error || p.error || pedidos.error
      if (e) { setError(e.message); return }
      p.data.sort((a, b) => a.nombre.localeCompare(b.nombre) || parseFloat(a.presentacion) - parseFloat(b.presentacion))
      setPedidos(pedidos.data); setVentas(v.data); setClientes(c.data); setProductos(p.data)
    })
  }, [])

  function elegirProducto(e) {
    const p = productos.find(x => String(x.id) === e.target.value)
    setF({ ...f, producto_id: e.target.value, precio: p ? String(p.precio) : '' })
  }

  async function agregar(e) {
    e.preventDefault()
    const { data, error } = await supabase.from('ventas').insert({
      fecha: f.fecha,
      cliente_id: f.cliente_id ? Number(f.cliente_id) : null,
      producto_id: Number(f.producto_id),
      cantidad: Number(f.cantidad),
      precio: Number(f.precio),
      forma_pago: f.forma_pago,
    }).select(SEL).single()
    if (error) setError(error.message)
    else {
      setError('')
      setVentas([data, ...ventas].sort(ordenar))
      filtrar(filtros)
      abrir(false)
      moverLitros(data, -1)
      setF({ ...inicial(), fecha: f.fecha })
    }
  }

  async function eliminar(v) {
    const { error } = await supabase.from('ventas').delete().eq('id', v.id)
    if (error) setError(error.message)
    else {
      setError('')
      setVentas(ventas.filter(x => x.id !== v.id))
      moverLitros(v, 1)
      setBorrar(null)
    }
  }

  if (error && !ventas) return <p className="error" role="alert">{error}</p>
  if (!ventas) return <p className="nota">Cargando ventas…</p>

  function moverLitros(venta, signo) {
    const item = productos.find(p=>p.id===venta.producto_id)
    if (!item) return
    const base = productos.filter(p=>p.nombre===item.nombre).sort((a,b)=>a.id-b.id)[0]
    setProductos(prev=>prev.map(p=>p.id===base.id ? {...p,stock:p.stock+signo*parseFloat(item.presentacion)*venta.cantidad}:p))
  }
  const elegido = productos.find(p => String(p.id) === f.producto_id)
  const disponibles = productos.filter(p=>p.nombre===elegido?.nombre).reduce((s,p)=>s+Number(p.stock),0)
  const litros = elegido ? parseFloat(elegido.presentacion)*Number(f.cantidad) : 0
  const texto = normalizar(q.texto).replace(/^#/, '')
  const visibles = grupos.filter(({codigo,filas}) => {
    const v = filas[0]
    return (!q.desde || v.fecha >= q.desde) && (!q.hasta || v.fecha <= q.hasta) &&
      (!q.canal || canal(v) === q.canal) &&
      filas.some(x=>(!q.pago || x.forma_pago===q.pago) && (!q.estado || estado(x)===q.estado)) &&
      filas.some(x=>normalizar([codigo,folio(x),x.clientes?.nombre || 'Mostrador',x.productos?.nombre,x.productos?.presentacion].join(' ')).includes(texto))
  })
  const partidas = visibles.flatMap(g=>g.filas)
  const suma = filas => mxn(filas.reduce((a,v)=>a+Math.round(Number(v.total)*100),0)/100)

  return (
    <div className="operacion">
      <header><h2>Historial de ventas de inventario físico</h2>
        <button aria-expanded={abierto} onClick={()=>abrir(!abierto)}>{abierto ? 'Ocultar nueva venta' : '+ Nueva venta'}</button>
      </header>
      <div className="indicadores">
        <article className="prod-grupo"><h2>Total de ventas</h2><strong>{suma(partidas)}</strong></article>
        <article className="prod-grupo"><h2>Operaciones</h2><strong>{visibles.length}</strong></article>
        <article className="prod-grupo"><h2>Por cobrar</h2><strong>{suma(partidas.filter(v=>v.forma_pago==='fiado'))}</strong></article>
      </div>
      {abierto && <form className="prod-nuevo" onSubmit={agregar}>
        <label>Fecha<input type="date" required value={f.fecha} onChange={set('fecha')} /></label>
        <label>Cliente
          <select required={!mostrador} value={f.cliente_id} onChange={set('cliente_id')} style={sel}>
            <option value="">{mostrador?'Sin cliente (mostrador)':'Selecciona cliente'}</option>
            {clientes.filter(c=>config.canales.includes(c.tipo)).map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </select>
        </label>
        <label>Producto
          <select required value={f.producto_id} onChange={elegirProducto} style={sel}>
            <option value="">Elige un producto</option>
            {productos.map(p => <option key={p.id} value={p.id}>{p.nombre} · {p.presentacion}</option>)}
          </select>
        </label>
        <label>Cantidad de envases<input type="number" min="1" step="1" required inputMode="numeric" value={f.cantidad} onChange={set('cantidad')} /></label>
        <label>Precio c/u ($)<input type="number" min="0" step="0.5" required inputMode="decimal" value={f.precio} onChange={set('precio')} /></label>
        <label>Forma de pago
          <select value={f.forma_pago} onChange={set('forma_pago')} style={sel}>
            {PAGOS.filter(([k])=>config.pagos.includes(k)).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
          </select>
        </label>
        {elegido && <p className={litros>disponibles?'error':'nota'}>
          Disponibles {disponibles} L · Venta de {litros} L · {litros>disponibles?'Litros insuficientes':'Quedarán '+(disponibles-litros)+' L'}
        </p>}
        <button disabled={litros>disponibles}>Registrar venta</button>
      </form>}
      {error && <p className="error" role="alert">{error}</p>}

      <section className="prod-grupo busqueda">
        <label className="consulta">Buscar<input type="search" placeholder="Folio, cliente o producto" value={q.texto} onChange={cambiar('texto')}/></label>
        <label>Desde<input type="date" value={q.desde} max={q.hasta} onChange={cambiar('desde')}/></label>
        <label>Hasta<input type="date" value={q.hasta} min={q.desde} onChange={cambiar('hasta')}/></label>
        <label>Canal<select value={q.canal} onChange={cambiar('canal')}>
          <option value="">Todos</option>{['Mostrador','Hogar','Tienda','Sin dato'].map(c=><option key={c}>{c}</option>)}
        </select></label>
        <label>Método de pago<select value={q.pago} onChange={cambiar('pago')}>
          <option value="">Todos</option>{PAGOS.map(([k,t])=><option key={k} value={k}>{t}</option>)}
        </select></label>
        <label>Estado<select value={q.estado} onChange={cambiar('estado')}>
          <option value="">Todos</option><option>Pagada</option><option>Por cobrar</option>
        </select></label>
        <button onClick={()=>{filtrar(filtros); ampliar(30)}}>Limpiar filtros</button>
      </section>
      <small className="nota">Los filtros muestran operaciones completas. El canal se toma del tipo de cliente y el fiado se cuenta como pendiente.</small>
      {!visibles.length && <p className="vacio">{!ventas.length ? 'Aún no hay ventas. El primer folio aparecerá al registrar una venta.' : 'Sin coincidencias. Prueba con otros filtros.'}</p>}
      {visibles.slice(0,limite).map(({codigo,filas}) => {
        const venta = filas[0]
        const pendiente = filas.some(x=>x.forma_pago==='fiado')
        return <article className="prod-grupo comprobante" key={codigo}>
          <header><b className="folio">{codigo}</b><time>{venta.fecha}</time><strong>{suma(filas)}</strong></header>
          <h2>{venta.clientes?.nombre || 'Mostrador'}</h2>
          <p className="nota">{canal(venta)} · {[...new Set(filas.map(x=>PAGO[x.forma_pago]))].join(' / ')} · <b className={pendiente?'pendiente':'disponible'}>{pendiente?'Por cobrar':'Pagada'}</b></p>
          <details style={{marginTop:16}} onToggle={e=>{if(!e.currentTarget.open) setBorrar(null)}}>
            <summary style={{cursor:'pointer',fontWeight:500}}>Ver detalle · {filas.length} {filas.length===1?'producto':'productos'}</summary>
            {filas.map(v=><footer key={v.id}>
              <div style={{flex:'1 1 200px'}}>
                <b>{v.cantidad} × {v.productos?.nombre || 'Producto sin datos'} · {v.productos?.presentacion}</b>
                <div className="nota">{folio(v)} · {mxn(v.precio)} c/u · {PAGO[v.forma_pago]}</div>
              </div>
              <b>{mxn(v.total)}</b>
              {borrar===v.id ? <>
                <button onClick={()=>eliminar(v)}>Sí, borrar {folio(v)}</button>
                <button onClick={()=>setBorrar(null)}>Cancelar</button>
              </> : <button className="secundario" onClick={()=>setBorrar(v.id)}>Borrar</button>}
            </footer>)}
          </details>
        </article>
      })}
      {visibles.length>limite && <button onClick={()=>ampliar(limite+30)}>Ver más ventas ({visibles.length-limite} restantes)</button>}
    </div>
  )
}
