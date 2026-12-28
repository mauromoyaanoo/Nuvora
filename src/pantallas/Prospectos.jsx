import React, {useState,useEffect} from 'react'
import { supabase } from '../supabase'

const estados=['Por contactar','Contactado','Interesado','Cotizado','Cliente','Sin interés','No contactar']
const canales=['Todos los canales','WhatsApp registrado','Correo sin alerta','WhatsApp por verificar','Instagram','Revisar correo']
const mensajeInicial=`Hola, ¡buen día! 👋🏻

Mi nombre es Mauro y soy parte de NÚVORA, una empresa tapatía dedicada a la venta de productos de limpieza para hogares y negocios. 💧

Nos gustaría ser parte de sus proveedores y ayudarles a reducir sus gastos de limpieza sin descuidar la calidad.

Contamos con:

✅ Productos en presentaciones de 1, 5 y 20 litros.
✅ Precios especiales por volumen.
✅ Entregas a domicilio.
✅ Ahorro adicional al reutilizar sus envases.
✅ Atención personalizada y suministro recurrente.

Nos encantaría prepararles una cotización sin compromiso, adaptada al consumo y las necesidades de su negocio.

¿Me podrían apoyar con el contacto de la persona encargada de compras o del abastecimiento de productos de limpieza?

Quedo atento. ¡Excelente día! 🙌🏻

NÚVORA 💧
Menos plástico, más limpieza.`
const normal=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const vence=(p,hoy)=>p.seguimiento && p.seguimiento<=hoy && p.estado!=='No contactar'
// Revisión de los dominios del directorio. No garantiza la entrega a un buzón.
function revisar(correo){
  const [usuario,dominio]=correo.trim().toLowerCase().split('@')
  if(!correo.trim())return ''
  if(!/^[\w.+%-]+@[\w.-]+\.\w+$/.test(correo))return 'Revisa el formato del correo.'
  if(['yahoo.mx','c.com','swimtfitnes.com.mx','casaqalebrijes.com','grupoidmatera.com'].includes(dominio))
    return 'Dominio inexistente o sin recepción de correo. Confirma otra dirección.'
  if(['casa-bariachi.com','hmail.com'].includes(dominio)||usuario==='grencia')
    return 'Dirección dudosa. Confírmala por teléfono antes de escribir.'
  return ''
}
const prioridad=p=>p.whatsapp?0:p.correo&&!revisar(p.correo)?1:2

export default function Prospectos(){
  const [remitente,setRemitente]=useState('')
  const [lista,setLista]=useState(null),[error,setError]=useState('')
  const [id,elegir]=useState(null),[q,buscar]=useState(''),[estado,filtrar]=useState(''),[giro,categoria]=useState(''),[canal,medio]=useState(0)
  const [ocupado,bloquear]=useState(false),[aviso,avisar]=useState('')
  const [hoy,fecha]=useState(new Date().toLocaleDateString('sv-SE',{timeZone:'America/Mexico_City'}))
  useEffect(()=>{
    const cargar=async()=>{
      const {data,error}=await supabase.from('prospectos').select('*').order('nombre')
      if(error)setError('No se pudo cargar la lista. Recarga la página para intentar de nuevo.')
      else setLista(data.sort((a,b)=>prioridad(a)-prioridad(b)))
    }
    cargar()
    const reloj=setInterval(()=>fecha(new Date().toLocaleDateString('sv-SE',{timeZone:'America/Mexico_City'})),60000)
    return ()=>clearInterval(reloj)
  },[])
  if(!lista)return <p className={error?'error':'nota'}>{error||'Cargando prospectos…'}</p>
  if(!lista.length)return <p className="vacio">Todavía no hay prospectos.</p>
  const visibles=lista.filter(p=>(!giro||p.giro===giro)&&(!estado||p.estado===estado||(estado==='Seguimiento'&&vence(p,hoy)))&&
    [true,p.whatsapp,p.correo&&!revisar(p.correo),!p.whatsapp,p.instagram,revisar(p.correo)][canal]&&
    normal([p.nombre,p.zona,p.telefono,p.whatsapp,p.correo].join(' ')).includes(normal(q.trim())))
  const p=visibles.find(x=>x.id===id)||visibles[0]
  const indice=visibles.indexOf(p)
  const siguiente=visibles[(indice+1)%visibles.length]
  const pendiente=[...visibles.slice(indice+1),...visibles.slice(0,indice)].find(x=>x.estado==='Por contactar')
  const contar=fn=>lista.filter(fn).length
  async function guardar(e){
    e.preventDefault()
    const datos=Object.fromEntries(new FormData(e.currentTarget))
    const avanzar=e.nativeEvent.submitter?.value==='avanzar'
    datos.seguimiento=datos.estado==='No contactar'?null:datos.seguimiento||null
    if(avanzar){
      if(datos.estado==='No contactar')return
      datos.ultimo_contacto=new Date().toISOString()
      if(datos.estado==='Por contactar')datos.estado='Contactado'
    }
    bloquear(true);setError('');avisar('')
    let reloj
    const abortar=new AbortController()
    try{
      const {data,error}=await Promise.race([
        supabase.from('prospectos').update(datos).eq('id',p.id).select().abortSignal(abortar.signal).single(),
        new Promise((_,reject)=>{reloj=setTimeout(()=>{abortar.abort();reject(new Error('Tiempo agotado'))},12000)})
      ])
      if(error)throw error
      setLista(lista.map(x=>x.id===p.id?data:x))
      elegir(avanzar?((!estado&&pendiente)||siguiente).id:p.id)
      avisar('Guardado · '+p.nombre)
    }catch{
      setError('No se pudo confirmar el guardado. Revisa la conexión y el estado antes de repetir.')
    }finally{
      clearTimeout(reloj)
      bloquear(false)
    }
  }
  return <div className="prospeccion">
    <style>{`
      .prospeccion{display:grid;gap:16px;min-width:0;overflow-wrap:anywhere}
      .prospeccion .campos{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:12px;align-items:end}
      .prospeccion :is(input,select,textarea){width:100%;min-width:0;font-size:16px}
      .prospeccion label{display:grid;gap:5px;min-width:0}
      .prospeccion .acciones{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
      .prospeccion .acciones :is(a,button){display:inline-flex;align-items:center;justify-content:center;padding:10px 14px;min-height:44px;border-radius:14px;background:color-mix(in srgb,var(--acento) 18%,transparent);color:var(--texto);text-decoration:none;width:auto}
      .prospeccion .acciones .destacado{background:#21665c;color:white}
      .prospeccion fieldset{border:0;padding:0;margin:0;min-width:0;display:grid;gap:16px}
      .prospeccion .ficha{display:grid;gap:14px;padding:18px;border:1px solid #8096a74d;border-radius:20px;background:#829aaf0c;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
    `}</style>
    <div className="acciones">{[['Prospectos',lista.length],['Contactados',contar(x=>x.ultimo_contacto||estados.slice(1,5).includes(x.estado))],['Cotizados',contar(x=>x.estado==='Cotizado')],['Clientes',contar(x=>x.estado==='Cliente')]].map(([k,v])=><span className="chip" key={k}>{k} · {v}</span>)}
      <button onClick={()=>{filtrar('Seguimiento');medio(0);categoria('');buscar('');elegir(null)}} disabled={ocupado}>Seguimientos para hoy o vencidos · {contar(x=>vence(x,hoy))}</button>
    </div>
    <fieldset disabled={ocupado}>
      <label>Tu cuenta de Gmail
        <input type="email" placeholder="Deja vacío para elegir en Google" value={remitente} onChange={e=>setRemitente(e.target.value.trim())}/>
      </label>
      <div className="campos">
        <label>Buscar<input type="search" placeholder="Negocio, zona o contacto" value={q} onChange={e=>buscar(e.target.value)}/></label>
        <label>Canal<select value={canal} onChange={e=>medio(+e.target.value)}>{canales.map((c,i)=><option key={c} value={i}>{c}</option>)}</select></label>
        <label>Giro<select value={giro} onChange={e=>categoria(e.target.value)}><option value="">Todos los giros</option>{[...new Set(lista.map(x=>x.giro))].map(g=><option key={g}>{g}</option>)}</select></label>
        <label>Estado<select value={estado} onChange={e=>filtrar(e.target.value)}><option value="">Todos los estados</option><option value="Seguimiento">Seguimiento pendiente</option>{estados.map(s=><option key={s}>{s}</option>)}</select></label>
      </div>
      <div className="acciones"><button onClick={()=>{buscar('');medio(0);categoria('');filtrar('');elegir(null)}}>Limpiar filtros</button><span role="status">{aviso}</span></div>
      {p?<><label>Prospecto {indice+1} de {visibles.length}<select value={p.id} onChange={e=>elegir(+e.target.value)}>{visibles.map(x=><option key={x.id} value={x.id}>{x.nombre} · {x.zona}</option>)}</select></label>
        <div className="acciones"><button disabled={!indice} onClick={()=>elegir(visibles[indice-1].id)}>Anterior</button><button disabled={visibles.length<2} onClick={()=>elegir(siguiente.id)}>Siguiente →</button></div>
        <Ficha remitente={remitente} key={p.id} {...{p,guardar,error,ocupado,hoy}}/>
      </>:<p className="vacio">No hay coincidencias con estos filtros.</p>}
    </fieldset>
  </div>
}

function Ficha({remitente,p,guardar,error,ocupado,hoy}){
  const [wa,setWa]=useState(p.whatsapp),[correo,setCorreo]=useState(p.correo),[estado,setEstado]=useState(p.estado)
  const [texto,editar]=useState(mensajeInicial)
  const numero=wa||p.telefono
  const [aviso,avisar]=useState('')
  const [corto,acortar]=useState(false)
  const campo=React.useRef(null)
  const alerta=revisar(correo)
  const mensaje=encodeURIComponent(texto.replace(/[\uD800-\uDFFF]/gu,'�'))
  async function copiar(){
    try{
      await navigator.clipboard.writeText(texto)
      avisar('Mensaje copiado. Pégalo en la aplicación.')
    }catch{
      campo.current?.select()
      avisar('Selecciona Copiar en el texto resaltado.')
    }
  }
  const destino=encodeURIComponent(correo).replace('%40','@')
  const asunto=encodeURIComponent('NÚVORA · Productos de limpieza para '+p.nombre)
  const borrador='https://mail.google.com/mail/?view=cm&fs=1&to='+destino+(corto?'':'&su='+asunto+'&body='+mensaje)
  const cuentaValida=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(remitente)
  const gmail=cuentaValida ? borrador+'&authuser='+encodeURIComponent(remitente)
    : 'https://accounts.google.com/AccountChooser?continue='+encodeURIComponent(borrador)
  const correoApp='mailto:'+destino+(corto?'':'?subject='+asunto+'&body='+mensaje.replaceAll('%0A','%0D%0A'))
  const activo=estado!=='No contactar'&&p.estado!=='No contactar'
  return <form className="ficha" onSubmit={guardar}>
    <div><h3>{p.nombre}</h3>{p.giro} · {p.domicilio}, {p.zona}<p className="nota">Teléfono DENUE · {p.telefono} {p.ultimo_contacto&&' · Último contacto '+new Date(p.ultimo_contacto).toLocaleDateString('es-MX')}</p></div>
    {vence(p,hoy)&&<strong>Seguimiento pendiente · {p.seguimiento}</strong>}
    <div className="campos">
      <label>WhatsApp registrado<input name="whatsapp" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} placeholder="10 dígitos si lo confirmas" value={wa} onChange={e=>setWa(e.target.value.replace(/\D/g,''))}/></label>
      <label>Correo<input name="correo" type="email" value={correo} placeholder="Sin correo registrado" onChange={e=>setCorreo(e.target.value.trim())}/></label>
    </div>
    {activo?<><label>Mensaje editable<textarea ref={campo} rows={5} value={texto} onChange={e=>{editar(e.target.value);avisar("")}}/></label>
      <div className="acciones">
        <button type="button" onClick={copiar} disabled={!texto.trim()}>Copiar mensaje</button>
        <button type="button" aria-pressed={corto} onClick={()=>acortar(!corto)}>{corto?"Volver a precargar mensaje":"Usar enlaces cortos"}</button>
      </div>
      {corto&&<small>Los enlaces cortos abren solo el destinatario. Copia y pega tu mensaje.</small>}
      {aviso&&<small role="status">{aviso}</small>}
      {alerta?<p role="alert" className="error">{alerta}</p>:correo&&<small>Buzón sin confirmar. Si rebota, verifica el correo con el negocio.</small>}
      {wa&&<small>Confirma que este WhatsApp reciba propuestas de proveedores antes de enviar.</small>}
      <div className="acciones">
        {texto.trim()&&/^\d{10}$/.test(numero)&&<a className="destacado" href={'https://wa.me/52'+numero+(corto?'':'?text='+mensaje)} target="_blank" rel="noreferrer">{wa?'Abrir WhatsApp':'Probar WhatsApp · sin verificar'}</a>}
        {texto.trim()&&correo&&!alerta&&<>
          <a className="destacado" target="_blank" rel="noopener noreferrer" href={gmail}>{cuentaValida?'Abrir Gmail':'Elegir cuenta en Google'}</a>
          <a target="_blank" rel="noopener noreferrer" href={correoApp}>Usar app de correo</a>
          <small>Gmail abre en otra pestaña. Inicia sesión con la cuenta elegida y revisa «De» antes de enviar. La app de correo usa su propia cuenta.</small>
        </>}
        {p.instagram&&<a target="_blank" rel="noreferrer" href={'https://www.instagram.com/'+p.instagram+'/'}>Instagram</a>}
        <a href={'tel:+52'+p.telefono}>Llamar</a>
      </div>
      <small>Revisa y envía desde tu aplicación. Registra el contacto al volver.</small></>:<strong>Contacto bloqueado. Guarda un cambio de estado para reactivarlo.</strong>}
    <div className="campos">
      <label>Estado del prospecto<select name="estado" value={estado} onChange={e=>setEstado(e.target.value)}>{estados.map(s=><option key={s}>{s}</option>)}</select></label>
      <label>Próximo seguimiento<input type="date" name="seguimiento" defaultValue={p.seguimiento||''} disabled={estado==='No contactar'}/></label>
    </div>
    <label>Notas<textarea name="notas" rows={2} defaultValue={p.notas}/></label>
    {error&&<p role="alert" className="error">{error}</p>}
    <div className="acciones"><button type="submit">{ocupado?'Guardando…':'Guardar'}</button>{activo&&<button type="submit" className="destacado" value="avanzar">Registrar contacto y seguir →</button>}</div>
  </form>
}
