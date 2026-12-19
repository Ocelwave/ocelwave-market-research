# Ocelwave Market Research

**Plataforma de investigación de mercado para validar necesidades de seguridad en aplicaciones publicadas.**

Ocelwave Market Research es una experiencia web de encuesta diseñada para recopilar información de creadores de aplicaciones, desarrolladores, equipos pequeños y personas que utilizan herramientas de inteligencia artificial para construir productos digitales.

El proyecto permite responder de forma anónima o solicitar una auditoría gratuita proporcionando un correo electrónico y la URL pública de la aplicación.

> **Fundador:** Erick Cruz  
> **Organización:** Ocelwave  
> **Versión:** 1.0.1  
> **Estado:** Proyecto de investigación y validación de mercado

---

## Contenido

- [Descripción general](#descripción-general)
- [Funcionalidades](#funcionalidades)
- [Arquitectura](#arquitectura)
- [Tecnologías](#tecnologías)
- [Estructura del repositorio](#estructura-del-repositorio)
- [Requisitos y configuración](#requisitos-y-configuración)
- [Base de datos y seguridad](#base-de-datos-y-seguridad)
- [Panel administrativo](#panel-administrativo)
- [Privacidad y tratamiento de datos](#privacidad-y-tratamiento-de-datos)
- [Desarrollo local](#desarrollo-local)
- [Despliegue](#despliegue)
- [Verificación antes del lanzamiento](#verificación-antes-del-lanzamiento)
- [Limitaciones conocidas](#limitaciones-conocidas)
- [Mantenimiento](#mantenimiento)

---

## Descripción general

La plataforma busca entender cómo se construyen, publican y mantienen aplicaciones digitales, y qué dificultades encuentran sus creadores al protegerlas después de su lanzamiento.

La encuesta recopila información sobre:

- Herramientas utilizadas para crear aplicaciones.
- Prácticas de revisión de seguridad.
- Actualizaciones y cambios posteriores a la publicación.
- Experiencias relacionadas con configuraciones o datos expuestos.
- Interés en recibir alertas automáticas de seguridad.
- Disposición a pagar por servicios y herramientas tecnológicas.

Los resultados servirán para evaluar la demanda de una solución de monitoreo de seguridad para aplicaciones creadas con herramientas de desarrollo tradicionales o asistidas por IA.

### Modalidades de participación

**Respuesta anónima**

La persona puede completar la encuesta sin proporcionar correo electrónico ni URL de su aplicación.

**Solicitud de auditoría gratuita**

La persona proporciona un correo electrónico y la URL pública de una aplicación para que Ocelwave pueda revisar la solicitud y darle seguimiento.

La auditoría no se ejecuta automáticamente. Las solicitudes quedan registradas para su revisión y seguimiento manual.

---

## Funcionalidades

### Encuesta pública

- Ocho preguntas con navegación por pasos.
- Indicador de progreso y transiciones entre preguntas.
- Preguntas abiertas y de opción múltiple.
- Validación de campos antes del envío.
- Selección entre participación anónima y solicitud de auditoría.
- Solicitud de correo y URL únicamente cuando se elige la auditoría.
- Pantalla de confirmación después del envío.
- Diseño adaptable a escritorio, tabletas y dispositivos móviles.

### Panel administrativo

- Inicio de sesión mediante Supabase Auth.
- Acceso restringido a usuarios autorizados.
- Consulta de respuestas almacenadas.
- Búsqueda y filtros por tipo y fecha.
- Vista de respuestas completas.
- Exportación CSV de los resultados filtrados.

### Protección y control de envíos

- Validación de los datos en el frontend y nuevamente en el backend.
- Restricción única de correo para solicitudes de auditoría, sin distinguir mayúsculas y minúsculas.
- Campo honeypot y límite temporal basado en una huella hash para reducir envíos automatizados.
- Políticas Row Level Security (RLS) para limitar el acceso a los datos.
- Las respuestas anónimas se almacenan sin correo electrónico ni URL.

La plataforma no puede garantizar que una misma persona no envíe varias respuestas anónimas.

### Notificaciones

No se envían correos electrónicos automáticos. La confirmación se presenta en pantalla y las solicitudes de auditoría pueden consultarse desde el panel administrativo.

---

## Arquitectura

La solución separa la interfaz pública, el backend y el almacenamiento:

| Capa | Responsabilidad | Tecnología |
|---|---|---|
| Interfaz pública | Presentación y encuesta | HTML, CSS y JavaScript |
| Panel administrativo | Autenticación y consulta de registros | JavaScript y Supabase Auth |
| API de recepción | Validación y procesamiento de envíos | Supabase Edge Functions |
| Persistencia | Almacenamiento y restricciones | PostgreSQL |
| Control de acceso | Autorización y protección de tablas | Supabase RLS |
| Hosting estático | Publicación de la interfaz | GitHub Pages |
| Repositorio y CI/CD | Versionado y despliegue | GitHub Actions |

GitHub Pages aloja exclusivamente los archivos estáticos. La base de datos y la función de recepción se ejecutan en Supabase.

### Flujo de envío

1. La persona completa la encuesta.
2. Selecciona participación anónima o solicitud de auditoría.
3. El frontend valida los campos y envía la información a la Edge Function `submit-survey`.
4. La función valida nuevamente la solicitud y aplica controles antiabuso.
5. Supabase almacena la respuesta en PostgreSQL.
6. La interfaz muestra el resultado del envío.

---

## Tecnologías

- **HTML5:** estructura semántica.
- **CSS:** estilos responsive y sistema visual.
- **JavaScript ES Modules:** lógica de la encuesta y del panel.
- **Supabase:** backend, autenticación y base de datos.
- **PostgreSQL:** persistencia de respuestas.
- **Supabase Edge Functions:** procesamiento seguro de envíos.
- **GitHub Actions:** automatización del despliegue.
- **GitHub Pages:** hosting de la interfaz estática.

El frontend utiliza JavaScript modular sin React ni un proceso de compilación. La implementación mantiene una arquitectura ligera adecuada para una encuesta y un panel administrativo de alcance acotado.

---

## Estructura del repositorio

```text
ocelwave-market-research/
├── index.html
├── admin.html
├── privacy.html
├── css/
│   └── styles.css
├── js/
│   ├── config.js
│   ├── supabase-client.js
│   ├── app.js
│   └── admin.js
├── assets/
│   └── README.md
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   │   └── 202612180001_initial_schema.sql
│   └── functions/
│       └── submit-survey/
│           └── index.ts
├── .github/
│   └── workflows/
│       └── pages.yml
├── .nojekyll
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

### Archivos principales

| Archivo | Descripción |
|---|---|
| `index.html` | Encuesta pública |
| `admin.html` | Panel administrativo |
| `privacy.html` | Aviso de privacidad |
| `css/styles.css` | Sistema visual y estilos responsive |
| `js/config.js` | Configuración pública, textos y preguntas |
| `js/supabase-client.js` | Inicialización del cliente Supabase |
| `js/app.js` | Flujo, validaciones y envío de la encuesta |
| `js/admin.js` | Autenticación, consulta, filtros y exportación |
| `supabase/migrations/` | Esquema y políticas de base de datos |
| `supabase/functions/submit-survey/` | Endpoint de recepción de respuestas |
| `.github/workflows/pages.yml` | Despliegue automático en GitHub Pages |

---

## Requisitos y configuración

Para ejecutar y mantener el proyecto se necesita:

- Una cuenta de GitHub con acceso al repositorio.
- Un proyecto de Supabase.
- Supabase CLI para desplegar la Edge Function.
- Git para actualizar el repositorio.
- Un navegador moderno.

### 1. Configurar Supabase

Crea un proyecto desde [Supabase Dashboard](https://supabase.com/dashboard).

En **SQL Editor → New query**, ejecuta el contenido de:

```text
supabase/migrations/202612180001_initial_schema.sql
```

La migración crea las tablas, índices, restricciones, políticas RLS y funciones auxiliares necesarias para el funcionamiento de la plataforma.

### 2. Desplegar la Edge Function

Instala [Supabase CLI](https://supabase.com/docs/guides/cli) y abre una terminal en la raíz del repositorio.

```bash
supabase login
supabase link --project-ref TU_PROJECT_REF
supabase functions deploy submit-survey
```

Sustituye `TU_PROJECT_REF` por el identificador real del proyecto.

Si utilizas `npx` para ejecutar la CLI, antepone `npx` a los comandos correspondientes.

### 3. Configurar el secreto antiabuso

La función necesita un valor aleatorio privado para generar huellas hash temporales. En PowerShell, genera y registra el secreto directamente en Supabase:

```powershell
$salt = [guid]::NewGuid().ToString("N") + [guid]::NewGuid().ToString("N")
supabase secrets set RATE_LIMIT_SALT="$salt"
```

No publiques el valor generado ni lo incluyas en archivos del frontend o en el repositorio.

El límite configurado es una protección básica contra abuso, no una defensa completa contra ataques distribuidos.

### 4. Configurar las credenciales públicas del frontend

Abre `js/config.js` y configura la URL del proyecto y la clave pública:

```js
supabase: {
  url: "https://TU_PROJECT_REF.supabase.co",
  anonKey: "TU_PUBLISHABLE_KEY_O_ANON_KEY",
  functionName: "submit-survey",
},
```

La URL y la clave publishable (o la clave `anon` heredada) se obtienen desde la configuración de API de Supabase.

**Nunca incluyas en el frontend** una contraseña de base de datos, `service_role`, `secret key`, token de acceso de Supabase CLI o cualquier otra credencial privada.

La clave pública puede estar en el navegador; la seguridad de los datos depende de las políticas RLS y de la validación del backend.

---

## Base de datos y seguridad

El esquema utiliza las siguientes tablas:

| Tabla | Propósito |
|---|---|
| `survey_responses` | Respuestas de la encuesta y datos de contacto cuando se solicita auditoría |
| `admin_users` | Lista de usuarios autorizados para consultar el panel |
| `submission_rate_limits` | Datos auxiliares para limitar envíos automatizados |

### Acceso a los datos

- Los visitantes no pueden leer directamente las respuestas.
- Los envíos pasan por la Edge Function.
- Solo los usuarios autenticados y autorizados en `admin_users` pueden consultar registros.
- La clave de servicio se utiliza únicamente en el entorno backend de Supabase.
- La restricción única de correo evita solicitudes de auditoría duplicadas, incluso cuando cambia el uso de mayúsculas.

---

## Panel administrativo

Para crear el acceso:

1. En Supabase, abre **Authentication → Users**.
2. Crea manualmente el usuario administrativo.
3. Copia el UUID de la cuenta.
4. En **SQL Editor**, autoriza ese UUID:

```sql
INSERT INTO public.admin_users (user_id)
VALUES ('PEGA_AQUI_EL_UUID_DEL_USUARIO')
ON CONFLICT (user_id) DO NOTHING;
```

No habilites el registro público de administradores.

El panel se encuentra en:

```text
https://TU_USUARIO.github.io/TU_REPOSITORIO/admin.html
```

Conocer la dirección del panel no concede acceso. La protección depende de Supabase Auth, la lista `admin_users` y las políticas RLS.

---

## Privacidad y tratamiento de datos

El archivo `privacy.html` contiene el aviso de privacidad del proyecto.

Antes de publicar o recopilar datos personales, revisa y completa la información real del responsable, incluyendo:

- Identidad del responsable.
- Domicilio de contacto.
- Medio funcional para recibir solicitudes relacionadas con datos personales y derechos ARCO.

No publiques información ficticia ni utilices un canal de contacto que no puedas atender.

El aviso incluido es una base informativa del proyecto y no sustituye una revisión jurídica. Verifica que el contenido cumpla la legislación mexicana aplicable antes del lanzamiento.

---

## Desarrollo local

Desde la carpeta raíz del proyecto puedes iniciar un servidor estático con Python:

```bash
python -m http.server 8080
```

Abre en el navegador:

```text
http://localhost:8080
```

También puedes utilizar una extensión como Live Server en Visual Studio Code.

La navegación de la encuesta funciona de manera independiente de Supabase. Para enviar respuestas y utilizar el panel se requiere que la configuración de Supabase esté completa.

---

## Despliegue

El repositorio incluye un workflow de GitHub Actions en:

```text
.github/workflows/pages.yml
```

Para publicar:

1. Sube el proyecto a la rama `main`.
2. En GitHub abre **Settings → Pages**.
3. En **Build and deployment → Source**, selecciona **GitHub Actions**.
4. Comprueba el resultado en la pestaña **Actions**.
5. Cuando el workflow finalice correctamente, abre la URL de GitHub Pages.

El workflow prepara los archivos estáticos y los publica automáticamente en cada push a `main`.

GitHub Pages no ejecuta el backend ni la base de datos; esos servicios permanecen en Supabase.

---

## Verificación antes del lanzamiento

Antes de compartir la encuesta públicamente, verifica:

- [ ] La página abre correctamente en escritorio y móvil.
- [ ] Las ocho preguntas se pueden completar.
- [ ] La navegación hacia adelante y atrás funciona.
- [ ] Una respuesta anónima se almacena sin correo ni URL.
- [ ] Una solicitud de auditoría se almacena con correo y URL.
- [ ] Un correo ya utilizado para una auditoría se rechaza como duplicado.
- [ ] Las respuestas abiertas se conservan completas.
- [ ] La exportación CSV conserva acentos y saltos de línea.
- [ ] El panel requiere autenticación.
- [ ] Una cuenta no autorizada no puede consultar respuestas.
- [ ] El aviso de privacidad está completo y accesible.
- [ ] No hay errores relevantes en la consola del navegador.

Utiliza datos ficticios durante las pruebas y elimina los registros de prueba antes de iniciar la recopilación real.

---

## Limitaciones conocidas

- La auditoría gratuita no se ejecuta automáticamente; las solicitudes se revisan manualmente.
- La URL proporcionada se almacena como dato. La plataforma no navega a ella ni intenta autenticarse en la aplicación.
- La persona que participa debe tener autorización para compartir la URL de su aplicación.
- No se puede garantizar la deduplicación de participantes anónimos sin introducir un identificador adicional.
- La deduplicación por correo aplica a solicitudes de auditoría.
- La protección antiabuso es básica; una campaña de alto tráfico puede requerir CAPTCHA, observabilidad y controles adicionales.
- No se envían notificaciones por correo electrónico.
- El panel no incluye borrado masivo ni administración de roles desde la interfaz.

---

## Mantenimiento

Para actualizar el proyecto:

1. Realiza los cambios en una rama de trabajo o directamente en `main`, según tu flujo de desarrollo.
2. Prueba localmente la encuesta y el panel.
3. Revisa que no se hayan agregado secretos al repositorio.
4. Guarda los cambios mediante Git.
5. Sube los cambios a GitHub.
6. Verifica el resultado del workflow de GitHub Actions.

Revisa periódicamente los usuarios administrativos, las respuestas almacenadas, los permisos y los plazos de conservación de datos.

---

## Créditos

**Ocelwave**  
Fundador: **Erick Cruz**

© Ocelwave. Todos los derechos reservados.

### Referencias técnicas

- [Supabase Documentation](https://supabase.com/docs)
- [Supabase — Secure your data](https://supabase.com/docs/guides/database/secure-data)
- [Supabase CLI](https://supabase.com/docs/guides/cli)
- [GitHub Pages](https://docs.github.com/en/pages)
- [GitHub Actions](https://docs.github.com/en/actions)

