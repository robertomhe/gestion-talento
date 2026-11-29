import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, Users, UserCog, User } from 'lucide-react'
import { supabase, traducirError } from '../lib/supabase'
import { Boton, Campo, Input, Error } from '../components/ui'

const DEMOS = [
  { email: 'admin@demo.pe', rol: 'Admin RR.HH.', nombre: 'Lucía Fernández', icono: UserCog },
  { email: 'jefe@demo.pe', rol: 'Jefe', nombre: 'Jorge Quispe', icono: Users },
  { email: 'colaborador@demo.pe', rol: 'Colaborador', nombre: 'Miguel Rojas', icono: User },
]

export default function Login() {
  const [modo, setModo] = useState('ingresar')
  const [email, setEmail] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)

  async function enviar(e, credenciales) {
    e?.preventDefault()
    setError('')
    setMensaje('')
    setCargando(true)
    const cred = credenciales || { email, password: clave }
    if (modo === 'registro' && !credenciales) {
      const { error } = await supabase.auth.signUp(cred)
      if (error) setError(traducirError(error.message))
      else setMensaje('Cuenta creada. Revisa tu correo para confirmarla y luego ingresa.')
    } else {
      const { error } = await supabase.auth.signInWithPassword(cred)
      if (error) setError(traducirError(error.message))
    }
    setCargando(false)
  }

  return (
    <div className="min-h-full grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-marca-500 via-marca-600 to-indigo-700 text-white relative overflow-hidden">
        <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-white/10" />
        <div className="absolute right-24 bottom-24 w-48 h-48 rounded-full bg-white/10" />
        <div className="flex items-center gap-2 relative">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center font-bold">T</div>
          <span className="font-semibold text-lg">Talento</span>
        </div>
        <div className="relative">
          <h1 className="text-4xl font-semibold leading-tight">Todo tu equipo,<br />en un solo lugar.</h1>
          <p className="mt-4 text-white/80 max-w-md">
            Colaboradores, organigrama, planilla, asistencia, vacaciones, capacitaciones, documentos, encuestas y más.
          </p>
        </div>
        <p className="text-sm text-white/60 relative">Versión de prueba con datos ficticios</p>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <h2 className="text-2xl font-semibold text-tinta-900">{modo === 'ingresar' ? 'Ingresar' : 'Crear cuenta'}</h2>
          <p className="text-tinta-500 mt-1 text-sm">
            {modo === 'ingresar'
              ? 'Usa tu correo de trabajo para entrar.'
              : 'Usa el mismo correo que RR.HH. registró en tu ficha para vincular tu cuenta.'}
          </p>

          <form onSubmit={enviar} className="space-y-4 mt-6">
            <Campo etiqueta="Correo">
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nombre@empresa.pe" />
            </Campo>
            <Campo etiqueta="Contraseña">
              <Input type="password" required minLength={6} value={clave} onChange={(e) => setClave(e.target.value)} placeholder="••••••••" />
            </Campo>
            <Error mensaje={error} />
            {mensaje && <div className="rounded-xl bg-emerald-50 text-emerald-700 text-sm px-3 py-2">{mensaje}</div>}
            <Boton type="submit" className="w-full" cargando={cargando}>
              {modo === 'ingresar' ? 'Ingresar' : 'Crear cuenta'}
            </Boton>
          </form>

          <p className="text-sm text-tinta-500 mt-4 text-center">
            {modo === 'ingresar' ? '¿Primera vez?' : '¿Ya tienes cuenta?'}{' '}
            <button className="text-marca-600 font-medium" onClick={() => { setModo(modo === 'ingresar' ? 'registro' : 'ingresar'); setError(''); setMensaje('') }}>
              {modo === 'ingresar' ? 'Crear cuenta' : 'Ingresar'}
            </button>
          </p>

          <div className="mt-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-tinta-300 mb-2">Probar con una cuenta demo</p>
            <div className="space-y-2">
              {DEMOS.map((d) => (
                <button
                  key={d.email}
                  onClick={(e) => enviar(e, { email: d.email, password: 'Demo2026!' })}
                  disabled={cargando}
                  className="w-full flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 hover:border-marca-200 hover:bg-marca-50 text-left transition"
                >
                  <div className="w-9 h-9 rounded-lg bg-marca-50 flex items-center justify-center">
                    <d.icono className="w-5 h-5 text-marca-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-tinta-900">{d.rol}</p>
                    <p className="text-xs text-tinta-500">{d.nombre} · {d.email}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
          <Link to="/verificar" className="flex items-center justify-center gap-1.5 text-xs text-tinta-500 mt-6 hover:text-marca-600">
            <ShieldCheck className="w-3.5 h-3.5" /> Verificar un certificado
          </Link>
        </div>
      </div>
    </div>
  )
}
