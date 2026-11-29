import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Search, LayoutGrid, List, Users, Mail, Phone } from 'lucide-react'
import { supabase, q } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useDatos } from '../lib/useDatos'
import { Card, Boton, Encabezado, Input, Select, Avatar, Estado, Tabla, Cargando, Vacio } from '../components/ui'
import FormColaborador from '../components/FormColaborador'
import { fecha, nombreCompleto, ROLES } from '../lib/format'

export default function Personas() {
  const { esAdmin } = useAuth()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [texto, setTexto] = useState(params.get('q') || '')
  const [area, setArea] = useState('')
  const [sede, setSede] = useState('')
  const [estado, setEstado] = useState('Activo')
  const [vista, setVista] = useState('tarjetas')
  const [nuevo, setNuevo] = useState(false)

  const { data, cargando, recargar } = useDatos(async () => {
    const [personas, areas, sedes] = await Promise.all([
      q(supabase.from('colaboradores').select('*, area:areas(nombre,color), puesto:puestos(nombre), sede:sedes(nombre,ciudad), jefe:colaboradores!jefe_id(nombres,apellidos)').order('nombres')),
      q(supabase.from('areas').select('*').order('nombre')),
      q(supabase.from('sedes').select('*').order('nombre')),
    ])
    return { personas, areas, sedes }
  }, [])

  const filtradas = useMemo(() => {
    if (!data) return []
    const t = texto.toLowerCase()
    return data.personas.filter(
      (p) =>
        (!t || `${p.nombres} ${p.apellidos} ${p.puesto?.nombre} ${p.numero_documento} ${p.email}`.toLowerCase().includes(t)) &&
        (!area || String(p.area_id) === area) &&
        (!sede || String(p.sede_id) === sede) &&
        (!estado || p.estado === estado)
    )
  }, [data, texto, area, sede, estado])

  if (cargando && !data) return <Cargando />

  return (
    <div>
      <Encabezado
        titulo="Colaboradores"
        subtitulo={`${filtradas.length} de ${data.personas.length} personas`}
        acciones={esAdmin && <Boton icono={Plus} onClick={() => setNuevo(true)}>Nuevo colaborador</Boton>}
      />
      <Card className="p-3 mb-5 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-tinta-300" />
          <Input className="pl-9" placeholder="Buscar por nombre, puesto, DNI o correo" value={texto} onChange={(e) => setTexto(e.target.value)} />
        </div>
        <Select className="md:w-48" value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="">Todas las áreas</option>
          {data.areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
        </Select>
        <Select className="md:w-44" value={sede} onChange={(e) => setSede(e.target.value)}>
          <option value="">Todas las sedes</option>
          {data.sedes.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
        </Select>
        <Select className="md:w-36" value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">Todos</option><option>Activo</option><option>Suspendido</option><option>Cesado</option>
        </Select>
        <div className="flex rounded-xl border border-slate-200 overflow-hidden shrink-0">
          <button className={`px-3 ${vista === 'tarjetas' ? 'bg-marca-50 text-marca-700' : 'text-tinta-500'}`} onClick={() => setVista('tarjetas')}><LayoutGrid className="w-4 h-4" /></button>
          <button className={`px-3 ${vista === 'lista' ? 'bg-marca-50 text-marca-700' : 'text-tinta-500'}`} onClick={() => setVista('lista')}><List className="w-4 h-4" /></button>
        </div>
      </Card>

      {filtradas.length === 0 ? (
        <Card><Vacio icono={Users} titulo="Sin resultados" texto="Prueba con otros filtros." /></Card>
      ) : vista === 'tarjetas' ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtradas.map((p) => (
            <Card key={p.id} className="p-5 cursor-pointer hover:border-marca-200 hover:shadow-md transition" onClick={() => nav(`/personas/${p.id}`)}>
              <div className="flex flex-col items-center text-center">
                <Avatar persona={p} tam={64} />
                <p className="font-semibold text-tinta-900 mt-3">{nombreCompleto(p)}</p>
                <p className="text-sm text-tinta-500">{p.puesto?.nombre || 'Sin puesto'}</p>
                <div className="flex items-center gap-1.5 mt-2">
                  <span className="w-2 h-2 rounded-full" style={{ background: p.area?.color || '#ccc' }} />
                  <span className="text-xs text-tinta-500">{p.area?.nombre} · {p.sede?.ciudad}</span>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-slate-100 space-y-1.5 text-xs text-tinta-500">
                <p className="flex items-center gap-2 truncate"><Mail className="w-3.5 h-3.5 shrink-0" /> {p.email || '—'}</p>
                <p className="flex items-center gap-2"><Phone className="w-3.5 h-3.5" /> {p.telefono || '—'}</p>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <Tabla
            onFila={(p) => nav(`/personas/${p.id}`)}
            filas={filtradas}
            columnas={[
              { titulo: 'Colaborador', render: (p) => (
                <div className="flex items-center gap-3">
                  <Avatar persona={p} tam={32} />
                  <div><p className="font-medium">{nombreCompleto(p)}</p><p className="text-xs text-tinta-500">{p.codigo}</p></div>
                </div>
              )},
              { titulo: 'Puesto', render: (p) => p.puesto?.nombre },
              { titulo: 'Área', render: (p) => p.area?.nombre },
              { titulo: 'Sede', render: (p) => p.sede?.nombre },
              { titulo: 'Jefe', render: (p) => (p.jefe ? `${p.jefe.nombres.split(' ')[0]} ${p.jefe.apellidos.split(' ')[0]}` : '—') },
              { titulo: 'Ingreso', render: (p) => fecha(p.fecha_ingreso) },
              { titulo: 'Rol', render: (p) => ROLES[p.rol] },
              { titulo: 'Estado', render: (p) => <Estado valor={p.estado} /> },
            ]}
          />
        </Card>
      )}
      <FormColaborador abierto={nuevo} onCerrar={() => setNuevo(false)} onGuardado={(id) => { recargar(); nav(`/personas/${id}`) }} />
    </div>
  )
}
