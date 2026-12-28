import { useState } from 'react'
import { agrupar } from './Ventas'

const tipos = ['Ventas','Inventario','Productos más vendidos','Gastos','Utilidad','Pedidos']
const periodos = ['Hoy','Semana','Mes','Año','Todo','Personalizado']
const fecha = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const hora = valor => valor ? new Date(valor).toLocaleTimeString('es-MX',{timeZone:'America/Mexico_City',hour12:false}) : 'Sin registro'
const pesos = n => n.toLocaleString('es-MX',{style:'currency',currency:'MXN'})
const dia = s => s.split('-').reverse().join('/')

function rango(periodo,desde,hasta) {
  const d = new Date()
  if (periodo==='Todo') return ['','']
  if (periodo==='Personalizado') return [desde,hasta]
  if (periodo==='Hoy') return [fecha(d),fecha(d)]
  if (periodo==='Semana') {
    d.setDate(d.getDate()-(d.getDay()+6)%7)
    const lunes = fecha(d)
    d.setDate(d.getDate()+6)
    return [lunes,fecha(d)]
  }
  if (periodo==='Año') return [d.getFullYear()+'-01-01',d.getFullYear()+'-12-31']
  return [fecha(new Date(d.getFullYear(),d.getMonth(),1)),fecha(new Date(d.getFullYear(),d.getMonth()+1,0))]
}

function construir(tipo,[ventas,pedidos,clientes,gastos,productos],inicio,fin,calcular) {
  const dentro = f => !inicio || (f>=inicio && f<=fin)
  const vs = ventas.filter(v=>dentro(v.fecha))
  const ps = pedidos.filter(p=>dentro(p.entrega)).sort((a,b)=>b.entrega.localeCompare(a.entrega))
  const gs = gastos.filter(g=>dentro(g.fecha)).sort((a,b)=>b.fecha.localeCompare(a.fecha))
  const cliente = new Map(clientes.map(c=>[c.id,c.nombre]))
  const grupos = agrupar(vs,ps.filter(p=>p.estado==='Entregado'),clientes)
  const producto = v => v.productos?.nombre || 'Sin producto'
  const nombre = v => [producto(v),v.productos?.presentacion].filter(Boolean).join(' · ')
  const cantidades = new Map()
  for (const v of vs) {
    const clave = producto(v)
    const x = cantidades.get(clave) || {piezas:0,litros:0,centavos:0}
    x.piezas += Number(v.cantidad)
    x.litros += Number(v.cantidad)*parseFloat(v.productos?.presentacion || 0)
    x.centavos += Math.round(v.total*100)
    cantidades.set(clave,x)
  }
  if (tipo==='Inventario') {
    const bases = new Map()
    for (const p of productos) if (!bases.has(p.nombre) || p.id<bases.get(p.nombre).id) bases.set(p.nombre,p)
    return {columnas:['Producto','Existencia actual (L)','Litros vendidos','Piezas vendidas'],
      filas:[...bases.values()].sort((a,b)=>a.nombre.localeCompare(b.nombre)).map(p=>[p.nombre,Number(p.stock),cantidades.get(p.nombre)?.litros||0,cantidades.get(p.nombre)?.piezas||0]),
      nota:'La existencia es la de hoy. El periodo filtra las salidas por ventas.'}
  }
  if (tipo==='Productos más vendidos') return {
    columnas:['Lugar','Producto','Litros vendidos','Piezas','Ingresos'],dinero:[4],
    filas:[...cantidades].sort((a,b)=>b[1].litros-a[1].litros || b[1].centavos-a[1].centavos)
      .map(([n,x],i)=>[i+1,n,x.litros,x.piezas,x.centavos/100]),nota:'Ordenados por litros vendidos, sumando todas las presentaciones.'}
  if (tipo==='Gastos') return {
    columnas:['Folio','Fecha','Hora de captura','Categoría','Concepto','Monto','Notas'],dinero:[5],
    filas:gs.map(g=>['G-'+String(g.id).padStart(5,'0'),g.fecha,hora(g.created_at),g.categoria,g.concepto,Number(g.monto),g.notas||'']),
    nota:'La hora corresponde al registro en NÚVORA, en horario de México central.'}
  if (tipo==='Pedidos') return {
    columnas:['Folio','Cliente','Fecha de entrega','Hora','Productos','Estado','Total','Anticipo','Abonos','Saldo'],dinero:[6,7,8,9],
    filas:ps.map(p=>['P-'+String(p.id).padStart(5,'0'),p.cliente,p.entrega,'Sin registro',p.productos.map(x=>x.cantidad+' × '+x.nombre).join('\n'),p.estado,Number(p.total),Number(p.anticipo),Number(p.abonos),Math.round((p.total-p.anticipo-p.abonos)*100)/100]),
    nota:'Por fecha de entrega. Los pedidos no tienen hora registrada.'}
  if (tipo==='Utilidad') {
    const r = calcular([vs,ps,clientes,gs])
    const importe = n => n==null?'Por calcular':n/100
    return {columnas:['Concepto','Importe'],dinero:[1],filas:vs.length||gs.length?[
      ['Ingresos por ventas',importe(r.ingreso)],['Costo de mercancía',importe(r.costo)],['Imprevistos',importe(r.imprevistos)],['Otros gastos',importe(r.otros)],['Utilidad neta estimada',importe(r.neta)]]:[],
      nota:r.neta==null?'Faltan costos de mercancía en Inventario.':'Usa los costos actuales de Inventario y los gastos del periodo, igual que Finanzas.'}
  }
  return {columnas:['Folio','Cliente','Fecha','Hora de captura','Producto','Cantidad','Precio unitario','Importe','Pago','Folio de venta'],dinero:[6,7],
    filas:grupos.flatMap(({codigo,filas})=>filas.map(v=>[codigo,cliente.get(v.cliente_id)||'Mostrador',v.fecha,hora(v.created_at),nombre(v),Number(v.cantidad),Number(v.precio),Number(v.total),v.forma_pago,'V-'+String(v.id).padStart(6,'0')])),
    nota:'Una fila por producto. El folio agrupa cada operación. Hora de captura en México central.'}
}

async function exportar(negocio,tipo,periodo,{columnas,filas,dinero=[],nota}) {
  const {default:ExcelJS} = await import('exceljs')
  const libro = new ExcelJS.Workbook()
  const hoja = libro.addWorksheet(tipo,{views:[{state:'frozen',ySplit:4,xSplit:1}]})
  for (const [i,t] of [negocio+' · '+tipo,periodo,nota].entries()) {
    hoja.mergeCells(i+1,1,i+1,columnas.length)
    const celda = hoja.getCell(i+1,1)
    celda.value = t
    celda.font = {bold:i!==2,size:i===0?15:11,color:{argb:'FF234653'}}
    celda.alignment = {wrapText:true,vertical:'middle'}
    hoja.getRow(i+1).height = i===2?42:26
  }
  hoja.addTable({name:'Reporte',ref:'A4',style:{theme:'TableStyleMedium2',showRowStripes:true},
    columns:columnas.map(name=>({name,filterButton:true})),
    rows:filas.map(f=>f.map((v,i)=>columnas[i].startsWith('Fecha') && v ? new Date(v+'T00:00:00Z') : v))})
  columnas.forEach((n,i)=>{
    const col = hoja.getColumn(i+1)
    col.width = Math.max(18,n.length+6,/Producto|Cliente|Notas|Concepto/.test(n)?38:tipo==='Utilidad'?32:18)
    if (dinero.includes(i)) col.numFmt = '"$"#,##0.00;[Red]("$"#,##0.00)'
    if (n.startsWith('Fecha')) col.numFmt = 'dd/mm/yyyy'
  })
  hoja.eachRow((row,i)=>{
    if (i>4) row.eachCell(cell=>{cell.alignment={wrapText:true,vertical:'middle'}})
  })
  const url = URL.createObjectURL(new Blob([await libro.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
  const a = document.createElement('a')
  a.href=url
  a.download='NÚVORA-'+tipo+'-'+periodo.replaceAll('/','-')+'.xlsx'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}

export default function Reportes({negocio,datos,calcular}) {
  const [tipo,cambiar] = useState('Ventas')
  const [periodo,elegir] = useState('Mes')
  const [desde,inicio] = useState(fecha(new Date()))
  const [hasta,fin] = useState(fecha(new Date()))
  const [ocupado,esperar] = useState(false)
  const [error,avisar] = useState(false)
  const [a,b] = rango(periodo,desde,hasta)
  const valido = periodo==='Todo'||(a && b && a<=b)
  const etiqueta = periodo==='Todo'?'Todo el historial':dia(a)+' al '+dia(b)
  const reporte = valido && construir(tipo,datos,a,b,calcular)
  async function descargar() {
    esperar(true)
    avisar(false)
    try { await exportar(negocio,tipo,etiqueta,reporte) }
    catch { avisar(true) }
    finally { esperar(false) }
  }
  return <section className="prod-grupo reportes">
    <h2>Reportes</h2>
    <div className="filtros-reporte">
      <label>Tipo de reporte<select value={tipo} onChange={e=>cambiar(e.target.value)}>{tipos.map(t=><option key={t}>{t}</option>)}</select></label>
      <label>Periodo<select value={periodo} onChange={e=>elegir(e.target.value)}>{periodos.map(t=><option key={t}>{t}</option>)}</select></label>
      {periodo==='Personalizado' && <>
        <label>Desde<input type="date" value={desde} onChange={e=>inicio(e.target.value)}/></label>
        <label>Hasta<input type="date" value={hasta} onChange={e=>fin(e.target.value)}/></label>
      </>}
    </div>
    <header><div><h2>{tipo}</h2><small className="nota">{valido && etiqueta}</small></div>
      <button disabled={ocupado||!reporte?.filas.length} onClick={descargar}>{ocupado?'Preparando…':'Exportar a Excel'}</button>
    </header>
    {error && <p className="error">No se pudo exportar. Inténtalo de nuevo.</p>}
    {!valido ? <p className="error">Revisa las fechas del periodo.</p> : <>
      <small className="nota">{reporte.nota}</small>
      {!reporte.filas.length ? <p className="nota">Sin registros para este periodo.</p> :
        <div className="tabla-reporte" tabIndex={0} role="region" aria-label={tipo}>
          <table><thead><tr>{reporte.columnas.map(c=><th key={c}>{c}</th>)}</tr></thead>
            <tbody>{reporte.filas.map((f,i)=><tr key={i}>{f.map((v,j)=><td key={j}>{typeof v==='number' && reporte.dinero?.includes(j) ? pesos(v) : reporte.columnas[j].startsWith('Fecha') && v ? dia(v) : v}</td>)}</tr>)}</tbody>
          </table>
        </div>}
    </>}
  </section>
}
