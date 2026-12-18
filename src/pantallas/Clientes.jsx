import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

const VACIO = { nombre: '', tipo: 'hogar', telefono: '', direccion: '', notas: '' }
const TABS = [['todos', 'Todos'], ['hogar', 'Hogares'], ['tienda', 'Tiendas']]

export default function Clientes() {
  const [lista, setLista] = useState(null)
  const [error, setError] = useState('')
  const [filtro, setFiltro] = useState('todos')
  const [f, setF] = useState(VACIO)
  const [borrar, setBorrar] = useState(null)
  const set = k => e => setF({ ...f, [k]: e.target.value })

  useEffect(() => {
    supabase.from('clientes').select('*').order('nombre').then(({ data, error }) => {
      if (error) setError(error.message); else setLista(data)
    })
  }, [])

  async function agregar(e) {
    e.preventDefault()
    const { data, error } = await supabase.from('clientes').insert({
      nombre: f.nombre.trim(), tipo: f.tipo,
      telefono: f.telefono.trim() || null,
      direccion: f.direccion.trim() || null,
      notas: f.notas.trim() || null,
    }).select().single()
    if (error) setError(error.message)
    else {
      setError('')
      setLista([...lista, data].sort((a, b) => a.nombre.localeCompare(b.nombre)))
      setF(VACIO)
    }
  }

  async function eliminar(id) {
    const { error } = await supabase.from('clientes').delete().eq('id', id)
    if (error) setError(error.message)
    else { setError(''); setLista(lista.filter(c => c.id !== id)); setBorrar(null) }
  }

  if (error && !lista) return <p className="error" role="alert">{error}</p>
  if (!lista) return <p className="nota">Cargando clientes…</p>

  const visibles = lista.filter(c => filtro === 'todos' || c.tipo === filtro)

  return (
    <>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
        {TABS.map(([k, t]) => (
          <button key={k} onClick={() => setFiltro(k)} style={{ opacity: filtro === k ? 1 : 0.5 }}>{t}</button>
        ))}
      </div>

      {visibles.length === 0 && <p className="nota">Aún no hay clientes aquí. Agrega el primero abajo.</p>}

      {visibles.map(c => (
        <section className="prod-grupo" key={c.id}>
          <h2>{c.nombre} <small style={{ color: 'var(--suave)', fontWeight: 400 }}>· {c.tipo === 'tienda' ? 'Tienda' : 'Hogar'}</small></h2>
          {c.telefono && <p style={{ margin: '4px 0' }}><a href={'tel:' + c.telefono}>{c.telefono}</a></p>}
          {c.direccion && <p style={{ margin: '4px 0' }}>{c.direccion}</p>}
          {c.notas && <p className="nota" style={{ margin: '4px 0' }}>{c.notas}</p>}
          <div style={{ marginTop: 12 }}>
            {borrar === c.id ? (
              <>
                <button onClick={() => eliminar(c.id)}>Sí, borrar</button>{' '}
                <button onClick={() => setBorrar(null)} style={{ opacity: 0.6 }}>Cancelar</button>
              </>
            ) : (
              <button onClick={() => setBorrar(c.id)} style={{ opacity: 0.6 }}>Borrar</button>
            )}
          </div>
        </section>
      ))}

      <form className="prod-nuevo" onSubmit={agregar}>
        <label>Nombre<input required value={f.nombre} onChange={set('nombre')} /></label>
        <label>Tipo
          <select value={f.tipo} onChange={set('tipo')} style={{ font: 'inherit', padding: '12px 14px', borderRadius: 14, border: '1px solid var(--linea)', background: 'var(--campo)', color: 'inherit' }}>
            <option value="hogar">Hogar</option>
            <option value="tienda">Tienda</option>
          </select>
        </label>
        <label>Teléfono<input type="tel" value={f.telefono} onChange={set('telefono')} /></label>
        <label>Dirección<input value={f.direccion} onChange={set('direccion')} /></label>
        <label>Notas<input value={f.notas} onChange={set('notas')} /></label>
        <button>Agregar cliente</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  )
}
