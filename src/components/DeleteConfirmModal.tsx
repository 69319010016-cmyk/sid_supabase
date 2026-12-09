import { useEffect, useState } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'
import type { Student } from '../services/studentService'

interface DeleteConfirmModalProps {
  student: Student | null
  onClose: () => void
  onConfirm: (sid: number) => Promise<void>
}

/** Confirmation modal displayed before deleting a student record. */
export function DeleteConfirmModal({
  student,
  onClose,
  onConfirm,
}: DeleteConfirmModalProps) {
  const [deleting, setDeleting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!student) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !deleting) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [student, deleting, onClose])

  if (!student) return null

  async function handleConfirm() {
    if (!student) return
    setDeleting(true)
    setErrorMessage(null)
    try {
      await onConfirm(student.sid)
      onClose()
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'ไม่สามารถลบข้อมูลได้')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-confirm-title"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 id="delete-confirm-title" className="text-base font-bold text-slate-900">
              ยืนยันการลบข้อมูล
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              คุณต้องการลบข้อมูลนักเรียน{' '}
              <span className="font-semibold text-slate-900">
                {student.sname || `#${student.sid}`}
              </span>{' '}
              (SID: {student.sid}) ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้
            </p>
          </div>
        </div>

        {errorMessage && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {errorMessage}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={deleting}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{deleting ? 'กำลังลบ...' : 'ยืนยันการลบ'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
