import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Plus, HeartPulse, ArrowLeft, CheckCircle2, Trash2, Download, MessageCircle } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { supabase, q } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useDatos } from '../lib/useDatos'
import { Card, CardHeader, Encabezado, Boton, Cargando, Estado, Modal, Campo, Input, Select, Textarea, useAviso, Vacio, Tabs, Error, Badge, Avatar } from '../components/ui'
import { fecha, nombreCorto, hoyISO } from '../lib/format'

export default function Encuestas() {
  const { yo, esAdmin } = useAuth()
  const nav = useNavigate()
  const [nueva, setNueva] = useState(false)
  const { data, cargando, recargar } = useDatos(async () => {
    const [encuestas, partic, total] = await Promise.all([
      q(supabase.from('encuestas').select('*, encuesta_preguntas(id)').order('creado_en', { ascending: false })),
      q(supabase.from('encuesta_participaciones').select('*')),
      esAdmin ? q(supabase.from('colaboradores').select('id', { count: 'exact' }).eq('estado', 'Activo')) : [],
    ])
    return { encuestas, partic, total: total.length }
  }, [esAdmin])

  if (cargando && !data) return <Cargando />
  const respondi = (e) => data.partic.some((p) => p.encuesta_id === e.id && p.colaborador_id === yo.id)

  return (
    <div>
      <Encabezado titulo="Encuestas" subtitulo="Clima laboral, pulso y opinión del equipo" acciones={esAdmin && <Boton icono={Plus} onClick={() => setNueva(true)}>Nueva encuesta</Boton>} />
      {data.encuestas.length === 0 ? (
        <Card><Vacio icono={HeartPulse} titulo="No hay encuestas" /></Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.encuestas.map((e) => {
            const n = data.partic.filter((p) => p.encuesta_id === e.id).length
            return (
              <Card key={e.id} className="p-5 cursor-pointer hover:shadow-md hover:border-marca-200 transition flex flex-col" onClick={() => nav(`/encuestas/${e.id}`)}>
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-pink-50 flex items-center justify-center"><HeartPulse className="w-5 h-5 text-pink-500" /></div>
                  <Estado valor={e.estado} />
                </div>
                <p className="font-semibold mt-4">{e.titulo}</p>
                <p className="text-sm text-tinta-500 mt-1 flex-1">{e.descripcion}</p>
                <div className="flex items-center gap-2 mt-4 text-xs text-tinta-500 flex-wrap">
                  <span>{e.encuesta_preguntas.length} preguntas</span>
                  {e.anonima && <Badge>Anónima</Badge>}
                  {e.fecha_cierre && <span>Cierra {fecha(e.fecha_cierre)}</span>}
                </div>
                <div className="mt-3 pt-3 border-t border-slate-100 text-sm">
                  {esAdmin ? (
                    <span className="text-tinta-700">{n}/{data.total} respuestas ({Math.round((n / Math.max(1, data.total)) * 100)}%)</span>
                  ) : respondi(e) ? (
                    <span className="text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Ya respondiste</span>
                  ) : e.estado === 'Activa' ? (
                    <span className="text-marca-600 font-medium">Responder ahora →</span>
                  ) : <span className="text-tinta-500">Cerrada</span>}
                </div>
              </Card>
            )
          })}
        </div>
      )}
      <NuevaEncuesta abierto={nueva} onCerrar={() => setNueva(false)} onGuardado={(id) => { recargar(); nav(`/encuestas/${id}`) }} />
    </div>
  )
}

const COLORES = { Desfavorable: '#e5484d', Neutral: '#cbd5e1', Favorable: '#22c55e' }

export function Encuesta() {
  const { id } = useParams()
  const { yo, esAdmin } = useAuth()
  const avisar = useAviso()
  const [tab, setTab] = useState('resumen')
  const [resp, setResp] = useState({})
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')

  const { data, cargando, recargar } = useDatos(async () => {
    const [e, preguntas, partic, respuestas, personas] = await Promise.all([
      q(supabase.from('encuestas').select('*').eq('id', id).single()),
      q(supabase.from('encuesta_preguntas').select('*').eq('encuesta_id', id).order('orden')),
      q(supabase.from('encuesta_participaciones').select('*, colaborador:colaboradores(id,nombres,apellidos,foto_url)').eq('encuesta_id', id)),
      esAdmin ? q(supabase.from('encuesta_respuestas').select('*').eq('encuesta_id', id)) : [],
      esAdmin ? q(supabase.from('colaboradores').select('id,nombres,apellidos,foto_url').eq('estado', 'Activo')) : [],
    ])
    return { e, preguntas, partic, respuestas, personas, respondi: partic.some((p) => p.colaborador_id === yo.id) }
  }, [id, yo.id, esAdmin])

  async function enviar() {
    setError('')
    const escalas = data.preguntas.filter((p) => p.tipo === 'Escala')
    if (escalas.some((p) => !resp[p.id]?.valor)) return setError('Responde todas las preguntas de escala')
    setEnviando(true)
    const { error } = await supabase.rpc('responder_encuesta', {
      p_encuesta: Number(id),
      p_respuestas: data.preguntas.map((p) => ({ pregunta_id: p.id, valor: resp[p.id]?.valor ?? '', texto: resp[p.id]?.texto ?? '' })),
    })
    setEnviando(false)
    if (error) return setError(error.message)
    avisar('¡Gracias por responder!')
    recargar()
  }

  async function cambiarEstado(estado) {
    await supabase.from('encuestas').update({ estado }).eq('id', id)
    recargar()
  }

  if (cargando && !data) return <Cargando />
  const { e, preguntas } = data
  const volver = <Link to="/encuestas" className="flex items-center gap-1 text-sm text-tinta-500 hover:text-tinta-900 mb-2"><ArrowLeft className="w-4 h-4" /> Encuestas</Link>

  // Vista para responder
  if (!esAdmin || (e.estado === 'Activa' && !data.respondi && tab === 'responder')) {
    return (
      <div className="max-w-2xl mx-auto">
        <Encabezado volver={volver} titulo={e.titulo} subtitulo={e.descripcion} />
        {data.respondi ? (
          <Card><Vacio icono={CheckCircle2} titulo="¡Gracias! Ya registramos tus respuestas." texto={e.anonima ? 'Tus respuestas son anónimas.' : ''} /></Card>
        ) : e.estado !== 'Activa' ? (
          <Card><Vacio icono={HeartPulse} titulo="Esta encuesta ya no recibe respuestas" /></Card>
        ) : (
          <Card className="p-6 space-y-6">
            {e.anonima && <p className="text-sm bg-marca-50 text-marca-700 rounded-xl px-3 py-2">🔒 Esta encuesta es anónima: nadie podrá ver quién respondió qué.</p>}
            {preguntas.map((p, i) => (
              <div key={p.id}>
                <p className="font-medium text-sm">{i + 1}. {p.pregunta}</p>
                {p.tipo === 'Escala' ? (
                  <div className="mt-3">
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button key={n} onClick={() => setResp({ ...resp, [p.id]: { valor: n } })}
                          className={`flex-1 py-2.5 rounded-xl border text-sm font-medium transition ${resp[p.id]?.valor === n ? 'bg-marca-500 text-white border-marca-500' : 'border-slate-200 hover:bg-slate-50'}`}>{n}</button>
                      ))}
                    </div>
                    <div className="flex justify-between text-xs text-tinta-500 mt-1"><span>Totalmente en desacuerdo</span><span>Totalmente de acuerdo</span></div>
                  </div>
                ) : (
                  <Textarea className="mt-2" value={resp[p.id]?.texto || ''} onChange={(ev) => setResp({ ...resp, [p.id]: { texto: ev.target.value } })} placeholder="Escribe tu respuesta (opcional)" />
                )}
              </div>
            ))}
            <Error mensaje={error} />
            <Boton onClick={enviar} cargando={enviando} className="w-full">Enviar respuestas</Boton>
          </Card>
        )}
      </div>
    )
  }

  // Resultados (RR.HH.)
  const escalas = preguntas.filter((p) => p.tipo === 'Escala')
  const valores = data.respuestas.filter((r) => r.valor)
  const fav = valores.filter((r) => r.valor >= 4).length
  const neu = valores.filter((r) => r.valor === 3).length
  const des = valores.filter((r) => r.valor <= 2).length
  const tot = Math.max(1, valores.length)
  const indice = Math.round((fav / tot) * 100)
  const torta = [
    { nombre: 'Desfavorable', valor: des },
    { nombre: 'Neutral', valor: neu },
    { nombre: 'Favorable', valor: fav },
  ]
  const porPregunta = escalas.map((p, i) => {
    const v = valores.filter((r) => r.pregunta_id === p.id)
    return { nombre: `P${i + 1}`, texto: p.pregunta, promedio: v.length ? +(v.reduce((s, r) => s + r.valor, 0) / v.length).toFixed(2) : 0, favorable: v.length ? Math.round((v.filter((r) => r.valor >= 4).length / v.length) * 100) : 0 }
  })
  const comentarios = data.respuestas.filter((r) => r.texto)
  const tasa = Math.round((data.partic.length / Math.max(1, data.personas.length)) * 100)

  function exportar() {
    const filas = [['Pregunta', 'Valor', 'Texto', 'Fecha'], ...data.respuestas.map((r) => [preguntas.find((p) => p.id === r.pregunta_id)?.pregunta, r.valor ?? '', r.texto ?? '', r.fecha])]
    const csv = filas.map((l) => l.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }))
    a.download = `encuesta-${id}.csv`
    a.click()
  }

  return (
    <div>
      <Encabezado
        volver={volver}
        titulo={<span className="flex items-center gap-3">{e.titulo} <Estado valor={e.estado} /></span>}
        subtitulo={e.descripcion}
        acciones={
          <>
            <div className="flex gap-6 mr-4 text-center">
              <div><p className="text-xl font-semibold">{tasa}%</p><p className="text-xs text-tinta-500">Tasa de respuesta</p></div>
              <div><p className="text-xl font-semibold">{data.partic.length}/{data.personas.length}</p><p className="text-xs text-tinta-500">Respuestas</p></div>
              <div><p className="text-xl font-semibold">{comentarios.length}</p><p className="text-xs text-tinta-500">Comentarios</p></div>
            </div>
            <Boton variante="secundario" icono={Download} onClick={exportar}>Exportar</Boton>
            {e.estado === 'Activa' && !data.respondi && <Boton variante="suave" onClick={() => setTab('responder')}>Responder</Boton>}
            {e.estado === 'Activa' && <Boton variante="secundario" onClick={() => cambiarEstado('Finalizada')}>Finalizar</Boton>}
            {e.estado === 'Borrador' && <Boton onClick={() => cambiarEstado('Activa')}>Publicar</Boton>}
          </>
        }
      />
      <Tabs className="mb-5" activa={tab} onCambiar={setTab} tabs={[
        { id: 'resumen', label: 'Resumen' },
        { id: 'preguntas', label: 'Preguntas', cuenta: preguntas.length },
        { id: 'participantes', label: 'Participantes', cuenta: data.partic.length },
        { id: 'comentarios', label: 'Comentarios', cuenta: comentarios.length },
      ]} />

      {tab === 'resumen' && (
        <div className="grid lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader titulo="Resultados obtenidos" subtitulo="Índice = % de respuestas favorables (4 y 5)" />
            <div className="h-72 relative">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={torta} dataKey="valor" nameKey="nombre" innerRadius="55%" outerRadius="80%" startAngle={90} endAngle={-270} paddingAngle={1}>
                    {torta.map((t) => <Cell key={t.nombre} fill={COLORES[t.nombre]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <span className="text-4xl font-semibold">{valores.length ? indice : '—'}</span>
              </div>
            </div>
            <div className="flex justify-center gap-5 pb-5 text-sm">
              {torta.map((t) => <span key={t.nombre} className="flex items-center gap-1.5"><span className="w-3 h-3 rounded" style={{ background: COLORES[t.nombre] }} />{t.nombre} {Math.round((t.valor / tot) * 100)}%</span>)}
            </div>
          </Card>
          <Card>
            <CardHeader titulo="Promedio por pregunta" subtitulo="Escala de 1 a 5" />
            <div className="h-80 p-3">
              <ResponsiveContainer>
                <BarChart data={porPregunta}>
                  <CartesianGrid vertical={false} stroke="#eef0f5" />
                  <XAxis dataKey="nombre" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 5]} tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => [v, 'Promedio']} labelFormatter={(l) => porPregunta.find((p) => p.nombre === l)?.texto} />
                  <Bar dataKey="promedio" fill="#3b6cf6" radius={[6, 6, 0, 0]} barSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {tab === 'preguntas' && (
        <Card className="divide-y divide-slate-100">
          {preguntas.map((p, i) => {
            const pp = porPregunta.find((x) => x.texto === p.pregunta)
            return (
              <div key={p.id} className="p-5 flex items-center gap-4">
                <span className="text-sm text-tinta-500 w-8">P{i + 1}</span>
                <p className="flex-1 text-sm">{p.pregunta}</p>
                {p.tipo === 'Escala' ? (
                  <><Badge color={pp?.favorable >= 60 ? 'verde' : pp?.favorable >= 40 ? 'amarillo' : 'rojo'}>{pp?.favorable}% favorable</Badge><span className="font-semibold w-12 text-right">{pp?.promedio}</span></>
                ) : <Badge>Abierta · {data.respuestas.filter((r) => r.pregunta_id === p.id && r.texto).length} resp.</Badge>}
              </div>
            )
          })}
        </Card>
      )}

      {tab === 'participantes' && (
        <Card className="p-5">
          {e.anonima && <p className="text-sm text-tinta-500 mb-4">La encuesta es anónima: se muestra quién participó, pero no sus respuestas.</p>}
          <div className="grid sm:grid-cols-2 gap-6">
            <div>
              <p className="font-medium text-sm mb-2">Respondieron ({data.partic.length})</p>
              {data.partic.map((p) => <p key={p.colaborador_id} className="flex items-center gap-2 text-sm py-1"><Avatar persona={p.colaborador} tam={24} />{nombreCorto(p.colaborador)}</p>)}
            </div>
            <div>
              <p className="font-medium text-sm mb-2">Pendientes</p>
              {data.personas.filter((x) => !data.partic.some((p) => p.colaborador_id === x.id)).map((x) => <p key={x.id} className="flex items-center gap-2 text-sm py-1 text-tinta-500"><Avatar persona={x} tam={24} />{nombreCorto(x)}</p>)}
            </div>
          </div>
        </Card>
      )}

      {tab === 'comentarios' && (
        <div className="space-y-3">
          {comentarios.length === 0 && <Card><Vacio icono={MessageCircle} titulo="Sin comentarios" /></Card>}
          {comentarios.map((c) => (
            <Card key={c.id} className="p-4">
              <p className="text-xs text-tinta-500">{preguntas.find((p) => p.id === c.pregunta_id)?.pregunta}</p>
              <p className="text-sm mt-1">“{c.texto}”</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

function NuevaEncuesta({ abierto, onCerrar, onGuardado }) {
  const avisar = useAviso()
  const [f, setF] = useState({ titulo: '', descripcion: '', anonima: true, fecha_cierre: hoyISO(), preguntas: [{ pregunta: '', tipo: 'Escala' }] })
  async function guardar() {
    const preguntas = f.preguntas.filter((p) => p.pregunta.trim())
    if (!f.titulo || !preguntas.length) return avisar('Escribe el título y al menos una pregunta', 'error')
    const { data: e, error } = await supabase.from('encuestas').insert({ titulo: f.titulo, descripcion: f.descripcion, anonima: f.anonima, fecha_cierre: f.fecha_cierre, estado: 'Activa' }).select().single()
    if (error) return avisar(error.message, 'error')
    await supabase.from('encuesta_preguntas').insert(preguntas.map((p, i) => ({ encuesta_id: e.id, orden: i + 1, pregunta: p.pregunta, tipo: p.tipo })))
    avisar('Encuesta publicada')
    setF({ titulo: '', descripcion: '', anonima: true, fecha_cierre: hoyISO(), preguntas: [{ pregunta: '', tipo: 'Escala' }] })
    onGuardado(e.id)
    onCerrar()
  }
  const setP = (i, cambios) => setF({ ...f, preguntas: f.preguntas.map((p, j) => (j === i ? { ...p, ...cambios } : p)) })
  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo="Nueva encuesta" ancho="max-w-2xl" pie={<Boton onClick={guardar}>Publicar encuesta</Boton>}>
      <div className="space-y-4">
        <Campo etiqueta="Título"><Input value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} /></Campo>
        <Campo etiqueta="Descripción"><Input value={f.descripcion} onChange={(e) => setF({ ...f, descripcion: e.target.value })} /></Campo>
        <div className="grid grid-cols-2 gap-4">
          <Campo etiqueta="Fecha de cierre"><Input type="date" value={f.fecha_cierre} onChange={(e) => setF({ ...f, fecha_cierre: e.target.value })} /></Campo>
          <label className="flex items-center gap-2 text-sm mt-6"><input type="checkbox" checked={f.anonima} onChange={(e) => setF({ ...f, anonima: e.target.checked })} /> Anónima</label>
        </div>
        <p className="text-sm font-medium">Preguntas</p>
        {f.preguntas.map((p, i) => (
          <div key={i} className="flex gap-2">
            <Input value={p.pregunta} placeholder={`Pregunta ${i + 1}`} onChange={(e) => setP(i, { pregunta: e.target.value })} />
            <Select className="w-36" value={p.tipo} onChange={(e) => setP(i, { tipo: e.target.value })}><option>Escala</option><option>Texto</option></Select>
            <button onClick={() => setF({ ...f, preguntas: f.preguntas.filter((_, j) => j !== i) })} className="px-2"><Trash2 className="w-4 h-4 text-red-400" /></button>
          </div>
        ))}
        <Boton variante="suave" tam="sm" icono={Plus} onClick={() => setF({ ...f, preguntas: [...f.preguntas, { pregunta: '', tipo: 'Escala' }] })}>Agregar pregunta</Boton>
      </div>
    </Modal>
  )
}
