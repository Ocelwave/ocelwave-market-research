# Ocelwave — Market Research

Landing page y encuesta interactiva para validar necesidades de seguridad en aplicaciones después de publicarlas. Incluye panel administrativo privado, almacenamiento en Supabase, control de correo duplicado, exportación CSV y despliegue automático en GitHub Pages.

**Responsable del proyecto:** Ocelwave · Erick Cruz  
**Versión:** 1.0.0  
**Interfaz:** HTML5, CSS y JavaScript ES Modules  
**Backend:** Supabase Edge Functions + PostgreSQL + Supabase Auth

---

## 1. Qué incluye

```text
ocelwave-market-research/
├── index.html                     # Encuesta pública
├── admin.html                     # Panel administrativo privado
├── privacy.html                   # Aviso de privacidad
├── css/
│   └── styles.css                 # Diseño responsive y tokens visuales
├── js/
│   ├── config.js                  # Marca, textos, preguntas y configuración pública
│   ├── supabase-client.js         # Cliente Supabase
│   ├── app.js                     # Flujo de encuesta, validaciones y envío
│   └── admin.js                   # Login, registros, filtros y CSV
├── assets/
│   └── README.md                  # Indicaciones para agregar un logo
├── supabase/
│   ├── config.toml                # Configuración de Edge Functions
│   ├── migrations/
│   │   └── 202612180001_initial_schema.sql
│   └── functions/
│       └── submit-survey/
│           └── index.ts           # Backend de recepción y validación
├── .github/workflows/pages.yml    # Despliegue de GitHub Pages
├── .nojekyll
├── .gitignore
├── package.json
└── README.md
```

### Funcionalidades

- Encuesta de ocho preguntas, una por pantalla, con progreso, navegación y transiciones.
- Preguntas abiertas con respuestas de hasta 5,000 caracteres y opciones cerradas.
- Dos modalidades excluyentes: auditoría gratuita o respuesta anónima.
- Correo y URL pública obligatorios únicamente para solicitar auditoría.
- Consentimiento general y consentimiento separado para contacto de auditoría.
- Validación de campos en el navegador y nuevamente en el backend.
- Índice único insensible a mayúsculas/minúsculas: cada correo puede solicitar auditoría una sola vez.
- Respuestas anónimas guardadas sin correo ni URL. No se puede garantizar que la misma persona no responda de nuevo de forma anónima.
- Protección básica contra automatización: campo honeypot y límite temporal por huella hash de red. La dirección IP no se guarda en texto plano en la tabla de respuestas.
- Panel con acceso autenticado y lista explícita de administradores autorizados.
- Búsqueda, filtro por tipo y fecha, vista de respuestas completas y exportación CSV de los resultados filtrados.
- Diseño responsive, accesible por teclado y con soporte para `prefers-reduced-motion`.
- Aviso de privacidad inicial en español.

**No se envían correos automáticos** ni al participante ni al administrador. La confirmación aparece en pantalla y las solicitudes de auditoría quedan visibles en el panel para que Ocelwave les dé seguimiento manual.

---

## 2. Antes de publicar: lo que sí requiere configuración

El ZIP incluye el código, la estructura de datos, las políticas de seguridad y el backend. Sin embargo, ningún ZIP puede crear por sí solo un proyecto en una cuenta externa ni conocer tus credenciales privadas.

Hay cuatro pasos inevitables antes de recibir respuestas reales:

1. Crear un proyecto de Supabase y copiar su URL y clave pública.
2. Ejecutar la migración SQL y desplegar la Edge Function.
3. Crear la cuenta administrativa y autorizar su UUID en `admin_users`.
4. Completar el domicilio y el medio de contacto del responsable en `privacy.html` antes de hacer pública la encuesta.

No introduzcas una clave `service_role` o `secret` en archivos del navegador, GitHub o `js/config.js`.

---

## 3. Crear la base de datos en Supabase

1. Crea un proyecto en [Supabase](https://supabase.com/dashboard).
2. Abre **SQL Editor → New query**.
3. Copia y ejecuta el contenido de:

   `supabase/migrations/202612180001_initial_schema.sql`

Esto crea las tablas `survey_responses`, `admin_users` y `submission_rate_limits`, los índices, las restricciones, las políticas RLS y la función de control de envíos.

### Qué protege la base de datos

- El público no tiene permisos para leer directamente las respuestas.
- El público tampoco inserta registros directamente; el envío pasa por la Edge Function.
- Solo usuarios autenticados que estén incluidos en `admin_users` pueden leer las respuestas.
- La clave de servicio se usa únicamente en el entorno backend de Supabase.
- Un índice único impide repetir un correo, incluso si se escribe con mayúsculas diferentes.

---

## 4. Desplegar el backend

Instala [Supabase CLI](https://supabase.com/docs/guides/cli) y abre una terminal en la carpeta raíz del proyecto.

```bash
supabase login
supabase link --project-ref TU_PROJECT_REF
supabase functions deploy submit-survey
```

La Edge Function utiliza las variables de entorno que Supabase proporciona en su runtime, incluida `SUPABASE_SERVICE_ROLE_KEY`. Esa clave nunca se copia al frontend.

### Configurar el secreto anti-abuso

La función necesita un secreto aleatorio privado para generar huellas hash temporales. En PowerShell puedes crear uno y guardarlo directamente en Supabase:

```powershell
$salt = [guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")
supabase secrets set RATE_LIMIT_SALT="$salt"
```

No subas ese valor a GitHub. La función aplica un límite orientativo de veinte envíos por huella de red por hora y limpia huellas antiguas durante los envíos posteriores. Es una barrera básica contra abuso, no una garantía contra ataques distribuidos.

---

## 5. Crear tu usuario del panel

1. En Supabase abre **Authentication → Users**.
2. Crea manualmente un usuario con tu correo y una contraseña robusta. No habilites el registro público de usuarios para esta aplicación.
3. Copia el UUID de ese usuario.
4. En **SQL Editor** ejecuta esta consulta, sustituyendo el UUID:

```sql
insert into public.admin_users (user_id)
values ('PEGA_AQUI_EL_UUID_DEL_USUARIO')
on conflict (user_id) do nothing;
```

Solo las cuentas incluidas en `admin_users` pueden consultar respuestas. Con el esquema incluido no hay una pantalla pública para registrarse como administrador.

El panel estará en:

`https://TU_USUARIO.github.io/TU_REPOSITORIO/admin.html`

El enlace no es una medida de seguridad: la protección real está en Supabase Auth, la allowlist `admin_users` y las políticas RLS.

---

## 6. Conectar la página con Supabase

Abre `js/config.js` y modifica solamente estos valores:

```js
supabase: {
  url: "https://TU_PROJECT_REF.supabase.co",
  anonKey: "TU_PUBLISHABLE_KEY_O_ANON_KEY",
  functionName: "submit-survey",
},
```

Los datos se encuentran en Supabase, dentro de **Project Settings → API** o la sección de API Keys de tu proyecto.

La publishable/anon key está diseñada para identificar el proyecto en el navegador; no equivale a una contraseña. Su exposición solo es aceptable porque las políticas RLS restringen el acceso. **No pegues aquí `service_role`, `secret` ni ninguna credencial privada.**

En la misma sección `CONFIG` puedes cambiar el nombre de marca, textos, tiempo estimado y preguntas. Los IDs de las preguntas (`tool_used`, `security_review`, etc.) deben conservarse si no vas a modificar también la validación del backend, SQL y panel.

---

## 7. Aviso de privacidad antes del lanzamiento

El archivo `privacy.html` contiene un borrador claro con las finalidades, los datos que se recaban, la opción anónima y el seguimiento de auditorías.

Antes de recibir datos reales, completa la sección **Responsable** con:

- La identidad y el domicilio de contacto del responsable.
- Un medio directo y funcional para recibir solicitudes relacionadas con datos personales y derechos ARCO.

No inventes un domicilio o correo. Debe ser información real y un canal que revises. El aviso incluido es una base de proyecto, no sustituye una revisión jurídica. La legislación mexicana contempla información específica en el aviso de privacidad; revisa el texto legal aplicable antes del lanzamiento.

---

## 8. Publicar en GitHub Pages

1. Crea un repositorio en GitHub y sube el contenido de esta carpeta a la raíz.
2. El workflow incluido se ejecuta al hacer push a la rama `main`. Si tu rama principal tiene otro nombre, cambia `branches: [main]` en `.github/workflows/pages.yml`.
3. En GitHub abre **Settings → Pages**.
4. En **Build and deployment → Source**, selecciona **GitHub Actions**.
5. Haz push a `main`. GitHub Actions publicará los archivos estáticos.

GitHub Pages solo aloja la interfaz estática. La base de datos y el backend se ejecutan en Supabase; por eso no se intenta ejecutar SQL ni TypeScript de servidor en GitHub Pages.

Documentación oficial: [GitHub Pages — configurar el origen de publicación](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

---

## 9. Probar antes de compartir

Haz estas pruebas desde una ventana normal y otra privada:

1. Envía una respuesta anónima y confirma que aparece en el panel sin correo ni URL.
2. Envía una solicitud de auditoría con correo y URL de prueba.
3. Intenta enviar otra solicitud con el mismo correo (incluyendo una versión en mayúsculas); debe rechazarse como duplicada.
4. Comprueba que la vista de detalle conserva completas las respuestas abiertas.
5. Exporta CSV y verifica acentos, saltos de línea y caracteres especiales.
6. Prueba la página en móvil y escritorio.
7. Inicia sesión con una cuenta que no esté en `admin_users`; no debe poder consultar registros.

No utilices datos personales reales durante las pruebas. Elimina los registros de prueba desde el panel de base de datos antes de compartir la encuesta.

---

## 10. Ejecutar una vista local

Como es un proyecto estático, puedes levantar un servidor local desde la carpeta raíz:

```bash
python -m http.server 8080
```

Después abre `http://localhost:8080`. La encuesta solo enviará registros cuando hayas configurado Supabase y desplegado la Edge Function.

---

## 11. Notas técnicas y límites

- El frontend es JavaScript modular sin React. Para una encuesta ligera, no hace falta incorporar un framework ni un proceso de compilación.
- La auditoría no se ejecuta automáticamente: la solicitud queda registrada para que Erick/Ocelwave revise el caso y contacte a la persona manualmente.
- La URL se almacena como la proporciona el participante. El backend no navega a esa URL ni intenta iniciar sesión en la aplicación.
- La URL debe ser pública y el usuario debe estar autorizado para compartirla.
- El formulario no evita de forma infalible respuestas anónimas repetidas; hacerlo exigiría un identificador adicional y reduciría el anonimato.
- La deduplicación de correo aplica a solicitudes de auditoría, que son las únicas que recogen correo.
- El límite antiabuso es básico. Si la campaña recibe tráfico alto, añade un proveedor CAPTCHA y observabilidad.
- El panel no incluye borrado masivo ni cambio de roles para evitar acciones destructivas accidentales.
- Revisa periódicamente accesos administrativos, respuestas almacenadas y necesidades de conservación de datos.

---

© Ocelwave · Una iniciativa de Erick Cruz.

Referencias oficiales adicionales: [Supabase — Secure your data](https://supabase.com/docs/guides/database/secure-data) y [Ley Federal de Protección de Datos Personales en Posesión de los Particulares, Cámara de Diputados](https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf).

---

## Actualización 1.0.1 — tema oscuro y carga inicial

Esta revisión sustituye por completo `css/styles.css` con el tema oscuro de Ocelwave: fondo negro, tipografía clara y azul cielo como acento.

También corrige la inicialización del frontend: la librería de Supabase ahora se carga de forma diferida únicamente cuando se intenta enviar una respuesta o iniciar una sesión administrativa. Por eso, el botón **Comenzar encuesta** y la navegación por las ocho preguntas ya no dependen de que el CDN de Supabase esté disponible.

Si actualizas una instalación existente, reemplaza estos archivos conservando sus rutas:

- `css/styles.css`
- `js/app.js`
- `js/supabase-client.js`
- `js/admin.js`

El envío de respuestas y el acceso al panel siguen requiriendo que Supabase esté configurado y desplegado siguiendo las instrucciones de este README.
