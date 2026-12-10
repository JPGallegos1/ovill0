import { Link, createFileRoute } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { redirectSignedIn, signIn } from '@/lib/auth'

export const Route = createFileRoute('/login')({
  beforeLoad: () => redirectSignedIn(),
  component: LoginPage,
})

const loginErrors = {
  email: 'Ingresá un correo electrónico válido.',
  password: 'Ingresá tu contraseña.',
  credentials: 'El correo electrónico o la contraseña no coinciden. Revisalos y volvé a intentar.',
  rateLimit: 'Hubo demasiados intentos. Esperá un momento y volvé a intentar.',
  unavailable: 'No pudimos iniciar sesión. Volvé a intentar en un momento.',
  noProfile: 'Tu cuenta todavía no tiene acceso a Ovillo.',
}

const demoAccounts = [
  { label: 'Familia de Tomás', email: 'familia.tomas@ovillo.demo' },
  { label: 'Familia de Martina', email: 'familia.martina@ovillo.demo' },
  { label: 'Terapeuta', email: 'terapeuta@ovillo.demo' },
]

function LoginPage() {
  const submitSignIn = useServerFn(signIn)
  const [error, setError] = useState<keyof typeof loginErrors>()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const emailInvalid = error === 'email' || error === 'credentials'
  const passwordInvalid = error === 'password' || error === 'credentials'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    const data = new FormData(event.currentTarget)
    setError(undefined)
    setIsSubmitting(true)

    try {
      const result = await submitSignIn({ data })
      setError(result?.error)
    } catch {
      setError('unavailable')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="mx-auto max-w-[390px] px-5 py-16">
      <header className="mb-8 text-center">
        <Link
          to="/"
          className="inline-block rounded-sm text-4xl font-bold tracking-tight text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          Ovillo
        </Link>
        <p className="text-lg font-medium">
          La terapia no termina en el consultorio.
          <span className="block text-primary">Con Ovillo, sigue en casa.</span>
        </p>
      </header>

      <Card className="gap-4 py-4 shadow-none">
        <CardHeader className="px-4">
          <h1 className="text-xl font-medium leading-7" id="login-title">
            Ingresar
          </h1>
        </CardHeader>
        <CardContent className="px-4">
          <form
            aria-busy={isSubmitting}
            aria-labelledby="login-title"
            className="space-y-4"
            method="post"
            noValidate
            onSubmit={handleSubmit}
          >
            <div>
              <Label htmlFor="email" className="block leading-5">Correo electrónico</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                required
                aria-invalid={emailInvalid || undefined}
                aria-describedby={emailInvalid ? 'login-error' : undefined}
                className="h-12 rounded-lg bg-card px-2.5 text-base shadow-none md:text-base"
              />
            </div>
            <div>
              <Label htmlFor="password" className="block leading-5">Contraseña</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                aria-invalid={passwordInvalid || undefined}
                aria-describedby={passwordInvalid ? 'login-error' : undefined}
                className="h-12 rounded-lg bg-card px-2.5 text-base shadow-none md:text-base"
              />
            </div>
            {error && (
              <p id="login-error" role="alert" className="text-sm text-destructive">
                {loginErrors[error]}
              </p>
            )}
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-14 w-full rounded-lg text-lg font-semibold"
            >
              {isSubmitting ? 'Ingresando…' : 'Ingresar'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <section className="mt-5 rounded-xl bg-secondary p-4 text-sm text-secondary-foreground">
        <h2 className="mb-2 font-semibold">Usuarios demo</h2>
        <dl>
          {demoAccounts.map(({ label, email }) => (
            <div key={email} className="flex flex-wrap justify-between gap-x-2">
              <dt>{label}</dt>
              <dd className="min-w-0 font-mono wrap-break-word">{email}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  )
}
