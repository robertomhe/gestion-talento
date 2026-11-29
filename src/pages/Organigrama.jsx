import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Trash2, Pencil, ZoomIn, ZoomOut } from 'lucide-react'
import { supabase, q } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useDatos } from '../lib/useDatos'
import { Card, CardHeader, Encabezado, Tabs, Avatar, Cargando, Boton, Modal, Campo, Input, Select, Tabla, useAviso, Badge } from '../components/ui'
import { nombreCorto } from '../lib/format'

function Nodo({ persona, hijos, mapa, onAbrir }) {
  return (
    <div className="flex flex-col items-center">
      <button
        onClick={() => onAbrir(persona.id)}
        className="bg-white rounded-2xl border border-slate-200 shadow-suave px-4 py-3 w-52 text-center hover:border-marca-200 hover:shadow-md transition relative"
        style={{ borderTop: `3px solid ${persona.area?.color || '#cbd5e1'}` }}
      >
        <Avatar persona={persona} tam={44} className="mx-auto" />
        <p className="text-sm font-semibold text-tinta-900 mt-2 leading-tight">{nombreCorto(persona)}</p>
        <p className="text-xs text-tinta-500 leading-tight mt-0.5">{persona.puesto?.nombre}</p>
        <p className="text-[11px] text-tinta-300 mt-1">{persona.area?.nombre}</p>
        {hijos.length > 0 && (
          <span className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 text-[10px] bg-marca-500 text-white rounded-full px-1.5">{hijos.length}</span>
        )}
      </button>
      {hijos.length > 0 && (
        <>
          <div className="w-px h-6 bg-slate-300" />
          <div className="flex">
            {hijos.map((h, i) => (
              <div key={h.id} className="flex flex-col items-center relative px-3">
                {hijos.length > 1 && (
                  <div
                    className="absolute top-0 h-px bg-slate-300"
                    style={{ left: i === 0 ? '50%' : 0, right: i === hijos.length - 1 ? '50%' : 0 }}
                  />
                )}
                <div className="w-px h-6 bg-slate-300" />
                <Nodo persona={h} hijos={mapa[h.id] || []} mapa={mapa} onAbrir={onAbrir} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default function Organigrama() {
  const { esAdmin } = useAuth()
  const nav = useNavigate()
  const [tab, setTab] = useState('jerarquia')
  const [zoom, setZoom] = useState(1)

  const { data, cargando, recargar } = useDatos(async () => {
    const [personas, areas, puestos, sedes] = await Promise.all([
      q(supabase.from('colaboradores').select('id,nombres,apellidos,foto_url,jefe_id,area_id,puesto_id,sede_id, area:areas(nombre,color), puesto:puestos(nombre)').eq('estado', 'Activo').order('nombres')),
      q(supabase.from('areas').select('*, padre:areas!area_padre_id(nombre)').order('id')),
      q(supabase.from('puestos').select('*, area:areas(nombre)').order('area_id')),
      q(supabase.from('sedes').select('*').order('id')),
    ])
    return { personas, areas, puestos, sedes }
  }, [])

  if (cargando && !data) return <Cargando />
  const ids = new Set(data.personas.map((p) => p.id))
  const mapa = {}
  data.personas.forEach((p) => {
    if (p.jefe_id && ids.has(p.jefe_id)) (mapa[p.jefe_id] ||= []).push(p)
  })
  const raices = data.personas.filter((p) => !p.jefe_id || !ids.has(p.jefe_id))

  return (
    <div>
      <Encabezado titulo="Organigrama" subtitulo="Estructura de la organización por jefaturas, áreas, puestos y sedes" />
      <Tabs
        className="mb-5"
        activa={tab}
        onCambiar={setTab}
        tabs={[
          { id: 'jerarquia', label: 'Jerarquía' },
          { id: 'areas', label: 'Áreas', cuenta: data.areas.length },
          { id: 'puestos', label: 'Puestos', cuenta: data.puestos.length },
          { id: 'sedes', label: 'Sedes', cuenta: data.sedes.length },
        ]}
      />

      {tab === 'jerarquia' && (
        <Card className="relative">
          <div className="absolute right-3 top-3 z-10 flex gap-1">
            <button className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50" onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))}><ZoomOut className="w-4 h-4" /></button>
            <button className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50" onClick={() => setZoom((z) => Math.min(1.4, z + 0.1))}><ZoomIn className="w-4 h-4" /></button>
          </div>
          <div className="overflow-auto p-8">
            <div className="w-max mx-auto origin-top" style={{ transform: `scale(${zoom})` }}>
              <div className="flex gap-10">
                {raices.map((r) => (
                  <Nodo key={r.id} persona={r} hijos={mapa[r.id] || []} mapa={mapa} onAbrir={(id) => nav(`/personas/${id}`)} />
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}

      {tab === 'areas' && <Areas data={data} esAdmin={esAdmin} recargar={recargar} />}
      {tab === 'puestos' && <Catalogo tabla="puestos" titulo="Puestos" data={data} esAdmin={esAdmin} recargar={recargar}
        campos={[['nombre', 'Nombre'], ['area_id', 'Área', 'area'], ['nivel', 'Nivel', 'nivel'], ['descripcion', 'Descripción']]}
        columnas={[
          { titulo: 'Puesto', campo: 'nombre' },
          { titulo: 'Área', render: (p) => p.area?.nombre },
          { titulo: 'Nivel', render: (p) => <Badge>{p.nivel}</Badge> },
          { titulo: 'Personas', render: (p) => data.personas.filter((x) => x.puesto_id === p.id).length },
        ]} />}
      {tab === 'sedes' && <Catalogo tabla="sedes" titulo="Sedes" data={data} esAdmin={esAdmin} recargar={recargar}
        campos={[['nombre', 'Nombre'], ['ciudad', 'Ciudad'], ['direccion', 'Dirección']]}
        columnas={[
          { titulo: 'Sede', campo: 'nombre' },
          { titulo: 'Ciudad', campo: 'ciudad' },
          { titulo: 'Dirección', campo: 'direccion' },
          { titulo: 'Personas', render: (s) => data.personas.filter((x) => x.sede_id === s.id).length },
        ]} />}
    </div>
  )
}

function Areas({ data, esAdmin, recargar }) {
  const nav = useNavigate()
  return (
    <div className="space-y-5">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {data.areas.map((a) => {
          const miembros = data.personas.filter((p) => p.area_id === a.id)
          return (
            <Card key={a.id} className="p-5" style={{ borderTop: `4px solid ${a.color}` }}>
              <p className="font-semibold text-tinta-900">{a.nombre}</p>
              <p className="text-xs text-tinta-500 mt-0.5">{a.descripcion}</p>
              {a.padre && <p className="text-[11px] text-tinta-300 mt-1">Depende de: {a.padre.nombre}</p>}
              <div className="flex -space-x-2 mt-4">
                {miembros.map((m) => (
                  <button key={m.id} onClick={() => nav(`/personas/${m.id}`)} title={nombreCorto(m)}>
                    <Avatar persona={m} tam={32} className="ring-2 ring-white" />
                  </button>
                ))}
              </div>
              <p className="text-xs text-tinta-500 mt-2">{miembros.length} persona(s)</p>
            </Card>
          )
        })}
      </div>
      {esAdmin && (
        <Catalogo tabla="areas" titulo="Administrar áreas" data={data} esAdmin={esAdmin} recargar={recargar}
          campos={[['nombre', 'Nombre'], ['descripcion', 'Descripción'], ['area_padre_id', 'Depende de', 'area'], ['color', 'Color', 'color']]}
          columnas={[
            { titulo: 'Área', render: (a) => <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: a.color }} />{a.nombre}</span> },
            { titulo: 'Depende de', render: (a) => a.padre?.nombre || '—' },
          ]} />
      )}
    </div>
  )
}

function Catalogo({ tabla, titulo, data, esAdmin, recargar, campos, columnas }) {
  const avisar = useAviso()
  const [form, setForm] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const filas = data[tabla]

  async function guardar() {
    setGuardando(true)
    const datos = {}
    campos.forEach(([k]) => {
      let v = form[k]
      if (v === '' || v === undefined) v = null
      if (k.endsWith('_id') && v) v = Number(v)
      datos[k] = v
    })
    const { error } = form.id
      ? await supabase.from(tabla).update(datos).eq('id', form.id)
      : await supabase.from(tabla).insert(datos)
    setGuardando(false)
    if (error) return avisar(error.message, 'error')
    avisar('Guardado')
    setForm(null)
    recargar()
  }
  async function eliminar(f) {
    if (!confirm(`¿Eliminar "${f.nombre}"?`)) return
    const { error } = await supabase.from(tabla).delete().eq('id', f.id)
    if (error) return avisar('No se puede eliminar: está en uso', 'error')
    avisar('Eliminado')
    recargar()
  }

  return (
    <Card>
      <CardHeader titulo={titulo} accion={esAdmin && <Boton tam="sm" icono={Plus} onClick={() => setForm({ color: '#3b6cf6' })}>Agregar</Boton>} />
      <Tabla
        filas={filas}
        columnas={[
          ...columnas,
          ...(esAdmin
            ? [{ titulo: '', className: 'text-right', render: (f) => (
                <div className="flex justify-end gap-1">
                  <button className="p-1.5 rounded-lg hover:bg-slate-100" onClick={() => setForm({ ...f })}><Pencil className="w-4 h-4 text-tinta-500" /></button>
                  <button className="p-1.5 rounded-lg hover:bg-red-50" onClick={() => eliminar(f)}><Trash2 className="w-4 h-4 text-red-500" /></button>
                </div>
              ) }]
            : []),
        ]}
      />
      <Modal abierto={!!form} onCerrar={() => setForm(null)} titulo={form?.id ? 'Editar' : 'Agregar'} pie={<Boton onClick={guardar} cargando={guardando}>Guardar</Boton>}>
        {form && (
          <div className="space-y-4">
            {campos.map(([k, l, tipo]) => (
              <Campo key={k} etiqueta={l}>
                {tipo === 'area' ? (
                  <Select value={form[k] ?? ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })}>
                    <option value="">—</option>
                    {data.areas.filter((a) => a.id !== form.id || tabla !== 'areas').map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                  </Select>
                ) : tipo === 'nivel' ? (
                  <Select value={form[k] ?? 'Analista'} onChange={(e) => setForm({ ...form, [k]: e.target.value })}>
                    {['Gerencia', 'Jefatura', 'Analista', 'Técnico', 'Asistente', 'Practicante'].map((n) => <option key={n}>{n}</option>)}
                  </Select>
                ) : tipo === 'color' ? (
                  <input type="color" value={form[k] ?? '#3b6cf6'} onChange={(e) => setForm({ ...form, [k]: e.target.value })} className="h-10 w-20 rounded-lg border border-slate-200" />
                ) : (
                  <Input value={form[k] ?? ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                )}
              </Campo>
            ))}
          </div>
        )}
      </Modal>
    </Card>
  )
}
