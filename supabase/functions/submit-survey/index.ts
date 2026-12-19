import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const RATE_LIMIT_SALT = Deno.env.get("RATE_LIMIT_SALT") ?? "";
const MAX_PER_HOUR = 20;

const allowedAnswers = {
  security_review: ["Antes de publicar", "Después de un problema", "Nunca la he revisado"],
  update_frequency: ["Sí, varias veces", "Sí, una vez", "No, sigue igual"],
  security_concern: ["Mucho", "Un poco", "No lo había pensado"],
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

function cleanString(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > maxLength) throw new Error("Una de las respuestas supera el límite de caracteres permitido.");
  return trimmed;
}

function validEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

function validPublicUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

async function hashFingerprint(ip: string): Promise<string> {
  const input = new TextEncoder().encode(`${RATE_LIMIT_SALT}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", input);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function getClientIp(req: Request): string | null {
  const forwarded = req.headers.get("x-forwarded-for");
  const cloudflare = req.headers.get("cf-connecting-ip");
  const candidate = (forwarded?.split(",")[0] ?? cloudflare ?? "").trim();
  return candidate || null;
}

function readAnswers(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("No recibimos las respuestas de la encuesta.");
  }
  const answers = input as Record<string, unknown>;
  const securityReview = cleanString(answers.security_review, 100);
  const updateFrequency = cleanString(answers.update_frequency, 100);
  const securityConcern = cleanString(answers.security_concern, 100);

  if (!securityReview || !allowedAnswers.security_review.includes(securityReview)) {
    throw new Error("Selecciona una respuesta válida en la pregunta sobre revisión de seguridad.");
  }
  if (!updateFrequency || !allowedAnswers.update_frequency.includes(updateFrequency)) {
    throw new Error("Selecciona una respuesta válida en la pregunta sobre actualizaciones.");
  }
  if (!securityConcern || !allowedAnswers.security_concern.includes(securityConcern)) {
    throw new Error("Selecciona una respuesta válida en la pregunta sobre preocupación de seguridad.");
  }

  return {
    tool_used: cleanString(answers.tool_used, 300),
    security_review: securityReview,
    security_method: cleanString(answers.security_method, 5000),
    update_frequency: updateFrequency,
    exposure_experience: cleanString(answers.exposure_experience, 5000),
    security_concern: securityConcern,
    paid_tools: cleanString(answers.paid_tools, 5000),
    monitoring_value: cleanString(answers.monitoring_value, 5000),
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse(405, { error: "Método no permitido." });
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !RATE_LIMIT_SALT) {
    return jsonResponse(500, { error: "El servicio no está configurado correctamente. Contacta al administrador." });
  }

  let payload: Record<string, unknown>;
  try {
    const contentLength = Number(req.headers.get("content-length") ?? "0");
    if (contentLength > 30_000) return jsonResponse(413, { error: "El envío es demasiado grande." });
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Formato de envío no válido.");
    payload = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse(400, { error: "No pudimos interpretar las respuestas enviadas." });
  }

  // Campo trampa para bots: respondemos como si se hubiera procesado, pero no guardamos nada.
  if (typeof payload.website === "string" && payload.website.trim()) {
    return jsonResponse(200, { ok: true });
  }

  const wantsAudit = payload.wants_audit === true;
  if (payload.privacy_consent !== true) return jsonResponse(400, { error: "Debes aceptar el aviso de privacidad." });

  let answers;
  let email: string | null = null;
  let appUrl: string | null = null;
  const auditContactConsent = payload.audit_contact_consent === true;

  try {
    answers = readAnswers(payload.answers);
    if (wantsAudit) {
      email = cleanString(payload.email, 254)?.toLowerCase() ?? null;
      appUrl = cleanString(payload.app_url, 2048);
      if (!email || !validEmail(email)) throw new Error("Escribe un correo electrónico válido para solicitar la auditoría.");
      if (!appUrl || !validPublicUrl(appUrl)) throw new Error("Escribe una URL pública válida para solicitar la auditoría.");
      if (!auditContactConsent) throw new Error("Necesitamos tu autorización para contactarte sobre la auditoría.");
    }
  } catch (error) {
    return jsonResponse(400, { error: error instanceof Error ? error.message : "Revisa los datos enviados." });
  }

  const service = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Límite orientativo: hasta cinco envíos por huella de red en una ventana de una hora.
  // La IP no se almacena en texto plano y no se adjunta a la respuesta de la encuesta.
  const clientIp = getClientIp(req);
  if (clientIp) {
    try {
      const fingerprint = await hashFingerprint(clientIp);
      const windowStart = new Date(Math.floor(Date.now() / 3_600_000) * 3_600_000).toISOString();
      const { data: attempts, error: rateError } = await service.rpc("consume_submission_rate_limit", {
        p_fingerprint_hash: fingerprint,
        p_window_start: windowStart,
      });
      if (rateError) throw rateError;
      if (Number(attempts) > MAX_PER_HOUR) return jsonResponse(429, { error: "Se alcanzó el límite temporal de envíos. Inténtalo más tarde." });
      // Limpieza oportunista: elimina huellas con más de 24 horas.
      await service.from("submission_rate_limits").delete().lt("window_start", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
    } catch (error) {
      console.error("Rate limit error:", error);
      return jsonResponse(503, { error: "No pudimos validar el envío de forma segura. Inténtalo nuevamente." });
    }
  }

  const row = {
    wants_audit: wantsAudit,
    email: wantsAudit ? email : null,
    app_url: wantsAudit ? appUrl : null,
    audit_contact_consent: wantsAudit && auditContactConsent,
    privacy_consent_at: new Date().toISOString(),
    privacy_notice_version: typeof payload.privacy_notice_version === "string"
      ? payload.privacy_notice_version.slice(0, 40)
      : "2026-12-18",
    ...answers,
  };

  const { data, error } = await service
    .from("survey_responses")
    .insert(row)
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      return jsonResponse(409, { error: "Este correo ya fue utilizado para solicitar una auditoría." });
    }
    console.error("Survey insert error:", error);
    return jsonResponse(500, { error: "No pudimos guardar tus respuestas. Inténtalo nuevamente." });
  }

  return jsonResponse(201, { ok: true, response_id: data.id });
});
