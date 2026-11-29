import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, BookOpen, PlayCircle, FileDown, Link2, CheckCircle2, Circle, Award, Plus, Pencil, Trash2, Users, ClipboardCheck, UserPlus, Lock } from 'lucide-react'
import { supabase, q, urlFirmada } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useDatos } from '../lib/useDatos'
import { Card, CardHeader, Boton, Cargando, Badge, Progreso, Tabs, Tabla, Estado, Avatar, Modal, Campo, Input, Select, Textarea, useAviso, Error, Vacio } from '../components/ui'
import { nombreCorto, fecha } from '../lib/format'

const ICONO = { Lectura: BookOpen, Video: PlayCircle, Archivo: FileDown, Enlace: Link2 }

export default function Curso() {
  const { id } = useParams()
  const { yo, esAdmin } = useAuth()
  const avisar = useAviso()
  const [tab, setTab] = useState('curso')
  const [activo, setActivo] = useState(null)
  const [examen, setExamen] = useState(false)
  const [editarCurso, setEditarCurso] = useState(false)

  const { data, cargando, recargar } = useDatos(async () => {
    const [curso, materiales, preguntas, insc] = await Promise.all([
      q(supabase.from('cursos').select('*').eq('id', id).single()),
      q(supabase.from('curso_materiales').select('*').eq('curso_id', id).order('orden')),
      q(supabase.from('curso_preguntas').select('*').eq('curso_id', id).order('orden')),
      q(supabase.from('inscripciones').select('*, colaborador:colaboradores(id,nombres,apellidos,foto_url)').eq('curso_id', id)),
    ])
    const claves = esAdmin ? await q(supabase.from('curso_claves').select('*').in('pregunta_id', preguntas.map((p) => p.id))) : []
    return { curso, materiales, preguntas, insc, mia: insc.find((i) => i.colaborador_id === yo.id), claves }
  }, [id, yo.id, esAdmin])

  useEffect(() => {
    if (data && !activo && data.materiales.length) setActivo(data.materiales[0].id)
  }, [data, activo])

  async function inscribirme() {
    const { error } = await supabase.from('inscripciones').insert({ curso_id: Number(id), colaborador_id: yo.id })
    if (error) return avisar(error.message, 'error')
    avisar('¡Inscripción realizada!')
    recargar()
  }

  async function marcarVisto(m) {
    if (!data.mia || data.mia.materiales_vistos.includes(m.id)) return
    await supabase.rpc('marcar_material', { p_curso: Number(id), p_material: m.id })
    recargar()
  }

  async function abrirArchivo(m) {
    const url = m.url?.startsWith('http') ? m.url : await urlFirmada('materiales', m.url)
    if (url) window.open(url, '_blank')
    marcarVisto(m)
  }

  if (cargando && !data) return <Cargando />
  const { curso, materiales, preguntas, mia } = data
  const vistos = mia?.materiales_vistos || []
  const todoVisto = materiales.every((m) => vistos.includes(m.id))
  const avance = mia ? (mia.estado === 'Aprobado' ? 100 : Math.round((vistos.length / Math.max(1, materiales.length)) * 90)) : 0
  const mat = materiales.find((m) => m.id === activo)

  return (
    <div className="space-y-5">
      <Link to="/capacitaciones" className="flex items-center gap-1 text-sm text-tinta-500 hover:text-tinta-900"><ArrowLeft className="w-4 h-4" /> Capacitaciones</Link>
      <Card className="overflow-hidden">
        <div className="p-6 sm:p-8 text-white relative" style={{ background: `linear-gradient(135deg, ${curso.imagen_color}, ${curso.imagen_color}bb)` }}>
          <div className="flex flex-wrap gap-2 mb-3">
            <span className="text-xs bg-white/20 rounded px-2 py-0.5">{curso.categoria}</span>
            {curso.obligatorio && <span className="text-xs bg-white/90 text-tinta-900 rounded px-2 py-0.5 font-semibold">Obligatorio</span>}
            {!curso.publicado && <span className="text-xs bg-tinta-900/60 rounded px-2 py-0.5">Borrador</span>}
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold">{curso.titulo}</h1>
          <p className="text-white/85 mt-2 max-w-2xl">{curso.descripcion}</p>
          <p className="text-sm text-white/75 mt-3">{curso.horas} horas · {curso.modalidad} · Instructor: {curso.instructor} · Nota mínima {curso.nota_minima}/20</p>
          <div className="absolute right-6 top-6 flex gap-2">
            {esAdmin && <Boton variante="secundario" tam="sm" icono={Pencil} onClick={() => setEditarCurso(true)}>Editar</Boton>}
          </div>
        </div>
        <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-4">
          {mia ? (
            <>
              <div className="flex-1">
                <div className="flex justify-between text-sm mb-1.5"><span className="text-tinta-500">Tu avance</span><span className="font-medium">{avance}%</span></div>
                <Progreso valor={avance} color={mia.estado === 'Aprobado' ? '#22a06b' : '#3b6cf6'} />
              </div>
              <Estado valor={mia.estado} />
              {mia.estado === 'Aprobado' && <Link to={`/certificado/${mia.id}`}><Boton variante="verde" icono={Award}>Ver certificado</Boton></Link>}
            </>
          ) : (
            <>
              <p className="flex-1 text-sm text-tinta-500">Inscríbete para acceder al material, rendir la evaluación y obtener tu certificado.</p>
              <Boton icono={UserPlus} onClick={inscribirme}>Inscribirme</Boton>
            </>
          )}
        </div>
      </Card>

      {esAdmin && (
        <Tabs activa={tab} onCambiar={setTab} tabs={[
          { id: 'curso', label: 'Vista del curso' },
          { id: 'contenido', label: 'Materiales y preguntas' },
          { id: 'participantes', label: 'Participantes', cuenta: data.insc.length },
        ]} />
      )}

      {tab === 'curso' && (
        <div className="grid lg:grid-cols-3 gap-5">
          <Card className="lg:order-2 h-fit">
            <CardHeader titulo="Contenido" subtitulo={`${materiales.length} materiales`} />
            <ul className="p-2">
              {materiales.map((m) => {
                const Ic = ICONO[m.tipo]
                return (
                  <li key={m.id}>
                    <button onClick={() => setActivo(m.id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm ${activo === m.id ? 'bg-marca-50' : 'hover:bg-slate-50'}`}>
                      {vistos.includes(m.id) ? <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> : <Circle className="w-4 h-4 text-tinta-300 shrink-0" />}
                      <span className="flex-1">{m.titulo}</span>
                      <Ic className="w-4 h-4 text-tinta-300" />
                    </button>
                  </li>
                )
              })}
              <li className="border-t border-slate-100 mt-2 pt-2">
                <button
                  disabled={!mia || !todoVisto || mia.estado === 'Aprobado' || preguntas.length === 0}
                  onClick={() => setExamen(true)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-transparent"
                >
                  {mia?.estado === 'Aprobado' ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : todoVisto && mia ? <ClipboardCheck className="w-4 h-4 text-marca-600" /> : <Lock className="w-4 h-4 text-tinta-300" />}
                  <span className="flex-1 font-medium">Evaluación final ({preguntas.length} preguntas)</span>
                </button>
                {mia && !todoVisto && <p className="text-xs text-tinta-500 px-3 pb-2">Revisa todos los materiales para habilitarla.</p>}
                {mia?.nota != null && <p className="text-xs text-tinta-500 px-3 pb-2">Última nota: {mia.nota}/20 · Intentos: {mia.intentos}</p>}
              </li>
            </ul>
          </Card>
          <Card className="lg:col-span-2 lg:order-1">
            {!mat ? (
              <Vacio icono={BookOpen} titulo="Este curso aún no tiene materiales" />
            ) : !mia && !esAdmin ? (
              <Vacio icono={Lock} titulo="Inscríbete para ver el contenido" accion={<Boton icono={UserPlus} onClick={inscribirme}>Inscribirme</Boton>} />
            ) : (
              <>
                <CardHeader titulo={mat.titulo} subtitulo={`${mat.tipo} · ${mat.duracion_min} min`} />
                <div className="p-6">
                  {mat.tipo === 'Video' && mat.url && (
                    <div className="aspect-video rounded-xl overflow-hidden bg-black mb-4">
                      <iframe src={mat.url} className="w-full h-full" allowFullScreen title={mat.titulo} />
                    </div>
                  )}
                  {mat.contenido && <div className="texto-doc text-tinta-700">{mat.contenido}</div>}
                  {(mat.tipo === 'Archivo' || mat.tipo === 'Enlace') && mat.url && (
                    <Boton variante="suave" icono={mat.tipo === 'Archivo' ? FileDown : Link2} onClick={() => abrirArchivo(mat)} className="mt-4">
                      {mat.tipo === 'Archivo' ? 'Abrir archivo' : 'Abrir enlace'}
                    </Boton>
                  )}
                  {mia && (
                    <div className="mt-6 pt-4 border-t border-slate-100 flex justify-between items-center">
                      {vistos.includes(mat.id) ? (
                        <span className="text-sm text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Completado</span>
                      ) : (
                        <Boton variante="suave" icono={CheckCircle2} onClick={() => marcarVisto(mat)}>Marcar como completado</Boton>
                      )}
                      {(() => {
                        const idx = materiales.findIndex((m) => m.id === mat.id)
                        const sig = materiales[idx + 1]
                        return sig ? <Boton variante="secundario" onClick={() => { marcarVisto(mat); setActivo(sig.id) }}>Siguiente →</Boton> : null
                      })()}
                    </div>
                  )}
                </div>
              </>
            )}
          </Card>
        </div>
      )}

      {tab === 'contenido' && esAdmin && <EditorContenido data={data} recargar={recargar} />}
      {tab === 'participantes' && esAdmin && <Participantes data={data} recargar={recargar} />}

      <Examen abierto={examen} onCerrar={() => setExamen(false)} curso={curso} preguntas={preguntas} onTerminado={recargar} insc={mia} />
      <FormCurso abierto={editarCurso} onCerrar={() => setEditarCurso(false)} curso={curso} onGuardado={recargar} />
    </div>
  )
}

function Examen({ abierto, onCerrar, curso, preguntas, onTerminado, insc }) {
  const [resp, setResp] = useState({})
  const [resultado, setResultado] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { if (abierto) { setResp({}); setResultado(null); setError('') } }, [abierto])

  async function enviar() {
    if (Object.keys(resp).length < preguntas.length) return setError('Responde todas las preguntas')
    setEnviando(true)
    const { data, error } = await supabase.rpc('rendir_evaluacion', { p_curso: curso.id, p_respuestas: resp })
    setEnviando(false)
    if (error) return setError(error.message)
    setResultado(data)
    onTerminado()
  }

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo={`Evaluación: ${curso.titulo}`} ancho="max-w-2xl"
      pie={!resultado ? <Boton onClick={enviar} cargando={enviando}>Enviar respuestas</Boton> : <Boton variante="secundario" onClick={onCerrar}>Cerrar</Boton>}>
      {resultado ? (
        <div className="text-center py-6">
          <div className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center ${resultado.aprobado ? 'bg-emerald-50' : 'bg-red-50'}`}>
            {resultado.aprobado ? <Award className="w-10 h-10 text-emerald-600" /> : <ClipboardCheck className="w-10 h-10 text-red-500" />}
          </div>
          <p className="text-4xl font-bold mt-4">{resultado.nota}<span className="text-lg text-tinta-500">/20</span></p>
          <p className="text-tinta-500 mt-1">{resultado.correctas} de {resultado.total} respuestas correctas</p>
          <p className={`font-medium mt-3 ${resultado.aprobado ? 'text-emerald-600' : 'text-red-600'}`}>
            {resultado.aprobado ? '¡Felicitaciones, aprobaste el curso!' : `No alcanzaste la nota mínima (${curso.nota_minima}). Puedes volver a intentarlo.`}
          </p>
          {resultado.aprobado && insc && <Link to={`/certificado/${insc.id}`}><Boton variante="verde" icono={Award} className="mt-4">Ver mi certificado</Boton></Link>}
        </div>
      ) : (
        <div className="space-y-5">
          {preguntas.map((p, i) => (
            <div key={p.id}>
              <p className="font-medium text-sm">{i + 1}. {p.pregunta}</p>
              <div className="mt-2 space-y-1.5">
                {p.opciones.map((o, j) => (
                  <label key={j} className={`flex items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer text-sm ${resp[p.id] === j ? 'border-marca-500 bg-marca-50' : 'border-slate-200 hover:bg-slate-50'}`}>
                    <input type="radio" name={`p${p.id}`} checked={resp[p.id] === j} onChange={() => setResp({ ...resp, [p.id]: j })} />
                    {o}
                  </label>
                ))}
              </div>
            </div>
          ))}
          <Error mensaje={error} />
        </div>
      )}
    </Modal>
  )
}

function EditorContenido({ data, recargar }) {
  const avisar = useAviso()
  const [mat, setMat] = useState(null)
  const [preg, setPreg] = useState(null)
  const [subiendo, setSubiendo] = useState(false)
  const clave = (pid) => data.claves.find((k) => k.pregunta_id === pid)?.correcta

  async function guardarMat() {
    const datos = { curso_id: data.curso.id, titulo: mat.titulo, tipo: mat.tipo, contenido: mat.contenido || null, url: mat.url || null, duracion_min: Number(mat.duracion_min) || 10, orden: Number(mat.orden) || data.materiales.length + 1 }
    if (!datos.titulo) return avisar('Falta el título', 'error')
    const { error } = mat.id ? await supabase.from('curso_materiales').update(datos).eq('id', mat.id) : await supabase.from('curso_materiales').insert(datos)
    if (error) return avisar(error.message, 'error')
    setMat(null)
    recargar()
  }
  async function subirArchivo(e) {
    const f = e.target.files?.[0]
    if (!f) return
    setSubiendo(true)
    const ruta = `curso-${data.curso.id}/${Date.now()}-${f.name.replace(/[^\w.-]/g, '_')}`
    const { error } = await supabase.storage.from('materiales').upload(ruta, f)
    setSubiendo(false)
    if (error) return avisar(error.message, 'error')
    setMat({ ...mat, url: ruta, titulo: mat.titulo || f.name })
  }
  async function guardarPreg() {
    const opciones = preg.opciones.filter((o) => o.trim())
    if (!preg.pregunta || opciones.length < 2) return avisar('Escribe la pregunta y al menos 2 opciones', 'error')
    const datos = { curso_id: data.curso.id, pregunta: preg.pregunta, opciones, orden: Number(preg.orden) || data.preguntas.length + 1 }
    let pid = preg.id
    if (pid) {
      const { error } = await supabase.from('curso_preguntas').update(datos).eq('id', pid)
      if (error) return avisar(error.message, 'error')
    } else {
      const { data: n, error } = await supabase.from('curso_preguntas').insert(datos).select('id').single()
      if (error) return avisar(error.message, 'error')
      pid = n.id
    }
    await supabase.from('curso_claves').upsert({ pregunta_id: pid, correcta: Number(preg.correcta) || 0 })
    setPreg(null)
    recargar()
  }
  async function borrar(tabla, id) {
    if (!confirm('¿Eliminar?')) return
    await supabase.from(tabla).delete().eq('id', id)
    recargar()
  }

  return (
    <div className="grid lg:grid-cols-2 gap-5">
      <Card>
        <CardHeader titulo="Materiales" accion={<Boton tam="sm" icono={Plus} onClick={() => setMat({ tipo: 'Lectura', duracion_min: 10 })}>Agregar</Boton>} />
        <ul className="divide-y divide-slate-100">
          {data.materiales.map((m) => {
            const Ic = ICONO[m.tipo]
            return (
              <li key={m.id} className="flex items-center gap-3 px-5 py-3">
                <Ic className="w-4 h-4 text-tinta-500" />
                <span className="flex-1 text-sm">{m.orden}. {m.titulo}</span>
                <Badge>{m.tipo}</Badge>
                <button onClick={() => setMat({ ...m })}><Pencil className="w-4 h-4 text-tinta-300" /></button>
                <button onClick={() => borrar('curso_materiales', m.id)}><Trash2 className="w-4 h-4 text-red-400" /></button>
              </li>
            )
          })}
          {data.materiales.length === 0 && <li className="p-5 text-sm text-tinta-500">Sin materiales</li>}
        </ul>
      </Card>
      <Card>
        <CardHeader titulo="Preguntas de evaluación" subtitulo="La nota se calcula sobre 20" accion={<Boton tam="sm" icono={Plus} onClick={() => setPreg({ opciones: ['', '', '', ''], correcta: 0 })}>Agregar</Boton>} />
        <ul className="divide-y divide-slate-100">
          {data.preguntas.map((p) => (
            <li key={p.id} className="px-5 py-3">
              <div className="flex gap-3">
                <p className="flex-1 text-sm font-medium">{p.orden}. {p.pregunta}</p>
                <button onClick={() => setPreg({ ...p, opciones: [...p.opciones, '', '', ''].slice(0, Math.max(4, p.opciones.length)), correcta: clave(p.id) ?? 0 })}><Pencil className="w-4 h-4 text-tinta-300" /></button>
                <button onClick={() => borrar('curso_preguntas', p.id)}><Trash2 className="w-4 h-4 text-red-400" /></button>
              </div>
              <p className="text-xs text-emerald-600 mt-1">✓ {p.opciones[clave(p.id)]}</p>
            </li>
          ))}
          {data.preguntas.length === 0 && <li className="p-5 text-sm text-tinta-500">Sin preguntas</li>}
        </ul>
      </Card>

      <Modal abierto={!!mat} onCerrar={() => setMat(null)} titulo="Material" ancho="max-w-2xl" pie={<Boton onClick={guardarMat}>Guardar</Boton>}>
        {mat && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <Campo etiqueta="Título" className="col-span-2"><Input value={mat.titulo || ''} onChange={(e) => setMat({ ...mat, titulo: e.target.value })} /></Campo>
              <Campo etiqueta="Orden"><Input type="number" value={mat.orden || data.materiales.length + 1} onChange={(e) => setMat({ ...mat, orden: e.target.value })} /></Campo>
              <Campo etiqueta="Tipo">
                <Select value={mat.tipo} onChange={(e) => setMat({ ...mat, tipo: e.target.value })}>
                  <option>Lectura</option><option>Video</option><option>Archivo</option><option>Enlace</option>
                </Select>
              </Campo>
              <Campo etiqueta="Duración (min)"><Input type="number" value={mat.duracion_min} onChange={(e) => setMat({ ...mat, duracion_min: e.target.value })} /></Campo>
            </div>
            {mat.tipo === 'Video' && <Campo etiqueta="Enlace del video" ayuda="Para YouTube usa el formato https://www.youtube.com/embed/CODIGO"><Input value={mat.url || ''} onChange={(e) => setMat({ ...mat, url: e.target.value })} /></Campo>}
            {mat.tipo === 'Enlace' && <Campo etiqueta="URL"><Input value={mat.url || ''} onChange={(e) => setMat({ ...mat, url: e.target.value })} /></Campo>}
            {mat.tipo === 'Archivo' && (
              <Campo etiqueta="Archivo (PDF, PPT, Word...)" ayuda={mat.url ? `Archivo cargado: ${mat.url.split('/').pop()}` : 'Máximo 50 MB'}>
                <input type="file" onChange={subirArchivo} className="text-sm" disabled={subiendo} />
              </Campo>
            )}
            <Campo etiqueta={mat.tipo === 'Lectura' ? 'Contenido' : 'Descripción (opcional)'}>
              <Textarea className="min-h-[180px]" value={mat.contenido || ''} onChange={(e) => setMat({ ...mat, contenido: e.target.value })} />
            </Campo>
          </div>
        )}
      </Modal>

      <Modal abierto={!!preg} onCerrar={() => setPreg(null)} titulo="Pregunta" pie={<Boton onClick={guardarPreg}>Guardar</Boton>}>
        {preg && (
          <div className="space-y-4">
            <Campo etiqueta="Pregunta"><Textarea value={preg.pregunta || ''} onChange={(e) => setPreg({ ...preg, pregunta: e.target.value })} /></Campo>
            <p className="text-sm font-medium text-tinta-700">Opciones (marca la correcta)</p>
            {preg.opciones.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <input type="radio" checked={Number(preg.correcta) === i} onChange={() => setPreg({ ...preg, correcta: i })} />
                <Input value={o} placeholder={`Opción ${i + 1}`} onChange={(e) => { const ops = [...preg.opciones]; ops[i] = e.target.value; setPreg({ ...preg, opciones: ops }) }} />
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  )
}

function Participantes({ data, recargar }) {
  const avisar = useAviso()
  async function asignarTodos() {
    const personas = await q(supabase.from('colaboradores').select('id').eq('estado', 'Activo'))
    const ya = new Set(data.insc.map((i) => i.colaborador_id))
    const nuevos = personas.filter((p) => !ya.has(p.id)).map((p) => ({ curso_id: data.curso.id, colaborador_id: p.id }))
    if (!nuevos.length) return avisar('Todos ya están inscritos')
    const { error } = await supabase.from('inscripciones').insert(nuevos)
    if (error) return avisar(error.message, 'error')
    avisar(`${nuevos.length} colaborador(es) inscritos`)
    recargar()
  }
  return (
    <Card>
      <CardHeader titulo="Participantes" accion={<Boton tam="sm" icono={Users} onClick={asignarTodos}>Inscribir a todo el personal</Boton>} />
      <Tabla
        filas={data.insc}
        vacio="Sin participantes"
        columnas={[
          { titulo: 'Colaborador', render: (i) => <div className="flex items-center gap-2"><Avatar persona={i.colaborador} tam={28} />{nombreCorto(i.colaborador)}</div> },
          { titulo: 'Avance', render: (i) => `${i.materiales_vistos.length}/${data.materiales.length} materiales` },
          { titulo: 'Nota', render: (i) => (i.nota != null ? `${i.nota}/20` : '—') },
          { titulo: 'Intentos', campo: 'intentos' },
          { titulo: 'Estado', render: (i) => <Estado valor={i.estado} /> },
          { titulo: 'Aprobado', render: (i) => fecha(i.fecha_aprobacion) },
          { titulo: 'Certificado', render: (i) => (i.codigo_certificado ? <Link to={`/certificado/${i.id}`} className="text-marca-600">{i.codigo_certificado}</Link> : '—') },
        ]}
      />
    </Card>
  )
}

export function FormCurso({ abierto, onCerrar, curso, onGuardado }) {
  const avisar = useAviso()
  const [f, setF] = useState({})
  useEffect(() => {
    if (abierto) setF(curso ? { ...curso } : { categoria: 'General', modalidad: 'Virtual', horas: 1, nota_minima: 14, obligatorio: false, publicado: true, imagen_color: '#3b6cf6' })
  }, [abierto, curso])
  async function guardar() {
    const datos = {
      titulo: f.titulo, descripcion: f.descripcion, categoria: f.categoria, modalidad: f.modalidad, instructor: f.instructor,
      horas: Number(f.horas) || 1, nota_minima: Number(f.nota_minima) || 14, obligatorio: !!f.obligatorio, publicado: !!f.publicado, imagen_color: f.imagen_color,
    }
    if (!datos.titulo) return avisar('Escribe el título', 'error')
    const res = curso ? await supabase.from('cursos').update(datos).eq('id', curso.id).select('id').single() : await supabase.from('cursos').insert(datos).select('id').single()
    if (res.error) return avisar(res.error.message, 'error')
    avisar('Curso guardado')
    onGuardado?.(res.data.id)
    onCerrar()
  }
  async function eliminar() {
    if (!confirm('¿Eliminar este curso y todas sus inscripciones?')) return
    await supabase.from('cursos').delete().eq('id', curso.id)
    window.location.hash = '#/capacitaciones'
  }
  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo={curso ? 'Editar curso' : 'Nuevo curso'} ancho="max-w-2xl"
      pie={<>{curso && <Boton variante="secundario" icono={Trash2} onClick={eliminar}>Eliminar</Boton>}<Boton onClick={guardar}>Guardar</Boton></>}>
      <div className="grid sm:grid-cols-2 gap-4">
        <Campo etiqueta="Título" className="sm:col-span-2"><Input value={f.titulo || ''} onChange={(e) => setF({ ...f, titulo: e.target.value })} /></Campo>
        <Campo etiqueta="Descripción" className="sm:col-span-2"><Textarea value={f.descripcion || ''} onChange={(e) => setF({ ...f, descripcion: e.target.value })} /></Campo>
        <Campo etiqueta="Categoría"><Input value={f.categoria || ''} onChange={(e) => setF({ ...f, categoria: e.target.value })} /></Campo>
        <Campo etiqueta="Modalidad">
          <Select value={f.modalidad || 'Virtual'} onChange={(e) => setF({ ...f, modalidad: e.target.value })}><option>Virtual</option><option>Presencial</option><option>Mixta</option></Select>
        </Campo>
        <Campo etiqueta="Instructor"><Input value={f.instructor || ''} onChange={(e) => setF({ ...f, instructor: e.target.value })} /></Campo>
        <Campo etiqueta="Horas"><Input type="number" step="0.5" value={f.horas || ''} onChange={(e) => setF({ ...f, horas: e.target.value })} /></Campo>
        <Campo etiqueta="Nota mínima (sobre 20)"><Input type="number" value={f.nota_minima || ''} onChange={(e) => setF({ ...f, nota_minima: e.target.value })} /></Campo>
        <Campo etiqueta="Color"><input type="color" value={f.imagen_color || '#3b6cf6'} onChange={(e) => setF({ ...f, imagen_color: e.target.value })} className="h-10 w-20 rounded-lg border border-slate-200" /></Campo>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!f.obligatorio} onChange={(e) => setF({ ...f, obligatorio: e.target.checked })} /> Curso obligatorio</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!f.publicado} onChange={(e) => setF({ ...f, publicado: e.target.checked })} /> Publicado (visible para todos)</label>
      </div>
    </Modal>
  )
}
