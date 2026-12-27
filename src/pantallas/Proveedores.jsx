import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

const mxn = valor => Number(valor).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })

// El gasto y su desglose comparten un solo registro en Costos.
export default function Proveedores() {
  const [compras, setCompras] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let activo = true
    async function cargar() {
      const { data, error } = await supabase.from('costos')
        .select('id, fecha, monto, notas').like('notas', 'Proveedor: %')
        .order('fecha', { ascending: false })
      if (!activo) return
      if (error) setError(true)
      else setCompras(data)
    }
    cargar()
    return () => { activo = false }
  }, [])

  if (error) return <p className="error">No se pudieron cargar los proveedores.</p>
  if (!compras) return <p className="nota">Cargando proveedores…</p>
  if (!compras.length) return <p className="vacio">Todavía no hay compras de proveedores.</p>

  const proveedores = new Map()
  for (const compra of compras) {
    const [cabecera, contacto, telefono, direccion, ...detalle] = compra.notas.split('\n')
    const nombre = cabecera.slice('Proveedor: '.length)
    if (!proveedores.has(nombre)) proveedores.set(nombre, { contacto, telefono, direccion, gastos: [] })
    proveedores.get(nombre).gastos.push({ ...compra, detalle })
  }

  return <div className="operacion">
    {Array.from(proveedores, ([nombre, { contacto, telefono, direccion, gastos }]) =>
      <article key={nombre} className="prod-grupo comprobante">
        <header><h2>{nombre}</h2><strong>{mxn(gastos.reduce((s, g) => s + Number(g.monto), 0))}</strong></header>
        <p>{contacto} · <a href={'tel:' + telefono?.replace(/[^+0-9]/g, '')}>{telefono}</a></p>
        <p className="nota">{direccion}</p>
        {gastos.map(g => <section key={g.id} style={{borderTop:'1px solid var(--borde)', marginTop:24, paddingTop:16}}>
          <header><h2>Compra</h2><time dateTime={g.fecha}>{g.fecha.split('-').reverse().join('/')}</time></header>
          <dl style={{margin:0}}>
            {g.detalle.map((linea, i) => {
              const [concepto, importe] = linea.split(' | ')
              return <div key={i} style={{display:'flex', justifyContent:'space-between', gap:8, paddingBlock:8, flexWrap:'wrap'}}>
                <dt>{concepto}</dt><dd style={{margin:0}}>{importe}</dd>
              </div>
            })}
          </dl>
          <footer><b>Total con IVA</b><strong>{mxn(g.monto)}</strong></footer>
        </section>)}
        <p><a href="#costos">Ver gastos en Costos</a></p>
      </article>
    )}
  </div>
}
