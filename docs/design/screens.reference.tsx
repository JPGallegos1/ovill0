import { Check, Play, TriangleAlert, Camera } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

type Esp = "fono" | "to" | "kine"
const ESP: Record<Esp, { label: string; cls: string; dot: string }> = {
  fono: { label: "Fonoaudiología", cls: "bg-fono-soft text-fono", dot: "bg-fono-solid" },
  to: { label: "Terapia ocupacional", cls: "bg-to-soft text-to", dot: "bg-to-solid" },
  kine: { label: "Kinesiología", cls: "bg-kine-soft text-kine", dot: "bg-kine-solid" },
}
export function EspBadge({ e, big }: { e: Esp; big?: boolean }) {
  return (
    <Badge className={`${ESP[e].cls} ${big ? "h-7 px-3 text-sm" : "h-6 px-2.5 text-xs"} gap-1.5`}>
      <span className={`size-2 rounded-full ${ESP[e].dot}`} />{ESP[e].label}
    </Badge>
  )
}
export function Wordmark({ className = "" }: { className?: string }) {
  return <span className={`text-2xl font-bold tracking-tight text-primary ${className}`}>Ovillo</span>
}
const adh = (n: number) => (n >= 80 ? "high" : n >= 50 ? "mid" : "low")
const ADH = {
  high: { txt: "text-adh-high", bar: "bg-adh-high", lab: "Muy bien" },
  mid: { txt: "text-adh-mid", bar: "bg-adh-mid", lab: "Regular" },
  low: { txt: "text-adh-low", bar: "bg-adh-low", lab: "Baja" },
}

/* ---------------- /familia (mobile) ---------------- */
const EJ = [
  { e: "fono" as Esp, t: "Soplar burbujas", f: "Todos los días · 5 min", hecho: "Hecho hoy, 09:40", nota: "Se rió mucho y sopló tres veces seguidas." },
  { e: "kine" as Esp, t: "Equilibrio en un pie", f: "Lun, mié y vie · 10 min", hecho: null, nota: null },
  { e: "to" as Esp, t: "Abrochar botones grandes", f: "Todos los días · 5 min", hecho: null, nota: null },
]
function Video() {
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-gradient-to-br from-secondary to-muted">
      <div className="absolute inset-0 grid place-items-center">
        <span className="grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow"><Play className="size-6 translate-x-0.5 fill-current" /></span>
      </div>
      <span className="absolute bottom-2 right-2 rounded-md bg-card px-2 py-0.5 text-xs font-medium">0:25</span>
    </div>
  )
}
export function Familia() {
  const hechos = EJ.filter((x) => x.hecho).length
  return (
    <div className="mx-auto min-h-screen w-[390px] bg-background">
      <header className="flex h-16 items-center justify-between px-5"><Wordmark /><span className="text-sm text-muted-foreground">Familia Rossi</span></header>
      <main className="space-y-5 px-5 pb-10">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Hoy toca</h1>
          <p className="text-base text-muted-foreground">Mateo · jueves 10 de diciembre</p>
        </div>
        <div className="flex items-center gap-3 rounded-xl bg-card p-4">
          <span className="text-4xl font-bold tabular-nums text-success">{hechos}/{EJ.length}</span>
          <div className="flex-1 space-y-1.5">
            <p className="text-sm font-medium">ejercicios hechos hoy</p>
            <div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-success" style={{ width: `${(hechos / EJ.length) * 100}%` }} /></div>
          </div>
        </div>
        {EJ.map((x) => (
          <Card key={x.t} className={x.hecho ? "bg-success-soft ring-1 ring-success/40" : ""}>
            <CardHeader>
              <EspBadge e={x.e} />
              <CardTitle className="text-xl font-semibold">{x.t}</CardTitle>
              <CardDescription className="text-sm">{x.f}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Video />
              {x.hecho ? (
                <>
                  <p className="flex items-center gap-2 text-base font-semibold text-done"><Check className="size-5" />{x.hecho}</p>
                  <p className="rounded-lg bg-card p-3 text-sm">“{x.nota}”</p>
                </>
              ) : (
                <>
                  <Textarea placeholder="Contanos cómo les fue (opcional)" className="min-h-16 bg-card text-base" />
                  <Button variant="outline" className="h-12 w-full gap-2 text-base"><Camera className="size-5" />Agregar foto (opcional)</Button>
                  <Button className="h-14 w-full text-lg font-semibold">Lo hicimos</Button>
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </main>
    </div>
  )
}

/* ---------------- /terapeuta (desktop) ---------------- */
const PAC = [
  { n: "Mateo Rossi", ed: 7, e: ["fono", "kine"] as Esp[], a: 86, s: 0, u: "Hoy 09:40" },
  { n: "Sofía Benítez", ed: 5, e: ["to"] as Esp[], a: 71, s: 1, u: "Ayer 18:15" },
  { n: "Benjamín Ledesma", ed: 9, e: ["kine"] as Esp[], a: 29, s: 4, u: "Hace 4 días" },
  { n: "Lola Vera", ed: 6, e: ["fono", "to"] as Esp[], a: 100, s: 0, u: "Hoy 08:55" },
  { n: "Thiago Quiroga", ed: 8, e: ["to"] as Esp[], a: 43, s: 3, u: "Hace 3 días" },
  { n: "Emma Salvatierra", ed: 4, e: ["fono"] as Esp[], a: 93, s: 0, u: "Hoy 10:12" },
  { n: "Joaquín Peralta", ed: 10, e: ["kine", "to"] as Esp[], a: 57, s: 2, u: "Hace 2 días" },
]
export function RiskBadge({ big }: { big?: boolean }) {
  return (
    <Badge className={`border-2 border-risk bg-risk-soft font-bold text-risk ${big ? "h-9 px-3.5 text-base" : "h-7 px-3 text-sm"} gap-1.5 [&>svg]:size-4!`}>
      <TriangleAlert />En riesgo
    </Badge>
  )
}
export function LiveDot() {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-success-soft px-4 py-2 text-lg font-semibold text-success">
      <span className="relative flex size-3"><span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" /><span className="relative inline-flex size-3 rounded-full bg-success" /></span>
      En vivo
    </span>
  )
}
export function Terapeuta() {
  const riesgo = PAC.filter((p) => p.s >= 3).length
  const prom = Math.round(PAC.reduce((s, p) => s + p.a, 0) / PAC.length)
  return (
    <div className="mx-auto min-h-screen w-[1440px] bg-background">
      <header className="flex h-20 items-center justify-between px-12"><Wordmark className="text-3xl" /><LiveDot /></header>
      <main className="space-y-6 px-12 pb-10">
        <div className="flex items-end justify-between">
          <div><h1 className="text-4xl font-bold tracking-tight">Mis pacientes</h1><p className="mt-1 text-lg text-muted-foreground">Adherencia de los últimos 7 días · Lic. Carolina Díaz</p></div>
        </div>
        <div className="grid grid-cols-2 gap-5">
          <Card><CardContent className="flex items-center gap-5"><span className={`text-6xl font-bold tabular-nums ${ADH[adh(prom)].txt}`}>{prom}%</span><span className="text-lg font-medium">adherencia promedio<br /><span className="text-muted-foreground">últimos 7 días</span></span></CardContent></Card>
          <Card className="border-2 border-risk bg-risk-soft"><CardContent className="flex items-center gap-5"><TriangleAlert className="size-12 text-risk" /><span className="text-6xl font-bold tabular-nums text-risk">{riesgo}</span><span className="text-lg font-semibold text-risk">pacientes en riesgo<br /><span className="font-medium">3 o más días sin registros</span></span></CardContent></Card>
        </div>
        <Card className="p-0">
          <Table>
            <TableHeader><TableRow className="h-14"><TableHead className="pl-6 text-base">Paciente</TableHead><TableHead className="text-base">Especialidad</TableHead><TableHead className="w-[340px] text-base">Adherencia 7 días</TableHead><TableHead className="text-base">Último registro</TableHead><TableHead className="pr-6 text-base">Estado</TableHead></TableRow></TableHeader>
            <TableBody>
              {[...PAC].sort((a, b) => b.s - a.s || a.a - b.a).map((p) => {
                const k = adh(p.a), riesgo = p.s >= 3
                return (
                  <TableRow key={p.n} className={`h-[68px] ${riesgo ? "bg-risk-soft" : ""}`}>
                    <TableCell className={`pl-6 ${riesgo ? "border-l-4 border-risk" : ""}`}>
                      <div className="flex items-center gap-3"><Avatar className="size-9"><AvatarFallback className="bg-secondary text-sm font-semibold text-secondary-foreground">{p.n.split(" ").map((w) => w[0]).join("")}</AvatarFallback></Avatar>
                        <div><div className="text-base font-semibold">{p.n}</div><div className="text-sm text-muted-foreground">{p.ed} años</div></div></div>
                    </TableCell>
                    <TableCell><div className="flex flex-wrap gap-1.5">{p.e.map((e) => <EspBadge key={e} e={e} big />)}</div></TableCell>
                    <TableCell>
                      <div className="flex items-center gap-4">
                        <span className={`w-20 text-3xl font-bold tabular-nums ${ADH[k].txt}`}>{p.a}%</span>
                        <div className="h-3 flex-1 rounded-full bg-muted"><div className={`h-3 rounded-full ${ADH[k].bar}`} style={{ width: `${p.a}%` }} /></div>
                      </div>
                    </TableCell>
                    <TableCell className={`text-base ${riesgo ? "font-semibold text-risk" : ""}`}>{p.u}</TableCell>
                    <TableCell className="pr-6">{riesgo ? <RiskBadge big /> : <span className="inline-flex items-center gap-1.5 text-base font-medium text-done"><Check className="size-4" />Sin alerta</span>}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Card>
      </main>
    </div>
  )
}


/* ---------------- /login ---------------- */
export function Login() {
  return (
    <div className="mx-auto min-h-screen w-[390px] bg-background px-5 pt-16">
      <div className="mb-8 space-y-2 text-center"><Wordmark className="text-4xl" /><p className="text-lg font-medium">La terapia no termina en el consultorio.<br /><span className="text-primary">Con Ovillo, sigue en casa.</span></p></div>
      <Card>
        <CardHeader><CardTitle className="text-xl">Ingresar</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5"><label className="text-sm font-medium">Correo electrónico</label><Input className="h-12 bg-card text-base" defaultValue="mama@ovillo.demo" /></div>
          <div className="space-y-1.5"><label className="text-sm font-medium">Contraseña</label><Input type="password" className="h-12 bg-card text-base" defaultValue="ovillo-demo" /></div>
          <Button className="h-14 w-full text-lg font-semibold">Ingresar</Button>
        </CardContent>
      </Card>
      <div className="mt-5 rounded-xl bg-secondary p-4 text-sm text-secondary-foreground">
        <p className="mb-2 font-semibold">Usuarios demo</p>
        <p className="flex justify-between"><span>Familia</span><span className="font-mono">mama@ovillo.demo</span></p>
        <p className="flex justify-between"><span>Terapeuta</span><span className="font-mono">carolina@ovillo.demo</span></p>
        <p className="mt-2 text-muted-foreground">Contraseña para ambos: <span className="font-mono">ovillo-demo</span></p>
      </div>
    </div>
  )
}

/* ---------------- /terapeuta/paciente/[id] ---------------- */
const ASIG = [
  { e: "fono" as Esp, t: "Soplar burbujas", f: "Todos los días", m: "5 min", r: "100%" },
  { e: "kine" as Esp, t: "Equilibrio en un pie", f: "Lun, mié y vie", m: "10 min", r: "67%" },
]
function Campo({ l, v }: { l: string; v: string }) {
  return <div className="space-y-1.5"><label className="text-base font-medium">{l}</label><div className="flex h-12 items-center justify-between rounded-lg border border-input bg-card px-3 text-base">{v}<span className="text-muted-foreground">⌄</span></div></div>
}
export function Paciente() {
  return (
    <div className="mx-auto min-h-screen w-[1440px] bg-background">
      <header className="flex h-20 items-center justify-between px-12"><Wordmark className="text-3xl" /><LiveDot /></header>
      <main className="space-y-6 px-12 pb-10">
        <p className="text-base font-medium text-primary">← Mis pacientes</p>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-5">
            <Avatar className="size-16"><AvatarFallback className="bg-secondary text-xl font-semibold text-secondary-foreground">MR</AvatarFallback></Avatar>
            <div><h1 className="text-4xl font-bold tracking-tight">Mateo Rossi</h1><p className="mt-1 text-lg text-muted-foreground">7 años · CUD vigente · Familia Rossi</p></div>
          </div>
          <div className="flex items-center gap-4"><span className="text-6xl font-bold tabular-nums text-adh-high">86%</span><span className="text-lg font-medium">adherencia<br /><span className="text-muted-foreground">últimos 7 días</span></span></div>
        </div>
        <div className="grid grid-cols-[1fr_440px] gap-6">
          <Card className="p-0">
            <CardHeader className="px-6 pt-6"><CardTitle className="text-2xl">Ejercicios asignados</CardTitle></CardHeader>
            <Table>
              <TableHeader><TableRow className="h-12"><TableHead className="pl-6 text-base">Ejercicio</TableHead><TableHead className="text-base">Especialidad</TableHead><TableHead className="text-base">Frecuencia</TableHead><TableHead className="pr-6 text-base">Cumplido</TableHead></TableRow></TableHeader>
              <TableBody>{ASIG.map((a) => (
                <TableRow key={a.t} className="h-[68px]"><TableCell className="pl-6 text-base font-semibold">{a.t}</TableCell><TableCell><EspBadge e={a.e} big /></TableCell><TableCell className="text-base">{a.f} · {a.m}</TableCell><TableCell className="pr-6 text-xl font-bold tabular-nums">{a.r}</TableCell></TableRow>
              ))}</TableBody>
            </Table>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-2xl">Asignar ejercicio</CardTitle><CardDescription className="text-base">Elegí uno de la biblioteca.</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              <Campo l="Especialidad" v="Terapia ocupacional" />
              <Campo l="Ejercicio" v="Abrochar botones grandes" />
              <Campo l="Frecuencia" v="Todos los días" />
              <Button className="h-12 w-full text-base font-semibold">Asignar</Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}

/* ---------------- slide WhatsApp (pitch) ---------------- */
function Burbuja({ yo, children, h }: { yo?: boolean; children: React.ReactNode; h: string }) {
  return (
    <div className={`flex ${yo ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[620px] rounded-2xl px-6 py-4 text-[32px] leading-snug shadow-sm ${yo ? "rounded-br-sm bg-success-soft" : "rounded-bl-sm bg-card"}`}>
        {children}<span className="ml-4 inline-block translate-y-1 text-lg text-muted-foreground">{h}{yo && " ✓✓"}</span>
      </div>
    </div>
  )
}
export function Whatsapp() {
  return (
    <div className="flex h-[1080px] w-[1920px] items-center gap-24 bg-background px-32">
      <div className="flex-1 space-y-8">
        <Wordmark className="text-6xl" />
        <h1 className="text-7xl font-bold leading-[1.05] tracking-tight">La terapia no termina en el consultorio.</h1>
        <p className="text-6xl font-bold leading-tight text-primary">Con Ovillo, sigue en casa.</p>
        <p className="max-w-[720px] text-3xl text-muted-foreground">Un recordatorio a la hora justa y una respuesta de una palabra. El resto lo ve la terapeuta en su panel.</p>
      </div>
      <div className="w-[820px] overflow-hidden rounded-[48px] border-8 border-foreground bg-muted shadow-xl">
        <div className="flex items-center gap-4 bg-primary px-6 py-5 text-primary-foreground"><span className="grid size-14 place-items-center rounded-full bg-card text-2xl font-bold text-primary">O</span><div><div className="text-3xl font-semibold">Ovillo</div><div className="text-lg opacity-90">cuenta de recordatorios</div></div></div>
        <div className="min-h-[640px] space-y-6 p-8 pb-10">
          <p className="mx-auto w-fit rounded-lg bg-card px-4 py-1 text-lg text-muted-foreground">Hoy</p>
          <Burbuja h="18:30">Hola, Laura. Hoy toca <b>soplar burbujas</b> con Mateo (5 min). Acá está el video corto.</Burbuja>
          <Burbuja yo h="18:42">listo</Burbuja>
          <Burbuja h="18:42">¡Genial! Lo anotamos. Mateo lleva 6 días seguidos.</Burbuja>
        </div>
      </div>
      <p className="absolute bottom-6 right-10 text-lg text-muted-foreground">Simulación para el pitch · datos sintéticos</p>
    </div>
  )
}
