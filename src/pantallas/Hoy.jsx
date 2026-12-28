import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

const fechaLocal = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-')
const tipos = ['Tarea','Compra','Entrega','Proyecto']

export default function Hoy({ pagina, config }) {
  const [ahora, reloj] = useState(new Date())
  const [lista, poner] = useState(null)
  const [error, avisar] = useState('')
  const [ocupado, esperar] = useState(false)
  const [version, recargar] = useState(0)
  const portada = pagina === 'hoy'
  const proyectos = pagina === 'proyectos'
  const hoy = fechaLocal(ahora)
  const hora = ahora.getHours()
  const saludo = hora < 6 || hora >= 19 ? 'Buenas noches' : hora < 12 ? 'Buenos días' : 'Buenas tardes'

  useEffect(() => {
    const volver = () => { reloj(new Date()); recargar(n => n+1) }
    const timer = setInterval(() => reloj(new Date()), 30000)
    window.addEventListener('focus', volver)
    return () => { clearInterval(timer); window.removeEventListener('focus', volver) }
  }, [])

  useEffect(() => {
    let vivo = true
    async function cargar() {
      const [t,p] = await Promise.all([
        supabase.from('pendientes').select('id,tipo,titulo,fecha,urgente').eq('terminado',false).order('creado'),
        supabase.from('pedidos').select('id,cliente,entrega,estado,productos').neq('estado','Entregado')
      ])
      if (!vivo) return
      if (t.error || p.error) { avisar('No se pudieron actualizar los pendientes.'); return }
      avisar('')
      poner([...t.data, ...p.data.map(x => ({
        id:x.id, tipo:'Pedido', titulo:x.cliente, estado:x.estado, fecha:x.entrega?.slice(0,10),
        detalle:x.productos.map(y => y.cantidad+' × '+y.nombre).join(' · ')
      }))])
    }
    cargar()
    return () => { vivo = false }
  }, [version])

  async function guardar(e, id) {
    e.preventDefault()
    const form = e.currentTarget
    const datos = new FormData(form)
    if (!id && !datos.get('titulo').trim()) return avisar('Escribe el pendiente.')
    esperar(true)
    const tabla = supabase.from('pendientes')
    const consulta = id ? tabla.update({terminado:true}).eq('id',id) : tabla.insert({
      tipo:datos.get('tipo'), titulo:datos.get('titulo').trim(), fecha:datos.get('fecha') || null,
      urgente:datos.has('urgente')
    })
    const {error} = await consulta.select('id').single()
    esperar(false)
    if (error) return avisar('No se pudo guardar el cambio.')
    if (!id) { form.reset(); form.closest('details').open = false }
    recargar(n => n+1)
  }

  const visibles = (lista || []).filter(x => portada || (proyectos ? x.tipo === 'Proyecto' : ['Tarea','Compra','Entrega'].includes(x.tipo)))
    .sort((a,b) => (a.fecha || 'z').localeCompare(b.fecha || 'z'))
  const prioridad = x => Boolean(x.urgente || (x.fecha && x.fecha <= hoy))
  const urgentes = visibles.filter(prioridad)
  const resto = visibles.filter(x => !prioridad(x))
  const total = visibles.length
  return <div className="hoy">
    {portada && <header>
      <p className="nota">Hoy, {ahora.toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p>
      <h2>{saludo}, <span>{config.nombre}</span></h2>
      {lista && <p>{total === 0 ? 'Estás al día.' : total === 1 ? 'Tienes 1 pendiente que requiere tu atención.' : 'Tienes '+total+' pendientes que requieren tu atención.'}</p>}
    </header>}
    {error && <p className="error" role="alert">{error} <button onClick={() => recargar(n => n+1)}>Reintentar</button></p>}
    {!lista && !error && <p>Cargando pendientes…</p>}
    {lista && portada && <div className="conteos">
      {[['agenda','Tareas abiertas',total-visibles.filter(x => ['Proyecto','Pedido'].includes(x.tipo)).length],
        ['pedidos','Pedidos activos',visibles.filter(x => x.tipo==='Pedido').length],
        ['proyectos','Proyectos activos',visibles.filter(x => x.tipo==='Proyecto').length]].map(([id,nombre,n]) =>
        <a className="prod-grupo" key={id} href={'#'+id}><strong>{n}</strong>{nombre}</a>)}
    </div>}
    <details className="prod-grupo">
      <summary>＋ {proyectos ? 'Nuevo proyecto' : 'Nuevo pendiente'}</summary>
      <form onSubmit={e => guardar(e)}>
        <label>Tipo<select name="tipo">{tipos.filter(t => portada || (proyectos === (t === 'Proyecto'))).map(t => <option key={t}>{t}</option>)}</select></label>
        <label>Descripción<textarea name="titulo" required placeholder="¿Qué necesitas hacer?" /></label>
        <label>Fecha opcional<input type="date" name="fecha" /></label>
        <label className="prioridad"><input name="urgente" type="checkbox" /> Urgente</label>
        <button disabled={ocupado}>Guardar</button>
      </form>
    </details>
    <div className={portada?'resumen-dia':'lista-dia'}>
    {lista && [['Urgente',urgentes],['Próximos y sin fecha',resto]].map(([titulo,items]) =>
      !items.length && titulo !== 'Urgente' ? null : <section key={titulo} className="prod-grupo">
        <h2>{titulo} · {items.length}</h2>
        {!items.length && <p className="nota">{total ? 'Sin urgencias por ahora.' : 'Sin pendientes abiertos.'}</p>}
        {items.map(x => <article key={x.tipo+x.id}>
          <div>
            <small className={prioridad(x)?'pendiente':'nota'}>{x.tipo} {x.estado && '· '+x.estado} · {x.fecha === hoy ? 'Hoy' : x.fecha ? (x.fecha<hoy?'Vencido · ':'')+x.fecha.split('-').reverse().join('/') : 'Sin fecha'}</small>
            <b>{x.titulo}</b>{x.detalle && <p>{x.detalle}</p>}
          </div>
          {x.tipo === 'Pedido' ? <a href="#pedidos">Ver pedidos →</a> :
            <form onSubmit={e => guardar(e,x.id)}><button className="secundario" disabled={ocupado}>Completar</button></form>}
        </article>)}
      </section>)}
    {lista && portada && <section className="prod-grupo pulso">
      <h2>Prioridad del día</h2>
      <div style={{'--nivel':(total?100*urgentes.length/total:0)+'%'}}><strong>{urgentes.length}</strong></div>
      <p className="nota">{urgentes.length} de {total} pendientes urgentes</p>
    </section>}
    </div>
  </div>
}
