import { useState } from 'react'
import { Pencil, Phone, Plus, Printer, RefreshCw, Search, Trash2, User, Users, X } from 'lucide-react'
import type { Student } from '../services/studentService'
import { StudentIdCardModal } from './StudentIdCardModal'

interface StudentTableProps {
  students: Student[]
  searchQuery: string
  loading: boolean
  onSearchChange: (value: string) => void
  onRefresh: () => void
  onAdd: () => void
  onEdit: (student: Student) => void
  onDelete: (student: Student) => void
}

function formatThaiTimestamp(isoDate: string): string {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return isoDate
  return new Intl.DateTimeFormat('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

/** Searchable student table with Base64 image thumbnails, preview lightbox, and CRUD actions. */
export function StudentTable({
  students,
  searchQuery,
  loading,
  onSearchChange,
  onRefresh,
  onAdd,
  onEdit,
  onDelete,
}: StudentTableProps) {
  const [previewStudent, setPreviewStudent] = useState<Student | null>(null)
  const [printingStudent, setPrintingStudent] = useState<Student | null>(null)

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filteredStudents = normalizedQuery
    ? students.filter((student) => {
        const nameMatch = student.sname?.toLowerCase().includes(normalizedQuery) ?? false
        const phoneMatch = student.phone?.toLowerCase().includes(normalizedQuery) ?? false
        const sidMatch = String(student.sid).includes(normalizedQuery)
        return nameMatch || phoneMatch || sidMatch
      })
    : students

  return (
    <>
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ค้นหาจาก SID, ชื่อ หรือเบอร์โทร..."
              className="w-full rounded-lg border border-slate-300 py-2 pr-3.5 pl-9 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span>รีเฟรช</span>
            </button>

            <button
              type="button"
              onClick={onAdd}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              <span>เพิ่มนักเรียน</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold tracking-wide text-slate-600 uppercase">
                <th className="px-5 py-3.5">SID</th>
                <th className="px-5 py-3.5">รูปภาพ</th>
                <th className="px-5 py-3.5">ชื่อ-นามสกุล</th>
                <th className="px-5 py-3.5">เบอร์โทรศัพท์</th>
                <th className="px-5 py-3.5">วันที่สร้าง</th>
                <th className="px-5 py-3.5 text-right">จัดการ</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading && students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                    กำลังโหลดข้อมูลนักเรียน...
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <div className="flex flex-col items-center gap-2 text-slate-500">
                      <Users className="h-8 w-8 text-slate-300" />
                      <p className="font-medium text-slate-700">
                        {normalizedQuery
                          ? 'ไม่พบข้อมูลที่ตรงกับคำค้นหา'
                          : 'ยังไม่มีข้อมูลนักเรียนในระบบ'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr key={student.sid} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-500">
                      #{student.sid}
                    </td>
                    <td className="px-5 py-3.5">
                      {student.image ? (
                        <button
                          type="button"
                          onClick={() => setPreviewStudent(student)}
                          className="group relative block h-10 w-10 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 transition hover:ring-2 hover:ring-emerald-500/40"
                          title="คลิกเพื่อดูรูปขนาดใหญ่"
                        >
                          <img
                            src={student.image}
                            alt={student.sname ?? `นักเรียน #${student.sid}`}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-100 text-slate-400">
                          <User className="h-4 w-4" />
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {student.sname || <span className="text-slate-400 italic">ไม่ระบุชื่อ</span>}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {student.phone ? (
                        <span className="inline-flex items-center gap-1.5 font-mono text-xs">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {student.phone}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {formatThaiTimestamp(student.created_at)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEdit(student)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>แก้ไข</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(student)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 transition hover:border-red-300 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>ลบ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPrintingStudent(student)}
                          title="พิมพ์บัตรนักเรียน (ขนาด ATM)"
                          aria-label={`พิมพ์บัตรนักเรียน ${student.sname ?? student.sid}`}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0A2558] transition hover:border-blue-300 hover:bg-blue-50"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>พิมพ์</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {previewStudent?.image && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewStudent(null)}
        >
          <div
            className="relative max-w-lg rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-4">
              <p className="text-sm font-semibold text-slate-900">
                {previewStudent.sname || `SID #${previewStudent.sid}`}
              </p>
              <button
                type="button"
                onClick={() => setPreviewStudent(null)}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="ปิดรูปภาพ"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={previewStudent.image}
              alt={previewStudent.sname ?? `นักเรียน #${previewStudent.sid}`}
              className="max-h-[70vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
      <StudentIdCardModal
        student={printingStudent}
        onClose={() => setPrintingStudent(null)}
      />
    </>
  )
}
