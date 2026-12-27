import { useEffect, useState, useRef } from 'react'
import { supabase } from '../supabase'

const iso = d => [d.getFullYear(), d.getMonth()+1, d.getDate()].map(n => String(n).padStart(2,'0')).join('-')
const fecha = s => new Date(s+'T12:00:00')
const dia = s => fecha(s).toLocaleDateString('es-MX', { day:'numeric', month:'short', year:'numeric' })
const pesos = n => (n/100).toLocaleString('es-MX', { style:'currency', currency:'MXN' })
const centavos = n => Math.round(Number(n)*100)
const suma = filas => filas.reduce((a,v) => a + centavos(v.total), 0)
const filtros = ['Este mes','Esta semana','Hoy','Personalizado']

async function leer(tabla, campos, inicio, fin) {
  const filas = []
  for (;;) {
    let q = supabase.from(tabla).select(campos).order('id')
    if (inicio) q = q.gte('fecha', inicio).lte('fecha', fin)
    const { data, error } = await q.range(filas.length, filas.length+499)
    if (error) throw error
    filas.push(...data)
    if (data.length < 500) return filas
  }
}

function Grafica({ ventas, desde, hasta }) {
  const dias = Math.round((fecha(hasta)-fecha(desde))/86400000)+1
  const paso = Math.ceil(dias/16)
  const barras = Array.from({length:Math.ceil(dias/paso)}, (_,i) => {
    const d = fecha(desde)
    d.setDate(d.getDate()+i*paso)
    const inicio = iso(d)
    d.setDate(d.getDate()+Math.min(paso,dias-i*paso)-1)
    return { inicio, fin:iso(d), total:0 }
  })
  for (const v of ventas) {
    const indice = Math.floor(Math.round((fecha(v.fecha)-fecha(desde))/86400000)/paso)
    barras[indice].total += centavos(v.total)
  }
  const max = Math.max(1,...barras.map(b => b.total))
  const [activo, elegir] = useState(barras.findIndex(b => b.total === max))
  const actual = barras[activo] || barras[0]
  const detalle = b => dia(b.inicio)+(b.fin !== b.inicio ? ' – '+dia(b.fin) : '')+' · '+pesos(b.total)
  return <section className="prod-grupo grafica">
    <h2>Ventas por periodo</h2>
    <strong>{pesos(suma(ventas))}</strong>
    {ventas.length ? <>
      <p className="nota" aria-live="polite">{detalle(actual)}</p>
      <div className="barras">
        {barras.map((b,i) => <button key={b.inicio} aria-label={detalle(b)} title={detalle(b)}
          aria-pressed={b===actual} onClick={()=>elegir(i)} onMouseEnter={()=>elegir(i)} onFocus={()=>elegir(i)}>
          <span style={{height:Math.max(2,100*b.total/max)+'%'}} />
        </button>)}
      </div>
      <footer><span>{dia(desde)}</span>{desde!==hasta && <span>{dia(hasta)}</span>}</footer>
    </> : <p className="nota">Sin ventas en este periodo.</p>}
  </section>
}

function Resumen({ datos, desde, hasta, hoy, mes }) {
  const [ventas, gastos, productos, pedidos] = datos
  const periodo = ventas.filter(v => v.fecha>=desde && v.fecha<=hasta)
  const hoyVentas = ventas.filter(v => v.fecha===hoy)
  const delMes = ventas.filter(v => v.fecha>=mes && v.fecha<=hoy)
  const costos = new Map(productos.map(p => [p.id,p.costo]))
  const faltan = periodo.some(v => costos.get(v.producto_id)==null)
  const costo = periodo.reduce((a,v)=>a+centavos(costos.get(v.producto_id) ?? 0)*v.cantidad,0)
  const gasto = gastos.reduce((a,g)=>a+centavos(g.monto),0)
  const cifras = [
    ['Ventas del día',pesos(suma(hoyVentas)),hoyVentas.length+' registros hoy'],
    ['Ventas del mes',pesos(suma(delMes)),delMes.length+' registros este mes'],
    ['Utilidad estimada',faltan ? 'Sin calcular' : pesos(suma(periodo)-costo-gasto),faltan ? 'Faltan costos de producto' : 'Del periodo seleccionado'],
    ['Gastos del periodo',pesos(gasto),gastos.length+' registros'],
    ['Productos disponibles',productos.filter(p=>p.stock>0).length,'Productos con litros disponibles'],
    ['Pedidos pendientes',pedidos.filter(p=>p.estado!=='Entregado').length,'Pendientes y solicitados'],
  ]
  return <>
    <div className="indicadores">
      {cifras.map(([nombre,valor,nota])=><article key={nombre} className="prod-grupo">
        <h2>{nombre}</h2><strong>{valor}</strong><small>{nota}</small>
      </article>)}
    </div>
    <Grafica key={desde+hasta} ventas={periodo} desde={desde} hasta={hasta}/>
    <p className="nota">La utilidad resta a las ventas el costo actual de los productos vendidos y los gastos del periodo. Si un gasto ya está incluido en el costo del producto, se descuenta dos veces.</p>
  </>
}

export default function Inicio() {
  const [modo, cambiar] = useState('Este mes')
  const [ahora, actualizar] = useState(()=>new Date())
  const hoy = iso(ahora)
  const mes = hoy.slice(0,7)+'-01'
  const lunes = fecha(hoy)
  lunes.setDate(lunes.getDate()-(lunes.getDay()+6)%7)
  const [inicio, setInicio] = useState(mes)
  const [fin, setFin] = useState(hoy)
  const personalizado = modo==='Personalizado'
  const desde = personalizado ? inicio : modo==='Hoy' ? hoy : modo==='Esta semana' ? iso(lunes) : mes
  const hasta = personalizado ? fin : hoy
  const valido = desde && hasta && desde<=hasta
  const [datos, guardar] = useState(null)
  const anterior = useRef(null)
  const [aviso, notificar] = useState('')
  const [error, avisar] = useState('')
  useEffect(()=>{
    const refrescar = () => { if (!document.hidden) actualizar(new Date()) }
    const timer = setInterval(refrescar,60000)
    window.addEventListener('focus',refrescar)
    return ()=>{ clearInterval(timer); window.removeEventListener('focus',refrescar) }
  },[])
  useEffect(()=>{
    if (!valido) return
    let activo = true
    avisar('')
    notificar('')
    Promise.all([
      leer('ventas','id,fecha,total,cantidad,producto_id',desde<mes?desde:mes,hasta>hoy?hasta:hoy),
      leer('costos','monto',desde,hasta),
      leer('productos','id,costo,stock'),
      leer('pedidos','estado'),
    ]).then(filas=>{ if (!activo) return
      const datos = anterior.current
      if (datos?.desde===desde && datos.hasta===hasta && datos.hoy===hoy) {
        const ids = new Set(datos.filas[0].map(v=>v.id))
        const nuevas = filas[0].filter(v=>!ids.has(v.id) && v.fecha>=desde && v.fecha<=hasta)
        if (nuevas.length) notificar((nuevas.length===1 ? 'Nueva venta' : nuevas.length+' ventas nuevas')+' · '+pesos(suma(nuevas)))
      }
      anterior.current = {desde,hasta,hoy,filas}
      guardar(anterior.current) })
      .catch(e=>{ if (activo) avisar(e.message) })
    return ()=>{ activo=false }
  },[desde,hasta,hoy,ahora,valido])

  return <div className="resumen">
    <header>
      <p>Resumen de la operación {valido && (desde===hasta ? 'del '+dia(desde) : 'del '+dia(desde)+' al '+dia(hasta))}</p>
      <div className="periodos">{filtros.map(f=><button key={f} aria-pressed={modo===f} onClick={()=>cambiar(f)}>{f}</button>)}</div>
    </header>
    {personalizado && <div className="fechas">
      <label>Desde<input type="date" value={inicio} max={fin} onChange={e=>setInicio(e.target.value)}/></label>
      <label>Hasta<input type="date" value={fin} min={inicio} onChange={e=>setFin(e.target.value)}/></label>
    </div>}
    <div className="atajos">
      <a href="#ventas">＋ Nueva venta</a><a href="#productos">Agregar producto</a>
      <a href="#pedidos">Crear pedido</a>
      <a href="#compras">Registrar compras</a><a href="#costos">Registrar un gasto</a>
    </div>
    {aviso && <a role="status" href="#ventas" style={{color:'var(--texto)'}}>{aviso} · Ver ventas</a>}
    {!valido ? <p className="error">Elige un intervalo válido.</p> : error ?
      <p role="alert" className="error">{error} <button onClick={()=>actualizar(new Date())}>Reintentar</button></p> :
      datos?.desde===desde && datos.hasta===hasta && datos.hoy===hoy ?
      <Resumen datos={datos.filas} desde={desde} hasta={hasta} hoy={hoy} mes={mes}/> :
      <p className="nota">Cargando resumen…</p>}
  </div>
}
