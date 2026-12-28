import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import './productos.css'

function Fila({ p, onSaved }) {
  const [v, setV] = useState({ precio: p.precio ?? '', costo: p.costo ?? '' })
  const [error, setError] = useState('')

  async function guardar(k) {
    const nuevo = k === 'costo' ? (v.costo === '' ? null : Number(v.costo)) : Number(v[k] || 0)
    if (nuevo === p[k]) return
    const { error } = await supabase.from('productos').update({ [k]: nuevo }).eq('id', p.id)
    if (error) setError('No se guardó: ' + error.message)
    else { setError(''); onSaved({ id:p.id, [k]: nuevo }) }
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
      <span>{p.presentacion} por envase</span>
      <span className="margen">{error || (margen == null ? 'Falta el costo' : `Margen ${margen}%`)}</span>
    </li>
  )
}

export default function Productos({config}) {
  const [buscar, buscarPor] = useState('')
  const [estado, filtrar] = useState('')
  const [tam, elegir] = useState('')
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
    else { setError(''); setLista([...lista, data]); buscarPor(''); elegir(''); filtrar(''); setNuevo({ nombre: '', presentacion: '', precio: '' }) }
  }

  if (error && !lista) return <p className="error" role="alert">{error}</p>
  if (!lista) return <p className="nota">Cargando productos…</p>

  const normal = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
  const bases = new Map()
  for (const p of lista) {
    if (!bases.has(p.nombre) || p.id < bases.get(p.nombre).id) bases.set(p.nombre,p)
  }
  async function ajustar(e, base) {
    e.preventDefault()
    const stock = Number(e.currentTarget.elements.litros.value)
    const {data,error} = await supabase.from('productos').update({stock}).eq('id',base.id).eq('stock',base.stock).select('stock').maybeSingle()
    if (error || !data) return setError(error?.message || 'Las existencias cambiaron. Vuelve a abrir Inventario.')
    setError('')
    setLista(prev=>prev.map(p=>p.id===base.id ? {...p,stock:data.stock}:p))
  }
  const visibles = lista.filter(p => normal(p.nombre).includes(normal(buscar)) &&
    (!tam || p.presentacion===tam) && (!estado || (estado==='con' ? bases.get(p.nombre).stock>0 : bases.get(p.nombre).stock<=0)))
  const grupos = Object.create(null)
  visibles.forEach(p => { (grupos[p.nombre] ||= []).push(p) })
  const productos = Object.keys(grupos).map(n=>bases.get(n))
  const disponibles = productos.filter(p=>p.stock>0)
  const litros = productos.reduce((s,p)=>s+Number(p.stock),0)

  return (
    <div className="operacion">
      <header><h2>Inventario físico</h2><span className="nota">{Object.keys(grupos).length} productos · {visibles.length} presentaciones</span></header>
      <div className="indicadores">
        <article className="prod-grupo"><h2>Productos disponibles</h2><strong>{disponibles.length}</strong></article>
        <article className="prod-grupo"><h2>Volumen disponible</h2><strong>{litros} L</strong></article>
        <article className="prod-grupo"><h2>Productos agotados</h2><strong>{productos.length-disponibles.length}</strong></article>
      </div>
      <form className="prod-nuevo" onSubmit={agregar}>
        <label>Producto nuevo<input required value={nuevo.nombre} onChange={e => setNuevo({ ...nuevo, nombre: e.target.value })} /></label>
        <label>Presentación<input required placeholder="1 L" value={nuevo.presentacion} onChange={e => setNuevo({ ...nuevo, presentacion: e.target.value })} /></label>
        <label>Precio ($)<input required type="number" min="0" step="0.5" inputMode="decimal" value={nuevo.precio} onChange={e => setNuevo({ ...nuevo, precio: e.target.value })} /></label>
        <button>Agregar producto</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      <section className="prod-grupo busqueda">
        <label className="consulta">Buscar producto<input type="search" value={buscar} onChange={e=>buscarPor(e.target.value)} placeholder="Nombre del producto"/></label>
        <label>Presentación<select value={tam} onChange={e=>elegir(e.target.value)}>
          <option value="">Todas</option><option>1 L</option><option>5 L</option><option>20 L</option>
        </select></label>
        <label>Existencias<select value={estado} onChange={e=>filtrar(e.target.value)}>
          <option value="">Todas</option><option value="con">Disponibles</option><option value="sin">Agotadas</option>
        </select></label>
      </section>
      {!visibles.length && <p className="vacio">{lista.length ? 'No hay productos con estos filtros.' : 'Todavía no hay productos.'}</p>}
      {Object.entries(grupos).sort(([a],[b])=>a.localeCompare(b,'es')).map(([nombre,items]) => (
        <article className="prod-grupo existencia" key={nombre}>
          <header><h2>{nombre}</h2><strong>{bases.get(nombre).stock} L disponibles</strong></header>
          {Number(bases.get(nombre).stock)<=config.minimo && <p className="pendiente">{Number(bases.get(nombre).stock)===0?'Agotado':'Nivel bajo · Reponer pronto'}</p>}
          <progress style={{width:'100%',accentColor:'var(--acento)'}} aria-label={'Litros de '+nombre} max={Math.max(config.capacidad,bases.get(nombre).stock)} value={bases.get(nombre).stock}/>
          <p className="nota">Bote de 20 L · Todas las presentaciones comparten estos litros.</p>
          <details>
            <summary>Ajustar litros y precios</summary>
            <form className="fechas" onSubmit={e=>ajustar(e,bases.get(nombre))}>
              <label>Litros disponibles<input key={bases.get(nombre).stock} name="litros" type="number" required min="0" step="1" defaultValue={bases.get(nombre).stock}/></label>
              <button>Guardar litros</button>
            </form>
            <p className="nota">El precio y el costo se guardan al salir de cada campo.</p>
            <ul className="prod">{items.map(p=>
              <Fila key={p.id} p={p} onSaved={u=>setLista(prev=>prev.map(x=>x.id===u.id ? {...x,...u}:x))}/>
            )}</ul>
          </details>
        </article>
      ))}
    </div>
  )
}
