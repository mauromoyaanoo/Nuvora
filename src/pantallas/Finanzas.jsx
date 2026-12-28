import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import Reportes from './Reportes'
import { agrupar } from './Ventas'

const cent = x => Math.round(Number(x || 0) * 100)
const mx = n => n == null ? 'Por calcular' : (n / 100).toLocaleString('es-MX', {style:'currency', currency:'MXN'})
const suma = (xs, fn) => xs.reduce((n,x) => n + fn(x), 0)

async function leer(tabla, campos) {
  const filas = []
  for (;;) {
    const {data,error} = await supabase.from(tabla).select(campos).order('id').range(filas.length, filas.length+499)
    if (error) throw error
    filas.push(...data)
    if (data.length < 500) return filas
  }
}

function calcular([ventas,pedidos,clientes,gastos]) {
  const meses = new Map()
  const registrar = (fecha, venta, cobro) => {
    const mes = fecha?.slice(0,7) || 'Sin fecha'
    if (!meses.has(mes)) meses.set(mes,{venta:0,cobro:0})
    const fila = meses.get(mes)
    fila.venta += venta
    fila.cobro += cobro
  }
  const entregados = pedidos.filter(p => p.estado === 'Entregado')
  const ligados = new Set()
  let pagadas = 0, fiado = 0, anticipos = 0, abonos = 0, activos = 0, entregas = 0
  for (const {filas,pedido} of agrupar(ventas,entregados,clientes)) {
    const importe = suma(filas,v=>cent(v.total))
    const pago = suma(filas,v=>v.forma_pago==='fiado' ? 0 : cent(v.total))
    const recibido = pedido ? cent(pedido.anticipo)+cent(pedido.abonos) : 0
    if (pedido) ligados.add(pedido.id)
    // Una venta liquidada tiene prioridad sobre el mismo pago anotado en Pedidos.
    const extra = Math.min(importe-pago,Math.max(0,recibido-pago))
    const anticipo = Math.min(extra,cent(pedido?.anticipo))
    pagadas += pago
    anticipos += anticipo
    abonos += extra-anticipo
    fiado += importe-pago-extra
    registrar(filas[0].fecha,importe,pago+extra)
  }
  for (const p of pedidos) {
    if (ligados.has(p.id)) continue
    const recibido = cent(p.anticipo)+cent(p.abonos)
    anticipos += cent(p.anticipo)
    abonos += cent(p.abonos)
    const saldo = Math.max(0,cent(p.total)-recibido)
    if (p.estado === 'Entregado') entregas += saldo
    else activos += saldo
    if (recibido) registrar(p.entrega,0,recibido)
  }
  const ingreso = suma(ventas,v=>cent(v.total))
  const costo = ventas.some(v=>v.productos?.costo == null) ? null : suma(ventas,v=>cent(v.productos.costo)*v.cantidad)
  const compras = gastos.filter(g=>g.notas?.startsWith('Proveedor: '))
  const proveedores = suma(compras,g=>cent(g.monto))
  const operativos = gastos.filter(g=>!g.notas?.startsWith('Proveedor: '))
  const imprevistos = suma(operativos.filter(g=>/imprevist/i.test(g.concepto+' '+g.notas)),g=>cent(g.monto))
  const otros = suma(operativos,g=>cent(g.monto))-imprevistos
  const neta = costo == null ? null : ingreso-costo-otros-imprevistos
  return {ingreso,costo,neta,imprevistos,otros,proveedores,pagadas,anticipos,abonos,fiado,activos,entregas,
    cobrado:pagadas+anticipos+abonos, pendiente:fiado+activos+entregas, meses:[...meses].sort(([a],[b])=>a.localeCompare(b))}
}

function Cuadro({titulo,filas,total,nota}) {
  return <section className="prod-grupo">
    <h2>{titulo}</h2>
    <dl>{[...filas,total].map(([nombre,n])=><div key={nombre}><dt>{nombre}</dt><dd>{mx(n)}</dd></div>)}</dl>
    {nota && <small className="nota">{nota}</small>}
  </section>
}

export default function Finanzas({config}) {
  const [ver,mostrar] = useState(false)
  const [datos,guardar] = useState(null)
  const [r,resultado] = useState(null)
  const [error,avisar] = useState(false)
  useEffect(()=>{
    let vivo = true
    Promise.all([
      leer('ventas','id,fecha,cliente_id,producto_id,cantidad,precio,total,forma_pago,created_at,productos(costo,nombre,presentacion)'),
      leer('pedidos','id,cliente,cliente_id,productos,estado,entrega,total,anticipo,abonos'),
      leer('clientes','id,nombre'),leer('costos','id,fecha,created_at,categoria,concepto,monto,notas'),
      leer('productos','id,nombre,stock')
    ]).then(datos=>{if (vivo) {resultado(calcular(datos));guardar(datos)}}).catch(()=>{if(vivo) avisar(true)})
    return ()=>{vivo=false}
  },[])
  if (error) return <p className="error">No se pudieron cargar las finanzas. Vuelve a abrir la sección.</p>
  if (!r) return <p className="nota">Calculando finanzas…</p>
  const max = Math.max(1,...r.meses.flatMap(([,m])=>[m.venta,m.cobro]))
  return <div className="finanzas">
    <div className="periodos">
      <button aria-pressed={!ver} onClick={()=>mostrar(false)}>Resumen</button>
      <button aria-pressed={ver} onClick={()=>mostrar(true)}>Reportes</button>
    </div>
    {ver ? <Reportes negocio={config.negocio} datos={datos} calcular={calcular}/> : <>
    <p className="nota">Resumen histórico · MXN</p>
    <div className="indicadores">
      {[['Ingresos por ventas',r.ingreso],['Dinero cobrado',r.cobrado],['Utilidad neta estimada',r.neta]].map(([nombre,n])=>
        <article key={nombre} className="prod-grupo"><h2>{nombre}</h2><strong>{mx(n)}</strong></article>)}
    </div>
    <div className="balance">
      <Cuadro titulo="Ingresos y utilidad" filas={[['Ingresos por ventas',r.ingreso],['Costo de mercancía',r.costo],['Gastos imprevistos',r.imprevistos],['Otros gastos',r.otros]]}
        total={['Utilidad neta estimada',r.neta]} nota={r.costo == null ? 'Faltan costos en Inventario. Los imprevistos se identifican por la palabra “imprevisto” en Costos.' : 'Se usa el costo actual de Inventario. Marca los imprevistos con la palabra “imprevisto” en Costos.'}/>
      <Cuadro titulo="Por cobrar" filas={[['Ventas con pago pendiente',r.fiado],['Saldos de pedidos activos',r.activos],['Entregados sin venta vinculada',r.entregas]]}
        total={['Saldo pendiente',r.pendiente]} nota="Los pedidos activos se muestran por separado de las ventas registradas."/>
      <Cuadro titulo="Composición de lo cobrado" filas={[['Ventas pagadas',r.pagadas],['Anticipos',r.anticipos],['Abonos',r.abonos]]}
        total={['Total cobrado',r.cobrado]} nota="Los pagos que coinciden con una venta liquidada se incluyen solo en ventas pagadas."/>
      <Cuadro titulo="Compras pagadas a proveedores" filas={[['Dinero cobrado',r.cobrado],['Pagos a proveedores',r.proveedores],['Otros gastos e imprevistos',r.otros+r.imprevistos]]}
        total={['Flujo neto',r.cobrado-r.proveedores-r.otros-r.imprevistos]} nota="Las compras de Proveedores se consideran pagadas. Se descuentan del flujo, sin restarlas otra vez de la utilidad."/>
    </div>
    <section className="prod-grupo">
      <h2>Ventas registradas y dinero cobrado</h2>
      {!r.meses.length && <p className="nota">Sin ventas ni cobros registrados.</p>}
      {r.meses.map(([mes,m])=><div className="mes-fin" key={mes}>
        <b>{mes==='Sin fecha'?mes:new Date(mes+'-01T12:00:00').toLocaleDateString('es-MX',{month:'long',year:'numeric'})}</b>
        {['venta','cobro'].map(k=><div key={k}><span>{k==='venta'?'Ventas registradas':'Dinero cobrado'}</span><b>{mx(m[k])}</b>
          <i aria-hidden="true"><span style={{width:100*m[k]/max+'%'}}/></i></div>)}
      </div>)}
      <small className="nota">Por mes de venta o entrega. Los pedidos guardan pagos acumulados sin fecha de cobro individual.</small>
    </section>
    </>}
  </div>
}
