-- Ocelwave Market Research — esquema inicial
-- Ejecutar una sola vez en Supabase SQL Editor o mediante Supabase CLI.

create extension if not exists pgcrypto;

create table if not exists public.survey_responses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),

  wants_audit boolean not null default false,
  email text,
  app_url text,
  audit_contact_consent boolean not null default false,
  privacy_consent_at timestamptz not null default now(),
  privacy_notice_version text not null default '2026-12-18',

  tool_used text,
  security_review text not null,
  security_method text,
  update_frequency text not null,
  exposure_experience text,
  security_concern text not null,
  paid_tools text,
  monitoring_value text,

  constraint survey_email_required_for_audit check (
    (wants_audit = true and email is not null and app_url is not null and audit_contact_consent = true)
    or
    (wants_audit = false and email is null and app_url is null and audit_contact_consent = false)
  ),
  constraint survey_email_format check (email is null or email = lower(email)),
  constraint survey_security_review_allowed check (
    security_review in ('Antes de publicar', 'Después de un problema', 'Nunca la he revisado')
  ),
  constraint survey_update_frequency_allowed check (
    update_frequency in ('Sí, varias veces', 'Sí, una vez', 'No, sigue igual')
  ),
  constraint survey_security_concern_allowed check (
    security_concern in ('Mucho', 'Un poco', 'No lo había pensado')
  ),
  constraint survey_tool_length check (tool_used is null or char_length(tool_used) <= 300),
  constraint survey_open_answers_length check (
    (security_method is null or char_length(security_method) <= 5000)
    and (exposure_experience is null or char_length(exposure_experience) <= 5000)
    and (paid_tools is null or char_length(paid_tools) <= 5000)
    and (monitoring_value is null or char_length(monitoring_value) <= 5000)
  ),
  constraint survey_app_url_length check (app_url is null or char_length(app_url) <= 2048),
  constraint survey_email_length check (email is null or char_length(email) <= 254)
);

-- Un correo solo puede solicitar una auditoría una vez. Los registros anónimos no tienen correo.
create unique index if not exists survey_responses_unique_email_lower
  on public.survey_responses (lower(email))
  where email is not null;

create index if not exists survey_responses_created_at_desc
  on public.survey_responses (created_at desc);

create index if not exists survey_responses_wants_audit
  on public.survey_responses (wants_audit, created_at desc);

-- Lista de cuentas que pueden entrar al panel. Insertar aquí el UUID del administrador.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Almacena solo una huella SHA-256 temporal de la IP para limitar abuso.
-- No conserva la IP en texto plano ni la mezcla con las respuestas.
create table if not exists public.submission_rate_limits (
  fingerprint_hash text not null,
  window_start timestamptz not null,
  attempt_count integer not null default 0,
  primary key (fingerprint_hash, window_start),
  constraint rate_limit_count_positive check (attempt_count >= 0)
);

alter table public.survey_responses enable row level security;
alter table public.admin_users enable row level security;
alter table public.submission_rate_limits enable row level security;

-- El navegador público nunca consulta ni inserta directamente las respuestas.
revoke all on table public.survey_responses from anon, authenticated;
grant select on table public.survey_responses to authenticated;
grant insert, select on table public.survey_responses to service_role;

revoke all on table public.admin_users from anon, authenticated;
grant select on table public.admin_users to authenticated;

revoke all on table public.submission_rate_limits from anon, authenticated;
grant delete on table public.submission_rate_limits to service_role;

create or replace function public.is_survey_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_survey_admin() from public;
grant execute on function public.is_survey_admin() to authenticated;

create policy "survey responses visible to admins only"
  on public.survey_responses
  for select
  to authenticated
  using (public.is_survey_admin());

create policy "admins can read their own membership"
  on public.admin_users
  for select
  to authenticated
  using (user_id = (select auth.uid()));

-- La función Edge usa service_role para ejecutar este RPC de forma atómica.
create or replace function public.consume_submission_rate_limit(
  p_fingerprint_hash text,
  p_window_start timestamptz
)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_count integer;
begin
  insert into public.submission_rate_limits (fingerprint_hash, window_start, attempt_count)
  values (p_fingerprint_hash, p_window_start, 1)
  on conflict (fingerprint_hash, window_start)
  do update set attempt_count = public.submission_rate_limits.attempt_count + 1
  returning attempt_count into current_count;

  return current_count;
end;
$$;

revoke all on function public.consume_submission_rate_limit(text, timestamptz) from public, anon, authenticated;
grant execute on function public.consume_submission_rate_limit(text, timestamptz) to service_role;

comment on table public.survey_responses is 'Respuestas de la encuesta de investigación de mercado de Ocelwave.';
comment on table public.admin_users is 'Allowlist de usuarios autorizados para el panel administrativo de Ocelwave.';
comment on table public.submission_rate_limits is 'Huella hash temporal para protección básica contra envíos automatizados.';
