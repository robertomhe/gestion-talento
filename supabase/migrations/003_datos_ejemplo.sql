-- =========================================================
-- Datos de ejemplo: empresa ficticia "Andina Servicios S.A.C."
-- =========================================================
insert into public.empresa (razon_social, nombre_comercial, ruc, regimen, direccion)
values ('Andina Servicios S.A.C.', 'Andina', '20600000001', 'MICROEMPRESA', 'Av. Larco 123, Miraflores, Lima');

insert into public.afp (id, nombre, comision_flujo) values
  (1, 'Habitat', 0.0147), (2, 'Integra', 0.0155), (3, 'Prima', 0.0160), (4, 'Profuturo', 0.0169);
select setval('public.afp_id_seq', 4);

insert into public.sedes (id, nombre, direccion, ciudad) values
  (1, 'Oficina principal', 'Av. Larco 123, Miraflores', 'Lima'),
  (2, 'Sucursal Arequipa', 'Calle Mercaderes 456, Cercado', 'Arequipa');

insert into public.areas (id, nombre, descripcion, area_padre_id, color) values
  (1, 'Gerencia General', 'Dirección de la empresa', null, '#6d5dfc'),
  (2, 'Recursos Humanos', 'Gestión del talento y planilla', 1, '#22a06b'),
  (3, 'Operaciones', 'Prestación del servicio y soporte', 1, '#f59e0b'),
  (4, 'Comercial', 'Ventas y atención de clientes', 1, '#e5484d');

insert into public.puestos (id, nombre, area_id, nivel) values
  (1, 'Gerente General', 1, 'Gerencia'),
  (2, 'Jefa de Recursos Humanos', 2, 'Jefatura'),
  (3, 'Asistente de RR.HH. y Planillas', 2, 'Asistente'),
  (4, 'Jefe de Operaciones', 3, 'Jefatura'),
  (5, 'Asistente de Operaciones', 3, 'Asistente'),
  (6, 'Técnico de Soporte', 3, 'Técnico'),
  (7, 'Jefa Comercial', 4, 'Jefatura'),
  (8, 'Ejecutivo de Ventas', 4, 'Analista');
select setval('public.sedes_id_seq', 2), setval('public.areas_id_seq', 4), setval('public.puestos_id_seq', 8);

insert into public.colaboradores
  (id, codigo, nombres, apellidos, numero_documento, email, telefono, fecha_nacimiento, genero, direccion, estado_civil,
   fecha_ingreso, tipo_contrato, area_id, puesto_id, sede_id, jefe_id, rol, contacto_emergencia, telefono_emergencia)
values
  ('00000000-0000-0000-0000-000000000001','EMP-001','Carlos Alberto','Mendoza Ríos','40123456','gerencia@demo.pe','987 111 001','1980-03-14','Masculino','Calle Los Pinos 120, San Isidro','Casado','2019-02-01','Plazo indeterminado',1,1,1,null,'jefe','Patricia Ríos','987 222 001'),
  ('00000000-0000-0000-0000-000000000002','EMP-002','Lucía','Fernández Torres','45678912','admin@demo.pe','987 111 002','1988-07-22','Femenino','Jr. Huiracocha 845, Jesús María','Soltera','2020-05-04','Plazo indeterminado',2,2,1,'00000000-0000-0000-0000-000000000001','admin','Rosa Torres','987 222 002'),
  ('00000000-0000-0000-0000-000000000003','EMP-003','Jorge Luis','Quispe Huamán','42345678','jefe@demo.pe','987 111 003','1985-11-02','Masculino','Av. Brasil 2300, Pueblo Libre','Casado','2020-09-15','Plazo indeterminado',3,4,1,'00000000-0000-0000-0000-000000000001','jefe','Carmen Huamán','987 222 003'),
  ('00000000-0000-0000-0000-000000000004','EMP-004','Ana Sofía','Torres Salazar','46789123','ana.torres@demo.pe','987 111 004','1990-01-30','Femenino','Calle Mercaderes 210, Arequipa','Casada','2021-03-01','Plazo indeterminado',4,7,2,'00000000-0000-0000-0000-000000000001','jefe','Luis Salazar','987 222 004'),
  ('00000000-0000-0000-0000-000000000005','EMP-005','Miguel Ángel','Rojas Paredes','72345612','colaborador@demo.pe','987 111 005','1997-05-18','Masculino','Av. Universitaria 1550, Los Olivos','Soltero','2023-01-16','Plazo fijo',3,5,1,'00000000-0000-0000-0000-000000000003','colaborador','Elena Paredes','987 222 005'),
  ('00000000-0000-0000-0000-000000000006','EMP-006','Rosa Elena','Huamán Castillo','73456789','rosa.huaman@demo.pe','987 111 006','1999-09-09','Femenino','Jr. Cusco 330, Breña','Soltera','2024-04-01','Plazo fijo',3,6,1,'00000000-0000-0000-0000-000000000003','colaborador','Juana Castillo','987 222 006'),
  ('00000000-0000-0000-0000-000000000007','EMP-007','Diego Armando','Castro Ñahui','71234598','diego.castro@demo.pe','987 111 007','1995-12-05','Masculino','Urb. Cayma Mz B Lt 4, Arequipa','Conviviente','2022-08-01','Plazo indeterminado',4,8,2,'00000000-0000-0000-0000-000000000004','colaborador','Milagros Ñahui','987 222 007'),
  ('00000000-0000-0000-0000-000000000008','EMP-008','Valeria','Chávez Pinto','74561238','valeria.chavez@demo.pe','987 111 008','1996-04-27','Femenino','Av. Arequipa 3400, Lince','Casada','2022-02-14','Plazo indeterminado',2,3,1,'00000000-0000-0000-0000-000000000002','colaborador','Pedro Pinto','987 222 008');

insert into public.remuneraciones (colaborador_id, sueldo_basico, asignacion_familiar, sistema_pension, afp_id, cuspp, seguro_salud, banco, cuenta_bancaria) values
  ('00000000-0000-0000-0000-000000000001', 6500, true,  'AFP', 3, '612345CMRIO1', 'ESSALUD', 'BCP', '191-0000001-0-01'),
  ('00000000-0000-0000-0000-000000000002', 4200, false, 'AFP', 2, '623456LFTOR2', 'ESSALUD', 'BCP', '191-0000002-0-02'),
  ('00000000-0000-0000-0000-000000000003', 3800, true,  'ONP', null, null, 'ESSALUD', 'Interbank', '200-3000000003'),
  ('00000000-0000-0000-0000-000000000004', 3800, true,  'AFP', 1, '634567ATSAL4', 'ESSALUD', 'BBVA', '0011-0000-04'),
  ('00000000-0000-0000-0000-000000000005', 1500, false, 'ONP', null, null, 'ESSALUD', 'BCP', '191-0000005-0-05'),
  ('00000000-0000-0000-0000-000000000006', 1130, false, 'ONP', null, null, 'SIS', 'Banco de la Nación', '04-000-000006'),
  ('00000000-0000-0000-0000-000000000007', 1800, true,  'AFP', 4, '645678DCNAH7', 'ESSALUD', 'Interbank', '200-3000000007'),
  ('00000000-0000-0000-0000-000000000008', 2000, true,  'AFP', 2, '656789VCPIN8', 'ESSALUD', 'BCP', '191-0000008-0-08');

-- ---------- Usuarios demo (contraseña: Demo2026!) ----------
do $$
declare
  u record;
begin
  for u in select * from (values
    ('10000000-0000-0000-0000-000000000002'::uuid, 'admin@demo.pe'),
    ('10000000-0000-0000-0000-000000000003'::uuid, 'jefe@demo.pe'),
    ('10000000-0000-0000-0000-000000000005'::uuid, 'colaborador@demo.pe')
  ) as t(id, email) loop
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, reauthentication_token, phone_change, phone_change_token)
    values ('00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
      extensions.crypt('Demo2026!', extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '', '', '', '', '');
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (u.id::text, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true), 'email', now(), now(), now());
  end loop;
end $$;

-- ---------- Planillas: septiembre y octubre cerradas, noviembre en borrador ----------
insert into public.planillas (id, anio, mes, estado, fecha_pago) values
  (1, 2026, 9, 'Borrador', '2026-09-30'),
  (2, 2026, 10, 'Borrador', '2026-10-31'),
  (3, 2026, 11, 'Borrador', '2026-11-30');
select setval('public.planillas_id_seq', 3);

insert into public.planilla_detalle (planilla_id, colaborador_id)
select p.id, c.id from public.planillas p cross join public.colaboradores c;

update public.planilla_detalle set horas_extra_25 = 6, horas_extra_35 = 2
 where planilla_id = 2 and colaborador_id = '00000000-0000-0000-0000-000000000005';
update public.planilla_detalle set dias_falta = 1
 where planilla_id = 2 and colaborador_id = '00000000-0000-0000-0000-000000000006';
update public.planilla_detalle set bonificacion = 350
 where planilla_id in (2,3) and colaborador_id = '00000000-0000-0000-0000-000000000007';
update public.planilla_detalle set horas_extra_25 = 4
 where planilla_id = 3 and colaborador_id = '00000000-0000-0000-0000-000000000003';

update public.planillas set estado = 'Cerrada' where id in (1, 2);

-- ---------- Asistencia: últimas 3 semanas (días hábiles) ----------
insert into public.asistencias (colaborador_id, fecha, hora_entrada, hora_salida, estado)
select c.id, d::date,
  case when (abs(hashtext(c.id::text || d::text)) % 10) = 0 then '09:25'::time
       else time '08:40' + make_interval(mins => abs(hashtext(d::text || c.codigo)) % 28) end,
  time '18:00' + make_interval(mins => abs(hashtext(c.codigo || d::text)) % 40),
  case when (abs(hashtext(c.id::text || d::text)) % 10) = 0 then 'Tardanza' else 'Puntual' end
from public.colaboradores c
cross join generate_series(date '2026-11-06', date '2026-11-27', interval '1 day') d
where extract(isodow from d) < 6;

-- ---------- Vacaciones y licencias ----------
insert into public.solicitudes (colaborador_id, tipo, fecha_inicio, fecha_fin, motivo, estado, aprobador_id, comentario_aprobador) values
  ('00000000-0000-0000-0000-000000000005','Vacaciones','2026-12-21','2026-12-30','Viaje familiar por fiestas','Pendiente',null,null),
  ('00000000-0000-0000-0000-000000000006','Descanso médico','2026-10-12','2026-10-13','Cuadro gripal, adjunto certificado médico','Aprobada','00000000-0000-0000-0000-000000000003','Que te mejores'),
  ('00000000-0000-0000-0000-000000000007','Vacaciones','2026-08-03','2026-08-09','Vacaciones de medio año','Aprobada','00000000-0000-0000-0000-000000000004',null),
  ('00000000-0000-0000-0000-000000000008','Permiso','2026-12-04','2026-12-04','Trámite personal en RENIEC','Pendiente',null,null),
  ('00000000-0000-0000-0000-000000000003','Vacaciones','2026-07-13','2026-07-24','Vacaciones','Aprobada','00000000-0000-0000-0000-000000000001',null);

-- ---------- Desempeño ----------
insert into public.competencias (id, nombre, descripcion) values
  (1, 'Orientación a resultados', 'Cumple metas con calidad y en el plazo acordado'),
  (2, 'Trabajo en equipo', 'Colabora y comparte información con sus compañeros'),
  (3, 'Comunicación', 'Se expresa con claridad y escucha activamente'),
  (4, 'Orientación al cliente', 'Entiende y atiende las necesidades del cliente'),
  (5, 'Iniciativa', 'Propone mejoras y actúa sin esperar instrucciones');
select setval('public.competencias_id_seq', 5);

insert into public.ciclos_evaluacion (id, nombre, fecha_inicio, fecha_fin, estado) values
  (1, 'Evaluación 2026 - Primer semestre', '2026-06-01', '2026-07-15', 'Cerrado'),
  (2, 'Evaluación 2026 - Segundo semestre', '2026-11-15', '2026-12-20', 'Abierto');
select setval('public.ciclos_evaluacion_id_seq', 2);

insert into public.evaluaciones (ciclo_id, colaborador_id, evaluador_id, puntajes, puntaje_final, fortalezas, oportunidades, estado) values
  (1,'00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','{"1":5,"2":4,"3":5,"4":4,"5":4}',4.4,'Lideró la implementación del reglamento interno.','Delegar más tareas operativas.','Completada'),
  (1,'00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001','{"1":4,"2":4,"3":3,"4":4,"5":4}',3.8,'Excelente manejo de incidencias.','Mejorar reportes semanales.','Completada'),
  (1,'00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000001','{"1":5,"2":4,"3":4,"4":5,"5":5}',4.6,'Superó la meta comercial del semestre.','Documentar procesos de venta.','Completada'),
  (1,'00000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000003','{"1":4,"2":5,"3":4,"4":3,"5":3}',3.8,'Muy colaborativo con el equipo.','Tomar más iniciativa en mejoras.','Completada'),
  (1,'00000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-000000000003','{"1":3,"2":4,"3":3,"4":4,"5":3}',3.4,'Buena disposición y puntualidad.','Fortalecer conocimientos técnicos.','Completada'),
  (1,'00000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-000000000004','{"1":4,"2":3,"3":4,"4":5,"5":4}',4.0,'Gran relación con clientes.','Mejorar registro en el CRM.','Completada'),
  (1,'00000000-0000-0000-0000-000000000008','00000000-0000-0000-0000-000000000002','{"1":4,"2":5,"3":4,"4":4,"5":4}',4.2,'Planillas siempre a tiempo.','Aprender herramientas de análisis.','Completada'),
  (2,'00000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000003','{}',null,null,null,'Pendiente'),
  (2,'00000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-000000000003','{}',null,null,null,'Pendiente'),
  (2,'00000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-000000000004','{"1":4,"2":4,"3":4,"4":5,"5":4}',4.2,'Mantiene la cartera de clientes.','Prospectar nuevos sectores.','Completada'),
  (2,'00000000-0000-0000-0000-000000000008','00000000-0000-0000-0000-000000000002','{}',null,null,null,'Pendiente');

insert into public.objetivos (colaborador_id, titulo, tipo, meta, progreso, fecha_limite) values
  (null, 'Mantener rotación de personal menor al 10% anual', 'KPI', '< 10%', 85, '2026-12-31'),
  (null, 'Lograr 90% de cumplimiento del plan de capacitación', 'KPI', '90%', 62, '2026-12-31'),
  (null, 'Alcanzar índice de clima laboral de 75 puntos', 'KPI', '75 pts', 70, '2026-12-31'),
  ('00000000-0000-0000-0000-000000000002', 'Digitalizar el 100% de legajos del personal', 'Objetivo', '8 legajos', 75, '2026-12-15'),
  ('00000000-0000-0000-0000-000000000003', 'Reducir tiempo de atención de incidencias a 24 h', 'Objetivo', '24 h', 50, '2026-12-31'),
  ('00000000-0000-0000-0000-000000000004', 'Cerrar 12 nuevos contratos en el semestre', 'Objetivo', '12 contratos', 67, '2026-12-31'),
  ('00000000-0000-0000-0000-000000000005', 'Completar el curso de Seguridad y Salud en el Trabajo', 'Objetivo', 'Aprobado', 30, '2026-12-10'),
  ('00000000-0000-0000-0000-000000000005', 'Actualizar el inventario de equipos', 'Objetivo', '100%', 60, '2026-12-20'),
  ('00000000-0000-0000-0000-000000000006', 'Obtener certificación básica en redes', 'Objetivo', 'Certificado', 20, '2027-02-28'),
  ('00000000-0000-0000-0000-000000000007', 'Visitar 20 clientes potenciales en Arequipa', 'Objetivo', '20 visitas', 55, '2026-12-31'),
  ('00000000-0000-0000-0000-000000000008', 'Automatizar el reporte mensual de planilla', 'Objetivo', 'Reporte listo', 40, '2026-12-31');

-- ---------- Anuncios ----------
insert into public.anuncios (titulo, contenido, fecha) values
  ('Bienvenida a la nueva plataforma', 'Desde hoy puedes ver tus boletas, pedir vacaciones y llevar tus cursos desde aquí.', '2026-11-25'),
  ('Encuesta de pulso de noviembre', 'Tómate 2 minutos para responder la encuesta. Es anónima.', '2026-11-20'),
  ('Cena navideña', 'Será el viernes 18 de diciembre a las 7:00 p. m. en la oficina principal.', '2026-11-18');
