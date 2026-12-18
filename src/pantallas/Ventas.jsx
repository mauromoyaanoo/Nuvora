import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

const mxn = n => Number(n).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })
const hoy = () => new Date().toLocaleDateString('en-CA')
const PAGOS = [['efectivo', 'Efectivo'], ['transferencia', 'Transferencia'], ['tarjeta', 'Tarjeta'], ['fiado', 'Fiado (por cobrar)']]
const PAGO = Object.fromEntries(PAGOS)
const SEL = '*, clientes(nombre), productos(nombre, presentacion)'
const sel = { font: 'inherit', padding: '12px 14px', borderRadius: 14, border: '1px solid var(--linea)', background: 'var(--campo)', color: 'inherit' }
const nuevo = () => ({ fecha: hoy(), cliente_id: '', producto_id: '', cantidad: '1', precio: '', forma_pago: 'efectivo' })

export default function Ventas() {
  const [ventas, setVentas] = useState(null)
  const [clientes, setClientes] = useState([])
  const [productos, setProductos] = useState([])
  const [error, setError] = useState('')
  const [f, setF] = useState(nuevo())
  const [borrar, setBorrar] = useState(null)
  const set = k => e => setF({ ...f, [k]: e.target.value })

  useEffect(() => {
    Promise.all([
      supabase.from('ventas').select(SEL).order('fecha', { ascending: false }).order('id', { ascending: false }).limit(200),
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
      setVentas([data, ...ventas])
      setProductos(productos.map(p => p.id === data.producto_id ? { ...p, stock: p.stock - data.cantidad } : p))
      setF({ ...nuevo(), fecha: f.fecha })
    }
  }

  async function eliminar(v) {
    const { error } = await supabase.from('ventas').delete().eq('id', v.id)
    if (error) setError(error.message)
    else {
      setError('')
      setVentas(ventas.filter(x => x.id !== v.id))
      setProductos(productos.map(p => p.id === v.producto_id ? { ...p, stock: p.stock + v.cantidad } : p))
      setBorrar(null)
    }
  }

  if (error && !ventas) return <p className="error" role="alert">{error}</p>
  if (!ventas) return <p className="nota">Cargando ventas…</p>

  const mes = hoy().slice(0, 7)
  const suma = lista => lista.reduce((s, v) => s + Number(v.total), 0)
  const delMes = ventas.filter(v => v.fecha.startsWith(mes))
  const porCobrar = suma(ventas.filter(v => v.forma_pago === 'fiado'))
  const elegido = productos.find(p => String(p.id) === f.producto_id)
  const cifra = { fontSize: '1.9rem', fontWeight: 500, margin: 0 }

  return (
    <>
      <section className="prod-grupo" style={{ display: 'flex', gap: 40, flexWrap: 'wrap' }}>
        <div><p className="nota" style={{ margin: 0 }}>Vendido este mes</p><p style={cifra}>{mxn(suma(delMes))}</p></div>
        <div><p className="nota" style={{ margin: 0 }}>Ventas del mes</p><p style={cifra}>{delMes.length}</p></div>
        <div><p className="nota" style={{ margin: 0 }}>Por cobrar (fiado)</p><p style={cifra}>{mxn(porCobrar)}</p></div>
      </section>

      <form className="prod-nuevo" onSubmit={agregar}>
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
        <label>Cantidad<input type="number" min="1" step="1" required inputMode="numeric" value={f.cantidad} onChange={set('cantidad')} /></label>
        <label>Precio c/u ($)<input type="number" min="0" step="0.5" required inputMode="decimal" value={f.precio} onChange={set('precio')} /></label>
        <label>Forma de pago
          <select value={f.forma_pago} onChange={set('forma_pago')} style={sel}>
            {PAGOS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
          </select>
        </label>
        {elegido && Number(f.cantidad) > elegido.stock && (
          <p className="nota" style={{ flexBasis: '100%', margin: 0 }}>Ojo: en stock hay {elegido.stock} y estás vendiendo {f.cantidad}.</p>
        )}
        <button>Registrar venta</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}

      {ventas.length === 0 && <p className="nota" style={{ marginTop: 18 }}>Todavía no hay ventas. Registra la primera arriba.</p>}

      <div style={{ marginTop: 18 }}>
        {ventas.map(v => (
          <section className="prod-grupo" key={v.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0 }}>{v.cantidad} × {v.productos?.nombre} <small style={{ color: 'var(--suave)', fontWeight: 400 }}>· {v.productos?.presentacion}</small></h2>
              <strong>{mxn(v.total)}</strong>
            </div>
            <p className="nota" style={{ margin: '4px 0 0' }}>
              {v.fecha} · {v.clientes?.nombre || 'Sin cliente'} · {PAGO[v.forma_pago]}
            </p>
            <div style={{ marginTop: 10 }}>
              {borrar === v.id ? (
                <>
                  <button onClick={() => eliminar(v)}>Sí, borrar</button>{' '}
                  <button onClick={() => setBorrar(null)} style={{ opacity: 0.6 }}>Cancelar</button>
                </>
              ) : (
                <button onClick={() => setBorrar(v.id)} style={{ opacity: 0.6 }}>Borrar</button>
              )}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}
