import { useEffect, useState } from 'react'
import { Plus, FileText, Search, Download, CheckCircle2, Pencil, Trash2, Eye, ScrollText, ShieldCheck, ListChecks, FileSpreadsheet, Megaphone, File } from 'lucide-react'
import { supabase, q, urlFirmada } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useDatos } from '../lib/useDatos'
import { Card, Encabezado, Boton, Cargando, Badge, Modal, Campo, Input, Select, Textarea, useAviso, Vacio, Avatar, Progreso } from '../components/ui'
import { fecha, fechaHora, nombreCorto, hoyISO } from '../lib/format'

const CATS = ['Reglamento', 'Política', 'Procedimiento', 'Formato', 'Comunicado', 'Otro']
const ICONO = { Reglamento: ScrollText, Política: ShieldCheck, Procedimiento: ListChecks, Formato: FileSpreadsheet, Comunicado: Megaphone, Otro: File }
const COLOR = { Reglamento: '#6d5dfc', Política: '#22a06b', Procedimiento: '#0ea5e9', Formato: '#f59e0b', Comunicado: '#e5484d', Otro: '#64748b' }

export default function Documentos() {
  const { yo, esAdmin } = useAuth()
  const avisar = useAviso()
  const [cat, setCat] = useState('')
  const [texto, setTexto] = useState('')
  const [ver, setVer] = useState(null)
  const [editar, setEditar] = useState(null)

  const { data, cargando, recargar } = useDatos(async () => {
    const [docs, lecturas, personas] = await Promise.all([
      q(supabase.from('documentos').select('*').order('categoria').order('titulo')),
      q(supabase.from('documento_lecturas').select('*')),
      esAdmin ? q(supabase.from('colaboradores').select('id,nombres,apellidos,foto_url').eq('estado', 'Activo')) : [],
    ])
    return { docs, lecturas, personas }
  }, [esAdmin])

  if (cargando && !data) return <Cargando />
  const leido = (d) => data.lecturas.some((l) => l.documento_id === d.id && l.colaborador_id === yo.id)
  const filtrados = data.docs.filter((d) => (!cat || d.categoria === cat) && (!texto || `${d.titulo} ${d.descripcion}`.toLowerCase().includes(texto.toLowerCase())))
  const pendientes = data.docs.filter((d) => d.requiere_confirmacion && d.publicado && !leido(d)).length

  async function confirmar(d) {
    const { error } = await supabase.from('documento_lecturas').insert({ documento_id: d.id, colaborador_id: yo.id })
    if (error) return avisar(error.message, 'error')
    avisar('Lectura confirmada. ¡Gracias!')
    recargar()
  }

  return (
    <div>
      <Encabezado
        titulo="Documentos"
        subtitulo="Reglamentos, políticas, procedimientos y formatos de la empresa"
        acciones={esAdmin && <Boton icono={Plus} onClick={() => setEditar({ categoria: 'Política', version: '1.0', fecha_vigencia: hoyISO(), publicado: true, requiere_confirmacion: false })}>Nuevo documento</Boton>}
      />
      {pendientes > 0 && (
        <div className="rounded-xl bg-amber-50 text-amber-800 text-sm px-4 py-3 mb-5">
          Tienes <b>{pendientes}</b> documento(s) que requieren tu confirmación de lectura.
        </div>
      )}
      <div className="flex flex-col lg:flex-row gap-5">
        <div className="lg:w-56 shrink-0 space-y-1">
          {['', ...CATS].map((c) => {
            const Ic = ICONO[c] || FileText
            const n = c ? data.docs.filter((d) => d.categoria === c).length : data.docs.length
            return (
              <button key={c} onClick={() => setCat(c)} className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm ${cat === c ? 'bg-white shadow-suave border border-slate-200 font-medium' : 'text-tinta-700 hover:bg-white'}`}>
                <Ic className="w-4 h-4" style={{ color: COLOR[c] || '#3b6cf6' }} />
                <span className="flex-1 text-left">{c || 'Todos'}</span>
                <span className="text-xs text-tinta-500">{n}</span>
              </button>
            )
          })}
        </div>
        <div className="flex-1 min-w-0">
          <div className="relative mb-4">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-tinta-300" />
            <Input className="pl-9" placeholder="Buscar documento" value={texto} onChange={(e) => setTexto(e.target.value)} />
          </div>
          {filtrados.length === 0 ? (
            <Card><Vacio icono={FileText} titulo="No hay documentos" /></Card>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {filtrados.map((d) => {
                const Ic = ICONO[d.categoria]
                const lecturasDoc = data.lecturas.filter((l) => l.documento_id === d.id).length
                return (
                  <Card key={d.id} className="p-5 flex flex-col">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: COLOR[d.categoria] + '18' }}>
                        <Ic className="w-5 h-5" style={{ color: COLOR[d.categoria] }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-tinta-900 leading-snug">{d.titulo}</p>
                        <p className="text-xs text-tinta-500 mt-0.5">{d.categoria} · v{d.version} · Vigente desde {fecha(d.fecha_vigencia)}</p>
                      </div>
                      {!d.publicado && <Badge color="amarillo">Borrador</Badge>}
                    </div>
                    <p className="text-sm text-tinta-500 mt-3 flex-1">{d.descripcion}</p>
                    {esAdmin && d.requiere_confirmacion && (
                      <div className="mt-3">
                        <p className="text-xs text-tinta-500 mb-1">Confirmaron lectura: {lecturasDoc}/{data.personas.length}</p>
                        <Progreso valor={(lecturasDoc / Math.max(1, data.personas.length)) * 100} color="#22a06b" />
                      </div>
                    )}
                    <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-100">
                      <Boton tam="sm" variante="suave" icono={Eye} onClick={() => setVer(d)}>Ver</Boton>
                      {d.requiere_confirmacion && (leido(d) ? (
                        <span className="text-xs text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Leído</span>
                      ) : <Badge color="amarillo">Pendiente de lectura</Badge>)}
                      <div className="flex-1" />
                      {esAdmin && <button onClick={() => setEditar({ ...d })} className="p-1.5 rounded-lg hover:bg-slate-100"><Pencil className="w-4 h-4 text-tinta-500" /></button>}
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </div>
      </div>
      <VerDocumento doc={ver} onCerrar={() => setVer(null)} leido={ver && leido(ver)} onConfirmar={confirmar} esAdmin={esAdmin} lecturas={data.lecturas} personas={data.personas} />
      <EditarDocumento doc={editar} onCerrar={() => setEditar(null)} onGuardado={recargar} />
    </div>
  )
}

function VerDocumento({ doc, onCerrar, leido, onConfirmar, esAdmin, lecturas, personas }) {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    setUrl(null)
    if (doc?.archivo_path) urlFirmada('documentos', doc.archivo_path).then(setUrl)
  }, [doc])
  if (!doc) return null
  const leyeron = lecturas.filter((l) => l.documento_id === doc.id)
  const faltan = personas.filter((p) => !leyeron.some((l) => l.colaborador_id === p.id))
  return (
    <Modal abierto onCerrar={onCerrar} titulo={doc.titulo} ancho="max-w-3xl"
      pie={doc.requiere_confirmacion && !leido ? <Boton variante="verde" icono={CheckCircle2} onClick={() => { onConfirmar(doc); onCerrar() }}>He leído y acepto este documento</Boton> : null}>
      <p className="text-xs text-tinta-500 mb-4">{doc.categoria} · Versión {doc.version} · Vigente desde {fecha(doc.fecha_vigencia)}</p>
      {doc.contenido && <div className="texto-doc text-sm text-tinta-700 bg-slate-50 rounded-xl p-5 max-h-[50vh] overflow-y-auto">{doc.contenido}</div>}
      {doc.archivo_path && (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200 p-3">
          <FileText className="w-5 h-5 text-marca-600" />
          <span className="flex-1 text-sm truncate">{doc.archivo_nombre || 'Archivo adjunto'}</span>
          {url && <a href={url} target="_blank" rel="noreferrer"><Boton tam="sm" variante="suave" icono={Download}>Descargar</Boton></a>}
        </div>
      )}
      {leido && <p className="mt-4 text-sm text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Ya confirmaste la lectura de este documento.</p>}
      {esAdmin && doc.requiere_confirmacion && (
        <div className="mt-6 grid sm:grid-cols-2 gap-4">
          <div>
            <p className="text-sm font-medium mb-2">Confirmaron ({leyeron.length})</p>
            {leyeron.map((l) => {
              const p = personas.find((x) => x.id === l.colaborador_id)
              return p && <p key={l.colaborador_id} className="text-xs text-tinta-500 flex items-center gap-2 py-0.5"><Avatar persona={p} tam={20} /> {nombreCorto(p)} · {fechaHora(l.fecha)}</p>
            })}
          </div>
          <div>
            <p className="text-sm font-medium mb-2">Pendientes ({faltan.length})</p>
            {faltan.map((p) => <p key={p.id} className="text-xs text-tinta-500 flex items-center gap-2 py-0.5"><Avatar persona={p} tam={20} /> {nombreCorto(p)}</p>)}
          </div>
        </div>
      )}
    </Modal>
  )
}

function EditarDocumento({ doc, onCerrar, onGuardado }) {
  const avisar = useAviso()
  const [f, setF] = useState(null)
  const [archivo, setArchivo] = useState(null)
  const [guardando, setGuardando] = useState(false)
  useEffect(() => { setF(doc ? { ...doc } : null); setArchivo(null) }, [doc])
  if (!doc || !f) return null

  async function guardar() {
    if (!f.titulo) return avisar('Escribe un título', 'error')
    setGuardando(true)
    const datos = {
      titulo: f.titulo, categoria: f.categoria, descripcion: f.descripcion || null, contenido: f.contenido || null, version: f.version,
      fecha_vigencia: f.fecha_vigencia || null, requiere_confirmacion: !!f.requiere_confirmacion, publicado: !!f.publicado,
      archivo_path: f.archivo_path || null, archivo_nombre: f.archivo_nombre || null,
    }
    if (archivo) {
      const ruta = `${Date.now()}-${archivo.name.replace(/[^\w.-]/g, '_')}`
      const { error } = await supabase.storage.from('documentos').upload(ruta, archivo)
      if (error) { setGuardando(false); return avisar(error.message, 'error') }
      datos.archivo_path = ruta
      datos.archivo_nombre = archivo.name
    }
    const { error } = f.id ? await supabase.from('documentos').update(datos).eq('id', f.id) : await supabase.from('documentos').insert(datos)
    setGuardando(false)
    if (error) return avisar(error.message, 'error')
    avisar('Documento guardado')
    onGuardado()
    onCerrar()
  }
  async function eliminar() {
    if (!confirm('¿Eliminar este documento?')) return
    if (f.archivo_path) await supabase.storage.from('documentos').remove([f.archivo_path])
    await supabase.from('documentos').delete().eq('id', f.id)
    onGuardado()
    onCerrar()
  }

  return (
    <Modal abierto onCerrar={onCerrar} titulo={f.id ? 'Editar documento' : 'Nuevo documento'} ancho="max-w-2xl"
      pie={<>{f.id && <Boton variante="secundario" icono={Trash2} onClick={eliminar}>Eliminar</Boton>}<Boton onClick={guardar} cargando={guardando}>Guardar</Boton></>}>
      <div className="grid sm:grid-cols-3 gap-4">
        <Campo etiqueta="Título" className="sm:col-span-3"><Input value={f.titulo || ''} onChange={(e) => setF({ ...f, titulo: e.target.value })} /></Campo>
        <Campo etiqueta="Categoría">
          <Select value={f.categoria} onChange={(e) => setF({ ...f, categoria: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</Select>
        </Campo>
        <Campo etiqueta="Versión"><Input value={f.version || ''} onChange={(e) => setF({ ...f, version: e.target.value })} /></Campo>
        <Campo etiqueta="Vigente desde"><Input type="date" value={f.fecha_vigencia || ''} onChange={(e) => setF({ ...f, fecha_vigencia: e.target.value })} /></Campo>
        <Campo etiqueta="Descripción breve" className="sm:col-span-3"><Input value={f.descripcion || ''} onChange={(e) => setF({ ...f, descripcion: e.target.value })} /></Campo>
        <Campo etiqueta="Contenido (opcional si adjuntas archivo)" className="sm:col-span-3"><Textarea className="min-h-[160px]" value={f.contenido || ''} onChange={(e) => setF({ ...f, contenido: e.target.value })} /></Campo>
        <Campo etiqueta="Archivo adjunto (PDF, Word...)" className="sm:col-span-3" ayuda={f.archivo_nombre ? `Actual: ${f.archivo_nombre}` : null}>
          <input type="file" onChange={(e) => setArchivo(e.target.files?.[0] || null)} className="text-sm" />
        </Campo>
        <label className="flex items-center gap-2 text-sm sm:col-span-3"><input type="checkbox" checked={!!f.requiere_confirmacion} onChange={(e) => setF({ ...f, requiere_confirmacion: e.target.checked })} /> Requiere que cada colaborador confirme su lectura</label>
        <label className="flex items-center gap-2 text-sm sm:col-span-3"><input type="checkbox" checked={!!f.publicado} onChange={(e) => setF({ ...f, publicado: e.target.checked })} /> Publicado</label>
      </div>
    </Modal>
  )
}
