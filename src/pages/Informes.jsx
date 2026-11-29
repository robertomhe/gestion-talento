import { Download, Users, Wallet, Clock, GraduationCap } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import { supabase, q } from '../lib/supabase'
import { useDatos } from '../lib/useDatos'
import { Card, CardHeader, Encabezado, Boton, Cargando, Indicador } from '../components/ui'
import { soles, MESES, nombreCompleto, antiguedad } from '../lib/format'

const PALETA = ['#3b6cf6', '#22a06b', '#f59e0b', '#e5484d', '#6d5dfc', '#0ea5e9']

export default function Informes() {
  const { data, cargando } = useDatos(async () => {
    const [personas, areas, sedes, planillas, asis, insc, rem] = await Promise.all([
      q(supabase.from('colaboradores').select('*, area:areas(nombre), puesto:puestos(nombre), sede:sedes(nombre)')),
      q(supabase.from('areas').select('*')),
      q(supabase.from('sedes').select('*')),
      q(supabase.from('planillas').select('anio,mes,planilla_detalle(total_ingresos,total_descuentos,neto_pagar,aporte_empleador)').order('anio').order('mes')),
      q(supabase.from('asistencias').select('fecha,estado')),
      q(supabase.from('inscripciones').select('estado')),
      q(supabase.from('remuneraciones').select('*')),
    ])
    return { personas, areas, sedes, planillas, asis, insc, rem }
  }, [])

  if (cargando && !data) return <Cargando />
  const activos = data.personas.filter((p) => p.estado === 'Activo')
  const porArea = data.areas.map((a) => ({ nombre: a.nombre, valor: activos.filter((p) => p.area_id === a.id).length, color: a.color }))
  const porSede = data.sedes.map((s) => ({ nombre: s.nombre, valor: activos.filter((p) => p.sede_id === s.id).length }))
  const porGenero = ['Femenino', 'Masculino'].map((g) => ({ nombre: g, valor: activos.filter((p) => p.genero === g).length }))
  const costo = data.planillas.map((p) => {
    const s = (k) => p.planilla_detalle.reduce((t, x) => t + Number(x[k]), 0)
    return { nombre: `${MESES[p.mes - 1].slice(0, 3)} ${String(p.anio).slice(2)}`, Neto: +s('neto_pagar').toFixed(2), Descuentos: +s('total_descuentos').toFixed(2), 'Aportes empleador': +s('aporte_empleador').toFixed(2) }
  })
  const puntualidad = data.asis.length ? Math.round((data.asis.filter((a) => a.estado === 'Puntual').length / data.asis.length) * 100) : 0
  const aprob = data.insc.length ? Math.round((data.insc.filter((i) => i.estado === 'Aprobado').length / data.insc.length) * 100) : 0
  const masaSalarial = data.rem.filter((r) => activos.some((p) => p.id === r.colaborador_id)).reduce((s, r) => s + Number(r.sueldo_basico), 0)
  const rangos = [
    { nombre: '< 1 año', min: 0, max: 1 }, { nombre: '1-3 años', min: 1, max: 3 }, { nombre: '3-5 años', min: 3, max: 5 }, { nombre: '> 5 años', min: 5, max: 99 },
  ].map((r) => ({ nombre: r.nombre, valor: activos.filter((p) => { const a = (Date.now() - new Date(p.fecha_ingreso)) / 31557600000; return a >= r.min && a < r.max }).length }))

  function exportar() {
    const cab = ['Código', 'Nombres', 'Apellidos', 'Documento', 'Correo', 'Teléfono', 'Área', 'Puesto', 'Sede', 'Ingreso', 'Antigüedad', 'Contrato', 'Estado', 'Sueldo básico']
    const filas = data.personas.map((p) => [p.codigo, p.nombres, p.apellidos, p.numero_documento, p.email, p.telefono, p.area?.nombre, p.puesto?.nombre, p.sede?.nombre, p.fecha_ingreso, antiguedad(p.fecha_ingreso), p.tipo_contrato, p.estado, data.rem.find((r) => r.colaborador_id === p.id)?.sueldo_basico])
    const csv = [cab, ...filas].map((l) => l.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }))
    a.download = 'colaboradores.csv'
    a.click()
  }

  return (
    <div className="space-y-6">
      <Encabezado titulo="Informes" subtitulo="Indicadores clave de la gestión del talento" acciones={<Boton variante="secundario" icono={Download} onClick={exportar}>Exportar colaboradores</Boton>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Indicador etiqueta="Colaboradores activos" valor={activos.length} detalle={`${data.personas.length - activos.length} cesados`} icono={Users} />
        <Indicador etiqueta="Masa salarial mensual" valor={soles(masaSalarial)} detalle="Suma de sueldos básicos" icono={Wallet} color="#f59e0b" />
        <Indicador etiqueta="Puntualidad" valor={`${puntualidad}%`} detalle="Registros puntuales / total" icono={Clock} color="#22a06b" />
        <Indicador etiqueta="Aprobación de cursos" valor={`${aprob}%`} detalle="Inscripciones aprobadas" icono={GraduationCap} color="#6d5dfc" />
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader titulo="Costo de planilla por mes" subtitulo="Neto pagado, descuentos y aportes del empleador" />
          <div className="h-72 p-3">
            <ResponsiveContainer>
              <BarChart data={costo}>
                <CartesianGrid vertical={false} stroke="#eef0f5" />
                <XAxis dataKey="nombre" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v) => soles(v)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Neto" stackId="a" fill="#3b6cf6" />
                <Bar dataKey="Descuentos" stackId="a" fill="#93c5fd" />
                <Bar dataKey="Aportes empleador" stackId="a" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <CardHeader titulo="Colaboradores por área" />
          <div className="h-72 p-3">
            <ResponsiveContainer>
              <BarChart data={porArea}>
                <CartesianGrid vertical={false} stroke="#eef0f5" />
                <XAxis dataKey="nombre" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="valor" name="Personas" radius={[6, 6, 0, 0]} barSize={40}>
                  {porArea.map((a) => <Cell key={a.nombre} fill={a.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        {[['Distribución por sede', porSede], ['Distribución por género', porGenero], ['Antigüedad', rangos]].map(([t, d]) => (
          <Card key={t}>
            <CardHeader titulo={t} />
            <div className="h-64 p-3">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={d} dataKey="valor" nameKey="nombre" innerRadius="50%" outerRadius="80%" paddingAngle={2}>
                    {d.map((x, i) => <Cell key={x.nombre} fill={PALETA[i % PALETA.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
