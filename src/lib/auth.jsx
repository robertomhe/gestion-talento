import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from './supabase'

const Ctx = createContext(null)

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(undefined)
  const [yo, setYo] = useState(null)
  const [empresa, setEmpresa] = useState(null)
  const [cargando, setCargando] = useState(true)

  const cargarPerfil = useCallback(async (s) => {
    if (!s) {
      setYo(null)
      setCargando(false)
      return
    }
    const [{ data: c }, { data: e }] = await Promise.all([
      supabase
        .from('colaboradores')
        .select('*, area:areas(nombre), puesto:puestos(nombre), sede:sedes(nombre, ciudad)')
        .eq('user_id', s.user.id)
        .maybeSingle(),
      supabase.from('empresa').select('*').maybeSingle(),
    ])
    setYo(c || null)
    setEmpresa(e || null)
    setCargando(false)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSesion(data.session)
      cargarPerfil(data.session)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSesion(s)
      setCargando(true)
      // diferir para no bloquear el callback de auth
      setTimeout(() => cargarPerfil(s), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [cargarPerfil])

  const valor = {
    sesion,
    yo,
    empresa,
    cargando,
    rol: yo?.rol || 'ninguno',
    esAdmin: yo?.rol === 'admin',
    esJefe: yo?.rol === 'jefe' || yo?.rol === 'admin',
    recargar: () => cargarPerfil(sesion),
    salir: () => supabase.auth.signOut(),
  }
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)
