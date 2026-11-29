-- =========================================================
-- Gestión del Talento: esquema principal
-- =========================================================

-- ---------- Configuración de la empresa ----------
create table public.empresa (
  id int primary key default 1 check (id = 1),
  razon_social text not null,
  nombre_comercial text,
  ruc text,
  regimen text not null default 'MICROEMPRESA',
  direccion text,
  rmv numeric(10,2) not null default 1130,          -- Remuneración mínima vital
  uit numeric(10,2) not null default 5500,          -- UIT del año
  tasa_essalud numeric(6,4) not null default 0.09,
  aporte_sis numeric(10,2) not null default 15,     -- aporte mensual empleador SIS microempresa
  tasa_onp numeric(6,4) not null default 0.13,
  tasa_afp_aporte numeric(6,4) not null default 0.10,
  tasa_afp_seguro numeric(6,4) not null default 0.0137,
  tope_seguro_afp numeric(10,2) not null default 12234.47,
  dias_vacaciones int not null default 15,
  hora_entrada time not null default '09:00',
  tolerancia_min int not null default 10
);

create table public.afp (
  id serial primary key,
  nombre text not null unique,
  comision_flujo numeric(6,4) not null
);

-- ---------- Estructura organizacional ----------
create table public.sedes (
  id serial primary key,
  nombre text not null,
  direccion text,
  ciudad text
);

create table public.areas (
  id serial primary key,
  nombre text not null,
  descripcion text,
  area_padre_id int references public.areas(id) on delete set null,
  color text default '#4f7cff'
);

create table public.puestos (
  id serial primary key,
  nombre text not null,
  area_id int references public.areas(id) on delete set null,
  descripcion text,
  nivel text default 'Analista'
);

-- ---------- Colaboradores ----------
create table public.colaboradores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  codigo text unique,
  nombres text not null,
  apellidos text not null,
  tipo_documento text not null default 'DNI',
  numero_documento text,
  email text unique,
  telefono text,
  fecha_nacimiento date,
  genero text,
  direccion text,
  estado_civil text,
  fecha_ingreso date not null default current_date,
  fecha_cese date,
  tipo_contrato text default 'Plazo indeterminado',
  area_id int references public.areas(id) on delete set null,
  puesto_id int references public.puestos(id) on delete set null,
  sede_id int references public.sedes(id) on delete set null,
  jefe_id uuid references public.colaboradores(id) on delete set null,
  rol text not null default 'colaborador' check (rol in ('admin','jefe','colaborador')),
  estado text not null default 'Activo' check (estado in ('Activo','Cesado','Suspendido')),
  foto_url text,
  contacto_emergencia text,
  telefono_emergencia text,
  creado_en timestamptz not null default now()
);

-- Datos sensibles de remuneración (separados por seguridad)
create table public.remuneraciones (
  colaborador_id uuid primary key references public.colaboradores(id) on delete cascade,
  sueldo_basico numeric(10,2) not null default 1130,
  asignacion_familiar boolean not null default false,
  sistema_pension text not null default 'ONP' check (sistema_pension in ('ONP','AFP','SIN')),
  afp_id int references public.afp(id),
  cuspp text,
  seguro_salud text not null default 'ESSALUD' check (seguro_salud in ('ESSALUD','SIS')),
  banco text,
  cuenta_bancaria text,
  actualizado_en timestamptz not null default now()
);

-- ---------- Planilla ----------
create table public.planillas (
  id serial primary key,
  anio int not null,
  mes int not null check (mes between 1 and 12),
  estado text not null default 'Borrador' check (estado in ('Borrador','Cerrada')),
  fecha_pago date,
  creado_en timestamptz not null default now(),
  unique (anio, mes)
);

create table public.planilla_detalle (
  id serial primary key,
  planilla_id int not null references public.planillas(id) on delete cascade,
  colaborador_id uuid not null references public.colaboradores(id) on delete cascade,
  -- variables del mes
  dias_laborados int not null default 30,
  dias_falta int not null default 0,
  horas_extra_25 numeric(6,2) not null default 0,
  horas_extra_35 numeric(6,2) not null default 0,
  bonificacion numeric(10,2) not null default 0,
  otros_descuentos numeric(10,2) not null default 0,
  -- calculados
  sueldo_basico numeric(10,2) not null default 0,
  asignacion_familiar numeric(10,2) not null default 0,
  monto_horas_extra numeric(10,2) not null default 0,
  descuento_faltas numeric(10,2) not null default 0,
  total_ingresos numeric(10,2) not null default 0,
  sistema_pension text,
  afp_nombre text,
  onp numeric(10,2) not null default 0,
  afp_aporte numeric(10,2) not null default 0,
  afp_seguro numeric(10,2) not null default 0,
  afp_comision numeric(10,2) not null default 0,
  renta_quinta numeric(10,2) not null default 0,
  total_descuentos numeric(10,2) not null default 0,
  neto_pagar numeric(10,2) not null default 0,
  seguro_salud text,
  aporte_empleador numeric(10,2) not null default 0,
  unique (planilla_id, colaborador_id)
);

-- ---------- Asistencia ----------
create table public.asistencias (
  id serial primary key,
  colaborador_id uuid not null references public.colaboradores(id) on delete cascade,
  fecha date not null default current_date,
  hora_entrada time,
  hora_salida time,
  estado text not null default 'Puntual' check (estado in ('Puntual','Tardanza','Falta','Justificada')),
  observacion text,
  unique (colaborador_id, fecha)
);

-- ---------- Vacaciones y licencias ----------
create table public.solicitudes (
  id serial primary key,
  colaborador_id uuid not null references public.colaboradores(id) on delete cascade,
  tipo text not null check (tipo in ('Vacaciones','Descanso médico','Licencia con goce','Licencia sin goce','Permiso','Otro')),
  fecha_inicio date not null,
  fecha_fin date not null,
  dias int generated always as ((fecha_fin - fecha_inicio) + 1) stored,
  motivo text,
  estado text not null default 'Pendiente' check (estado in ('Pendiente','Aprobada','Rechazada')),
  aprobador_id uuid references public.colaboradores(id),
  comentario_aprobador text,
  creado_en timestamptz not null default now(),
  check (fecha_fin >= fecha_inicio)
);

-- ---------- Desempeño ----------
create table public.ciclos_evaluacion (
  id serial primary key,
  nombre text not null,
  fecha_inicio date not null,
  fecha_fin date not null,
  estado text not null default 'Abierto' check (estado in ('Abierto','Cerrado'))
);

create table public.competencias (
  id serial primary key,
  nombre text not null,
  descripcion text
);

create table public.evaluaciones (
  id serial primary key,
  ciclo_id int not null references public.ciclos_evaluacion(id) on delete cascade,
  colaborador_id uuid not null references public.colaboradores(id) on delete cascade,
  evaluador_id uuid references public.colaboradores(id),
  puntajes jsonb not null default '{}'::jsonb,   -- { competencia_id: 1..5 }
  puntaje_final numeric(4,2),
  fortalezas text,
  oportunidades text,
  estado text not null default 'Pendiente' check (estado in ('Pendiente','Completada')),
  actualizado_en timestamptz not null default now(),
  unique (ciclo_id, colaborador_id)
);

create table public.objetivos (
  id serial primary key,
  colaborador_id uuid references public.colaboradores(id) on delete cascade,
  titulo text not null,
  descripcion text,
  tipo text not null default 'Objetivo' check (tipo in ('Objetivo','KPI')),
  meta text,
  progreso int not null default 0 check (progreso between 0 and 100),
  fecha_limite date,
  estado text not null default 'En curso' check (estado in ('En curso','Completado','Cancelado'))
);

-- ---------- Capacitaciones ----------
create table public.cursos (
  id serial primary key,
  titulo text not null,
  descripcion text,
  categoria text default 'General',
  modalidad text default 'Virtual',
  instructor text,
  horas numeric(5,1) default 1,
  nota_minima int not null default 14,  -- escala vigesimal
  obligatorio boolean not null default false,
  publicado boolean not null default true,
  imagen_color text default '#4f7cff',
  creado_en timestamptz not null default now()
);

create table public.curso_materiales (
  id serial primary key,
  curso_id int not null references public.cursos(id) on delete cascade,
  orden int not null default 1,
  titulo text not null,
  tipo text not null default 'Lectura' check (tipo in ('Lectura','Video','Archivo','Enlace')),
  contenido text,        -- texto de la lectura
  url text,              -- video, enlace o archivo
  duracion_min int default 10
);

create table public.curso_preguntas (
  id serial primary key,
  curso_id int not null references public.cursos(id) on delete cascade,
  orden int not null default 1,
  pregunta text not null,
  opciones jsonb not null  -- ["a","b","c","d"]
);

-- Respuestas correctas (solo visibles para RR.HH.)
create table public.curso_claves (
  pregunta_id int primary key references public.curso_preguntas(id) on delete cascade,
  correcta int not null    -- índice de la opción correcta (0..n)
);

create table public.inscripciones (
  id serial primary key,
  curso_id int not null references public.cursos(id) on delete cascade,
  colaborador_id uuid not null references public.colaboradores(id) on delete cascade,
  estado text not null default 'Inscrito' check (estado in ('Inscrito','En progreso','Aprobado','Desaprobado')),
  materiales_vistos int[] not null default '{}',
  nota numeric(4,1),
  intentos int not null default 0,
  fecha_inscripcion timestamptz not null default now(),
  fecha_aprobacion timestamptz,
  codigo_certificado text unique,
  unique (curso_id, colaborador_id)
);

-- ---------- Documentos (reglamentos, políticas) ----------
create table public.documentos (
  id serial primary key,
  titulo text not null,
  categoria text not null default 'Política' check (categoria in ('Reglamento','Política','Procedimiento','Formato','Comunicado','Otro')),
  descripcion text,
  contenido text,
  archivo_path text,
  archivo_nombre text,
  version text default '1.0',
  fecha_vigencia date default current_date,
  requiere_confirmacion boolean not null default false,
  publicado boolean not null default true,
  creado_en timestamptz not null default now()
);

create table public.documento_lecturas (
  documento_id int not null references public.documentos(id) on delete cascade,
  colaborador_id uuid not null references public.colaboradores(id) on delete cascade,
  fecha timestamptz not null default now(),
  primary key (documento_id, colaborador_id)
);

-- ---------- Encuestas ----------
create table public.encuestas (
  id serial primary key,
  titulo text not null,
  descripcion text,
  anonima boolean not null default true,
  estado text not null default 'Activa' check (estado in ('Borrador','Activa','Finalizada')),
  fecha_cierre date,
  creado_en timestamptz not null default now()
);

create table public.encuesta_preguntas (
  id serial primary key,
  encuesta_id int not null references public.encuestas(id) on delete cascade,
  orden int not null default 1,
  pregunta text not null,
  tipo text not null default 'Escala' check (tipo in ('Escala','Texto'))
);

create table public.encuesta_participaciones (
  encuesta_id int not null references public.encuestas(id) on delete cascade,
  colaborador_id uuid not null references public.colaboradores(id) on delete cascade,
  fecha timestamptz not null default now(),
  primary key (encuesta_id, colaborador_id)
);

create table public.encuesta_respuestas (
  id serial primary key,
  encuesta_id int not null references public.encuestas(id) on delete cascade,
  pregunta_id int not null references public.encuesta_preguntas(id) on delete cascade,
  colaborador_id uuid references public.colaboradores(id) on delete set null, -- nulo si es anónima
  valor int check (valor between 1 and 5),
  texto text,
  fecha timestamptz not null default now()
);

-- ---------- Casos ----------
create table public.casos (
  id serial primary key,
  titulo text not null,
  descripcion text,
  categoria text not null default 'Consulta' check (categoria in ('Consulta','Solicitud de equipo','Planilla','Reclamo','Denuncia','Otro')),
  prioridad text not null default 'Media' check (prioridad in ('Baja','Media','Alta')),
  estado text not null default 'Abierto' check (estado in ('Abierto','En proceso','En espera','Resuelto')),
  creado_por uuid not null references public.colaboradores(id) on delete cascade,
  asignado_a uuid references public.colaboradores(id),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create table public.caso_comentarios (
  id serial primary key,
  caso_id int not null references public.casos(id) on delete cascade,
  autor_id uuid not null references public.colaboradores(id) on delete cascade,
  texto text not null,
  interno boolean not null default false,  -- nota interna solo RR.HH.
  creado_en timestamptz not null default now()
);

-- ---------- Anuncios (inicio) ----------
create table public.anuncios (
  id serial primary key,
  titulo text not null,
  contenido text,
  fecha date not null default current_date
);

-- Índices
create index on public.colaboradores (jefe_id);
create index on public.colaboradores (area_id);
create index on public.planilla_detalle (colaborador_id);
create index on public.asistencias (fecha);
create index on public.solicitudes (colaborador_id);
create index on public.inscripciones (colaborador_id);
create index on public.casos (creado_por);
create index on public.caso_comentarios (caso_id);
create index on public.encuesta_respuestas (encuesta_id);
create index on public.evaluaciones (colaborador_id);
create index on public.objetivos (colaborador_id);
