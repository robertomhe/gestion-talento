import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, GraduationCap, Clock, Award, Users } from 'lucide-react'
import { supabase, q } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useDatos } from '../lib/useDatos'
import { Card, CardHeader, Encabezado, Tabs, Tabla, Estado, Boton, Cargando, Badge, Progreso, Indicador, Vacio } from '../components/ui'
import { FormCurso } from './Curso'

export default function Capacitaciones() {
  const { yo, esAdmin } = useAuth()
  const nav = useNavigate()
  const [tab, setTab] = useState('catalogo')
  const [nuevo, setNuevo] = useState(false)
  const [filtro, setFiltro] = useState('')

  const { data, cargando, recargar } = useDatos(async () => {
    const [cursos, insc, personas] = await Promise.all([
      q(supabase.from('cursos').select('*, curso_materiales(id), curso_preguntas(id)').order('id')),
      q(supabase.from('inscripciones').select('*, colaborador:colaboradores(nombres,apellidos)')),
      esAdmin ? q(supabase.from('colaboradores').select('id').eq('estado', 'Activo')) : [],
    ])
    return { cursos, insc, mias: insc.filter((i) => i.colaborador_id === yo.id), totalPersonas: personas.length }
  }, [yo.id, esAdmin])

  if (cargando && !data) return <Cargando />
  const miInsc = (c) => data.mias.find((i) => i.curso_id === c.id)
  const categorias = [...new Set(data.cursos.map((c) => c.categoria))]
  const visibles = data.cursos.filter((c) => (esAdmin || c.publicado) && (!filtro || c.categoria === filtro))
  const aprobados = data.insc.filter((i) => i.estado === 'Aprobado')
  const horas = aprobados.reduce((s, i) => s + Number(data.cursos.find((c) => c.id === i.curso_id)?.horas || 0), 0)

  const TarjetaCurso = ({ c }) => {
    const i = miInsc(c)
    const avance = i ? (i.estado === 'Aprobado' ? 100 : Math.round((i.materiales_vistos.length / Math.max(1, c.curso_materiales.length)) * 90)) : 0
    return (
      <Card className="overflow-hidden cursor-pointer hover:shadow-md hover:border-marca-200 transition flex flex-col" onClick={() => nav(`/capacitaciones/${c.id}`)}>
        <div className="h-24 relative" style={{ background: `linear-gradient(135deg, ${c.imagen_color}, ${c.imagen_color}aa)` }}>
          <GraduationCap className="w-10 h-10 text-white/80 absolute left-5 bottom-4" />
          <div className="absolute right-3 top-3 flex gap-1">
            {c.obligatorio && <span className="text-[10px] font-semibold bg-white/90 text-tinta-900 rounded px-1.5 py-0.5">OBLIGATORIO</span>}
            {!c.publicado && <span className="text-[10px] font-semibold bg-tinta-900/70 text-white rounded px-1.5 py-0.5">BORRADOR</span>}
          </div>
        </div>
        <div className="p-5 flex-1 flex flex-col">
          <Badge color="azul" className="w-fit">{c.categoria}</Badge>
          <p className="font-semibold text-tinta-900 mt-2">{c.titulo}</p>
          <p className="text-sm text-tinta-500 mt-1 line-clamp-2 flex-1">{c.descripcion}</p>
          <div className="flex items-center gap-3 text-xs text-tinta-500 mt-3">
            <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{c.horas} h</span>
            <span>{c.curso_materiales.length} materiales</span>
            <span>{c.curso_preguntas.length} preguntas</span>
          </div>
          {i ? (
            <div className="mt-3">
              <div className="flex justify-between items-center text-xs mb-1"><Estado valor={i.estado} /><span>{avance}%</span></div>
              <Progreso valor={avance} color={i.estado === 'Aprobado' ? '#22a06b' : '#3b6cf6'} />
            </div>
          ) : <p className="text-xs text-marca-600 font-medium mt-3">Ver curso →</p>}
        </div>
      </Card>
    )
  }

  return (
    <div>
      <Encabezado
        titulo="Capacitaciones"
        subtitulo="Cursos con materiales, evaluación y certificado"
        acciones={esAdmin && <Boton icono={Plus} onClick={() => setNuevo(true)}>Nuevo curso</Boton>}
      />
      <Tabs className="mb-5" activa={tab} onCambiar={setTab} tabs={[
        { id: 'catalogo', label: 'Catálogo', cuenta: visibles.length },
        { id: 'mios', label: 'Mis cursos', cuenta: data.mias.length },
        ...(esAdmin ? [{ id: 'gestion', label: 'Seguimiento' }] : []),
      ]} />

      {tab === 'catalogo' && (
        <>
          <div className="flex flex-wrap gap-2 mb-4">
            {['', ...categorias].map((c) => (
              <button key={c} onClick={() => setFiltro(c)} className={`px-3 py-1.5 rounded-full text-sm ${filtro === c ? 'bg-marca-500 text-white' : 'bg-white border border-slate-200 text-tinta-700'}`}>
                {c || 'Todos'}
              </button>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {visibles.map((c) => <TarjetaCurso key={c.id} c={c} />)}
          </div>
        </>
      )}

      {tab === 'mios' && (
        data.mias.length === 0 ? (
          <Card><Vacio icono={GraduationCap} titulo="Aún no estás inscrito en cursos" texto="Explora el catálogo e inscríbete." /></Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {data.cursos.filter((c) => miInsc(c)).map((c) => <TarjetaCurso key={c.id} c={c} />)}
          </div>
        )
      )}

      {tab === 'gestion' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Indicador etiqueta="Cursos" valor={data.cursos.length} icono={GraduationCap} />
            <Indicador etiqueta="Inscripciones" valor={data.insc.length} icono={Users} color="#0ea5e9" />
            <Indicador etiqueta="Certificados emitidos" valor={aprobados.length} icono={Award} color="#22a06b" />
            <Indicador etiqueta="Horas de capacitación" valor={horas} icono={Clock} color="#f59e0b" />
          </div>
          <Card>
            <CardHeader titulo="Avance por curso" />
            <Tabla
              onFila={(c) => nav(`/capacitaciones/${c.id}`)}
              filas={data.cursos}
              columnas={[
                { titulo: 'Curso', render: (c) => <div><p className="font-medium">{c.titulo}</p><p className="text-xs text-tinta-500">{c.categoria}{c.obligatorio ? ' · Obligatorio' : ''}</p></div> },
                { titulo: 'Inscritos', render: (c) => data.insc.filter((i) => i.curso_id === c.id).length },
                { titulo: 'Aprobados', render: (c) => data.insc.filter((i) => i.curso_id === c.id && i.estado === 'Aprobado').length },
                { titulo: 'Cobertura', render: (c) => {
                  const pct = Math.round((data.insc.filter((i) => i.curso_id === c.id && i.estado === 'Aprobado').length / Math.max(1, data.totalPersonas)) * 100)
                  return <div className="w-32"><p className="text-xs mb-1">{pct}% del personal</p><Progreso valor={pct} color="#22a06b" /></div>
                } },
                { titulo: 'Estado', render: (c) => <Badge color={c.publicado ? 'verde' : 'amarillo'}>{c.publicado ? 'Publicado' : 'Borrador'}</Badge> },
              ]}
            />
          </Card>
        </div>
      )}
      <FormCurso abierto={nuevo} onCerrar={() => setNuevo(false)} onGuardado={(id) => { recargar(); nav(`/capacitaciones/${id}`) }} />
    </div>
  )
}
