import { useEffect, useState } from 'react'
import { supabase, q } from '../lib/supabase'
import { Modal, Boton, Campo, Input, Select, Error, useAviso } from './ui'
import { hoyISO } from '../lib/format'

const VACIO = {
  nombres: '', apellidos: '', tipo_documento: 'DNI', numero_documento: '', email: '', telefono: '',
  fecha_nacimiento: '', genero: '', direccion: '', estado_civil: '', fecha_ingreso: hoyISO(),
  tipo_contrato: 'Plazo indeterminado', area_id: '', puesto_id: '', sede_id: '', jefe_id: '',
  rol: 'colaborador', estado: 'Activo', codigo: '', contacto_emergencia: '', telefono_emergencia: '',
}
const REM_VACIO = {
  sueldo_basico: 1130, asignacion_familiar: false, sistema_pension: 'ONP', afp_id: '', cuspp: '',
  seguro_salud: 'ESSALUD', banco: '', cuenta_bancaria: '',
}

export default function FormColaborador({ abierto, onCerrar, colaborador, onGuardado }) {
  const avisar = useAviso()
  const [f, setF] = useState(VACIO)
  const [r, setR] = useState(REM_VACIO)
  const [cat, setCat] = useState({ areas: [], puestos: [], sedes: [], personas: [], afp: [] })
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [paso, setPaso] = useState(1)

  useEffect(() => {
    if (!abierto) return
    setPaso(1)
    setError('')
    Promise.all([
      q(supabase.from('areas').select('*').order('nombre')),
      q(supabase.from('puestos').select('*').order('nombre')),
      q(supabase.from('sedes').select('*').order('nombre')),
      q(supabase.from('colaboradores').select('id,nombres,apellidos').eq('estado', 'Activo').order('nombres')),
      q(supabase.from('afp').select('*').order('nombre')),
    ]).then(([areas, puestos, sedes, personas, afp]) => setCat({ areas, puestos, sedes, personas, afp }))
    if (colaborador) {
      const base = { ...VACIO }
      Object.keys(VACIO).forEach((k) => (base[k] = colaborador[k] ?? ''))
      setF(base)
      supabase.from('remuneraciones').select('*').eq('colaborador_id', colaborador.id).maybeSingle().then(({ data }) => {
        setR(data ? { ...REM_VACIO, ...Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v ?? ''])) } : REM_VACIO)
      })
    } else {
      setF(VACIO)
      setR(REM_VACIO)
    }
  }, [abierto, colaborador])

  const cambia = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const cambiaR = (k) => (e) => setR((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  async function guardar() {
    setError('')
    if (!f.nombres || !f.apellidos) return setError('Completa nombres y apellidos')
    setGuardando(true)
    try {
      const datos = { ...f }
      for (const k of Object.keys(datos)) if (datos[k] === '') datos[k] = null
      for (const k of ['area_id', 'puesto_id', 'sede_id']) datos[k] = datos[k] ? Number(datos[k]) : null
      if (datos.email) datos.email = datos.email.trim().toLowerCase()
      let id = colaborador?.id
      if (id) {
        await q(supabase.from('colaboradores').update(datos).eq('id', id))
      } else {
        const nuevo = await q(supabase.from('colaboradores').insert(datos).select('id').single())
        id = nuevo.id
      }
      const rem = {
        colaborador_id: id,
        sueldo_basico: Number(r.sueldo_basico) || 0,
        asignacion_familiar: Boolean(r.asignacion_familiar),
        sistema_pension: r.sistema_pension,
        afp_id: r.sistema_pension === 'AFP' && r.afp_id ? Number(r.afp_id) : null,
        cuspp: r.cuspp || null,
        seguro_salud: r.seguro_salud,
        banco: r.banco || null,
        cuenta_bancaria: r.cuenta_bancaria || null,
        actualizado_en: new Date().toISOString(),
      }
      await q(supabase.from('remuneraciones').upsert(rem))
      avisar(colaborador ? 'Datos actualizados' : 'Colaborador registrado')
      onGuardado?.(id)
      onCerrar()
    } catch (e) {
      setError(e.message)
    } finally {
      setGuardando(false)
    }
  }

  const puestosFiltrados = f.area_id ? cat.puestos.filter((p) => String(p.area_id) === String(f.area_id)) : cat.puestos

  return (
    <Modal
      abierto={abierto}
      onCerrar={onCerrar}
      titulo={colaborador ? 'Editar colaborador' : 'Nuevo colaborador'}
      ancho="max-w-3xl"
      pie={
        <>
          {paso > 1 && <Boton variante="secundario" onClick={() => setPaso(paso - 1)}>Atrás</Boton>}
          {paso < 3 ? (
            <Boton onClick={() => setPaso(paso + 1)}>Siguiente</Boton>
          ) : (
            <Boton onClick={guardar} cargando={guardando}>Guardar</Boton>
          )}
        </>
      }
    >
      <div className="flex gap-2 mb-5">
        {['Datos personales', 'Puesto', 'Remuneración'].map((t, i) => (
          <button
            key={t}
            onClick={() => setPaso(i + 1)}
            className={`flex-1 text-xs sm:text-sm py-2 rounded-lg ${paso === i + 1 ? 'bg-marca-50 text-marca-700 font-medium' : 'bg-slate-50 text-tinta-500'}`}
          >
            {i + 1}. {t}
          </button>
        ))}
      </div>

      {paso === 1 && (
        <div className="grid sm:grid-cols-2 gap-4">
          <Campo etiqueta="Nombres *"><Input value={f.nombres} onChange={cambia('nombres')} /></Campo>
          <Campo etiqueta="Apellidos *"><Input value={f.apellidos} onChange={cambia('apellidos')} /></Campo>
          <Campo etiqueta="Tipo de documento">
            <Select value={f.tipo_documento} onChange={cambia('tipo_documento')}>
              <option>DNI</option><option>Carné de extranjería</option><option>Pasaporte</option>
            </Select>
          </Campo>
          <Campo etiqueta="Número de documento"><Input value={f.numero_documento} onChange={cambia('numero_documento')} /></Campo>
          <Campo etiqueta="Correo" ayuda="Con este correo la persona podrá crear su cuenta."><Input type="email" value={f.email} onChange={cambia('email')} /></Campo>
          <Campo etiqueta="Teléfono"><Input value={f.telefono} onChange={cambia('telefono')} /></Campo>
          <Campo etiqueta="Fecha de nacimiento"><Input type="date" value={f.fecha_nacimiento} onChange={cambia('fecha_nacimiento')} /></Campo>
          <Campo etiqueta="Género">
            <Select value={f.genero} onChange={cambia('genero')}>
              <option value="">—</option><option>Femenino</option><option>Masculino</option><option>Otro</option>
            </Select>
          </Campo>
          <Campo etiqueta="Estado civil">
            <Select value={f.estado_civil} onChange={cambia('estado_civil')}>
              <option value="">—</option><option>Soltero</option><option>Soltera</option><option>Casado</option><option>Casada</option><option>Conviviente</option><option>Divorciado(a)</option><option>Viudo(a)</option>
            </Select>
          </Campo>
          <Campo etiqueta="Dirección"><Input value={f.direccion} onChange={cambia('direccion')} /></Campo>
          <Campo etiqueta="Contacto de emergencia"><Input value={f.contacto_emergencia} onChange={cambia('contacto_emergencia')} /></Campo>
          <Campo etiqueta="Teléfono de emergencia"><Input value={f.telefono_emergencia} onChange={cambia('telefono_emergencia')} /></Campo>
        </div>
      )}

      {paso === 2 && (
        <div className="grid sm:grid-cols-2 gap-4">
          <Campo etiqueta="Código"><Input value={f.codigo} onChange={cambia('codigo')} placeholder="EMP-009" /></Campo>
          <Campo etiqueta="Fecha de ingreso"><Input type="date" value={f.fecha_ingreso} onChange={cambia('fecha_ingreso')} /></Campo>
          <Campo etiqueta="Área">
            <Select value={f.area_id} onChange={cambia('area_id')}>
              <option value="">—</option>
              {cat.areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
            </Select>
          </Campo>
          <Campo etiqueta="Puesto">
            <Select value={f.puesto_id} onChange={cambia('puesto_id')}>
              <option value="">—</option>
              {puestosFiltrados.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </Select>
          </Campo>
          <Campo etiqueta="Sede">
            <Select value={f.sede_id} onChange={cambia('sede_id')}>
              <option value="">—</option>
              {cat.sedes.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
            </Select>
          </Campo>
          <Campo etiqueta="Jefe directo">
            <Select value={f.jefe_id} onChange={cambia('jefe_id')}>
              <option value="">— Sin jefe (cabeza de la organización)</option>
              {cat.personas.filter((p) => p.id !== colaborador?.id).map((p) => (
                <option key={p.id} value={p.id}>{p.nombres} {p.apellidos}</option>
              ))}
            </Select>
          </Campo>
          <Campo etiqueta="Tipo de contrato">
            <Select value={f.tipo_contrato} onChange={cambia('tipo_contrato')}>
              <option>Plazo indeterminado</option><option>Plazo fijo</option><option>Tiempo parcial</option><option>Practicante</option>
            </Select>
          </Campo>
          <Campo etiqueta="Rol en la plataforma">
            <Select value={f.rol} onChange={cambia('rol')}>
              <option value="colaborador">Colaborador (autoservicio)</option>
              <option value="jefe">Jefe (ve a su equipo)</option>
              <option value="admin">Admin RR.HH. (acceso total)</option>
            </Select>
          </Campo>
          <Campo etiqueta="Estado">
            <Select value={f.estado} onChange={cambia('estado')}>
              <option>Activo</option><option>Suspendido</option><option>Cesado</option>
            </Select>
          </Campo>
        </div>
      )}

      {paso === 3 && (
        <div className="grid sm:grid-cols-2 gap-4">
          <Campo etiqueta="Sueldo básico (S/)"><Input type="number" step="0.01" value={r.sueldo_basico} onChange={cambiaR('sueldo_basico')} /></Campo>
          <Campo etiqueta="Asignación familiar" ayuda="10% de la RMV si tiene hijos menores de 18 años.">
            <label className="flex items-center gap-2 py-2 text-sm">
              <input type="checkbox" checked={Boolean(r.asignacion_familiar)} onChange={cambiaR('asignacion_familiar')} className="w-4 h-4" /> Sí corresponde
            </label>
          </Campo>
          <Campo etiqueta="Sistema de pensiones">
            <Select value={r.sistema_pension} onChange={cambiaR('sistema_pension')}>
              <option value="ONP">ONP (13%)</option><option value="AFP">AFP</option><option value="SIN">Sin sistema</option>
            </Select>
          </Campo>
          {r.sistema_pension === 'AFP' ? (
            <>
              <Campo etiqueta="AFP">
                <Select value={r.afp_id} onChange={cambiaR('afp_id')}>
                  <option value="">—</option>
                  {cat.afp.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                </Select>
              </Campo>
              <Campo etiqueta="CUSPP"><Input value={r.cuspp} onChange={cambiaR('cuspp')} /></Campo>
            </>
          ) : <div className="hidden sm:block" />}
          <Campo etiqueta="Seguro de salud" ayuda="En microempresa el trabajador puede estar en EsSalud (9%) o en el SIS (aporte fijo).">
            <Select value={r.seguro_salud} onChange={cambiaR('seguro_salud')}>
              <option value="ESSALUD">EsSalud</option><option value="SIS">SIS (microempresa)</option>
            </Select>
          </Campo>
          <Campo etiqueta="Banco"><Input value={r.banco} onChange={cambiaR('banco')} /></Campo>
          <Campo etiqueta="Cuenta bancaria"><Input value={r.cuenta_bancaria} onChange={cambiaR('cuenta_bancaria')} /></Campo>
        </div>
      )}
      <div className="mt-4"><Error mensaje={error} /></div>
    </Modal>
  )
}
