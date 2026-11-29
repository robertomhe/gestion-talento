import { useState, useRef } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Pencil, MapPin, Briefcase, Camera, Mail, Phone, CalendarDays, ArrowLeft } from 'lucide-react'
import { supabase, q } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useDatos } from '../lib/useDatos'
import { subordinados } from '../lib/equipo'
import {
  Card, CardHeader, Boton, Avatar, Tabs, Dato, Estado, Tabla, Cargando, Progreso, Badge, Modal, Campo, Input, useAviso,
} from '../components/ui'
import FormColaborador from '../components/FormColaborador'
import { fecha, fechaLarga, soles, antiguedad, edad, hora, nombreCompleto, nombreCorto, ROLES, MESES } from '../lib/format'

export default function Colaborador() {
  const { id } = useParams()
  const nav = useNavigate()
  const { yo, esAdmin, recargar: recargarYo } = useAuth()
  const avisar = useAviso()
  const [tab, setTab] = useState('personal')
  const [editar, setEditar] = useState(false)
  const [editarContacto, setEditarContacto] = useState(false)
  const fotoRef = useRef()

  const { data, cargando, recargar } = useDatos(async () => {
    const [p, todos] = await Promise.all([
      q(supabase.from('colaboradores').select('*, area:areas(nombre,color), puesto:puestos(nombre,nivel), sede:sedes(nombre,ciudad,direccion), jefe:colaboradores!jefe_id(id,nombres,apellidos,foto_url)').eq('id', id).single()),
      q(supabase.from('colaboradores').select('id,jefe_id,nombres,apellidos,foto_url,estado,puesto:puestos(nombre)').order('nombres')),
    ])
    const equipo = subordinados(todos, yo.id)
    const puedeVer = esAdmin || id === yo.id || equipo.has(id)
    let extra = {}
    if (puedeVer) {
      const [rem, asis, sol, evals, objs, insc, boletas, saldo] = await Promise.all([
        q(supabase.from('remuneraciones').select('*, afp(nombre)').eq('colaborador_id', id).maybeSingle()),
        q(supabase.from('asistencias').select('*').eq('colaborador_id', id).order('fecha', { ascending: false }).limit(30)),
        q(supabase.from('solicitudes').select('*').eq('colaborador_id', id).order('fecha_inicio', { ascending: false })),
        q(supabase.from('evaluaciones').select('*, ciclo:ciclos_evaluacion(nombre,estado), evaluador:colaboradores!evaluador_id(nombres,apellidos)').eq('colaborador_id', id).order('ciclo_id', { ascending: false })),
        q(supabase.from('objetivos').select('*').eq('colaborador_id', id).order('fecha_limite')),
        q(supabase.from('inscripciones').select('*, curso:cursos(titulo,horas,categoria)').eq('colaborador_id', id)),
        q(supabase.from('planilla_detalle').select('id, neto_pagar, total_ingresos, planilla:planillas(anio,mes,estado)').eq('colaborador_id', id)),
        supabase.rpc('saldo_vacaciones', { p_colaborador: id }).then((r) => r.data),
      ])
      extra = { rem, asis, sol, evals, objs, insc, boletas: boletas.filter((b) => b.planilla?.estado === 'Cerrada' || esAdmin), saldo }
    }
    const directos = todos.filter((t) => t.jefe_id === id && t.estado === 'Activo')
    const activos = todos.filter((t) => t.estado === 'Activo')
    const idx = activos.findIndex((t) => t.id === id)
    return { p, puedeVer, directos, ant: activos[idx - 1]?.id, sig: activos[idx + 1]?.id, ...extra }
  }, [id, yo.id, esAdmin])

  async function subirFoto(e) {
    const archivo = e.target.files?.[0]
    if (!archivo) return
    const ruta = `${id}-${Date.now()}.${archivo.name.split('.').pop()}`
    const { error } = await supabase.storage.from('fotos').upload(ruta, archivo, { upsert: true })
    if (error) return avisar(error.message, 'error')
    const { data: pub } = supabase.storage.from('fotos').getPublicUrl(ruta)
    await supabase.from('colaboradores').update({ foto_url: pub.publicUrl }).eq('id', id)
    avisar('Foto actualizada')
    recargar()
    if (id === yo.id) recargarYo()
  }

  if (cargando && !data) return <Cargando />
  const { p, puedeVer } = data
  const esYo = id === yo.id

  const tabs = [
    { id: 'personal', label: 'Personal' },
    { id: 'puesto', label: 'Puesto' },
    ...(puedeVer
      ? [
          { id: 'compensacion', label: 'Compensación' },
          { id: 'licencias', label: 'Licencias', cuenta: data.sol?.length },
          { id: 'desempeno', label: 'Desempeño' },
          { id: 'asistencia', label: 'Asistencia' },
          { id: 'capacitaciones', label: 'Capacitaciones', cuenta: data.insc?.length },
          { id: 'boletas', label: 'Boletas', cuenta: data.boletas?.length },
        ]
      : []),
  ]

  return (
    <div className="space-y-5">
      <button onClick={() => nav(-1)} className="flex items-center gap-1 text-sm text-tinta-500 hover:text-tinta-900">
        <ArrowLeft className="w-4 h-4" /> Atrás
      </button>
      <Card className="overflow-hidden">
        <div className="h-32 sm:h-40 relative bg-gradient-to-r from-emerald-50 via-sky-50 to-amber-50 overflow-hidden">
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 800 160" preserveAspectRatio="none">
            <path d="M0 120 C 150 20, 300 160, 450 60 S 700 20, 800 90" stroke="#86efac" strokeWidth="2" fill="none" />
            <path d="M0 40 C 200 120, 400 0, 800 70" stroke="#93c5fd" strokeWidth="1.5" fill="none" strokeDasharray="5 7" />
            <circle cx="690" cy="90" r="60" fill="#fde68a" opacity=".55" />
            <circle cx="480" cy="70" r="16" fill="#7dd3fc" />
            <path d="M600 30 l5 12 l12 5 l-12 5 l-5 12 l-5 -12 l-12 -5 l12 -5z" fill="#facc15" />
          </svg>
        </div>
        <div className="px-5 sm:px-8 pb-2">
          <div className="relative flex flex-col sm:flex-row sm:items-end gap-4 -mt-12 sm:-mt-14">
            <div className="relative w-fit">
              <Avatar persona={p} tam={112} className="ring-4 ring-white" />
              {esAdmin && (
                <>
                  <button onClick={() => fotoRef.current.click()} className="absolute bottom-1 right-1 bg-white rounded-full p-1.5 shadow border border-slate-200" title="Cambiar foto">
                    <Camera className="w-4 h-4 text-tinta-700" />
                  </button>
                  <input ref={fotoRef} type="file" accept="image/*" className="hidden" onChange={subirFoto} />
                </>
              )}
            </div>
            <div className="flex-1 sm:pb-2">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-semibold text-tinta-900">{nombreCompleto(p)}</h1>
                <Estado valor={p.estado} />
              </div>
              <p className="text-tinta-500 flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-sm">
                <span className="flex items-center gap-1"><Briefcase className="w-4 h-4" /> {p.puesto?.nombre || 'Sin puesto'}</span>
                <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {p.sede?.ciudad || '—'}</span>
              </p>
            </div>
            <div className="flex gap-2 sm:pb-2">
              <div className="flex rounded-xl border border-slate-200 overflow-hidden">
                <button disabled={!data.ant} onClick={() => nav(`/personas/${data.ant}`)} className="px-2.5 py-2 hover:bg-slate-50 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
                <button disabled={!data.sig} onClick={() => nav(`/personas/${data.sig}`)} className="px-2.5 py-2 border-l border-slate-200 hover:bg-slate-50 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
              </div>
              {esAdmin && <Boton variante="secundario" icono={Pencil} onClick={() => setEditar(true)}>Editar</Boton>}
              {!esAdmin && esYo && <Boton variante="secundario" icono={Pencil} onClick={() => setEditarContacto(true)}>Mis datos</Boton>}
            </div>
          </div>
          <Tabs className="mt-5 border-b-0" tabs={tabs} activa={tab} onCambiar={setTab} />
        </div>
      </Card>

      {tab === 'personal' && (
        <div className="grid lg:grid-cols-3 gap-5">
          <Card className="lg:col-span-2">
            <CardHeader titulo="Información personal" />
            <div className="grid sm:grid-cols-2 gap-5 p-5">
              <Dato etiqueta="Nombres" valor={p.nombres} />
              <Dato etiqueta="Apellidos" valor={p.apellidos} />
              {puedeVer && <Dato etiqueta={p.tipo_documento} valor={p.numero_documento} />}
              {puedeVer && <Dato etiqueta="Fecha de nacimiento" valor={p.fecha_nacimiento ? `${fechaLarga(p.fecha_nacimiento)} (${edad(p.fecha_nacimiento)} años)` : null} />}
              {!puedeVer && <Dato etiqueta="Cumpleaños" valor={p.fecha_nacimiento ? `${Number(p.fecha_nacimiento.slice(8))} de ${MESES[Number(p.fecha_nacimiento.slice(5, 7)) - 1].toLowerCase()}` : null} />}
              {puedeVer && <Dato etiqueta="Género" valor={p.genero} />}
              {puedeVer && <Dato etiqueta="Estado civil" valor={p.estado_civil} />}
              {puedeVer && <Dato etiqueta="Dirección" valor={p.direccion} />}
            </div>
          </Card>
          <div className="space-y-5">
            <Card>
              <CardHeader titulo="Contacto" />
              <div className="p-5 space-y-3 text-sm">
                <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-tinta-300" /> {p.email || '—'}</p>
                <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-tinta-300" /> {p.telefono || '—'}</p>
                {puedeVer && (
                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs text-tinta-500">Contacto de emergencia</p>
                    <p>{p.contacto_emergencia || '—'} · {p.telefono_emergencia || ''}</p>
                  </div>
                )}
              </div>
            </Card>
            {puedeVer && data.saldo && (
              <Card className="p-5">
                <p className="text-sm text-tinta-500">Saldo de vacaciones</p>
                <p className="text-3xl font-semibold text-tinta-900 mt-1">{data.saldo.saldo} <span className="text-base font-normal text-tinta-500">días</span></p>
                <p className="text-xs text-tinta-500 mt-1">Ganados {data.saldo.ganados} · Usados {data.saldo.usados} · {data.saldo.dias_anio} días/año (microempresa)</p>
              </Card>
            )}
          </div>
        </div>
      )}

      {tab === 'puesto' && (
        <div className="grid lg:grid-cols-3 gap-5">
          <Card className="lg:col-span-2">
            <CardHeader titulo="Puesto y contrato" />
            <div className="grid sm:grid-cols-2 gap-5 p-5">
              <Dato etiqueta="Código" valor={p.codigo} />
              <Dato etiqueta="Puesto" valor={p.puesto?.nombre} />
              <Dato etiqueta="Nivel" valor={p.puesto?.nivel} />
              <Dato etiqueta="Área" valor={p.area?.nombre} />
              <Dato etiqueta="Sede" valor={p.sede ? `${p.sede.nombre} (${p.sede.ciudad})` : null} />
              <Dato etiqueta="Fecha de ingreso" valor={fechaLarga(p.fecha_ingreso)} />
              <Dato etiqueta="Antigüedad" valor={antiguedad(p.fecha_ingreso)} />
              <Dato etiqueta="Tipo de contrato" valor={p.tipo_contrato} />
              <Dato etiqueta="Rol en la plataforma" valor={ROLES[p.rol]} />
            </div>
          </Card>
          <Card>
            <CardHeader titulo="Línea de reporte" />
            <div className="p-5 space-y-4">
              <div>
                <p className="text-xs text-tinta-500 mb-2">Jefe directo</p>
                {p.jefe ? (
                  <Link to={`/personas/${p.jefe.id}`} className="flex items-center gap-2 hover:text-marca-600">
                    <Avatar persona={p.jefe} tam={32} /> <span className="text-sm">{nombreCorto(p.jefe)}</span>
                  </Link>
                ) : <p className="text-sm text-tinta-500">—</p>}
              </div>
              <div>
                <p className="text-xs text-tinta-500 mb-2">Reportes directos ({data.directos.length})</p>
                <div className="space-y-2">
                  {data.directos.map((d) => (
                    <Link key={d.id} to={`/personas/${d.id}`} className="flex items-center gap-2 hover:text-marca-600">
                      <Avatar persona={d} tam={28} /> <span className="text-sm">{nombreCorto(d)}</span>
                      <span className="text-xs text-tinta-500 truncate">{d.puesto?.nombre}</span>
                    </Link>
                  ))}
                  {data.directos.length === 0 && <p className="text-sm text-tinta-500">—</p>}
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'compensacion' && (
        <Card>
          <CardHeader titulo="Compensación" subtitulo="Información confidencial" />
          {data.rem ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 p-5">
              <Dato etiqueta="Sueldo básico" valor={soles(data.rem.sueldo_basico)} />
              <Dato etiqueta="Asignación familiar" valor={data.rem.asignacion_familiar ? 'Sí' : 'No'} />
              <Dato etiqueta="Sistema de pensiones" valor={data.rem.sistema_pension === 'AFP' ? `AFP ${data.rem.afp?.nombre || ''}` : data.rem.sistema_pension} />
              <Dato etiqueta="CUSPP" valor={data.rem.cuspp} />
              <Dato etiqueta="Seguro de salud" valor={data.rem.seguro_salud === 'SIS' ? 'SIS' : 'EsSalud'} />
              <Dato etiqueta="Banco" valor={data.rem.banco} />
              <Dato etiqueta="Cuenta" valor={data.rem.cuenta_bancaria} />
              <Dato etiqueta="Régimen" valor="Microempresa (REMYPE)" />
            </div>
          ) : (
            <p className="p-5 text-sm text-tinta-500">No tienes permiso para ver esta información o aún no se registró.</p>
          )}
        </Card>
      )}

      {tab === 'licencias' && (
        <Card>
          <CardHeader titulo="Vacaciones y licencias" accion={esYo && <Link to="/solicitudes"><Boton tam="sm" icono={CalendarDays}>Nueva solicitud</Boton></Link>} />
          <Tabla
            filas={data.sol}
            vacio="Sin solicitudes registradas"
            columnas={[
              { titulo: 'Tipo', campo: 'tipo' },
              { titulo: 'Desde', render: (s) => fecha(s.fecha_inicio) },
              { titulo: 'Hasta', render: (s) => fecha(s.fecha_fin) },
              { titulo: 'Días', campo: 'dias' },
              { titulo: 'Motivo', render: (s) => <span className="text-tinta-500">{s.motivo}</span> },
              { titulo: 'Estado', render: (s) => <Estado valor={s.estado} /> },
            ]}
          />
        </Card>
      )}

      {tab === 'desempeno' && (
        <div className="grid lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader titulo="Objetivos" />
            <div className="p-5 space-y-4">
              {data.objs.length === 0 && <p className="text-sm text-tinta-500">Sin objetivos asignados.</p>}
              {data.objs.map((o) => (
                <div key={o.id}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-tinta-900">{o.titulo}</span>
                    <Badge color={o.progreso >= 75 ? 'verde' : o.progreso >= 40 ? 'amarillo' : 'rojo'}>{o.progreso}%</Badge>
                  </div>
                  <Progreso valor={o.progreso} />
                  <p className="text-xs text-tinta-500 mt-1">Meta: {o.meta} · Vence {fecha(o.fecha_limite)}</p>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader titulo="Evaluaciones" />
            <div className="divide-y divide-slate-100">
              {data.evals.length === 0 && <p className="text-sm text-tinta-500 p-5">Sin evaluaciones.</p>}
              {data.evals.map((e) => (
                <div key={e.id} className="p-5">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-sm">{e.ciclo?.nombre}</p>
                    {e.puntaje_final ? (
                      <span className="text-lg font-semibold text-marca-600">{Number(e.puntaje_final).toFixed(1)}<span className="text-xs text-tinta-500">/5</span></span>
                    ) : <Estado valor={e.estado} />}
                  </div>
                  <p className="text-xs text-tinta-500">Evaluador: {nombreCorto(e.evaluador)}</p>
                  {e.fortalezas && <p className="text-sm mt-2"><span className="text-emerald-600 font-medium">Fortalezas:</span> {e.fortalezas}</p>}
                  {e.oportunidades && <p className="text-sm mt-1"><span className="text-amber-600 font-medium">Oportunidades:</span> {e.oportunidades}</p>}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'asistencia' && (
        <Card>
          <CardHeader titulo="Últimos 30 registros de asistencia" />
          <Tabla
            filas={data.asis}
            vacio="Sin registros"
            columnas={[
              { titulo: 'Fecha', render: (a) => fecha(a.fecha) },
              { titulo: 'Entrada', render: (a) => hora(a.hora_entrada) },
              { titulo: 'Salida', render: (a) => hora(a.hora_salida) },
              { titulo: 'Estado', render: (a) => <Estado valor={a.estado} /> },
              { titulo: 'Observación', render: (a) => <span className="text-tinta-500">{a.observacion}</span> },
            ]}
          />
        </Card>
      )}

      {tab === 'capacitaciones' && (
        <Card>
          <CardHeader titulo="Cursos" />
          <Tabla
            filas={data.insc}
            vacio="Sin cursos"
            columnas={[
              { titulo: 'Curso', render: (i) => <Link className="hover:text-marca-600" to={`/capacitaciones/${i.curso_id}`}>{i.curso?.titulo}</Link> },
              { titulo: 'Categoría', render: (i) => i.curso?.categoria },
              { titulo: 'Horas', render: (i) => i.curso?.horas },
              { titulo: 'Nota', render: (i) => (i.nota != null ? `${i.nota}/20` : '—') },
              { titulo: 'Estado', render: (i) => <Estado valor={i.estado} /> },
              { titulo: 'Certificado', render: (i) => (i.codigo_certificado ? <Link className="text-marca-600" to={`/certificado/${i.id}`}>Ver</Link> : '—') },
            ]}
          />
        </Card>
      )}

      {tab === 'boletas' && (
        <Card>
          <CardHeader titulo="Boletas de pago" />
          <Tabla
            filas={[...data.boletas].sort((a, b) => b.planilla.anio * 100 + b.planilla.mes - (a.planilla.anio * 100 + a.planilla.mes))}
            vacio="Aún no hay boletas"
            columnas={[
              { titulo: 'Periodo', render: (b) => `${MESES[b.planilla.mes - 1]} ${b.planilla.anio}` },
              { titulo: 'Total ingresos', render: (b) => soles(b.total_ingresos) },
              { titulo: 'Neto a pagar', render: (b) => <span className="font-medium">{soles(b.neto_pagar)}</span> },
              { titulo: 'Estado', render: (b) => <Estado valor={b.planilla.estado} /> },
              { titulo: '', render: (b) => <Link className="text-marca-600" to={`/boletas/${b.id}`}>Ver boleta</Link> },
            ]}
          />
        </Card>
      )}

      <FormColaborador abierto={editar} onCerrar={() => setEditar(false)} colaborador={p} onGuardado={() => { recargar(); if (esYo) recargarYo() }} />
      <EditarContacto abierto={editarContacto} onCerrar={() => setEditarContacto(false)} p={p} onGuardado={recargar} />
    </div>
  )
}

function EditarContacto({ abierto, onCerrar, p, onGuardado }) {
  const avisar = useAviso()
  const [f, setF] = useState({})
  const [guardando, setGuardando] = useState(false)
  const val = (k) => f[k] ?? p?.[k] ?? ''
  async function guardar() {
    setGuardando(true)
    const { error } = await supabase.rpc('actualizar_mi_perfil', {
      p_telefono: val('telefono'), p_direccion: val('direccion'), p_contacto: val('contacto_emergencia'), p_tel_emergencia: val('telefono_emergencia'),
    })
    setGuardando(false)
    if (error) return avisar(error.message, 'error')
    avisar('Datos actualizados')
    onGuardado()
    onCerrar()
  }
  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo="Actualizar mis datos de contacto" pie={<Boton onClick={guardar} cargando={guardando}>Guardar</Boton>}>
      <div className="space-y-4">
        {[['telefono', 'Teléfono'], ['direccion', 'Dirección'], ['contacto_emergencia', 'Contacto de emergencia'], ['telefono_emergencia', 'Teléfono de emergencia']].map(([k, l]) => (
          <Campo key={k} etiqueta={l}><Input value={val(k)} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Campo>
        ))}
      </div>
    </Modal>
  )
}
