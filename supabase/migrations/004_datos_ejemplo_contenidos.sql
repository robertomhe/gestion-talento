-- =========================================================
-- Datos de ejemplo: cursos, documentos, encuestas y casos
-- =========================================================

-- ---------- Cursos ----------
insert into public.cursos (id, titulo, descripcion, categoria, modalidad, instructor, horas, nota_minima, obligatorio, imagen_color) values
  (1, 'Inducción a Andina Servicios', 'Conoce nuestra historia, valores, estructura y las normas básicas de convivencia.', 'Inducción', 'Virtual', 'Lucía Fernández', 2, 14, true, '#6d5dfc'),
  (2, 'Seguridad y Salud en el Trabajo', 'Conceptos de la Ley 29783: peligros, riesgos, comité SST y cómo reportar incidentes.', 'Seguridad', 'Virtual', 'Ing. Raúl Gómez (externo)', 4, 14, true, '#f59e0b'),
  (3, 'Atención al cliente de excelencia', 'Técnicas para atender, escuchar y resolver reclamos con empatía.', 'Habilidades blandas', 'Virtual', 'Ana Torres', 3, 13, false, '#22a06b'),
  (4, 'Excel práctico para el trabajo', 'Tablas, fórmulas básicas y filtros para tus reportes del día a día.', 'Herramientas', 'Virtual', 'Valeria Chávez', 3, 12, false, '#0ea5e9');
select setval('public.cursos_id_seq', 4);

insert into public.curso_materiales (curso_id, orden, titulo, tipo, contenido, url, duracion_min) values
  (1, 1, '¿Quiénes somos?', 'Lectura',
'Andina Servicios S.A.C. nació en 2019 en Lima con el propósito de brindar servicios de soporte y mantenimiento a pequeñas y medianas empresas.

Misión: Ser el aliado confiable que mantiene funcionando a nuestros clientes.
Visión: Ser la empresa de servicios mejor valorada del sur del Perú al 2030.

Nuestros valores:
• Compromiso: cumplimos lo que prometemos.
• Respeto: tratamos a todos con dignidad.
• Mejora continua: siempre buscamos hacerlo mejor.
• Trabajo en equipo: juntos llegamos más lejos.', null, 8),
  (1, 2, 'Nuestra estructura y beneficios', 'Lectura',
'Contamos con cuatro áreas: Gerencia General, Recursos Humanos, Operaciones y Comercial, y dos sedes (Lima y Arequipa).

Como empresa del régimen de microempresa, tus beneficios son:
• Remuneración mensual (no menor a la remuneración mínima vital).
• 15 días de vacaciones por cada año completo de servicio.
• Seguro de salud (EsSalud o SIS, según corresponda).
• Afiliación a un sistema de pensiones (ONP o AFP).
• Jornada de 8 horas diarias o 48 semanales, con horas extra pagadas.', null, 10),
  (1, 3, 'Mensaje del Gerente General', 'Lectura', 'Bienvenido(a) a Andina. Aquí cada persona cuenta: tu trabajo diario es lo que mantiene a nuestros clientes funcionando. Te pedimos tres cosas: pregunta siempre que tengas dudas, cuida a tus compañeros y propón mejoras sin miedo. ¡Éxitos en esta nueva etapa! — Carlos Mendoza, Gerente General', null, 3),
  (2, 1, 'Conceptos básicos de SST', 'Lectura',
'Peligro: todo aquello que puede causar daño (por ejemplo, un cable suelto).
Riesgo: la probabilidad de que ese peligro cause un daño.
Incidente: suceso que pudo causar daño pero no lo hizo.
Accidente de trabajo: suceso que causa una lesión al trabajador.

La Ley 29783 obliga a la empresa a identificar peligros, evaluar riesgos y capacitar a su personal al menos cuatro veces al año.', null, 15),
  (2, 2, 'Cómo reportar un incidente', 'Lectura',
'1. Pon a salvo a las personas y avisa a tu jefe inmediato.
2. Registra el caso en la plataforma (módulo Casos, categoría "Reclamo" u "Otro").
3. El supervisor de SST investiga y propone medidas en 48 horas.
4. Todos los incidentes se revisan en la reunión mensual.

Recuerda: reportar no es acusar, es prevenir.', null, 10),
  (2, 3, 'Uso de extintores', 'Lectura', 'Técnica PASS:
P – Hala (Pull) el seguro.
A – Apunta (Aim) a la base del fuego.
S – Aprieta (Squeeze) la palanca.
S – Barre (Sweep) de lado a lado.
Mantén siempre una vía de escape a tu espalda.', null, 5),
  (3, 1, 'Los 5 pasos de una buena atención', 'Lectura',
'1. Saluda y preséntate.
2. Escucha sin interrumpir.
3. Confirma lo que entendiste.
4. Ofrece una solución y un plazo.
5. Haz seguimiento y cierra el caso.', null, 10),
  (3, 2, 'Manejo de reclamos', 'Lectura',
'Ante un cliente molesto: mantén la calma, no lo tomes personal, reconoce su malestar y enfócate en la solución. Nunca prometas algo que no puedes cumplir.', null, 10),
  (4, 1, 'Fórmulas que usarás todos los días', 'Lectura',
'SUMA, PROMEDIO, CONTAR.SI, BUSCARV y SI son las fórmulas más usadas en reportes. Practica con una tabla de ventas de ejemplo.', null, 20);

insert into public.curso_preguntas (id, curso_id, orden, pregunta, opciones) values
  (1, 1, 1, '¿Cuántos días de vacaciones corresponden por año en nuestro régimen?', '["30 días","15 días","10 días","20 días"]'),
  (2, 1, 2, '¿Cuál de estos es uno de nuestros valores?', '["Competencia interna","Mejora continua","Individualismo","Rapidez a cualquier costo"]'),
  (3, 1, 3, '¿Cuántas sedes tiene la empresa?', '["Una","Dos","Tres","Cuatro"]'),
  (4, 1, 4, '¿Cuál es la jornada máxima semanal?', '["40 horas","45 horas","48 horas","50 horas"]'),
  (5, 2, 1, 'Un cable suelto en el pasillo es un ejemplo de:', '["Riesgo","Peligro","Accidente","Incidente"]'),
  (6, 2, 2, '¿Qué ley regula la Seguridad y Salud en el Trabajo en el Perú?', '["Ley 30709","Ley 29783","Ley 27942","Ley 28015"]'),
  (7, 2, 3, 'Ante un incidente, lo primero que debes hacer es:', '["Tomar fotos","Poner a salvo a las personas y avisar","Esperar al día siguiente","Nada"]'),
  (8, 2, 4, '¿Cuántas capacitaciones de SST al año exige la ley como mínimo?', '["Una","Dos","Cuatro","Doce"]'),
  (9, 2, 5, 'Un suceso que pudo causar daño pero no lo hizo es un:', '["Accidente","Incidente","Peligro","Riesgo"]'),
  (10, 3, 1, '¿Cuál es el primer paso de una buena atención?', '["Ofrecer descuento","Saludar y presentarse","Derivar al jefe","Explicar la política"]'),
  (11, 3, 2, 'Ante un cliente molesto debes:', '["Discutir","Mantener la calma y enfocarte en la solución","Colgar","Prometer todo"]'),
  (12, 3, 3, '¿Qué NO debes hacer al atender un reclamo?', '["Escuchar","Confirmar lo entendido","Prometer algo que no puedes cumplir","Hacer seguimiento"]'),
  (13, 4, 1, '¿Qué fórmula usarías para buscar un dato en otra tabla?', '["SUMA","BUSCARV","PROMEDIO","HOY"]'),
  (14, 4, 2, '¿Qué fórmula cuenta celdas que cumplen una condición?', '["CONTAR.SI","SUMA","MAX","CONCATENAR"]');
select setval('public.curso_preguntas_id_seq', 14);

insert into public.curso_claves (pregunta_id, correcta) values
  (1,1),(2,1),(3,1),(4,2),(5,1),(6,1),(7,1),(8,2),(9,1),(10,1),(11,1),(12,2),(13,1),(14,0);

insert into public.inscripciones (curso_id, colaborador_id, estado, materiales_vistos, nota, intentos, fecha_aprobacion, codigo_certificado) values
  (1,'00000000-0000-0000-0000-000000000005','Aprobado','{1,2,3}',20,1,'2026-01-20','CERT-1-A7F3K29Q'),
  (2,'00000000-0000-0000-0000-000000000005','En progreso','{4}',null,0,null,null),
  (1,'00000000-0000-0000-0000-000000000006','Aprobado','{1,2,3}',15,2,'2026-04-05','CERT-1-B81PZ6TM'),
  (2,'00000000-0000-0000-0000-000000000006','Aprobado','{4,5,6}',16,1,'2026-06-12','CERT-2-C4H8W2RX'),
  (3,'00000000-0000-0000-0000-000000000007','Aprobado','{7,8}',20,1,'2026-05-02','CERT-3-D9K2M5VN'),
  (2,'00000000-0000-0000-0000-000000000007','Inscrito','{}',null,0,null,null),
  (4,'00000000-0000-0000-0000-000000000008','Aprobado','{9}',20,1,'2026-03-18','CERT-4-E3Q7L1YB'),
  (2,'00000000-0000-0000-0000-000000000003','Aprobado','{4,5,6}',18,1,'2026-02-10','CERT-2-F6T9N4JS'),
  (3,'00000000-0000-0000-0000-000000000004','En progreso','{7}',null,0,null,null);

-- ---------- Documentos ----------
insert into public.documentos (titulo, categoria, descripcion, contenido, version, fecha_vigencia, requiere_confirmacion) values
  ('Reglamento Interno de Trabajo', 'Reglamento', 'Normas de conducta, horarios, permisos y medidas disciplinarias.',
'CAPÍTULO I – DISPOSICIONES GENERALES
Art. 1. El presente reglamento regula las relaciones laborales entre Andina Servicios S.A.C. y sus colaboradores.
Art. 2. Es de cumplimiento obligatorio para todo el personal desde su ingreso.

CAPÍTULO II – JORNADA Y HORARIO
Art. 3. La jornada es de lunes a viernes de 9:00 a. m. a 6:00 p. m., con una hora de refrigerio.
Art. 4. Se considera tardanza el ingreso después de las 9:10 a. m.
Art. 5. Las horas extra deben ser autorizadas por el jefe inmediato y se pagan con 25% de sobretasa las dos primeras y 35% las siguientes.

CAPÍTULO III – VACACIONES Y PERMISOS
Art. 6. Por cada año completo de servicio corresponden 15 días de descanso vacacional.
Art. 7. Las vacaciones se solicitan con 15 días de anticipación a través de la plataforma.

CAPÍTULO IV – MEDIDAS DISCIPLINARIAS
Art. 8. Las faltas se sancionan con amonestación verbal, escrita, suspensión o despido según su gravedad.', '2.0', '2026-01-02', true),
  ('Política de Seguridad y Salud en el Trabajo', 'Política', 'Compromiso de la empresa con la prevención de riesgos laborales.',
'Andina Servicios S.A.C. se compromete a:
1. Proteger la seguridad y salud de todos sus colaboradores.
2. Cumplir la Ley 29783 y su reglamento.
3. Identificar peligros, evaluar riesgos y aplicar controles.
4. Consultar y hacer participar a los trabajadores en temas de SST.
5. Mejorar continuamente el sistema de gestión de SST.', '1.1', '2026-01-02', true),
  ('Política de prevención del hostigamiento sexual', 'Política', 'Lineamientos según la Ley 27942 y su reglamento.',
'La empresa rechaza toda forma de hostigamiento sexual.
• Cualquier colaborador puede presentar una queja ante RR.HH. o mediante el módulo Casos (categoría Denuncia).
• La queja es confidencial y se atiende en un plazo máximo de 3 días hábiles para medidas de protección.
• Se prohíben las represalias contra quien denuncia o testifica.', '1.0', '2026-03-01', true),
  ('Código de ética y conducta', 'Política', 'Principios que guían nuestro comportamiento con clientes y compañeros.',
'1. Actuamos con honestidad y transparencia.
2. Protegemos la información de clientes y de la empresa.
3. Evitamos conflictos de interés y los declaramos cuando existan.
4. No aceptamos regalos que puedan influir en nuestras decisiones.', '1.0', '2026-01-02', false),
  ('Procedimiento de solicitud de vacaciones', 'Procedimiento', 'Paso a paso para pedir y aprobar vacaciones.',
'1. Ingresa a Vacaciones y licencias > Nueva solicitud.
2. Elige el tipo "Vacaciones", las fechas y escribe un comentario.
3. Tu jefe inmediato recibe la solicitud y la aprueba o rechaza.
4. RR.HH. verifica tu saldo y registra el descanso.', '1.0', '2026-02-01', false),
  ('Formato de declaración jurada de domicilio', 'Formato', 'Formato para actualizar tu domicilio.', 'Descarga, completa y entrega firmado a RR.HH.', '1.0', '2026-01-02', false),
  ('Horario especial de diciembre', 'Comunicado', 'Horario por fiestas de fin de año.',
'Los días 24 y 31 de diciembre la jornada será de 9:00 a. m. a 1:00 p. m.', '1.0', '2026-11-25', false);

insert into public.documento_lecturas (documento_id, colaborador_id)
select d.id, c.id from public.documentos d cross join public.colaboradores c
where d.requiere_confirmacion and c.codigo in ('EMP-001','EMP-002','EMP-003','EMP-004','EMP-007','EMP-008');

-- ---------- Encuestas ----------
insert into public.encuestas (id, titulo, descripcion, anonima, estado, fecha_cierre) values
  (1, 'Clima laboral 2026', 'Encuesta anual sobre el ambiente de trabajo.', true, 'Finalizada', '2026-10-31'),
  (2, 'Pulso de noviembre', 'Tres preguntas rápidas sobre cómo te sientes este mes.', true, 'Activa', '2026-12-05');
select setval('public.encuestas_id_seq', 2);

insert into public.encuesta_preguntas (id, encuesta_id, orden, pregunta, tipo) values
  (1, 1, 1, 'Me siento orgulloso(a) de trabajar en esta empresa', 'Escala'),
  (2, 1, 2, 'Mi jefe me da retroalimentación útil', 'Escala'),
  (3, 1, 3, 'Tengo las herramientas necesarias para hacer mi trabajo', 'Escala'),
  (4, 1, 4, 'Recomendaría la empresa como un buen lugar para trabajar', 'Escala'),
  (5, 1, 5, '¿Qué mejorarías en la empresa?', 'Texto'),
  (6, 2, 1, '¿Cómo calificarías tu semana?', 'Escala'),
  (7, 2, 2, '¿Sientes que tu carga de trabajo es manejable?', 'Escala'),
  (8, 2, 3, '¿Algo que quieras contarnos?', 'Texto');
select setval('public.encuesta_preguntas_id_seq', 8);

insert into public.encuesta_participaciones (encuesta_id, colaborador_id)
select 1, id from public.colaboradores where codigo <> 'EMP-001';

insert into public.encuesta_respuestas (encuesta_id, pregunta_id, valor) values
  (1,1,5),(1,1,4),(1,1,4),(1,1,5),(1,1,3),(1,1,4),(1,1,4),
  (1,2,4),(1,2,3),(1,2,5),(1,2,2),(1,2,4),(1,2,3),(1,2,4),
  (1,3,3),(1,3,2),(1,3,4),(1,3,3),(1,3,3),(1,3,2),(1,3,4),
  (1,4,5),(1,4,4),(1,4,4),(1,4,5),(1,4,3),(1,4,4),(1,4,5);
insert into public.encuesta_respuestas (encuesta_id, pregunta_id, texto) values
  (1,5,'Renovar las computadoras del área de soporte.'),
  (1,5,'Más capacitaciones técnicas.'),
  (1,5,'Mejor comunicación entre Lima y Arequipa.'),
  (1,5,'Un espacio de comedor más amplio.');

-- ---------- Casos ----------
insert into public.casos (id, titulo, descripcion, categoria, prioridad, estado, creado_por, asignado_a, creado_en) values
  (1, 'Solicitud de segundo monitor', 'Necesito un segundo monitor para revisar reportes y atender incidencias al mismo tiempo.', 'Solicitud de equipo', 'Media', 'En espera', '00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000002', '2026-11-20 10:15-05'),
  (2, 'Consulta sobre descuento de AFP', 'En mi boleta de octubre veo un monto de comisión de AFP. ¿Me pueden explicar cómo se calcula?', 'Planilla', 'Baja', 'Resuelto', '00000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000008', '2026-11-03 09:00-05'),
  (3, 'Aire acondicionado de la sala de reuniones', 'El aire acondicionado no funciona desde la semana pasada.', 'Reclamo', 'Alta', 'Abierto', '00000000-0000-0000-0000-000000000006', null, '2026-11-26 16:40-05');
select setval('public.casos_id_seq', 3);

insert into public.caso_comentarios (caso_id, autor_id, texto, interno, creado_en) values
  (1, '00000000-0000-0000-0000-000000000002', '¡Gracias por tu solicitud! Lo revisaremos con tu jefe y te respondemos pronto.', false, '2026-11-20 11:00-05'),
  (1, '00000000-0000-0000-0000-000000000005', 'Gracias. Idealmente de 24 pulgadas para que coincida con el actual.', false, '2026-11-20 11:20-05'),
  (1, '00000000-0000-0000-0000-000000000002', 'Pedir cotización a proveedor. Presupuesto aprobado por Gerencia.', true, '2026-11-21 09:00-05'),
  (2, '00000000-0000-0000-0000-000000000008', 'Hola Diego, la comisión es un porcentaje que cobra tu AFP (Profuturo, 1.69%) sobre tu remuneración. Lo puedes ver en el detalle de tu boleta.', false, '2026-11-03 12:00-05'),
  (2, '00000000-0000-0000-0000-000000000007', '¡Entendido, gracias!', false, '2026-11-03 12:30-05');
