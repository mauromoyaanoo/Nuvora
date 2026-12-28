import { useEffect, useRef, useState } from 'react'

const colores = [
  ['Océano','#060e19','#72edda','#548cff',true],
  ['Blanco y naranja','#fff8f1','#ae430c','#ffae49',false],
  ['Blanco y azul','#f5faff','#155da9','#38bbd9',false],
  ['Grafito y lavanda','#151421','#c4aeff','#8074eb',true],
  ['Marfil y jade','#f6faf5','#116554','#62c69e',false],
  ['Espacio','#07091d','#9cdcff','#a274ff',true],
  ['Cobre','#211615','#ffc089','#e87359',true],
  ['Cerezo','#fff5f8','#a02457','#fb87a4',false],
  ['Bosque','#071e1a','#9aefbf','#39bda7',true],
  ['Arena','#fff9ec','#814816','#e7a33a',false],
  ['Nebulosa','#1d0d26','#ffade6','#986bff',true],
  ['Lila','#f7f5ff','#573ca8','#a489ff',false]
]
const patrones = ['Ondas','Partículas','Órbitas','Liso','Estrellas','Galaxia','Red','Puntitos','Meteoros','Luciérnagas']
const clave = 'nuvora.apariencia.v1'
const sistema = () => matchMedia('(prefers-color-scheme: dark)').matches ? 0 : 2
const reducir = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Apariencia() {
  const lienzo = useRef(null)
  const [estilo,cambiar] = useState(()=>{
    try { return JSON.parse(localStorage.getItem(clave)) || {} } catch { return {} }
  })
  const [auto,actualizar] = useState(sistema)
  const [quieto,reducido] = useState(reducir)
  const color = colores[estilo.color] ? estilo.color : auto
  const patron = patrones[estilo.patron] ? estilo.patron : 0
  const pausa = estilo.pausa ?? quieto
  const [,base,acento,tono,oscuro] = colores[color]
  function elegir(cambio) {
    const valor = {...estilo,...cambio}
    cambiar(valor)
    try { localStorage.setItem(clave,JSON.stringify(valor)) } catch {}
  }
  useEffect(()=>{
    const medios = [matchMedia('(prefers-color-scheme: dark)'),matchMedia('(prefers-reduced-motion: reduce)')]
    function adaptar(){ actualizar(sistema()); reducido(reducir()) }
    medios.forEach(m=>m.addEventListener('change',adaptar))
    return ()=>medios.forEach(m=>m.removeEventListener('change',adaptar))
  },[])
  useEffect(()=>{
    const panel = lienzo.current.closest('.panel')
    panel.dataset.modo = oscuro ? 'noche' : 'dia'
    panel.style.setProperty('--fondo',base)
    panel.style.setProperty('--boton',acento)
    panel.style.setProperty('--acento',acento)
    panel.style.setProperty('--tono',tono)
  },[color])

  useEffect(()=>{
    const canvas = lienzo.current
    const ctx = canvas.getContext('2d')
    if (!ctx || patron===3) return
    let w,h,x,y,X,Y,t=0,prev=0,id,ondas=[]
    const semillas = Array.from({length:1250},()=>[Math.random(),Math.random(),Math.random()])
    function punto(px,py,r,alpha){
      ctx.globalAlpha=Math.min(1,alpha)*(oscuro?1:.76)
      ctx.beginPath()
      ctx.arc(px,py,r,0,Math.PI*2)
      ctx.fill()
    }
    function espacio(){
      const cx=w*.69+(x-w*.69)*.28, cy=Math.min(h*.32,285)+(y-h*.32)*.22
      const radio=Math.min(w*.62,490)
      const red=[]
      const max=[0,0,0,0,480,1250,Math.min(105,Math.round(w/8)),0,190,75][patron]
      if(patron===7){
        const paso=w<600?20:26
        for(let i=0;i<w+paso;i+=paso) for(let j=0;j<h+paso;j+=paso){
          const dx=i-x,dy=j-y,d=Math.hypot(dx,dy)
          const fuerza=Math.exp(-d*d/19500)
          const pulso=(1+Math.sin(d*.045-t*2))*.5
          punto(i+dx*fuerza*.48,j+dy*fuerza*.48,1+fuerza*2+pulso*.6,.22+fuerza*.52+pulso*.12)
        }
      }
      for(let i=0;i<max;i++){
        const [u,v,z]=semillas[i]
        const brillo=(1+Math.sin(t*(1+z)+u*85))*.5
        if(patron===5){
          const r=u*u*radio
          const ang=i%4*Math.PI/2+u*5+t*(.1+.18*(1-u))+(v-.5)*.76
          const px=r*Math.cos(ang), py=r*Math.sin(ang)*.52+(z-.5)*radio*.11
          punto(cx+px*.94+py*.34,cy-px*.34+py*.94,.45+z*1.05,.2+.6*brillo)
          continue
        }
        const px=(u*w+(x-w/2)*z*.1+w)%w
        const py=(v*h+(y-h/2)*z*.1+h)%h
        if(patron===6 || patron===9){
          const a=px+26*Math.sin(t*.43+v*40), b=py+30*Math.cos(t*.35+u*18)
          const cerca=Math.max(0,1-Math.hypot(a-x,b-y)/180)
          if(patron===6){
            for(const [ox,oy] of red){
              const distancia=Math.hypot(ox-a,oy-b)
              if(distancia>135) continue
              ctx.globalAlpha=(1-distancia/135)*(.42+cerca*.48)
              ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(ox,oy);ctx.stroke()
            }
            red.push([a,b])
          } else {
            punto(a,b,6+brillo*8,.09*brillo)
            punto(a,b,4+brillo*3,.16*brillo)
          }
          punto(a,b,1+z*1.8+cerca,.2+brillo*.6+cerca)
        } else if(patron===8 && i<16){
          const avance=(t*(.12+z*.12)+v)%1
          const a=u*(w+300)-avance*300, b=avance*(h+150)-40
          const longitud=40+z*82
          const cola=ctx.createLinearGradient(a,b,a+longitud*.65,b-longitud)
          cola.addColorStop(0,acento);cola.addColorStop(1,tono+'00')
          ctx.strokeStyle=cola;ctx.globalAlpha=.67
          ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(a+longitud*.65,b-longitud);ctx.stroke()
          punto(a,b,1.6,.95)
        } else {
          const a=(px+t*5*z)%w
          punto(a,py,.35+z*z*1.22,.25+brillo*.65)
          if(i%21===0){
            ctx.globalAlpha=brillo*.6
            ctx.fillRect(a-4,py,8,1);ctx.fillRect(a,py-4,1,8)
          }
        }
      }
    }
    function pintar() {
      ctx.clearRect(0,0,w,h)
      const luz=ctx.createRadialGradient(x,y,0,x,y,Math.max(w*.48,350))
      luz.addColorStop(0,tono+(oscuro?'44':'32'))
      luz.addColorStop(1,tono+'00')
      ctx.fillStyle=luz
      ctx.fillRect(0,0,w,h)
      const tinta=ctx.createLinearGradient(0,0,w,h*.36)
      tinta.addColorStop(0,tono)
      tinta.addColorStop(.68,acento)
      tinta.addColorStop(1,tono)
      ctx.strokeStyle=ctx.fillStyle=tinta
      const alto=Math.min(h*.32,290)
      const filas=w<700?38:64
      if(patron>=4) espacio()
      else for(let j=0;j<filas;j++){
        const q=j/filas
        ctx.globalAlpha=(oscuro ? .19 : .115)*(1+.8*Math.cos(q*10)**8)
        ctx.beginPath()
        if(patron===2){
          ctx.ellipse(w*.78+(x-w*.7)*.22,alto+(y-alto)*.22,30+q*w*.58,16+q*155,
            Math.sin(t*.24+q*3)*.48,0,Math.PI*2)
        } else {
          const paso=patron===1?10:7
          for(let i=-paso;i<w+paso;i+=paso){
            const u=i/w
            let b=alto+(q-.5)*132+Math.sin(u*6+t*.52+q*2)*65+Math.cos(u*10-t*.46-q*3)*38+(u-.65)*Math.sin(q*4+t*.25)*122
            const dx=i-x,dy=b-y,r=Math.sqrt(dx*dx+dy*dy),m=Math.exp(-r*r/31000)
            b+=m*(dy*.7+Math.sin(r*.043-t*2)*14)
            for(const a of ondas){
              const z=Math.hypot(i-a.x,b-a.y)-a.r
              b+=18*Math.exp(-z*z/1500-a.r/300)*Math.sin(z*.065)
            }
            if(patron===1) ctx.rect(i+dx*m*.22,b,2+m,2+m)
            else ctx.lineTo(i+dx*m*.22,b)
          }
        }
        if(patron===1){ctx.globalAlpha*=1.8;ctx.fill()}else ctx.stroke()
      }
      ctx.strokeStyle=tinta
      for(const a of ondas){
        ctx.globalAlpha=.5*Math.exp(-a.r/100)
        ctx.beginPath();ctx.arc(a.x,a.y,a.r,0,Math.PI*2);ctx.stroke()
      }
      ctx.globalAlpha=1
    }
    function ajustar(){
      w=innerWidth;h=innerHeight
      const d=Math.min(devicePixelRatio,1.5)
      canvas.width=w*d;canvas.height=h*d
      ctx.setTransform(d,0,0,d,0,0)
      X=x=w*.76;Y=y=h*.28
      pintar()
    }
    function animar(ms){
      const dt=Math.min((ms-prev)/1000,.06)
      if(dt>=.032){
        prev=ms;t+=dt;x+=(X-x)*.15;y+=(Y-y)*.15
        ondas=ondas.filter(a=>(a.r+=dt*250)<530)
        pintar()
      }
      id=requestAnimationFrame(animar)
    }
    function mover(e){X=e.clientX;Y=e.clientY}
    function tocar(e){mover(e);ondas.push({x:X,y:Y,r:1});ondas=ondas.slice(-3)}
    ajustar()
    addEventListener('resize',ajustar)
    if(!pausa){
      addEventListener('pointermove',mover)
      addEventListener('pointerdown',tocar)
      id=requestAnimationFrame(animar)
    }
    return ()=>{
      cancelAnimationFrame(id)
      removeEventListener('pointermove',mover)
      removeEventListener('pointerdown',tocar)
      removeEventListener('resize',ajustar)
    }
  },[color,patron,pausa])

  return <div className="apariencia">
    <canvas hidden={patron===3} ref={lienzo} aria-hidden="true"/>
    <label className="paleta"><i/>
      <select aria-label="Cambiar color" value={estilo.color??'auto'} onChange={e=>elegir({color:e.target.value==='auto'?null:Number(e.target.value)})}>
        <option value="auto">Automático</option>
        {colores.map(([nombre],i)=><option key={nombre} value={i}>{nombre}</option>)}
      </select>
    </label>
    <select aria-label="Cambiar fondo" value={patron} onChange={e=>elegir({patron:Number(e.target.value)})}>
      {patrones.map((nombre,i)=><option key={nombre} value={i}>{nombre}</option>)}
    </select>
    {patron!==3 && <button title={pausa?'Activar movimiento':'Pausar movimiento'} aria-label={pausa?'Activar movimiento':'Pausar movimiento'} onClick={()=>elegir({pausa:!pausa})}>{pausa?'▷':'Ⅱ'}</button>}
  </div>
}
