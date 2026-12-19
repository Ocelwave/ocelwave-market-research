import { CONFIG } from "./config.js";

/**
 * Supabase is loaded only when a database operation is requested.
 * The survey UI can therefore initialize and navigate even when the
 * Supabase CDN is unavailable or the project has not been configured yet.
 */
export function isSupabaseConfigured() {
  const { url, anonKey } = CONFIG.supabase;
  return Boolean(
    url &&
    anonKey &&
    !url.includes("YOUR_PROJECT_REF") &&
    !anonKey.includes("YOUR_SUPABASE_") &&
    /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url),
  );
}

let clientPromise;

export async function getSupabase() {
  if (!isSupabaseConfigured()) {
    throw new Error("Supabase todavía no está configurado. Revisa js/config.js y el README.md.");
  }

  if (!clientPromise) {
    clientPromise = import("https://esm.sh/@supabase/supabase-js@2")
      .then(({ createClient }) => {
        if (typeof createClient !== "function") {
          throw new Error("No se pudo cargar el cliente de Supabase.");
        }
        return createClient(CONFIG.supabase.url, CONFIG.supabase.anonKey, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
          },
        });
      })
      .catch((error) => {
        clientPromise = undefined;
        throw new Error("No se pudo conectar con la librería de Supabase. Revisa tu conexión e inténtalo nuevamente.", { cause: error });
      });
  }

  return clientPromise;
}
