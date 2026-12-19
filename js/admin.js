import { CONFIG } from "./config.js";
import { getSupabase, isSupabaseConfigured } from "./supabase-client.js";

const $ = (selector) => document.querySelector(selector);
const ui = {
  loginPanel: $("#login-panel"),
  loginForm: $("#login-form"),
  loginError: $("#login-error"),
  loginButton: $("#login-button"),
  dashboard: $("#dashboard"),
  signout: $("#signout-button"),
  metricTotal: $("#metric-total"),
  metricAudits: $("#metric-audits"),
  metricAnonymous: $("#metric-anonymous"),
  search: $("#search-input"),
  status: $("#status-filter"),
  dateFrom: $("#date-from"),
  dateTo: $("#date-to"),
  export: $("#export-button"),
  recordsBody: $("#records-body"),
  recordsCount: $("#records-count"),
  dashboardError: $("#dashboard-error"),
  dialog: $("#detail-dialog"),
  detailContent: $("#detail-content"),
  closeDialog: $("#close-dialog"),
  tableFootnote: $("#table-footnote"),
};

let supabase;
let allRecords = [];
let visibleRecords = [];

const QUESTIONS = [
  ["tool_used", "¿Con qué herramienta construiste tu app más reciente?"],
  ["security_review", "¿Revisaste la seguridad de tu app antes o después de publicarla?"],
  ["security_method", "Si ya revisaste la seguridad alguna vez, ¿qué usaste para hacerlo?"],
  ["update_frequency", "Desde que publicaste tu app, ¿has vuelto a actualizarla o agregarle funciones?"],
  ["exposure_experience", "¿Alguna vez te enteraste, después de publicar, de que algo estaba mal configurado o expuesto? ¿Cómo te enteraste?"],
  ["security_concern", "¿Te preocupa que, al seguir actualizando tu app, se te pase algo de seguridad sin darte cuenta?"],
  ["paid_tools", "¿Has pagado alguna vez por algún servicio o herramienta relacionada con tu app?"],
  ["monitoring_value", "Si pudieras recibir un aviso automático cada vez que algo queda expuesto en tu app, sin tener que revisarla tú mismo, ¿qué tendría que pasar para que eso te resultara realmente útil?"],
];

function setError(message, target = ui.loginError) {
  target.textContent = message;
  target.hidden = false;
}

function clearError(target = ui.loginError) {
  target.textContent = "";
  target.hidden = true;
}

function safeText(value, fallback = "—") {
  if (value === null || value === undefined || value === "") return fallback;
  return String(value);
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

async function checkAdmin(user) {
  const { data, error } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error("No se pudo verificar el permiso administrativo. Revisa las políticas RLS y la tabla admin_users.");
  if (!data) throw new Error("Tu cuenta inició sesión, pero no tiene permisos de administrador.");
}

async function loadAllRecords() {
  const records = [];
  const pageSize = 500;
  let from = 0;
  while (true) {
    const { data, error } = await supabase
      .from("survey_responses")
      .select("*")
      .order("created_at", { ascending: false })
      .range(from, from + pageSize - 1);
    if (error) throw new Error("No fue posible consultar las respuestas. Revisa las políticas de la base de datos.");
    records.push(...(data || []));
    if (!data || data.length < pageSize) break;
    from += pageSize;
  }
  allRecords = records;
  renderRecords();
}

function matchesSearch(record, term) {
  if (!term) return true;
  const searchable = [
    record.email,
    record.app_url,
    ...QUESTIONS.map(([key]) => record[key]),
  ].filter(Boolean).join(" ").toLocaleLowerCase("es-MX");
  return searchable.includes(term);
}

function filterRecords() {
  const term = ui.search.value.trim().toLocaleLowerCase("es-MX");
  const status = ui.status.value;
  const fromDate = ui.dateFrom.value ? new Date(`${ui.dateFrom.value}T00:00:00`) : null;
  const toDate = ui.dateTo.value ? new Date(`${ui.dateTo.value}T23:59:59.999`) : null;

  visibleRecords = allRecords.filter((record) => {
    if (status === "audit" && !record.wants_audit) return false;
    if (status === "anonymous" && record.wants_audit) return false;
    if (!matchesSearch(record, term)) return false;
    const created = new Date(record.created_at);
    if (fromDate && created < fromDate) return false;
    if (toDate && created > toDate) return false;
    return true;
  });
  return visibleRecords;
}

function renderRecords() {
  const filtered = filterRecords();
  const auditCount = allRecords.filter((record) => record.wants_audit).length;
  ui.metricTotal.textContent = allRecords.length.toLocaleString("es-MX");
  ui.metricAudits.textContent = auditCount.toLocaleString("es-MX");
  ui.metricAnonymous.textContent = (allRecords.length - auditCount).toLocaleString("es-MX");
  ui.recordsCount.textContent = `${filtered.length.toLocaleString("es-MX")} de ${allRecords.length.toLocaleString("es-MX")} registros`;
  ui.export.disabled = filtered.length === 0;
  ui.recordsBody.replaceChildren();

  if (!filtered.length) {
    const row = createElement("tr");
    const cell = createElement("td", "table-empty", allRecords.length ? "No hay resultados para estos filtros." : "Todavía no hay respuestas registradas.");
    cell.colSpan = 5;
    row.append(cell);
    ui.recordsBody.append(row);
    return;
  }

  filtered.forEach((record) => {
    const row = createElement("tr");
    const date = createElement("td", "date-cell", formatDate(record.created_at));
    const tool = createElement("td", "tool-cell", safeText(record.tool_used, "Sin especificar"));
    const status = createElement("td");
    const badge = createElement("span", record.wants_audit ? "record-badge record-badge-audit" : "record-badge", record.wants_audit ? "Auditoría" : "Anónimo");
    status.append(badge);
    const contact = createElement("td", "contact-cell");
    contact.append(createElement("span", "contact-primary", record.wants_audit ? safeText(record.email) : "Sin correo"));
    contact.append(createElement("span", "contact-secondary", record.wants_audit ? safeText(record.app_url) : "Sin URL"));
    const action = createElement("td", "action-cell");
    const button = createElement("button", "text-action", "Ver detalle →");
    button.type = "button";
    button.addEventListener("click", () => openDetails(record));
    action.append(button);
    row.append(date, tool, status, contact, action);
    ui.recordsBody.append(row);
  });
}

function openDetails(record) {
  ui.detailContent.replaceChildren();
  const meta = createElement("div", "detail-meta");
  meta.append(
    createElement("span", "record-badge", record.wants_audit ? "Auditoría solicitada" : "Respuesta anónima"),
    createElement("span", "detail-date", formatDate(record.created_at)),
  );
  ui.detailContent.append(meta);

  if (record.wants_audit) {
    const contactCard = createElement("section", "detail-contact-card");
    contactCard.append(createElement("div", "detail-label", "DATOS PARA AUDITORÍA"));
    contactCard.append(createElement("p", "detail-contact-value", safeText(record.email)));
    const url = createElement("a", "detail-url", safeText(record.app_url));
    url.href = record.app_url;
    url.target = "_blank";
    url.rel = "noopener noreferrer";
    contactCard.append(url);
    ui.detailContent.append(contactCard);
  }

  QUESTIONS.forEach(([key, label], index) => {
    const section = createElement("section", "answer-block");
    section.append(createElement("div", "detail-label", `PREGUNTA ${String(index + 1).padStart(2, "0")}`));
    section.append(createElement("h3", "answer-question", label));
    section.append(createElement("p", "answer-value", safeText(record[key], "Sin respuesta")));
    ui.detailContent.append(section);
  });

  const consent = createElement("p", "detail-consent", `Aviso de privacidad: ${safeText(record.privacy_notice_version)} · Consentimiento registrado: ${formatDate(record.privacy_consent_at)}${record.audit_contact_consent ? " · Autorizó contacto para auditoría" : ""}`);
  ui.detailContent.append(consent);
  if (typeof ui.dialog.showModal === "function") ui.dialog.showModal();
  else ui.dialog.setAttribute("open", "");
}

function csvCell(value) {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

function exportCsv() {
  const rows = filterRecords();
  if (!rows.length) return;
  const headers = [
    "id", "created_at", "participation", "email", "app_url",
    ...QUESTIONS.map(([key]) => key),
    "privacy_notice_version", "privacy_consent_at", "audit_contact_consent",
  ];
  const csv = [headers, ...rows.map((record) => [
    record.id,
    record.created_at,
    record.wants_audit ? "Auditoría" : "Anónimo",
    record.email,
    record.app_url,
    ...QUESTIONS.map(([key]) => record[key]),
    record.privacy_notice_version,
    record.privacy_consent_at,
    record.audit_contact_consent,
  ])].map((line) => line.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `ocelwave-respuestas-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

async function showDashboard(user) {
  await checkAdmin(user);
  clearError(ui.dashboardError);
  await loadAllRecords();
  ui.loginPanel.hidden = true;
  ui.dashboard.hidden = false;
}

async function init() {
  if (!isSupabaseConfigured()) {
    setError("Supabase todavía no está configurado. Completa js/config.js siguiendo el README.");
    ui.loginForm.addEventListener("submit", (event) => event.preventDefault());
    return;
  }

  try {
    supabase = await getSupabase();
  } catch (error) {
    setError(error.message || "No se pudo cargar el cliente de Supabase.");
    ui.loginForm.addEventListener("submit", (event) => event.preventDefault());
    return;
  }

  ui.loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearError();
    ui.loginButton.disabled = true;
    ui.loginButton.textContent = "Verificando…";
    const email = $("#admin-email").value.trim();
    const password = $("#admin-password").value;
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error("No se pudo iniciar sesión. Revisa el correo y la contraseña.");
      await showDashboard(data.user);
    } catch (error) {
      setError(error.message || "No se pudo verificar la cuenta.");
      await supabase.auth.signOut();
    } finally {
      ui.loginButton.disabled = false;
      ui.loginButton.replaceChildren(document.createTextNode("Iniciar sesión "), createElement("span", "button-arrow", "→"));
    }
  });

  ui.signout.addEventListener("click", async () => {
    await supabase.auth.signOut();
    allRecords = [];
    ui.dashboard.hidden = true;
    ui.loginPanel.hidden = false;
  });
  ui.search.addEventListener("input", renderRecords);
  ui.status.addEventListener("change", renderRecords);
  ui.dateFrom.addEventListener("change", renderRecords);
  ui.dateTo.addEventListener("change", renderRecords);
  ui.export.addEventListener("click", exportCsv);
  ui.closeDialog.addEventListener("click", () => ui.dialog.close());
  ui.dialog.addEventListener("click", (event) => {
    if (event.target === ui.dialog) ui.dialog.close();
  });

  const { data: { user }, error } = await supabase.auth.getUser();
  if (!error && user) {
    try {
      await showDashboard(user);
    } catch (dashboardError) {
      setError(dashboardError.message);
      ui.loginPanel.hidden = false;
      ui.dashboard.hidden = true;
      await supabase.auth.signOut();
    }
  }
}

init();
