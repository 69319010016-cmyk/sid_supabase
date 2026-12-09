import { supabase } from '../lib/supabase'
import type { Tables } from '../types/database.types'
import { deleteStudentImageByUrl, uploadStudentImage } from './storageService'

export type Student = Tables<'student'>

export interface CreateStudentInput {
  sid: number
  sname: string
  phone: string
  imageFile: File | null
}

export interface UpdateStudentInput {
  sid: number
  sname: string
  phone: string
  imageFile: File | null
  currentImage: string | null
  removeImage: boolean
}

const STUDENT_COLUMNS = 'sid, sname, phone, image, created_at'

function formatSupabaseError(error: { code?: string; message: string }, sid?: number): Error {
  if (error.code === '23505') {
    return new Error(`รหัสนักเรียน ${sid ?? ''} มีอยู่ในระบบแล้ว กรุณาใช้รหัสอื่น`.trim())
  }
  if (error.code === '23514') {
    return new Error('รหัสนักเรียนต้องเป็นตัวเลขจำนวนเต็มบวกไม่เกิน 11 หลัก')
  }
  return new Error(error.message)
}

/** Fetch all students ordered by ascending student ID. */
export async function fetchStudents(): Promise<Student[]> {
  const { data, error } = await supabase
    .from('student')
    .select(STUDENT_COLUMNS)
    .order('sid', { ascending: true })

  if (error) {
    throw formatSupabaseError(error)
  }

  return data ?? []
}

/** Upload an optional photo to Supabase Storage and insert a new student row. */
export async function createStudent(input: CreateStudentInput): Promise<Student> {
  let uploadedUrl: string | null = null

  if (input.imageFile) {
    uploadedUrl = await uploadStudentImage(input.sid, input.imageFile)
  }

  const { data, error } = await supabase
    .from('student')
    .insert({
      sid: input.sid,
      sname: input.sname.trim() || null,
      phone: input.phone.trim() || null,
      image: uploadedUrl,
    })
    .select(STUDENT_COLUMNS)
    .single()

  if (error) {
    if (uploadedUrl) {
      await deleteStudentImageByUrl(uploadedUrl)
    }
    throw formatSupabaseError(error, input.sid)
  }

  return data
}

/** Update a student row, handling Supabase Storage image upload, replacement, or removal. */
export async function updateStudent(
  originalSid: number,
  input: UpdateStudentInput,
): Promise<Student> {
  let newlyUploadedUrl: string | null = null

  if (input.imageFile) {
    newlyUploadedUrl = await uploadStudentImage(input.sid, input.imageFile)
  }

  const nextImage = newlyUploadedUrl ?? (input.removeImage ? null : input.currentImage)

  const { data, error } = await supabase
    .from('student')
    .update({
      sid: input.sid,
      sname: input.sname.trim() || null,
      phone: input.phone.trim() || null,
      image: nextImage,
    })
    .eq('sid', originalSid)
    .select(STUDENT_COLUMNS)
    .single()

  if (error) {
    if (newlyUploadedUrl) {
      await deleteStudentImageByUrl(newlyUploadedUrl)
    }
    throw formatSupabaseError(error, input.sid)
  }

  if ((newlyUploadedUrl || input.removeImage) && input.currentImage) {
    await deleteStudentImageByUrl(input.currentImage)
  }

  return data
}

/** Delete a student row and clean up its associated Supabase Storage image if present. */
export async function deleteStudent(sid: number, imageUrl?: string | null): Promise<void> {
  const { error } = await supabase.from('student').delete().eq('sid', sid)

  if (error) {
    throw formatSupabaseError(error, sid)
  }

  if (imageUrl) {
    await deleteStudentImageByUrl(imageUrl)
  }
}
