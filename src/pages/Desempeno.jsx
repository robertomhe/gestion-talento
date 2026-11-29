import { useState } from 'react'
import { Plus, Star, Pencil, Target, Trash2 } from 'lucide-react'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { supabase, q } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useDatos } from '../lib/useDatos'
import { subordinados } from '../lib/equipo'
import { Card, CardHeader, Encabezado, Tabs, Tabla, Estado, Avatar, Boton, Cargando, Modal, Campo, Input, Select, Textarea, useAviso, Progreso, Badge, Vacio } from '../components/ui'
import { fecha, nombreCorto, hoyISO } from '../lib/format'

export default function Desempeno() {
  const { yo, esAdmin, esJefe } = useAuth()
  const avisar = useAviso()
  const [tab, setTab] = useState('evaluaciones')
  const [cicloId, setCicloId] = useState(null)
  const [evaluar, setEvaluar] = useState(null)
  const [nuevoCiclo, setNuevoCiclo] = useState(null)
  const [objetivo, setObjetivo] = useState(null)

  const { data, cargando, recargar } = useDatos(async () => {
    const [ciclos, comps, evals, objs, personas] = await Promise.all([
      q(supabase.from('ciclos_evaluacion').select('*').order('fecha_inicio', { ascending: false })),
      q(supabase.from('competencias').select('*').order('id')),
      q(supabase.from('evaluaciones').select('*, colaborador:colaboradores!colaborador_id(id,nombres,apellidos,foto_url,jefe_id, puesto:puestos(nombre)), evaluador:colaboradores!evaluador_id(id,nombres,apellidos)')),
      q(supabase.from('objetivos').select('*, colaborador:colaboradores(id,nombres,apellidos,foto_url)').order('fecha_limite')),
      q(supabase.from('colaboradores').select('id,nombres,apellidos,jefe_id,foto_url,estado').eq('estado', 'Activo')),
    ])
    const equipo = subordinados(personas, yo.id)
    return { ciclos, comps, evals, objs, personas, equipo }
  }, [yo.id])

  if (cargando && !data) return <Cargando />
  const ciclo = data.ciclos.find((c) => c.id === cicloId) || data.ciclos[0]
  const evalsCiclo = data.evals.filter((e) => e.ciclo_id === ciclo?.id)
  const miUltima = data.evals.filter((e) => e.colaborador_id === yo.id && e.estado === 'Completada').sort((a, b) => b.ciclo_id - a.ciclo_id)[0]
  const puedeEvaluar = (e) => esAdmin || data.equipo.has(e.colaborador_id)
  const promedio = evalsCiclo.filter((e) => e.puntaje_final).reduce((s, e, _, arr) => s + Number(e.puntaje_final) / arr.length, 0)

  async function crearCiclo() {
    const { data: c, error } = await supabase.from('ciclos_evaluacion').insert({ nombre: nuevoCiclo.nombre, fecha_inicio: nuevoCiclo.fecha_inicio, fecha_fin: nuevoCiclo.fecha_fin }).select().single()
    if (error) return avisar(error.message, 'error')
    // Asignar evaluación a cada colaborador activo con jefe (el jefe evalúa)
    const filas = data.personas.filter((p) => p.jefe_id).map((p) => ({ ciclo_id: c.id, colaborador_id: p.id, evaluador_id: p.jefe_id }))
    const { error: e2 } = await supabase.from('evaluaciones').insert(filas)
    if (e2) return avisar(e2.message, 'error')
    avisar(`Ciclo creado con ${filas.length} evaluaciones asignadas a los jefes`)
    setNuevoCiclo(null)
    setCicloId(c.id)
    recargar()
  }

  async function cerrarCiclo() {
    if (!confirm('¿Cerrar este ciclo de evaluación?')) return
    await supabase.from('ciclos_evaluacion').update({ estado: 'Cerrado' }).eq('id', ciclo.id)
    recargar()
  }

  async function guardarObjetivo() {
    const o = objetivo
    const datos = {
      colaborador_id: o.colaborador_id || null, titulo: o.titulo, descripcion: o.descripcion || null, tipo: o.colaborador_id ? 'Objetivo' : 'KPI',
      meta: o.meta || null, progreso: Number(o.progreso) || 0, fecha_limite: o.fecha_limite || null, estado: Number(o.progreso) >= 100 ? 'Completado' : o.estado || 'En curso',
    }
    if (!datos.titulo) return avisar('Escribe un título', 'error')
    const { error } = o.id ? await supabase.from('objetivos').update(datos).eq('id', o.id) : await supabase.from('objetivos').insert(datos)
    if (error) return avisar(error.message, 'error')
    avisar('Objetivo guardado')
    setObjetivo(null)
    recargar()
  }
  async function eliminarObjetivo(o) {
    if (!confirm('¿Eliminar este objetivo?')) return
    const { error } = await supabase.from('objetivos').delete().eq('id', o.id)
    if (error) return avisar(error.message, 'error')
    recargar()
  }

  const kpis = data.objs.filter((o) => !o.colaborador_id)
  const objetivos = data.objs.filter((o) => o.colaborador_id)
  const posiblesDueños = data.personas.filter((p) => esAdmin || p.id === yo.id || data.equipo.has(p.id))

  return (
    <div>
      <Encabezado titulo="Desempeño" subtitulo="Evaluaciones por competencias, objetivos individuales y KPI de la empresa" />
      <Tabs className="mb-5" activa={tab} onCambiar={setTab} tabs={[
        { id: 'evaluaciones', label: 'Evaluaciones' },
        { id: 'objetivos', label: 'Objetivos y KPI' },
        { id: 'mio', label: 'Mis resultados' },
      ]} />

      {tab === 'evaluaciones' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <Select className="w-auto" value={ciclo?.id || ''} onChange={(e) => setCicloId(Number(e.target.value))}>
              {data.ciclos.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </Select>
            {ciclo && <Estado valor={ciclo.estado} />}
            {ciclo && <span className="text-sm text-tinta-500">{fecha(ciclo.fecha_inicio)} – {fecha(ciclo.fecha_fin)}</span>}
            <div className="flex-1" />
            {esAdmin && ciclo?.estado === 'Abierto' && <Boton variante="secundario" onClick={cerrarCiclo}>Cerrar ciclo</Boton>}
            {esAdmin && <Boton icono={Plus} onClick={() => setNuevoCiclo({ nombre: '', fecha_inicio: hoyISO(), fecha_fin: hoyISO() })}>Nuevo ciclo</Boton>}
          </div>
          <div className="grid lg:grid-cols-3 gap-5">
            <Card className="lg:col-span-2">
              <CardHeader titulo="Evaluaciones del ciclo" subtitulo={`${evalsCiclo.filter((e) => e.estado === 'Completada').length} de ${evalsCiclo.length} completadas`} />
              <Tabla
                filas={evalsCiclo}
                vacio="No tienes evaluaciones visibles en este ciclo"
                columnas={[
                  { titulo: 'Colaborador', render: (e) => <div className="flex items-center gap-2"><Avatar persona={e.colaborador} tam={30} /><div><p>{nombreCorto(e.colaborador)}</p><p className="text-xs text-tinta-500">{e.colaborador?.puesto?.nombre}</p></div></div> },
                  { titulo: 'Evaluador', render: (e) => nombreCorto(e.evaluador) },
                  { titulo: 'Puntaje', render: (e) => (e.puntaje_final ? <span className="font-semibold">{Number(e.puntaje_final).toFixed(1)} <span className="text-xs text-tinta-500">/5</span></span> : '—') },
                  { titulo: 'Estado', render: (e) => <Estado valor={e.estado} /> },
                  { titulo: '', render: (e) => puedeEvaluar(e) && ciclo.estado === 'Abierto' && (
                    <Boton tam="sm" variante={e.estado === 'Pendiente' ? 'primario' : 'secundario'} icono={e.estado === 'Pendiente' ? Star : Pencil} onClick={() => setEvaluar({ ...e, puntajes: { ...e.puntajes } })}>
                      {e.estado === 'Pendiente' ? 'Evaluar' : 'Editar'}
                    </Boton>
                  ) },
                ]}
              />
            </Card>
            <Card>
              <CardHeader titulo="Resultados por competencia" subtitulo={promedio ? `Promedio general: ${promedio.toFixed(2)} / 5` : 'Aún sin resultados'} />
              <div className="h-72 p-2">
                <ResponsiveContainer>
                  <BarChart layout="vertical" data={data.comps.map((c) => {
                    const v = evalsCiclo.map((e) => Number(e.puntajes?.[c.id])).filter(Boolean)
                    return { nombre: c.nombre, valor: v.length ? +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(2) : 0 }
                  })} margin={{ left: 10, right: 20 }}>
                    <CartesianGrid horizontal={false} stroke="#eef0f5" />
                    <XAxis type="number" domain={[0, 5]} tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="nombre" width={110} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="valor" fill="#3b6cf6" radius={[0, 6, 6, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'objetivos' && (
        <div className="space-y-5">
          <Card>
            <CardHeader titulo="KPI de la empresa" accion={esAdmin && <Boton tam="sm" icono={Plus} onClick={() => setObjetivo({ colaborador_id: '', progreso: 0 })}>Nuevo KPI</Boton>} />
            <div className="grid sm:grid-cols-3 gap-4 p-5">
              {kpis.map((k) => (
                <div key={k.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex justify-between gap-2">
                    <p className="text-sm font-medium leading-snug">{k.titulo}</p>
                    {esAdmin && <button onClick={() => setObjetivo({ ...k })}><Pencil className="w-4 h-4 text-tinta-300" /></button>}
                  </div>
                  <p className="text-3xl font-semibold mt-3">{k.progreso}%</p>
                  <Progreso className="mt-2" valor={k.progreso} color={k.progreso >= 75 ? '#22a06b' : '#f59e0b'} />
                  <p className="text-xs text-tinta-500 mt-2">Meta {k.meta} · {fecha(k.fecha_limite)}</p>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader titulo={esAdmin ? 'Objetivos individuales' : esJefe ? 'Objetivos míos y de mi equipo' : 'Mis objetivos'} accion={<Boton tam="sm" icono={Plus} onClick={() => setObjetivo({ colaborador_id: yo.id, progreso: 0 })}>Nuevo objetivo</Boton>} />
            <Tabla
              filas={objetivos}
              vacio="Sin objetivos"
              columnas={[
                { titulo: 'Responsable', render: (o) => <div className="flex items-center gap-2"><Avatar persona={o.colaborador} tam={28} />{nombreCorto(o.colaborador)}</div> },
                { titulo: 'Objetivo', render: (o) => <div><p>{o.titulo}</p><p className="text-xs text-tinta-500">Meta: {o.meta}</p></div> },
                { titulo: 'Avance', render: (o) => <div className="w-32"><div className="flex justify-between text-xs mb-1"><span>{o.progreso}%</span></div><Progreso valor={o.progreso} /></div> },
                { titulo: 'Vence', render: (o) => fecha(o.fecha_limite) },
                { titulo: 'Estado', render: (o) => <Estado valor={o.estado} /> },
                { titulo: '', render: (o) => (
                  <div className="flex gap-1">
                    <button className="p-1.5 rounded-lg hover:bg-slate-100" onClick={() => setObjetivo({ ...o })}><Pencil className="w-4 h-4 text-tinta-500" /></button>
                    <button className="p-1.5 rounded-lg hover:bg-red-50" onClick={() => eliminarObjetivo(o)}><Trash2 className="w-4 h-4 text-red-400" /></button>
                  </div>
                ) },
              ]}
            />
          </Card>
        </div>
      )}

      {tab === 'mio' && (
        <div className="grid lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader titulo="Mi última evaluación" subtitulo={miUltima ? `${data.ciclos.find((c) => c.id === miUltima.ciclo_id)?.nombre} · Puntaje ${Number(miUltima.puntaje_final).toFixed(1)}/5` : ''} />
            {miUltima ? (
              <>
                <div className="h-72">
                  <ResponsiveContainer>
                    <RadarChart data={data.comps.map((c) => ({ comp: c.nombre, valor: Number(miUltima.puntajes?.[c.id] || 0) }))} outerRadius="70%">
                      <PolarGrid stroke="#e2e8f0" />
                      <PolarAngleAxis dataKey="comp" tick={{ fontSize: 11, fill: '#3a4560' }} />
                      <PolarRadiusAxis domain={[0, 5]} tick={false} axisLine={false} />
                      <Radar dataKey="valor" stroke="#3b6cf6" fill="#3b6cf6" fillOpacity={0.25} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
                <div className="px-5 pb-5 space-y-2 text-sm">
                  <p><span className="text-emerald-600 font-medium">Fortalezas:</span> {miUltima.fortalezas}</p>
                  <p><span className="text-amber-600 font-medium">Oportunidades:</span> {miUltima.oportunidades}</p>
                </div>
              </>
            ) : <Vacio icono={Star} titulo="Aún no tienes evaluaciones completadas" />}
          </Card>
          <Card>
            <CardHeader titulo="Mis objetivos" />
            <div className="p-5 space-y-4">
              {objetivos.filter((o) => o.colaborador_id === yo.id).map((o) => (
                <div key={o.id}>
                  <div className="flex justify-between text-sm mb-1.5"><span>{o.titulo}</span><Badge color="azul">{o.progreso}%</Badge></div>
                  <Progreso valor={o.progreso} />
                </div>
              ))}
              {objetivos.filter((o) => o.colaborador_id === yo.id).length === 0 && <Vacio icono={Target} titulo="Sin objetivos" />}
            </div>
          </Card>
        </div>
      )}

      <FormEvaluacion datos={evaluar} comps={data.comps} onCerrar={() => setEvaluar(null)} onGuardado={recargar} />

      <Modal abierto={!!nuevoCiclo} onCerrar={() => setNuevoCiclo(null)} titulo="Nuevo ciclo de evaluación" pie={<Boton onClick={crearCiclo}>Crear y asignar</Boton>}>
        {nuevoCiclo && (
          <div className="space-y-4">
            <Campo etiqueta="Nombre"><Input value={nuevoCiclo.nombre} onChange={(e) => setNuevoCiclo({ ...nuevoCiclo, nombre: e.target.value })} placeholder="Evaluación 2027 - Primer semestre" /></Campo>
            <div className="grid grid-cols-2 gap-4">
              <Campo etiqueta="Inicio"><Input type="date" value={nuevoCiclo.fecha_inicio} onChange={(e) => setNuevoCiclo({ ...nuevoCiclo, fecha_inicio: e.target.value })} /></Campo>
              <Campo etiqueta="Fin"><Input type="date" value={nuevoCiclo.fecha_fin} onChange={(e) => setNuevoCiclo({ ...nuevoCiclo, fecha_fin: e.target.value })} /></Campo>
            </div>
            <p className="text-sm text-tinta-500">Cada colaborador será evaluado por su jefe directo.</p>
          </div>
        )}
      </Modal>

      <Modal abierto={!!objetivo} onCerrar={() => setObjetivo(null)} titulo={objetivo?.id ? 'Editar' : objetivo?.colaborador_id === '' ? 'Nuevo KPI' : 'Nuevo objetivo'} pie={<Boton onClick={guardarObjetivo}>Guardar</Boton>}>
        {objetivo && (
          <div className="space-y-4">
            {objetivo.colaborador_id !== '' && objetivo.colaborador_id !== null && (
              <Campo etiqueta="Responsable">
                <Select value={objetivo.colaborador_id} onChange={(e) => setObjetivo({ ...objetivo, colaborador_id: e.target.value })}>
                  {posiblesDueños.map((p) => <option key={p.id} value={p.id}>{p.nombres} {p.apellidos}</option>)}
                </Select>
              </Campo>
            )}
            <Campo etiqueta="Título"><Input value={objetivo.titulo || ''} onChange={(e) => setObjetivo({ ...objetivo, titulo: e.target.value })} /></Campo>
            <div className="grid grid-cols-2 gap-4">
              <Campo etiqueta="Meta"><Input value={objetivo.meta || ''} onChange={(e) => setObjetivo({ ...objetivo, meta: e.target.value })} /></Campo>
              <Campo etiqueta="Fecha límite"><Input type="date" value={objetivo.fecha_limite || ''} onChange={(e) => setObjetivo({ ...objetivo, fecha_limite: e.target.value })} /></Campo>
            </div>
            <Campo etiqueta={`Avance: ${objetivo.progreso || 0}%`}>
              <input type="range" min="0" max="100" step="5" className="w-full" value={objetivo.progreso || 0} onChange={(e) => setObjetivo({ ...objetivo, progreso: e.target.value })} />
            </Campo>
          </div>
        )}
      </Modal>
    </div>
  )
}

function FormEvaluacion({ datos, comps, onCerrar, onGuardado }) {
  const avisar = useAviso()
  const [e, setE] = useState(null)
  const actual = e && e.id === datos?.id ? e : datos
  if (!datos) return null
  const set = (cambios) => setE({ ...actual, ...cambios })
  async function guardar() {
    const valores = comps.map((c) => Number(actual.puntajes?.[c.id])).filter(Boolean)
    if (valores.length < comps.length) return avisar('Califica todas las competencias', 'error')
    const final = valores.reduce((a, b) => a + b, 0) / valores.length
    const { error } = await supabase.from('evaluaciones').update({
      puntajes: actual.puntajes, puntaje_final: final.toFixed(2), fortalezas: actual.fortalezas, oportunidades: actual.oportunidades,
      estado: 'Completada', actualizado_en: new Date().toISOString(),
    }).eq('id', actual.id)
    if (error) return avisar(error.message, 'error')
    avisar('Evaluación guardada')
    setE(null)
    onGuardado()
    onCerrar()
  }
  return (
    <Modal abierto onCerrar={() => { setE(null); onCerrar() }} titulo={`Evaluar a ${nombreCorto(actual.colaborador)}`} ancho="max-w-2xl" pie={<Boton onClick={guardar}>Guardar evaluación</Boton>}>
      <div className="space-y-4">
        <p className="text-sm text-tinta-500">Escala: 1 = Muy por debajo · 3 = Cumple · 5 = Supera ampliamente</p>
        {comps.map((c) => (
          <div key={c.id} className="flex flex-col sm:flex-row sm:items-center gap-2 justify-between border-b border-slate-100 pb-3">
            <div><p className="text-sm font-medium">{c.nombre}</p><p className="text-xs text-tinta-500">{c.descripcion}</p></div>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} onClick={() => set({ puntajes: { ...actual.puntajes, [c.id]: n } })}
                  className={`w-9 h-9 rounded-lg text-sm font-medium border ${Number(actual.puntajes?.[c.id]) === n ? 'bg-marca-500 text-white border-marca-500' : 'border-slate-200 hover:bg-slate-50'}`}>
                  {n}
                </button>
              ))}
            </div>
          </div>
        ))}
        <Campo etiqueta="Fortalezas"><Textarea value={actual.fortalezas || ''} onChange={(ev) => set({ fortalezas: ev.target.value })} /></Campo>
        <Campo etiqueta="Oportunidades de mejora"><Textarea value={actual.oportunidades || ''} onChange={(ev) => set({ oportunidades: ev.target.value })} /></Campo>
      </div>
    </Modal>
  )
}
