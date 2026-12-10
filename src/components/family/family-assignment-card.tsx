import { useRouter } from '@tanstack/react-router'
import { useServerFn } from '@tanstack/react-start'
import { Check } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'
import { CompletionPhotoLink } from '@/components/completion-photo-link'
import { CompletionPhotoInput, prepareCompletionPhoto } from '@/components/family/completion-photo-input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { createCompletion, type FamilyAssignment } from '@/lib/family.ts'

const disciplines = {
  speech: { label: 'Fonoaudiología', colors: 'bg-fono-soft text-fono', dot: 'bg-fono-solid' },
  ot: { label: 'Terapia ocupacional', colors: 'bg-to-soft text-to', dot: 'bg-to-solid' },
  physio: { label: 'Kinesiología', colors: 'bg-kine-soft text-kine', dot: 'bg-kine-solid' },
} satisfies Record<FamilyAssignment['discipline'], { label: string; colors: string; dot: string }>

const frequencies = {
  daily: 'Todos los días',
  '3x_week': '3 veces por semana',
} satisfies Record<FamilyAssignment['frequency'], string>

const timeFormatter = new Intl.DateTimeFormat('es-AR', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'America/Argentina/Buenos_Aires',
})

export function FamilyAssignmentCard({ assignment }: { assignment: FamilyAssignment }) {
  const { id, title, discipline, frequency, durationMin, videoUrl, description, completion } = assignment
  const badge = disciplines[discipline]

  return (
    <Card className={`gap-4 p-4 shadow-none ${completion ? 'border-success/40 bg-success-soft' : ''}`}>
      <CardHeader className="gap-1.5 p-0">
        <Badge className={`h-6 gap-1.5 px-2.5 text-xs ${badge.colors}`}>
          <span aria-hidden="true" className={`size-2 rounded-full ${badge.dot}`} />
          {badge.label}
        </Badge>
        <h2 className="text-xl leading-tight font-semibold wrap-anywhere">{title}</h2>
        <CardDescription>
          {frequencies[frequency]} · {durationMin} min
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 p-0">
        <ExerciseVideo key={videoUrl} src={videoUrl} title={title} />
        {description && (
          <p className="text-sm whitespace-pre-line text-muted-foreground wrap-anywhere">
            {description}
          </p>
        )}
        {completion ? (
          <>
            <p className="flex items-center gap-2 font-semibold text-done">
              <Check aria-hidden="true" className="size-5 shrink-0" />
              <span>
                Hecho hoy,{' '}
                <time dateTime={completion.createdAt}>
                  {timeFormatter.format(new Date(completion.createdAt))}
                </time>
              </span>
            </p>
            {completion.note && (
              <p className="rounded-lg bg-card p-3 text-sm whitespace-pre-wrap wrap-anywhere">
                {completion.note}
              </p>
            )}
            {completion.photoUrl && <CompletionPhotoLink href={completion.photoUrl} />}
          </>
        ) : (
          <CompletionForm assignmentId={id} title={title} />
        )}
      </CardContent>
    </Card>
  )
}

function ExerciseVideo({ src, title }: { src: string | null; title: string }) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div className="grid aspect-video place-items-center rounded-lg bg-linear-to-br from-secondary to-muted p-4 text-center text-sm text-muted-foreground">
        {failed ? 'No pudimos cargar el video.' : 'Video no disponible.'}
      </div>
    )
  }

  return (
    <video
      aria-label={`Video: ${title}`}
      className="block aspect-video w-full rounded-lg bg-linear-to-br from-secondary to-muted object-contain focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      src={src}
      controls
      playsInline
      preload="metadata"
      onError={() => setFailed(true)}
    />
  )
}

type Submission =
  | { status: 'idle' | 'saving' }
  | { status: 'saved' | 'error'; message: string }

function CompletionForm({ assignmentId, title }: { assignmentId: string; title: string }) {
  const router = useRouter()
  const saveCompletion = useServerFn(createCompletion)
  const noteId = useId()
  const [submission, setSubmission] = useState<Submission>({ status: 'idle' })
  const [photo, setPhoto] = useState<File | null>(null)
  const submitted = useRef(false)
  const locked = submission.status === 'saving' || submission.status === 'saved'
  const noteLabel = 'Contanos cómo les fue (opcional)'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitted.current) return

    submitted.current = true
    setSubmission({ status: 'saving' })

    const data = new FormData(event.currentTarget)
    data.set('assignmentId', assignmentId)

    if (photo) {
      try {
        data.set('photo', await prepareCompletionPhoto(photo))
      } catch {
        submitted.current = false
        setSubmission({ status: 'error', message: 'No pudimos preparar la foto. Probá con una foto más chica.' })
        return
      }
    }

    const fallbackMessage = 'No pudimos guardar el registro. Volvé a intentar.'
    const result = await saveCompletion({ data })
      .catch(() => ({ ok: false as const, message: fallbackMessage, alreadyCompleted: false }))

    if (!result?.ok && !result?.alreadyCompleted) {
      submitted.current = false
      setSubmission({ status: 'error', message: result?.message || fallbackMessage })
      return
    }

    setSubmission({ status: 'saved', message: result.ok ? 'El registro se guardó.' : result.message })
    await router.invalidate({ sync: true }).catch(() => {
      setSubmission({
        status: 'saved',
        message: 'El registro se guardó. Actualizá la página para ver el cambio.',
      })
    })
  }

  return (
    <form aria-label={`Registrar: ${title}`} className="grid gap-3" method="post" encType="multipart/form-data" onSubmit={handleSubmit}>
      <label htmlFor={noteId} className="sr-only">{noteLabel}</label>
      <Textarea
        id={noteId}
        name="note"
        placeholder={noteLabel}
        maxLength={1000}
        readOnly={locked}
        className="min-h-16 rounded-lg bg-card text-base md:text-base"
      />
      <CompletionPhotoInput
        disabled={locked}
        photo={photo}
        onChange={(file, error) => {
          setPhoto(file)
          setSubmission(error ? { status: 'error', message: error } : { status: 'idle' })
        }}
      />
      {submission.status === 'error' && (
        <p role="alert" className="text-sm text-risk">{submission.message}</p>
      )}
      <Button
        type="submit"
        disabled={locked}
        className="h-14 w-full touch-manipulation rounded-lg text-lg font-semibold select-none active:bg-primary-hover"
      >
        {submission.status === 'saving' ? 'Guardando…'
          : submission.status === 'saved' ? 'Guardado'
            : 'Lo hicimos'}
      </Button>
      <p role="status" className={submission.status === 'saved' ? 'text-sm text-done' : 'sr-only'}>
        {submission.status === 'saving' && 'Guardando el registro…'}
        {submission.status === 'saved' && submission.message}
      </p>
    </form>
  )
}
