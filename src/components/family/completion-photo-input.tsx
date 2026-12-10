import { Camera } from 'lucide-react'
import { useId, useRef, type ChangeEvent } from 'react'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const maxPhotoBytes = 3_000_000
const acceptedTypes = ['image/jpeg', 'image/png', 'image/webp']

export async function prepareCompletionPhoto(file: File) {
  if (file.size <= maxPhotoBytes) return file

  const image = await createImageBitmap(file)
  try {
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(scale * image.width))
    canvas.height = Math.max(1, Math.round(scale * image.height))
    const context = canvas.getContext('2d', { alpha: false })
    if (!context) throw new Error('No pudimos preparar la foto.')
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const compressed = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82))
    if (!compressed || compressed.size > maxPhotoBytes) throw new Error('La foto es demasiado grande.')
    return new File([compressed], 'foto.jpg', { type: compressed.type })
  } finally {
    image.close()
  }
}

export function CompletionPhotoInput({
  disabled,
  photo,
  onChange,
}: {
  disabled: boolean
  photo: File | null
  onChange: (photo: File | null, error?: string) => void
}) {
  const inputId = useId()
  const input = useRef<HTMLInputElement>(null)

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    if (!file) return
    if (!acceptedTypes.includes(file.type) || file.size === 0) {
      event.currentTarget.value = ''
      onChange(null, 'Elegí una foto en formato JPG, PNG o WebP.')
      return
    }
    onChange(file)
  }

  function clearPhoto() {
    if (input.current) input.current.value = ''
    onChange(null)
  }

  return (
    <div className="grid gap-2">
      <input
        ref={input}
        id={inputId}
        type="file"
        accept={acceptedTypes.join(',')}
        disabled={disabled}
        onChange={handleChange}
        className="peer sr-only"
      />
      <label
        htmlFor={inputId}
        className={cn(
          buttonVariants({ variant: 'outline' }),
          'h-12 cursor-pointer touch-manipulation rounded-lg border-input bg-card text-base select-none',
          'active:bg-accent peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50',
          'peer-disabled:pointer-events-none peer-disabled:opacity-50',
        )}
      >
        <Camera aria-hidden="true" className="size-5" />
        {photo ? 'Cambiar foto' : 'Agregar foto (opcional)'}
      </label>
      {photo && (
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <p role="status" className="text-sm text-muted-foreground">Foto lista para adjuntar.</p>
          <Button
            type="button"
            variant="ghost"
            className="h-12 touch-manipulation text-primary"
            disabled={disabled}
            onClick={clearPhoto}
          >
            Quitar foto
          </Button>
        </div>
      )}
    </div>
  )
}
