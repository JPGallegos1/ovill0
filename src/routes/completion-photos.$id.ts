import { createFileRoute } from '@tanstack/react-router'
import { downloadCompletionPhoto } from '../lib/completion-photos.server'

export const Route = createFileRoute('/completion-photos/$id')({
  server: {
    handlers: {
      GET: ({ params }) => downloadCompletionPhoto(params.id),
    },
  },
})
