import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

const categorias = ['materia prima', 'envases', 'transporte', 'servicios', 'otros']
const titulo = s => s[0].toUpperCase() + s.slice(1)
const mxn = n => Number(n).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })
const fechaLocal = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-')
const nuevo = () => ({ fecha: fechaLocal(new Date()), concepto: '', categoria: categorias[0], monto: '', notas: '' })
const sel = { font: 'inherit', padding: '12px 14px', borderRadius: 14, border: '1px solid var(--linea)', background: 'var(--campo)', color: 'inherit' }

async function resumenMensual() {
  const hoy = new Date()
  const inicio = fechaLocal(new Date(hoy.getFullYear(), hoy.getMonth(), 1))
  const fin = fechaLocal(new Date(hoy.getFullYear(), hoy.getMonth() + 1, 1))
  const totales = Object.fromEntries(categorias.map(c => [c, 0]))
  // Sumar en centavos y paginar sin el límite del historial.
  const pagina = 500
  for (let desde = 0; ; desde += pagina) {
    const { data, error } = await supabase.from('costos').select('categoria, monto')
      .gte('fecha', inicio).lt('fecha', fin).order('id').range(desde, desde + pagina - 1)
    if (error) throw error
    for (const gasto of data) totales[gasto.categoria] += Math.round(Number(gasto.monto) * 100)
    if (data.length < pagina) return totales
  }
}

export default function Costos({ compra, config }) {
  const inicial = () => ({...nuevo(),categoria:config.categorias[0]})
  const [datos, setDatos] = useState(null)
  const [f, setF] = useState(() => compra ? { ...inicial(), concepto: 'Compra de ' } : inicial())
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [borrar, setBorrar] = useState(null)
  const set = k => e => setF({ ...f, [k]: e.target.value })

  async function cargar() {
    setError('')
    try {
      const [historial, totales] = await Promise.all([
        supabase.from('costos').select('id, fecha, concepto, categoria, monto, notas')
          .order('fecha', { ascending: false }).order('id', { ascending: false }).limit(200),
        resumenMensual(),
      ])
      if (historial.error) throw historial.error
      setDatos({ gastos: historial.data, totales })
    } catch (err) {
      setDatos(null)
      setError('No se pudieron cargar los gastos. ' + err.message)
    }
  }

  useEffect(() => { cargar() }, [])

  async function guardar(operacion, limpiar = false) {
    setOcupado(true)
    setError('')
    setBorrar(null)
    try {
      const { error } = await operacion
      if (error) throw error
      if (limpiar) setF(inicial())
      await cargar()
    } catch (err) {
      setError('No se pudo guardar el cambio. ' + err.message)
    } finally {
      setOcupado(false)
    }
  }

  function agregar(e) {
    e.preventDefault()
    if (!f.concepto.trim() || (compra && f.concepto.trim() === 'Compra de')) return setError('Escribe el concepto del gasto.')
    guardar(supabase.from('costos').insert({
      ...f, concepto: f.concepto.trim(), monto: Number(f.monto), notas: f.notas.trim() || null,
    }), true)
  }

  if (!datos && error) return <><p className="error" role="alert">{error}</p><button onClick={cargar}>Reintentar</button></>
  if (!datos) return <p className="nota">Cargando gastos…</p>

  const { gastos, totales } = datos
  const total = Object.values(totales).reduce((s, n) => s + n, 0)

  return (
    <>
      <section className="prod-grupo">
        <p className="nota" style={{ margin: 0 }}>Gastado este mes</p>
        <p style={{ fontSize: '1.9rem', fontWeight: 500, margin: '0 0 14px' }}>{mxn(total / 100)}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px 32px' }}>
          {categorias.map(c => (
            <div key={c}>
              <p className="nota" style={{ margin: 0 }}>{titulo(c)}</p>
              <strong>{mxn(totales[c] / 100)}</strong>
            </div>
          ))}
        </div>
      </section>

      {compra && <p className="nota">La compra se registra como gasto. No cambia las existencias del inventario.</p>}
      <form className="prod-nuevo" onSubmit={agregar} style={{ display: 'grid', gap: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', alignItems: 'end' }}>
        <label>Fecha<input disabled={ocupado} type="date" required value={f.fecha} onChange={set('fecha')} /></label>
        <label>Concepto<input disabled={ocupado} required value={f.concepto} onChange={set('concepto')} /></label>
        <label>Categoría
          <select disabled={ocupado} style={sel} value={f.categoria} onChange={set('categoria')}>
            {config.categorias.map(c => <option key={c} value={c}>{titulo(c)}</option>)}
          </select>
        </label>
        <label>Monto ($)<input disabled={ocupado} type="number" required min="0.01" step="0.01" inputMode="decimal" value={f.monto} onChange={set('monto')} /></label>
        <label>Notas (opcional)<input disabled={ocupado} value={f.notas} onChange={set('notas')} /></label>
        <button disabled={ocupado}>{compra ? 'Registrar compra' : 'Registrar gasto'}</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}

      <div style={{ marginTop: 18 }}>
        {!gastos.length && <p className="nota">Todavía no hay gastos. Registra el primero arriba.</p>}
        {gastos.map(g => (
          <section className="prod-grupo" key={g.id} style={{ overflowWrap: 'anywhere' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0 }}>{g.concepto}</h2>
              <strong>{mxn(g.monto)}</strong>
            </div>
            <p className="nota" style={{ margin: '4px 0 0' }}>{g.fecha} · {titulo(g.categoria)}</p>
            {g.notas && <p className="nota" style={{whiteSpace:'pre-line'}}>{g.notas}</p>}
            <div style={{ marginTop: 10 }}>
              {borrar === g.id ? (
                <>
                  <button disabled={ocupado} onClick={() => guardar(supabase.from('costos').delete().eq('id', g.id))}>Sí, borrar</button>{' '}
                  <button onClick={() => setBorrar(null)} style={{ opacity: 0.6 }}>Cancelar</button>
                </>
              ) : (
                <button disabled={ocupado} onClick={() => setBorrar(g.id)} style={{ opacity: 0.6 }}>Borrar</button>
              )}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}
