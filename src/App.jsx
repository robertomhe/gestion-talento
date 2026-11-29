import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth'
import { configurado } from './lib/supabase'
import { AvisosProvider, Cargando, Card } from './components/ui'
import Layout from './components/Layout'
import Login from './pages/Login'
import Inicio from './pages/Inicio'
import Personas from './pages/Personas'
import Colaborador from './pages/Colaborador'
import Organigrama from './pages/Organigrama'
import Asistencia from './pages/Asistencia'
import Solicitudes from './pages/Solicitudes'
import Planilla, { PlanillaDetalle } from './pages/Planilla'
import Boletas, { Boleta } from './pages/Boletas'
import Desempeno from './pages/Desempeno'
import Capacitaciones from './pages/Capacitaciones'
import Curso from './pages/Curso'
import Certificado, { Verificar } from './pages/Certificado'
import Documentos from './pages/Documentos'
import Encuestas, { Encuesta } from './pages/Encuestas'
import Casos, { Caso } from './pages/Casos'
import Informes from './pages/Informes'
import Ajustes from './pages/Ajustes'

function SoloAdmin({ children }) {
  const { esAdmin } = useAuth()
  return esAdmin ? children : <Navigate to="/" replace />
}

function MiPerfil() {
  const { yo } = useAuth()
  return <Navigate to={`/personas/${yo.id}`} replace />
}

function Rutas() {
  const { sesion, yo, cargando, salir } = useAuth()
  if (sesion === undefined || (sesion && cargando)) return <Cargando />
  if (!sesion)
    return (
      <Routes>
        <Route path="/verificar" element={<Verificar />} />
        <Route path="*" element={<Login />} />
      </Routes>
    )
  if (!yo)
    return (
      <div className="min-h-full flex items-center justify-center p-6">
        <Card className="p-8 max-w-md text-center">
          <h2 className="text-lg font-semibold">Tu cuenta aún no está vinculada</h2>
          <p className="text-tinta-500 text-sm mt-2">
            No encontramos una ficha de colaborador con tu correo. Pide a RR.HH. que registre tu correo en tu ficha y vuelve a ingresar.
          </p>
          <button className="mt-4 text-marca-600 font-medium text-sm" onClick={salir}>Cerrar sesión</button>
        </Card>
      </div>
    )
  return (
    <Routes>
      <Route path="/verificar" element={<Verificar />} />
      <Route path="/boletas/:id" element={<Boleta />} />
      <Route path="/certificado/:id" element={<Certificado />} />
      <Route element={<Layout />}>
        <Route index element={<Inicio />} />
        <Route path="mi-perfil" element={<MiPerfil />} />
        <Route path="personas" element={<Personas />} />
        <Route path="personas/:id" element={<Colaborador />} />
        <Route path="organigrama" element={<Organigrama />} />
        <Route path="asistencia" element={<Asistencia />} />
        <Route path="solicitudes" element={<Solicitudes />} />
        <Route path="boletas" element={<Boletas />} />
        <Route path="planilla" element={<SoloAdmin><Planilla /></SoloAdmin>} />
        <Route path="planilla/:id" element={<SoloAdmin><PlanillaDetalle /></SoloAdmin>} />
        <Route path="desempeno" element={<Desempeno />} />
        <Route path="capacitaciones" element={<Capacitaciones />} />
        <Route path="capacitaciones/:id" element={<Curso />} />
        <Route path="documentos" element={<Documentos />} />
        <Route path="encuestas" element={<Encuestas />} />
        <Route path="encuestas/:id" element={<Encuesta />} />
        <Route path="casos" element={<Casos />} />
        <Route path="casos/:id" element={<Caso />} />
        <Route path="informes" element={<SoloAdmin><Informes /></SoloAdmin>} />
        <Route path="ajustes" element={<SoloAdmin><Ajustes /></SoloAdmin>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  if (!configurado)
    return (
      <div className="p-10 text-center text-tinta-700">
        Falta configurar VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.
      </div>
    )
  return (
    <HashRouter>
      <AvisosProvider>
        <AuthProvider>
          <Rutas />
        </AuthProvider>
      </AvisosProvider>
    </HashRouter>
  )
}
