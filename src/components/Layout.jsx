import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Home, User, Users, Network, Clock, CalendarDays, Wallet, Receipt, Trophy, GraduationCap,
  FolderOpen, HeartPulse, MessageSquare, PieChart, Settings, LogOut, Menu, X, ChevronDown, Search,
} from 'lucide-react'
import { useAuth } from '../lib/auth'
import { Avatar, cx } from './ui'
import { ROLES } from '../lib/format'

const MENU = [
  { grupo: 'Mi espacio', items: [
    { a: '/', t: 'Inicio', i: Home },
    { a: '/mi-perfil', t: 'Mi perfil', i: User },
    { a: '/boletas', t: 'Mis boletas', i: Receipt },
  ]},
  { grupo: 'Personas', items: [
    { a: '/personas', t: 'Colaboradores', i: Users },
    { a: '/organigrama', t: 'Organigrama', i: Network },
    { a: '/asistencia', t: 'Asistencia', i: Clock },
    { a: '/solicitudes', t: 'Vacaciones y licencias', i: CalendarDays },
    { a: '/planilla', t: 'Planilla', i: Wallet, roles: ['admin'] },
  ]},
  { grupo: 'Desarrollo', items: [
    { a: '/desempeno', t: 'Desempeño', i: Trophy },
    { a: '/capacitaciones', t: 'Capacitaciones', i: GraduationCap },
  ]},
  { grupo: 'Comunicación', items: [
    { a: '/documentos', t: 'Documentos', i: FolderOpen },
    { a: '/encuestas', t: 'Encuestas', i: HeartPulse },
    { a: '/casos', t: 'Casos', i: MessageSquare },
  ]},
  { grupo: 'Administración', roles: ['admin'], items: [
    { a: '/informes', t: 'Informes', i: PieChart },
    { a: '/ajustes', t: 'Ajustes', i: Settings },
  ]},
]

export default function Layout() {
  const { yo, rol, empresa, salir } = useAuth()
  const [abierto, setAbierto] = useState(false)
  const [menuUsuario, setMenuUsuario] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const nav = useNavigate()

  const lateral = (
    <nav className="flex flex-col h-full">
      <div className="h-16 flex items-center gap-2 px-5 border-b border-slate-100">
        <div className="w-8 h-8 rounded-lg bg-marca-500 flex items-center justify-center text-white font-bold">
          {(empresa?.nombre_comercial || 'T')[0]}
        </div>
        <div className="leading-tight">
          <p className="font-semibold text-tinta-900">{empresa?.nombre_comercial || 'Talento'}</p>
          <p className="text-[11px] text-tinta-500">Gestión del talento</p>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto py-3 px-3 space-y-4">
        {MENU.filter((g) => !g.roles || g.roles.includes(rol)).map((g) => (
          <div key={g.grupo}>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-tinta-300 mb-1">{g.grupo}</p>
            {g.items
              .filter((it) => !it.roles || it.roles.includes(rol))
              .map((it) => (
                <NavLink
                  key={it.a}
                  to={it.a}
                  end={it.a === '/'}
                  onClick={() => setAbierto(false)}
                  className={({ isActive }) =>
                    cx(
                      'flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition',
                      isActive ? 'bg-marca-50 text-marca-700 font-medium' : 'text-tinta-700 hover:bg-slate-50'
                    )
                  }
                >
                  <it.i className="w-[18px] h-[18px]" />
                  {it.t}
                </NavLink>
              ))}
          </div>
        ))}
      </div>
      <div className="p-3 border-t border-slate-100">
        <button onClick={salir} className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-tinta-700 hover:bg-slate-50 w-full">
          <LogOut className="w-[18px] h-[18px]" /> Cerrar sesión
        </button>
      </div>
    </nav>
  )

  return (
    <div className="min-h-full flex">
      {/* Lateral escritorio */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-slate-200 fixed inset-y-0 left-0 no-print">{lateral}</aside>
      {/* Lateral móvil */}
      {abierto && (
        <div className="lg:hidden fixed inset-0 z-40 no-print">
          <div className="absolute inset-0 bg-tinta-900/40" onClick={() => setAbierto(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl">
            <button className="absolute right-3 top-4 p-1" onClick={() => setAbierto(false)}>
              <X className="w-5 h-5" />
            </button>
            {lateral}
          </aside>
        </div>
      )}

      <div className="flex-1 lg:ml-64 min-w-0">
        <header className="h-16 bg-white/80 backdrop-blur border-b border-slate-200 sticky top-0 z-30 flex items-center gap-3 px-4 sm:px-6 no-print">
          <button className="lg:hidden p-2 -ml-2" onClick={() => setAbierto(true)}>
            <Menu className="w-5 h-5" />
          </button>
          <form
            className="hidden sm:flex items-center gap-2 bg-slate-100 rounded-xl px-3 py-2 w-72"
            onSubmit={(e) => {
              e.preventDefault()
              nav(`/personas?q=${encodeURIComponent(busqueda)}`)
            }}
          >
            <Search className="w-4 h-4 text-tinta-500" />
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar colaborador..."
              className="bg-transparent text-sm outline-none flex-1"
            />
          </form>
          <div className="flex-1" />
          <div className="relative">
            <button onClick={() => setMenuUsuario((v) => !v)} className="flex items-center gap-2 rounded-xl px-2 py-1 hover:bg-slate-100">
              <Avatar persona={yo} tam={34} />
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-sm font-medium text-tinta-900">{yo?.nombres?.split(' ')[0]}</p>
                <p className="text-[11px] text-tinta-500">{ROLES[rol]}</p>
              </div>
              <ChevronDown className="w-4 h-4 text-tinta-500" />
            </button>
            {menuUsuario && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-slate-100 py-1" onMouseLeave={() => setMenuUsuario(false)}>
                <button className="w-full text-left px-4 py-2 text-sm hover:bg-slate-50" onClick={() => { setMenuUsuario(false); nav('/mi-perfil') }}>
                  Mi perfil
                </button>
                <button className="w-full text-left px-4 py-2 text-sm hover:bg-slate-50 text-red-600" onClick={salir}>
                  Cerrar sesión
                </button>
              </div>
            )}
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
