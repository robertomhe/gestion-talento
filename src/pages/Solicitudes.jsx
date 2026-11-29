import { useState } from 'react'
import { Plus, Check, X, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import { supabase, q } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useDatos } from '../lib/useDatos'
import { Card, CardHeader, Encabezado, Tabs, Tabla, Estado, Avatar, Boton, Cargando, Modal, Campo, Input, Select, Textarea, useAviso, Error, Indicador, Vacio } from '../components/ui'
import { fecha, nombreCorto, hoyISO, MESES } from '../lib/format'
import { CalendarCheck } from 'lucide-react'

const TIPOS = ['Vacaciones', 'Descanso médico', 'Licencia con goce', 'Licencia sin goce', 'Permiso', 'Otro']
const COLOR_TIPO = { Vacaciones: '#3b6cf6', 'Descanso médico': '#e5484d', 'Licencia con goce': '#22a06b', 'Licencia sin goce': '#f59e0b', Permiso: '#d946ef', Otro: '#64748b' }

export default function Solicitudes() {
  const { yo, esJefe } = useAuth()
  const avisar = useAviso()
  const [tab, setTab] = useState('mias')
  const [nueva, setNueva] = useState(false)
  const [resolver, setResolver] = useState(null)

  const { data, cargando, recargar } = useDatos(async () => {
    const [todas, saldo] = await Promise.all([
      q(supabase.from('solicitudes').select('*, colaborador:colaboradores!colaborador_id(id,nombres,apellidos,foto_url), aprobador:colaboradores!aprobador_id(nombres,apellidos)').order('creado_en', { ascending: false })),
      supabase.rpc('saldo_vacaciones', { p_colaborador: yo.id }).then((r) => r.data),
    ])
    return {
      mias: todas.filter((s) => s.colaborador_id === yo.id),
      porAprobar: todas.filter((s) => s.colaborador_id !== yo.id && s.estado === 'Pendiente'),
      equipo: todas.filter((s) => s.colaborador_id !== yo.id),
      todas,
      saldo,
    }
  }, [yo.id])

  async function anular(s) {
    if (!confirm('¿Anular esta solicitud?')) return
    const { error } = await supabase.from('solicitudes').delete().eq('id', s.id)
    if (error) return avisar(error.message, 'error')
    avisar('Solicitud anulada')
    recargar()
  }

  if (cargando && !data) return <Cargando />

  const columnasBase = [
    { titulo: 'Tipo', render: (s) => <span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full" style={{ background: COLOR_TIPO[s.tipo] }} />{s.tipo}</span> },
    { titulo: 'Desde', render: (s) => fecha(s.fecha_inicio) },
    { titulo: 'Hasta', render: (s) => fecha(s.fecha_fin) },
    { titulo: 'Días', campo: 'dias' },
    { titulo: 'Motivo', render: (s) => <span className="text-tinta-500">{s.motivo}</span> },
    { titulo: 'Estado', render: (s) => <Estado valor={s.estado} /> },
  ]
  const colPersona = { titulo: 'Colaborador', render: (s) => <div className="flex items-center gap-2"><Avatar persona={s.colaborador} tam={28} />{nombreCorto(s.colaborador)}</div> }

  return (
    <div>
      <Encabezado
        titulo="Vacaciones y licencias"
        subtitulo="Régimen de microempresa: 15 días de vacaciones por año completo de servicio."
        acciones={<Boton icono={Plus} onClick={() => setNueva(true)}>Nueva solicitud</Boton>}
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Indicador etiqueta="Saldo de vacaciones" valor={`${data.saldo?.saldo ?? 0} días`} />
        <Indicador etiqueta="Días ganados" valor={data.saldo?.ganados ?? 0} color="#22a06b" />
        <Indicador etiqueta="Días usados" valor={data.saldo?.usados ?? 0} color="#f59e0b" />
        <Indicador etiqueta="Pendientes de respuesta" valor={data.mias.filter((s) => s.estado === 'Pendiente').length} color="#e5484d" />
      </div>
      <Tabs className="mb-5" activa={tab} onCambiar={setTab} tabs={[
        { id: 'mias', label: 'Mis solicitudes', cuenta: data.mias.length },
        ...(esJefe ? [{ id: 'aprobar', label: 'Por aprobar', cuenta: data.porAprobar.length }, { id: 'equipo', label: 'Historial del equipo' }] : []),
        { id: 'calendario', label: 'Calendario' },
      ]} />

      {tab === 'mias' && (
        <Card>
          <Tabla filas={data.mias} vacio="Aún no tienes solicitudes" columnas={[
            ...columnasBase,
            { titulo: 'Respuesta', render: (s) => <span className="text-xs text-tinta-500">{s.aprobador ? `${nombreCorto(s.aprobador)}${s.comentario_aprobador ? ': ' + s.comentario_aprobador : ''}` : '—'}</span> },
            { titulo: '', render: (s) => s.estado === 'Pendiente' && <button onClick={() => anular(s)} className="p-1.5 rounded-lg hover:bg-red-50" title="Anular"><Trash2 className="w-4 h-4 text-red-500" /></button> },
          ]} />
        </Card>
      )}

      {tab === 'aprobar' && (
        <Card>
          {data.porAprobar.length === 0 ? (
            <Vacio icono={CalendarCheck} titulo="Nada por aprobar" texto="Las nuevas solicitudes de tu equipo aparecerán aquí." />
          ) : (
            <Tabla filas={data.porAprobar} columnas={[
              colPersona, ...columnasBase.slice(0, 5),
              { titulo: '', render: (s) => (
                <div className="flex gap-1 justify-end">
                  <Boton tam="sm" variante="verde" icono={Check} onClick={() => setResolver({ s, estado: 'Aprobada' })}>Aprobar</Boton>
                  <Boton tam="sm" variante="secundario" icono={X} onClick={() => setResolver({ s, estado: 'Rechazada' })}>Rechazar</Boton>
                </div>
              ) },
            ]} />
          )}
        </Card>
      )}

      {tab === 'equipo' && (
        <Card>
          <Tabla filas={data.equipo} columnas={[colPersona, ...columnasBase, { titulo: 'Aprobado por', render: (s) => (s.aprobador ? nombreCorto(s.aprobador) : '—') }]} />
        </Card>
      )}

      {tab === 'calendario' && <Calendario solicitudes={data.todas.filter((s) => s.estado !== 'Rechazada')} />}

      <NuevaSolicitud abierto={nueva} onCerrar={() => setNueva(false)} yo={yo} saldo={data.saldo} onGuardado={recargar} />
      <Resolver datos={resolver} onCerrar={() => setResolver(null)} onGuardado={recargar} />
    </div>
  )
}

function NuevaSolicitud({ abierto, onCerrar, yo, saldo, onGuardado }) {
  const avisar = useAviso()
  const [f, setF] = useState({ tipo: 'Vacaciones', fecha_inicio: hoyISO(), fecha_fin: hoyISO(), motivo: '' })
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const dias = Math.round((new Date(f.fecha_fin) - new Date(f.fecha_inicio)) / 86400000) + 1

  async function guardar() {
    setError('')
    if (dias < 1) return setError('La fecha final debe ser igual o posterior a la inicial')
    if (f.tipo === 'Vacaciones' && saldo && dias > saldo.saldo) return setError(`Solo tienes ${saldo.saldo} días de vacaciones disponibles`)
    setGuardando(true)
    const { error } = await supabase.from('solicitudes').insert({ ...f, colaborador_id: yo.id })
    setGuardando(false)
    if (error) return setError(error.message)
    avisar('Solicitud enviada a tu jefe')
    onGuardado()
    onCerrar()
  }

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo="Nueva solicitud" pie={<Boton onClick={guardar} cargando={guardando}>Enviar solicitud</Boton>}>
      <div className="space-y-4">
        <Campo etiqueta="Tipo">
          <Select value={f.tipo} onChange={(e) => setF({ ...f, tipo: e.target.value })}>{TIPOS.map((t) => <option key={t}>{t}</option>)}</Select>
        </Campo>
        <div className="grid grid-cols-2 gap-4">
          <Campo etiqueta="Desde"><Input type="date" value={f.fecha_inicio} onChange={(e) => setF({ ...f, fecha_inicio: e.target.value })} /></Campo>
          <Campo etiqueta="Hasta"><Input type="date" value={f.fecha_fin} onChange={(e) => setF({ ...f, fecha_fin: e.target.value })} /></Campo>
        </div>
        <p className="text-sm text-tinta-500">Total: <b className="text-tinta-900">{dias > 0 ? dias : 0} día(s)</b>{f.tipo === 'Vacaciones' && saldo && ` · Saldo disponible: ${saldo.saldo} días`}</p>
        <Campo etiqueta="Motivo o comentario"><Textarea value={f.motivo} onChange={(e) => setF({ ...f, motivo: e.target.value })} /></Campo>
        <Error mensaje={error} />
      </div>
    </Modal>
  )
}

function Resolver({ datos, onCerrar, onGuardado }) {
  const avisar = useAviso()
  const [comentario, setComentario] = useState('')
  if (!datos) return null
  async function confirmar() {
    const { error } = await supabase.from('solicitudes').update({ estado: datos.estado, comentario_aprobador: comentario || null }).eq('id', datos.s.id)
    if (error) return avisar(error.message, 'error')
    avisar(`Solicitud ${datos.estado.toLowerCase()}`)
    setComentario('')
    onGuardado()
    onCerrar()
  }
  return (
    <Modal abierto onCerrar={onCerrar} titulo={`${datos.estado === 'Aprobada' ? 'Aprobar' : 'Rechazar'} solicitud`}
      pie={<Boton variante={datos.estado === 'Aprobada' ? 'verde' : 'peligro'} onClick={confirmar}>{datos.estado === 'Aprobada' ? 'Aprobar' : 'Rechazar'}</Boton>}>
      <p className="text-sm text-tinta-700 mb-4">
        {nombreCorto(datos.s.colaborador)} solicita <b>{datos.s.tipo.toLowerCase()}</b> del {fecha(datos.s.fecha_inicio)} al {fecha(datos.s.fecha_fin)} ({datos.s.dias} días).
      </p>
      <Campo etiqueta="Comentario (opcional)"><Textarea value={comentario} onChange={(e) => setComentario(e.target.value)} /></Campo>
    </Modal>
  )
}

function Calendario({ solicitudes }) {
  const hoy = new Date()
  const [ref, setRef] = useState(new Date(hoy.getFullYear(), hoy.getMonth(), 1))
  const anio = ref.getFullYear()
  const mes = ref.getMonth()
  const dias = new Date(anio, mes + 1, 0).getDate()
  const offset = (new Date(anio, mes, 1).getDay() + 6) % 7
  const celdas = [...Array(offset).fill(null), ...Array.from({ length: dias }, (_, i) => i + 1)]
  const iso = (d) => `${anio}-${String(mes + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`

  return (
    <Card>
      <CardHeader
        titulo={`${MESES[mes]} ${anio}`}
        accion={
          <div className="flex gap-1">
            <button className="p-2 rounded-lg hover:bg-slate-100" onClick={() => setRef(new Date(anio, mes - 1, 1))}><ChevronLeft className="w-4 h-4" /></button>
            <button className="p-2 rounded-lg hover:bg-slate-100" onClick={() => setRef(new Date(anio, mes + 1, 1))}><ChevronRight className="w-4 h-4" /></button>
          </div>
        }
      />
      <div className="p-4">
        <div className="grid grid-cols-7 text-xs text-tinta-500 mb-2">
          {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => <div key={d} className="px-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {celdas.map((d, i) => {
            const eventos = d ? solicitudes.filter((s) => s.fecha_inicio <= iso(d) && s.fecha_fin >= iso(d)) : []
            return (
              <div key={i} className={`min-h-[84px] rounded-lg p-1.5 ${d ? 'bg-slate-50' : ''}`}>
                {d && <p className={`text-xs ${iso(d) === hoyISO() ? 'text-marca-600 font-bold' : 'text-tinta-500'}`}>{d}</p>}
                <div className="space-y-0.5 mt-1">
                  {eventos.slice(0, 3).map((s) => (
                    <div key={s.id} className="text-[10px] truncate rounded px-1 py-0.5 text-white" style={{ background: COLOR_TIPO[s.tipo], opacity: s.estado === 'Pendiente' ? 0.55 : 1 }} title={`${nombreCorto(s.colaborador)} · ${s.tipo} (${s.estado})`}>
                      {s.colaborador?.nombres.split(' ')[0]}
                    </div>
                  ))}
                  {eventos.length > 3 && <p className="text-[10px] text-tinta-500">+{eventos.length - 3}</p>}
                </div>
              </div>
            )
          })}
        </div>
        <div className="flex flex-wrap gap-3 mt-4 text-xs text-tinta-500">
          {Object.entries(COLOR_TIPO).map(([t, c]) => <span key={t} className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded" style={{ background: c }} />{t}</span>)}
          <span>· Más claro = pendiente</span>
        </div>
      </div>
    </Card>
  )
}
