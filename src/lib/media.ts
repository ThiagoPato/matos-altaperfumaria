export const IMAGE_LIMIT = 5 * 1024 * 1024
export const VIDEO_LIMIT = 25 * 1024 * 1024
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const VIDEO_TYPES = ['video/mp4', 'video/webm']

export type ValidatedMedia = { file: File; previewUrl: string; kind: 'image' | 'video' }

export async function validateAndPrepareMedia(file: File): Promise<ValidatedMedia> {
  if (IMAGE_TYPES.includes(file.type)) {
    const prepared = await compressImage(file)
    if (prepared.size > IMAGE_LIMIT) throw new Error('A imagem precisa ter até 5 MB mesmo após a compressão.')
    return { file: prepared, previewUrl: URL.createObjectURL(prepared), kind: 'image' }
  }
  if (VIDEO_TYPES.includes(file.type)) {
    if (file.size > VIDEO_LIMIT) throw new Error('O vídeo ultrapassa o limite de 25 MB.')
    return { file, previewUrl: URL.createObjectURL(file), kind: 'video' }
  }
  throw new Error('Formato não aceito. Envie JPG, PNG, WebP, MP4 ou WebM.')
}

async function compressImage(file: File): Promise<File> {
  if (file.size <= IMAGE_LIMIT && file.type === 'image/webp') return file
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Não foi possível preparar esta imagem.')
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.84))
  if (!blob) throw new Error('Falha ao comprimir a imagem. Tente outro arquivo.')
  const name = file.name.replace(/\.[^.]+$/, '') + '.webp'
  return new File([blob], name, { type: 'image/webp', lastModified: Date.now() })
}
