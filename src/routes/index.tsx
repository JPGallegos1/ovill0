import { createFileRoute } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'

export const Route = createFileRoute('/')({ component: HomePage })

function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-6 px-5 text-center">
      <img
        src="/isotipo.svg"
        alt="Isotipo de Ovillo"
        width={64}
        height={64}
        className="size-16"
      />
      <h1 className="text-4xl font-bold tracking-tight text-primary">Ovillo</h1>
      <p className="text-base text-muted-foreground">
        Base de diseño lista. La terapia no termina en el consultorio.
      </p>
      <Button className="h-12 px-6 text-base font-semibold">Empezar</Button>
    </main>
  )
}
