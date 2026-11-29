import { useState } from 'react'
import { LogIn, LogOut, Pencil } from 'lucide-react'
import { supabase, q } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useDatos } from '../lib/useDatos'
import { subordinados } from '../lib/equipo'
import { Card, CardHeader, Encabezado, Tabs, Tabla, Estado, Avatar, Boton, Cargando, Input, Modal, Campo, Select, useAviso, Indicador } from '../components/ui'
import { fecha, hora, hoyISO, nombreCorto, MESES } from '../lib/format'

export default function Asistencia() {
  const { yo, esAdmin, esJefe } = useAuth()
  const avisar = useAviso()
  const [tab, setTab] = useState('mia')
  const [dia, setDia] = useState(hoyISO())
  const [mes, setMes] = useState(hoyISO().slice(0, 7))
  const [editar, setEditar] = useState(null)
  const [marcando, setMarcando] = useState(false)

  const { data, cargando, recargar } = useDatos(async () => {
    const inicio = `${mes}-01`
    const [a, m] = mes.split('-').map(Number)
    const fin = new Date(a, m, 0)
    const finISO = `${mes}-${String(fin.getDate()).padStart(2, '0')}`
    const [mias, personas, delDia, delMes] = await Promise.all([
      q(supabase.from('asistencias').select('*').eq('colaborador_id', yo.id).gte('fecha', inicio).lte('fecha', finISO).order('fecha', { ascending: false })),
      q(supabase.from('colaboradores').select('id,nombres,apellidos,foto_url,jefe_id,puesto:puestos(nombre)').eq('estado', 'Activo').order('nombres')),
      esJefe ? q(supabase.from('asistencias').select('*').eq('fecha', dia)) : [],
      esJefe ? q(supabase.from('asistencias').select('colaborador_id,estado').gte('fecha', inicio).lte('fecha', finISO)) : [],
    ])
    const eq = subordinados(personas, yo.id)
    const visibles = esAdmin ? personas : personas.filter((p) => eq.has(p.id))
    const hoyMio = mias.find((x) => x.fecha === hoyISO()) || (await q(supabase.from('asistencias').select('*').eq('colaborador_id', yo.id).eq('fecha', hoyISO()).maybeSingle()))
    return { mias, visibles, delDia, delMes, hoyMio }
  }, [yo.id, dia, mes, esAdmin, esJefe])

  async function marcar() {
    setMarcando(true)
    const { data: r, error } = await supabase.rpc('marcar_asistencia')
    setMarcando(false)
    if (error) return avisar(error.message, 'error')
    avisar(r === 'entrada' ? 'Entrada registrada' : r === 'salida' ? 'Salida registrada' : 'Ya completaste tu jornada de hoy')
    recargar()
  }

  async function guardarEdicion() {
    const reg = { ...editar }
    const datos = {
      colaborador_id: reg.colaborador_id,
      fecha: reg.fecha,
      hora_entrada: reg.hora_entrada || null,
      hora_salida: reg.hora_salida || null,
      estado: reg.estado,
      observacion: reg.observacion || null,
    }
    const { error } = await supabase.from('asistencias').upsert(datos, { onConflict: 'colaborador_id,fecha' })
    if (error) return avisar(error.message, 'error')
    avisar('Registro guardado')
    setEditar(null)
    recargar()
  }

  if (cargando && !data) return <Cargando />
  const puntuales = data.mias.filter((a) => a.estado === 'Puntual').length
  const tardanzas = data.mias.filter((a) => a.estado === 'Tardanza').length

  return (
    <div>
      <Encabezado
        titulo="Asistencia"
        subtitulo="Registro de entradas y salidas. Horario: 9:00 a. m. con 10 minutos de tolerancia."
        acciones={
          <Boton onClick={marcar} cargando={marcando} disabled={data.hoyMio?.hora_salida} icono={data.hoyMio ? LogOut : LogIn}>
            {data.hoyMio?.hora_salida ? 'Jornada completa' : data.hoyMio ? 'Marcar salida' : 'Marcar entrada'}
          </Boton>
        }
      />
      {esJefe && (
        <Tabs className="mb-5" activa={tab} onCambiar={setTab} tabs={[
          { id: 'mia', label: 'Mi asistencia' },
          { id: 'equipo', label: esAdmin ? 'Todos por día' : 'Mi equipo por día' },
          { id: 'resumen', label: 'Resumen del mes' },
        ]} />
      )}

      {tab === 'mia' && (
        <div className="space-y-5">
          <div className="flex items-center gap-2">
            <span className="text-sm text-tinta-500">Mes:</span>
            <Input type="month" value={mes} onChange={(e) => setMes(e.target.value)} className="w-44" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <Indicador etiqueta="Días registrados" valor={data.mias.length} />
            <Indicador etiqueta="Puntual" valor={puntuales} color="#22a06b" />
            <Indicador etiqueta="Tardanzas" valor={tardanzas} color="#f59e0b" />
          </div>
          <Card>
            <Tabla
              filas={data.mias}
              vacio="Sin registros en este mes"
              columnas={[
                { titulo: 'Fecha', render: (a) => fecha(a.fecha) },
                { titulo: 'Día', render: (a) => new Date(a.fecha + 'T12:00').toLocaleDateString('es-PE', { weekday: 'long' }) },
                { titulo: 'Entrada', render: (a) => hora(a.hora_entrada) },
                { titulo: 'Salida', render: (a) => hora(a.hora_salida) },
                { titulo: 'Estado', render: (a) => <Estado valor={a.estado} /> },
                { titulo: 'Observación', render: (a) => <span className="text-tinta-500">{a.observacion}</span> },
              ]}
            />
          </Card>
        </div>
      )}

      {tab === 'equipo' && (
        <Card>
          <CardHeader titulo={`Asistencia del ${fecha(dia)}`} accion={<Input type="date" value={dia} onChange={(e) => setDia(e.target.value)} className="w-44" />} />
          <Tabla
            filas={data.visibles.map((p) => ({ ...p, reg: data.delDia.find((a) => a.colaborador_id === p.id) }))}
            columnas={[
              { titulo: 'Colaborador', render: (p) => <div className="flex items-center gap-2"><Avatar persona={p} tam={30} /><div><p>{nombreCorto(p)}</p><p className="text-xs text-tinta-500">{p.puesto?.nombre}</p></div></div> },
              { titulo: 'Entrada', render: (p) => hora(p.reg?.hora_entrada) },
              { titulo: 'Salida', render: (p) => hora(p.reg?.hora_salida) },
              { titulo: 'Estado', render: (p) => (p.reg ? <Estado valor={p.reg.estado} /> : <span className="text-xs text-tinta-300">Sin registro</span>) },
              { titulo: 'Observación', render: (p) => <span className="text-tinta-500">{p.reg?.observacion}</span> },
              ...(esAdmin ? [{ titulo: '', render: (p) => (
                <button className="p-1.5 rounded-lg hover:bg-slate-100" onClick={() => setEditar(p.reg ? { ...p.reg, nombre: nombreCorto(p) } : { colaborador_id: p.id, fecha: dia, estado: 'Falta', nombre: nombreCorto(p) })}>
                  <Pencil className="w-4 h-4 text-tinta-500" />
                </button>
              ) }] : []),
            ]}
          />
        </Card>
      )}

      {tab === 'resumen' && (
        <Card>
          <CardHeader titulo={`Resumen de ${MESES[Number(mes.slice(5)) - 1]} ${mes.slice(0, 4)}`} accion={<Input type="month" value={mes} onChange={(e) => setMes(e.target.value)} className="w-44" />} />
          <Tabla
            filas={data.visibles.map((p) => {
              const regs = data.delMes.filter((a) => a.colaborador_id === p.id)
              const c = (e) => regs.filter((r) => r.estado === e).length
              return { ...p, total: regs.length, puntual: c('Puntual'), tardanza: c('Tardanza'), falta: c('Falta'), just: c('Justificada') }
            })}
            columnas={[
              { titulo: 'Colaborador', render: (p) => <div className="flex items-center gap-2"><Avatar persona={p} tam={30} />{nombreCorto(p)}</div> },
              { titulo: 'Días', campo: 'total' },
              { titulo: 'Puntual', campo: 'puntual' },
              { titulo: 'Tardanzas', render: (p) => <span className={p.tardanza ? 'text-amber-600 font-medium' : ''}>{p.tardanza}</span> },
              { titulo: 'Faltas', render: (p) => <span className={p.falta ? 'text-red-600 font-medium' : ''}>{p.falta}</span> },
              { titulo: 'Justificadas', campo: 'just' },
              { titulo: 'Puntualidad', render: (p) => (p.total ? `${Math.round((p.puntual / p.total) * 100)}%` : '—') },
            ]}
          />
        </Card>
      )}

      <Modal abierto={!!editar} onCerrar={() => setEditar(null)} titulo={`Editar asistencia · ${editar?.nombre || ''}`} pie={<Boton onClick={guardarEdicion}>Guardar</Boton>}>
        {editar && (
          <div className="grid grid-cols-2 gap-4">
            <Campo etiqueta="Fecha" className="col-span-2"><Input type="date" value={editar.fecha} onChange={(e) => setEditar({ ...editar, fecha: e.target.value })} /></Campo>
            <Campo etiqueta="Entrada"><Input type="time" value={editar.hora_entrada?.slice(0, 5) || ''} onChange={(e) => setEditar({ ...editar, hora_entrada: e.target.value })} /></Campo>
            <Campo etiqueta="Salida"><Input type="time" value={editar.hora_salida?.slice(0, 5) || ''} onChange={(e) => setEditar({ ...editar, hora_salida: e.target.value })} /></Campo>
            <Campo etiqueta="Estado" className="col-span-2">
              <Select value={editar.estado} onChange={(e) => setEditar({ ...editar, estado: e.target.value })}>
                <option>Puntual</option><option>Tardanza</option><option>Falta</option><option>Justificada</option>
              </Select>
            </Campo>
            <Campo etiqueta="Observación" className="col-span-2"><Input value={editar.observacion || ''} onChange={(e) => setEditar({ ...editar, observacion: e.target.value })} /></Campo>
          </div>
        )}
      </Modal>
    </div>
  )
}
