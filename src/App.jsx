import { useEffect, useState, useRef, createContext, useContext } from 'react'
import { supabase, configured } from './supabase'
import Productos from './Productos.jsx'

const PANTALLAS = import.meta.glob('./pantallas/*.jsx', { eager: true })

const SECCIONES = [
  { id: 'inicio', nombre: 'Dashboard' },
  { id: 'ventas', nombre: 'Ventas', vacio: 'Todavía no hay ventas. Registra la primera para ver tu avance.' },
  { id: 'productos', nombre: 'Inventario' },
  { id: 'pedidos', nombre: 'Pedidos', vacio: 'Aquí podrás crear pedidos y consultar los que falten por entregar.' },
  { id: 'costos', nombre: 'Costos', vacio: 'Sin gastos registrados. Agrega materia prima, envases y transporte para calcular tu margen.' },
  { id: 'clientes', nombre: 'Clientes', vacio: 'Aún no tienes clientes. Sepáralos en hogares y tiendas para dar seguimiento a sus recompras.' },
  { id: 'proyectos', nombre: 'Proyectos', vacio: 'Sin proyectos activos. Crea uno, por ejemplo el lanzamiento de un producto nuevo.' },
  { id: 'agenda', nombre: 'Agenda', vacio: 'No hay eventos. Agenda una entrega, una visita o un cobro.' },
  { id: 'bitacora', nombre: 'Bitácora', vacio: 'Tu bitácora está en blanco. Anota qué hiciste hoy y qué aprendiste.' },
]

const ICONOS = {
  pedidos: <path d="M5 7h14l1 14H4L5 7zm4 0V5a3 3 0 0 1 6 0v2M9 13l2 2 4-4" />,
  inicio: <path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
  ventas: <path d="m3 17 6-6 4 4 8-8M15 7h6v6" />,
  costos: <><circle cx="12" cy="12" r="9" /><path d="M12 7v10M15 9.6c0-1-1.3-1.7-3-1.7s-3 .7-3 1.9 1.3 1.6 3 2 3 .8 3 2-1.3 1.9-3 1.9-3-.8-3-1.8" /></>,
  productos: <path d="m3 7.5 9-4.5 9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9" />,
  clientes: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.9.7 3.2 2.4 3.5 5.2" /></>,
  proyectos: <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v8.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" />,
  agenda: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  bitacora: <path d="M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6zM6 3.5v17M10 8h5M10 12h5" />,
  salir: <path d="M10 4H6a1.5 1.5 0 0 0-1.5 1.5v13A1.5 1.5 0 0 0 6 20h4M15 8l4 4-4 4M19 12H9" />,
}

const Icono = ({ n }) => (
  <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {ICONOS[n]}
  </svg>
)

const Chip = ({ n }) => <span className="chip"><Icono n={n} /></span>

const Tema = createContext("auto")
const Marca = ({ chica }) => {
  const tema = useContext(Tema)
  const logo = chica ? 'horizontal' : 'vertical'
  return (
    <picture className={chica ? 'marca chica' : 'marca'}>
      <source media={tema === 'auto' ? '(prefers-color-scheme: dark)' : tema === 'oscuro' ? 'all' : 'not all'} srcSet={`./NUVORA_${logo}_blanco.png`} />
      <img src={`./NUVORA_${logo}_azul.png`} alt="Nuvora" />
    </picture>
  )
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
    if (error) setError(error.message)
    setCargando(false)
  }

  return (
    <main className="login">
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

function Panel({ cambiarTema }) {
  const menu = useRef(null)
  const tema = useContext(Tema)
  const [id, setId] = useState(() => location.hash.slice(1) || 'inicio')
  useEffect(() => {
    const f = () => setId(location.hash.slice(1) || 'inicio')
    addEventListener('hashchange', f); return () => removeEventListener('hashchange', f)
  }, [])
  const destino = { dashboard: 'inicio', inventario: 'productos', compras: 'costos' }[id] || id
  const sec = SECCIONES.find(s => s.id === destino) || SECCIONES[0]
  const Vista = PANTALLAS['./pantallas/' + sec.id[0].toUpperCase() + sec.id.slice(1) + '.jsx']?.default
  const salir = () => supabase.auth.signOut()

  const grupos = [
    ['General', SECCIONES.slice(0, 4)],
    ['Gestión', SECCIONES.slice(4, 6)],
    ['Organización', SECCIONES.slice(6)]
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
    <div className="panel">
      <nav aria-label="Secciones">
        <Marca chica />
        <ul>{grupos.map(enlaces)}</ul>
        <button className="mas" aria-haspopup="dialog" onClick={() => menu.current.showModal()}>
          <span className="chip" aria-hidden="true">•••</span>Más
        </button>
        <button className="salir" onClick={salir}><Chip n="salir" />Cerrar sesión</button>
      </nav>
      <dialog ref={menu} aria-label="Más secciones">
        <form method="dialog"><button className="secundario">Cerrar</button></form>
        <ul>{grupos.slice(1).map(enlaces)}</ul>
      </dialog>
      <main>
        <div className="cab">
          <div><span className="grupo-nav">{grupo}</span><h1>{sec.nombre}</h1></div>
          <select aria-label="Tema del portal" value={tema} onChange={e => cambiarTema(e.target.value)}>
            <option value="auto">Automático</option>
            <option value="claro">Claro</option>
            <option value="oscuro">Oscuro</option>
          </select>
          <button className="salir-m" aria-label="Cerrar sesión" onClick={salir}><Icono n="salir" /></button>
        </div>
        {sec.id === 'productos' ? <Productos /> : Vista ? <Vista key={id} compra={id === 'compras'} /> : (
          <>
            <div className="vacio"><Chip n={sec.id} /><p>{sec.vacio}</p></div>
            <p className="nota">Próximamente.</p>
          </>
        )}
      </main>
    </div>
  )
}

export default function App() {
  const [tema, cambiarTema] = useState(() => localStorage.getItem('nuvora-tema') || 'auto')
  useEffect(() => {
    document.documentElement.dataset.tema = tema
    localStorage.setItem('nuvora-tema', tema)
  }, [tema])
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
  return <Tema.Provider value={tema}>{sesion ? <Panel cambiarTema={cambiarTema} /> : <Login />}</Tema.Provider>
}
