import { Link } from 'react-router-dom'
import { Clock, Users, Wallet, GraduationCap, CalendarCheck, Megaphone, Cake, ChevronRight, FileText, HeartPulse, CalendarDays, LogIn, LogOut } from 'lucide-react'
import { useState } from 'react'
import { supabase, q } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useDatos } from '../lib/useDatos'
import { Card, CardHeader, Boton, Indicador, Progreso, Avatar, Cargando, Vacio, useAviso, Badge } from '../components/ui'
import { soles, fecha, hora, hoyISO, nombreCorto, MESES } from '../lib/format'

export default function Inicio() {
  const { yo, esAdmin, esJefe } = useAuth()
  const avisar = useAviso()
  const [marcando, setMarcando] = useState(false)

  const { data, cargando, recargar } = useDatos(async () => {
    const hoy = hoyISO()
    const [asis, anuncios, kpis, cursos, insc, docs, lecturas, encuestas, partic, pendientes, personas, planillas] = await Promise.all([
      q(supabase.from('asistencias').select('*').eq('colaborador_id', yo.id).eq('fecha', hoy).maybeSingle()),
      q(supabase.from('anuncios').select('*').order('fecha', { ascending: false }).limit(4)),
      q(supabase.from('objetivos').select('*').is('colaborador_id', null)),
      q(supabase.from('cursos').select('id,titulo,obligatorio')),
      q(supabase.from('inscripciones').select('curso_id,estado').eq('colaborador_id', yo.id)),
      q(supabase.from('documentos').select('id,titulo').eq('requiere_confirmacion', true)),
      q(supabase.from('documento_lecturas').select('documento_id').eq('colaborador_id', yo.id)),
      q(supabase.from('encuestas').select('id,titulo').eq('estado', 'Activa')),
      q(supabase.from('encuesta_participaciones').select('encuesta_id').eq('colaborador_id', yo.id)),
      esJefe ? q(supabase.from('solicitudes').select('id').eq('estado', 'Pendiente').neq('colaborador_id', yo.id)) : [],
      q(supabase.from('colaboradores').select('id,nombres,apellidos,fecha_nacimiento,foto_url,estado').eq('estado', 'Activo')),
      esAdmin ? q(supabase.from('planillas').select('id,anio,mes,planilla_detalle(neto_pagar,aporte_empleador,total_ingresos)').order('anio', { ascending: false }).order('mes', { ascending: false }).limit(1)) : [],
    ])
    let asisHoy = null
    if (esAdmin) asisHoy = await q(supabase.from('asistencias').select('estado').eq('fecha', hoy))
    const aprobados = new Set(insc.filter((i) => i.estado === 'Aprobado').map((i) => i.curso_id))
    const leidos = new Set(lecturas.map((l) => l.documento_id))
    const respondidas = new Set(partic.map((p) => p.encuesta_id))
    const mes = new Date().getMonth() + 1
    return {
      asis,
      anuncios,
      kpis,
      cursosPend: cursos.filter((c) => c.obligatorio && !aprobados.has(c.id)),
      docsPend: docs.filter((d) => !leidos.has(d.id)),
      encPend: encuestas.filter((e) => !respondidas.has(e.id)),
      solicitudesPend: pendientes.length,
      personas,
      cumple: personas
        .filter((p) => p.fecha_nacimiento && Number(p.fecha_nacimiento.slice(5, 7)) === mes)
        .sort((a, b) => a.fecha_nacimiento.slice(8) - b.fecha_nacimiento.slice(8)),
      planilla: planillas[0],
      asisHoy,
    }
  }, [yo.id, esAdmin, esJefe])

  async function marcar() {
    setMarcando(true)
    const { data: r, error } = await supabase.rpc('marcar_asistencia')
    setMarcando(false)
    if (error) return avisar(error.message, 'error')
    avisar(r === 'entrada' ? 'Entrada registrada. ¡Buen día!' : r === 'salida' ? 'Salida registrada. ¡Hasta mañana!' : 'Ya registraste tu jornada de hoy')
    recargar()
  }

  if (cargando && !data) return <Cargando />
  const d = data
  const totalPlanilla = d.planilla?.planilla_detalle?.reduce((s, x) => s + Number(x.total_ingresos) + Number(x.aporte_empleador), 0)
  const pendientes = [
    ...d.cursosPend.map((c) => ({ id: 'c' + c.id, texto: `Completar curso: ${c.titulo}`, a: `/capacitaciones/${c.id}`, icono: GraduationCap })),
    ...d.docsPend.map((x) => ({ id: 'd' + x.id, texto: `Leer y confirmar: ${x.titulo}`, a: '/documentos', icono: FileText })),
    ...d.encPend.map((e) => ({ id: 'e' + e.id, texto: `Responder encuesta: ${e.titulo}`, a: `/encuestas/${e.id}`, icono: HeartPulse })),
    ...(d.solicitudesPend ? [{ id: 's', texto: `${d.solicitudesPend} solicitud(es) por aprobar`, a: '/solicitudes', icono: CalendarDays }] : []),
  ]

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <div className="relative bg-gradient-to-r from-marca-50 via-white to-emerald-50 px-6 py-7">
          <svg className="absolute right-0 top-0 h-full opacity-60 hidden md:block" viewBox="0 0 400 140" preserveAspectRatio="xMaxYMid slice">
            <circle cx="330" cy="60" r="55" fill="#fde68a" opacity=".6" />
            <path d="M60 140 C 120 40, 220 40, 300 140" stroke="#86efac" strokeWidth="2" fill="none" />
            <path d="M120 0 C 160 80, 260 90, 400 40" stroke="#93c5fd" strokeWidth="2" fill="none" strokeDasharray="4 6" />
            <circle cx="230" cy="70" r="14" fill="#7dd3fc" />
            <path d="M380 20 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4z" fill="#facc15" />
          </svg>
          <div className="relative flex flex-col sm:flex-row sm:items-center gap-4">
            <Avatar persona={yo} tam={64} className="ring-4 ring-white" />
            <div className="flex-1">
              <p className="text-sm text-tinta-500">{new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
              <h1 className="text-2xl font-semibold text-tinta-900">¡Hola, {yo.nombres.split(' ')[0]}!</h1>
              <p className="text-tinta-500 text-sm">{yo.puesto?.nombre} · {yo.area?.nombre}</p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-4 sm:min-w-[300px]">
              <div className="flex-1 text-sm">
                <p className="text-tinta-500">Asistencia de hoy</p>
                <p className="font-medium text-tinta-900">
                  Entrada {hora(d.asis?.hora_entrada)} · Salida {hora(d.asis?.hora_salida)}
                </p>
              </div>
              <Boton
                onClick={marcar}
                cargando={marcando}
                disabled={d.asis?.hora_salida}
                icono={d.asis ? LogOut : LogIn}
                variante={d.asis ? 'secundario' : 'primario'}
              >
                {d.asis?.hora_salida ? 'Listo' : d.asis ? 'Marcar salida' : 'Marcar entrada'}
              </Boton>
            </div>
          </div>
        </div>
      </Card>

      {esAdmin && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Indicador etiqueta="Colaboradores activos" valor={d.personas.length} icono={Users} />
          <Indicador
            etiqueta="Asistencia de hoy"
            valor={`${d.asisHoy?.length || 0}/${d.personas.length}`}
            detalle={`${d.asisHoy?.filter((a) => a.estado === 'Tardanza').length || 0} tardanzas`}
            icono={Clock}
            color="#22a06b"
          />
          <Indicador
            etiqueta={`Costo planilla ${d.planilla ? MESES[d.planilla.mes - 1] : ''}`}
            valor={soles(totalPlanilla)}
            detalle="Ingresos + aportes del empleador"
            icono={Wallet}
            color="#f59e0b"
          />
          <Indicador etiqueta="Solicitudes por aprobar" valor={d.solicitudesPend} icono={CalendarCheck} color="#e5484d" />
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader titulo="Mis pendientes" subtitulo="Lo que necesita tu atención" />
            {pendientes.length === 0 ? (
              <Vacio icono={CalendarCheck} titulo="¡Estás al día!" texto="No tienes tareas pendientes." />
            ) : (
              <ul className="divide-y divide-slate-100">
                {pendientes.map((p) => (
                  <li key={p.id}>
                    <Link to={p.a} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                      <div className="w-8 h-8 rounded-lg bg-marca-50 flex items-center justify-center">
                        <p.icono className="w-4 h-4 text-marca-600" />
                      </div>
                      <span className="flex-1 text-sm text-tinta-900">{p.texto}</span>
                      <ChevronRight className="w-4 h-4 text-tinta-300" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader titulo="KPI de la empresa" subtitulo="Indicadores de gestión del talento" accion={<Link to="/desempeno" className="text-sm text-marca-600">Ver todo</Link>} />
            <div className="grid sm:grid-cols-3 gap-4 p-5">
              {d.kpis.map((k) => (
                <div key={k.id} className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-medium text-tinta-900 leading-snug min-h-[40px]">{k.titulo}</p>
                  <div className="flex items-center justify-between mt-3 mb-1.5 text-xs text-tinta-500">
                    <span>Meta: {k.meta}</span>
                    <span className="font-semibold text-tinta-900">{k.progreso}%</span>
                  </div>
                  <Progreso valor={k.progreso} color={k.progreso >= 75 ? '#22a06b' : k.progreso >= 50 ? '#f59e0b' : '#e5484d'} />
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader titulo="Anuncios" accion={<Megaphone className="w-4 h-4 text-tinta-300" />} />
            <ul className="divide-y divide-slate-100">
              {d.anuncios.map((a) => (
                <li key={a.id} className="px-5 py-3">
                  <p className="text-sm font-medium text-tinta-900">{a.titulo}</p>
                  <p className="text-sm text-tinta-500 mt-0.5">{a.contenido}</p>
                  <p className="text-xs text-tinta-300 mt-1">{fecha(a.fecha)}</p>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <CardHeader titulo={`Cumpleaños de ${MESES[new Date().getMonth()].toLowerCase()}`} accion={<Cake className="w-4 h-4 text-tinta-300" />} />
            {d.cumple.length === 0 ? (
              <p className="text-sm text-tinta-500 px-5 py-4">Nadie cumple años este mes.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {d.cumple.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                    <Avatar persona={p} tam={32} />
                    <span className="flex-1 text-sm">{nombreCorto(p)}</span>
                    <Badge color="morado">{Number(p.fecha_nacimiento.slice(8))} de {MESES[Number(p.fecha_nacimiento.slice(5, 7)) - 1].toLowerCase()}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
