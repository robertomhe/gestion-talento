import { useEffect, useState } from 'react'
import { Save, Plus, Trash2 } from 'lucide-react'
import { supabase, q } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useDatos } from '../lib/useDatos'
import { Card, CardHeader, Encabezado, Boton, Cargando, Campo, Input, Tabs, Tabla, useAviso, Textarea, Modal } from '../components/ui'
import { fecha, hoyISO } from '../lib/format'

export default function Ajustes() {
  const { recargar: recargarAuth } = useAuth()
  const avisar = useAviso()
  const [tab, setTab] = useState('empresa')
  const [e, setE] = useState(null)
  const [anuncio, setAnuncio] = useState(null)

  const { data, cargando, recargar } = useDatos(async () => {
    const [empresa, afp, anuncios] = await Promise.all([
      q(supabase.from('empresa').select('*').single()),
      q(supabase.from('afp').select('*').order('nombre')),
      q(supabase.from('anuncios').select('*').order('fecha', { ascending: false })),
    ])
    return { empresa, afp, anuncios }
  }, [])
  useEffect(() => { if (data) setE(data.empresa) }, [data])

  async function guardarEmpresa() {
    const { id, ...datos } = e
    const { error } = await supabase.from('empresa').update(datos).eq('id', 1)
    if (error) return avisar(error.message, 'error')
    avisar('Ajustes guardados. Usa "Recalcular" en las planillas en borrador para aplicarlos.')
    recargarAuth()
  }
  async function guardarAfp(a, valor) {
    const { error } = await supabase.from('afp').update({ comision_flujo: Number(valor) / 100 }).eq('id', a.id)
    if (error) return avisar(error.message, 'error')
    avisar(`Comisión de ${a.nombre} actualizada`)
    recargar()
  }
  async function guardarAnuncio() {
    const { error } = anuncio.id ? await supabase.from('anuncios').update(anuncio).eq('id', anuncio.id) : await supabase.from('anuncios').insert(anuncio)
    if (error) return avisar(error.message, 'error')
    setAnuncio(null)
    recargar()
  }
  async function borrarAnuncio(a) {
    await supabase.from('anuncios').delete().eq('id', a.id)
    recargar()
  }

  if (cargando || !e) return <Cargando />
  const campo = (k, l, tipo = 'text', ayuda, factor) => (
    <Campo etiqueta={l} ayuda={ayuda}>
      <Input type={tipo} step="any" value={factor ? +(Number(e[k]) * factor).toFixed(4) : e[k] ?? ''} onChange={(ev) => setE({ ...e, [k]: factor ? Number(ev.target.value) / factor : ev.target.value })} />
    </Campo>
  )

  return (
    <div>
      <Encabezado titulo="Ajustes" subtitulo="Datos de la empresa y parámetros de cálculo" />
      <Tabs className="mb-5" activa={tab} onCambiar={setTab} tabs={[{ id: 'empresa', label: 'Empresa' }, { id: 'parametros', label: 'Parámetros de planilla' }, { id: 'afp', label: 'AFP' }, { id: 'anuncios', label: 'Anuncios' }]} />

      {tab === 'empresa' && (
        <Card>
          <CardHeader titulo="Datos de la empresa" />
          <div className="grid sm:grid-cols-2 gap-4 p-5">
            {campo('razon_social', 'Razón social')}
            {campo('nombre_comercial', 'Nombre comercial')}
            {campo('ruc', 'RUC')}
            {campo('regimen', 'Régimen laboral')}
            {campo('direccion', 'Dirección')}
            {campo('hora_entrada', 'Hora de entrada', 'time')}
            {campo('tolerancia_min', 'Tolerancia (minutos)', 'number')}
            {campo('dias_vacaciones', 'Días de vacaciones por año', 'number', 'Microempresa: 15 días')}
          </div>
          <div className="px-5 pb-5"><Boton icono={Save} onClick={guardarEmpresa}>Guardar</Boton></div>
        </Card>
      )}

      {tab === 'parametros' && (
        <Card>
          <CardHeader titulo="Parámetros legales" subtitulo="Actualízalos cuando cambie la normativa (verifica con tu contador)" />
          <div className="grid sm:grid-cols-3 gap-4 p-5">
            {campo('rmv', 'Remuneración mínima vital (S/)', 'number')}
            {campo('uit', 'UIT del año (S/)', 'number')}
            {campo('tasa_essalud', 'EsSalud (%)', 'number', null, 100)}
            {campo('aporte_sis', 'Aporte SIS microempresa (S/ mensual)', 'number')}
            {campo('tasa_onp', 'ONP (%)', 'number', null, 100)}
            {campo('tasa_afp_aporte', 'AFP aporte obligatorio (%)', 'number', null, 100)}
            {campo('tasa_afp_seguro', 'AFP prima de seguro (%)', 'number', null, 100)}
            {campo('tope_seguro_afp', 'Remuneración máxima asegurable (S/)', 'number')}
          </div>
          <div className="px-5 pb-5"><Boton icono={Save} onClick={guardarEmpresa}>Guardar parámetros</Boton></div>
        </Card>
      )}

      {tab === 'afp' && (
        <Card>
          <CardHeader titulo="Comisiones de AFP (sobre el flujo)" subtitulo="Edita el valor y presiona Enter para guardar" />
          <Tabla filas={data.afp} columnas={[
            { titulo: 'AFP', campo: 'nombre' },
            { titulo: 'Comisión (%)', render: (a) => (
              <Input type="number" step="0.01" defaultValue={+(a.comision_flujo * 100).toFixed(2)} className="w-28"
                onKeyDown={(ev) => ev.key === 'Enter' && guardarAfp(a, ev.target.value)} onBlur={(ev) => Number(ev.target.value) !== +(a.comision_flujo * 100).toFixed(2) && guardarAfp(a, ev.target.value)} />
            ) },
          ]} />
        </Card>
      )}

      {tab === 'anuncios' && (
        <Card>
          <CardHeader titulo="Anuncios en la página de inicio" accion={<Boton tam="sm" icono={Plus} onClick={() => setAnuncio({ titulo: '', contenido: '', fecha: hoyISO() })}>Nuevo anuncio</Boton>} />
          <Tabla filas={data.anuncios} onFila={(a) => setAnuncio({ ...a })} columnas={[
            { titulo: 'Fecha', render: (a) => fecha(a.fecha) },
            { titulo: 'Título', campo: 'titulo' },
            { titulo: 'Contenido', render: (a) => <span className="text-tinta-500">{a.contenido}</span> },
            { titulo: '', render: (a) => <button onClick={(ev) => { ev.stopPropagation(); borrarAnuncio(a) }}><Trash2 className="w-4 h-4 text-red-400" /></button> },
          ]} />
        </Card>
      )}

      <Modal abierto={!!anuncio} onCerrar={() => setAnuncio(null)} titulo="Anuncio" pie={<Boton onClick={guardarAnuncio}>Guardar</Boton>}>
        {anuncio && (
          <div className="space-y-4">
            <Campo etiqueta="Título"><Input value={anuncio.titulo} onChange={(ev) => setAnuncio({ ...anuncio, titulo: ev.target.value })} /></Campo>
            <Campo etiqueta="Contenido"><Textarea value={anuncio.contenido || ''} onChange={(ev) => setAnuncio({ ...anuncio, contenido: ev.target.value })} /></Campo>
            <Campo etiqueta="Fecha"><Input type="date" value={anuncio.fecha} onChange={(ev) => setAnuncio({ ...anuncio, fecha: ev.target.value })} /></Campo>
          </div>
        )}
      </Modal>
    </div>
  )
}
