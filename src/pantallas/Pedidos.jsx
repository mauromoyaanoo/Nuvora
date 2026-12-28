import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

const etapas = ['Pendiente','Solicitado','Entregado']
const cent = n => Math.round(Number(n)*100)
const mx = n => (n/100).toLocaleString('es-MX',{style:'currency',currency:'MXN'})
const saldo = p => cent(p.total)-cent(p.anticipo)-cent(p.abonos)
const costo = p => p.productos.some(x=>x.costo==null) ? null :
  p.productos.reduce((s,x)=>s+cent(x.costo)*x.cantidad,0)
const folio = p => 'P-'+String(p.id).padStart(5,'0')
const linea = () => ({id:'',cantidad:1,precio:'',costo:''})
const nuevo = () => ({cliente:'',entrega:'',estado:'Pendiente',anticipo:'',productos:[linea()]})
const sumar = (lista,fn) => lista.reduce((s,p)=>s+fn(p),0)
const hoy = () => new Date().toLocaleDateString('sv-SE')
const etapasMenu = etapas.map(e=><option key={e}>{e}</option>)

async function leer(tabla, campos) {
  const filas = []
  for (;;) {
    const {data,error} = await supabase.from(tabla).select(campos).order('id').range(filas.length,filas.length+499)
    if (error) throw error
    filas.push(...data)
    if (data.length<500) return filas
  }
}

export default function Pedidos() {
  const [lista, guardar] = useState(null)
  const [clientes, setClientes] = useState([])
  const [catalogo, setCatalogo] = useState([])
  const [vista, ver] = useState('Activos')
  const [texto, buscar] = useState('')
  const [f, editar] = useState(null)
  const [error, avisar] = useState('')
  const [ocupado, esperar] = useState(false)
  const [pago, abonar] = useState({})
  useEffect(()=>{
    Promise.all([leer('pedidos','*'),leer('clientes','id,nombre,telefono,direccion'),leer('productos','id,nombre,presentacion,precio,costo')])
      .then(([p,c,a])=>{
        const ordenar = (x,y)=>x.nombre.localeCompare(y.nombre,'es')
        setClientes(c.sort(ordenar))
        setCatalogo(a.sort(ordenar))
        guardar(p)
      }).catch(e=>avisar(e.message))
  },[])

  useEffect(()=>{
    if (!lista || ocupado || f) return
    let activo=true
    async function actualizar(){
      if (document.hidden) return
      try {
        const entradas=await leer('pedidos','*')
        if(activo) guardar(prev=>[...entradas.filter(x=>x.referencia_web && !prev.some(p=>p.id===x.id)),...prev])
      } catch {if(activo) avisar('No se pudo actualizar la bandeja de la tienda.')}
    }
    const timer=setInterval(actualizar,30000)
    window.addEventListener('focus',actualizar)
    return ()=>{activo=false;clearInterval(timer);window.removeEventListener('focus',actualizar)}
  },[!!lista,ocupado,!!f])

  if (!lista) return error ? <p className="error" role="alert">{error}</p> : <p className="nota">Cargando pedidos…</p>
  const activos = lista.filter(p=>p.estado!=='Entregado')
  const vistas = {Activos:activos, Tienda:lista.filter(p=>p.referencia_web), ...Object.fromEntries(etapas.map(e=>[e,lista.filter(p=>p.estado===e)])),
    'Por cobrar':lista.filter(p=>saldo(p)>0), Todos:lista}
  const visibles = vistas[vista].filter(p=>[folio(p),p.cliente,p.telefono_web,p.referencia_web,...p.productos.map(x=>x.nombre)].join(' ').toLowerCase().includes(texto.trim().toLowerCase()))
    .sort((a,b)=>a.entrega.localeCompare(b.entrega)||b.id-a.id)
  const faltan = activos.filter(p=>costo(p)==null).length
  const cifras = [
    ['Pedidos activos',activos.length,'Sin entregar'],
    ['Anticipos',mx(sumar(activos,p=>cent(p.anticipo))),'De pedidos activos'],
    ['Saldo por cobrar',mx(sumar(lista,saldo)),'Incluye entregados'],
    ['Costo estimado',faltan ? 'Por definir' : mx(sumar(activos,costo)),faltan ? 'Faltan costos en '+faltan : 'En curso']
  ]
  const total = f ? sumar(f.productos,x=>cent(x.precio)*x.cantidad) : 0
  const cambiar = k => e=>editar({...f,[k]:e.target.value})
  function producto(i,cambios) {
    editar({...f,productos:f.productos.map((x,j)=>j===i ? {...x,...cambios} : x)})
  }
  function seleccionar(i,id) {
    const p = catalogo.find(x=>String(x.id)===id)
    producto(i,p ? {id,nombre:p.nombre+' · '+p.presentacion,precio:p.precio??'',costo:p.costo??''} : linea())
  }

  async function enviar(datos, anterior) {
    if (ocupado) return
    esperar(true)
    avisar('')
    try {
      const tabla = supabase.from('pedidos')
      const consulta = anterior ? tabla.update(datos).eq('id',anterior.id).eq('abonos',anterior.abonos)
        .eq('estado',anterior.estado).eq('entrega',anterior.entrega).eq('total',anterior.total).eq('anticipo',anterior.anticipo) : tabla.insert(datos)
      const {data,error} = await consulta.select().maybeSingle()
      if (error) throw error
      if (!data) throw new Error('El pedido cambió. Vuelve a abrir Pedidos para actualizarlo.')
      guardar(prev=>anterior ? prev.map(p=>p.id===data.id?data:p) : [data,...prev])
      if (!anterior || datos.productos) {
        editar(null)
        buscar('')
        ver(data.estado==='Entregado'?'Entregado':'Activos')
      }
      if ('abonos' in datos) abonar({...pago,[data.id]:''})
    } catch(e) { avisar('No se guardó. '+e.message) }
    finally { esperar(false) }
  }

  async function vincular(p,c){
    esperar(true)
    avisar('')
    try {
      const {error}=await supabase.rpc('confirmar_cliente_web',{pedido:p.id,ficha:c.id})
      if(error) throw error
      guardar(await leer('pedidos','*'))
      setClientes(prev=>prev.map(x=>x.id===c.id?{...x,telefono:p.telefono_web}:x))
    } catch { avisar('Revisa el cliente y vuelve a abrir Pedidos para verificar el vínculo.') }
    finally { esperar(false) }
  }
  const normal = t=>t.toLowerCase().trim().replace(/\s+/g,' ').replace(/[áéíóúü]/g,l=>'aeiouu'['áéíóúü'.indexOf(l)])
  function registrar(e) {
    e.preventDefault()
    const anterior = lista.find(p=>p.id===f.id)
    if (!f.cliente.trim()) return avisar('Escribe quién hizo el pedido.')
    if (total<cent(f.anticipo)+cent(f.abonos||0)) return avisar('El monto recibido supera el total.')
    enviar({cliente:f.cliente.trim(),entrega:f.entrega,estado:f.estado,total:total/100,anticipo:Number(f.anticipo),
      productos:f.productos.map(x=>({...x,cantidad:Number(x.cantidad),precio:Number(x.precio),costo:x.costo===''?null:Number(x.costo)}))},anterior)
  }

  return <div className="operacion pedidos">
    <header><h2>Pedidos de clientes</h2>
      <button disabled={ocupado} onClick={()=>{editar(f?null:nuevo());avisar('')}}>{f?'Cancelar':'+ Nuevo pedido'}</button>
    </header>
    <div className="indicadores" style={{gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,190px),1fr))'}}>
      {cifras.map(([k,v,n])=><article className="prod-grupo" key={k}><h2>{k}</h2><strong>{v}</strong><small>{n}</small></article>)}
    </div>
    {f && <form className="prod-grupo" onSubmit={registrar}>
      <h2>{f.id?'Editar '+folio(f):'Nuevo pedido'}</h2>
      <div className="pedido-grid">
        <label>Cliente<input list="clientes-pedido" required placeholder="Ej. PAL" readOnly={!!f.referencia_web} value={f.cliente} onChange={cambiar('cliente')}/></label>
        <datalist id="clientes-pedido">{clientes.map(c=><option key={c.id} value={c.nombre}/>)}</datalist>
        <label>Entrega<input type="date" required value={f.entrega} onChange={cambiar('entrega')}/></label>
        <label>Estado<select value={f.estado} onChange={cambiar('estado')}>{etapasMenu}</select></label>
      </div>
      {f.productos.map((x,i)=><fieldset key={i}>
        <legend>Producto {i+1}</legend>
        <label>Producto y presentación<select required value={x.id} onChange={e=>seleccionar(i,e.target.value)}>
          <option value="">Elige un producto</option>
          {catalogo.map(p=><option key={p.id} value={p.id}>{p.nombre} · {p.presentacion}</option>)}
        </select></label>
        <div className="pedido-grid">
          <label>Unidades<input type="number" min="1" required value={x.cantidad} onChange={e=>producto(i,{cantidad:e.target.value})}/></label>
          <label>Precio unitario ($)<input type="number" required min="0" step=".01" value={x.precio} onChange={e=>producto(i,{precio:e.target.value})}/></label>
          <label>Costo unitario ($)<input type="number" placeholder="Por definir" min="0" step=".01" value={x.costo} onChange={e=>producto(i,{costo:e.target.value})}/></label>
        </div>
        {f.productos.length>1 && <button type="button" className="secundario" onClick={()=>editar({...f,productos:f.productos.filter((_,j)=>j!==i)})}>Quitar producto</button>}
      </fieldset>)}
      <button type="button" className="secundario" onClick={()=>editar({...f,productos:[...f.productos,linea()]})}>+ Otro producto</button>
      <div className="pedido-grid">
        <label>Anticipo ($)<input type="number" min="0" step=".01" placeholder="0" value={f.anticipo} onChange={cambiar('anticipo')}/></label>
        <span>Total <b>{mx(total)}</b></span><span>Saldo <b>{mx(total-cent(f.anticipo)-cent(f.abonos||0))}</b></span>
      </div>
      <button disabled={ocupado}>Guardar pedido</button>
    </form>}
    {error && <p role="alert" className="error">{error}</p>}
    <div className="periodos">{Object.keys(vistas).map(k=><button key={k} aria-pressed={vista===k} onClick={()=>ver(k)}>{k} ({vistas[k].length})</button>)}</div>
    <input aria-label="Buscar pedidos" type="search" value={texto} onChange={e=>buscar(e.target.value)} placeholder="Buscar por cliente, folio o producto"/>
    {!visibles.length && <p className="vacio">No hay pedidos en esta vista.</p>}
    {visibles.map(p=><article key={p.id} className="prod-grupo comprobante">
      <header><b className="folio">{folio(p)}</b><h2>{p.cliente}</h2><b>{p.estado}</b></header>
      <span className={p.entrega<hoy() && p.estado!=='Entregado'?'pendiente':'nota'}>
        Entrega prevista · {p.entrega.split('-').reverse().join('/')} {p.entrega<hoy() && p.estado!=='Entregado'?'· Atrasado':''}
      </span>
      {p.referencia_web && <div className="nota">
        <b>Tienda · {p.referencia_web.slice(0,8).toUpperCase()}</b> · {new Date(p.recibido_web).toLocaleString('es-MX')}
        {p.rellenado && <p className="disponible"><b>Rellenado solicitado · Revisar precio especial</b></p>}
        {p.cliente_id ? <p>Cliente vinculado · #{p.cliente_id}</p> : <>
          <p>Confirma la identidad antes de vincular el celular.</p>
          {clientes.filter(c=>!c.telefono?.trim() && normal(c.nombre)===normal(p.cliente)).map(c=>
            <button key={c.id} disabled={ocupado} className="secundario" onClick={()=>vincular(p,c)}>Vincular con {c.nombre} · #{c.id} · {c.direccion || 'Sin domicilio'}</button>)}
        </>}
        <p><a href={'tel:+52'+p.telefono_web}>{p.telefono_web}</a> · {p.direccion_web || 'Dirección por acordar'}</p>
      </div>}
      {p.productos.map((x,i)=><header key={i}><span>{x.cantidad} × {x.nombre}</span><b>{mx(cent(x.precio)*x.cantidad)}</b></header>)}
      <div className="pedido-grid">
        <span>Total <b>{mx(cent(p.total))}</b></span>
        <span>Anticipo <b>{mx(cent(p.anticipo))}</b></span>
        <span>Abonos <b>{mx(cent(p.abonos))}</b></span>
        <span>Costo estimado <b>{costo(p)==null?'Por definir':mx(costo(p))}</b></span>
        <span className={saldo(p)?'pendiente':'disponible'}>Saldo <b>{mx(saldo(p))}</b></span>
      </div>
      <footer>
        <button className="secundario" disabled={ocupado||!!f} onClick={()=>{editar({...p,productos:p.productos.map(x=>({...x,costo:x.costo??''}))});window.scrollTo(0,0)}}>Editar pedido</button>
        {saldo(p)>0 && <form onSubmit={e=>{e.preventDefault();enviar({abonos:(cent(p.abonos)+cent(pago[p.id]))/100},p)}}>
          <input aria-label={'Abono para '+folio(p)} type="number" required min=".01" max={saldo(p)/100} step=".01" placeholder="Monto ($)" value={pago[p.id]??''} onChange={e=>abonar({...pago,[p.id]:e.target.value})}/>
          <button disabled={ocupado||!!f}>Abonar</button>
        </form>}
      </footer>
    </article>)}
    <small className="nota">Entregar un pedido no registra una venta ni descuenta inventario.</small>
  </div>
}
