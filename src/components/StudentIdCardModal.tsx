import { useEffect } from 'react'
import { GraduationCap, Printer, User, X } from 'lucide-react'
import type { Student } from '../services/studentService'

interface StudentIdCardModalProps {
  student: Student | null
  onClose: () => void
}

/**
 * Preview and print modal for a horizontal ATM-sized (85.6 x 53.98 mm)
 * Rayong Technical College student ID card in navy blue and white.
 */
export function StudentIdCardModal({ student, onClose }: StudentIdCardModalProps) {
  useEffect(() => {
    if (!student) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [student, onClose])

  if (!student) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-card-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 id="print-card-title" className="text-lg font-bold text-slate-900">
              ตัวอย่างบัตรประจำตัวนักเรียน
            </h2>
            <p className="text-xs text-slate-500">
              ขนาดมาตรฐานบัตร ATM (85.6 × 53.98 มม.) · วิทยาลัยเทคนิคระยอง
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Printable ATM Card (85.6mm x 53.98mm ratio) */}
        <div className="my-2 flex justify-center overflow-x-auto py-2">
          <div
            id="student-id-card-print-area"
            className="relative flex w-[430px] max-w-full flex-col justify-between overflow-hidden rounded-2xl border border-[#1E3A8A]/25 bg-white shadow-lg"
            style={{ aspectRatio: '85.6 / 53.98' }}
          >
            {/* Subtle decorative accent */}
            <div
              className="pointer-events-none absolute -right-10 -bottom-10 h-36 w-36 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(29, 78, 216, 0.08) 0%, rgba(255, 255, 255, 0) 70%)',
              }}
            />

            {/* Header (Navy Blue Gradient) */}
            <div
              className="flex items-center justify-between px-4 py-2.5 text-white"
              style={{
                background: 'linear-gradient(135deg, #0A2558 0%, #17469E 100%)',
                borderBottom: '3px solid #93C5FD',
              }}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/40 bg-white/15">
                  <GraduationCap className="h-5 w-5 text-white" />
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="truncate text-sm font-bold tracking-wide text-white">
                    วิทยาลัยเทคนิคระยอง
                  </div>
                  <div className="truncate text-xs text-blue-100/90">
                    บัตรประจำตัวนักเรียน / นักศึกษา
                  </div>
                </div>
              </div>

              <span className="shrink-0 rounded-md border border-white/30 bg-white/15 px-2 py-0.5 text-xs font-semibold tracking-wider text-white">
                STUDENT ID
              </span>
            </div>

            {/* Body (White) */}
            <div className="relative z-10 flex flex-1 items-center gap-4 px-4 py-3 text-slate-900">
              <div className="flex h-[112px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-[#17469E]/30 bg-[#EFF6FF] shadow-xs">
                {student.image ? (
                  <img
                    src={student.image}
                    alt={student.sname ?? `นักเรียน #${student.sid}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1 text-[#1E40AF]/60">
                    <User className="h-9 w-9" />
                    <span className="text-[11px] font-medium">ไม่มีรูป</span>
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <div className="text-xs font-medium text-[#1E40AF]">รหัสนักเรียน</div>
                  <div className="font-mono text-base font-bold tracking-wide text-[#0A2558]">
                    {student.sid}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-[#1E40AF]">ชื่อ-สกุล</div>
                  <div className="truncate text-sm font-bold text-slate-900">
                    {student.sname || '-'}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-[#1E40AF]">เบอร์โทร</div>
                  <div className="font-mono text-xs font-semibold text-slate-700">
                    {student.phone || '-'}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer (Navy Blue) */}
            <div
              className="flex items-center justify-between px-4 py-1.5 text-xs text-white"
              style={{ background: '#0A2558' }}
            >
              <span className="font-medium text-blue-100">RAYONG TECHNICAL COLLEGE</span>
              <span className="font-mono text-blue-200">ID CARD</span>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            ปิด
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0A2558] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#17469E]"
          >
            <Printer className="h-4 w-4" />
            <span>พิมพ์บัตร (ขนาด ATM)</span>
          </button>
        </div>
      </div>
    </div>
  )
}
