import { useEffect, useState } from 'react'
import { supabase, configured } from './supabase'
import Productos from './Productos.jsx'
const PANTALLAS = import.meta.glob('./pantallas/*.jsx', { eager: true })

const SECCIONES = [
  { id: 'inicio', nombre: 'Inicio', vacio: 'Aquí verás ventas, costos y utilidad del mes en cuanto registres tu primera venta.' },
  { id: 'ventas', nombre: 'Ventas', vacio: 'Todavía no hay ventas. Registra la primera para ver tu avance.' },
  { id: 'costos', nombre: 'Costos', vacio: 'Sin gastos registrados. Agrega materia prima, envases y transporte para calcular tu margen.' },
  { id: 'productos', nombre: 'Productos', vacio: '' },
  { id: 'clientes', nombre: 'Clientes', vacio: 'Aún no tienes clientes. Sepáralos en hogares y tiendas para dar seguimiento a sus recompras.' },
  { id: 'proyectos', nombre: 'Proyectos', vacio: 'Sin proyectos activos. Crea uno, por ejemplo el lanzamiento de un producto nuevo.' },
  { id: 'agenda', nombre: 'Agenda', vacio: 'No hay eventos. Agenda una entrega, una visita o un cobro.' },
  { id: 'bitacora', nombre: 'Bitácora', vacio: 'Tu bitácora está en blanco. Anota qué hiciste hoy y qué aprendiste.' },
]

const Marca = ({ chica }) => (
  <div className={'marca' + (chica ? ' chica' : '')}>
    <img src="./mark.svg" alt="" />
    <span>NUVORA</span>
  </div>
)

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

function Panel({ sesion }) {
  const [id, setId] = useState(() => location.hash.slice(1) || 'inicio')
  useEffect(() => {
    const f = () => setId(location.hash.slice(1) || 'inicio')
    addEventListener('hashchange', f); return () => removeEventListener('hashchange', f)
  }, [])
  const sec = SECCIONES.find(s => s.id === id) || SECCIONES[0]
      const Vista = PANTALLAS['./pantallas/' + sec.id[0].toUpperCase() + sec.id.slice(1) + '.jsx']?.default

  return (
    <div className="panel">
      <nav aria-label="Secciones">
        <Marca chica />
        <ul>
          {SECCIONES.map(s => (
            <li key={s.id}><a href={'#' + s.id} aria-current={s.id === sec.id ? 'page' : undefined}>{s.nombre}</a></li>
          ))}
        </ul>
        <button className="salir" onClick={() => supabase.auth.signOut()}>Cerrar sesión</button>
      </nav>
      <main>
        <h1>{sec.nombre}</h1>
               {sec.id === 'productos' ? <Productos /> : Vista ? <Vista /> : (
          <>
            <p className="vacio">{sec.vacio}</p>
            <p className="nota">Esta sección se activa en la fase 2.</p>
          </>
        )}
      </main>
    </div>
  )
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
  return sesion ? <Panel sesion={sesion} /> : <Login />
}
