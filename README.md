# Control de Clases — versión web

Página web de la app **Control de Clases** de Jose Luis Moreno Ortiz
(Universidad Politécnica del Bicentenario · Ingeniería en Agrobiotecnología ·
cuatrimestre 6 ene – 30 abr 2027).

Sitio publicado: **https://msa-luis.github.io/control-de-clases/**

## Archivos

- `index.html` — estructura de la página (Hoy, Calendario, Classroom, Exámenes, Gráficos, Ajustes).
- `styles.css` — tema oscuro aurora (y Océano, Atardecer, Neón, Claro), responsive para móvil.
- `app.js` — lógica completa sin frameworks: horario y semáforo en vivo, calendario,
  dictado por voz (Web Speech API, es-MX), plantillas de instrucciones, rúbricas
  automáticas, novedades, semáforo de calificaciones, invitaciones por matrícula,
  gráficos en canvas y persistencia en `localStorage`.

## Funciones

- **Hoy**: clases del día con semáforo (verde >10 min, amarillo ≤10, rojo en curso,
  gris terminada) y cuenta regresiva a la próxima clase.
- **Calendario**: mensual navegable; tocar una fecha muestra sus clases, exámenes,
  días inhábiles (1 feb, 15 mar, 22–26 mar 2027) e hito de captura.
- **Classroom**: 4 ventanas de grupo (BM IABT8A `bep62dzz`, BM IABT8B `nw35powy`,
  TUT IAT2C `oggiydyx`, TUT IABT5A `4xivae2w`), micrófono para dictar
  actividades/tareas/avisos, rúbrica editable que suma 100, novedades
  semaforizadas con seleccionar todas / marcar leídas y eliminar, semáforo de
  calificaciones editable, agregar grupos, eliminar grupo con presión larga
  (sin cuadritos visibles) e invitaciones pegando matrículas
  (se completa `@upbicentenario.edu.mx`).
- **Exámenes**: 4 unidades de Biología Molecular por grupo con días restantes.
- **Gráficos**: módulos por grupo, avance del cuatrimestre y sesiones por semana.
- **Ajustes**: temas, nombre de saludo y client ID web de Google (localStorage).

## Sincronización con Google Classroom

La página funciona completa en modo local. Para sincronizar de verdad:

1. En Google Cloud Console (proyecto `calendario-de-clases-jose`) crea un cliente
   OAuth tipo **Aplicación web**.
2. Agrega `https://msa-luis.github.io` como **origen JavaScript autorizado**.
3. Pega el client ID en **Ajustes** de la página y toca
   **Conectar Google Classroom**.

El código ya trae Google Identity Services + Classroom API REST para listar
cursos y publicar actividades/avisos con la rúbrica en la descripción.
Sin client ID no se inventa ninguna sincronización: todo queda local.

## Cómo publicar en GitHub Pages

1. Crea un repositorio público llamado `control-de-clases` en la cuenta `msa-luis`.
2. Sube `index.html`, `styles.css`, `app.js` y este `README.md` a la rama `main`.
3. En el repo: **Settings → Pages → Build and deployment → Source: Deploy from a branch**,
   rama `main`, carpeta `/ (root)`, y guarda.
4. En 1–2 minutos el sitio queda en https://msa-luis.github.io/control-de-clases/

Cada cambio que subas a `main` se publica automáticamente.
