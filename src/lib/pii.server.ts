import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

function encryptionKey() {
  const key = Buffer.from(process.env.PII_ENCRYPTION_KEY ?? '', 'base64')
  if (key.length !== 32) {
    throw new Error('PII_ENCRYPTION_KEY must contain a 32-byte base64 key.')
  }
  return key
}

export function encryptPii(value: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv)
  const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()])
  return ['v1', ...[iv, cipher.getAuthTag(), ciphertext].map((part) => part.toString('base64url'))].join(':')
}

export function decryptPii(value: string) {
  const [version, iv, tag, ciphertext, extra] = value.split(':')
  if (version !== 'v1' || !iv || !tag || ciphertext === undefined || extra !== undefined) {
    throw new Error('Invalid encrypted value.')
  }

  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(iv, 'base64url'))
  decipher.setAuthTag(Buffer.from(tag, 'base64url'))
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64url')), decipher.final()]).toString('utf8')
}
