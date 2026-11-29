import { Link, useNavigate, useParams } from 'react-router-dom'
import { Printer, ArrowLeft, Receipt } from 'lucide-react'
import { supabase, q } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useDatos } from '../lib/useDatos'
import { Card, Encabezado, Cargando, Boton, Vacio } from '../components/ui'
import { soles, MESES, nombreCompleto, fecha, num } from '../lib/format'

export default function Boletas() {
  const { yo } = useAuth()
  const nav = useNavigate()
  const { data, cargando } = useDatos(async () => {
    const filas = await q(supabase.from('planilla_detalle').select('id, total_ingresos, total_descuentos, neto_pagar, planilla:planillas!inner(anio,mes,estado,fecha_pago)').eq('colaborador_id', yo.id).eq('planilla.estado', 'Cerrada'))
    return filas.sort((a, b) => b.planilla.anio * 100 + b.planilla.mes - (a.planilla.anio * 100 + a.planilla.mes))
  }, [yo.id])

  if (cargando && !data) return <Cargando />
  return (
    <div>
      <Encabezado titulo="Mis boletas de pago" subtitulo="Descarga o imprime tus boletas mensuales" />
      {data.length === 0 ? (
        <Card><Vacio icono={Receipt} titulo="Aún no tienes boletas publicadas" /></Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.map((b) => (
            <Card key={b.id} className="p-5 cursor-pointer hover:border-marca-200 hover:shadow-md transition" onClick={() => nav(`/boletas/${b.id}`)}>
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-marca-50 flex items-center justify-center"><Receipt className="w-5 h-5 text-marca-600" /></div>
                <span className="text-xs text-tinta-500">Pagado {fecha(b.planilla.fecha_pago)}</span>
              </div>
              <p className="font-semibold text-tinta-900 mt-4">{MESES[b.planilla.mes - 1]} {b.planilla.anio}</p>
              <p className="text-2xl font-semibold text-emerald-600 mt-1">{soles(b.neto_pagar)}</p>
              <p className="text-xs text-tinta-500 mt-1">Ingresos {soles(b.total_ingresos)} · Descuentos {soles(b.total_descuentos)}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

export function Boleta() {
  const { id } = useParams()
  const nav = useNavigate()
  const { empresa } = useAuth()
  const { data: b, cargando, error } = useDatos(async () =>
    q(supabase.from('planilla_detalle').select('*, planilla:planillas(*), colaborador:colaboradores(*, puesto:puestos(nombre), area:areas(nombre), remuneracion:remuneraciones(cuspp, banco, cuenta_bancaria))').eq('id', id).single()), [id])

  if (cargando) return <Cargando />
  if (error || !b) return <div className="p-10 text-center">No se encontró la boleta o no tienes permiso para verla.</div>
  const c = b.colaborador
  const rem = Array.isArray(c.remuneracion) ? c.remuneracion[0] : c.remuneracion
  const fila = (t, v, neg) => (Number(v) ? (
    <tr><td className="py-1">{t}</td><td className="py-1 text-right">{neg ? '-' : ''}{num(v, 2)}</td></tr>
  ) : null)

  return (
    <div className="min-h-full bg-slate-100 py-8 px-4">
      <div className="max-w-3xl mx-auto mb-4 flex justify-between no-print">
        <button onClick={() => nav(-1)} className="flex items-center gap-1 text-sm text-tinta-500"><ArrowLeft className="w-4 h-4" /> Volver</button>
        <Boton icono={Printer} onClick={() => window.print()}>Imprimir / Guardar PDF</Boton>
      </div>
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-suave p-8 print-area text-sm text-tinta-900">
        <div className="flex justify-between items-start border-b border-slate-200 pb-4">
          <div>
            <p className="text-lg font-semibold">{empresa?.razon_social}</p>
            <p className="text-tinta-500">RUC {empresa?.ruc} · {empresa?.direccion}</p>
            <p className="text-tinta-500">Régimen laboral: Microempresa (REMYPE)</p>
          </div>
          <div className="text-right">
            <p className="font-semibold">BOLETA DE PAGO</p>
            <p className="text-tinta-500">{MESES[b.planilla.mes - 1]} {b.planilla.anio}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 py-4 border-b border-slate-200">
          <div><p className="text-xs text-tinta-500">Trabajador</p><p className="font-medium">{nombreCompleto(c)}</p></div>
          <div><p className="text-xs text-tinta-500">{c.tipo_documento}</p><p>{c.numero_documento}</p></div>
          <div><p className="text-xs text-tinta-500">Código</p><p>{c.codigo}</p></div>
          <div><p className="text-xs text-tinta-500">Puesto</p><p>{c.puesto?.nombre}</p></div>
          <div><p className="text-xs text-tinta-500">Fecha de ingreso</p><p>{fecha(c.fecha_ingreso)}</p></div>
          <div><p className="text-xs text-tinta-500">Días laborados</p><p>{b.dias_laborados}</p></div>
          <div><p className="text-xs text-tinta-500">Sistema de pensiones</p><p>{b.sistema_pension === 'AFP' ? `AFP ${b.afp_nombre}` : b.sistema_pension}</p></div>
          <div><p className="text-xs text-tinta-500">CUSPP</p><p>{rem?.cuspp || '—'}</p></div>
          <div><p className="text-xs text-tinta-500">Cuenta</p><p>{rem?.banco} {rem?.cuenta_bancaria}</p></div>
        </div>
        <div className="grid sm:grid-cols-3 gap-6 py-4">
          <div>
            <p className="font-semibold mb-2">Ingresos</p>
            <table className="w-full"><tbody>
              {fila('Remuneración básica', b.sueldo_basico)}
              {fila('Asignación familiar', b.asignacion_familiar)}
              {fila('Horas extra', b.monto_horas_extra)}
              {fila('Bonificación', b.bonificacion)}
              {fila(`Inasistencias (${b.dias_falta} día/s)`, b.descuento_faltas, true)}
            </tbody></table>
          </div>
          <div>
            <p className="font-semibold mb-2">Descuentos</p>
            <table className="w-full"><tbody>
              {fila('ONP (13%)', b.onp)}
              {fila('AFP aporte obligatorio', b.afp_aporte)}
              {fila('AFP prima de seguro', b.afp_seguro)}
              {fila('AFP comisión', b.afp_comision)}
              {fila('Renta 5ta categoría', b.renta_quinta)}
              {fila('Otros descuentos', b.otros_descuentos)}
            </tbody></table>
          </div>
          <div>
            <p className="font-semibold mb-2">Aportes del empleador</p>
            <table className="w-full"><tbody>
              {fila(b.seguro_salud === 'SIS' ? 'SIS (microempresa)' : 'EsSalud (9%)', b.aporte_empleador)}
            </tbody></table>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 border-t border-slate-200 pt-4">
          <div><p className="text-xs text-tinta-500">Total ingresos</p><p className="font-semibold">{soles(b.total_ingresos)}</p></div>
          <div><p className="text-xs text-tinta-500">Total descuentos</p><p className="font-semibold">{soles(b.total_descuentos)}</p></div>
          <div className="bg-emerald-50 rounded-xl p-3"><p className="text-xs text-emerald-700">NETO A PAGAR</p><p className="text-lg font-bold text-emerald-700">{soles(b.neto_pagar)}</p></div>
        </div>
        <div className="grid grid-cols-2 gap-12 mt-16 text-center text-xs text-tinta-500">
          <div className="border-t border-slate-300 pt-2">Empleador</div>
          <div className="border-t border-slate-300 pt-2">Trabajador</div>
        </div>
        <p className="text-[10px] text-tinta-300 mt-6 text-center">Documento generado por la plataforma de gestión del talento · Datos de prueba</p>
      </div>
      <div className="text-center mt-4 no-print">
        <Link to="/boletas" className="text-sm text-marca-600">Ver todas mis boletas</Link>
      </div>
    </div>
  )
}
