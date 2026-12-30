import React, {useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import './tienda.css'

const mx = n => (n/100).toLocaleString('es-MX',{style:'currency',currency:'MXN'})
const fecha = dias => new Date(Date.now()+dias*86400000).toLocaleDateString('sv-SE',{timeZone:'America/Mexico_City'})
const diasEntrega = Array.from({length:61},(_,i)=>fecha(i))
  .filter(d=>[3,6].includes(new Date(d+'T12:00:00Z').getUTCDay()))
const formato = new Intl.DateTimeFormat('es-MX',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'})

function Entregas(){
  return <div className="entregas">
    <b>Entregas a domicilio los miércoles y sábados</b>
    <p>Envío gratis en Bugambilias, ITESO, El Palomar y Nueva Galicia. En otras zonas, el envío tiene un costo adicional.</p>
    <p>Solo aceptamos <b>transferencia o efectivo</b>.</p>
  </div>
}

const normal = s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const apartados = {
  "Detergentes para ropa líquidos": [
    "Plancha Fácil",
    "Despercuididor \"w\"",
    "Detercloro",
    "Detergente con Poder Vinagre",
    "Detergente Ropa Fina Vel-fer Rosita",
    "Detergente tipo Ariel Oxi",
    "Detergente tipo Ariel con Downy Azul",
    "Detergente tipo Asse Rojo",
    "Detergente tipo Blanca Nieves",
    "Detergente tipo Foca",
    "Detergente tipo Max Blanco",
    "Detergente Max Color",
    "Detergente tipo Max Color Plus",
    "Detergente tipo Max Mezclilla",
    "Detergente tipo Max Negro",
    "Detergente tipo Perssil",
    "Detergente tipo Roma",
    "Detergente tipo Zote-fer",
    "Detergente tipo Vanish Gel",
    "Deterpino Blanco",
    "Deterpino Café"
  ],
  "Suavizante de tela para ropa": [
    "Suavizante Downy Elegance",
    "Suavizante Bebé",
    "Suavizante de Micro Esferas",
    "Suavizante Doble Aroma",
    "Suavizante Downy Pasión",
    "Suavizante Floral Primavera",
    "Suavizante Libre Enjuague",
    "Suavizante Lilas Glamour",
    "Suavizante Momentos Mágicos",
    "Suavizante Neutro",
    "Suavizante Pera",
    "Suavizante Sol Amarillo",
    "Suavizante Tango Naranja"
  ],
  "Concentrados": [
    "Concentrado · Hipoclorito 13% · 20 L",
    "Concentrado · Multiusos Pino · 2 L",
    "Concentrado · Multiusos Bambú · 1.5 L",
    "Concentrado · Multiusos Canela · 1.5 L",
    "Concentrado · Multiusos Cítrico · 1.5 L",
    "Concentrado · Multiusos Citronela · 1.5 L",
    "Concentrado · Multiusos Cucarachicida · 1.5 L",
    "Concentrado · Multiusos Floral · 1.5 L",
    "Concentrado · Multiusos Lavanda · 1.5 L",
    "Concentrado · Multiusos Limón · 1.5 L",
    "Concentrado · Multiusos Manzana · 1.5 L",
    "Concentrado · Multiusos Manzana Canela · 1.5 L",
    "Concentrado · Multiusos Mar Fresco · 1.5 L",
    "Concentrado · Multiusos Menta · 1.5 L",
    "Concentrado · Multiusos Naranja · 1.5 L",
    "Concentrado · Multiusos Perfume (Chanel, Draka, Lacost, Polo) · 1.5 L",
    "Concentrado · Eliminador de Olores · 4 L",
    "Concentrado · Limpia vidrios · 4 L",
    "Concentrado · Quita Manchas tipo Vanishfer · 4 L"
  ],
  "Limpieza general": [
    "Aceite para Mop",
    "Aceite Rojo para Maderas",
    "Ajax con Amonia",
    "Ajax con Expell",
    "Eliminador de Olores",
    "Limpia vidrios",
    "Multiusos Bambú",
    "Multiusos Canela",
    "Multiusos Cítrico",
    "Multiusos Citronela",
    "Multiusos Cucarachicida",
    "Multiusos Pino",
    "Multiusos Floral",
    "Multiusos Lavanda",
    "Multiusos Limón",
    "Multiusos Manzana",
    "Multiusos Manzana Canela",
    "Multiusos Mar Fresco",
    "Multiusos Menta",
    "Multiusos Naranja",
    "Multiusos Perfume (Chanel, Draka, Lacost, Polo)",
    "Multiusos Pino Trapeado Diario Lav.",
    "Plancha Fácil"
  ],
  "Cocina": [
    "Desengrasante Azul Eco",
    "Desengrasante Power Rojo",
    "Desengrasante cocina",
    "Jabón Lava Trastes Pasta 1 kg",
    "Jabón Lava Trastes Pasta 1/2 kg",
    "Jabón lava trastes Salvo",
    "Jabón Trastes con Bicarbonato",
    "Jabón Trastes Poder Vinagre",
    "Jabón Trastes Tricloro",
    "Quitacochambre"
  ],
  "Baños": [
    "Destapabaños",
    "Sarricida Donal-hulk",
    "Sarricida Rojo",
    "Sarrigel"
  ],
  "Cloro y sanitizantes": [
    "Cloro 7%",
    "Cloro para Mascotas",
    "Pastilla de Cloro por kg",
    "Purificador Ambiental tipo Lysol",
    "Sanitizante de Superficie/tapetes"
  ],
  "Control de plagas": [
    "Cucarachicida Veneno",
    "Repelente Moscas",
    "Repelente para Moscos Gel",
    "Repelente para Moscos Líquido"
  ],
  "Mascotas": [
    "Cloro para Mascotas",
    "Shampoo para Perro",
    "Shampoo para Perro con Creolina"
  ],
  "Cuidado automotriz": [
    "Abrillantador de Tolvas",
    "Almorol Líquido",
    "Almorol Negro",
    "Almorol Pasta",
    "Alto Brillo",
    "Alumbra",
    "Cera Líquida Express",
    "Crema para Mecánicos",
    "Desengrasante Mecánicos Azul",
    "Gel Azul para Llantas",
    "Glicerina",
    "Quitagotas",
    "Shampoo Autos Alta Espuma",
    "Shampoo Autos con Cera",
    "Shampoo para Tapicerías"
  ],
  "Aromatizantes ambientales": [
    "Aromatizante Armani",
    "Aromatizante Auto Nuevo",
    "Aromatizante C/k One",
    "Aromatizante Canela",
    "Aromatizante Chaanel",
    "Aromatizante Chicle",
    "Aromatizante Coco",
    "Aromatizante Drakka",
    "Aromatizante Eternity",
    "Aromatizante Euphoria",
    "Aromatizante Fresa",
    "Aromatizante Lacost",
    "Aromatizante Limón Cristal",
    "Aromatizante Manzana Canela",
    "Aromatizante Pétalos de Rosa",
    "Aromatizante Té Bambú",
    "Aromatizante Floral",
    "Aromatizante Vainilla"
  ],
  "Shampoos y gel para manos antibacteriales": [
    "Gel Antibacterial al 70% de Alcohol",
    "Shampoo Coco",
    "Shampoo Durazno",
    "Shampoo para manos frutos rojos",
    "Shampoo Manzana",
    "Shampoo de Kiwi",
    "Shampoo Menta",
    "Shampoo Neutro",
    "Shampoo tipo Dove"
  ],
  "Productos capilares": [
    "Acondicionador de Keratina",
    "Acondicionador Neutro",
    "Keratina Líquida con Colágeno",
    "Shampoo Anti Caspa",
    "Shampoo Caballo Vit. (Rojo y Amarillo)",
    "Shampoo Dove Capilar",
    "Shampoo Extracto de Bergamota",
    "Shampoo Herbal Capilar",
    "Shampoo Neutro Capilar",
    "Shampoo Palmolive Capilar",
    "Shampoo Pantene 2 en 1 Capilar",
    "Shampoo Piojo",
    "Shampoo Rostro",
    "Crema para Peinar",
    "Shampoo Sábila Capilar",
    "Shampoo Romero Capilar"
  ],
  "Cremas y geles corporales": [
    "Crema con Colágeno",
    "Crema con Vitamina E",
    "Crema de Almendras",
    "Crema de Sábila",
    "Crema Neutro",
    "Crema tipo Dove",
    "Crema tipo Hins",
    "Crema tipo Nivea",
    "Crema tipo Ponds",
    "Crema Vitaminada",
    "Gel para Peinar"
  ],
  "Envases y contenedores": [
    "Cubeta 4 L",
    "Cubeta 5 L",
    "Cubeta 10 L",
    "Cubeta 20 L",
    "Envase de 1 L",
    "Envase de 2 L",
    "Envase de 5 L",
    "Envase 10 L",
    "Porrón 20 L",
    "Porrón 50 L"
  ]
}
const secciones = {
  'Más vendidos':['Más vendidos','Los favoritos disponibles ahora','M12 2l3 6.5 7 1-5 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-5 7-1Z'],
  'Limpieza general':['Limpieza general','Pisos, vidrios y multiusos','M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM20 2v5m-2.5-2.5h5M4 16v6m-3-3h6'],
  'Cocina':['Cocina','Lavatrastes y desengrasantes','M2 3v6q0 3 3 3t3-3V3M5 3v18M20 3q-6 3-6 11h6V3v18'],
  'Baños':['Baños','Antisarro y destapabaños','M4 13V6a3 3 0 0 1 6 0M7 8h6l-3-2ZM2 13h20l-2 6H4ZM6 19v2m12-2v2'],
  'Cloro y sanitizantes':['Cloro y sanitizantes','Cloro y cuidado de superficies','M12 2l8 4v6q0 6-8 10-8-4-8-10V6ZM8 12l3 3 5-6'],
  'Control de plagas':['Control de plagas','Repelentes e insecticidas','M3 3l18 18M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0'],
  'Mascotas':['Mascotas','Shampoo y limpieza','M6 18q6-14 12 0t-6 2q-8 3-6-2ZM5 9v2m5-7v3m5-3v3m5 2v2'],
  'Detergentes para ropa líquidos':['Detergentes','Lavado y planchado','M8 3 2 6l2 5 3-1v11h10V10l3 1 2-5-6-3a4 4 0 0 1-8 0Z'],
  'Suavizante de tela para ropa':['Suavizantes','Cuidado de telas','M4 20 17 7M7 17C1 10 11 2 21 3c1 10-6 18-14 14ZM12 12h6'],
  'Aromatizantes ambientales':['Aromatizantes','Fragancias para espacios','M2 8h12a3 3 0 1 0-3-3M3 12h16a2 2 0 1 0-2-2M5 16h8a3 3 0 1 1-3 3'],
  'Cuidado automotriz':['Auto','Mayoreo desde 40 L · Hasta 10%','M3 11l3-7h12l3 7v8h-3v-2H6v2H3ZM3 11h18M6 14h2m8 0h2'],
  'Shampoos y gel para manos antibacteriales':['Manos','Jabón y gel','M9 8h6l3 4v9H6v-9ZM12 8V3M8 3h9l2 2M10 15h4'],
  'Productos capilares':['Cabello','Shampoo y acondicionador','M8 3h8v5l2 4v9H6v-9l2-4ZM8 8h8M6 13h12'],
  'Cremas y geles corporales':['Cuidado corporal','Cremas y geles','M12 2C10 6 5 10 5 14a7 7 0 0 0 14 0c0-4-5-8-7-12ZM9 14q0 3 3 3']
}
const leerGrupo=()=>location.hash==='#Hogar'?'Limpieza general':Object.keys(secciones).find(k=>'#'+encodeURIComponent(secciones[k][0])===location.hash)||'Todos'
const destacados = new Set(["Detergente Max Color","Suavizante Downy Elegance","Cloro 7%","Desengrasante cocina","Jabón lava trastes Salvo","Limpia vidrios","Multiusos Pino","Multiusos Lavanda","Shampoo para manos frutos rojos"])
const tipo = n => secciones[Object.keys(apartados).find(k=>apartados[k].includes(n))]?.[0] || 'Otros'
const colores = [
[/Downy Elegance/i,'#548ceb'],[/lavanda|lilas|morad/i,'#9552d9'],
[/rojo|fresa|frutos/i,'#ea354e'],
[/azul|limpia vidrios|mar fresco/i,'#18b4fc'],
[/blanc|coco|neutro|leche|crema|acondicionador/i,'#fffdf5'],
[/pino|salvo|bambú|sábila|menta|kiwi|romero/i,'#19bb62'],
[/limón|c.trico|citronela|amarillo/i,'#f3e42c'],
[/naranja|durazno|desengrasante/i,'#ff9123'],
[/rosa|pasión|floral|chicle|suavizante/i,'#f481ac'],
[/canela|café|madera/i,'#b97534'],
[/manzana|pera/i,'#92d541'],
[/negro|negra/i,'#393951'],
[/detergente|max color|detercloro/i,'#1477dc'],
[/cloro|antibacterial|sanitizante/i,'#fffede'],
[/shampoo|aceite|vainilla/i,'#ffcc69']]
const gatillo = new Set(['Limpia vidrios','Eliminador de Olores','Plancha Fácil'])
function Envase({nombre,medida}){
  const litros=parseInt(medida)
  const bomba=/^(Shampoo(?! Piojo| para Perro con)|Crema|Gel |Acondicionador|Jabón Trastes (con|Poder))/i.test(nombre)
  const modelo=litros===20?5:litros===5?4:gatillo.has(nombre)?1:bomba?2:0
  const tinta=colores.find(([patron])=>patron.test(nombre))?.[1]||'#74ced2'
  const pendiente=/cloro|creolina|cucarachicida|repelente|sarr|destapabaños|quitagotas|quitacochambre|pasta|ajax|desengrasante|keratina líquida|piojo|purificador|sanitizante|aceite|almorol|deterpino|despercuididor|abrillantador|alto brillo|alumbra|cera líquida|tapicerías|aromatizante/i.test(nombre)
  return <div className="muestra" aria-hidden="true">
    <div className={pendiente?'soloEtiqueta':'foto f'+modelo} style={{'--ink':tinta,backgroundPosition:(modelo%3*50)+'% '+(modelo>3?100:0)+'%'}}>
      <div className="rotulo" style={{fontSize:nombre.length>25?'2.55cqw':'3.2cqw'}}>
        <img src="../NUVORA_horizontal_azul.png?v=acentuada" alt=""/>
        {nombre}<b>{medida}</b>
      </div>
    </div>
  </div>
}

async function pedir(funcion,datos={}) {
  const r=await fetch(import.meta.env.VITE_SUPABASE_URL+'/rest/v1/rpc/'+funcion,{
    method:'POST',headers:{apikey:import.meta.env.VITE_SUPABASE_ANON_KEY,'Content-Type':'application/json'},
    body:JSON.stringify(datos),signal:AbortSignal.timeout(20000)
  })
  const respuesta=await r.json()
  if(!r.ok) throw new Error(respuesta.message)
  return respuesta
}

const escalasAuto=[[40,3],[80,5],[120,7],[200,10]]
const escalasGeneral=[[80,3],[160,5],[240,7],[400,10],[600,12]]
function volumen(seleccion,carrito,auto){
  const escalas=auto?escalasAuto:escalasGeneral
  let litros=0,base=0
  for(const p of seleccion){
    if(p.presentacion!=='20 L'||apartados['Cuidado automotriz'].includes(p.nombre)!==auto)continue
    litros+=20*carrito[p.id]
    base+=Math.round(p.precio*100)*carrito[p.id]
  }
  const tasa=escalas.reduce((t,[min,pct])=>litros>=min?pct:t,0)
  return {nombre:auto?'Automotriz':'General',escalas,litros,tasa,ahorro:Math.round(base*tasa/100),siguiente:escalas.find(([min])=>min>litros)}
}

function PortadaAuto(){
  const video=useRef(null)
  const [pausa,pausar]=useState(true)
  const [fallo,fallar]=useState(false)
  const boton={background:'#07192eda',color:'white',border:'1px solid #ffffff70',borderRadius:32,padding:'8px 16px',fontSize:15}
  if(fallo)return null
  return <div style={{position:'relative',aspectRatio:'16/9',borderRadius:20,overflow:'hidden',background:'#07192e',marginBottom:16}}>
    <video ref={video} muted loop playsInline autoPlay={!window.matchMedia('(prefers-reduced-motion: reduce)').matches}
      style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover'}}
      onError={()=>fallar(true)} onPlay={()=>pausar(false)} onPause={()=>pausar(true)}
      aria-label="Lavado con shampoo con cera NÚVORA" src="../auto12.mp4"/>
    <div style={{position:'absolute',bottom:12,left:12,right:12,display:'flex',justifyContent:'space-between'}}>
      <button style={boton} onClick={()=>document.querySelector('.catalogo')?.scrollIntoView({block:'start'})}>Ver productos ↓</button>
      <button style={boton} aria-label={pausa?'Reproducir video':'Pausar video'} onClick={()=>pausa?video.current.play().catch(()=>pausar(true)):video.current.pause()}>{pausa?'▶':'Ⅱ'}</button>
    </div>
  </div>
}

function Producto({nombre,opciones,agregar}) {
  const [pos,cambiar]=useState(0)
  const p=opciones[pos]
  return <article>
    <Envase nombre={nombre} medida={p.presentacion}/>
    <div className="texto">
      <small>{tipo(nombre)}{!destacados.has(nombre)&&' · Sobre pedido'}</small>
      <h2>{nombre}</h2>
      <div className="tamanos">{opciones.map((x,i)=><button key={x.id} aria-label={nombre+' '+x.presentacion} aria-pressed={i===pos} onClick={()=>cambiar(i)}>{x.presentacion}</button>)}</div>
      <div className="fila"><strong>{mx(Math.round(p.precio*100))}</strong><button className="accion" onClick={()=>agregar(p.id,1)}>＋ Agregar</button></div>
    </div>
  </article>
}

function Tienda(){
  const [lista,catalogo]=useState(null)
  const [grupo,filtrar]=useState(leerGrupo)
  function abrir(clave){
    history.pushState(null,'',clave==='Todos'?location.pathname+location.search:'#'+encodeURIComponent(secciones[clave][0]))
    filtrar(clave)
    buscar('')
    window.scrollTo(0,0)
  }
  useEffect(()=>{
    function volver(){filtrar(leerGrupo());buscar('')}
    window.addEventListener('popstate',volver)
    return ()=>window.removeEventListener('popstate',volver)
  },[])
  const [q,buscar]=useState('')
  const [carrito,poner]=useState({})
  const [error,avisar]=useState('')
  const [fallo,fallar]=useState(false)
  const [enviando,esperar]=useState(false)
  const [rellenado,reusar]=useState(false)
  const [confirmado,confirmar]=useState('')
  const dialogo=useRef(null), solicitud=useRef(null)
  useEffect(()=>{pedir('catalogo_nuvora').then(catalogo).catch(()=>fallar(true))},[])
  const grupos=new Map()
  for(const p of lista||[]){
    if(!grupos.has(p.nombre)) grupos.set(p.nombre,[])
    grupos.get(p.nombre).push(p)
  }
  const consulta=normal(q.trim())==='hogar'?'limpieza general':normal(q.trim())
  const coincide=n=>normal(n).includes(consulta)
  const pertenece=(n,k)=>k==='Más vendidos'?destacados.has(n):apartados[k]?.includes(n)
  const productos=[...grupos].filter(([n])=>(grupo==='Todos'||pertenece(n,grupo)) &&
    (coincide(n)||Object.keys(secciones).some(k=>pertenece(n,k)&&(coincide(k)||coincide(secciones[k][0])||coincide(secciones[k][1])))))
  const seleccion=(lista||[]).filter(p=>carrito[p.id])
  const importe=p=>Math.round(p.precio*100)*carrito[p.id]
  const total=seleccion.reduce((a,p)=>a+importe(p),0)
  const auto=volumen(seleccion,carrito,true)
  const general=volumen(seleccion,carrito,false)
  const ahorro=auto.ahorro+general.ahorro
  const esAuto=grupo==='Cuidado automotriz'
  const {litros,tasa,siguiente,escalas}=esAuto?auto:general
  const piezas=seleccion.reduce((a,p)=>a+carrito[p.id],0)
  function agregar(id,n){
    if(enviando)return
    avisar('')
    poner(c=>({...c,[id]:Math.max(0,Math.min(99,(c[id]||0)+n))}))
  }
  async function comprar(e){
    e.preventDefault()
    if(enviando||!piezas)return
    const form=e.currentTarget
    const datos=Object.fromEntries(new FormData(form))
    datos.cesta=seleccion.map(p=>({id:p.id,precio:p.precio,cantidad:carrito[p.id],rellenado}))
    const contenido=JSON.stringify(datos)
    if(solicitud.current?.contenido!==contenido) solicitud.current={contenido,id:crypto.randomUUID()}
    const referencia=solicitud.current.id
    esperar(true);avisar('')
    try {
      const ref=await pedir('comprar_nuvora',{...datos,referencia})
      if(ref!==referencia) throw new Error()
      confirmar(ref.slice(0,8).toUpperCase())
      poner({});solicitud.current=null
      dialogo.current.scrollTop=0
    } catch(e){
      avisar(({DATOS:'Revisa el nombre, el teléfono y la fecha.',LIMITE:'Hay varios pedidos recientes. Intenta de nuevo más tarde.',CATALOGO:'Cambió el catálogo. Recarga para revisar los precios.'})[e.message]||'No pudimos confirmar el envío. Reintenta sin modificar el pedido.')
    } finally {esperar(false)}
  }
  return <>
    <header><div className="fila ancho"><img width="150" height="50" src="../NUVORA_horizontal_azul.png?v=acentuada" alt="NÚVORA"/>
      <button className="accion" onClick={()=>dialogo.current.showModal()}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M5 7h14l1 14H4L5 7ZM9 10V6a3 3 0 0 1 6 0v4"/></svg>Mi pedido <span>{piezas}</span></button></div></header>
    <main className="ancho">
      {grupo!=='Todos' && <button className="volver" onClick={()=>abrir('Todos')}>← Todas las categorías</button>}
      {grupo==='Todos'&&!consulta&&<section className="bienvenida">
        <div>
          <small>NÚVORA · Guadalajara</small>
          <h1>Menos plástico,<br/><em>más limpieza.</em></h1>
          <button className="accion" onClick={()=>abrir('Más vendidos')}>Ver más vendidos　→</button>
        </div>
        <div className="coleccion" aria-hidden="true">
          <Envase nombre="Multiusos Lavanda" medida="1 L"/>
          <Envase nombre="Detergente Max Color" medida="5 L"/>
          <Envase nombre="Jabón lava trastes Salvo" medida="1 L"/>
        </div>
      </section>}
      <div className="explorar">
      <h2 className="tituloTienda">{grupo==='Todos'?(consulta?'Resultados':'Categorías'):secciones[grupo][0]}</h2>
      <div className="fila filtros"><svg width="19" height="19" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        <input type="search" placeholder={grupo==='Todos'?'Buscar en toda la tienda':'Buscar en esta categoría'} aria-label="Buscar producto" value={q} onChange={e=>buscar(e.target.value)}/>
      </div>
      </div>
      {esAuto&&!consulta&&lista&&<PortadaAuto/>}
      {!consulta&&<details key={grupo} open={esAuto} style={{background:'#122f47',color:'#fff',borderRadius:20,padding:'clamp(16px,4vw,32px)',marginBottom:24}}>
        <summary style={{cursor:'pointer',fontWeight:600,color:'#adede1'}}>
          {esAuto?'Equipa tu autolavado · Hasta 10% de descuento':'Mayoreo general desde 80 L · Hasta 12% de descuento'}
        </summary>
        <p>{esAuto?'Combina dos porrones de shampoo, desengrasante o gel para llantas y solicita hasta 3% desde 40 L.':'Surtir tu negocio puede costarte menos. Combina cuatro porrones de limpieza, lavandería o cocina para solicitar hasta 3% desde 80 L.'}</p>
        <p>Solo cuentan porrones de 20 L. Automotriz y General suman litros por separado.</p>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(125px,100%),1fr))',gap:8}}>
          {escalas.map(([min,pct])=><div key={min} style={{padding:12,borderRadius:12,background:tasa===pct?'#adede1':'#20455f',color:tasa===pct?'#122f47':'white'}}>
            Desde {min} L<br/><b style={{fontSize:20}}>Hasta {pct}%</b>
          </div>)}
        </div>
        <p aria-live="polite">{litros} L en tu pedido. {siguiente?'Suma '+(siguiente[0]-litros)+' L para solicitar hasta '+siguiente[1]+'%.':'Ya puedes solicitar el descuento máximo.'}</p>
        <small style={{color:'#d3e6ee'}}>Una sola entrega y pago de contado. El descuento depende de los productos elegidos y se confirma antes del pago. No se acumula con rellenado.</small>
      </details>}
      {fallo?<p role="alert">No pudimos cargar el catálogo. <button onClick={()=>location.reload()}>Reintentar</button></p>:!lista?<p>Cargando productos…</p>:grupo==='Todos'&&!consulta?
        <nav className="categorias" aria-label="Categorías">
          {Object.entries(secciones).map(([clave,[titulo,descripcion,trazo]])=>{
            const cantidad=[...grupos.keys()].filter(n=>pertenece(n,clave)).length
            if(!cantidad)return null
            return <button key={clave} onClick={()=>abrir(clave)}>
              <svg width="32" height="32" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" fill="none" aria-hidden="true"><path d={trazo}/></svg>
              <span><b>{titulo}</b><small>{descripcion}</small></span>
              <span className="cuenta">{cantidad} →</span>
            </button>
          })}
        </nav>
        :productos.length?
          <div className="catalogo" style={{scrollMarginTop:88}}>{productos.map(([n,ops])=><Producto key={n} nombre={n} opciones={[...ops].sort((a,b)=>parseInt(a.presentacion)-parseInt(b.presentacion))} agregar={agregar}/>)}</div>
        :<p>No encontramos productos con ese nombre.</p>}
      {grupo==='Todos'&&!consulta&&<>
      <div className="servicio"><section className="portada">
      <Entregas/></section>
      <section className="reusar">
        <h2>Reutiliza tus envases y paga menos</h2>
        <p>Conserva tus botes de 1 o 5 litros y tu porrón de 20 litros en buen estado y con tapa. Al hacer tu pedido, marca que los entregarás para rellenado y recibirás un mejor precio.</p>
      </section></div>
      </>}
      <p className="pie">Precios en MXN. Imágenes ilustrativas. Disponibilidad por confirmar. Gracias por elegir NÚVORA.</p>
    </main>
    {piezas>0&&<button className="flotante accion" aria-live="polite" onClick={()=>dialogo.current.showModal()}>Ver pedido · {piezas}　 {ahorro?'Cotizar':mx(total)} →</button>}
    <dialog ref={dialogo} aria-label="Mi pedido" onCancel={e=>{if(enviando)e.preventDefault()}} onClose={()=>{if(confirmado) reusar(false);confirmar('')}}>
      <div className="fila"><h2>{confirmado?'Pedido recibido':'Mi pedido'}</h2><button disabled={enviando} onClick={()=>dialogo.current.close()}>Cerrar</button></div>
      {confirmado?<div role="status"><h3>Referencia {confirmado}</h3><p>Gracias por elegir NÚVORA. Recibimos tu solicitud y te contactaremos para acordar la entrega y el pago.</p>{rellenado && <p>Registramos tu solicitud de rellenado. Ten listos tus envases con tapa para confirmar el precio especial.</p>}</div>:
      !piezas?<p>Tu pedido está vacío. Agrega un producto para empezar.</p>:
      <form onSubmit={comprar}>
        <fieldset disabled={enviando}>
          {seleccion.map(p=><div className="linea" key={p.id}>
            <b>{p.nombre} · {p.presentacion}</b>
            <div className="fila"><div><button type="button" aria-label={'Quitar uno de '+p.nombre} onClick={()=>agregar(p.id,-1)}>−</button> {carrito[p.id]} <button type="button" disabled={carrito[p.id]>=99} aria-label={'Sumar uno de '+p.nombre} onClick={()=>agregar(p.id,1)}>＋</button></div><b>{mx(importe(p))}</b></div>
          </div>)}
          <div className="reusar">
            <label><input type="checkbox" checked={rellenado} onChange={e=>reusar(e.target.checked)}/>Entregaré mis envases para rellenado</label>
            <p>Trae tus botes de 1 o 5 L o tu porrón de 20 L en buen estado y con tapa. Te confirmaremos el precio especial antes de la entrega.</p>
          </div>
          <h3 className="fila">{ahorro?'Total de lista':rellenado?'Total antes del descuento':'Total de productos'} <span>{mx(total)}</span></h3>
          {[auto,general].filter(v=>v.litros>0).map(v=><div key={v.nombre} aria-live="polite" style={{padding:14,border:'1px solid #7ea7b8',borderRadius:14}}>
            <b>{v.nombre} · {v.litros} L en porrones de 20 L</b>
            {v.tasa>0&&<p>Hasta {v.tasa}% de descuento en esta línea · Ahorro posible de {mx(v.ahorro)}</p>}
            {v.siguiente&&<p>Suma {v.siguiente[0]-v.litros} L más de esta línea para solicitar hasta {v.siguiente[1]}%.</p>}
          </div>)}
          {ahorro>0&&<div>
            <b>Con el ahorro máximo de {mx(ahorro)} pagarías {mx(total-ahorro)} por los productos.</b>
            <p>Recibimos tu solicitud a precio de lista. Confirmamos cada descuento antes del pago. Una sola entrega y pago de contado. No acumulable con rellenado.</p>
          </div>}
          <label>Nombre<input required name="cliente_web" autoComplete="name" minLength="2" maxLength="90"/></label>
          <label>Celular de 10 dígitos<input required name="telefono" type="tel" autoComplete="tel-national" pattern="[0-9]{10}" maxLength="10" inputMode="numeric"/></label>
          <Entregas/>
          <label>Fecha de entrega preferida
            <select name="fecha" required defaultValue="">
              <option value="" disabled>Elige miércoles o sábado</option>
              {diasEntrega.map(d=><option key={d} value={d}>{formato.format(new Date(d+'T12:00:00Z'))}</option>)}
            </select>
          </label>
          <label>Dirección de entrega (opcional)<input name="direccion" autoComplete="street-address" maxLength="240"/></label>
          <p>Usaremos tus datos para atender tu pedido. No se realiza ningún cargo en línea. Confirmaremos disponibilidad y, si aplica, el costo del envío antes de entregar.</p>
          {error&&<p role="alert">{error}</p>}
          <button className="accion comprar">{enviando?'Enviando…':ahorro?'Solicitar cotización':rellenado?'Comprar con rellenado':'Comprar · '+mx(total)}</button>
        </fieldset>
      </form>}
    </dialog>
  </>
}
createRoot(document.getElementById('root')).render(<Tienda/>)
