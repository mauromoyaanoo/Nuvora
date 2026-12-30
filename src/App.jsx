import { useEffect, useState, useRef } from 'react'
import { supabase, configured } from './supabase'
import { preferencias } from './pantallas/Configuracion.jsx'
import Apariencia from './Apariencia.jsx'
import Hoy from './pantallas/Hoy.jsx'
import Productos from './Productos.jsx'

const PANTALLAS = import.meta.glob('./pantallas/*.jsx', { eager: true })

const SECCIONES = [
  { id: 'hoy', nombre: 'Hoy' },
  { id: 'inicio', nombre: 'Dashboard' },
  { id: 'ventas', nombre: 'Ventas', vacio: 'Todavía no hay ventas. Registra la primera para ver tu avance.' },
  { id: 'productos', nombre: 'Inventario' },
  { id: 'pedidos', nombre: 'Pedidos', vacio: 'Aquí podrás crear pedidos y consultar los que falten por entregar.' },
  { id: 'finanzas', nombre: 'Finanzas' },
  { id: 'costos', nombre: 'Costos', vacio: 'Sin gastos registrados. Agrega materia prima, envases y transporte para calcular tu margen.' },
  { id: 'clientes', nombre: 'Clientes', vacio: 'Aún no tienes clientes. Sepáralos en hogares y tiendas para dar seguimiento a sus recompras.' },
  { id: 'prospectos', nombre: 'Prospección' },
  { id: 'proveedores', nombre: 'Proveedores' },
  { id: 'proyectos', nombre: 'Proyectos', vacio: 'Sin proyectos activos. Crea uno, por ejemplo el lanzamiento de un producto nuevo.' },
  { id: 'agenda', nombre: 'Agenda', vacio: 'No hay eventos. Agenda una entrega, una visita o un cobro.' },
  { id: 'bitacora', nombre: 'Bitácora', vacio: 'Tu bitácora está en blanco. Anota qué hiciste hoy y qué aprendiste.' },
  { id: 'configuracion', nombre: 'Configuración' },
]

const ICONOS = {
  hoy: <><circle cx="12" cy="12" r="5"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/></>,
  pedidos: <path d="M5 7h14l1 14H4L5 7zm4 0V5a3 3 0 0 1 6 0v2M9 13l2 2 4-4" />,
  inicio: <path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
  ventas: <path d="m3 17 6-6 4 4 8-8M15 7h6v6" />,
  finanzas: <path d="M3 3v18h18M8 16v-5m5 5V5m5 11V8" />,
  costos: <><circle cx="12" cy="12" r="9" /><path d="M12 7v10M15 9.6c0-1-1.3-1.7-3-1.7s-3 .7-3 1.9 1.3 1.6 3 2 3 .8 3 2-1.3 1.9-3 1.9-3-.8-3-1.8" /></>,
  productos: <path d="m3 7.5 9-4.5 9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9" />,
  prospectos: <><circle cx="10" cy="8" r="4"/><path d="M2 21a8 8 0 0 1 15-4M19 6v8m-4-4h8"/></>,
  clientes: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.9.7 3.2 2.4 3.5 5.2" /></>,
  proveedores: <><path d="M2 17V5h12v12H8M14 9h4l4 5v3h-2M14 17h2"/><circle cx="6" cy="17" r="2"/><circle cx="18" cy="17" r="2"/></>,
  proyectos: <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v8.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" />,
  agenda: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  configuracion: <><path d="M3 7h5m4 0h9M3 17h10m4 0h4"/><circle cx="10" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/></>,
  bitacora: <path d="M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6zM6 3.5v17M10 8h5M10 12h5" />,
  salir: <path d="M10 4H6a1.5 1.5 0 0 0-1.5 1.5v13A1.5 1.5 0 0 0 6 20h4M15 8l4 4-4 4M19 12H9" />,
}

const Icono = ({ n }) => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {ICONOS[n]}
  </svg>
)

const Chip = ({ n }) => <span className="chip"><Icono n={n} /></span>

const Marca = ({ chica }) => {
  const logo = chica ? 'horizontal' : 'vertical'
  return (
    <picture className={chica ? 'marca chica' : 'marca'}>
      <source media="(prefers-color-scheme: dark)" srcSet={`./NUVORA_${logo}_blanco.png?v=acentuada`} />
      <img src={`./NUVORA_${logo}_azul.png?v=acentuada`} alt="NÚVORA" />
    </picture>
  )
}

function Entrada({breve: corta=false}) {
  const [breve] = useState(corta)
  const [visible, mostrar] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  if (!visible) return null
  return <div aria-hidden="true" className={breve ? 'entrada breve' : 'entrada'}
    onAnimationEnd={e => { if (e.target === e.currentTarget) mostrar(false) }}>
    <video muted playsInline autoPlay src="./tela.mp4" />
    <img src="./NUVORA_horizontal_azul.png?v=acentuada" alt="" />
  </div>
}

function Login() {
  const [correo, setCorreo] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  async function entrar(e) {
    e.preventDefault()
    setError(''); setCargando(true)
    const { error } = await supabase.auth.signInWithPassword({ email: correo.trim(), password: clave })
    if (error) setError('No se pudo iniciar sesión. Revisa tus datos e inténtalo de nuevo.')
    setCargando(false)
  }

  return (
    <main className="login">
      <Entrada />
      <form onSubmit={entrar}>
        <Marca />
        <label>Correo<input type="email" autoComplete="username" required value={correo} onChange={e => setCorreo(e.target.value)} /></label>
        <label>Contraseña<input type="password" autoComplete="current-password" required value={clave} onChange={e => setClave(e.target.value)} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={cargando}>{cargando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </main>
  )
}

function Panel({usuario}) {
  const config = preferencias(usuario)
  const principal = ['hoy','inicio','ventas','pedidos','finanzas'].includes(config.inicio) ? config.inicio : 'hoy'
  const menu = useRef(null)
  const inicio = useRef(null)
  const iniciado = useRef(false)
  useEffect(() => { iniciado.current = true }, [])
  function abrirMenu() {
    menu.current.showModal()
    menu.current.scrollTop = 0
  }
  function deslizar(e) {
    const punto = inicio.current
    if (!punto || !matchMedia('(max-width:760px)').matches) return
    const fin = e.changedTouches[0]
    const dx = fin.clientX - punto.clientX
    if (Math.abs(dx) < Math.max(40, 1.4 * Math.abs(fin.clientY - punto.clientY))) return
    inicio.current = null
    if (!menu.current.open) abrirMenu()
    else if (dx < 0) menu.current.close()
  }
  const movil = () => matchMedia('(max-width:760px), (pointer:coarse) and (max-width:1024px)').matches
  const [id, setId] = useState(() => movil() ? principal : location.hash.slice(1) || principal)
  useEffect(() => {
    function abrirInicio() {
      if (!movil()) return
      menu.current?.close()
      history.replaceState(null, '', '#'+principal)
      setId(principal)
      window.scrollTo(0, 0)
    }
    abrirInicio()
    const navegar = () => { setId(location.hash.slice(1) || 'hoy'); window.scrollTo(0, 0) }
    const restaurar = e => { if (e.persisted) abrirInicio() }
    addEventListener('pageshow', restaurar)
    addEventListener('hashchange', navegar)
    return () => {
      removeEventListener('pageshow', restaurar)
      removeEventListener('hashchange', navegar)
    }
  }, [])
  const destino = { dashboard: 'inicio', inventario: 'productos', compras: 'costos' }[id] || id
  const sec = SECCIONES.find(s => s.id === destino) || SECCIONES[0]
  const vistaId = ['agenda','proyectos'].includes(sec.id) ? 'hoy' : sec.id
  const Vista = vistaId === 'hoy' ? Hoy : PANTALLAS['./pantallas/' + vistaId[0].toUpperCase() + vistaId.slice(1) + '.jsx']?.default
  const salir = () => supabase.auth.signOut()

  const grupos = [
    ['General', SECCIONES.slice(0, 5)],
    ['Gestión', SECCIONES.slice(5, 10)],
    ['Organización', SECCIONES.slice(10,-1)],
    ['Sistema', SECCIONES.slice(-1)]
  ]
  const grupo = grupos.find(([, items]) => items.includes(sec))[0]
  const enlaces = ([titulo, items]) => (
    <li key={titulo}>
      <span className="grupo-nav">{titulo}</span>
      {items.map(s => (
        <a key={s.id} href={'#' + s.id} aria-current={s === sec ? 'page' : undefined}
          onClick={() => { menu.current.close(); window.scrollTo(0, 0) }}>
          <Chip n={s.id} /><span>{s.nombre}</span>
        </a>
      ))}
    </li>
  )

  return (
    <div className="panel" onTouchStart={e => {
      inicio.current = e.touches.length === 1 && !e.target.closest('input,select,textarea,.tabla-reporte,.apariencia,.hoy>header') ? e.touches[0] : null
    }} onTouchMove={deslizar} onTouchEnd={deslizar} onTouchCancel={() => { inicio.current = null }}>
      <Entrada key={id} breve={iniciado.current} />
      <nav aria-label="Secciones">
        <Marca chica />
        <ul>{grupos.map(enlaces)}</ul>
        <button className="salir" onClick={salir}><Chip n="salir" />Cerrar sesión</button>
      </nav>
      <dialog ref={menu} aria-label="Secciones" onClick={e => { if (e.target === menu.current && e.clientX > menu.current.getBoundingClientRect().right) menu.current.close() }}>
        <form method="dialog" className="perfil-menu">
          <div><Marca chica /><strong>{config.nombre}</strong></div>
          <button className="secundario" aria-label="Cerrar menú">✕</button>
        </form>
        <ul>{grupos.map(enlaces)}</ul>
        <button className="salir" onClick={salir}><Chip n="salir" />Cerrar sesión</button>
      </dialog>
      <main>
        <div className="cab">
          <button className="salir-m" aria-haspopup="dialog" onClick={abrirMenu}>☰ Menú</button>
          {sec.id === 'hoy' ? <h1 className="titulo-hoy"><Marca chica /><span>Hoy</span></h1> : <div><span className="grupo-nav">{grupo}</span><h1>{sec.nombre}</h1></div>}
          <Apariencia />
        </div>
        {sec.id === 'productos' ? <Productos config={config} /> : Vista ? <Vista key={id} config={config} usuario={usuario} pagina={sec.id} compra={id === 'compras'} /> : (
          <>
            <div className="vacio"><Chip n={sec.id} /><p>{sec.vacio}</p></div>
            <p className="nota">Próximamente.</p>
          </>
        )}
      </main>
    </div>
  )
}

function Acceso({sesion}) {
  const [estado, cambiar] = useState('verificando')
  useEffect(() => {
    let activo = true
    let ultima = 0
    async function verificar() {
      const intento = ++ultima
      const {data,error} = await supabase.rpc('acceso_nuvora')
      if (!activo || intento !== ultima) return
      cambiar(!error && data === true ? 'permitido' : 'bloqueado')
    }
    verificar()
    const intervalo = setInterval(verificar, 60000)
    window.addEventListener('focus', verificar)
    return () => {
      activo = false
      clearInterval(intervalo)
      window.removeEventListener('focus', verificar)
    }
  }, [])
  if (estado === 'permitido') return <Panel usuario={sesion.user} />
  return <main className="login"><div className="aviso"><Marca />
    {estado === 'verificando' ? <p>Verificando acceso…</p> : <>
      <p role="alert">No se pudo validar el acceso. Revisa tu conexión o vuelve a iniciar sesión.</p>
      <button onClick={()=>location.reload()}>Volver al inicio</button>
    </>}
  </div></main>
}

export default function App() {
  const [sesion, setSesion] = useState(undefined)
  useEffect(() => {
    if (!configured) return
    supabase.auth.getSession().then(({ data }) => setSesion(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSesion(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!configured) return (
    <main className="login"><div className="aviso"><Marca />
      <p>Faltan las llaves de Supabase. Copia <code>.env.example</code> a <code>.env</code> y llena las dos variables.</p></div></main>
  )
  if (sesion === undefined) return null
  return sesion ? <Acceso key={sesion.user.id} sesion={sesion} /> : <Login />
}
