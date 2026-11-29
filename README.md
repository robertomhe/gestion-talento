# Talento · Plataforma de gestión del talento

Aplicación web para gestionar colaboradores de una microempresa peruana (versión de prueba con datos ficticios de **Andina Servicios S.A.C.**).

## Módulos

| Módulo | Qué hace |
|---|---|
| Inicio | Saludo, marcación de asistencia, pendientes, KPI, anuncios y cumpleaños |
| Colaboradores | Directorio, ficha con pestañas (personal, puesto, compensación, licencias, desempeño, asistencia, cursos, boletas) |
| Organigrama | Jerarquía por jefe directo, áreas, puestos y sedes |
| Asistencia | Marcación de entrada/salida, vista por día y resumen mensual |
| Vacaciones y licencias | Solicitudes, aprobación por el jefe, saldo (15 días/año) y calendario |
| Planilla | Cálculo mensual régimen microempresa: ONP/AFP, 5ta categoría, EsSalud/SIS, horas extra, faltas; boletas imprimibles y exportación CSV |
| Desempeño | Ciclos de evaluación por competencias, objetivos y KPI |
| Capacitaciones | Cursos con materiales, evaluación, nota y certificado verificable |
| Documentos | Reglamentos, políticas y procedimientos con confirmación de lectura |
| Encuestas | Clima laboral y pulso, anónimas, con resultados y gráficos |
| Casos | Consultas y solicitudes a RR.HH. con conversación y notas internas |
| Informes / Ajustes | Indicadores y parámetros legales (RMV, UIT, tasas) |

## Roles

- **Admin RR.HH.**: acceso total.
- **Jefe**: ve y gestiona a su equipo (directo e indirecto).
- **Colaborador**: autoservicio (su ficha, boletas, vacaciones, cursos, encuestas, casos).

La seguridad se aplica en la base de datos (Row Level Security de Supabase).

## Tecnología

- **React + Vite**: la interfaz (página web).
- **Supabase**: base de datos, inicio de sesión y archivos.
- **Render**: hosting gratuito como sitio estático.

## Desarrollo local

```bash
cp .env.example .env   # coloca la URL y la clave pública de Supabase
npm install
npm run dev
```

La base de datos se crea con los scripts de `supabase/migrations` en orden.

## Nuevos usuarios

1. RR.HH. registra al colaborador (con su correo) en **Colaboradores → Nuevo colaborador**.
2. La persona entra a la plataforma, elige **Crear cuenta** y usa ese mismo correo.
3. Al confirmar su correo, su cuenta queda vinculada automáticamente a su ficha.

> Los cálculos de planilla son referenciales. Verifícalos con tu contador antes de usarlos en producción.
