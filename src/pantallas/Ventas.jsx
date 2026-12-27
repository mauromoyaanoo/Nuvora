import { useEffect, useState } from 'react'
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

async function historial() {
  const filas = []
  for (;;) {
    const { data, error } = await supabase.from('ventas').select(SEL)
      .order('fecha', { ascending:false }).order('id', { ascending:false })
      .range(filas.length, filas.length+499)
    if (error) return { error }
    filas.push(...data)
    if (data.length < 500) return { data:filas }
  }
}

export default function Ventas() {
  const [q, filtrar] = useState(filtros)
  const [limite, ampliar] = useState(30)
  const [abierto, abrir] = useState(true)
  const cambiar = k => e => { filtrar({...q, [k]:e.target.value}); ampliar(30); setBorrar(null) }
  const [ventas, setVentas] = useState(null)
  const [clientes, setClientes] = useState([])
  const [productos, setProductos] = useState([])
  const [error, setError] = useState('')
  const [f, setF] = useState(nuevo())
  const [borrar, setBorrar] = useState(null)
  const set = k => e => setF({ ...f, [k]: e.target.value })

  useEffect(() => {
    Promise.all([
      historial(),
      supabase.from('clientes').select('id, nombre').order('nombre'),
      supabase.from('productos').select('id, nombre, presentacion, precio, stock'),
    ]).then(([v, c, p]) => {
      const e = v.error || c.error || p.error
      if (e) { setError(e.message); return }
      p.data.sort((a, b) => a.nombre.localeCompare(b.nombre) || parseFloat(a.presentacion) - parseFloat(b.presentacion))
      setVentas(v.data); setClientes(c.data); setProductos(p.data)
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
      setF({ ...nuevo(), fecha: f.fecha })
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
  const visibles = ventas.filter(v =>
    (!q.desde || v.fecha >= q.desde) && (!q.hasta || v.fecha <= q.hasta) &&
    (!q.pago || v.forma_pago === q.pago) && (!q.canal || canal(v) === q.canal) &&
    (!q.estado || estado(v) === q.estado) &&
    normalizar([folio(v), v.clientes?.nombre || 'Mostrador', v.productos?.nombre, v.productos?.presentacion].join(' ')).includes(texto))
  const suma = filas => mxn(filas.reduce((a,v)=>a+Math.round(Number(v.total)*100),0)/100)

  return (
    <div className="operacion">
      <header><h2>Historial de ventas de inventario físico</h2>
        <button aria-expanded={abierto} onClick={()=>abrir(!abierto)}>{abierto ? 'Ocultar nueva venta' : '+ Nueva venta'}</button>
      </header>
      <div className="indicadores">
        <article className="prod-grupo"><h2>Total de ventas</h2><strong>{suma(visibles)}</strong></article>
        <article className="prod-grupo"><h2>Operaciones</h2><strong>{visibles.length}</strong></article>
        <article className="prod-grupo"><h2>Por cobrar</h2><strong>{suma(visibles.filter(v=>v.forma_pago==='fiado'))}</strong></article>
      </div>
      {abierto && <form className="prod-nuevo" onSubmit={agregar}>
        <label>Fecha<input type="date" required value={f.fecha} onChange={set('fecha')} /></label>
        <label>Cliente
          <select value={f.cliente_id} onChange={set('cliente_id')} style={sel}>
            <option value="">Sin cliente (mostrador)</option>
            {clientes.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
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
            {PAGOS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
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
      <small className="nota">Las cifras corresponden a los filtros. El canal se toma del tipo de cliente y el fiado se cuenta como pendiente.</small>
      {!visibles.length && <p className="vacio">{!ventas.length ? 'Aún no hay ventas. El primer folio aparecerá al registrar una venta.' : 'Sin coincidencias. Prueba con otros filtros.'}</p>}
      {visibles.slice(0,limite).map(v => (
        <article className="prod-grupo comprobante" key={v.id}>
          <header><b className="folio">{folio(v)}</b><time>{v.fecha}</time><strong>{mxn(v.total)}</strong></header>
          <h2>{v.cantidad} × {v.productos?.nombre || 'Producto sin datos'} · {v.productos?.presentacion}</h2>
          <span className="nota">{v.clientes?.nombre || 'Sin cliente'} · {canal(v)} · {PAGO[v.forma_pago]}</span>
          <footer><b className={v.forma_pago==='fiado'?'pendiente':'disponible'}>{estado(v)}</b>
            {borrar===v.id ? <>
              <button onClick={()=>eliminar(v)}>Sí, borrar {folio(v)}</button>
              <button onClick={()=>setBorrar(null)}>Cancelar</button>
            </> : <button className="secundario" onClick={()=>setBorrar(v.id)}>Borrar</button>}
          </footer>
        </article>
      ))}
      {visibles.length>limite && <button onClick={()=>ampliar(limite+30)}>Ver más ventas ({visibles.length-limite} restantes)</button>}
    </div>
  )
}
