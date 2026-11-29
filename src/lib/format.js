export const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

export const soles = (n) =>
  'S/ ' + Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const num = (n, d = 0) => Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: d, maximumFractionDigits: d })

// Fechas 'YYYY-MM-DD' se interpretan como locales (evita desfase de zona horaria)
function aFecha(f) {
  if (!f) return null
  if (typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f)) {
    const [y, m, d] = f.split('-').map(Number)
    return new Date(y, m - 1, d)
  }
  return new Date(f)
}

export const fecha = (f) => {
  const d = aFecha(f)
  return d ? d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
}
export const fechaLarga = (f) => {
  const d = aFecha(f)
  return d ? d.toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'
}
export const fechaHora = (f) => {
  const d = aFecha(f)
  return d ? d.toLocaleString('es-PE', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'
}
export const hora = (h) => (h ? h.slice(0, 5) : '—')

export const hoyISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const nombreCorto = (c) => (c ? `${c.nombres.split(' ')[0]} ${c.apellidos.split(' ')[0]}` : '—')
export const nombreCompleto = (c) => (c ? `${c.nombres} ${c.apellidos}` : '—')

export const antiguedad = (ingreso) => {
  const d = aFecha(ingreso)
  if (!d) return '—'
  const meses = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24 * 30.44))
  const a = Math.floor(meses / 12)
  const m = meses % 12
  return [a ? `${a} año${a > 1 ? 's' : ''}` : '', m ? `${m} mes${m > 1 ? 'es' : ''}` : ''].filter(Boolean).join(' y ') || 'Menos de 1 mes'
}

export const edad = (nac) => {
  const d = aFecha(nac)
  if (!d) return null
  return Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24 * 365.25))
}

export const ROLES = { admin: 'Admin RR.HH.', jefe: 'Jefe', colaborador: 'Colaborador' }
