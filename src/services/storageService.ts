import { supabase } from '../lib/supabase'

export const STUDENT_IMAGES_BUCKET = 'student-images'
const PUBLIC_URL_MARKER = `/storage/v1/object/public/${STUDENT_IMAGES_BUCKET}/`

/** Extract the Storage object path from a public URL belonging to student-images, or null otherwise. */
export function extractStoragePathFromUrl(imageUrl: string | null | undefined): string | null {
  if (!imageUrl) return null
  const markerIndex = imageUrl.indexOf(PUBLIC_URL_MARKER)
  if (markerIndex === -1) return null

  const rawPath = imageUrl.slice(markerIndex + PUBLIC_URL_MARKER.length).split('?')[0]
  return rawPath ? decodeURIComponent(rawPath) : null
}

/** Upload a compressed student image file to Supabase Storage and return its public URL. */
export async function uploadStudentImage(sid: number, file: File): Promise<string> {
  const randomSuffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  const filePath = `students/${sid}-${Date.now()}-${randomSuffix}.jpg`

  const { error } = await supabase.storage
    .from(STUDENT_IMAGES_BUCKET)
    .upload(filePath, file, {
      contentType: file.type || 'image/jpeg',
      cacheControl: '3600',
      upsert: true,
    })

  if (error) {
    throw new Error(`อัปโหลดรูปภาพไปยัง Supabase Storage ไม่สำเร็จ: ${error.message}`)
  }

  const { data } = supabase.storage.from(STUDENT_IMAGES_BUCKET).getPublicUrl(filePath)
  return data.publicUrl
}

/** Best-effort removal of a student image object from Supabase Storage by its public URL. */
export async function deleteStudentImageByUrl(imageUrl: string | null | undefined): Promise<void> {
  const path = extractStoragePathFromUrl(imageUrl)
  if (!path) return

  await supabase.storage.from(STUDENT_IMAGES_BUCKET).remove([path])
}
