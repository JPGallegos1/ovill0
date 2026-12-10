import { Camera } from 'lucide-react'

export function CompletionPhotoLink({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-12 touch-manipulation items-center gap-2 rounded-lg font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 active:underline"
    >
      <Camera aria-hidden="true" className="size-5" />
      Ver foto <span className="sr-only">(abre en una pestaña nueva)</span>
    </a>
  )
}
