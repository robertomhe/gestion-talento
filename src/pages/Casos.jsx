import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Plus, MessageSquare, ArrowLeft, Lock, Send } from 'lucide-react'
import { supabase, q } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useDatos } from '../lib/useDatos'
import { Card, CardHeader, Encabezado, Boton, Cargando, Estado, Modal, Campo, Input, Select, Textarea, useAviso, Vacio, Tabs, Tabla, Avatar, Dato, cx } from '../components/ui'
import { fechaHora, fecha, nombreCorto } from '../lib/format'

const CATEGORIAS = ['Consulta', 'Solicitud de equipo', 'Planilla', 'Reclamo', 'Denuncia', 'Otro']
const ESTADOS = ['Abierto', 'En proceso', 'En espera', 'Resuelto']

export default function Casos() {
  const { yo, esAdmin } = useAuth()
  const nav = useNavigate()
  const avisar = useAviso()
  const [tab, setTab] = useState('abiertos')
  const [nuevo, setNuevo] = useState(null)

  const { data, cargando } = useDatos(async () =>
    q(supabase.from('casos').select('*, creador:colaboradores!creado_por(id,nombres,apellidos,foto_url), asignado:colaboradores!asignado_a(id,nombres,apellidos), caso_comentarios(id)').order('actualizado_en', { ascending: false })), [])

  async function crear() {
    if (!nuevo.titulo) return avisar('Escribe un asunto', 'error')
    const { data: c, error } = await supabase.from('casos').insert({ ...nuevo, creado_por: yo.id }).select('id').single()
    if (error) return avisar(error.message, 'error')
    avisar('Caso registrado. RR.HH. te responderá pronto.')
    nav(`/casos/${c.id}`)
  }

  if (cargando && !data) return <Cargando />
  const filtrados = data.filter((c) => (tab === 'abiertos' ? c.estado !== 'Resuelto' : tab === 'resueltos' ? c.estado === 'Resuelto' : tab === 'asignados' ? c.asignado_a === yo.id && c.estado !== 'Resuelto' : true))

  return (
    <div>
      <Encabezado
        titulo="Casos"
        subtitulo={esAdmin ? 'Consultas, solicitudes y reclamos del personal' : 'Haz consultas o solicitudes a RR.HH. y sigue su atención'}
        acciones={<Boton icono={Plus} onClick={() => setNuevo({ categoria: 'Consulta', prioridad: 'Media', titulo: '', descripcion: '' })}>Nuevo caso</Boton>}
      />
      <Tabs className="mb-5" activa={tab} onCambiar={setTab} tabs={[
        { id: 'abiertos', label: 'Abiertos', cuenta: data.filter((c) => c.estado !== 'Resuelto').length },
        ...(esAdmin ? [{ id: 'asignados', label: 'Asignados a mí', cuenta: data.filter((c) => c.asignado_a === yo.id && c.estado !== 'Resuelto').length }] : []),
        { id: 'resueltos', label: 'Resueltos' },
        { id: 'todos', label: 'Todos' },
      ]} />
      <Card>
        {filtrados.length === 0 ? (
          <Vacio icono={MessageSquare} titulo="No hay casos aquí" />
        ) : (
          <Tabla
            onFila={(c) => nav(`/casos/${c.id}`)}
            filas={filtrados}
            columnas={[
              { titulo: '#', render: (c) => <span className="text-tinta-500">#{c.id}</span> },
              { titulo: 'Asunto', render: (c) => <div><p className="font-medium">{c.titulo}</p><p className="text-xs text-tinta-500">{c.categoria} · {c.caso_comentarios.length} mensajes</p></div> },
              { titulo: 'Solicitante', render: (c) => <div className="flex items-center gap-2"><Avatar persona={c.creador} tam={26} />{nombreCorto(c.creador)}</div> },
              { titulo: 'Asignado a', render: (c) => (c.asignado ? nombreCorto(c.asignado) : <span className="text-tinta-300">Sin asignar</span>) },
              { titulo: 'Prioridad', render: (c) => <Estado valor={c.prioridad} /> },
              { titulo: 'Estado', render: (c) => <Estado valor={c.estado} /> },
              { titulo: 'Actualizado', render: (c) => <span className="text-tinta-500 text-xs">{fechaHora(c.actualizado_en)}</span> },
            ]}
          />
        )}
      </Card>
      <Modal abierto={!!nuevo} onCerrar={() => setNuevo(null)} titulo="Nuevo caso" pie={<Boton onClick={crear}>Enviar</Boton>}>
        {nuevo && (
          <div className="space-y-4">
            <Campo etiqueta="Asunto"><Input value={nuevo.titulo} onChange={(e) => setNuevo({ ...nuevo, titulo: e.target.value })} placeholder="Ej.: Consulta sobre mi boleta de octubre" /></Campo>
            <div className="grid grid-cols-2 gap-4">
              <Campo etiqueta="Categoría"><Select value={nuevo.categoria} onChange={(e) => setNuevo({ ...nuevo, categoria: e.target.value })}>{CATEGORIAS.map((c) => <option key={c}>{c}</option>)}</Select></Campo>
              <Campo etiqueta="Prioridad"><Select value={nuevo.prioridad} onChange={(e) => setNuevo({ ...nuevo, prioridad: e.target.value })}><option>Baja</option><option>Media</option><option>Alta</option></Select></Campo>
            </div>
            <Campo etiqueta="Detalle"><Textarea className="min-h-[140px]" value={nuevo.descripcion} onChange={(e) => setNuevo({ ...nuevo, descripcion: e.target.value })} /></Campo>
            {nuevo.categoria === 'Denuncia' && <p className="text-xs text-tinta-500 bg-slate-50 rounded-xl p-3">Tu denuncia será tratada de forma confidencial y solo la verá el equipo de RR.HH.</p>}
          </div>
        )}
      </Modal>
    </div>
  )
}

export function Caso() {
  const { id } = useParams()
  const { yo, esAdmin } = useAuth()
  const avisar = useAviso()
  const [texto, setTexto] = useState('')
  const [interno, setInterno] = useState(false)
  const [enviando, setEnviando] = useState(false)

  const { data, cargando, recargar } = useDatos(async () => {
    const [c, comentarios, admins] = await Promise.all([
      q(supabase.from('casos').select('*, creador:colaboradores!creado_por(id,nombres,apellidos,foto_url,fecha_ingreso, area:areas(nombre), puesto:puestos(nombre), sede:sedes(ciudad))').eq('id', id).single()),
      q(supabase.from('caso_comentarios').select('*, autor:colaboradores(id,nombres,apellidos,foto_url, puesto:puestos(nombre))').eq('caso_id', id).order('creado_en')),
      q(supabase.from('colaboradores').select('id,nombres,apellidos').in('rol', ['admin', 'jefe']).eq('estado', 'Activo')),
    ])
    return { c, comentarios, admins }
  }, [id])

  async function comentar() {
    if (!texto.trim()) return
    setEnviando(true)
    const { error } = await supabase.from('caso_comentarios').insert({ caso_id: Number(id), autor_id: yo.id, texto, interno })
    if (!error && esAdmin && data.c.estado === 'Abierto' && !interno) await supabase.from('casos').update({ estado: 'En proceso' }).eq('id', id)
    setEnviando(false)
    if (error) return avisar(error.message, 'error')
    setTexto('')
    recargar()
  }
  async function actualizar(campo, valor) {
    const { error } = await supabase.from('casos').update({ [campo]: valor || null }).eq('id', id)
    if (error) return avisar(error.message, 'error')
    avisar('Caso actualizado')
    recargar()
  }

  if (cargando && !data) return <Cargando />
  const { c } = data
  const puedeGestionar = esAdmin || c.asignado_a === yo.id

  return (
    <div>
      <Link to="/casos" className="flex items-center gap-1 text-sm text-tinta-500 hover:text-tinta-900 mb-3"><ArrowLeft className="w-4 h-4" /> Atrás</Link>
      <div className="flex items-center gap-3 mb-5">
        <Avatar persona={c.creador} tam={44} />
        <div>
          <h1 className="text-xl font-semibold">{c.titulo}</h1>
          <p className="text-sm text-tinta-500">{nombreCorto(c.creador)} · {fechaHora(c.creado_en)}</p>
        </div>
      </div>
      <div className="grid lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 flex flex-col">
          <div className="p-5 border-b border-slate-100 text-sm text-tinta-700 whitespace-pre-line">{c.descripcion}</div>
          <div className="p-5 space-y-4 flex-1">
            {data.comentarios.map((m) => {
              const propio = m.autor_id === c.creado_por
              return (
                <div key={m.id} className={cx('flex', propio ? 'justify-start' : 'justify-end')}>
                  <div className={cx('max-w-[85%] rounded-2xl border p-4', m.interno ? 'bg-amber-50 border-amber-200' : propio ? 'bg-white border-slate-200' : 'bg-marca-50/50 border-marca-100')}>
                    <div className="flex items-center gap-2 mb-1">
                      <Avatar persona={m.autor} tam={24} />
                      <span className="text-sm font-medium">{nombreCorto(m.autor)}</span>
                      <span className="text-xs text-tinta-500">· {fechaHora(m.creado_en)}</span>
                      {m.interno && <span className="text-[10px] font-semibold text-amber-700 flex items-center gap-0.5"><Lock className="w-3 h-3" /> NOTA INTERNA</span>}
                    </div>
                    <p className="text-xs text-tinta-500 -mt-0.5 mb-1 ml-8">{m.autor?.puesto?.nombre}</p>
                    <p className="text-sm whitespace-pre-line">{m.texto}</p>
                  </div>
                </div>
              )
            })}
            {data.comentarios.length === 0 && <p className="text-sm text-tinta-500 text-center py-6">Aún no hay respuestas.</p>}
          </div>
          <div className="border-t border-slate-100 p-4">
            {esAdmin && (
              <div className="flex gap-1 mb-2">
                <button onClick={() => setInterno(false)} className={cx('px-3 py-1 text-sm rounded-lg', !interno ? 'bg-slate-100 font-medium' : 'text-tinta-500')}>Comentario</button>
                <button onClick={() => setInterno(true)} className={cx('px-3 py-1 text-sm rounded-lg', interno ? 'bg-amber-100 text-amber-800 font-medium' : 'text-tinta-500')}>Nota interna</button>
              </div>
            )}
            <Textarea value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={interno ? 'Nota visible solo para RR.HH.' : 'Escribe una respuesta...'} />
            <div className="flex justify-end mt-2"><Boton icono={Send} onClick={comentar} cargando={enviando}>{interno ? 'Guardar nota' : 'Enviar'}</Boton></div>
          </div>
        </Card>
        <div className="space-y-5">
          <Card>
            <CardHeader titulo={`Detalles del caso #${c.id}`} />
            <div className="p-5 space-y-4">
              <p className="text-xs text-tinta-500">Creado {fechaHora(c.creado_en)}</p>
              {puedeGestionar ? (
                <>
                  <Campo etiqueta="Asignado a">
                    <Select value={c.asignado_a || ''} onChange={(e) => actualizar('asignado_a', e.target.value)} disabled={!esAdmin}>
                      <option value="">Sin asignar</option>
                      {data.admins.map((a) => <option key={a.id} value={a.id}>{a.nombres} {a.apellidos}</option>)}
                    </Select>
                  </Campo>
                  <Campo etiqueta="Estado"><Select value={c.estado} onChange={(e) => actualizar('estado', e.target.value)}>{ESTADOS.map((s) => <option key={s}>{s}</option>)}</Select></Campo>
                  <Campo etiqueta="Categoría"><Select value={c.categoria} onChange={(e) => actualizar('categoria', e.target.value)}>{CATEGORIAS.map((s) => <option key={s}>{s}</option>)}</Select></Campo>
                  <Campo etiqueta="Prioridad"><Select value={c.prioridad} onChange={(e) => actualizar('prioridad', e.target.value)}><option>Baja</option><option>Media</option><option>Alta</option></Select></Campo>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <Dato etiqueta="Estado" valor={<Estado valor={c.estado} />} />
                  <Dato etiqueta="Prioridad" valor={<Estado valor={c.prioridad} />} />
                  <Dato etiqueta="Categoría" valor={c.categoria} />
                </div>
              )}
            </div>
          </Card>
          <Card>
            <CardHeader titulo="Información del colaborador" />
            <div className="p-5 space-y-3">
              <Link to={`/personas/${c.creador.id}`} className="flex items-center gap-2 hover:text-marca-600"><Avatar persona={c.creador} tam={32} /><div><p className="text-sm font-medium">{nombreCorto(c.creador)}</p><p className="text-xs text-tinta-500">{c.creador.puesto?.nombre}</p></div></Link>
              <Dato etiqueta="Área" valor={c.creador.area?.nombre} />
              <Dato etiqueta="Ubicación" valor={c.creador.sede?.ciudad} />
              <Dato etiqueta="Fecha de ingreso" valor={fecha(c.creador.fecha_ingreso)} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
