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
    "Suavizante Azul Elegant",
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
  "Básicos para el hogar": [
    "Cloro 7%",
    "Aceite para Mop",
    "Aceite Rojo para Maderas",
    "Ajax con Amonia",
    "Ajax con Expell",
    "Cloro para Mascotas",
    "Cucarachicida Veneno",
    "Desengrasante Azul Eco",
    "Desengrasante Mecánicos Azul",
    "Desengrasante Power Rojo",
    "Desengrasante cocina",
    "Destapabaños",
    "Eliminador de Olores",
    "Jabón Lava Trastes Pasta 1 kg",
    "Jabón Lava Trastes Pasta 1/2 kg",
    "Jabón lava trastes Salvo",
    "Jabón Trastes con Bicarbonato",
    "Jabón Trastes Poder Vinagre",
    "Jabón Trastes Tricloro",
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
    "Pastilla de Cloro por kg",
    "Plancha Fácil",
    "Purificador Ambiental tipo Lysol",
    "Quitacochambre",
    "Repelente Moscas",
    "Repelente para Moscos Gel",
    "Repelente para Moscos Líquido",
    "Sanitizante de Superficie/tapetes",
    "Sarricida Donal-hulk",
    "Sarricida Rojo",
    "Sarrigel",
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
const categorias = ['Todos','Más vendidos',...Object.keys(apartados)]
const destacados = new Set(["Detergente Max Color","Suavizante Downy Pasión","Cloro 7%","Desengrasante cocina","Jabón lava trastes Salvo","Limpia vidrios","Multiusos Pino","Multiusos Lavanda","Shampoo para manos frutos rojos"])
const tipo = n => Object.keys(apartados).find(k=>apartados[k].includes(n)) || 'Otros'
const tonos = ['#79c8d7','#f2ac56','#568ad2','#61b89c','#6fb6f0','#ac92db','#76b88a','#ec889b','#db86bc']

async function pedir(funcion,datos={}) {
  const r=await fetch(import.meta.env.VITE_SUPABASE_URL+'/rest/v1/rpc/'+funcion,{
    method:'POST',headers:{apikey:import.meta.env.VITE_SUPABASE_ANON_KEY,'Content-Type':'application/json'},
    body:JSON.stringify(datos),signal:AbortSignal.timeout(20000)
  })
  const respuesta=await r.json()
  if(!r.ok) throw new Error(respuesta.message)
  return respuesta
}

function Producto({nombre,opciones,color,agregar}) {
  const [pos,cambiar]=useState(0)
  const p=opciones[pos]
  return <article style={{'--tinta':color}}>
    <div className="arte" aria-hidden="true">
      <div className="envase"><b>♢</b>NÚVORA<small>{p.presentacion}</small></div>
    </div>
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
  const [grupo,filtrar]=useState('Todos')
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
  const consulta=normal(q.trim())
  const coincide=n=>normal(n).includes(consulta)
  const disponibles=new Set([...grupos.keys()].map(normal))
  const productos=[...grupos].filter(([n])=>(coincide(n)||Object.entries(apartados).some(([k,v])=>coincide(k)&&v.includes(n))) && (
    grupo==='Todos'||(grupo==='Más vendidos'&&destacados.has(n))||apartados[grupo]?.some(p=>normal(p)===normal(n))))
  const pendientes=Object.entries(apartados)
    .filter(([titulo])=>grupo==='Todos'||grupo===titulo)
    .map(([titulo,nombres])=>[titulo,nombres.filter(n=>!disponibles.has(normal(n))&&(coincide(n)||coincide(titulo)))])
    .filter(([,nombres])=>nombres.length)
  const seleccion=(lista||[]).filter(p=>carrito[p.id])
  const importe=p=>Math.round(p.precio*100)*carrito[p.id]
  const total=seleccion.reduce((a,p)=>a+importe(p),0)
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
      <button className="accion" onClick={()=>dialogo.current.showModal()}>Mi pedido · {piezas}</button></div></header>
    <main className="ancho">
      <section className="portada"><small>Catálogo NÚVORA</small><h1>Menos plástico, más limpieza.</h1>
      <Entregas/></section>
      <section className="reusar">
        <h2>Reutiliza tus envases y paga menos</h2>
        <p>Conserva tus botes de 1 o 5 litros y tu porrón de 20 litros en buen estado y con tapa. Al hacer tu pedido, marca que los entregarás para rellenado y recibirás un mejor precio.</p>
      </section>
      <div className="fila filtros">
        <select aria-label="Apartado" value={grupo} onChange={e=>filtrar(e.target.value)}>
          {categorias.map(c=><option key={c} value={c}>{c==='Todos'?'Todos los apartados':c}</option>)}
        </select>
        <input type="search" placeholder="Buscar producto" aria-label="Buscar producto" value={q} onChange={e=>buscar(e.target.value)}/>
      </div>
      {fallo?<p role="alert">No pudimos cargar el catálogo. <button onClick={()=>location.reload()}>Reintentar</button></p>:!lista?<p>Cargando productos…</p>:!productos.length&&!pendientes.length?<p>No hay productos con esos filtros.</p>:null}
      {(grupo==='Todos'?['Más vendidos',...Object.keys(apartados),'Otros']:[grupo]).map(titulo=>{
        const filas=productos.filter(([n])=>grupo!=='Todos'||(destacados.has(n)?titulo==='Más vendidos':tipo(n)===titulo))
        return filas.length>0 && <section key={titulo}>
          <h2>{titulo}</h2>
          <div className="catalogo">{filas.map(([n,ops])=><Producto key={n} nombre={n} color={tonos[[...grupos.keys()].indexOf(n)%tonos.length]} opciones={[...ops].sort((a,b)=>parseInt(a.presentacion)-parseInt(b.presentacion))} agregar={agregar}/>)}</div>
        </section>
      })}
      {lista && pendientes.length>0 && <section className="ampliado">
        <h2>Catálogo por apartado</h2>
        {pendientes.map(([titulo,nombres])=><details key={titulo+grupo+consulta} open={grupo!=='Todos'||!!consulta}>
          <summary>{titulo} <small>({nombres.length})</small></summary>
          <ul>{nombres.map(n=><li key={n}>
            <div><strong>{n}</strong>
              {titulo!=='Concentrados' && titulo!=='Envases y contenedores' && !/kg$/i.test(n) && <small>1 L · 5 L · 20 L</small>}
            </div>
            <span>No disponible</span>
          </li>)}</ul>
        </details>)}
      </section>}
      <p>Precios en MXN. Imágenes ilustrativas. Disponibilidad por confirmar. Gracias por elegir NÚVORA.</p>
    </main>
    {piezas>0&&<button className="flotante accion" aria-live="polite" onClick={()=>dialogo.current.showModal()}>Ver pedido · {piezas}　 {mx(total)} →</button>}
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
          <h3 className="fila">{rellenado?'Total antes del descuento':'Total de productos'} <span>{mx(total)}</span></h3>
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
          <button className="accion comprar">{enviando?'Enviando…':rellenado?'Comprar con rellenado':'Comprar · '+mx(total)}</button>
        </fieldset>
      </form>}
    </dialog>
  </>
}
createRoot(document.getElementById('root')).render(<Tienda/>)
