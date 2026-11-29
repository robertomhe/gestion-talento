import { useState } from 'react'
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom'
import { Printer, ArrowLeft, ShieldCheck, Search, Award } from 'lucide-react'
import { supabase, q } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useDatos } from '../lib/useDatos'
import { Boton, Cargando, Card, Input } from '../components/ui'
import { fechaLarga, nombreCompleto } from '../lib/format'

export default function Certificado() {
  const { id } = useParams()
  const nav = useNavigate()
  const { empresa } = useAuth()
  const { data: i, cargando, error } = useDatos(async () =>
    q(supabase.from('inscripciones').select('*, curso:cursos(*), colaborador:colaboradores(nombres,apellidos,tipo_documento,numero_documento)').eq('id', id).single()), [id])

  if (cargando) return <Cargando />
  if (error || !i?.codigo_certificado) return <div className="p-10 text-center">Certificado no disponible.</div>
  const urlVerificacion = `${window.location.origin}${window.location.pathname}#/verificar?codigo=${i.codigo_certificado}`

  return (
    <div className="min-h-full bg-slate-100 py-8 px-4">
      <div className="max-w-4xl mx-auto mb-4 flex justify-between no-print">
        <button onClick={() => nav(-1)} className="flex items-center gap-1 text-sm text-tinta-500"><ArrowLeft className="w-4 h-4" /> Volver</button>
        <Boton icono={Printer} onClick={() => window.print()}>Imprimir / Guardar PDF</Boton>
      </div>
      <style>{'@media print { @page { size: A4 landscape; margin: 0 } }'}</style>
      <div className="max-w-4xl mx-auto bg-white shadow-suave print-area aspect-[1.414/1] relative overflow-hidden">
        <div className="absolute inset-3 border-2 rounded-sm" style={{ borderColor: i.curso.imagen_color }} />
        <div className="absolute inset-5 border border-slate-200" />
        <svg className="absolute -left-16 -top-16 w-64 h-64 opacity-20" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill={i.curso.imagen_color} /></svg>
        <svg className="absolute -right-20 -bottom-20 w-72 h-72 opacity-15" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#facc15" /></svg>
        <div className="relative h-full flex flex-col items-center justify-center text-center px-[8%]">
          <p className="text-sm tracking-[0.25em] text-tinta-500 uppercase">{empresa?.razon_social}</p>
          <Award className="w-12 h-12 mt-4" style={{ color: i.curso.imagen_color }} />
          <h1 className="text-3xl sm:text-5xl font-semibold text-tinta-900 mt-3 tracking-tight">Certificado</h1>
          <p className="text-tinta-500 mt-1">de aprobación</p>
          <p className="text-sm text-tinta-500 mt-6">Se otorga a</p>
          <p className="text-2xl sm:text-4xl font-semibold mt-1" style={{ color: i.curso.imagen_color }}>{nombreCompleto(i.colaborador)}</p>
          <p className="text-xs text-tinta-500 mt-1">{i.colaborador.tipo_documento} {i.colaborador.numero_documento}</p>
          <p className="text-sm sm:text-base text-tinta-700 mt-5 max-w-xl">
            por haber aprobado satisfactoriamente el curso <b>“{i.curso.titulo}”</b>, con una duración de {i.curso.horas} horas
            y una calificación de <b>{i.nota}/20</b>.
          </p>
          <p className="text-sm text-tinta-500 mt-3">{fechaLarga(i.fecha_aprobacion)}</p>
          <div className="flex justify-between w-full mt-8 sm:mt-12 items-end text-xs text-tinta-500">
            <div className="text-left">
              <p className="font-mono text-tinta-900">{i.codigo_certificado}</p>
              <p>Verifica en: {window.location.host}/#/verificar</p>
            </div>
            <div className="text-center">
              <div className="w-48 border-t border-slate-400 pt-1">{i.curso.instructor}<br />Instructor</div>
            </div>
          </div>
        </div>
      </div>
      <p className="text-center text-xs text-tinta-500 mt-3 no-print break-all">Enlace de verificación: {urlVerificacion}</p>
    </div>
  )
}

export function Verificar() {
  const [params] = useSearchParams()
  const [codigo, setCodigo] = useState(params.get('codigo') || '')
  const [res, setRes] = useState(undefined)
  const [buscando, setBuscando] = useState(false)

  async function buscar(e) {
    e?.preventDefault()
    setBuscando(true)
    const { data } = await supabase.rpc('verificar_certificado', { p_codigo: codigo.trim().toUpperCase() })
    setRes(data || null)
    setBuscando(false)
  }

  return (
    <div className="min-h-full flex items-center justify-center p-6 bg-gradient-to-br from-marca-50 to-white">
      <Card className="w-full max-w-md p-8">
        <div className="w-12 h-12 rounded-2xl bg-marca-50 flex items-center justify-center"><ShieldCheck className="w-6 h-6 text-marca-600" /></div>
        <h1 className="text-xl font-semibold mt-4">Verificar certificado</h1>
        <p className="text-sm text-tinta-500 mt-1">Ingresa el código que aparece en el certificado.</p>
        <form onSubmit={buscar} className="flex gap-2 mt-5">
          <Input value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="CERT-1-XXXXXXXX" />
          <Boton type="submit" icono={Search} cargando={buscando}>Verificar</Boton>
        </form>
        {res === null && <p className="mt-5 text-sm text-red-600">No se encontró ningún certificado con ese código.</p>}
        {res && (
          <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm">
            <p className="font-medium text-emerald-700">✓ Certificado válido</p>
            <p className="mt-2"><b>{res.colaborador}</b> aprobó <b>{res.curso}</b> ({res.horas} h) con nota {res.nota}/20 el {fechaLarga(res.fecha)}.</p>
          </div>
        )}
        <Link to="/" className="block text-center text-sm text-marca-600 mt-6">Ir al inicio</Link>
      </Card>
    </div>
  )
}
