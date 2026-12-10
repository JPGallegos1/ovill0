# Spec: Ovillo MVP (hackathon Supabase, 10/12/2026)

Status: ready-for-agent

> "La terapia no termina en el consultorio. Con Ovillo, sigue en casa."
> Vocabulario: ver `GLOSSARY.md`. Detalle técnico (SQL, RLS, seed, rutas, landing): ver `docs/technical-annex.md`. Diseño: `docs/design/` (guía `GUIA.md`, `globals.css`, `tokens.json`, mockups).

## Problem Statement

Un Paciente (chico con CUD, primera o segunda infancia) tiene en promedio una hora de terapia por semana; las otras 167 horas está en casa. La Terapeuta le indica ejercicios para hacer en casa, pero el Cuidador se olvida cuáles eran, cómo se hacían o cuándo tocaban. La Terapeuta no tiene forma de saber si se hicieron hasta la próxima sesión, y cuando un Paciente deja de hacerlos se entera tarde. Estudios internacionales muestran que menos de la mitad de las familias sostiene los ejercicios en casa y que cerca de 1 de cada 5 chicos abandona el tratamiento. Resultado: menos avance, retrocesos y frustración, mientras el sistema paga cada mes por un tratamiento que no se sostiene.

## Solution

Ovillo conecta el consultorio con la casa. La Terapeuta tiene un plan de Asignaciones por Paciente. El Cuidador abre Ovillo en el celular, ve qué ejercicios le tocan hoy con su video, los hace con el chico y toca "Lo hicimos". Cada Registro es un evento que llega al instante al panel de la Terapeuta, que ve la Adherencia de cada Paciente y una alerta cuando alguno está En riesgo (3 días o más sin Registros), para poder actuar ese mismo día. Además hay una landing pública que cuenta el problema y lleva a la demo.

## User Stories

Landing
1. As a visitor, I want a landing that states the problem in one line ("La terapia no termina en el consultorio"), so that I understand what Ovillo solves in seconds.
2. As a visitor, I want to see the key numbers (1 hora vs 167 horas, menos de la mitad hace los ejercicios, 1 de cada 5 abandona), so that I grasp the size of the problem.
3. As a visitor, I want a 3-step "cómo funciona" (asigna, lo hacen y lo marcan, el panel avisa), so that I understand the product without a demo.
4. As a visitor, I want to see the product screens (familia y panel), so that I trust it is real.
5. As a visitor, I want to see the simulated WhatsApp conversation, so that I understand families don't need to install an app.
6. As a visitor, I want a "Probar la demo" button, so that I can go to the login.
7. As a hackathon voter, I want the landing publicly deployed, so that I can open and vote for it from a link.

Auth
8. As a Terapeuta, I want to log in with email and password, so that I land on my panel.
9. As a Cuidador, I want to log in with email and password, so that I land on "Hoy toca".
10. As any user, I want to be redirected by role after login, so that I never see the wrong screen.
11. As an unauthenticated visitor, I want protected routes to send me to login, so that nobody sees patient data without a session.

Cuidador
12. As a Cuidador, I want to see today's pending Asignaciones for my Paciente, so that I know exactly what to do today.
13. As a Cuidador, I want each exercise to show its title, discipline, duration and video, so that I remember how to do it.
14. As a Cuidador, I want to tap "Lo hicimos", so that the Terapeuta knows we did it.
15. As a Cuidador, I want an exercise marked today to show as done, so that I don't do or mark it twice.
16. As a Cuidador, I want a "3 veces por semana" exercise to keep appearing until we did it 3 times this week, so that I don't have to remember which days.
17. As a Cuidador, I want to add an optional note when marking, so that I can tell the Terapeuta how it went.
18. As a Cuidador, I want to optionally attach a photo, so that the Terapeuta can see it (optional story).
19. As a Cuidador, I want a clear empty state when everything for today is done, so that I feel we finished.
20. As a Cuidador, I want the screen to work well on a phone, so that I can use it at home.

Terapeuta
21. As a Terapeuta, I want to see all my Pacientes in one list, so that I have an overview.
22. As a Terapeuta, I want each Paciente's Adherencia over the last 7 days, so that I know who is keeping up.
23. As a Terapeuta, I want Pacientes En riesgo clearly highlighted, so that I know whom to contact today.
24. As a Terapeuta, I want the list to update live when a Cuidador marks a Registro, so that I don't need to reload.
25. As a Terapeuta, I want to see the date of each Paciente's last Registro, so that I understand why they are at risk.
26. As a Terapeuta, I want to open a Paciente's detail with their Asignaciones and recent Registros, so that I can review their history (optional story).
27. As a Terapeuta, I want to assign an Ejercicio with a Frecuencia to a Paciente, so that I can update the plan (optional story).

Privacy and security
28. As a Cuidador, I want only my Paciente's data to be visible to me, so that other families' data stays private.
29. As a Terapeuta, I want to see only my own Pacientes, so that each professional's caseload is private.
30. As a Cuidador, I want our Registros to be impossible to edit or delete, so that the history is trustworthy.
31. As the team, we want document identifiers stored only as hashes, so that no DNI or CUD number is stored in plain text.
32. As the team, we want names and notes stored encrypted and decrypted only on the server, so that a database leak exposes no personal data.
33. As the team, we want no secret key in the client bundle or in the repo, so that the project can't be compromised from the browser or GitHub.

Demo
34. As the presenter, I want seeded data where Tomás is up to date and Martina is En riesgo from the start, so that the alert shows without setup.
35. As the presenter, I want the family and therapist screens side by side to reflect a Registro in under 2 seconds, so that the live moment works on stage.
36. As the presenter, I want a second Cuidador account, so that I can show it cannot see Tomás.

## Implementation Decisions

- Stack: TanStack Start (React, file-based routing, server functions) on Vite; Tailwind CSS v4 + shadcn/ui; Supabase (Postgres + RLS, Realtime, Auth email/password, Storage). Deploy on Vercel via Git integration (auto-deploy on push to `main`), with TanStack Start's Vercel target.
- Build order is fixed: (1) scaffold + design tokens, (2) landing deployed on Vercel (milestone: video + submission), (3) schema + RLS + seed, (4) auth + role redirect, (5) Cuidador "Hoy toca" + Registro, (6) Terapeuta panel with Adherencia and En riesgo, (7) Realtime on the panel, (8) encryption/hashing, (9, optional) Paciente detail + assign, (10, optional) photo upload. One commit per step, push often.
- Language: tables, columns, routes and code in English; all UI copy in Spanish (rioplatense).
- Routes: `/` landing, `/login`, `/family`, `/therapist`, `/therapist/patients/$id`.
- Server functions as the API surface: `getTodayForFamily`, `createCompletion({ assignmentId, note?, photoPath? })`, `listTherapistPatients`, `getPatient({ id })`, `createAssignment({ patientId, exerciseId, frequency })`.
- Entities (tables): `profiles` (role `therapist` | `family`), `patients`, `exercises` (discipline `speech` | `ot` | `physio`), `assignments` (frequency `daily` | `3x_week`), `completions`. Adherencia and En riesgo are computed in a `patient_adherence` view with `security_invoker`, not stored.
- Domain rules: one Paciente per Cuidador; a Registro is immutable (no update/delete policies, no undo); max one Registro per Asignación per day (unique constraint); "3x_week" shows every day until 3 Registros in the current Mon–Sun week; Adherencia = Registros last 7 days / expected (daily 7, 3x_week 3 per Asignación), capped at 100%; En riesgo = last Registro 3 or more days ago (or none).
- Architecture is event-driven: a Registro insert is the event; the Terapeuta panel subscribes via Supabase Realtime (`postgres_changes` on `completions` and `assignments`, which respect RLS) and refetches that Paciente's adherence row through a server function. No queues or workers.
- Privacy: document identifiers are stored as salted SHA-256 hashes; displayable PII (child's name, Registro notes) is stored AES-256-GCM encrypted in `*_enc` columns, encrypted and decrypted only in server functions. Realtime payloads carry ciphertext; the client never decrypts. The UI can show `display_initials` without decryption. Columns are created from day one; actual encryption is implemented in step 8 and the demo can run on synthetic data if it isn't reached.
- Secrets: only `VITE_*` variables reach the browser. Secret key, database URL and encryption key live only in server functions/scripts, in local `.env` (gitignored) and Vercel env vars. They are never committed.
- Design: follow the design package by Iris (palette "Lago" from Rodamos, Geist, radius 0.625rem, WCAG AA). There is no landing mockup; build it with the same tokens and components, reusing the existing mockups and the WhatsApp image.
- Seed: one Terapeuta, Cuidadores for Tomás and Martina (second one used to prove RLS), 4–5 Pacientes, 6–8 Ejercicios across disciplines, 7 days of Registros relative to `current_date` (Tomás daily, Martina last Registro 4 days ago, others mixed). All data synthetic.

## Testing Decisions

- A good test checks external behavior through the highest seam, not implementation details.
- Proposed single seam: the database as seen by an authenticated user (Supabase client with a real user session against the test project). It covers RLS, the unique-per-day rule, immutability and the `patient_adherence` view in one place.
- Critical checks (scripted or manual, in this order, given 90 minutes): Cuidador of Martina cannot read Tomás' patients/assignments/completions; a second Registro for the same Asignación and day is rejected; update/delete on `completions` is rejected; seeded Martina shows `at_risk = true` and Tomás `false`; a Registro from `/family` appears on `/therapist` in under 2 seconds without reload.
- No prior art: the repository is empty. UI is verified manually during the demo rehearsal.

## Out of Scope

Real WhatsApp integration (only a simulated image), AI assistant, real notifications, payments, multiple centers, editing the exercise library, undoing a Registro, multiple Pacientes per Cuidador, fixed weekdays for 3x_week, any invented testimonials, customer logos or usage metrics.

## Further Notes

- Hackathon: 90 minutes, built with AI. The landing ships first so the team can record a video, start collecting votes and submit early.
- Pitch numbers on the landing come from international studies; label "1 de cada 5" as "estudios internacionales".
- The Supabase project is a throwaway test project; keys are rotated after the hackathon.
