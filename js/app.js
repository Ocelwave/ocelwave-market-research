import { CONFIG } from "./config.js";
import { getSupabase, isSupabaseConfigured } from "./supabase-client.js";

const elements = {
  welcome: document.querySelector("#welcome-panel"),
  start: document.querySelector("#start-button"),
  survey: document.querySelector("#survey-panel"),
  form: document.querySelector("#survey-form"),
  questionArea: document.querySelector("#question-area"),
  questionError: document.querySelector("#question-error"),
  back: document.querySelector("#back-button"),
  next: document.querySelector("#next-button"),
  navigation: document.querySelector("#question-navigation"),
  stepKicker: document.querySelector("#step-kicker"),
  progressPercent: document.querySelector("#progress-percent"),
  progressFill: document.querySelector("#progress-fill"),
  progressTrack: document.querySelector("#progress-track"),
  confirmation: document.querySelector("#confirmation-panel"),
  confirmationTitle: document.querySelector("#confirmation-title"),
  confirmationCopy: document.querySelector("#confirmation-copy"),
  setupNotice: document.querySelector("#setup-notice"),
  heroTitle: document.querySelector("#hero-title"),
  heroSubtitle: document.querySelector("#hero-subtitle"),
  estimatedTime: document.querySelector("#estimated-time"),
  founderCredit: document.querySelector("#founder-credit"),
};

const state = {
  started: false,
  index: 0,
  answers: Object.fromEntries(CONFIG.questions.map((question) => [question.id, ""])),
  participation: "",
  busy: false,
};

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function showError(message) {
  elements.questionError.textContent = message;
  elements.questionError.hidden = false;
}

function clearError() {
  elements.questionError.textContent = "";
  elements.questionError.hidden = true;
}

function updateProgress(percent, label) {
  const safePercent = Math.max(0, Math.min(100, percent));
  elements.progressFill.style.width = `${safePercent}%`;
  elements.progressPercent.textContent = `${Math.round(safePercent)}%`;
  elements.progressTrack.setAttribute("aria-valuenow", String(Math.round(safePercent)));
  elements.stepKicker.textContent = label;
}

function renderWelcome() {
  elements.start.addEventListener("click", (event) => {
    event.preventDefault();
    state.started = true;
    elements.welcome.hidden = true;
    elements.survey.hidden = false;
    renderQuestion();
    elements.survey.scrollIntoView({ behavior: "smooth", block: "center" });
  });
}

function renderQuestion() {
  clearError();
  const question = CONFIG.questions[state.index];
  const total = CONFIG.questions.length;
  updateProgress(((state.index + 1) / total) * 100, `PREGUNTA ${question.number} DE 08`);
  elements.back.disabled = state.index === 0;
  elements.navigation.hidden = false;
  elements.navigation.replaceChildren(elements.back, elements.next);
  elements.next.textContent = "Continuar";
  elements.next.append(make("span", "button-arrow", "→"));
  elements.questionArea.replaceChildren();

  const block = make("div", "question-block");
  const heading = make("h2", "question-title", question.title);
  const helper = make("p", "question-helper", question.helper || "");
  block.append(heading, helper);

  if (question.type === "radio") {
    const group = make("div", "choice-list");
    group.setAttribute("role", "radiogroup");
    group.setAttribute("aria-label", question.title);
    question.options.forEach((option, index) => {
      const label = make("label", "choice-card");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = question.id;
      input.value = option;
      input.checked = state.answers[question.id] === option;
      input.addEventListener("change", () => {
        state.answers[question.id] = option;
        group.querySelectorAll(".choice-card").forEach((card) => card.classList.remove("is-selected"));
        label.classList.add("is-selected");
        clearError();
      });
      const marker = make("span", "choice-marker", String.fromCharCode(65 + index));
      const copy = make("span", "choice-copy", option);
      label.append(input, marker, copy);
      if (input.checked) label.classList.add("is-selected");
      group.append(label);
    });
    block.append(group);
  } else {
    const field = question.type === "textarea" ? document.createElement("textarea") : document.createElement("input");
    field.className = question.type === "textarea" ? "text-area" : "text-input question-input";
    field.name = question.id;
    field.id = `field-${question.id}`;
    field.value = state.answers[question.id];
    field.placeholder = question.placeholder || "Escribe tu respuesta…";
    field.maxLength = question.maxLength || 5000;
    field.setAttribute("aria-label", question.title);
    if (question.type === "textarea") {
      field.rows = 5;
      field.autocomplete = "off";
    } else {
      field.type = "text";
      field.autocomplete = "off";
    }
    field.addEventListener("input", () => {
      state.answers[question.id] = field.value;
      clearError();
    });
    const meta = make("div", "field-meta", question.required ? "Respuesta obligatoria" : "Opcional · Puedes continuar sin responder");
    block.append(field, meta);
  }

  elements.questionArea.append(block);
  elements.next.disabled = false;
  elements.next.replaceChildren(document.createTextNode("Continuar "), make("span", "button-arrow", "→"));

  requestAnimationFrame(() => {
    const first = elements.questionArea.querySelector("input, textarea");
    if (first && question.type !== "radio") first.focus({ preventScroll: true });
  });
}

function validateQuestion(question) {
  const value = state.answers[question.id];
  if (question.required && !String(value || "").trim()) {
    showError("Selecciona una respuesta para continuar.");
    return false;
  }
  if (typeof value === "string" && value.length > (question.maxLength || 5000)) {
    showError("La respuesta supera el límite permitido.");
    return false;
  }
  return true;
}

function renderParticipation() {
  clearError();
  updateProgress(100, "ÚLTIMO PASO · PARTICIPACIÓN");
  elements.back.disabled = false;
  elements.navigation.hidden = true;
  elements.questionArea.replaceChildren();

  const block = make("div", "question-block contact-block");
  block.append(
    make("div", "step-kicker inline-kicker", "AUDITORÍA OPCIONAL"),
    make("h2", "question-title", "¿Cómo prefieres participar?"),
    make("p", "question-helper", "Puedes dejar tus respuestas anónimas o solicitar una auditoría gratuita de tu aplicación."),
  );

  const choices = make("div", "participation-grid");
  const participationOptions = [
    { value: "audit", title: "Quiero una auditoría gratuita", description: "Dejaré mi correo y la URL pública de mi aplicación.", icon: "↗" },
    { value: "anonymous", title: "Quiero responder anónimamente", description: "No compartiré correo ni URL de mi aplicación.", icon: "◌" },
  ];
  participationOptions.forEach((option) => {
    const label = make("label", "participation-card");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "participation";
    input.value = option.value;
    input.checked = state.participation === option.value;
    const symbol = make("span", "participation-symbol", option.icon);
    const textWrap = make("span", "participation-text");
    textWrap.append(make("strong", "", option.title), make("small", "", option.description));
    const check = make("span", "participation-check", "✓");
    label.append(input, symbol, textWrap, check);
    if (input.checked) label.classList.add("is-selected");
    input.addEventListener("change", () => {
      state.participation = option.value;
      choices.querySelectorAll(".participation-card").forEach((card) => card.classList.remove("is-selected"));
      label.classList.add("is-selected");
      renderAuditFields();
      clearError();
    });
    choices.append(label);
  });
  block.append(choices);

  const auditFields = make("div", "audit-fields");
  auditFields.id = "audit-fields";
  if (state.participation !== "audit") auditFields.hidden = true;
  block.append(auditFields);

  const consentWrap = make("div", "consent-wrap");
  const privacyLabel = make("label", "consent-label");
  const privacyCheckbox = document.createElement("input");
  privacyCheckbox.type = "checkbox";
  privacyCheckbox.id = "privacy-consent";
  privacyCheckbox.required = true;
  const privacyText = make("span", "", "He leído el ");
  const privacyLink = make("a", "inline-link", "aviso de privacidad");
  privacyLink.href = "./privacy.html";
  privacyLink.target = "_blank";
  privacyLink.rel = "noopener noreferrer";
  privacyText.append(privacyLink, document.createTextNode(" y acepto el tratamiento de mis respuestas para los fines descritos."));
  privacyLabel.append(privacyCheckbox, privacyText);
  consentWrap.append(privacyLabel);
  block.append(consentWrap);
  elements.questionArea.append(block);

  const submitButton = make("button", "button button-primary button-large submit-button", "Enviar respuestas");
  submitButton.type = "button";
  submitButton.append(make("span", "button-arrow", "→"));
  submitButton.addEventListener("click", submitSurvey);
  elements.navigation.replaceChildren(
    elements.back,
    submitButton,
  );
  elements.navigation.hidden = false;
  elements.back.disabled = false;

  renderAuditFields();
}

function renderAuditFields() {
  const container = document.querySelector("#audit-fields");
  if (!container) return;
  container.hidden = state.participation !== "audit";
  container.replaceChildren();
  if (state.participation !== "audit") return;

  const emailLabel = make("label", "field-label", "Correo electrónico");
  emailLabel.htmlFor = "audit-email";
  const email = document.createElement("input");
  email.className = "text-input";
  email.id = "audit-email";
  email.type = "email";
  email.name = "audit_email";
  email.autocomplete = "email";
  email.required = true;
  email.maxLength = 254;
  email.placeholder = "nombre@empresa.com";
  email.value = state.auditEmail || "";
  email.addEventListener("input", () => { state.auditEmail = email.value; clearError(); });

  const urlLabel = make("label", "field-label", "URL pública de tu aplicación");
  urlLabel.htmlFor = "audit-url";
  const url = document.createElement("input");
  url.className = "text-input";
  url.id = "audit-url";
  url.type = "url";
  url.name = "audit_url";
  url.autocomplete = "url";
  url.required = true;
  url.maxLength = 2048;
  url.placeholder = "https://tu-aplicacion.com";
  url.value = state.auditUrl || "";
  url.addEventListener("input", () => { state.auditUrl = url.value; clearError(); });

  const urlHelp = make("p", "field-help", "Comparte solo una dirección pública que estés autorizado a proporcionar. No incluyas contraseñas, tokens ni claves API.");
  const auditConsentLabel = make("label", "consent-label audit-consent");
  const auditConsent = document.createElement("input");
  auditConsent.type = "checkbox";
  auditConsent.id = "audit-contact-consent";
  auditConsent.checked = Boolean(state.auditContactConsent);
  auditConsent.addEventListener("change", () => { state.auditContactConsent = auditConsent.checked; });
  auditConsentLabel.append(auditConsent, make("span", "", "Acepto que Ocelwave utilice mi correo para gestionar esta solicitud y contactarme sobre la auditoría."));

  container.append(emailLabel, email, urlLabel, url, urlHelp, auditConsentLabel);
}

function validateParticipation() {
  if (!state.participation) {
    showError("Selecciona cómo quieres participar.");
    return false;
  }
  const privacyConsent = document.querySelector("#privacy-consent");
  if (!privacyConsent?.checked) {
    showError("Debes aceptar el aviso de privacidad para enviar tus respuestas.");
    privacyConsent?.focus();
    return false;
  }
  if (state.participation === "audit") {
    const email = String(state.auditEmail || "").trim();
    const url = String(state.auditUrl || "").trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailPattern.test(email) || email.length > 254) {
      showError("Escribe un correo electrónico válido para solicitar la auditoría.");
      document.querySelector("#audit-email")?.focus();
      return false;
    }
    try {
      const parsed = new URL(url);
      if (!["https:", "http:"].includes(parsed.protocol) || !parsed.hostname || parsed.username || parsed.password) throw new Error("URL no válida");
    } catch {
      showError("Escribe una URL pública válida, por ejemplo https://tu-app.com.");
      document.querySelector("#audit-url")?.focus();
      return false;
    }
    if (!document.querySelector("#audit-contact-consent")?.checked) {
      showError("Necesitamos tu autorización para contactarte sobre la auditoría.");
      document.querySelector("#audit-contact-consent")?.focus();
      return false;
    }
  }
  return true;
}

async function submitSurvey() {
  if (state.busy || !validateParticipation()) return;
  clearError();
  if (!isSupabaseConfigured()) {
    showError("La base de datos todavía no está conectada. El administrador debe completar la configuración indicada en el README antes de recibir respuestas.");
    return;
  }

  state.busy = true;
  const button = elements.navigation.querySelector(".submit-button");
  if (button) {
    button.disabled = true;
    button.textContent = "Enviando…";
  }

  const payload = {
    wants_audit: state.participation === "audit",
    email: state.participation === "audit" ? String(state.auditEmail).trim().toLowerCase() : null,
    app_url: state.participation === "audit" ? String(state.auditUrl).trim() : null,
    audit_contact_consent: state.participation === "audit" && Boolean(state.auditContactConsent),
    privacy_consent: true,
    privacy_notice_version: CONFIG.privacy.noticeVersion,
    answers: { ...state.answers },
    website: "", // Honeypot anti-spam. Debe permanecer vacío.
  };

  try {
    const supabase = await getSupabase();
    const { error } = await supabase.functions.invoke(CONFIG.supabase.functionName, { body: payload });
    if (error) {
      let responseMessage = "No pudimos guardar tus respuestas. Inténtalo nuevamente.";
      let status = error.context?.status;
      try {
        const details = await error.context?.json();
        if (details?.error) responseMessage = details.error;
      } catch { /* La respuesta podría no contener JSON. */ }
      if (status === 409) responseMessage = "Este correo ya fue utilizado para solicitar una auditoría. Puedes responder anónimamente o utilizar otro correo.";
      throw new Error(responseMessage);
    }
    showConfirmation(payload.wants_audit);
  } catch (error) {
    showError(error.message || "Ocurrió un error al enviar la encuesta. Inténtalo nuevamente.");
    if (button) {
      button.disabled = false;
      button.replaceChildren(document.createTextNode("Enviar respuestas "), make("span", "button-arrow", "→"));
    }
  } finally {
    state.busy = false;
  }
}

function showConfirmation(wantsAudit) {
  elements.survey.hidden = true;
  elements.confirmation.hidden = false;
  elements.confirmationTitle.textContent = wantsAudit ? CONFIG.copy.successAuditTitle : CONFIG.copy.successAnonymousTitle;
  elements.confirmationCopy.textContent = wantsAudit ? CONFIG.copy.successAuditCopy : CONFIG.copy.successAnonymousCopy;
  elements.confirmation.scrollIntoView({ behavior: "smooth", block: "center" });
}

function init() {
  elements.form.addEventListener("submit", (event) => event.preventDefault());
  elements.heroTitle.textContent = CONFIG.copy.title;
  elements.heroSubtitle.textContent = CONFIG.copy.subtitle;
  elements.estimatedTime.textContent = CONFIG.copy.estimatedTime;
  elements.founderCredit.textContent = `Una iniciativa de ${CONFIG.brand.founder}`;
  document.querySelectorAll(".brand > span:last-child").forEach((node) => { node.textContent = CONFIG.brand.name.toLowerCase(); });
  renderWelcome();
  elements.back.addEventListener("click", () => {
    if (state.index === CONFIG.questions.length) {
      state.index = CONFIG.questions.length - 1;
      elements.navigation.hidden = false;
      renderQuestion();
      return;
    }
    if (state.index > 0) {
      state.index -= 1;
      renderQuestion();
    }
  });
  elements.next.addEventListener("click", () => {
    const question = CONFIG.questions[state.index];
    if (!validateQuestion(question)) return;
    if (state.index < CONFIG.questions.length - 1) {
      state.index += 1;
      renderQuestion();
    } else {
      state.index = CONFIG.questions.length;
      renderParticipation();
    }
  });

  if (!isSupabaseConfigured()) {
    elements.setupNotice.hidden = false;
    elements.setupNotice.textContent = "Vista de desarrollo: el formulario está listo, pero todavía no está conectado a la base de datos. Completa la configuración de Supabase descrita en el README para recibir registros.";
  }
}

init();
