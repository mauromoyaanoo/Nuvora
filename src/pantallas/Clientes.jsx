import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

const VACIO = { nombre: '', tipo: 'hogar', telefono: '', direccion: '', notas: '' }
const TABS = [['todos', 'Todos'], ['hogar', 'Hogares'], ['tienda', 'Tiendas']]

const normal = s => s.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const iniciales = s => s.trim().split(/\s+/).map(p=>p[0]).join('').toUpperCase()
const fecha = s => s ? new Date(s.length===10 ? s+'T12:00:00' : s).toLocaleDateString('es-MX',{day:'numeric',month:'short',year:'numeric'}) : '—'
const pesos = n => (n/100).toLocaleString('es-MX',{style:'currency',currency:'MXN'})

async function leer(tabla, campos) {
  const filas = []
  for (;;) {
    const {data,error} = await supabase.from(tabla).select(campos).order('id').range(filas.length,filas.length+499)
    if (error) throw error
    filas.push(...data)
    if (data.length<500) return filas
  }
}

function resumen(clientes, ventas, pedidos) {
  const porId = new Map(clientes.map(c=>[c.id,{...c, compras:0, importe:0, ultima:null}]))
  const porNombre = new Map()
  for (const c of porId.values()) {
    const nombre = normal(c.nombre)
    porNombre.set(nombre,porNombre.has(nombre) ? null : c)
  }
  const disponibles = new Map()
  const clave = (id,dia,producto,cantidad,precio) => [id,dia,producto,cantidad,Math.round(precio*100)].join(':')
  for (const v of ventas) {
    const c = porId.get(v.cliente_id)
    if (!c) continue
    c.compras++
    c.importe += Math.round(v.total*100)
    if (!c.ultima || c.ultima<v.fecha) c.ultima=v.fecha
    const k = clave(c.id,v.fecha,v.producto_id,v.cantidad,v.precio)
    disponibles.set(k,(disponibles.get(k)||0)+1)
  }
  // Solo agrupar un pedido completo si cada partida tiene una venta distinta.
  for (const p of pedidos) {
    const c = p.cliente_id ? porId.get(p.cliente_id) : porNombre.get(normal(p.cliente))
    if (!c || p.estado!=='Entregado' || p.productos.length<2) continue
    const requeridas = new Map()
    for (const x of p.productos) {
      const k = clave(c.id,p.entrega,x.id,x.cantidad,x.precio)
      requeridas.set(k,(requeridas.get(k)||0)+1)
    }
    if ([...requeridas].some(([k,n])=>(disponibles.get(k)||0)<n)) continue
    for (const [k,n] of requeridas) disponibles.set(k,disponibles.get(k)-n)
    c.compras -= p.productos.length-1
  }
  return [...porId.values()].sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'))
}

export default function Clientes() {
  const [busqueda, buscar] = useState('')
  const [lista, setLista] = useState(null)
  const [error, setError] = useState('')
  const [filtro, setFiltro] = useState('todos')
  const [f, setF] = useState(VACIO)
  const [borrar, setBorrar] = useState(null)
  const set = k => e => setF({ ...f, [k]: e.target.value })

  useEffect(() => {
    Promise.all([
      leer('clientes','*'),
      leer('ventas','id,cliente_id,fecha,total,producto_id,cantidad,precio'),
      leer('pedidos','id,cliente,cliente_id,entrega,estado,productos')
    ]).then(datos=>setLista(resumen(...datos))).catch(e=>setError(e.message))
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
      setLista([...lista, {...data,compras:0,importe:0,ultima:null}].sort((a, b) => a.nombre.localeCompare(b.nombre)))
      buscar('')
      setFiltro('todos')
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

  const q = normal(busqueda)
  const siglas = q.replace(/[.\s]/g,'')
  const visibles = lista.filter(c => (filtro === 'todos' || c.tipo === filtro) &&
    (normal(c.nombre).includes(q) || normal(iniciales(c.nombre)).startsWith(siglas)))

  return (
    <div className="operacion">
      <header><h2>Clientes registrados · {lista.length}</h2></header>
      <label>Buscar por nombre o iniciales
        <input type="search" placeholder="Ej. Evelyn o ES" value={busqueda} onChange={e=>{buscar(e.target.value); setBorrar(null)}}/>
      </label>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 0 }}>
        {TABS.map(([k, t]) => (
          <button key={k} aria-pressed={filtro===k} onClick={() => {setFiltro(k); setBorrar(null)}} style={{ opacity: filtro === k ? 1 : 0.5 }}>{t}</button>
        ))}
      </div>

      {visibles.length === 0 && <p className="nota">{lista.length ? 'No hay coincidencias con estos filtros.' : 'Aún no hay clientes registrados.'}</p>}

      {visibles.map(c => (
        <section className="prod-grupo" key={c.id}>
          <header style={{justifyContent:'flex-start',gap:12}}>
            <span className="folio" aria-hidden="true">{iniciales(c.nombre)}</span>
            <h2>{c.nombre}</h2>
            <small className="nota">{c.tipo==='tienda'?'Tienda':'Hogar'}</small>
          </header>
          <dl style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,140px),1fr))',gap:16}}>
            {[
              ['Teléfono',c.telefono ? <a href={'tel:'+c.telefono}>{c.telefono}</a> : 'Sin registrar'],
              ['Registro',fecha(c.created_at)],
              ['Compras',c.compras],
              ['Total comprado',pesos(c.importe)],
              ['Última compra',c.ultima ? fecha(c.ultima) : 'Sin compras']
            ].map(([titulo,valor])=><div key={titulo}>
              <dt className="nota">{titulo}</dt>
              <dd style={{margin:0,fontWeight:500}}>{valor}</dd>
            </div>)}
          </dl>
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

      <h2>Agregar cliente</h2>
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
    </div>
  )
}
