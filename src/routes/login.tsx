import { Link, createFileRoute } from '@tanstack/react-router'
import { Card, CardDescription, CardHeader } from '@/components/ui/card'

export const Route = createFileRoute('/login')({ component: LoginPage })

function LoginPage() {
  return (
    <main className="mx-auto max-w-sm px-5 py-16">
      <Link to="/" className="block text-center text-4xl font-bold tracking-tight text-primary">
        Ovillo
      </Link>
      <p className="mt-3 text-center text-lg font-medium">
        La terapia no termina en el consultorio.
        <span className="block text-primary">Con Ovillo, sigue en casa.</span>
      </p>
      <Card className="mt-8">
        <CardHeader>
          <h1 className="text-xl font-bold">Ingresar a la demo</h1>
          <CardDescription>El inicio de sesión todavía no está habilitado.</CardDescription>
        </CardHeader>
      </Card>
      <Link to="/" className="mt-6 inline-flex min-h-12 items-center text-primary underline underline-offset-4">
        Volver al inicio
      </Link>
    </main>
  )
}
