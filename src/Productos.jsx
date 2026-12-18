import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import './productos.css'

function Fila({ p, onSaved }) {
  const [v, setV] = useState({ precio: p.precio ?? '', costo: p.costo ?? '', stock: p.stock ?? 0 })
  const [error, setError] = useState('')

  async function guardar(k) {
    const nuevo = k === 'costo' ? (v.costo === '' ? null : Number(v.costo)) : Number(v[k] || 0)
    if (nuevo === p[k]) return
    const { error } = await supabase.from('productos').update({ [k]: nuevo }).eq('id', p.id)
    if (error) setError('No se guardó: ' + error.message)
    else { setError(''); onSaved({ ...p, [k]: nuevo }) }
  }

  const margen = v.costo !== '' && Number(v.precio) > 0
    ? Math.round((1 - Number(v.costo) / Number(v.precio)) * 100) : null
  const campo = (k, etiqueta, paso) => (
    <label>{etiqueta}
      <input type="number" min="0" step={paso} inputMode="decimal" value={v[k]}
        onChange={e => setV({ ...v, [k]: e.target.value })} onBlur={() => guardar(k)} />
    </label>
  )

  return (
    <li className="prod-fila">
      <b>{p.presentacion}</b>
      {campo('precio', 'Precio ($)', '0.5')}
      {campo('costo', 'Costo ($)', '0.5')}
      {campo('stock', 'Stock', '1')}
      <span className="margen">{error || (margen == null ? 'Falta el costo' : `Margen ${margen}%`)}</span>
    </li>
  )
}

export default function Productos() {
  const [lista, setLista] = useState(null)
  const [error, setError] = useState('')
  const [nuevo, setNuevo] = useState({ nombre: '', presentacion: '', precio: '' })

  useEffect(() => {
    supabase.from('productos').select('*').then(({ data, error }) => {
      if (error) setError(error.message); else setLista(data)
    })
  }, [])

  async function agregar(e) {
    e.preventDefault()
    const { data, error } = await supabase.from('productos')
      .insert({ nombre: nuevo.nombre.trim(), presentacion: nuevo.presentacion.trim(), precio: Number(nuevo.precio || 0) })
      .select().single()
    if (error) setError(error.message)
    else { setError(''); setLista([...lista, data]); setNuevo({ nombre: '', presentacion: '', precio: '' }) }
  }

  if (error && !lista) return <p className="error" role="alert">{error}</p>
  if (!lista) return <p className="nota">Cargando productos…</p>

  const grupos = {}
  lista.forEach(p => { (grupos[p.nombre] ||= []).push(p) })
  const orden = (a, b) => parseFloat(a.presentacion) - parseFloat(b.presentacion)

  return (
    <>
      <p className="nota">Cambia precio, costo o stock y se guarda solo al salir del campo.</p>
      {Object.entries(grupos).map(([nombre, items]) => (
        <section className="prod-grupo" key={nombre}>
          <h2>{nombre}</h2>
          <ul className="prod">
            {items.sort(orden).map(p => (
              <Fila key={p.id} p={p} onSaved={u => setLista(lista.map(x => x.id === u.id ? u : x))} />
            ))}
          </ul>
        </section>
      ))}
      <form className="prod-nuevo" onSubmit={agregar}>
        <label>Producto nuevo<input required value={nuevo.nombre} onChange={e => setNuevo({ ...nuevo, nombre: e.target.value })} /></label>
        <label>Presentación<input required placeholder="1 L" value={nuevo.presentacion} onChange={e => setNuevo({ ...nuevo, presentacion: e.target.value })} /></label>
        <label>Precio ($)<input required type="number" min="0" step="0.5" inputMode="decimal" value={nuevo.precio} onChange={e => setNuevo({ ...nuevo, precio: e.target.value })} /></label>
        <button>Agregar producto</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  )
}
