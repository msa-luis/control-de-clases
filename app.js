"use strict";
/* Control de Clases — versión web (GitHub Pages)
   Datos locales en localStorage. Sincronización real con Google Classroom
   solo si Jose captura un client ID web válido en Ajustes. */

const TERM_START = new Date(2027, 0, 6);
const TERM_END = new Date(2027, 3, 30);
const HOLIDAYS = ["2027-02-01", "2027-03-15", "2027-03-22", "2027-03-23", "2027-03-24", "2027-03-25", "2027-03-26"];
const GROUP_COLORS = ["#0ea5e9", "#8b5cf6", "#f59e0b", "#10b981", "#ec4899", "#ef4444", "#14b8a6", "#6366f1"];

const BASE_GROUPS = [
  { id: "g8a", code: "BM IABT8A", subject: "Biología Molecular", students: 21, classCode: "bep62dzz", icon: "🧬", color: "#0ea5e9", base: true },
  { id: "g8b", code: "BM IABT8B", subject: "Biología Molecular", students: 16, classCode: "nw35powy", icon: "🔬", color: "#8b5cf6", base: true },
  { id: "g2c", code: "TUT IAT2C", subject: "Tutoría", students: 28, classCode: "oggiydyx", icon: "🤝", color: "#f59e0b", base: true },
  { id: "g5a", code: "TUT IABT5A", subject: "Tutoría", students: 32, classCode: "4xivae2w", icon: "🎓", color: "#10b981", base: true }
];

/* Horario semanal: day 1=lunes … 5=viernes */
const SCHEDULE = [
  { groupId: "g8a", day: 1, start: "13:40", end: "15:20" },
  { groupId: "g8b", day: 1, start: "17:00", end: "17:50" },
  { groupId: "g2c", day: 2, start: "09:30", end: "10:20" },
  { groupId: "g8b", day: 3, start: "12:00", end: "14:30" },
  { groupId: "g8a", day: 4, start: "17:00", end: "17:50" },
  { groupId: "g5a", day: 5, start: "10:20", end: "11:10" },
  { groupId: "g8b", day: 5, start: "12:00", end: "13:40" },
  { groupId: "g8a", day: 5, start: "16:10", end: "18:40" }
];

const EXAMS = [
  { groupId: "g8a", unit: 1, date: "2027-01-25", start: "13:40", end: "15:20" },
  { groupId: "g8b", unit: 1, date: "2027-01-29", start: "12:00", end: "13:40" },
  { groupId: "g8b", unit: 2, date: "2027-02-19", start: "12:00", end: "13:40" },
  { groupId: "g8a", unit: 2, date: "2027-02-22", start: "13:40", end: "15:20" },
  { groupId: "g8b", unit: 3, date: "2027-03-19", start: "12:00", end: "13:40" },
  { groupId: "g8a", unit: 3, date: "2027-03-29", start: "13:40", end: "15:20" },
  { groupId: "g8b", unit: 4, date: "2027-04-14", start: "12:00", end: "14:30" },
  { groupId: "g8a", unit: 4, date: "2027-04-15", start: "17:00", end: "17:50" }
];
const MILESTONE = { date: "2027-04-15", start: "18:00", title: "Todo listo para captura de parciales BM" };

const TEMPLATES = {
  general: { instructions: "Realiza la actividad siguiendo las indicaciones vistas en clase. Entrega en el formato solicitado antes de la fecha límite.",
    rubric: [["Contenido y precisión", 40], ["Procedimiento / desarrollo", 30], ["Presentación y formato", 15], ["Puntualidad", 15]] },
  laboratorio: { instructions: "Práctica de laboratorio: usa bata y equipo de protección, sigue el procedimiento paso a paso, registra resultados en tu bitácora y entrega el reporte en PDF.",
    rubric: [["Procedimiento y seguridad", 25], ["Resultados y datos", 25], ["Análisis e interpretación", 30], ["Conclusiones y reporte", 20]] },
  reporte: { instructions: "Elabora un reporte con portada, introducción, desarrollo, resultados, conclusiones y referencias en formato APA. Entrega en PDF.",
    rubric: [["Contenido científico", 35], ["Análisis y discusión", 30], ["Redacción y ortografía", 20], ["Formato y referencias", 15]] },
  exposicion: { instructions: "Prepara una exposición de 10 minutos con apoyo visual. Todos los integrantes deben participar y dominar el tema para la ronda de preguntas.",
    rubric: [["Dominio del tema", 35], ["Material de apoyo", 25], ["Expresión oral", 25], ["Trabajo en equipo y tiempo", 15]] },
  cuestionario: { instructions: "Responde el cuestionario de forma individual, con tus propias palabras y citando las fuentes consultadas.",
    rubric: [["Respuestas correctas", 50], ["Justificación", 30], ["Presentación", 10], ["Puntualidad", 10]] },
  tutoria: { instructions: "Completa la actividad de tutoría y sube la evidencia solicitada. Si tienes alguna dificultad, acércate en horario de tutoría.",
    rubric: [["Cumplimiento de la actividad", 50], ["Evidencia entregada", 30], ["Puntualidad", 20]] }
};

const LS_KEY = "controlClasesWeb.v1";
let state = loadState();
let selectedGroupId = null;
let calCursor = new Date(); calCursor.setDate(1);
let calSelected = isoDate(new Date());
let googleToken = null;
let googleCourses = [];

function defaultState() {
  return {
    settings: { name: "Jose", theme: "aurora", clientId: "971998713543-bqdgj77f66a5lkk3muu0e0qu9npla197.apps.googleusercontent.com", geminiKey: "", geminiModel: "gemini-3.5-flash-lite", evalAuto: null },
    rubrics: {},
    groups: JSON.parse(JSON.stringify(BASE_GROUPS)),
    deletedBase: [],
    activities: [],
    news: [
      { id: uid(), color: "verde", title: "📥 Entrega de ejemplo", body: "Aquí verás quién entregó cada actividad al sincronizar con Classroom.", time: Date.now() },
      { id: uid(), color: "amarillo", title: "🟡 Faltantes por revisar", body: "Ejemplo: revisa el semáforo de calificaciones y marca leídos los que ya atendiste.", time: Date.now() },
      { id: uid(), color: "rojo", title: "🔴 Alarma de ejemplo", body: "Un alumno en rojo aparecerá aquí. Selecciona todas y elimínalas cuando las leas.", time: Date.now() }
    ],
    grades: [
      { id: uid(), name: "Alumno de ejemplo 1", groupId: "g8a", avg: 9.2, missing: 0, dismissed: false },
      { id: uid(), name: "Alumno de ejemplo 2", groupId: "g8b", avg: 7.1, missing: 1, dismissed: false },
      { id: uid(), name: "Alumno de ejemplo 3", groupId: "g5a", avg: 5.4, missing: 3, dismissed: false }
    ],
    invitations: {}
  };
}
function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return defaultState();
    const s = JSON.parse(raw);
    const d = defaultState();
    const merged = Object.assign(d, s, { settings: Object.assign(d.settings, s.settings || {}) });
    if (!merged.settings.geminiModel || merged.settings.geminiModel.startsWith("gemini-2.5"))
      merged.settings.geminiModel = "gemini-3.5-flash-lite";
    if (!merged.rubrics) merged.rubrics = {};
    return merged;
  } catch (e) { return defaultState(); }
}
function saveState() { localStorage.setItem(LS_KEY, JSON.stringify(state)); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function $(id) { return document.getElementById(id); }
function pad(n) { return String(n).padStart(2, "0"); }
function isoDate(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function parseISO(s) { const p = s.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); }
function fmtDate(d) { return d.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); }
function fmtShort(iso) { return parseISO(iso).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" }); }
function groupById(id) { return state.groups.find(g => g.id === id); }
function visibleGroups() { return state.groups.filter(g => !state.deletedBase.includes(g.id)); }

function classesOn(date) {
  const iso = isoDate(date);
  if (date < stripTime(TERM_START) || date > stripTime(TERM_END)) return [];
  if (HOLIDAYS.includes(iso)) return [];
  const dow = date.getDay();
  return SCHEDULE.filter(s => s.day === dow && groupById(s.groupId) && !state.deletedBase.includes(s.groupId))
    .map(s => Object.assign({}, s, { date: iso }))
    .sort((a, b) => a.start.localeCompare(b.start));
}
function stripTime(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
function classDateTime(cls, which) {
  const d = parseISO(cls.date); const t = (which === "end" ? cls.end : cls.start).split(":").map(Number);
  d.setHours(t[0], t[1], 0, 0); return d;
}
function semaforo(cls, now) {
  const start = classDateTime(cls, "start"), end = classDateTime(cls, "end");
  if (now >= end) return { key: "gris", label: "Terminada" };
  if (now >= start) return { key: "rojo", label: (end - now) <= 10 * 60000 ? "🔴 En curso · últimos 10 min" : "🔴 En curso" };
  if (start - now <= 10 * 60000) return { key: "amarillo", label: "🟡 Empieza en ≤10 min" };
  return { key: "verde", label: "🟢 Programada" };
}
function nextClasses(from, count) {
  const out = []; const d = stripTime(from);
  for (let i = 0; i < 200 && out.length < count; i++) {
    const day = new Date(d); day.setDate(d.getDate() + i);
    classesOn(day).forEach(c => { if (classDateTime(c, "end") > from) out.push(c); });
  }
  return out.slice(0, count);
}
function modulesOf(groupId) {
  let total = 0; const d = new Date(TERM_START);
  while (d <= TERM_END) {
    classesOn(d).filter(c => c.groupId === groupId).forEach(c => {
      total += Math.round((classDateTime(c, "end") - classDateTime(c, "start")) / 60000 / 50);
    });
    d.setDate(d.getDate() + 1);
  }
  return total;
}
function sessionsCount() {
  let n = 0; const d = new Date(TERM_START);
  while (d <= TERM_END) { n += classesOn(d).length; d.setDate(d.getDate() + 1); }
  return n;
}

/* ---------- HOY ---------- */
function classCard(cls, showDate) {
  const g = groupById(cls.groupId); if (!g) return "";
  const s = semaforo(cls, new Date());
  const exam = EXAMS.find(e => e.date === cls.date && e.groupId === cls.groupId);
  return `<article class="class-card sema-${s.key}" style="background:linear-gradient(135deg,${g.color},${shade(g.color,-35)})">
    <div class="cc-icon">${g.icon}</div>
    <div><h3>${esc(g.code)} · ${esc(g.subject)}</h3>
      <p>${g.students} alumnos${exam ? " · 📝 Examen Unidad " + exam.unit : ""}</p>
      <span class="sema-chip">${s.label}</span></div>
    <div class="cc-time">${cls.start}–${cls.end}<small>${showDate ? fmtShort(cls.date) : "avisos " + minus10(cls.start) + " y " + minus10(cls.end)}</small></div>
  </article>`;
}
function minus10(hhmm) { const p = hhmm.split(":").map(Number); const m = p[0] * 60 + p[1] - 10; return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt)), g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt)), b = Math.max(0, Math.min(255, (n & 255) + amt));
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
function renderHoy() {
  const now = new Date();
  const h = now.getHours();
  $("saludo").textContent = (h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches") + ", " + (state.settings.name || "Jose");
  $("fechaHoy").textContent = fmtDate(now);
  const today = classesOn(now);
  const inhabil = HOLIDAYS.includes(isoDate(now));
  $("clasesHoy").innerHTML = inhabil
    ? `<div class="empty"><span class="empty-icon">🏖</span><strong>Día inhábil</strong><span>Hoy no hay clases.</span></div>`
    : today.length ? today.map(c => classCard(c, false)).join("")
    : `<div class="empty"><span class="empty-icon">🌙</span><strong>Hoy no tienes clases</strong><span>${now < TERM_START ? "El cuatrimestre inicia el 6 de enero de 2027." : "Disfruta tu día, Jose."}</span></div>`;
  const upcoming = nextClasses(now, 4);
  $("proximasClases").innerHTML = upcoming.length ? upcoming.map(c => classCard(c, true)).join("") : `<div class="empty"><span class="empty-icon">📭</span><strong>Sin clases próximas</strong><span>No quedan sesiones en el cuatrimestre.</span></div>`;

  const current = today.find(c => now >= classDateTime(c, "start") && now < classDateTime(c, "end"));
  const next = upcoming.find(c => classDateTime(c, "start") > now);
  let frac = 0;
  if (current) {
    const end = classDateTime(current, "end");
    $("ringMain").textContent = diffText(end - now);
    $("ringSub").textContent = "para terminar " + groupById(current.groupId).code;
    $("estadoHoy").textContent = "🔴 Estás en clase: " + groupById(current.groupId).code + " hasta las " + current.end + ".";
    frac = 1 - (end - now) / (classDateTime(current, "end") - classDateTime(current, "start"));
  } else if (next) {
    const start = classDateTime(next, "start");
    $("ringMain").textContent = diffText(start - now);
    $("ringSub").textContent = "para " + groupById(next.groupId).code;
    $("estadoHoy").textContent = "Próxima clase: " + groupById(next.groupId).code + " · " + fmtShort(next.date) + " " + next.start + ".";
    frac = Math.max(0.04, 1 - Math.min(1, (start - now) / (24 * 3600000)));
  } else {
    $("ringMain").textContent = "—"; $("ringSub").textContent = "sin clases";
    $("estadoHoy").textContent = "Sin clases próximas en el cuatrimestre.";
  }
  $("ringFg").style.strokeDashoffset = String(377 * (1 - Math.max(0, Math.min(1, frac))));
}
function diffText(ms) {
  const min = Math.max(0, Math.round(ms / 60000));
  if (min < 60) return min + " min";
  const h = Math.floor(min / 60), m = min % 60;
  if (h < 24) return h + " h " + pad(m) + " m";
  return Math.floor(h / 24) + " d " + (h % 24) + " h";
}

/* ---------- CALENDARIO ---------- */
function renderCalendar() {
  const y = calCursor.getFullYear(), m = calCursor.getMonth();
  $("calTitle").textContent = calCursor.toLocaleDateString("es-MX", { month: "long", year: "numeric" });
  const first = new Date(y, m, 1);
  const startOffset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const todayIso = isoDate(new Date());
  let html = "";
  for (let i = 0; i < startOffset; i++) html += `<span></span>`;
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(y, m, d), iso = isoDate(date);
    const marks = [];
    if (classesOn(date).length) marks.push("var(--accent)");
    if (EXAMS.some(e => e.date === iso)) marks.push("#ef4444");
    if (MILESTONE.date === iso) marks.push("#fbbf24");
    const cls = ["cal-day", iso === todayIso ? "today" : "", iso === calSelected ? "selected" : "", HOLIDAYS.includes(iso) ? "inhabil" : ""].join(" ");
    html += `<button class="${cls}" data-date="${iso}">${d}<span class="cal-marks">${marks.map(c => `<i style="background:${c}"></i>`).join("")}</span></button>`;
  }
  $("calGrid").innerHTML = html;
  document.querySelectorAll(".cal-day[data-date]").forEach(b => b.addEventListener("click", () => { calSelected = b.dataset.date; renderCalendar(); }));
  renderCalDay();
}
function renderCalDay() {
  const date = parseISO(calSelected);
  $("calDayTitle").textContent = "Clases · " + fmtDate(date);
  let html = "";
  if (HOLIDAYS.includes(calSelected)) html += `<div class="empty"><span class="empty-icon">🏖</span><strong>Día inhábil</strong><span>No hay clases este día.</span></div>`;
  const exams = EXAMS.filter(e => e.date === calSelected);
  exams.forEach(e => { const g = groupById(e.groupId); html += `<div class="item"><h3>📝 Examen Unidad ${e.unit} · ${g ? esc(g.code) : ""}</h3><p>${e.start}–${e.end}</p></div>`; });
  if (MILESTONE.date === calSelected) html += `<div class="item"><h3>⭐ ${esc(MILESTONE.title)}</h3><p>${MILESTONE.start}</p></div>`;
  const cls = classesOn(date);
  html += cls.length ? cls.map(c => classCard(c, false)).join("") : (HOLIDAYS.includes(calSelected) ? "" : `<div class="empty"><span class="empty-icon">🌙</span><strong>Sin clases este día</strong><span>No tienes sesiones programadas.</span></div>`);
  $("calDayClasses").innerHTML = html;
}

/* ---------- EXÁMENES ---------- */
function renderExams() {
  const now = stripTime(new Date());
  $("examList").innerHTML = EXAMS.map(e => {
    const g = groupById(e.groupId);
    const days = Math.round((parseISO(e.date) - now) / 86400000);
    return `<div class="item exam-item">
      <div><h3>📝 ${g ? esc(g.code) : ""} · Unidad ${e.unit}</h3>
      <p>${fmtShort(e.date)} · ${e.start}–${e.end} · Biología Molecular</p></div>
      <div class="days"><strong>${days < 0 ? "✓" : days}</strong>${days < 0 ? "realizado" : days === 0 ? "¡hoy!" : "días"}</div>
    </div>`;
  }).join("") + `<div class="item exam-item"><div><h3>⭐ ${esc(MILESTONE.title)}</h3><p>${fmtShort(MILESTONE.date)} · ${MILESTONE.start} · Captura límite 16 de abril</p></div></div>`;
  $("examProgress").innerHTML = ["g8a", "g8b"].map(gid => {
    const g = groupById(gid); const list = EXAMS.filter(e => e.groupId === gid);
    const done = list.filter(e => parseISO(e.date) < now).length;
    return `<div><strong>${g ? esc(g.code) : gid}</strong> · ${done}/4 unidades
      <div class="progress"><i style="width:${done / 4 * 100}%;background:${g ? g.color : "#888"}"></i></div></div>`;
  }).join("");
}

/* ---------- GRÁFICOS ---------- */
function setupCanvas(cv) {
  const dpr = window.devicePixelRatio || 1;
  const w = cv.width, h = cv.height;
  cv.width = w * dpr; cv.height = h * dpr; cv.style.width = "100%"; cv.style.maxWidth = w + "px";
  const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr);
  return { ctx, w, h };
}
function cssVar(name) { return getComputedStyle(document.body).getPropertyValue(name).trim(); }
function renderCharts() {
  const groups = visibleGroups().filter(g => g.base);
  const mods = groups.map(g => ({ g, n: modulesOf(g.id) }));
  /* Barras módulos */
  let cv = $("chartModules"); let { ctx, w, h } = setupCanvas(cv);
  ctx.clearRect(0, 0, w, h);
  const max = Math.max(...mods.map(m => m.n), 1);
  const bw = Math.min(80, (w - 60) / mods.length - 18);
  mods.forEach((m, i) => {
    const x = 40 + i * ((w - 60) / mods.length) + 8;
    const bh = (h - 70) * m.n / max, y = h - 40 - bh;
    ctx.fillStyle = m.g.color;
    roundRect(ctx, x, y, bw, bh, 10); ctx.fill();
    ctx.fillStyle = cssVar("--text"); ctx.font = "bold 16px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(String(m.n), x + bw / 2, y - 8);
    ctx.fillStyle = cssVar("--muted"); ctx.font = "13px sans-serif";
    ctx.fillText(m.g.code.replace("BM ", "").replace("TUT ", ""), x + bw / 2, h - 16);
  });
  $("modulesLegend").innerHTML = mods.map(m => `<span><i class="dot" style="background:${m.g.color}"></i>${esc(m.g.code)} · ${m.n} módulos</span>`).join("");
  /* Dona avance */
  cv = $("chartTerm"); ({ ctx, w, h } = setupCanvas(cv));
  const now = new Date();
  const frac = Math.max(0, Math.min(1, (now - TERM_START) / (TERM_END - TERM_START)));
  ctx.clearRect(0, 0, w, h);
  ctx.lineWidth = 30; ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(127,140,180,.25)";
  ctx.beginPath(); ctx.arc(w / 2, h / 2, 95, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = cssVar("--accent");
  ctx.beginPath(); ctx.arc(w / 2, h / 2, 95, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); ctx.stroke();
  ctx.fillStyle = cssVar("--text"); ctx.font = "bold 38px sans-serif"; ctx.textAlign = "center";
  ctx.fillText(Math.round(frac * 100) + "%", w / 2, h / 2 + 4);
  ctx.fillStyle = cssVar("--muted"); ctx.font = "14px sans-serif";
  ctx.fillText("del cuatrimestre", w / 2, h / 2 + 30);
  $("termInfo").textContent = now < TERM_START
    ? "Inicia el 6 de enero de 2027 · faltan " + Math.ceil((TERM_START - now) / 86400000) + " días."
    : now > TERM_END ? "Cuatrimestre terminado." : "Termina el 30 de abril de 2027.";
  /* Sesiones por semana */
  cv = $("chartWeekly"); ({ ctx, w, h } = setupCanvas(cv));
  ctx.clearRect(0, 0, w, h);
  const weeks = [];
  let d = new Date(TERM_START); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  while (d <= TERM_END) {
    let n = 0;
    for (let i = 0; i < 7; i++) { const day = new Date(d); day.setDate(d.getDate() + i); n += classesOn(day).length; }
    weeks.push(n); d.setDate(d.getDate() + 7);
  }
  const wmax = Math.max(...weeks, 1), step = (w - 30) / weeks.length;
  weeks.forEach((n, i) => {
    const bh = (h - 50) * n / wmax;
    ctx.fillStyle = n === 0 ? "rgba(127,140,180,.3)" : cssVar("--accent2");
    roundRect(ctx, 15 + i * step + 2, h - 30 - bh, step - 5, bh, 5); ctx.fill();
  });
  ctx.fillStyle = cssVar("--muted"); ctx.font = "12px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("ene", 40, h - 10); ctx.fillText("feb", w * 0.35, h - 10); ctx.fillText("mar", w * 0.62, h - 10); ctx.fillText("abr", w - 40, h - 10);
  const totalStudents = visibleGroups().reduce((a, g) => a + (g.students || 0), 0);
  $("statsGrid").innerHTML = [
    [sessionsCount(), "sesiones"], [mods.reduce((a, m) => a + m.n, 0), "módulos"],
    [totalStudents, "alumnos"], [visibleGroups().length, "grupos"], [EXAMS.length, "exámenes"], [HOLIDAYS.length, "días inhábiles"]
  ].map(s => `<div class="stat"><strong>${s[0]}</strong><span>${s[1]}</span></div>`).join("");
}
function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

/* ---------- CLASSROOM: grupos ---------- */
function renderGroups() {
  const groups = visibleGroups();
  if (!groups.find(g => g.id === selectedGroupId)) selectedGroupId = groups.length ? groups[0].id : null;
  $("groupWindows").innerHTML = groups.map(g => {
    const acts = state.activities.filter(a => a.groupId === g.id).length;
    return `<div class="group-window ${g.id === selectedGroupId ? "selected" : ""}" data-group="${g.id}" tabindex="0"
      style="background:linear-gradient(140deg,${g.color},${shade(g.color, -45)})" title="Toca para abrir · mantén oprimido para eliminar">
      <button class="gw-menu" data-menu="${g.id}" aria-label="Menú del grupo">⋮</button>
      <div class="gw-icon">${g.icon}</div>
      <h3>${esc(g.code)}</h3><p>${esc(g.subject)} · ${g.students} alumnos</p>
      <p>${acts} actividad(es) guardada(s)</p>
      <span class="gw-code">Código: ${esc(g.classCode || "—")}</span>
    </div>`;
  }).join("") || `<div class="empty"><span class="empty-icon">👥</span><strong>Sin grupos</strong><span>Agrega uno con el botón + Grupo.</span></div>`;
  document.querySelectorAll(".group-window").forEach(el => {
    const id = el.dataset.group;
    let timer = null, longPressed = false;
    el.addEventListener("click", e => {
      if (e.target.dataset.menu) return;
      if (longPressed) { longPressed = false; return; }
      selectedGroupId = id; renderGroups(); renderGroupDetail();
      $("groupDetail").scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    const start = () => { longPressed = false; timer = setTimeout(() => { longPressed = true; groupMenu(id); }, 650); };
    const cancel = () => clearTimeout(timer);
    el.addEventListener("pointerdown", start);
    el.addEventListener("pointerup", cancel);
    el.addEventListener("pointerleave", cancel);
    el.addEventListener("contextmenu", e => { e.preventDefault(); groupMenu(id); });
  });
  document.querySelectorAll("[data-menu]").forEach(b => b.addEventListener("click", e => { e.stopPropagation(); groupMenu(b.dataset.menu); }));
  fillGroupSelects();
  renderGroupDetail();
}
function fillGroupSelects() {
  const opts = visibleGroups().map(g => `<option value="${g.id}">${esc(g.code)} · ${esc(g.subject)}</option>`).join("");
  ["actGroup", "grGroup"].forEach(id => { const el = $(id); const v = el.value; el.innerHTML = opts; if (v) el.value = v; });
  if (selectedGroupId) $("actGroup").value = selectedGroupId;
}
function groupMenu(id) {
  const g = groupById(id); if (!g) return;
  showModal(g.icon + " " + g.code, `<p class="muted">${esc(g.subject)} · ${g.students} alumnos · Código ${esc(g.classCode || "—")}</p>`, [
    { label: "Abrir grupo", cls: "primary", fn: () => { selectedGroupId = id; renderGroups(); } },
    { label: "🎓 Abrir en Classroom ↗", fn: () => window.open("https://classroom.google.com", "_blank") },
    { label: "🗑 Eliminar este grupo", cls: "danger", fn: () => confirmDeleteGroup(id) },
    { label: "Cancelar", fn: null }
  ]);
}
function confirmDeleteGroup(id) {
  const g = groupById(id); if (!g) return;
  showModal("🗑 Eliminar " + g.code, `<p>Se eliminará el grupo de esta página con sus actividades, novedades, invitaciones y semáforo locales. <strong>No se puede deshacer.</strong></p>
    ${g.base ? "<p>⚠ Es uno de tus grupos principales del cuatrimestre: saldrá también del horario y los gráficos. Puedes restaurarlo en Ajustes.</p>" : ""}
    <p class="muted">En Google Classroom la clase no se borra desde la web sin sincronización; si conectas tu cuenta, al sincronizar se intentará eliminarla/archivarla.</p>`, [
    { label: "Sí, eliminar totalmente", cls: "danger", fn: () => deleteGroup(id) },
    { label: "Cancelar", fn: null }
  ]);
}
function deleteGroup(id) {
  const g = groupById(id); if (!g) return;
  if (g.base) { if (!state.deletedBase.includes(id)) state.deletedBase.push(id); }
  else state.groups = state.groups.filter(x => x.id !== id);
  state.activities = state.activities.filter(a => a.groupId !== id);
  state.grades = state.grades.filter(x => x.groupId !== id);
  delete state.invitations[id];
  addNews("rojo", "🗑 Grupo eliminado: " + g.code, "Se quitó de la página. En Classroom elimínalo/archívalo al sincronizar.");
  saveState(); renderAll();
}
function addGroupDialog() {
  showModal("+ Nuevo grupo", `
    <label>Nombre / código del grupo<input id="ngCode" placeholder="Ej. BM IABT8C"></label>
    <label>Materia<input id="ngSubject" placeholder="Ej. Biología Molecular"></label>
    <label>Alumnos<input id="ngStudents" type="number" min="0" value="0"></label>
    <label>Código de Classroom (si ya existe)<input id="ngClassCode" placeholder="opcional"></label>
    <label>Color<select id="ngColor">${GROUP_COLORS.map(c => `<option value="${c}" style="background:${c}">${c}</option>`).join("")}</select></label>
    <p class="muted small">El grupo se guarda localmente. Con sincronización activa se podrá crear también la clase en Classroom.</p>`, [
    { label: "Crear grupo", cls: "primary", fn: () => {
        const code = $("ngCode").value.trim(); if (!code) return;
        const subject = $("ngSubject").value.trim() || "Materia";
        state.groups.push({ id: uid(), code, subject, students: Number($("ngStudents").value) || 0,
          classCode: $("ngClassCode").value.trim(), color: $("ngColor").value,
          icon: /tutor/i.test(subject) ? "🤝" : "🧬", base: false });
        saveState(); renderAll();
      } },
    { label: "Cancelar", fn: null }
  ]);
}
function renderGroupDetail() {
  const g = groupById(selectedGroupId);
  const box = $("groupDetail");
  if (!g || state.deletedBase.includes(g.id)) { box.innerHTML = ""; return; }
  const acts = state.activities.filter(a => a.groupId === g.id);
  const invites = state.invitations[g.id] || [];
  box.innerHTML = `<div class="card">
    <div class="row-between"><h2>${g.icon} ${esc(g.code)} · ${esc(g.subject)}</h2>
      <div class="inline-actions">
        <a class="btn ghost small" href="https://classroom.google.com" target="_blank" rel="noopener">Abrir Classroom ↗</a>
        <button class="btn ghost small" id="btnCopyCode">Copiar código ${esc(g.classCode || "")}</button>
        <button class="btn danger small" id="btnDeleteGroup">🗑 Eliminar grupo</button>
      </div></div>
    <p class="muted">${g.students} alumnos · Código de clase: <strong>${esc(g.classCode || "—")}</strong> · ${acts.length} actividad(es) guardada(s)</p>
    <h3>✉ Invitaciones por correo</h3>
    <p class="muted small">Pega matrículas o correos (uno por línea o separados por coma). Si solo pones la matrícula, se completa <strong>@upbicentenario.edu.mx</strong>.</p>
    <textarea id="inviteInput" rows="3" placeholder="202400123&#10;202400124@upbicentenario.edu.mx"></textarea>
    <div class="form-actions">
      <button class="btn primary small" id="btnSaveInvites">Guardar lista</button>
      <button class="btn ghost small" id="btnCopyInvites">Copiar correos</button>
      <a class="btn ghost small" id="btnMailInvites" href="#">Enviar invitaciones por correo</a>
    </div>
    <h3>📚 Actividades en Classroom</h3>
    <div class="btn-grid">
      <button class="btn ghost small" id="btnFetchCoursework">↻ Traer actividades de Classroom</button>
    </div>
    <div id="remoteActivities" class="stack" style="margin-top:10px"></div>
    <div id="inviteList">${invites.length ? invites.map(e => `<span class="tag">${esc(e)}</span>`).join("") : `<p class="muted small">Sin correos guardados para este grupo.</p>`}</div>
  </div>`;
  $("btnCopyCode").addEventListener("click", () => copyText(g.classCode || "", "Código copiado: " + g.classCode));
  $("btnFetchCoursework").addEventListener("click", () => fetchRemoteActivities(g));
  $("btnDeleteGroup").addEventListener("click", () => confirmDeleteGroup(g.id));
  $("btnSaveInvites").addEventListener("click", () => {
    const emails = parseEmails($("inviteInput").value);
    state.invitations[g.id] = Array.from(new Set([...(state.invitations[g.id] || []), ...emails]));
    saveState(); renderGroupDetail();
  });
  $("btnCopyInvites").addEventListener("click", () => copyText((state.invitations[g.id] || []).join(", "), "Correos copiados."));
  const mail = $("btnMailInvites");
  const list = state.invitations[g.id] || [];
  mail.href = "mailto:" + encodeURIComponent(list.join(",")) +
    "?subject=" + encodeURIComponent("Invitación a Google Classroom · " + g.code) +
    "&body=" + encodeURIComponent("Hola, te invito a unirte a la clase " + g.code + " (" + g.subject + ") en Google Classroom.\nCódigo de clase: " + (g.classCode || "") + "\nEntra a https://classroom.google.com y usa el código para unirte.\n\nJose Luis Moreno Ortiz · UPB");
}
function parseEmails(text) {
  return text.split(/[\s,;]+/).map(s => s.trim()).filter(Boolean).map(s => s.includes("@") ? s.toLowerCase() : s.toLowerCase() + "@upbicentenario.edu.mx");
}
function copyText(text, msg) {
  if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast(msg));
  else toast(text);
}
function toast(msg) {
  showModal("Control de Clases", `<p>${esc(msg)}</p>`, [{ label: "Aceptar", cls: "primary", fn: null }]);
}

/* ---------- Actividades y rúbrica ---------- */
function rubricFromTemplate(key) {
  return (TEMPLATES[key] || TEMPLATES.general).rubric.map(r => ({ name: r[0], pct: r[1] }));
}
function renderRubric(rows) {
  $("rubricRows").innerHTML = rows.map((r, i) => `<div class="rubric-row">
    <label>Criterio ${i + 1}<input class="rub-name" value="${esc(r.name)}"></label>
    <label>%<input class="rub-pct" type="number" min="0" max="100" value="${r.pct}"></label>
    <button type="button" class="rm" data-rm="${i}" title="Quitar criterio">✕</button></div>`).join("");
  document.querySelectorAll("[data-rm]").forEach(b => b.addEventListener("click", () => {
    const cur = readRubric(); cur.splice(Number(b.dataset.rm), 1); renderRubric(cur);
  }));
  document.querySelectorAll(".rub-pct").forEach(i => i.addEventListener("input", updateRubricSum));
  updateRubricSum();
}
function readRubric() {
  return Array.from(document.querySelectorAll(".rubric-row")).map(row => ({
    name: row.querySelector(".rub-name").value.trim(),
    pct: Number(row.querySelector(".rub-pct").value) || 0
  })).filter(r => r.name);
}
function updateRubricSum() {
  const sum = readRubric().reduce((a, r) => a + r.pct, 0);
  const chip = $("rubricSum");
  chip.textContent = "Suma: " + sum + "%" + (sum === 100 ? " ✓" : " (debe ser 100)");
  chip.classList.toggle("bad", sum !== 100);
  return sum;
}
function applyTemplate(key) {
  const t = TEMPLATES[key] || TEMPLATES.general;
  $("actInstructions").value = t.instructions;
  renderRubric(rubricFromTemplate(key));
}
function saveActivity(publish) {
  const title = $("actTitle").value.trim();
  if (!title) { $("activityMsg").textContent = "Escribe un título."; return; }
  const rubric = readRubric();
  const sum = rubric.reduce((a, r) => a + r.pct, 0);
  const act = {
    id: uid(), type: $("actType").value, groupId: $("actGroup").value, title,
    due: $("actDue").value, points: Number($("actPoints").value) || 0,
    instructions: $("actInstructions").value.trim(), rubric,
    status: "local", created: Date.now()
  };
  state.activities.unshift(act);
  const g = groupById(act.groupId);
  addNews("verde", "📝 " + cap(act.type) + " guardada · " + (g ? g.code : ""), title + (act.due ? " · entrega " + fmtShort(act.due) : ""));
  saveState(); renderActivities(); renderGroups(); renderNews();
  $("activityMsg").textContent = (sum !== 100 ? "⚠ La rúbrica suma " + sum + "% (se normaliza al calificar). " : "") +
    "Guardada localmente" + (publish ? ", publicando…" : ".");
  if (publish) publishActivity(act);
}
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function renderActivities() {
  $("activityList").innerHTML = state.activities.length ? state.activities.map(a => {
    const g = groupById(a.groupId);
    return `<div class="item"><h3>${a.type === "aviso" ? "📢" : "📝"} ${esc(a.title)}</h3>
      <p><span class="tag">${esc(cap(a.type))}</span><span class="tag ${a.status === "publicada" ? "done" : "pending"}">${a.status === "publicada" ? "✓ En Classroom" : "⏳ Local / pendiente"}</span>
      ${g ? esc(g.code) : ""}${a.due ? " · entrega " + fmtShort(a.due) : ""} · ${a.points} pts</p>
      <p>${esc(a.instructions)}</p>
      <p class="small">Rúbrica: ${a.rubric.map(r => esc(r.name) + " " + r.pct + "%").join(" · ") || "sin rúbrica"}</p>
      <div class="btn-grid">
        <button class="btn primary small" data-eval="${a.id}">🤖 Evaluar actividad</button>
        <button class="btn ghost small" data-rubric="${a.id}">📋 Rúbrica</button>
        <button class="btn ghost small" data-pub="${a.id}">Publicar en Classroom</button>
        <button class="btn ghost small" data-mail="${a.id}">✉ Avisar por correo</button>
        <button class="btn danger small" data-delact="${a.id}">Eliminar</button>
      </div></div>`;
  }).join("") : `<div class="empty"><span class="empty-icon">📝</span><strong>Sin actividades guardadas</strong><span>Dicta una con el micrófono 🎙 o captura el formulario de arriba.</span></div>`;
  document.querySelectorAll("[data-delact]").forEach(b => b.addEventListener("click", () => {
    state.activities = state.activities.filter(a => a.id !== b.dataset.delact); saveState(); renderActivities(); renderGroups();
  }));
  document.querySelectorAll("[data-eval]").forEach(b => b.addEventListener("click", () => {
    const a = state.activities.find(x => x.id === b.dataset.eval); if (a) startEvaluation(a);
  }));
  document.querySelectorAll("[data-rubric]").forEach(b => b.addEventListener("click", () => {
    const a = state.activities.find(x => x.id === b.dataset.rubric); if (a) rubricDialog(a);
  }));
  document.querySelectorAll("[data-pub]").forEach(b => b.addEventListener("click", () => {
    const a = state.activities.find(x => x.id === b.dataset.pub); if (a) publishActivity(a);
  }));
  document.querySelectorAll("[data-mail]").forEach(b => b.addEventListener("click", () => {
    const a = state.activities.find(x => x.id === b.dataset.mail); if (!a) return;
    const g = groupById(a.groupId); const list = state.invitations[a.groupId] || [];
    location.href = "mailto:" + encodeURIComponent(list.join(",")) +
      "?subject=" + encodeURIComponent(cap(a.type) + " · " + (g ? g.code : "") + " · " + a.title) +
      "&body=" + encodeURIComponent(a.title + "\n\n" + a.instructions + (a.due ? "\n\nFecha de entrega: " + fmtShort(a.due) : "") + "\n\nRevisa Google Classroom para entregar.");
  }));
}

/* ---------- Voz ---------- */
function parseVoice(text) {
  const t = " " + text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") + " ";
  let type = "actividad";
  if (/ aviso | anuncia| notifica/.test(t)) type = "aviso";
  else if (/ tarea /.test(t)) type = "tarea";
  let groupId = selectedGroupId;
  if (/ocho a|8 ?a|8a/.test(t)) groupId = "g8a";
  else if (/ocho b|8 ?b|8b/.test(t)) groupId = "g8b";
  else if (/dos c|2 ?c|2c/.test(t)) groupId = "g2c";
  else if (/cinco a|5 ?a|5a/.test(t)) groupId = "g5a";
  else if (/tutoria/.test(t)) groupId = "g5a";
  else if (/biologia|molecular/.test(t)) groupId = "g8a";
  let due = "";
  const today = new Date();
  if (/pasado manana/.test(t)) due = isoDate(addDays(today, 2));
  else if (/manana/.test(t)) due = isoDate(addDays(today, 1));
  else {
    const days = { lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6, domingo: 0 };
    for (const name in days) if (t.includes(" " + name)) {
      let diff = (days[name] - today.getDay() + 7) % 7; if (diff === 0) diff = 7;
      due = isoDate(addDays(today, diff)); break;
    }
    const m = t.match(/(\d{1,2}) de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)/);
    if (m) {
      const months = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
      let y = today.getFullYear();
      let d = new Date(y, months.indexOf(m[2]), Number(m[1]));
      if (d < stripTime(today)) d = new Date(y + 1, months.indexOf(m[2]), Number(m[1]));
      due = isoDate(d);
    }
  }
  let title = text.replace(/^(actividad|tarea|aviso)\s+(para\s+)?(el\s+|la\s+)?(grupo\s+)?(ocho\s*[ab]|8\s*[ab]|dos\s*c|2\s*c|cinco\s*a|5\s*a|biolog[ií]a molecular|tutor[ií]a)?[,:]?\s*/i, "").trim();
  title = title.replace(/\s+para\s+(el\s+|la\s+)?(lunes|martes|miércoles|miercoles|jueves|viernes|sábado|sabado|domingo|mañana|manana).*$/i, "").trim();
  if (!title) title = text;
  return { type, groupId, due, title: cap(title) };
}
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function applyVoice(text) {
  const p = parseVoice(text);
  $("actType").value = p.type;
  if (groupById(p.groupId)) { $("actGroup").value = p.groupId; selectedGroupId = p.groupId; renderGroups(); }
  $("actTitle").value = p.title;
  if (p.due) $("actDue").value = p.due;
  const g = groupById(p.groupId);
  const tpl = /laboratorio|practica|extraccion|pcr|gel/.test(text.toLowerCase()) ? "laboratorio"
    : /reporte|informe/.test(text.toLowerCase()) ? "reporte"
    : /exposicion|presentacion/.test(text.toLowerCase()) ? "exposicion"
    : /cuestionario|preguntas/.test(text.toLowerCase()) ? "cuestionario"
    : (g && /tutor/i.test(g.subject)) ? "tutoria" : "general";
  $("actTemplate").value = tpl; applyTemplate(tpl);
  if (/pdf/i.test(text)) $("actInstructions").value += " Entrega en PDF.";
  $("micStatus").textContent = "✓ Interpretado: " + cap(p.type) + " para " + (g ? g.code : "grupo") + (p.due ? ", entrega " + fmtShort(p.due) : "") + ". Revisa y guarda.";
  $("activityCard").scrollIntoView({ behavior: "smooth" });
}
function startDictation() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { $("micStatus").textContent = "Tu navegador no soporta dictado por voz; escribe la instrucción en el campo de abajo."; $("voiceText").focus(); return; }
  const rec = new SR();
  rec.lang = "es-MX"; rec.interimResults = false; rec.maxAlternatives = 1;
  $("btnMic").classList.add("listening");
  $("micStatus").textContent = "🎙 Escuchando… di la actividad, el grupo y la fecha.";
  rec.onresult = e => { const text = e.results[0][0].transcript; $("voiceText").value = text; applyVoice(text); };
  rec.onerror = e => { $("micStatus").textContent = "No se pudo dictar (" + e.error + "). Escribe la instrucción abajo."; };
  rec.onend = () => $("btnMic").classList.remove("listening");
  rec.start();
}

/* ---------- Novedades ---------- */
function addNews(color, title, body) {
  state.news.unshift({ id: uid(), color, title, body, time: Date.now() });
}
function renderNews() {
  $("newsCount").textContent = state.news.length ? state.news.length + " novedad(es) sin leer" : "";
  const badge = $("badgeNovedades");
  badge.hidden = !state.news.length; badge.textContent = state.news.length;
  $("newsList").innerHTML = state.news.length ? state.news.map(n => `
    <div class="item news-item ${n.color}">
      <input type="checkbox" class="news-check" value="${n.id}">
      <div><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p>
      <p class="small">${new Date(n.time).toLocaleString("es-MX")}</p></div>
    </div>`).join("") : `<div class="empty"><span class="empty-icon">🎉</span><strong>Sin novedades</strong><span>Aquí verás quién entregó cada actividad y las alarmas de alumnos en rojo.</span></div>`;
}
function deleteSelectedNews() {
  const ids = Array.from(document.querySelectorAll(".news-check:checked")).map(c => c.value);
  if (!ids.length) { toast("Selecciona al menos una novedad."); return; }
  state.news = state.news.filter(n => !ids.includes(n.id));
  saveState(); renderNews();
}

/* ---------- Semáforo de calificaciones ---------- */
function gradeColor(s) { return (s.avg < 6 || s.missing >= 3) ? "rojo" : (s.avg < 8 || s.missing > 0) ? "amarillo" : "verde"; }
function initials(name) { return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase(); }
function renderGrades() {
  const visible = state.grades.filter(s => !s.dismissed && groupById(s.groupId) && !state.deletedBase.includes(s.groupId))
    .sort((a, b) => a.avg - b.avg || b.missing - a.missing);
  const counts = { verde: 0, amarillo: 0, rojo: 0 };
  visible.forEach(s => counts[gradeColor(s)]++);
  $("gradeCounts").innerHTML = `<span>🟢 Verde ${counts.verde}</span><span>🟡 Amarillo ${counts.amarillo}</span><span>🔴 Rojo ${counts.rojo}</span>`;
  $("gradeList").innerHTML = visible.length ? visible.map(s => {
    const g = groupById(s.groupId), c = gradeColor(s);
    const hex = c === "verde" ? "#34d399" : c === "amarillo" ? "#fbbf24" : "#f87171";
    return `<div class="item grade-item">
      <input type="checkbox" class="grade-check" value="${s.id}">
      <div class="avatar" style="background:linear-gradient(135deg,${g.color},${shade(g.color, -40)})">${esc(initials(s.name))}</div>
      <div class="g-main"><h3>${c === "verde" ? "🟢" : c === "amarillo" ? "🟡" : "🔴"} ${esc(s.name)}</h3>
        <p>${esc(g.code)} · prom. ${s.avg.toFixed(1)} / 10 · ✕ ${s.missing} faltante(s)</p>
        <div class="progress"><i style="width:${s.avg * 10}%;background:${hex}"></i></div></div>
      <button class="btn danger small" data-delgrade="${s.id}">Quitar</button>
    </div>`;
  }).join("") : `<div class="empty"><span class="empty-icon">🚦</span><strong>Sin alumnos visibles</strong><span>Agrega alumnos abajo o restaura los que marcaste leídos.</span></div>`;
  document.querySelectorAll("[data-delgrade]").forEach(b => b.addEventListener("click", () => {
    state.grades = state.grades.filter(s => s.id !== b.dataset.delgrade); saveState(); renderGrades();
  }));
}
function dismissSelectedGrades() {
  const ids = Array.from(document.querySelectorAll(".grade-check:checked")).map(c => c.value);
  if (!ids.length) { toast("Selecciona al menos un alumno."); return; }
  state.grades.forEach(s => { if (ids.includes(s.id)) s.dismissed = true; });
  saveState(); renderGrades();
}

/* ---------- Modal ---------- */
function showModal(title, bodyHtml, actions) {
  $("modalTitle").textContent = title;
  $("modalBody").innerHTML = bodyHtml;
  const box = $("modalActions"); box.innerHTML = "";
  (actions || [{ label: "Aceptar", cls: "primary", fn: null }]).forEach(a => {
    const b = document.createElement("button");
    b.className = "btn " + (a.cls || "ghost"); b.textContent = a.label;
    if (actions && actions.length > 2) b.classList.add("menu-btn");
    b.addEventListener("click", () => { hideModal(); if (a.fn) a.fn(); });
    box.appendChild(b);
  });
  const backdrop = $("modalBackdrop");
  backdrop.classList.remove("is-hidden");
  backdrop.hidden = false;
  backdrop.removeAttribute("aria-hidden");
}
function hideModal() {
  const backdrop = $("modalBackdrop");
  backdrop.hidden = true;
  backdrop.classList.add("is-hidden");
  backdrop.setAttribute("aria-hidden", "true");
}

/* ---------- Google Classroom (OAuth web, opcional) ----------
   Requiere un client ID tipo "Aplicación web" creado en Google Cloud con
   https://msa-luis.github.io como origen JavaScript autorizado.
   Sin client ID no hay sincronización real: todo queda local. */
const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/classroom.courses.readonly",
  "https://www.googleapis.com/auth/classroom.coursework.students",
  "https://www.googleapis.com/auth/classroom.announcements",
  "https://www.googleapis.com/auth/classroom.rosters.readonly",
  "https://www.googleapis.com/auth/drive.readonly",
  "openid", "email"
].join(" ");
function renderSyncStatus() {
  const el = $("syncStatus");
  if (googleToken) el.textContent = "✓ Conectado a Google Classroom. Cursos detectados: " + googleCourses.length + ".";
  else if (state.settings.clientId) el.textContent = "Client ID configurado. Toca Conectar para autorizar con tu cuenta institucional.";
  else el.textContent = "Sin conectar: falta capturar un client ID web en Ajustes. Mientras tanto, actividades, novedades y semáforo se guardan solo en este navegador.";
}
function loadGis() {
  return new Promise((resolve, reject) => {
    if (window.google && google.accounts) return resolve();
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
}
async function connectGoogle() {
  const clientId = (state.settings.clientId || "").trim() || "971998713543-bqdgj77f66a5lkk3muu0e0qu9npla197.apps.googleusercontent.com";
  if (!clientId) {
    showModal("Falta el client ID web", `<p>Para sincronizar de verdad necesitas crear en Google Cloud un cliente OAuth tipo <strong>Aplicación web</strong>, agregar <strong>https://msa-luis.github.io</strong> como origen autorizado y pegar el client ID en <strong>Ajustes</strong>.</p><p class="muted">Sin eso, la página funciona completa en modo local.</p>`,
      [{ label: "Ir a Ajustes", cls: "primary", fn: () => switchTab("ajustes") }, { label: "Cancelar", fn: null }]);
    return;
  }
  try {
    await loadGis();
    const client = google.accounts.oauth2.initTokenClient({
      client_id: clientId, scope: GOOGLE_SCOPES,
      callback: async resp => {
        if (resp.error) { toast("Google rechazó el acceso: " + resp.error); return; }
        googleToken = resp.access_token;
        await fetchCourses();
        renderSyncStatus();
        addNews("verde", "🔗 Classroom conectado", "Cursos detectados: " + googleCourses.map(c => c.name).join(", "));
        saveState(); renderNews();
      }
    });
    client.requestAccessToken();
  } catch (e) { toast("No se pudo cargar Google Identity Services."); }
}
async function classroomFetch(path, options) {
  const r = await fetch("https://classroom.googleapis.com" + path, Object.assign({}, options, {
    headers: Object.assign({ "Authorization": "Bearer " + googleToken, "Content-Type": "application/json" }, (options && options.headers) || {})
  }));
  if (!r.ok) throw new Error("Classroom API " + r.status + ": " + (await r.text()).slice(0, 200));
  return r.status === 204 ? {} : r.json();
}
async function fetchCourses() {
  const data = await classroomFetch("/v1/courses?courseStates=ACTIVE&pageSize=100");
  googleCourses = data.courses || [];
  return googleCourses;
}
function matchCourse(group) {
  if (!group) return null;
  return googleCourses.find(c => (c.enrollmentCode && group.classCode && c.enrollmentCode.toLowerCase() === group.classCode.toLowerCase()))
    || googleCourses.find(c => c.name && c.name.toUpperCase().includes(group.code.replace("BM ", "").replace("TUT ", "")));
}
async function publishActivity(act) {
  if (!googleToken) {
    $("activityMsg").textContent = "Guardada localmente. Conecta Google Classroom (client ID web en Ajustes) para publicarla.";
    return;
  }
  try {
    if (!googleCourses.length) await fetchCourses();
    const group = groupById(act.groupId);
    const course = matchCourse(group);
    if (!course) { toast("No encontré el curso de " + (group ? group.code : "") + " en tu Classroom."); return; }
    const rubricText = act.rubric.length
      ? "\n\nRÚBRICA DE EVALUACIÓN\n" + act.rubric.map(r => "• " + r.name + ": " + r.pct + "%").join("\n") +
        "\nNiveles: Excelente 100% · Bueno 85% · Suficiente 70% · Insuficiente 50%."
      : "";
    if (act.type === "aviso") {
      await classroomFetch("/v1/courses/" + course.id + "/announcements", {
        method: "POST", body: JSON.stringify({ text: act.title + "\n\n" + act.instructions, state: "PUBLISHED" })
      });
    } else {
      const body = { title: act.title, description: act.instructions + rubricText, workType: "ASSIGNMENT", state: "PUBLISHED", maxPoints: act.points || 100 };
      if (act.due) {
        const d = parseISO(act.due);
        body.dueDate = { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
        body.dueTime = { hours: 23, minutes: 59 };
      }
      const created = await classroomFetch("/v1/courses/" + course.id + "/courseWork", { method: "POST", body: JSON.stringify(body) });
      if (created && created.id) { act.courseworkId = created.id; act.courseId = course.id; }
    }
    act.status = "publicada"; saveState(); renderActivities();
    $("activityMsg").textContent = "✓ Publicado en Classroom (" + course.name + ").";
  } catch (e) {
    $("activityMsg").textContent = "No se pudo publicar: " + e.message;
  }
}


/* ---------- Evaluación con Gemini (como la APK v1.0.20) ----------
   La clave la pega Jose una vez en Ajustes y vive solo en localStorage
   de su navegador: NUNCA va incrustada en este código público. */
let remoteActivities = [];

function geminiModel() {
  const m = (state.settings.geminiModel || "").trim();
  return (!m || m.startsWith("gemini-2.5")) ? "gemini-3.5-flash-lite" : m;
}
function activityKey(act) { return act.courseworkId || act.id; }
function autoRubricText(act) {
  if (act.rubric && act.rubric.length)
    return act.rubric.map(r => "• " + r.name + ": " + r.pct + "%").join("\n") +
      "\nNiveles: Excelente 100% · Bueno 85% · Suficiente 70% · Insuficiente 50% de cada criterio.";
  const t = ((act.title || "") + " " + (act.instructions || "")).toLowerCase();
  const key = /laboratorio|practica|práctica|extraccion|extracción|pcr/.test(t) ? "laboratorio"
    : /reporte|informe/.test(t) ? "reporte"
    : /exposicion|exposición|presentacion|presentación/.test(t) ? "exposicion"
    : /cuestionario|preguntas/.test(t) ? "cuestionario" : "general";
  return TEMPLATES[key].rubric.map(r => "• " + r[0] + ": " + r[1] + "%").join("\n") +
    "\nNiveles: Excelente 100% · Bueno 85% · Suficiente 70% · Insuficiente 50% de cada criterio.";
}
function effectiveRubric(act) {
  const attached = state.rubrics[activityKey(act)];
  return attached && attached.trim()
    ? { text: attached, source: "Rúbrica adjunta (editable)" }
    : { text: autoRubricText(act), source: "Rúbrica automática" };
}
function rubricDialog(act) {
  const r = effectiveRubric(act);
  showModal("📋 Rúbrica · " + act.title,
    `<p class="muted small">${esc(r.source)}. Gemini evaluará conforme a esta rúbrica, sobre 100.</p>
     <textarea id="rubricEdit" class="rubric-edit">${esc(r.text)}</textarea>`, [
    { label: "Guardar rúbrica adjunta", cls: "primary", fn: () => {
        state.rubrics[activityKey(act)] = $("rubricEdit").value.trim();
        saveState(); toast("✓ Rúbrica adjunta guardada para esta actividad.");
      } },
    { label: "Usar automática", fn: () => {
        delete state.rubrics[activityKey(act)]; saveState();
        toast("Se usará la rúbrica automática.");
      } },
    { label: "Cancelar", fn: null }
  ]);
}
async function fetchRemoteActivities(group) {
  const box = $("remoteActivities");
  if (!googleToken) {
    box.innerHTML = `<div class="empty"><span class="empty-icon">🔗</span><strong>Classroom no conectado</strong><span>Toca «Conectar Google Classroom» arriba para traer las actividades reales y evaluarlas.</span></div>`;
    return;
  }
  box.innerHTML = `<p class="eval-progress">Trayendo actividades…</p>`;
  try {
    if (!googleCourses.length) await fetchCourses();
    const course = matchCourse(group);
    if (!course) { box.innerHTML = `<div class="empty"><strong>Curso no encontrado</strong><span>No encontré ${esc(group.code)} en tu Classroom.</span></div>`; return; }
    const data = await classroomFetch("/v1/courses/" + course.id + "/courseWork?pageSize=100&orderBy=updateTime desc");
    remoteActivities = (data.courseWork || []).map(cw => ({
      id: "remote-" + cw.id, courseworkId: cw.id, courseId: course.id, groupId: group.id,
      type: "actividad", title: cw.title || "Actividad", instructions: cw.description || "",
      points: cw.maxPoints || 100, rubric: [], status: "publicada", remote: true
    }));
    box.innerHTML = remoteActivities.length ? remoteActivities.map(a => `
      <div class="item"><h3>📝 ${esc(a.title)}</h3>
        <p><span class="tag done">✓ En Classroom</span>${esc(group.code)} · ${a.points} pts</p>
        <div class="btn-grid">
          <button class="btn primary small" data-eval-remote="${esc(a.id)}">🤖 Evaluar actividad</button>
          <button class="btn ghost small" data-rubric-remote="${esc(a.id)}">📋 Rúbrica</button>
        </div></div>`).join("")
      : `<div class="empty"><span class="empty-icon">📭</span><strong>Sin actividades en Classroom</strong><span>Este curso aún no tiene actividades publicadas.</span></div>`;
    box.querySelectorAll("[data-eval-remote]").forEach(b => b.addEventListener("click", () => {
      const a = remoteActivities.find(x => x.id === b.dataset.evalRemote); if (a) startEvaluation(a);
    }));
    box.querySelectorAll("[data-rubric-remote]").forEach(b => b.addEventListener("click", () => {
      const a = remoteActivities.find(x => x.id === b.dataset.rubricRemote); if (a) rubricDialog(a);
    }));
  } catch (e) {
    box.innerHTML = `<div class="empty"><strong>No se pudieron traer</strong><span>${esc(e.message)}</span></div>`;
  }
}
function startEvaluation(act) {
  if (!state.settings.geminiKey) {
    showModal("🤖 Falta tu clave de Gemini",
      `<p>Pega tu clave de Gemini <strong>una sola vez</strong> en Ajustes: queda guardada solo en este navegador, nunca en el código de la página.</p>`, [
      { label: "Ir a Ajustes", cls: "primary", fn: () => switchTab("ajustes") },
      { label: "Cancelar", fn: null }]);
    return;
  }
  if (!googleToken) {
    showModal("🔗 Conecta Classroom",
      `<p>Para evaluar necesito traer las entregas: toca «Conectar Google Classroom» y autoriza con tu cuenta institucional.</p>`, [
      { label: "Conectar ahora", cls: "primary", fn: connectGoogle },
      { label: "Cancelar", fn: null }]);
    return;
  }
  const r = effectiveRubric(act);
  const last = state.settings.evalAuto;
  showModal("🤖 Evaluar actividad",
    `<p><strong>${esc(act.title)}</strong></p>
     <p class="muted small">${esc(r.source)} · Modelo ${esc(geminiModel())} · Calificación sobre 100</p>
     <p><strong>⚡ Automática:</strong> Gemini evalúa a todos, asigna la nota y devuelve la entrega a cada alumno sin revisión previa.</p>
     <p><strong>👁 Revisar antes de enviar:</strong> ves las calificaciones y la retroalimentación primero; nada se envía hasta que toques «Asignar y devolver».</p>
     <p class="muted small">Sin entrega o con archivo no legible (PDF/imagen) no se califica a ciegas: queda reportado en el resumen.</p>`, [
    { label: "⚡ Automática: evaluar y enviar a todos", cls: last === false ? "ghost" : "primary",
      fn: () => { state.settings.evalAuto = true; saveState(); runEvaluation(act, true); } },
    { label: "👁 Revisar antes de enviar", cls: last === false ? "primary" : "ghost",
      fn: () => { state.settings.evalAuto = false; saveState(); runEvaluation(act, false); } },
    { label: "📋 Ver rúbrica", fn: () => rubricDialog(act) },
    { label: "Cancelar", fn: null }
  ]);
}
function evalProgress(text) {
  const el = $("evalProgress"); if (el) el.textContent = text;
}
async function resolveCoursework(act) {
  if (act.courseId && act.courseworkId) return act;
  if (!googleCourses.length) await fetchCourses();
  const course = matchCourse(groupById(act.groupId));
  if (!course) throw new Error("No encontré el curso en tu Classroom. Conecta y trae las actividades del grupo.");
  const data = await classroomFetch("/v1/courses/" + course.id + "/courseWork?pageSize=100");
  const cw = (data.courseWork || []).find(c => (c.title || "").trim().toLowerCase() === act.title.trim().toLowerCase());
  if (!cw) throw new Error("Esta actividad aún no está publicada en Classroom. Publícala primero o tráela con «Traer actividades de Classroom».");
  act.courseId = course.id; act.courseworkId = cw.id;
  if (cw.maxPoints) act.points = cw.maxPoints;
  const local = state.activities.find(a => a.id === act.id);
  if (local) { local.courseId = act.courseId; local.courseworkId = act.courseworkId; saveState(); }
  return act;
}
async function fetchAllSubmissions(act) {
  const out = []; let pageToken = "";
  do {
    const data = await classroomFetch("/v1/courses/" + act.courseId + "/courseWork/" + act.courseworkId +
      "/studentSubmissions?pageSize=100" + (pageToken ? "&pageToken=" + encodeURIComponent(pageToken) : ""));
    out.push(...(data.studentSubmissions || []));
    pageToken = data.nextPageToken || "";
  } while (pageToken);
  return out;
}
async function fetchStudentNames(courseId) {
  const map = {};
  try {
    const data = await classroomFetch("/v1/courses/" + courseId + "/students?pageSize=200");
    (data.students || []).forEach(st => {
      if (st.profile) map[st.userId] = st.profile.name.fullName || st.profile.emailAddress || st.userId;
    });
  } catch (e) { /* sin nombres: se usa el id */ }
  return map;
}
async function driveFileText(fileId) {
  const metaResp = await fetch("https://www.googleapis.com/drive/v3/files/" + fileId + "?fields=mimeType,name",
    { headers: { "Authorization": "Bearer " + googleToken } });
  if (!metaResp.ok) throw new Error("Drive " + metaResp.status);
  const meta = await metaResp.json();
  const mime = meta.mimeType || "";
  let url = null;
  if (mime === "application/vnd.google-apps.document" || mime === "application/vnd.google-apps.presentation")
    url = "https://www.googleapis.com/drive/v3/files/" + fileId + "/export?mimeType=text/plain";
  else if (mime === "application/vnd.google-apps.spreadsheet")
    url = "https://www.googleapis.com/drive/v3/files/" + fileId + "/export?mimeType=text/csv";
  else if (mime.startsWith("text/") || mime === "application/json" || mime === "application/xml")
    url = "https://www.googleapis.com/drive/v3/files/" + fileId + "?alt=media";
  if (!url) return null; // PDF, imagen, video… no legible automáticamente
  const r = await fetch(url, { headers: { "Authorization": "Bearer " + googleToken } });
  if (!r.ok) throw new Error("Drive " + r.status);
  return (await r.text()).slice(0, 30000);
}
async function submissionContent(sub) {
  const parts = [], attachments = [];
  let unreadable = false;
  if (sub.shortAnswerSubmission && sub.shortAnswerSubmission.answer)
    parts.push("Respuesta: " + sub.shortAnswerSubmission.answer);
  if (sub.multipleChoiceSubmission && sub.multipleChoiceSubmission.answer)
    parts.push("Respuesta: " + sub.multipleChoiceSubmission.answer);
  const atts = (sub.assignmentSubmission && sub.assignmentSubmission.attachments) || [];
  for (const att of atts) {
    if (att.driveFile) {
      attachments.push(att.driveFile.title || "Archivo de Drive");
      try {
        const text = await driveFileText(att.driveFile.id);
        if (text) parts.push("Archivo «" + (att.driveFile.title || "") + "»:\n" + text);
        else unreadable = true;
      } catch (e) { unreadable = true; }
    } else if (att.link) { attachments.push(att.link.title || att.link.url); unreadable = true; }
    else if (att.youTubeVideo) { attachments.push("Video: " + (att.youTubeVideo.title || "")); unreadable = true; }
    else if (att.form) { attachments.push("Formulario"); unreadable = true; }
  }
  return { text: parts.join("\n\n").slice(0, 30000), attachments, unreadable, hasSubmission: atts.length > 0 || parts.length > 0 };
}
async function geminiGenerate(prompt) {
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + geminiModel() + ":generateContent", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": state.settings.geminiKey },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, responseMimeType: "application/json" }
    })
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = (data.error && data.error.message) || ("HTTP " + r.status);
    if (r.status === 400 || r.status === 401 || r.status === 403)
      throw new Error("Gemini rechazó la clave o el acceso (" + r.status + "): " + msg);
    if (r.status === 404) throw new Error("Modelo no encontrado: " + geminiModel() + ". Revisa el modelo en Ajustes.");
    if (r.status === 429) throw new Error("Cuota de Gemini agotada por ahora (429). Intenta más tarde.");
    throw new Error("Gemini " + r.status + ": " + msg);
  }
  const text = (((data.candidates || [])[0] || {}).content || {}).parts;
  const raw = text && text[0] ? text[0].text : "";
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("Gemini no devolvió una calificación válida.");
  const parsed = JSON.parse(match[0]);
  let grade = Number(parsed.calificacion);
  if (isNaN(grade) && Array.isArray(parsed.criterios))
    grade = parsed.criterios.reduce((a, c) => a + (Number(c.puntos) || 0), 0);
  grade = Math.max(0, Math.min(100, Math.round(grade)));
  return { grade, feedback: parsed.retroalimentacion || "", criteria: Array.isArray(parsed.criterios) ? parsed.criterios : [] };
}
async function testGemini() {
  const key = $("setGeminiKey").value.trim();
  if (!key) { $("geminiMsg").textContent = "Pega primero tu clave de Gemini."; return; }
  state.settings.geminiKey = key;
  state.settings.geminiModel = $("setGeminiModel").value.trim() || "gemini-3.5-flash-lite";
  saveState();
  $("geminiMsg").textContent = "Probando Gemini…";
  try {
    const r = await geminiGenerate('Responde solo JSON: {"calificacion":100,"retroalimentacion":"OK","criterios":[]}');
    $("geminiMsg").textContent = "✓ Gemini responde bien (" + geminiModel() + ").";
  } catch (e) { $("geminiMsg").textContent = "⚠ " + e.message; }
}
async function assignGrade(act, sub, grade100) {
  const maxPoints = act.points || 100;
  const scaled = Math.round(grade100 * maxPoints / 100 * 100) / 100;
  await classroomFetch("/v1/courses/" + act.courseId + "/courseWork/" + act.courseworkId +
    "/studentSubmissions/" + sub.id + "?updateMask=assignedGrade,draftGrade", {
    method: "PATCH", body: JSON.stringify({ assignedGrade: scaled, draftGrade: scaled })
  });
  return scaled;
}
async function returnSubmission(act, sub) {
  await classroomFetch("/v1/courses/" + act.courseId + "/courseWork/" + act.courseworkId +
    "/studentSubmissions/" + sub.id + ":return", { method: "POST", body: "{}" });
}
function resultCard(r) {
  const color = r.grade == null ? "" : r.grade >= 80 ? "verde" : r.grade >= 60 ? "amarillo" : "rojo";
  return `<div class="eval-result">
    <h4>${esc(r.name)} ${r.grade != null ? `<span class="eval-grade ${color}">${r.grade}/100</span>` : ""}</h4>
    <p>${esc(r.status)}</p>
    ${r.feedback ? `<p>${esc(r.feedback)}</p>` : ""}
    ${r.criteria && r.criteria.length ? `<p class="small">${r.criteria.map(c =>
      esc(c.criterio || "") + ": " + (c.puntos != null ? c.puntos : "?") + "/" + (c.maximo != null ? c.maximo : "?")).join(" · ")}</p>` : ""}
    ${r.attachments && r.attachments.length ? `<p class="small">Adjuntos: ${r.attachments.map(esc).join(", ")}</p>` : ""}
  </div>`;
}
async function runEvaluation(act, auto) {
  showModal(auto ? "⚡ Evaluación automática" : "👁 Evaluación con revisión",
    `<p><strong>${esc(act.title)}</strong></p><p class="eval-progress" id="evalProgress">Preparando…</p>
     <div id="evalResults"></div>`, []);
  const results = [];
  try {
    await resolveCoursework(act);
    evalProgress("Trayendo entregas de Classroom…");
    const [subs, names] = await Promise.all([fetchAllSubmissions(act), fetchStudentNames(act.courseId)]);
    const rubric = effectiveRubric(act).text;
    let i = 0;
    for (const sub of subs) {
      i++;
      const name = names[sub.userId] || sub.userId;
      evalProgress("Evaluando " + i + " de " + subs.length + " · " + name);
      const content = await submissionContent(sub);
      if (!content.hasSubmission) {
        results.push({ sub, name, grade: null, status: "📭 Sin entrega: no se califica.", attachments: [] });
        continue;
      }
      if (!content.text) {
        results.push({ sub, name, grade: null, status: "⚠ Contenido no legible automáticamente (PDF/imagen/enlace): revísalo a mano.", attachments: content.attachments });
        continue;
      }
      try {
        const prompt = "Eres un evaluador justo. Evalúa la entrega de un alumno conforme a la rúbrica, sobre 100.\n\n" +
          "ACTIVIDAD: " + act.title + "\nINSTRUCCIONES: " + (act.instructions || "—") + "\n\nRÚBRICA:\n" + rubric +
          (content.unreadable ? "\n\nNota: parte de la entrega no fue legible automáticamente; evalúa solo el contenido legible y menciónalo." : "") +
          "\n\nENTREGA DEL ALUMNO:\n" + content.text +
          '\n\nResponde SOLO JSON: {"calificacion":0-100,"retroalimentacion":"breve, en español","criterios":[{"criterio":"nombre","puntos":n,"maximo":n,"comentario":"breve"}]}';
        const ev = await geminiGenerate(prompt);
        results.push({ sub, name, grade: ev.grade, feedback: ev.feedback, criteria: ev.criteria,
          status: "✓ Evaluado por Gemini", attachments: content.attachments, sent: false });
      } catch (e) {
        results.push({ sub, name, grade: null, status: "⚠ Error de Gemini: " + e.message, attachments: content.attachments });
      }
    }
    $("evalResults").innerHTML = results.map(resultCard).join("");
    if (auto) {
      await sendResults(act, results, true);
    } else {
      evalProgress("Revisa las calificaciones. Nada se ha enviado todavía.");
      showResultsActions(act, results);
    }
  } catch (e) {
    evalProgress("⚠ " + e.message);
  }
}
function showResultsActions(act, results) {
  const box = $("modalActions"); box.innerHTML = "";
  const pending = results.filter(r => r.grade != null && !r.sent);
  const mk = (label, cls, fn) => {
    const b = document.createElement("button");
    b.className = "btn " + cls + " menu-btn"; b.textContent = label;
    b.addEventListener("click", fn); box.appendChild(b);
  };
  if (pending.length) {
    mk("📤 Asignar y devolver a los alumnos (" + pending.length + ")", "primary", () => sendResults(act, results, true));
    mk("Solo asignar, sin devolver todavía", "ghost", () => sendResults(act, results, false));
  }
}
async function sendResults(act, results, doReturn) {
  const pending = results.filter(r => r.grade != null && !r.sent);
  let sent = 0, errors = 0, i = 0;
  for (const r of pending) {
    i++;
    evalProgress("📤 Enviando " + i + " de " + pending.length + " · " + r.name);
    try {
      const scaled = await assignGrade(act, r.sub, r.grade);
      if (doReturn) await returnSubmission(act, r.sub);
      r.sent = true; sent++;
      r.status = doReturn ? "✓ Enviada al alumno (" + scaled + "/" + (act.points || 100) + ")"
                           : "✓ Nota asignada, sin devolver (" + scaled + "/" + (act.points || 100) + ")";
    } catch (e) {
      errors++;
      r.status = "⚠ No se pudo enviar: " + e.message +
        " Si la actividad se creó desde la web de Classroom, Google puede exigir devolverla a mano ahí.";
    }
  }
  $("evalResults").innerHTML = results.map(resultCard).join("");
  const noDelivery = results.filter(r => r.status.includes("Sin entrega")).length;
  const unreadable = results.filter(r => r.status.includes("no legible")).length;
  const summary = "Enviadas: " + sent + " · Sin entrega: " + noDelivery +
    " · No legibles: " + unreadable + " · Errores: " + errors;
  evalProgress("✓ " + summary);
  addNews(errors ? "amarillo" : "verde", "🤖 Evaluación Gemini · " + act.title, summary);
  saveState(); renderNews();
  const box = $("modalActions"); box.innerHTML = "";
  const b = document.createElement("button");
  b.className = "btn primary menu-btn"; b.textContent = "Aceptar";
  b.addEventListener("click", hideModal); box.appendChild(b);
}

/* ---------- Ajustes / navegación / inicio ---------- */
function applySettings() {
  document.body.dataset.theme = state.settings.theme || "aurora";
  document.querySelectorAll(".theme-swatch").forEach(b => b.classList.toggle("active", b.dataset.theme === state.settings.theme));
  $("setName").value = state.settings.name || "";
  $("setClientId").value = state.settings.clientId || "";
  $("setGeminiKey").value = state.settings.geminiKey || "";
  $("setGeminiModel").value = state.settings.geminiModel || "gemini-3.5-flash-lite";
}
function switchTab(name) {
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("active", b.dataset.tab === name));
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.id === "tab-" + name));
  if (name === "graficos") renderCharts();
  if (name === "hoy") renderHoy();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function renderAll() {
  applySettings(); renderHoy(); renderCalendar(); renderGroups();
  renderActivities(); renderNews(); renderGrades(); renderExams(); renderSyncStatus();
}
function init() {
  hideModal(); // al cargar, el modal nunca debe bloquear la pantalla
  document.querySelectorAll("#tabs button").forEach(b => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  document.querySelectorAll("[data-goto]").forEach(b => b.addEventListener("click", () => switchTab(b.dataset.goto)));
  $("calPrev").addEventListener("click", () => { calCursor.setMonth(calCursor.getMonth() - 1); renderCalendar(); });
  $("calNext").addEventListener("click", () => { calCursor.setMonth(calCursor.getMonth() + 1); renderCalendar(); });
  $("calToday").addEventListener("click", () => { calCursor = new Date(); calCursor.setDate(1); calSelected = isoDate(new Date()); renderCalendar(); });
  $("btnMic").addEventListener("click", startDictation);
  $("btnParseVoice").addEventListener("click", () => { const t = $("voiceText").value.trim(); if (t) applyVoice(t); });
  $("voiceText").addEventListener("keydown", e => { if (e.key === "Enter") $("btnParseVoice").click(); });
  $("btnAddGroup").addEventListener("click", addGroupDialog);
  $("actTemplate").addEventListener("change", e => applyTemplate(e.target.value));
  $("btnRegenRubric").addEventListener("click", () => renderRubric(rubricFromTemplate($("actTemplate").value)));
  $("btnAddCriterion").addEventListener("click", () => { const r = readRubric(); r.push({ name: "Nuevo criterio", pct: 0 }); renderRubric(r); });
  $("activityForm").addEventListener("submit", e => { e.preventDefault(); saveActivity(false); });
  $("btnPublish").addEventListener("click", () => saveActivity(true));
  $("btnSelectAllNews").addEventListener("click", () => {
    const boxes = document.querySelectorAll(".news-check");
    const all = Array.from(boxes).every(c => c.checked);
    boxes.forEach(c => c.checked = !all);
    $("btnSelectAllNews").textContent = all ? "Seleccionar todas" : "Deseleccionar";
  });
  $("btnDeleteNews").addEventListener("click", deleteSelectedNews);
  $("btnSelectAllGrades").addEventListener("click", () => {
    const boxes = document.querySelectorAll(".grade-check");
    const all = Array.from(boxes).every(c => c.checked);
    boxes.forEach(c => c.checked = !all);
    $("btnSelectAllGrades").textContent = all ? "Seleccionar todos" : "Deseleccionar";
  });
  $("btnDismissGrades").addEventListener("click", dismissSelectedGrades);
  $("gradeForm").addEventListener("submit", e => {
    e.preventDefault();
    state.grades.push({ id: uid(), name: $("grName").value.trim(), groupId: $("grGroup").value,
      avg: Math.max(0, Math.min(10, Number($("grAvg").value) || 0)), missing: Number($("grMissing").value) || 0, dismissed: false });
    saveState(); renderGrades(); e.target.reset();
  });
  $("btnConnect").addEventListener("click", connectGoogle);
  document.querySelectorAll(".theme-swatch").forEach(b => b.addEventListener("click", () => {
    state.settings.theme = b.dataset.theme; saveState(); applySettings();
  }));
  $("btnSaveSettings").addEventListener("click", () => {
    state.settings.name = $("setName").value.trim() || "Jose";
    state.settings.clientId = $("setClientId").value.trim();
    state.settings.geminiKey = $("setGeminiKey").value.trim();
    state.settings.geminiModel = $("setGeminiModel").value.trim() || "gemini-3.5-flash-lite";
    if (state.settings.geminiModel.startsWith("gemini-2.5")) state.settings.geminiModel = "gemini-3.5-flash-lite";
    saveState(); renderAll();
    $("settingsMsg").textContent = "✓ Ajustes guardados.";
  });
  $("btnTestGemini").addEventListener("click", testGemini);
  $("btnRestoreGroups").addEventListener("click", () => {
    state.deletedBase = []; saveState(); renderAll();
    $("settingsMsg").textContent = "✓ Grupos base restaurados.";
  });
  $("btnResetData").addEventListener("click", () => {
    showModal("Borrar datos locales", "<p>Se borrarán actividades, novedades, semáforo, invitaciones y ajustes guardados en este navegador.</p>", [
      { label: "Sí, borrar todo", cls: "danger", fn: () => { localStorage.removeItem(LS_KEY); state = defaultState(); saveState(); renderAll(); applyTemplate("general"); } },
      { label: "Cancelar", fn: null }
    ]);
  });
  $("modalBackdrop").addEventListener("click", e => { if (e.target === $("modalBackdrop")) hideModal(); });
  $("modalCloseX").addEventListener("click", hideModal);
  $("modalCloseBtn").addEventListener("click", hideModal);
  document.addEventListener("keydown", e => { if (e.key === "Escape") hideModal(); });
  applyTemplate("general");
  renderAll();
  setInterval(renderHoy, 30000);
}
document.addEventListener("DOMContentLoaded", init);
