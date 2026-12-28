import { useEffect, useRef, useState } from 'react'

const colores = [
  ['Océano','#060e19','#72edda','#548cff',true],
  ['Blanco y naranja','#fff8f1','#ae430c','#ffae49',false],
  ['Blanco y azul','#f5faff','#155da9','#38bbd9',false],
  ['Grafito y lavanda','#151421','#c4aeff','#8074eb',true],
  ['Marfil y jade','#f6faf5','#116554','#62c69e',false]
]
const patrones = ['Ondas','Partículas','Órbitas','Liso']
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
  const [nombre,base,acento,tono,oscuro] = colores[color]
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
      for(let j=0;j<filas;j++){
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
    <button title="Cambiar color" onClick={()=>elegir({color:estilo.color==null?0:color===colores.length-1?null:color+1})}>
      <i/>{estilo.color==null?'Automático':nombre}
    </button>
    <button title="Cambiar fondo" onClick={()=>elegir({patron:(patron+1)%patrones.length})}>⇄ {patrones[patron]}</button>
    {patron!==3 && <button title={pausa?'Activar movimiento':'Pausar movimiento'} aria-label={pausa?'Activar movimiento':'Pausar movimiento'} onClick={()=>elegir({pausa:!pausa})}>{pausa?'▷':'Ⅱ'}</button>}
  </div>
}
