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

function decodePart(value: string) {
  const bytes = Buffer.from(value, 'base64url')
  if (bytes.toString('base64url') !== value) throw new Error('Invalid encrypted value.')
  return bytes
}

export function decryptPii(value: string) {
  const [version, encodedIv, encodedTag, ciphertext, extra] = value.split(':')
  if (version !== 'v1' || !encodedIv || !encodedTag || ciphertext === undefined || extra !== undefined) {
    throw new Error('Invalid encrypted value.')
  }

  const iv = decodePart(encodedIv)
  const tag = decodePart(encodedTag)
  if (iv.length !== 12 || tag.length !== 16) {
    throw new Error('Invalid encrypted value.')
  }

  const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), iv, { authTagLength: 16 })
  decipher.setAuthTag(tag)
  return Buffer.concat([decipher.update(decodePart(ciphertext)), decipher.final()]).toString('utf8')
}

export function decryptPatientName(value: string, initials: string): string {
  try {
    const name = decryptPii(value)
    return name.trim() ? name : initials
  } catch {
    return initials
  }
}
