import { useState } from 'react'
import { supabase } from '../supabase'

export const opciones = {
  pagos: ['efectivo','transferencia','tarjeta','fiado'],
  canales: ['mostrador','hogar','tienda'],
  categorias: ['materia prima','envases','transporte','servicios','otros']
}

export function preferencias(usuario) {
  const config = {negocio:'NÚVORA',nombre:'Mauro',inicio:'hoy',minimo:5,capacidad:20,...usuario.user_metadata?.nuvora}
  if (/^nuvora$/i.test(config.negocio)) config.negocio = 'NÚVORA'
  for (const [campo,lista] of Object.entries(opciones)) {
    const elegidos = lista.filter(x=>Array.isArray(config[campo]) && config[campo].includes(x))
    config[campo] = elegidos.length ? elegidos : lista
  }
  return config
}

const secciones = [
  ['negocio','Datos del negocio','Nombre, contacto y domicilio'],
  ['perfil','Mi perfil','Nombre y cuenta de administración'],
  ['seguridad','Seguridad y contraseña','Contraseña y sesiones abiertas'],
  ['preferencias','Preferencias del sistema','Pantalla de inicio y formato'],
  ['pagos','Métodos de pago','Opciones para nuevas ventas'],
  ['canales','Canales de venta','Mostrador, hogar y tienda'],
  ['categorias','Categorías de gastos','Opciones para registrar costos'],
  ['inventario','Inventario','Capacidad y alerta de nivel bajo'],
  ['usuarios','Gestión de usuarios','Cuenta actual y administración de accesos']
]

export default function Configuracion({usuario,config}) {
  const [grupo,seleccionar] = useState('negocio')
  const [ocupado,esperar] = useState(false)
  const [aviso,mostrar] = useState('')
  const [error,avisar] = useState('')
  const texto = (nombre,titulo,tipo='text',obligatorio=false) =>
    <label>{titulo}<input name={nombre} type={tipo} defaultValue={config[nombre]??''} required={obligatorio} maxLength={120}/></label>

  async function guardar(e) {
    e.preventDefault()
    const form = e.currentTarget
    const datos = new FormData(form)
    mostrar('')
    avisar('')
    esperar(true)
    try {
      if (e.nativeEvent.submitter?.value==='sesiones') {
        const {error} = await supabase.auth.signOut({scope:'others'})
        if (error) return avisar('No se pudieron cerrar las otras sesiones.')
        mostrar('Se cerraron las otras sesiones. El acceso puede durar hasta que venza la sesión actual de cada dispositivo.')
      } else if (grupo==='seguridad') {
        if (datos.get('nueva')!==datos.get('repetir')) return avisar('Las contraseñas no coinciden.')
        if (datos.get('actual')===datos.get('nueva')) return avisar('Elige una contraseña diferente.')
        const {error} = await supabase.auth.updateUser({current_password:datos.get('actual'),password:datos.get('nueva')})
        if (error) return avisar('No se pudo cambiar la contraseña. Revisa la actual y los requisitos de la nueva.')
        form.reset()
        mostrar('Contraseña actualizada.')
      } else {
        const cambios = {}
        if (opciones[grupo]) {
          cambios[grupo] = datos.getAll(grupo)
          if (!cambios[grupo].length) return avisar('Deja al menos una opción activa.')
        } else {
          for (const [k,v] of datos) cambios[k] = v.trim()
          if (cambios.nombre==='' || cambios.negocio==='') return avisar('Escribe un nombre.')
          if (grupo==='inventario') {
            cambios.minimo = Number(cambios.minimo)
            cambios.capacidad = Number(cambios.capacidad)
            if (cambios.minimo>=cambios.capacidad) return avisar('El mínimo debe ser menor que la capacidad.')
          }
        }
        const {error} = await supabase.auth.updateUser({data:{nuvora:{...config,...cambios}}})
        if (error) return avisar('No se pudieron guardar los cambios. Inténtalo de nuevo.')
        mostrar('Cambios guardados en tu cuenta.')
      }
    } catch { avisar('Revisa tu conexión e inténtalo de nuevo.') }
    finally { esperar(false) }
  }

  return <div className="sistema">
    <label className="selector-ajustes">Apartado<select value={grupo} disabled={ocupado} onChange={e=>{seleccionar(e.target.value);mostrar('');avisar('')}}>
      {secciones.map(([id,t])=><option key={id} value={id}>{t}</option>)}
    </select></label>
    <div className="lista-ajustes" role="group" aria-label="Configuración">
      {secciones.map(([id,titulo,detalle])=><button key={id} disabled={ocupado} aria-pressed={grupo===id}
        onClick={()=>{seleccionar(id);mostrar('');avisar('')}}>{titulo}<small>{detalle}</small></button>)}
    </div>
    <form key={grupo} className="prod-grupo" onSubmit={guardar} onChange={()=>{mostrar('');avisar('')}}>
      <h2>{secciones.find(s=>s[0]===grupo)[1]}</h2>
      {grupo==='negocio' && <>
        {texto('negocio','Nombre comercial para tus reportes','text',true)}
        {texto('telefono','Teléfono','tel')}{texto('correo','Correo de contacto','email')}{texto('direccion','Domicilio')}
      </>}
      {grupo==='perfil' && <>
        {texto('nombre','Nombre para el saludo','text',true)}
        <p className="nota">Correo de acceso · {usuario.email}</p>
        <p>Perfil de administración personal</p>
      </>}
      {grupo==='seguridad' && <>
        <input type="hidden" autoComplete="username" value={usuario.email} readOnly/>
        <label>Contraseña actual<input required type="password" name="actual" autoComplete="current-password"/></label>
        <label>Nueva contraseña · mínimo 12 caracteres<input required type="password" minLength={12} name="nueva" autoComplete="new-password"/></label>
        <label>Confirmar nueva contraseña<input required type="password" minLength={12} name="repetir" autoComplete="new-password"/></label>
      </>}
      {grupo==='preferencias' && <>
        <label>Al iniciar sesión<select name="inicio" defaultValue={config.inicio}>
          <option value="hoy">Hoy</option><option value="inicio">Dashboard</option><option value="ventas">Ventas</option>
          <option value="pedidos">Pedidos</option><option value="finanzas">Finanzas</option>
        </select></label>
        <p className="nota">Español de México · MXN · Color y fondo en la barra superior</p>
      </>}
      {opciones[grupo] && <>
        <p className="nota">Elige las opciones para nuevos registros. El historial se conserva.</p>
        {opciones[grupo].map(x=><label className="opcion" key={x}>
          <input type="checkbox" name={grupo} value={x} defaultChecked={config[grupo].includes(x)}/>{x[0].toUpperCase()+x.slice(1)}
        </label>)}
        {grupo==='canales' && <small>El canal depende del tipo de cliente. Mostrador permite vender sin cliente.</small>}
      </>}
      {grupo==='inventario' && <>
        <label>Capacidad de referencia por bote (L)<input required min="1" type="number" name="capacidad" defaultValue={config.capacidad}/></label>
        <label>Alertar cuando queden estos litros o menos<input required min="0" type="number" name="minimo" defaultValue={config.minimo}/></label>
        <small>Actualiza las barras y alertas sin cambiar tus existencias.</small>
      </>}
      {grupo==='usuarios' ? <>
        <p>{config.nombre} · {usuario.email}</p>
        <p className="nota">Cuenta actual · Último acceso {new Date(usuario.last_sign_in_at).toLocaleString('es-MX')}</p>
        <p>Acceso exclusivo de la cuenta titular. El registro de nuevas cuentas está cerrado.</p>
        <a href="https://supabase.com/dashboard/project/rnccxruhixpbrhrbfmxd/auth/users" target="_blank" rel="noopener noreferrer">Administrar cuentas en Supabase ↗</a>
      </> : <button disabled={ocupado}>{ocupado?'Guardando…':grupo==='seguridad'?'Cambiar contraseña':'Guardar cambios'}</button>}
      {grupo==='seguridad' && <button disabled={ocupado} formNoValidate className="secundario" value="sesiones">Cerrar las otras sesiones</button>}
      {aviso && <p className="disponible" role="status">{aviso}</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  </div>
}
