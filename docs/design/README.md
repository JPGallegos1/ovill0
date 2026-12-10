# Ovillo · paquete de diseño para el hackathon (10/12/2026)

Tema claro «Lago» (igual que Rodamos), Geist, radios 10/14 px, pills redondeadas. Alcance: 4 pantallas + slide de pitch; sin IA, notificaciones, pagos, multi-centro ni edición de biblioteca.

| Archivo | Qué es |
|---|---|
| `globals.css` | Tema shadcn + Tailwind v4 (oklch, solo `:root`) con roles done/pending/risk, fono/to/kine, adh-*. Pegar en `app/globals.css`. |
| `tokens.json` | Todos los tokens con hex y oklch. |
| `contraste.json` | Validación WCAG AA (52 pares, todos cumplen: texto ≥4.5, borde/ícono/barra ≥3). |
| `GUIA.md` | Guía para el agente de código: comandos `npx shadcn add`, clases, composición de cada pantalla, 🔴 imprescindible / 🟡 opcional. |
| `familia-390.png`, `terapeuta-1440.png` | Las dos estrellas, para proyectar lado a lado. |
| `login-390.png`, `paciente-1440.png`, `whatsapp-slide.png` | Extras (slide 1920×1080, simulada). |
| `isotipo.svg` | Ovillo de un solo trazo (opcional, minimalista). |
| `referencia/screens.tsx` | Código React/shadcn con el que se renderizaron los mockups (datos sintéticos). |
| `contact-sheet.png` | Todo junto. `src/` = generadores (tokens.py, capturar.py). |
