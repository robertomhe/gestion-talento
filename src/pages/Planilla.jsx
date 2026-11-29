import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Plus, Lock, RefreshCw, Download, ArrowLeft, Info, Pencil, FileText, Trash2 } from 'lucide-react'
import { supabase, q } from '../lib/supabase'
import { useDatos } from '../lib/useDatos'
import { Card, CardHeader, Encabezado, Tabla, Estado, Avatar, Boton, Cargando, Modal, Campo, Input, Select, useAviso, Indicador, Vacio } from '../components/ui'
import { soles, nombreCorto, nombreCompleto, MESES, fecha } from '../lib/format'
import { Wallet } from 'lucide-react'

const suma = (filas, k) => filas.reduce((s, x) => s + Number(x[k] || 0), 0)

export default function Planilla() {
  const nav = useNavigate()
  const avisar = useAviso()
  const hoy = new Date()
  const [gen, setGen] = useState(null)
  const [generando, setGenerando] = useState(false)

  const { data, cargando } = useDatos(async () =>
    q(supabase.from('planillas').select('*, planilla_detalle(total_ingresos,total_descuentos,neto_pagar,aporte_empleador)').order('anio', { ascending: false }).order('mes', { ascending: false })), [])

  async function generar() {
    setGenerando(true)
    const { data: id, error } = await supabase.rpc('generar_planilla', { p_anio: Number(gen.anio), p_mes: Number(gen.mes) })
    setGenerando(false)
    if (error) return avisar(error.message.includes('duplicate') ? 'Ya existe una planilla para ese mes' : error.message, 'error')
    avisar('Planilla generada')
    nav(`/planilla/${id}`)
  }

  if (cargando && !data) return <Cargando />
  const ultima = data[0]
  return (
    <div>
      <Encabezado
        titulo="Planilla"
        subtitulo="Cálculo mensual según el régimen laboral de la microempresa (REMYPE)"
        acciones={<Boton icono={Plus} onClick={() => setGen({ anio: hoy.getFullYear(), mes: hoy.getMonth() + 1 })}>Generar planilla</Boton>}
      />
      {ultima && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Indicador etiqueta={`Remuneraciones ${MESES[ultima.mes - 1]}`} valor={soles(suma(ultima.planilla_detalle, 'total_ingresos'))} icono={Wallet} />
          <Indicador etiqueta="Descuentos al trabajador" valor={soles(suma(ultima.planilla_detalle, 'total_descuentos'))} color="#e5484d" />
          <Indicador etiqueta="Neto a pagar" valor={soles(suma(ultima.planilla_detalle, 'neto_pagar'))} color="#22a06b" />
          <Indicador etiqueta="Aportes del empleador" valor={soles(suma(ultima.planilla_detalle, 'aporte_empleador'))} detalle="EsSalud 9% / SIS" color="#f59e0b" />
        </div>
      )}
      <Card>
        {data.length === 0 ? (
          <Vacio icono={Wallet} titulo="Aún no hay planillas" texto="Genera la primera planilla del mes." />
        ) : (
          <Tabla
            onFila={(p) => nav(`/planilla/${p.id}`)}
            filas={data}
            columnas={[
              { titulo: 'Periodo', render: (p) => <span className="font-medium">{MESES[p.mes - 1]} {p.anio}</span> },
              { titulo: 'Trabajadores', render: (p) => p.planilla_detalle.length },
              { titulo: 'Total ingresos', render: (p) => soles(suma(p.planilla_detalle, 'total_ingresos')) },
              { titulo: 'Descuentos', render: (p) => soles(suma(p.planilla_detalle, 'total_descuentos')) },
              { titulo: 'Neto', render: (p) => soles(suma(p.planilla_detalle, 'neto_pagar')) },
              { titulo: 'Aportes empleador', render: (p) => soles(suma(p.planilla_detalle, 'aporte_empleador')) },
              { titulo: 'Fecha de pago', render: (p) => fecha(p.fecha_pago) },
              { titulo: 'Estado', render: (p) => <Estado valor={p.estado} /> },
            ]}
          />
        )}
      </Card>
      <Reglas />
      <Modal abierto={!!gen} onCerrar={() => setGen(null)} titulo="Generar planilla" pie={<Boton onClick={generar} cargando={generando}>Generar</Boton>}>
        {gen && (
          <div className="space-y-4">
            <p className="text-sm text-tinta-500">Se incluirán todos los colaboradores activos con su remuneración registrada. Luego podrás ingresar horas extra, faltas y bonos.</p>
            <div className="grid grid-cols-2 gap-4">
              <Campo etiqueta="Mes">
                <Select value={gen.mes} onChange={(e) => setGen({ ...gen, mes: e.target.value })}>
                  {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                </Select>
              </Campo>
              <Campo etiqueta="Año"><Input type="number" value={gen.anio} onChange={(e) => setGen({ ...gen, anio: e.target.value })} /></Campo>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function Reglas() {
  return (
    <Card className="mt-6 p-5 bg-marca-50/40">
      <div className="flex gap-3">
        <Info className="w-5 h-5 text-marca-600 shrink-0 mt-0.5" />
        <div className="text-sm text-tinta-700 space-y-1">
          <p className="font-medium text-tinta-900">Reglas de cálculo (microempresa)</p>
          <p>• Sin gratificaciones ni CTS. Vacaciones: 15 días por año.</p>
          <p>• Asignación familiar: 10% de la RMV (si corresponde). Horas extra: +25% las 2 primeras, +35% las siguientes.</p>
          <p>• Pensiones: ONP 13% o AFP (aporte 10% + prima de seguro + comisión de la AFP).</p>
          <p>• Renta de 5ta categoría: proyección anual de la remuneración menos 7 UIT, tasas progresivas de 8% a 30%, retenida en 12 partes.</p>
          <p>• Aporte del empleador: EsSalud 9% (mínimo sobre la RMV) o SIS (aporte fijo mensual).</p>
          <p className="text-tinta-500">Los valores (RMV, UIT, tasas) se ajustan en <Link to="/ajustes" className="text-marca-600">Ajustes</Link>. Verifica siempre con tu contador antes de pagar.</p>
        </div>
      </div>
    </Card>
  )
}

export function PlanillaDetalle() {
  const { id } = useParams()
  const nav = useNavigate()
  const avisar = useAviso()
  const [editar, setEditar] = useState(null)
  const [trabajando, setTrabajando] = useState(false)

  const { data, cargando, recargar } = useDatos(async () => {
    const [p, filas] = await Promise.all([
      q(supabase.from('planillas').select('*').eq('id', id).single()),
      q(supabase.from('planilla_detalle').select('*, colaborador:colaboradores(id,nombres,apellidos,foto_url,numero_documento,codigo, puesto:puestos(nombre))').eq('planilla_id', id)),
    ])
    filas.sort((a, b) => (a.colaborador.codigo || '').localeCompare(b.colaborador.codigo || ''))
    return { p, filas }
  }, [id])

  async function accion(tipo) {
    setTrabajando(true)
    let error
    if (tipo === 'recalcular') ({ error } = await supabase.rpc('recalcular_planilla', { p_planilla: Number(id) }))
    if (tipo === 'cerrar') {
      if (!confirm('Al cerrar la planilla ya no podrás modificarla y los colaboradores verán sus boletas. ¿Continuar?')) return setTrabajando(false)
      ;({ error } = await supabase.from('planillas').update({ estado: 'Cerrada' }).eq('id', id))
    }
    if (tipo === 'reabrir') ({ error } = await supabase.from('planillas').update({ estado: 'Borrador' }).eq('id', id))
    if (tipo === 'eliminar') {
      if (!confirm('¿Eliminar esta planilla en borrador?')) return setTrabajando(false)
      ;({ error } = await supabase.from('planillas').delete().eq('id', id))
      if (!error) return nav('/planilla')
    }
    setTrabajando(false)
    if (error) return avisar(error.message, 'error')
    avisar(tipo === 'recalcular' ? 'Planilla recalculada con los datos actuales' : tipo === 'cerrar' ? 'Planilla cerrada. Boletas publicadas.' : 'Planilla reabierta')
    recargar()
  }

  async function guardarFila() {
    const campos = ['dias_falta', 'horas_extra_25', 'horas_extra_35', 'bonificacion', 'otros_descuentos']
    const datos = Object.fromEntries(campos.map((k) => [k, Number(editar[k]) || 0]))
    const { error } = await supabase.from('planilla_detalle').update(datos).eq('id', editar.id)
    if (error) return avisar(error.message, 'error')
    avisar('Datos actualizados y recalculados')
    setEditar(null)
    recargar()
  }

  function exportar() {
    const cab = ['Código', 'DNI', 'Colaborador', 'Puesto', 'Básico', 'Asig. familiar', 'Horas extra', 'Bonificación', 'Desc. faltas', 'Total ingresos', 'Sistema', 'ONP', 'AFP aporte', 'AFP seguro', 'AFP comisión', 'Renta 5ta', 'Otros desc.', 'Total descuentos', 'Neto', 'Seguro salud', 'Aporte empleador']
    const lineas = data.filas.map((f) => [
      f.colaborador.codigo, f.colaborador.numero_documento, nombreCompleto(f.colaborador), f.colaborador.puesto?.nombre,
      f.sueldo_basico, f.asignacion_familiar, f.monto_horas_extra, f.bonificacion, f.descuento_faltas, f.total_ingresos,
      f.sistema_pension === 'AFP' ? `AFP ${f.afp_nombre}` : f.sistema_pension, f.onp, f.afp_aporte, f.afp_seguro, f.afp_comision,
      f.renta_quinta, f.otros_descuentos, f.total_descuentos, f.neto_pagar, f.seguro_salud, f.aporte_empleador,
    ])
    const csv = [cab, ...lineas].map((l) => l.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(';')).join('\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `planilla-${data.p.anio}-${String(data.p.mes).padStart(2, '0')}.csv`
    a.click()
  }

  if (cargando && !data) return <Cargando />
  const { p, filas } = data
  const cerrada = p.estado === 'Cerrada'

  return (
    <div>
      <Encabezado
        volver={<Link to="/planilla" className="flex items-center gap-1 text-sm text-tinta-500 hover:text-tinta-900 mb-2"><ArrowLeft className="w-4 h-4" /> Planillas</Link>}
        titulo={<span className="flex items-center gap-3">Planilla {MESES[p.mes - 1]} {p.anio} <Estado valor={p.estado} /></span>}
        subtitulo={`${filas.length} trabajadores · Fecha de pago ${fecha(p.fecha_pago)}`}
        acciones={
          <>
            <Boton variante="secundario" icono={Download} onClick={exportar}>Exportar Excel (CSV)</Boton>
            {!cerrada && <Boton variante="secundario" icono={RefreshCw} onClick={() => accion('recalcular')} cargando={trabajando}>Recalcular</Boton>}
            {!cerrada && <Boton variante="secundario" icono={Trash2} onClick={() => accion('eliminar')}>Eliminar</Boton>}
            {!cerrada && <Boton icono={Lock} onClick={() => accion('cerrar')} cargando={trabajando}>Cerrar y publicar boletas</Boton>}
            {cerrada && <Boton variante="secundario" onClick={() => accion('reabrir')}>Reabrir</Boton>}
          </>
        }
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Indicador etiqueta="Total ingresos" valor={soles(suma(filas, 'total_ingresos'))} />
        <Indicador etiqueta="Total descuentos" valor={soles(suma(filas, 'total_descuentos'))} color="#e5484d" />
        <Indicador etiqueta="Neto a pagar" valor={soles(suma(filas, 'neto_pagar'))} color="#22a06b" />
        <Indicador etiqueta="Aportes empleador" valor={soles(suma(filas, 'aporte_empleador'))} color="#f59e0b" />
      </div>
      <Card>
        <CardHeader titulo="Detalle por trabajador" subtitulo={cerrada ? 'Planilla cerrada: solo lectura' : 'Haz clic en el lápiz para ingresar faltas, horas extra o bonos del mes'} />
        <Tabla
          filas={filas}
          columnas={[
            { titulo: 'Trabajador', render: (f) => <div className="flex items-center gap-2 min-w-[180px]"><Avatar persona={f.colaborador} tam={28} /><div><p>{nombreCorto(f.colaborador)}</p><p className="text-xs text-tinta-500">{f.colaborador.puesto?.nombre}</p></div></div> },
            { titulo: 'Básico', className: 'text-right', render: (f) => soles(f.sueldo_basico) },
            { titulo: 'Asig. fam.', className: 'text-right', render: (f) => soles(f.asignacion_familiar) },
            { titulo: 'H. extra', className: 'text-right', render: (f) => soles(f.monto_horas_extra) },
            { titulo: 'Bono', className: 'text-right', render: (f) => soles(f.bonificacion) },
            { titulo: 'Faltas', className: 'text-right', render: (f) => (f.dias_falta ? <span className="text-red-600">-{soles(f.descuento_faltas)}</span> : '—') },
            { titulo: 'Ingresos', className: 'text-right font-medium', render: (f) => soles(f.total_ingresos) },
            { titulo: 'Pensión', className: 'text-right', render: (f) => <span title={f.sistema_pension === 'AFP' ? `AFP ${f.afp_nombre}` : 'ONP'}>{soles(Number(f.onp) + Number(f.afp_aporte) + Number(f.afp_seguro) + Number(f.afp_comision))}<span className="block text-[10px] text-tinta-500">{f.sistema_pension === 'AFP' ? f.afp_nombre : f.sistema_pension}</span></span> },
            { titulo: '5ta cat.', className: 'text-right', render: (f) => soles(f.renta_quinta) },
            { titulo: 'Neto', className: 'text-right font-semibold text-emerald-700', render: (f) => soles(f.neto_pagar) },
            { titulo: 'Empleador', className: 'text-right', render: (f) => <span>{soles(f.aporte_empleador)}<span className="block text-[10px] text-tinta-500">{f.seguro_salud === 'SIS' ? 'SIS' : 'EsSalud'}</span></span> },
            { titulo: '', render: (f) => (
              <div className="flex gap-1">
                {!cerrada && <button className="p-1.5 rounded-lg hover:bg-slate-100" onClick={() => setEditar({ ...f })} title="Editar variables"><Pencil className="w-4 h-4 text-tinta-500" /></button>}
                <Link to={`/boletas/${f.id}`} className="p-1.5 rounded-lg hover:bg-slate-100" title="Ver boleta"><FileText className="w-4 h-4 text-tinta-500" /></Link>
              </div>
            ) },
          ]}
        />
      </Card>
      <Modal abierto={!!editar} onCerrar={() => setEditar(null)} titulo={`Variables del mes · ${editar ? nombreCorto(editar.colaborador) : ''}`} pie={<Boton onClick={guardarFila}>Guardar y recalcular</Boton>}>
        {editar && (
          <div className="grid grid-cols-2 gap-4">
            <Campo etiqueta="Días de falta"><Input type="number" min="0" max="30" value={editar.dias_falta} onChange={(e) => setEditar({ ...editar, dias_falta: e.target.value })} /></Campo>
            <div />
            <Campo etiqueta="Horas extra al 25%" ayuda="Las 2 primeras horas del día"><Input type="number" step="0.5" min="0" value={editar.horas_extra_25} onChange={(e) => setEditar({ ...editar, horas_extra_25: e.target.value })} /></Campo>
            <Campo etiqueta="Horas extra al 35%" ayuda="A partir de la 3ra hora"><Input type="number" step="0.5" min="0" value={editar.horas_extra_35} onChange={(e) => setEditar({ ...editar, horas_extra_35: e.target.value })} /></Campo>
            <Campo etiqueta="Bonificación (S/)"><Input type="number" step="0.01" min="0" value={editar.bonificacion} onChange={(e) => setEditar({ ...editar, bonificacion: e.target.value })} /></Campo>
            <Campo etiqueta="Otros descuentos (S/)" ayuda="Adelantos, préstamos, etc."><Input type="number" step="0.01" min="0" value={editar.otros_descuentos} onChange={(e) => setEditar({ ...editar, otros_descuentos: e.target.value })} /></Campo>
          </div>
        )}
      </Modal>
    </div>
  )
}
