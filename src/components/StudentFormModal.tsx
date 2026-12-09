import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { ImagePlus, Loader2, Trash2, X } from 'lucide-react'
import type { Student } from '../services/studentService'
import {
  compressImageToFile,
  formatFileSize,
  MAX_IMAGE_BYTES,
} from '../utils/imageCompression'

export interface StudentFormValues {
  sid: number
  sname: string
  phone: string
  imageFile: File | null
  removeImage: boolean
}

interface StudentFormModalProps {
  isOpen: boolean
  editingStudent: Student | null
  onClose: () => void
  onSubmit: (values: StudentFormValues) => Promise<void>
}

const PHONE_PATTERN = /^[0-9+\-\s]{7,20}$/
const SID_NEW_PATTERN = /^\d{10,11}$/

/** Modal dialog for creating/editing a student with manual SID and Supabase Storage image upload. */
export function StudentFormModal({
  isOpen,
  editingStudent,
  onClose,
  onSubmit,
}: StudentFormModalProps) {
  const [sidInput, setSidInput] = useState(editingStudent ? String(editingStudent.sid) : '')
  const [sname, setSname] = useState(editingStudent?.sname ?? '')
  const [phone, setPhone] = useState(editingStudent?.phone ?? '')

  const [imageFile, setImageFile] = useState<File | null>(null)
  const [objectPreviewUrl, setObjectPreviewUrl] = useState<string | null>(null)
  const [removeImage, setRemoveImage] = useState(false)
  const [imageStats, setImageStats] = useState<string | null>(
    editingStudent?.image
      ? editingStudent.image.startsWith('data:')
        ? 'รูปภาพเดิม (Base64 — เปลี่ยนรูปเพื่ออัปโหลดขึ้น Supabase Storage)'
        : 'จัดเก็บบน Supabase Storage แล้ว'
      : null,
  )

  const [compressing, setCompressing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const displayImageSrc = objectPreviewUrl ?? (removeImage ? null : editingStudent?.image ?? null)

  // Revoke temporary object URLs when replaced or when modal unmounts.
  useEffect(() => {
    return () => {
      if (objectPreviewUrl) {
        URL.revokeObjectURL(objectPreviewUrl)
      }
    }
  }, [objectPreviewUrl])

  useEffect(() => {
    if (!isOpen) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !submitting && !compressing) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, submitting, compressing, onClose])

  if (!isOpen) return null

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    setErrorMessage(null)
    setCompressing(true)
    try {
      const result = await compressImageToFile(file, MAX_IMAGE_BYTES)
      setImageFile(result.file)
      setObjectPreviewUrl(result.previewUrl)
      setRemoveImage(false)
      setImageStats(
        `เตรียมอัปโหลด: ${formatFileSize(result.originalBytes)} → ${formatFileSize(result.compressedBytes)} (${result.width}×${result.height}px)`,
      )
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'ไม่สามารถประมวลผลรูปภาพได้')
    } finally {
      setCompressing(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  function handleRemoveImage() {
    setImageFile(null)
    setObjectPreviewUrl(null)
    setRemoveImage(true)
    setImageStats(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)

    const trimmedSid = sidInput.trim()
    const trimmedName = sname.trim()
    const trimmedPhone = phone.trim()

    if (!trimmedSid || !/^\d{1,11}$/.test(trimmedSid)) {
      setErrorMessage('กรุณากรอกรหัสนักเรียนเป็นตัวเลขเท่านั้น (สูงสุด 11 หลัก)')
      return
    }

    const parsedSid = Number(trimmedSid)
    if (!Number.isSafeInteger(parsedSid) || parsedSid <= 0) {
      setErrorMessage('รหัสนักเรียนต้องเป็นตัวเลขที่มากกว่า 0')
      return
    }

    const isUnchangedLegacySid = editingStudent !== null && parsedSid === editingStudent.sid
    if (!isUnchangedLegacySid && !SID_NEW_PATTERN.test(trimmedSid)) {
      setErrorMessage('รหัสนักเรียนควรเป็นตัวเลข 10-11 หลัก (ตัวอย่าง 6931901001)')
      return
    }

    if (!trimmedName) {
      setErrorMessage('กรุณากรอกชื่อ-นามสกุลนักเรียน')
      return
    }

    if (trimmedPhone && !PHONE_PATTERN.test(trimmedPhone)) {
      setErrorMessage('รูปแบบเบอร์โทรศัพท์ไม่ถูกต้อง (ใช้ตัวเลข 7-20 หลัก)')
      return
    }

    if (imageFile && imageFile.size > MAX_IMAGE_BYTES) {
      setErrorMessage('ขนาดไฟล์รูปภาพเกิน 800 KB กรุณาเลือกรูปภาพใหม่')
      return
    }

    setSubmitting(true)
    try {
      await onSubmit({
        sid: parsedSid,
        sname: trimmedName,
        phone: trimmedPhone,
        imageFile,
        removeImage,
      })
      onClose()
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลได้')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-form-title"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 id="student-form-title" className="text-lg font-bold text-slate-900">
              {editingStudent ? 'แก้ไขข้อมูลนักเรียน' : 'เพิ่มนักเรียนใหม่'}
            </h2>
            {editingStudent && (
              <p className="text-xs text-slate-500">รหัสนักเรียน (SID): #{editingStudent.sid}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting || compressing}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {errorMessage && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="student-sid" className="mb-1.5 block text-sm font-medium text-slate-700">
              รหัสนักเรียน (SID) <span className="text-red-500">*</span>
            </label>
            <input
              id="student-sid"
              type="text"
              inputMode="numeric"
              maxLength={11}
              required
              autoFocus
              value={sidInput}
              onChange={(e) => setSidInput(e.target.value.replace(/\D/g, '').slice(0, 11))}
              placeholder="ตัวอย่าง 6931901001 (10-11 หลัก)"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 font-mono text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
            <p className="mt-1 text-xs text-slate-500">
              ระบุตัวเลข 10–11 หลัก (เช่น 6931901001 หรือ 69319010001)
            </p>
          </div>

          <div>
            <label htmlFor="student-sname" className="mb-1.5 block text-sm font-medium text-slate-700">
              ชื่อ-นามสกุล <span className="text-red-500">*</span>
            </label>
            <input
              id="student-sname"
              type="text"
              required
              value={sname}
              onChange={(e) => setSname(e.target.value)}
              placeholder="เช่น นางสาว สมหญิง ใจดี"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label htmlFor="student-phone" className="mb-1.5 block text-sm font-medium text-slate-700">
              เบอร์โทรศัพท์
            </label>
            <input
              id="student-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="เช่น 0812345678"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-slate-700">
              รูปภาพนักเรียน{' '}
              <span className="text-xs font-normal text-slate-500">
                (เก็บใน Supabase Storage · ย่อขนาด ≤ 800 KB)
              </span>
            </span>

            <input
              ref={fileInputRef}
              id="student-image"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={compressing || submitting}
              className="sr-only"
            />

            {displayImageSrc ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center gap-3.5">
                  <img
                    src={displayImageSrc}
                    alt="ตัวอย่างรูปนักเรียน"
                    className="h-20 w-20 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-2">
                    {imageStats && <p className="text-xs text-slate-600">{imageStats}</p>}
                    <div className="flex flex-wrap gap-2">
                      <label
                        htmlFor="student-image"
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                      >
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>เปลี่ยนรูป</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        disabled={compressing || submitting}
                        className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>ลบรูป</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <label
                htmlFor="student-image"
                className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-5 text-center transition hover:border-emerald-400 hover:bg-emerald-50/40"
              >
                {compressing ? (
                  <>
                    <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
                    <span className="text-xs font-medium text-emerald-700">กำลังลดขนาดรูปภาพ...</span>
                  </>
                ) : (
                  <>
                    <ImagePlus className="h-6 w-6 text-slate-400" />
                    <span className="text-sm font-medium text-slate-700">คลิกเพื่อเลือกรูปภาพ</span>
                    <span className="text-xs text-slate-500">
                      รองรับ JPG, PNG, WebP (ลดขนาดไม่เกิน 800 KB และอัปโหลดขึ้น Storage)
                    </span>
                  </>
                )}
              </label>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting || compressing}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting || compressing}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{submitting ? 'กำลังบันทึก...' : editingStudent ? 'บันทึกการแก้ไข' : 'เพิ่มข้อมูล'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
