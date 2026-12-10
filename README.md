# Ovillo

La terapia no termina en el consultorio. Con Ovillo, sigue en casa.

## Stack

TanStack Start (React + TypeScript + Vite) · Tailwind CSS v4 · shadcn/ui · tema Lago · Geist · deploy en Vercel (Nitro).

La especificación está en el [issue #1](https://github.com/JPGallegos1/ovill0/issues/1), el vocabulario en `GLOSSARY.md`, el anexo técnico en `docs/technical-annex.md` y el diseño en `docs/design/`.

## Desarrollo

```bash
pnpm install
pnpm dev      # http://localhost:3000
pnpm build
pnpm preview
```

La landing funciona sin Supabase. Para usar la demo, copiá `.env.example` a `.env` y completá las variables con las del proyecto de prueba. Generá `PII_ENCRYPTION_KEY` con `openssl rand -base64 32` y elegí `DEMO_PASSWORD`. Estas variables quedan en `.env`, que está excluido de Git.

En un proyecto Supabase nuevo, aplicá en orden los archivos de `supabase/migrations/` y después cargá el seed:

```bash
node --env-file=.env scripts/seed-demo.mjs
```

Si ya cargaste una demo con la migración inicial, corré `node --env-file=.env scripts/encrypt-patient-names.mjs` antes de aplicar `20261210000002_secure_patient_pii.sql`. Usá la misma clave con la que se guardaron las notas.

En `/login` podés usar `familia.tomas@ovillo.demo`, `familia.martina@ovillo.demo` o `terapeuta@ovillo.demo` con el valor local de `DEMO_PASSWORD`. Los datos son sintéticos y los ejercicios usan un video provisorio que se reproduce desde la app.
