-- =========================================================
-- Funciones de apoyo, cálculo de planilla y seguridad (RLS)
-- =========================================================

-- ---------- Quién soy ----------
create or replace function public.yo() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.colaboradores where user_id = auth.uid() limit 1
$$;

create or replace function public.mi_rol() returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select rol from public.colaboradores where user_id = auth.uid() limit 1), 'ninguno')
$$;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.colaboradores where user_id = auth.uid() and rol = 'admin')
$$;

-- ¿El colaborador objetivo está debajo de mí en el organigrama (directo o indirecto)?
create or replace function public.es_subordinado(objetivo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  with recursive cadena as (
    select c.id, c.jefe_id, 1 as nivel from public.colaboradores c where c.id = objetivo
    union all
    select c.id, c.jefe_id, cadena.nivel + 1 from public.colaboradores c
      join cadena on c.id = cadena.jefe_id
    where cadena.nivel < 20
  )
  select exists (
    select 1 from cadena
    where cadena.jefe_id is not null
      and cadena.jefe_id = (select id from public.colaboradores where user_id = auth.uid() limit 1)
  )
$$;

create or replace function public.puede_ver(objetivo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select objetivo = public.yo() or public.es_admin() or public.es_subordinado(objetivo)
$$;

-- ---------- Vincular usuario nuevo con su ficha por correo ----------
create or replace function public.vincular_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.colaboradores
     set user_id = new.id
   where lower(email) = lower(new.email) and user_id is null;
  return new;
end $$;

create trigger al_crear_usuario
after insert on auth.users
for each row execute function public.vincular_usuario();

-- ---------- Impuesto de 5ta categoría (anual) ----------
create or replace function public.impuesto_quinta_anual(renta_neta numeric, uit numeric)
returns numeric language plpgsql immutable set search_path = '' as $$
declare
  tramos numeric[] := array[5, 20, 35, 45];
  tasas  numeric[] := array[0.08, 0.14, 0.17, 0.20, 0.30];
  restante numeric := greatest(renta_neta, 0);
  anterior numeric := 0;
  limite numeric;
  impuesto numeric := 0;
  i int;
begin
  for i in 1..4 loop
    limite := tramos[i] * uit;
    if restante <= 0 then exit; end if;
    impuesto := impuesto + least(restante, limite - anterior) * tasas[i];
    restante := restante - (limite - anterior);
    anterior := limite;
  end loop;
  if restante > 0 then
    impuesto := impuesto + restante * tasas[5];
  end if;
  return round(impuesto, 2);
end $$;

-- ---------- Cálculo de cada línea de planilla (régimen MYPE - microempresa) ----------
-- Microempresa (REMYPE): sin gratificaciones ni CTS; 15 días de vacaciones;
-- salud: EsSalud 9% o SIS (aporte fijo del empleador); pensión ONP 13% o AFP.
create or replace function public.calcular_linea_planilla() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  e public.empresa%rowtype;
  r public.remuneraciones%rowtype;
  a public.afp%rowtype;
  base numeric;
  valor_dia numeric;
  valor_hora numeric;
  renta_anual numeric;
begin
  select * into e from public.empresa where id = 1;
  select * into r from public.remuneraciones where colaborador_id = new.colaborador_id;
  if r.colaborador_id is null then
    raise exception 'El colaborador no tiene datos de remuneración';
  end if;

  new.sueldo_basico := r.sueldo_basico;
  new.asignacion_familiar := case when r.asignacion_familiar then round(e.rmv * 0.10, 2) else 0 end;
  base := new.sueldo_basico + new.asignacion_familiar;
  valor_dia := base / 30;
  valor_hora := valor_dia / 8;

  new.dias_laborados := greatest(30 - new.dias_falta, 0);
  new.descuento_faltas := round(valor_dia * new.dias_falta, 2);
  new.monto_horas_extra := round(valor_hora * 1.25 * new.horas_extra_25 + valor_hora * 1.35 * new.horas_extra_35, 2);
  new.total_ingresos := round(base + new.monto_horas_extra + new.bonificacion - new.descuento_faltas, 2);

  new.sistema_pension := r.sistema_pension;
  new.onp := 0; new.afp_aporte := 0; new.afp_seguro := 0; new.afp_comision := 0; new.afp_nombre := null;
  if r.sistema_pension = 'ONP' then
    new.onp := round(new.total_ingresos * e.tasa_onp, 2);
  elsif r.sistema_pension = 'AFP' then
    select * into a from public.afp where id = r.afp_id;
    new.afp_nombre := a.nombre;
    new.afp_aporte := round(new.total_ingresos * e.tasa_afp_aporte, 2);
    new.afp_seguro := round(least(new.total_ingresos, e.tope_seguro_afp) * e.tasa_afp_seguro, 2);
    new.afp_comision := round(new.total_ingresos * coalesce(a.comision_flujo, 0), 2);
  end if;

  -- 5ta categoría: proyección anual simple (12 remuneraciones, sin gratificaciones) menos 7 UIT
  renta_anual := (base + new.bonificacion) * 12 - 7 * e.uit;
  new.renta_quinta := round(public.impuesto_quinta_anual(renta_anual, e.uit) / 12, 2);

  new.total_descuentos := new.onp + new.afp_aporte + new.afp_seguro + new.afp_comision
                          + new.renta_quinta + new.otros_descuentos;
  new.neto_pagar := new.total_ingresos - new.total_descuentos;

  new.seguro_salud := r.seguro_salud;
  new.aporte_empleador := case
    when r.seguro_salud = 'SIS' then e.aporte_sis
    else round(greatest(new.total_ingresos, e.rmv) * e.tasa_essalud, 2)
  end;
  return new;
end $$;

create trigger calcular_planilla
before insert or update on public.planilla_detalle
for each row execute function public.calcular_linea_planilla();

-- Impedir cambios en planillas cerradas
create or replace function public.proteger_planilla_cerrada() returns trigger
language plpgsql set search_path = '' as $$
declare est text;
begin
  select estado into est from public.planillas
   where id = coalesce(new.planilla_id, old.planilla_id);
  if est = 'Cerrada' then
    raise exception 'La planilla está cerrada y no se puede modificar';
  end if;
  return coalesce(new, old);
end $$;

create trigger proteger_cerrada
before insert or update or delete on public.planilla_detalle
for each row execute function public.proteger_planilla_cerrada();

-- Generar planilla de un mes con todos los colaboradores activos
create or replace function public.generar_planilla(p_anio int, p_mes int) returns int
language plpgsql security definer set search_path = '' as $$
declare nuevo_id int;
begin
  if not public.es_admin() then raise exception 'Solo RR.HH. puede generar planillas'; end if;
  insert into public.planillas (anio, mes, fecha_pago)
  values (p_anio, p_mes, (make_date(p_anio, p_mes, 1) + interval '1 month - 1 day')::date)
  returning id into nuevo_id;

  insert into public.planilla_detalle (planilla_id, colaborador_id)
  select nuevo_id, c.id
    from public.colaboradores c
    join public.remuneraciones r on r.colaborador_id = c.id
   where c.estado = 'Activo';
  return nuevo_id;
end $$;

-- Recalcular (por ejemplo si cambió un sueldo)
create or replace function public.recalcular_planilla(p_planilla int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then raise exception 'Solo RR.HH.'; end if;
  update public.planilla_detalle set dias_falta = dias_falta where planilla_id = p_planilla;
end $$;

-- ---------- Asistencia: marcar entrada / salida ----------
create or replace function public.marcar_asistencia() returns text
language plpgsql security definer set search_path = '' as $$
declare
  mi uuid := public.yo();
  ahora timestamp := (now() at time zone 'America/Lima');
  hoy date := ahora::date;
  hora time := ahora::time(0);
  e public.empresa%rowtype;
  reg public.asistencias%rowtype;
begin
  if mi is null then raise exception 'Usuario sin ficha de colaborador'; end if;
  select * into e from public.empresa where id = 1;
  select * into reg from public.asistencias where colaborador_id = mi and fecha = hoy;
  if reg.id is null then
    insert into public.asistencias (colaborador_id, fecha, hora_entrada, estado)
    values (mi, hoy, hora,
      case when hora > e.hora_entrada + make_interval(mins => e.tolerancia_min) then 'Tardanza' else 'Puntual' end);
    return 'entrada';
  elsif reg.hora_salida is null then
    update public.asistencias set hora_salida = hora where id = reg.id;
    return 'salida';
  else
    return 'completo';
  end if;
end $$;

-- ---------- Encuestas: responder ----------
create or replace function public.responder_encuesta(p_encuesta int, p_respuestas jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mi uuid := public.yo();
  enc public.encuestas%rowtype;
  item jsonb;
begin
  select * into enc from public.encuestas where id = p_encuesta;
  if enc.id is null or enc.estado <> 'Activa' then raise exception 'La encuesta no está activa'; end if;
  if exists (select 1 from public.encuesta_participaciones where encuesta_id = p_encuesta and colaborador_id = mi) then
    raise exception 'Ya respondiste esta encuesta';
  end if;
  insert into public.encuesta_participaciones (encuesta_id, colaborador_id) values (p_encuesta, mi);
  for item in select * from jsonb_array_elements(p_respuestas) loop
    insert into public.encuesta_respuestas (encuesta_id, pregunta_id, colaborador_id, valor, texto)
    select p_encuesta, (item->>'pregunta_id')::int,
           case when enc.anonima then null else mi end,
           nullif(item->>'valor','')::int, nullif(item->>'texto','')
     where exists (select 1 from public.encuesta_preguntas where id = (item->>'pregunta_id')::int and encuesta_id = p_encuesta);
  end loop;
end $$;

-- ---------- Capacitaciones ----------
create or replace function public.marcar_material(p_curso int, p_material int) returns void
language plpgsql security definer set search_path = '' as $$
declare mi uuid := public.yo();
begin
  update public.inscripciones
     set materiales_vistos = case when p_material = any(materiales_vistos) then materiales_vistos
                                  else array_append(materiales_vistos, p_material) end,
         estado = case when estado = 'Inscrito' then 'En progreso' else estado end
   where curso_id = p_curso and colaborador_id = mi;
end $$;

create or replace function public.rendir_evaluacion(p_curso int, p_respuestas jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  mi uuid := public.yo();
  c public.cursos%rowtype;
  v_total int;
  v_buenas int;
  v_nota numeric;
  v_aprobado boolean;
  v_codigo text;
  insc public.inscripciones%rowtype;
begin
  select * into c from public.cursos where id = p_curso;
  select * into insc from public.inscripciones where curso_id = p_curso and colaborador_id = mi;
  if insc.id is null then raise exception 'No estás inscrito en este curso'; end if;
  if insc.estado = 'Aprobado' then raise exception 'Ya aprobaste este curso'; end if;

  select count(*) into v_total from public.curso_preguntas where curso_id = p_curso;
  if v_total = 0 then raise exception 'El curso no tiene evaluación'; end if;

  select count(*) into v_buenas
    from public.curso_preguntas p
    join public.curso_claves k on k.pregunta_id = p.id
   where p.curso_id = p_curso
     and (p_respuestas ->> p.id::text)::int = k.correcta;

  v_nota := round(v_buenas::numeric / v_total * 20, 1);
  v_aprobado := v_nota >= c.nota_minima;
  if v_aprobado then
    v_codigo := 'CERT-' || p_curso || '-' || upper(substr(md5(random()::text || mi::text), 1, 8));
  end if;

  update public.inscripciones
     set nota = v_nota, intentos = intentos + 1,
         estado = case when v_aprobado then 'Aprobado' else 'Desaprobado' end,
         fecha_aprobacion = case when v_aprobado then now() else null end,
         codigo_certificado = v_codigo
   where id = insc.id;

  return jsonb_build_object('nota', v_nota, 'aprobado', v_aprobado, 'correctas', v_buenas, 'total', v_total, 'codigo', v_codigo);
end $$;

-- Verificación pública de certificados
create or replace function public.verificar_certificado(p_codigo text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'colaborador', c.nombres || ' ' || c.apellidos,
    'curso', cu.titulo, 'horas', cu.horas, 'nota', i.nota, 'fecha', i.fecha_aprobacion)
  from public.inscripciones i
  join public.colaboradores c on c.id = i.colaborador_id
  join public.cursos cu on cu.id = i.curso_id
  where i.codigo_certificado = p_codigo
$$;

-- Saldo de vacaciones (régimen microempresa: 15 días por año)
create or replace function public.saldo_vacaciones(p_colaborador uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  ingreso date;
  dias_anio int;
  ganados numeric;
  usados int;
begin
  if not public.puede_ver(p_colaborador) then raise exception 'Sin permiso'; end if;
  select fecha_ingreso into ingreso from public.colaboradores where id = p_colaborador;
  select dias_vacaciones into dias_anio from public.empresa where id = 1;
  ganados := floor(((current_date - ingreso)::numeric / 365) * dias_anio);
  select coalesce(sum(dias), 0) into usados from public.solicitudes
   where colaborador_id = p_colaborador and tipo = 'Vacaciones' and estado = 'Aprobada';
  return jsonb_build_object('ganados', ganados, 'usados', usados, 'saldo', ganados - usados, 'dias_anio', dias_anio);
end $$;

-- Actualizar mis datos de contacto (autoservicio)
create or replace function public.actualizar_mi_perfil(p_telefono text, p_direccion text, p_contacto text, p_tel_emergencia text)
returns void language sql security definer set search_path = '' as $$
  update public.colaboradores
     set telefono = p_telefono, direccion = p_direccion,
         contacto_emergencia = p_contacto, telefono_emergencia = p_tel_emergencia
   where id = public.yo();
$$;

-- Al aprobar/rechazar solicitud, registrar aprobador
create or replace function public.registrar_aprobador() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.estado <> old.estado and new.estado in ('Aprobada','Rechazada') then
    new.aprobador_id := public.yo();
  end if;
  return new;
end $$;
create trigger aprobador_solicitud before update on public.solicitudes
for each row execute function public.registrar_aprobador();

-- Casos: actualizar fecha
create or replace function public.tocar_caso() returns trigger
language plpgsql set search_path = '' as $$
begin new.actualizado_en := now(); return new; end $$;
create trigger tocar_caso before update on public.casos
for each row execute function public.tocar_caso();

-- =========================================================
-- Permisos
-- =========================================================
revoke all on all tables in schema public from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
grant execute on function public.verificar_certificado(text) to anon;

-- Activar RLS en todas las tablas
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- Tablas de catálogo: todos leen, RR.HH. escribe
do $$
declare t text;
begin
  foreach t in array array['empresa','afp','sedes','areas','puestos','competencias','anuncios','ciclos_evaluacion'] loop
    execute format('create policy "leer" on public.%I for select to authenticated using (true)', t);
    execute format('create policy "admin escribe" on public.%I for all to authenticated using (public.es_admin()) with check (public.es_admin())', t);
  end loop;
end $$;

-- Colaboradores (directorio visible para todos; edita RR.HH.)
create policy "leer" on public.colaboradores for select to authenticated using (true);
create policy "admin escribe" on public.colaboradores for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- Remuneraciones: RR.HH. o uno mismo
create policy "leer propio o admin" on public.remuneraciones for select to authenticated
  using (public.es_admin() or colaborador_id = public.yo());
create policy "admin escribe" on public.remuneraciones for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- Planillas
create policy "leer" on public.planillas for select to authenticated using (public.es_admin() or estado = 'Cerrada');
create policy "admin escribe" on public.planillas for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "leer boleta" on public.planilla_detalle for select to authenticated using (
  public.es_admin() or (colaborador_id = public.yo()
    and exists (select 1 from public.planillas p where p.id = planilla_id and p.estado = 'Cerrada')));
create policy "admin escribe" on public.planilla_detalle for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- Asistencia
create policy "leer" on public.asistencias for select to authenticated using (public.puede_ver(colaborador_id));
create policy "admin escribe" on public.asistencias for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- Solicitudes
create policy "leer" on public.solicitudes for select to authenticated using (public.puede_ver(colaborador_id));
create policy "crear propia" on public.solicitudes for insert to authenticated
  with check (colaborador_id = public.yo() and estado = 'Pendiente');
create policy "aprobar" on public.solicitudes for update to authenticated
  using (public.es_admin() or public.es_subordinado(colaborador_id))
  with check (public.es_admin() or public.es_subordinado(colaborador_id));
create policy "anular pendiente" on public.solicitudes for delete to authenticated
  using ((colaborador_id = public.yo() and estado = 'Pendiente') or public.es_admin());

-- Evaluaciones de desempeño
create policy "leer" on public.evaluaciones for select to authenticated using (public.puede_ver(colaborador_id));
create policy "evaluar" on public.evaluaciones for all to authenticated
  using (public.es_admin() or public.es_subordinado(colaborador_id))
  with check (public.es_admin() or public.es_subordinado(colaborador_id));

-- Objetivos / KPI (los de empresa tienen colaborador nulo)
create policy "leer" on public.objetivos for select to authenticated
  using (colaborador_id is null or public.puede_ver(colaborador_id));
create policy "gestionar" on public.objetivos for all to authenticated
  using (public.es_admin() or public.puede_ver(colaborador_id))
  with check (public.es_admin() or (colaborador_id is not null and public.puede_ver(colaborador_id)));

-- Cursos y materiales
create policy "leer" on public.cursos for select to authenticated using (publicado or public.es_admin());
create policy "admin escribe" on public.cursos for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "leer" on public.curso_materiales for select to authenticated using (true);
create policy "admin escribe" on public.curso_materiales for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "leer" on public.curso_preguntas for select to authenticated using (true);
create policy "admin escribe" on public.curso_preguntas for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "solo admin" on public.curso_claves for all to authenticated using (public.es_admin()) with check (public.es_admin());

create policy "leer" on public.inscripciones for select to authenticated using (public.puede_ver(colaborador_id));
create policy "inscribirse" on public.inscripciones for insert to authenticated
  with check (public.es_admin() or (colaborador_id = public.yo() and estado = 'Inscrito' and nota is null and codigo_certificado is null));
create policy "admin gestiona" on public.inscripciones for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "admin elimina" on public.inscripciones for delete to authenticated using (public.es_admin());

-- Documentos
create policy "leer" on public.documentos for select to authenticated using (publicado or public.es_admin());
create policy "admin escribe" on public.documentos for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "leer" on public.documento_lecturas for select to authenticated using (colaborador_id = public.yo() or public.es_admin());
create policy "confirmar" on public.documento_lecturas for insert to authenticated with check (colaborador_id = public.yo());

-- Encuestas
create policy "leer" on public.encuestas for select to authenticated using (estado <> 'Borrador' or public.es_admin());
create policy "admin escribe" on public.encuestas for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "leer" on public.encuesta_preguntas for select to authenticated using (true);
create policy "admin escribe" on public.encuesta_preguntas for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy "leer" on public.encuesta_participaciones for select to authenticated using (colaborador_id = public.yo() or public.es_admin());
create policy "leer" on public.encuesta_respuestas for select to authenticated using (public.es_admin());

-- Casos
create policy "leer" on public.casos for select to authenticated
  using (creado_por = public.yo() or asignado_a = public.yo() or public.es_admin());
create policy "crear" on public.casos for insert to authenticated with check (creado_por = public.yo());
create policy "gestionar" on public.casos for update to authenticated
  using (public.es_admin() or asignado_a = public.yo()) with check (public.es_admin() or asignado_a = public.yo());
create policy "admin elimina" on public.casos for delete to authenticated using (public.es_admin());

create policy "leer" on public.caso_comentarios for select to authenticated using (
  exists (select 1 from public.casos c where c.id = caso_id
          and (c.creado_por = public.yo() or c.asignado_a = public.yo() or public.es_admin()))
  and (not interno or public.es_admin()));
create policy "comentar" on public.caso_comentarios for insert to authenticated with check (
  autor_id = public.yo()
  and (not interno or public.es_admin())
  and exists (select 1 from public.casos c where c.id = caso_id
          and (c.creado_por = public.yo() or c.asignado_a = public.yo() or public.es_admin())));

-- =========================================================
-- Almacenamiento de archivos
-- =========================================================
insert into storage.buckets (id, name, public) values
  ('documentos', 'documentos', false),
  ('materiales', 'materiales', false),
  ('fotos', 'fotos', true)
on conflict (id) do nothing;

create policy "leer archivos internos" on storage.objects for select to authenticated
  using (bucket_id in ('documentos','materiales','fotos'));
create policy "admin sube archivos" on storage.objects for insert to authenticated
  with check (bucket_id in ('documentos','materiales','fotos') and public.es_admin());
create policy "admin actualiza archivos" on storage.objects for update to authenticated
  using (bucket_id in ('documentos','materiales','fotos') and public.es_admin());
create policy "admin borra archivos" on storage.objects for delete to authenticated
  using (bucket_id in ('documentos','materiales','fotos') and public.es_admin());
