# Ovillo · Guía de componentes (hackathon Supabase, 10/12/2026)

Stack: Next.js (App Router) + Tailwind v4 + shadcn/ui. Tema claro único «Lago» (igual que Rodamos). Cálido y calmo: fondos azul-nieve, tarjetas blancas, un solo color de acción (azul pizarra). Nada clínico ni infantil: sin mascotas, sin colores saturados.

**Alcance estricto (decisión de Juan):** SOLO 4 pantallas (/login, /familia, /terapeuta, /terapeuta/paciente/[id]). NO hay IA, notificaciones, pagos, varios centros ni edición de la biblioteca de ejercicios (los ejercicios se *eligen* de una lista fija sembrada en la base). WhatsApp es solo una slide de pitch (`whatsapp-slide.png`), no se construye. **No agregues menús, sidebar, toggles ni íconos extra** a los que figuran acá.

Leyenda: 🔴 imprescindible para la demo · 🟡 opcional (solo si sobra tiempo).

Las dos estrellas, proyectadas lado a lado: **/familia** (celular) y **/terapeuta** (proyector). Ver `familia-390.png` y `terapeuta-1440.png`; el código de referencia está en `referencia/screens.tsx` (renderizado con shadcn real; copiá y adaptá a datos de Supabase).

## 0. Setup (🔴, ~5 min)

```bash
npx create-next-app@latest ovillo --ts --tailwind --app --eslint --src-dir=false --import-alias "@/*"
cd ovillo
npx shadcn@latest init            # style: new-york/radix-nova, base color: neutral, CSS variables: yes
npm i @fontsource-variable/geist @fontsource-variable/geist-mono lucide-react
npx shadcn@latest add button card badge input textarea label table avatar select separator sonner skeleton
```
Después de `init`, **reemplazá todo `app/globals.css` por el `globals.css` de esta carpeta** (ya trae `@import "tailwindcss"`, `tw-animate-css`, `shadcn/tailwind.css`, Geist, todos los roles). No agregues `.dark`: no hay tema oscuro. En `app/layout.tsx`: `<html lang="es">` y NO uses `next/font` (la fuente viene de fontsource).

## 1. Tokens (resumen; fuente de verdad: `globals.css` / `tokens.json`)

| Rol | Hex | Clase Tailwind | Uso |
|---|---|---|---|
| background | `#ECF4FA` | `bg-background` | fondo de página |
| foreground | `#121B21` | `text-foreground` | texto |
| card | `#FFFFFF` | `bg-card` | tarjetas, tabla |
| primary | `#39617F` | `bg-primary` | botón principal, wordmark |
| muted-foreground | `#546472` | `text-muted-foreground` | texto secundario |
| border / input | `#D5DEE5` / `#758591` | `border-border` / `border-input` | bordes (input ≥3:1) |
| ring | `#39617F` | `ring-ring` | foco |
| **done** / success | `#476549` (soft `#E9F1EA`) | `text-done bg-done-soft` | ejercicio hecho |
| **pending** | `#546472` (soft `#E2EBF2`) | `text-pending bg-pending-soft` | pendiente (neutro) |
| **risk** / destructive | `#8A3A22` (soft `#FFF0EA`) | `text-risk bg-risk-soft border-risk` | en riesgo (≥3 días sin registros) |
| **fono** | `#2A4A62` (soft `#E7F0F8`, solid `#39617F`) | `text-fono bg-fono-soft`, `bg-fono-solid` | Fonoaudiología |
| **to** | `#915B18` (soft `#FFF6E1`, solid `#C48218`) | `text-to bg-to-soft`, `bg-to-solid` | Terapia ocupacional |
| **kine** | `#365238` (soft `#E9F1EA`, solid `#476549`) | `text-kine bg-kine-soft`, `bg-kine-solid` | Kinesiología |
| **adh-high / mid / low** | `#476549` / `#915B18` / `#8A3A22` | `text-adh-high` `bg-adh-high`… | adherencia ≥80 / 50–79 / <50 |

Reglas duras (WCAG AA verificado en `contraste.json`, 52 pares OK):
- **Ñire (risk/destructive) nunca es relleno de pill**: solo texto + borde + ícono sobre `risk-soft`. El lenga `#F0B840` no va como texto (usá `warning`/`to` `#915B18`).
- **El color nunca va solo**: la especialidad siempre lleva etiqueta de texto; «en riesgo» siempre ícono + texto.
- Fono y kine comparten matiz frío/verde con «hecho»: se distinguen por la etiqueta y porque «hecho» siempre lleva el ícono `Check` + el texto «Hecho».

Tipografía (igual que Rodamos): **Geist** (`font-sans`, pesos 400/500/700; no uses 600 en títulos grandes: `font-bold`), **Geist Mono** solo para el correo/códigos de demo. Radios: `--radius: 0.625rem` → `rounded-lg` 10 px (botones, inputs), `rounded-xl` 14 px (tarjetas), pills `rounded-4xl` (Badge de shadcn, ya viene redondeado). Espaciado: base 4 px; padding de página `px-5` mobile / `px-12` desktop; separación entre tarjetas `space-y-5`.

Escala tipográfica compartida (para que las dos estrellas se vean parejas lado a lado):
| Nivel | Mobile /familia | Desktop /terapeuta |
|---|---|---|
| Título de página | `text-3xl font-bold tracking-tight` | `text-4xl font-bold tracking-tight` |
| Cifra grande | `text-4xl font-bold tabular-nums` | `text-6xl font-bold tabular-nums` (KPI) · `text-3xl` (tabla) |
| Título de tarjeta | `text-xl font-semibold` | `text-2xl` |
| Cuerpo | `text-base` | `text-base`/`text-lg` |
| Secundario | `text-sm text-muted-foreground` | `text-base text-muted-foreground` |
Mismo `bg-background`, mismas tarjetas blancas, mismo azul pizarra: se ven como una sola marca.

## 2. Piezas compartidas (🔴)

**Wordmark** (texto, sin imagen): `<span className="text-2xl font-bold tracking-tight text-primary">Ovillo</span>` (desktop `text-3xl`).

**Badge de especialidad** (siempre con etiqueta). Patrón (shadcn `Badge`, className pisa la variante):
```tsx
const ESP = {
  fono: { label: "Fonoaudiología", cls: "bg-fono-soft text-fono", dot: "bg-fono-solid" },
  to:   { label: "Terapia ocupacional", cls: "bg-to-soft text-to", dot: "bg-to-solid" },
  kine: { label: "Kinesiología", cls: "bg-kine-soft text-kine", dot: "bg-kine-solid" },
}
<Badge className={`${ESP[e].cls} h-6 gap-1.5 px-2.5 text-xs`}><span className={`size-2 rounded-full ${ESP[e].dot}`} />{ESP[e].label}</Badge>
// en /terapeuta: h-7 px-3 text-sm
```

**Badge «En riesgo»** (3+ días sin registros; ícono lucide `TriangleAlert`; borde, nunca relleno ñire):
```tsx
<Badge className="h-9 gap-1.5 border-2 border-risk bg-risk-soft px-3.5 text-base font-bold text-risk [&>svg]:size-4!"><TriangleAlert />En riesgo</Badge>
```

**Estado «hecho»**: `<p className="flex items-center gap-2 font-semibold text-done"><Check className="size-5" />Hecho hoy, 09:40</p>` + tarjeta `bg-success-soft ring-1 ring-success/40`.
**Estado «pendiente»**: tarjeta blanca normal + botón «Lo hicimos». (Si necesitás un chip: `<Badge className="bg-pending-soft text-pending">Pendiente</Badge>`.)

**Escala de adherencia 7 días**: `const adh = n => n>=80 ? "high" : n>=50 ? "mid" : "low"`; cifra `text-adh-high|mid|low`, barra `bg-adh-high|mid|low` sobre pista `bg-muted`. Cálculo: `registros de los últimos 7 días / ejercicios esperados en esos 7 días`. **En riesgo** = hoy − último registro ≥ 3 días (independiente de la adherencia).

**Indicador «En vivo»** (🔴, solo /terapeuta): 
```tsx
<span className="inline-flex items-center gap-2 rounded-full bg-success-soft px-4 py-2 text-lg font-semibold text-success">
  <span className="relative flex size-3"><span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" /><span className="relative inline-flex size-3 rounded-full bg-success" /></span>En vivo
</span>
```
Realtime: `supabase.channel('registros').on('postgres_changes',{event:'INSERT',schema:'public',table:'registros'}, refetch).subscribe()`; habilitá Realtime en la tabla `registros`.

## 3. /login (🔴 mobile-first, 390)
Composición: `main.mx-auto.max-w-sm.px-5.pt-16` → wordmark `text-4xl` centrado + lema (`text-lg font-medium`, segunda línea `text-primary`) → `Card` con `CardHeader/CardTitle «Ingresar»` y `CardContent.space-y-4` → `Label` + `Input` (`h-12 bg-card text-base`) correo y contraseña → `Button` `h-14 w-full text-lg font-semibold` «Ingresar». Debajo, caja `rounded-xl bg-secondary p-4 text-sm` «Usuarios demo» con correo en `font-mono` (🟡 la caja; 🔴 el formulario). Tras login: rol familia → `/familia`, terapeuta → `/terapeuta` (Supabase Auth email+password).
Usuarios demo sugeridos: `mama@ovillo.demo` (familia), `carolina@ovillo.demo` (terapeuta), contraseña `ovillo-demo`. Errores: `text-sm text-destructive` + `aria-invalid` en el input.

## 4. /familia (mobile 390) 🔴 ESTRELLA 1
Contenedor `mx-auto max-w-[430px] min-h-screen bg-background`. Header `h-16 px-5` wordmark + `text-sm text-muted-foreground` «Familia Rossi».
1. `h1.text-3xl.font-bold` **«Hoy toca»** + `p.text-base.text-muted-foreground` «Mateo · jueves 10 de diciembre».
2. Resumen: `rounded-xl bg-card p-4 flex items-center gap-3` → `text-4xl font-bold tabular-nums text-success` «1/3» + «ejercicios hechos hoy» + barra `h-2 rounded-full bg-muted` con relleno `bg-success`.
3. Una `Card` por ejercicio (`space-y-5`): 
   - `CardHeader`: badge de especialidad, `CardTitle.text-xl.font-semibold` «Soplar burbujas», `CardDescription` «Todos los días · 5 min».
   - `CardContent.space-y-3`: video corto `aspect-video w-full rounded-lg` (`<video controls playsInline poster>` con MP4 de Supabase Storage; en el mockup es un placeholder con play).
   - **Pendiente**: `Textarea.min-h-16.bg-card.text-base` placeholder «Contanos cómo les fue (opcional)» · `Button variant="outline" className="h-12 w-full gap-2 text-base"` con `Camera` «Agregar foto (opcional)» (🟡: input file → Storage) · `Button className="h-14 w-full text-lg font-semibold"` **«Lo hicimos»** (🔴). Al tocar: insert en `registros` (ejercicio_id, paciente_id, nota, foto_url, created_at) y la tarjeta pasa a «hecho» sin recargar (toast `sonner` «¡Anotado! Gracias, Laura.», 🟡).
   - **Hecho**: `Card className="bg-success-soft ring-1 ring-success/40"`, línea `Check` + «Hecho hoy, 09:40», la nota en `rounded-lg bg-card p-3 text-sm`.
Táctil: todo botón/campo ≥48 px (`h-12` mínimo; el CTA `h-14`). Orden sugerido: pendientes primero, hechos al final.
Textos: «Hoy toca», «Lo hicimos», «Contanos cómo les fue (opcional)», «¡Anotado! Gracias, Laura.», vacío: «Hoy no hay ejercicios. ¡Descansen!».

## 5. /terapeuta (desktop 1440×900) 🔴 ESTRELLA 2
Contenedor `mx-auto max-w-[1440px] px-12`. Header `h-20` wordmark `text-3xl` + **En vivo** a la derecha. Sin sidebar ni menús.
1. `h1.text-4xl.font-bold` «Mis pacientes» + `p.text-lg.text-muted-foreground` «Adherencia de los últimos 7 días · Lic. Carolina Díaz».
2. KPIs `grid grid-cols-2 gap-5` (dos `Card`):
   - Adherencia promedio: `text-6xl font-bold tabular-nums text-adh-*` + «adherencia promedio / últimos 7 días».
   - **En riesgo**: `Card className="border-2 border-risk bg-risk-soft"` con `TriangleAlert size-12 text-risk` + `text-6xl font-bold text-risk` «2» + «pacientes en riesgo / 3 o más días sin registros». (Si es 0: tarjeta blanca y «Nadie en riesgo».)
3. `Card className="p-0"` con shadcn `Table`: columnas Paciente (Avatar con iniciales + nombre `text-base font-semibold` + edad) · Especialidad (badges `h-7 text-sm`) · Adherencia 7 días (cifra `text-3xl font-bold tabular-nums` + barra `h-3`) · Último registro · Estado. Filas `h-[68px]`. **Orden**: en riesgo primero, después menor adherencia. Fila en riesgo: `bg-risk-soft`, primera celda `border-l-4 border-risk`, último registro `font-semibold text-risk`, estado = Badge «En riesgo» grande. Fila sin alerta: `Check` + «Sin alerta» `text-done`. Fila clickeable → `/terapeuta/paciente/[id]` (`<Link>` en el nombre).
Cabe en 1440×900 con 7 pacientes; con más, scroll de página.
Legibilidad en proyector: no bajes de `text-base`; cifras `font-bold`; contraste ≥ 5:1 en todo (ver `contraste.json`).

## 6. /terapeuta/paciente/[id] (🔴 asignar · 🟡 el resto del detalle)
Mismo header y contenedor. Link «← Mis pacientes» (`text-primary`). Cabecera: `Avatar size-16`, `h1.text-4xl` «Mateo Rossi», `text-lg text-muted-foreground` «7 años · CUD vigente · Familia Rossi», a la derecha adherencia `text-6xl text-adh-*`. Grilla `grid grid-cols-[1fr_440px] gap-6`:
- Izq. `Card p-0`: «Ejercicios asignados» + `Table` (Ejercicio · Especialidad badge · Frecuencia «Lun, mié y vie · 10 min» · Cumplido `text-xl font-bold tabular-nums`).
- Der. `Card` «Asignar ejercicio» (🔴): `Label` + `Select` (`SelectTrigger className="h-12 w-full"`) **Especialidad** (Fonoaudiología / Terapia ocupacional / Kinesiología) → **Ejercicio** (de la biblioteca fija, filtrado por especialidad; no se edita) → **Frecuencia** (Todos los días · 3 veces por semana · Lun, mié y vie · 1 vez por semana) → `Button className="h-12 w-full"` «Asignar». Insert en `asignaciones`.

## 7. Datos mínimos (Supabase) — sugerencia
`pacientes(id, nombre, edad, familia_user_id, terapeuta_user_id)` · `ejercicios(id, titulo, especialidad enum('fono','to','kine'), video_url, minutos)` (biblioteca fija, sembrada) · `asignaciones(id, paciente_id, ejercicio_id, frecuencia, dias int[])` · `registros(id, paciente_id, ejercicio_id, nota, foto_url, created_at)`. RLS: la familia solo ve su paciente; la terapeuta solo los suyos. Sembrá con los nombres sintéticos de los mockups (Mateo Rossi, Sofía Benítez, Benjamín Ledesma, Lola Vera, Thiago Quiroga, Emma Salvatierra, Joaquín Peralta) y fechas de registro que dejen a Benjamín y Thiago en riesgo.

## 8. Checklist de demo
🔴 login · 🔴 /familia con «Lo hicimos» que escribe y se ve en vivo en 🔴 /terapeuta (adherencia y «en riesgo» bien grandes) · 🔴 asignar ejercicio · 🟡 foto/nota · 🟡 toast · 🟡 detalle del paciente completo · 🟡 isotipo (ver README) · 🟡 slide WhatsApp (solo imagen, ya hecha).
