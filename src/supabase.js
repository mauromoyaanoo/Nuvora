import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const configured = Boolean(url && key)
export const supabase = configured ? createClient(url, key, {
  // Mantener la sesión solo en memoria mientras esta página siga abierta.
  auth: { persistSession: false, detectSessionInUrl: false },
}) : null

// Al volver desde la caché del historial, descartar el panel anterior.
if (configured) {
  window.addEventListener('pageshow', event => {
    if (event.persisted) window.location.reload()
  })
}
