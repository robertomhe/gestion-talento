import { useEffect, useState, createContext, useContext, useCallback } from 'react'
import { X, Loader2, CheckCircle2, AlertCircle } from 'lucide-react'

export const cx = (...c) => c.filter(Boolean).join(' ')

export function Card({ children, className, ...p }) {
  return (
    <div className={cx('bg-white rounded-2xl border border-slate-200/80 shadow-suave', className)} {...p}>
      {children}
    </div>
  )
}

export function CardHeader({ titulo, subtitulo, accion, className }) {
  return (
    <div className={cx('flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100', className)}>
      <div className="min-w-0">
        <h3 className="font-semibold text-tinta-900">{titulo}</h3>
        {subtitulo && <p className="text-sm text-tinta-500 mt-0.5">{subtitulo}</p>}
      </div>
      {accion}
    </div>
  )
}

const VARIANTES = {
  primario: 'bg-marca-500 text-white hover:bg-marca-600 shadow-sm',
  secundario: 'bg-white text-tinta-900 border border-slate-200 hover:bg-slate-50',
  suave: 'bg-marca-50 text-marca-700 hover:bg-marca-100',
  peligro: 'bg-red-500 text-white hover:bg-red-600',
  verde: 'bg-emerald-500 text-white hover:bg-emerald-600',
  fantasma: 'text-tinta-700 hover:bg-slate-100',
}

export function Boton({ variante = 'primario', className, cargando, children, icono: Icono, tam = 'md', ...p }) {
  return (
    <button
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap',
        tam === 'sm' ? 'px-3 py-1.5 text-sm' : 'px-4 py-2 text-sm',
        VARIANTES[variante],
        className
      )}
      disabled={cargando || p.disabled}
      {...p}
    >
      {cargando ? <Loader2 className="w-4 h-4 animate-spin" /> : Icono && <Icono className="w-4 h-4" />}
      {children}
    </button>
  )
}

const COLORES_BADGE = {
  gris: 'bg-slate-100 text-slate-700',
  azul: 'bg-marca-50 text-marca-700',
  verde: 'bg-emerald-50 text-emerald-700',
  amarillo: 'bg-amber-50 text-amber-700',
  rojo: 'bg-red-50 text-red-700',
  morado: 'bg-violet-50 text-violet-700',
}
export function Badge({ color = 'gris', children, className }) {
  return (
    <span className={cx('inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium', COLORES_BADGE[color], className)}>
      {children}
    </span>
  )
}

const ESTADO_COLOR = {
  Activo: 'verde', Cesado: 'gris', Suspendido: 'amarillo',
  Pendiente: 'amarillo', Aprobada: 'verde', Rechazada: 'rojo',
  Borrador: 'amarillo', Cerrada: 'verde',
  Puntual: 'verde', Tardanza: 'amarillo', Falta: 'rojo', Justificada: 'azul',
  Abierto: 'azul', 'En proceso': 'morado', 'En espera': 'amarillo', Resuelto: 'verde',
  Inscrito: 'gris', 'En progreso': 'azul', Aprobado: 'verde', Desaprobado: 'rojo',
  Completada: 'verde', Cerrado: 'gris', Activa: 'verde', Finalizada: 'gris',
  'En curso': 'azul', Completado: 'verde', Cancelado: 'gris',
  Alta: 'rojo', Media: 'amarillo', Baja: 'gris',
}
export const Estado = ({ valor }) => <Badge color={ESTADO_COLOR[valor] || 'gris'}>{valor}</Badge>

const PALETA = ['#6d5dfc', '#22a06b', '#f59e0b', '#e5484d', '#0ea5e9', '#d946ef', '#14b8a6', '#f97316']
export function Avatar({ persona, tam = 40, className }) {
  const nombre = persona ? `${persona.nombres || ''} ${persona.apellidos || ''}` : '?'
  const iniciales = nombre.split(' ').filter(Boolean).map((p) => p[0]).slice(0, 1).join('') +
    (persona?.apellidos?.[0] || '')
  const color = PALETA[(nombre.charCodeAt(0) + nombre.length) % PALETA.length]
  if (persona?.foto_url)
    return <img src={persona.foto_url} alt={nombre} className={cx('rounded-full object-cover', className)} style={{ width: tam, height: tam }} />
  return (
    <div
      className={cx('rounded-full flex items-center justify-center text-white font-semibold shrink-0', className)}
      style={{ width: tam, height: tam, background: color, fontSize: tam * 0.38 }}
    >
      {iniciales.toUpperCase()}
    </div>
  )
}

export function Campo({ etiqueta, children, ayuda, className }) {
  return (
    <label className={cx('block', className)}>
      {etiqueta && <span className="block text-sm font-medium text-tinta-700 mb-1">{etiqueta}</span>}
      {children}
      {ayuda && <span className="block text-xs text-tinta-500 mt-1">{ayuda}</span>}
    </label>
  )
}
const baseInput =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-tinta-900 placeholder:text-tinta-300 focus:outline-none focus:ring-2 focus:ring-marca-200 focus:border-marca-500'
export const Input = ({ className, ...p }) => <input className={cx(baseInput, className)} {...p} />
export const Textarea = ({ className, ...p }) => <textarea className={cx(baseInput, 'min-h-[90px]', className)} {...p} />
export const Select = ({ className, children, ...p }) => (
  <select className={cx(baseInput, 'pr-8', className)} {...p}>
    {children}
  </select>
)

export function Modal({ abierto, onCerrar, titulo, children, ancho = 'max-w-lg', pie }) {
  useEffect(() => {
    if (!abierto) return
    const esc = (e) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [abierto, onCerrar])
  if (!abierto) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 bg-tinta-900/40 overflow-y-auto" onMouseDown={onCerrar}>
      <div className={cx('bg-white rounded-2xl shadow-xl w-full my-8', ancho)} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="font-semibold text-tinta-900">{titulo}</h3>
          <button onClick={onCerrar} className="p-1 rounded-lg hover:bg-slate-100 text-tinta-500">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
        {pie && <div className="px-5 py-4 border-t border-slate-100 flex justify-end gap-2">{pie}</div>}
      </div>
    </div>
  )
}

export function Tabs({ tabs, activa, onCambiar, className }) {
  return (
    <div className={cx('flex gap-1 overflow-x-auto border-b border-slate-200', className)}>
      {tabs.map((t) => {
        const id = t.id ?? t
        const label = t.label ?? t
        return (
          <button
            key={id}
            onClick={() => onCambiar(id)}
            className={cx(
              'px-3 py-2.5 text-sm whitespace-nowrap border-b-2 -mb-px transition',
              activa === id ? 'border-marca-500 text-marca-700 font-medium' : 'border-transparent text-tinta-500 hover:text-tinta-900'
            )}
          >
            {label}
            {t.cuenta != null && <span className="ml-1.5 text-xs bg-slate-100 text-tinta-500 rounded px-1.5 py-0.5">{t.cuenta}</span>}
          </button>
        )
      })}
    </div>
  )
}

export function Cargando({ texto = 'Cargando...' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-tinta-500">
      <Loader2 className="w-5 h-5 animate-spin" /> {texto}
    </div>
  )
}

export function Vacio({ icono: Icono, titulo, texto, accion }) {
  return (
    <div className="text-center py-12 px-4">
      {Icono && (
        <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3">
          <Icono className="w-6 h-6 text-tinta-500" />
        </div>
      )}
      <p className="font-medium text-tinta-900">{titulo}</p>
      {texto && <p className="text-sm text-tinta-500 mt-1">{texto}</p>}
      {accion && <div className="mt-4">{accion}</div>}
    </div>
  )
}

export function Error({ mensaje }) {
  if (!mensaje) return null
  return (
    <div className="flex items-start gap-2 rounded-xl bg-red-50 text-red-700 text-sm px-3 py-2">
      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> {mensaje}
    </div>
  )
}

export function Encabezado({ titulo, subtitulo, acciones, volver }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6">
      <div>
        {volver}
        <h1 className="text-2xl font-semibold text-tinta-900">{titulo}</h1>
        {subtitulo && <p className="text-tinta-500 mt-1">{subtitulo}</p>}
      </div>
      {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
    </div>
  )
}

export function Indicador({ etiqueta, valor, detalle, icono: Icono, color = '#3b6cf6' }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-tinta-500">{etiqueta}</p>
          <p className="text-xl xl:text-2xl font-semibold text-tinta-900 mt-1 whitespace-nowrap">{valor}</p>
          {detalle && <p className="text-xs text-tinta-500 mt-1">{detalle}</p>}
        </div>
        {Icono && (
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: color + '18' }}>
            <Icono className="w-5 h-5" style={{ color }} />
          </div>
        )}
      </div>
    </Card>
  )
}

export function Progreso({ valor, color = '#3b6cf6', className }) {
  return (
    <div className={cx('h-2 bg-slate-100 rounded-full overflow-hidden', className)}>
      <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, Math.max(0, valor))}%`, background: color }} />
    </div>
  )
}

export function Tabla({ columnas, filas, vacio = 'Sin registros', onFila, clave = 'id' }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-tinta-500 border-b border-slate-100">
            {columnas.map((c) => (
              <th key={c.titulo} className={cx('font-medium px-4 py-3 whitespace-nowrap', c.className)}>
                {c.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.length === 0 && (
            <tr>
              <td colSpan={columnas.length} className="text-center text-tinta-500 py-10">
                {vacio}
              </td>
            </tr>
          )}
          {filas.map((f, i) => (
            <tr
              key={f[clave] ?? i}
              onClick={onFila ? () => onFila(f) : undefined}
              className={cx('border-b border-slate-50 last:border-0', onFila && 'cursor-pointer hover:bg-slate-50')}
            >
              {columnas.map((c) => (
                <td key={c.titulo} className={cx('px-4 py-3 text-tinta-900 whitespace-nowrap', c.className)}>
                  {c.render ? c.render(f) : f[c.campo]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ---------- Avisos (toasts) ----------
const AvisoCtx = createContext(() => {})
export function AvisosProvider({ children }) {
  const [avisos, setAvisos] = useState([])
  const avisar = useCallback((texto, tipo = 'ok') => {
    const id = Math.random()
    setAvisos((a) => [...a, { id, texto, tipo }])
    setTimeout(() => setAvisos((a) => a.filter((x) => x.id !== id)), 3500)
  }, [])
  return (
    <AvisoCtx.Provider value={avisar}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] space-y-2 no-print">
        {avisos.map((a) => (
          <div
            key={a.id}
            className={cx(
              'flex items-center gap-2 rounded-xl px-4 py-3 shadow-lg text-sm text-white',
              a.tipo === 'error' ? 'bg-red-600' : 'bg-tinta-900'
            )}
          >
            {a.tipo === 'error' ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
            {a.texto}
          </div>
        ))}
      </div>
    </AvisoCtx.Provider>
  )
}
export const useAviso = () => useContext(AvisoCtx)

export function Dato({ etiqueta, valor }) {
  return (
    <div>
      <p className="text-xs text-tinta-500">{etiqueta}</p>
      <p className="text-sm text-tinta-900 mt-0.5 break-words">{valor || '—'}</p>
    </div>
  )
}
