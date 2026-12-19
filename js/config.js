/**
 * Ocelwave Market Research — configuración central.
 * Edita textos y preguntas aquí. No coloques claves secretas en este archivo.
 */
export const CONFIG = {
  brand: {
    name: "Ocelwave",
    founder: "Erick Cruz",
    tagline: "Technology, built with intention.",
  },
  supabase: {
    // Sustituye estos dos valores por los datos públicos de tu proyecto Supabase.
    // La publishable/anon key puede estar en el navegador SOLO con RLS correcto.
    // Nunca coloques aquí la service_role key ni una secret key.
    url: "https://pwozbnrfybwnjfpzpndj.supabase.co",
    anonKey: "sb_publishable_w2hYhq7RSyv1ywayQh_K_w_QE3A6Mn1",
    functionName: "submit-survey",
  },
  copy: {
    title: "Publicar una app es solo el comienzo.",
    subtitle: "Queremos conocer cómo creadores, equipos y negocios mantienen sus aplicaciones después de lanzarlas. Tu experiencia puede ayudar a entender mejor ese reto.",
    estimatedTime: "4–6 minutos",
    successAuditTitle: "Tu respuesta y solicitud quedaron registradas.",
    successAuditCopy: "Gracias por compartir tu experiencia. Revisaremos la URL que proporcionaste y, si podemos realizar la auditoría, nos pondremos en contacto contigo por correo.",
    successAnonymousTitle: "Gracias por participar.",
    successAnonymousCopy: "Tu respuesta quedó registrada sin correo electrónico ni URL de aplicación. Tu experiencia aporta información valiosa a esta investigación.",
  },
  questions: [
    {
      id: "tool_used",
      number: "01",
      type: "text",
      required: false,
      title: "¿Con qué herramienta construiste tu app más reciente?",
      helper: "Puede ser una herramienta de IA, un framework o una combinación de varias.",
      placeholder: "Ej. Lovable, Bolt, Replit, Cursor u otra",
      maxLength: 300,
    },
    {
      id: "security_review",
      number: "02",
      type: "radio",
      required: true,
      title: "¿Revisaste la seguridad de tu app antes o después de publicarla?",
      helper: "Selecciona la opción que mejor describa tu experiencia.",
      options: ["Antes de publicar", "Después de un problema", "Nunca la he revisado"],
    },
    {
      id: "security_method",
      number: "03",
      type: "textarea",
      required: false,
      title: "Si ya revisaste la seguridad alguna vez, ¿qué usaste para hacerlo?",
      helper: "Puede ser una herramienta, una persona o una revisión que hiciste tú mismo.",
      placeholder: "Cuéntanos brevemente…",
      maxLength: 5000,
    },
    {
      id: "update_frequency",
      number: "04",
      type: "radio",
      required: true,
      title: "Desde que publicaste tu app, ¿has vuelto a actualizarla o agregarle funciones?",
      helper: "Piensa en los cambios realizados después de la primera publicación.",
      options: ["Sí, varias veces", "Sí, una vez", "No, sigue igual"],
    },
    {
      id: "exposure_experience",
      number: "05",
      type: "textarea",
      required: false,
      title: "¿Alguna vez te enteraste, después de publicar, de que algo estaba mal configurado o expuesto? ¿Cómo te enteraste?",
      helper: "Si no te ha ocurrido, puedes dejar este campo vacío.",
      placeholder: "Describe lo que ocurrió o escribe que no te ha pasado…",
      maxLength: 5000,
    },
    {
      id: "security_concern",
      number: "06",
      type: "radio",
      required: true,
      title: "¿Te preocupa que, al seguir actualizando tu app, se te pase algo de seguridad sin darte cuenta?",
      helper: "No hay respuestas correctas o incorrectas.",
      options: ["Mucho", "Un poco", "No lo había pensado"],
    },
    {
      id: "paid_tools",
      number: "07",
      type: "textarea",
      required: false,
      title: "¿Has pagado alguna vez por algún servicio o herramienta relacionada con tu app?",
      helper: "Por ejemplo: hosting, dominio, herramientas, asesoría o suscripciones. Si recuerdas, indica cuál y cuánto.",
      placeholder: "Ej. Dominio: 15 USD/año; hosting: 10 USD/mes…",
      maxLength: 5000,
    },
    {
      id: "monitoring_value",
      number: "08",
      type: "textarea",
      required: false,
      title: "Si pudieras recibir un aviso automático cada vez que algo queda expuesto en tu app, sin tener que revisarla tú mismo, ¿qué tendría que pasar para que eso te resultara realmente útil?",
      helper: "Tu respuesta nos ayuda a entender qué tendría valor real para ti.",
      placeholder: "¿Qué esperarías recibir o poder hacer?…",
      maxLength: 5000,
    },
  ],
  privacy: {
    noticeVersion: "2026-12-18",
    // Completa el domicilio y medio directo de contacto en privacy.html antes de publicar.
  },
};
