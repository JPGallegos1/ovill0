# Ovillo · Anexo técnico (SQL, RLS, rutas, seed) (hackathon Supabase, 10/12/2026)

> "La terapia no termina en el consultorio. Con Ovillo, sigue en casa."
> Repo: https://github.com/JPGallegos1/ovillo

## 0. Contexto y objetivo
Ovillo es una plataforma para que la terapia infantil (chicos con CUD, primera y segunda infancia) siga en casa: la terapeuta asigna ejercicios, la familia los hace y los marca desde el celular, y el panel de la terapeuta se actualiza en vivo y avisa cuando un chico deja de hacerlos ("at risk").

La hackathon dura 90 minutos. Prioridad absoluta:
1. **Landing** desplegable cuanto antes (sirve para grabar video, juntar votos y tener una base para submittear).
2. **Dashboard** (familia + terapeuta en vivo).
3. Después, todo lo demás. Pushear chico y seguido: cada ticket termina en un commit a `main`.

## 1. Stack
- **TanStack Start** (React, file-based routing, server functions) sobre **Vite**.
- **Tailwind CSS v4** + **shadcn/ui**.
- **Supabase**: Postgres + RLS, Realtime, Auth (email + password), Storage.
- Cliente: `@supabase/supabase-js`. Sesión con cookies vía `@supabase/ssr` en las server functions.
- **Deploy: Vercel** con la integración Git (importar el repo, deploy automático en cada push a `main`). TanStack Start se despliega en Vercel con el preset de Vercel de Nitro (`target: 'vercel'`). Cargar las variables de §2 en Project Settings → Environment Variables.
- Diseño: paquete de Iris en `/workspace/share/ovillo/hackathon-2026-12-10/` (paleta "Lago" de Rodamos, Geist, radio 0.625rem, WCAG AA). Seguir `GUIA.md`, pegar `globals.css`, usar `tokens.json` y `referencia/screens.tsx` como referencia de componentes.

## 2. Variables de entorno
Las claves NO van en el repo. Se cargan en `.env` local (en `.gitignore`) y en Vercel → Project Settings → Environment Variables. Juan las pasa por fuera.

```
VITE_SUPABASE_URL=https://lewdujhmxadyfneyfkjf.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable key>
SUPABASE_SECRET_KEY=<secret key, solo server>
DATABASE_URL=<connection string del pooler, solo server/scripts>
PII_ENCRYPTION_KEY=<openssl rand -base64 32, solo server>
```
Solo las variables `VITE_*` llegan al navegador.

## 3. Arquitectura: event-driven con live updates
- La fuente de verdad son las tablas. Cada acción de la familia es un **evento** que se inserta en `completions`.
- El dashboard de la terapeuta se suscribe con **Supabase Realtime** (`postgres_changes`, INSERT en `completions` y INSERT/UPDATE en `assignments`). Al recibir un evento, vuelve a pedir la fila de adherencia de ese paciente y la actualiza en la UI sin recargar.
- Realtime respeta RLS: cada terapeuta solo recibe eventos de sus pacientes.
- No hay colas ni workers: el evento es el INSERT y la reacción es la suscripción.

## 4. Privacidad: datos personales e historial
- **Identificadores** (DNI, número de CUD): se guardan solo **hasheados** (SHA-256 con salt) en `patients.document_hash`. Sirven para buscar o deduplicar sin guardar el dato.
- **Datos que hay que mostrar** (nombre del chico, notas del historial): un hash no se puede revertir, así que no se podrían mostrar. Estos se guardan **cifrados** (AES-256-GCM en server functions con `PII_ENCRYPTION_KEY`) en columnas `*_enc`. Se descifran solo en el servidor, para usuarios que pasan RLS.
- Los payloads de Realtime traen ciphertext; el cliente nunca descifra, solo reacciona al evento y pide los datos a una server function.
- Las columnas `*_enc` y `document_hash` se crean desde el principio, pero el cifrado real se implementa al final (ticket 8). Si no llega, la demo corre con datos sintéticos.

## 4b. Reglas de dominio (cerradas en grilling, 10/12)
- Un Cuidador (cuenta `family`) tiene **un solo** Paciente.
- Un Registro (`completions`) es un evento **inmutable**: no se edita ni se borra, no hay deshacer.
- Máximo **un Registro por Asignación por día** (unique). Tocar dos veces no infla la adherencia; la UI muestra el ejercicio como hecho.
- Frecuencias: solo `daily` y `3x_week`.
- "Hoy toca": `daily` aparece todos los días; `3x_week` aparece cada día (sin días fijos) hasta tener 3 Registros en la semana calendario actual (lunes a domingo), después se oculta.
- **Adherencia** = Registros de los últimos 7 días / Registros esperados (daily = 7, 3x_week = 3 por Asignación), tope 100%.
- **En riesgo** = 3 días o más sin ningún Registro, sin importar la frecuencia.
- La terapeuta arranca con planes ya cargados (seed). Asignar en vivo es opcional.
- Tablas, columnas, rutas y código en inglés; textos de la UI en español.

## 5. Rutas (en inglés; textos de la UI en español)
| Ruta | Qué es | Prioridad |
|---|---|---|
| `/` | Landing | 🔴 primero |
| `/login` | Login con usuarios demo | 🔴 |
| `/family` | Vista mobile "Hoy toca", botón "Lo hicimos" | 🔴 |
| `/therapist` | Panel: pacientes, adherencia 7 días, alerta "En riesgo", en vivo | 🔴 |
| `/therapist/patients/$id` | Detalle del paciente + asignar ejercicios | 🟡 |

Server functions (TanStack Start, equivalentes a endpoints):
- `getTodayForFamily()` → ejercicios de hoy del chico de la familia logueada.
- `createCompletion({ assignmentId, note?, photoPath? })` → registra el evento.
- `listTherapistPatients()` → pacientes con adherencia y `at_risk`.
- `getPatient({ id })` → detalle, asignaciones e historial.
- `createAssignment({ patientId, exerciseId, frequency })`.

## 6. Landing (`/`)
No hay mockup de landing en el paquete de Iris: armarla con sus tokens y componentes, reutilizando sus imágenes.
- **Hero**: "La terapia no termina en el consultorio." Subtítulo: "Con Ovillo, sigue en casa." CTA "Probar la demo" → `/login`. Visual: `familia-390.png` (en marco de celular) junto a `terapeuta-1440.png`.
- **Problema (números grandes)**: "1 hora de terapia por semana. 167 horas en casa." / "Menos de la mitad de las familias hace los ejercicios en casa." / "1 de cada 5 chicos abandona el tratamiento (estudios internacionales)."
- **Cómo funciona (3 pasos)**: La terapeuta asigna → La familia lo hace y lo marca → El panel avisa en vivo quién está en riesgo.
- **WhatsApp**: usar `whatsapp-slide.png` con el texto "La familia no baja ninguna app." (es una simulación, no hay integración).
- **Cierre**: CTA repetido + `isotipo.svg`.
- Sin datos inventados: no usar testimonios, logos de clientes ni métricas de uso.

## 7. Modelo de datos (SQL)
```sql
create extension if not exists pgcrypto;

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null,
  role text not null check (role in ('therapist','family'))
);

create table patients (
  id uuid primary key default gen_random_uuid(),
  full_name_enc text not null,          -- cifrado (AES-GCM, server)
  display_initials text not null,       -- p. ej. "T.G.", para la UI sin descifrar
  age int not null,
  document_hash text,                   -- sha256(salt || DNI), nunca el DNI
  therapist_id uuid not null references profiles(id),
  family_id uuid not null references profiles(id)
);

create table exercises (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  discipline text not null check (discipline in ('speech','ot','physio')),
  video_url text,
  duration_min int not null default 5,
  description text
);

create table assignments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  exercise_id uuid not null references exercises(id),
  frequency text not null check (frequency in ('daily','3x_week')),
  start_date date not null default current_date,
  end_date date
);

create table completions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references assignments(id) on delete cascade,
  patient_id uuid not null references patients(id) on delete cascade,
  completed_on date not null default current_date,
  note_enc text,                        -- cifrado (AES-GCM, server)
  photo_path text,
  created_at timestamptz not null default now(),
  unique (assignment_id, completed_on)  -- un registro por ejercicio por día
);
-- completions es inmutable: no hay policies de update ni delete.

create view patient_adherence with (security_invoker = true) as
select s.*,
  least(100, round(100.0 * s.completions_7d / nullif(s.expected_7d, 0)))::int as adherence_pct,
  coalesce(s.last_completed_on, date '1900-01-01') <= current_date - 3 as at_risk
from (
  select p.id, p.display_initials, p.age, p.therapist_id,
    (select count(*) from completions c
       where c.patient_id = p.id and c.completed_on > current_date - 7) as completions_7d,
    (select coalesce(sum(case a.frequency when 'daily' then 7 else 3 end), 0)
       from assignments a where a.patient_id = p.id) as expected_7d,
    (select max(c.completed_on) from completions c where c.patient_id = p.id) as last_completed_on
  from patients p
) s;

alter publication supabase_realtime add table completions, assignments;
```

## 8. RLS
```sql
alter table profiles enable row level security;
alter table patients enable row level security;
alter table exercises enable row level security;
alter table assignments enable row level security;
alter table completions enable row level security;

create policy "own profile" on profiles for select to authenticated using (id = auth.uid());

create policy "my patients" on patients for select to authenticated
  using (therapist_id = auth.uid() or family_id = auth.uid());

create policy "exercise library" on exercises for select to authenticated using (true);

create policy "read assignments" on assignments for select to authenticated
  using (exists (select 1 from patients p where p.id = patient_id
                 and (p.therapist_id = auth.uid() or p.family_id = auth.uid())));
create policy "therapist assigns" on assignments for insert to authenticated
  with check (exists (select 1 from patients p where p.id = patient_id and p.therapist_id = auth.uid()));

create policy "read completions" on completions for select to authenticated
  using (exists (select 1 from patients p where p.id = patient_id
                 and (p.therapist_id = auth.uid() or p.family_id = auth.uid())));
create policy "family completes" on completions for insert to authenticated
  with check (exists (select 1 from patients p where p.id = patient_id and p.family_id = auth.uid()));
```

## 9. Storage
- `exercise-videos` (público): videos cortos. Si no hay reales, usar placeholders.
- `family-photos` (privado): ruta `{patient_id}/{uuid}.jpg`. Política: insert/select solo si `(storage.foldername(name))[1]::uuid` es un paciente de `auth.uid()` (misma condición que `completions`).

## 10. Datos de ejemplo
Crear usuarios en Auth (dashboard o script con `SUPABASE_SECRET_KEY`), contraseña de demo a elección:
- `terapeuta@ovillo.demo` (therapist, "Lic. Laura Pérez")
- `familia.tomas@ovillo.demo` (family, mamá de Tomás)
- `familia.martina@ovillo.demo` (family, para probar que no ve a Tomás)

Pacientes (todos de la misma terapeuta): Tomás (4), Martina (5), y 2–3 más. Datos sintéticos.
Ejercicios: 6–8 entre fono, TO y kinesio (p. ej. "Soplar velitas", "Encastre de formas", "Caminar en línea").
Historial (script con `generate_series`, fechas relativas a `current_date`):
- Tomás: completions todos los días de los últimos 7 → al día.
- Martina: último registro hace 4 días → `at_risk = true` al arrancar.
- El resto: adherencia mixta.

## 11. Criterios de aceptación
- La landing está desplegada en Vercel y es pública.
- Con `/family` y `/therapist` lado a lado, al tocar "Lo hicimos" el panel refleja el cambio en menos de 2 segundos sin recargar.
- Martina aparece "En riesgo" desde el arranque.
- `familia.martina@ovillo.demo` no ve nada de Tomás (RLS).
- Ningún DNI en texto plano en la base; nombres y notas cifrados.
- Ninguna clave secreta en el bundle del cliente ni en el repo.

## 12. Fuera de alcance
Integración real con WhatsApp (solo imagen simulada), IA, notificaciones reales, pagos, multi-centro, edición de la biblioteca de ejercicios.

## 13. Tickets en orden (un commit por ticket)
1. Scaffold TanStack Start + Vite + Tailwind v4 + shadcn; `globals.css` de Iris; `.env` + `.gitignore`. Push.
2. **Landing `/`** según §6. Conectar el repo a Vercel y desplegar. Push. ← hito: video + submit.
3. Esquema SQL (§7) + RLS (§8) + datos de ejemplo (§10).
4. Auth: `/login` y redirección por rol.
5. `/family`: "Hoy toca" + "Lo hicimos" (`createCompletion`).
6. `/therapist`: lista con adherencia y "En riesgo" desde `patient_adherence`.
7. Realtime en `/therapist` (§3). Probar lado a lado.
8. Cifrado de nombres/notas y hash de documento (§4).
9. 🟡 `/therapist/patients/$id` con asignación de ejercicios.
10. 🟡 Storage: foto opcional en "Lo hicimos".
