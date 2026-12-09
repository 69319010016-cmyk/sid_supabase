import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { CheckCircle2, Database, GraduationCap, Loader2, LogOut, XCircle } from 'lucide-react'
import { AuthCard } from './components/AuthCard'
import { DeleteConfirmModal } from './components/DeleteConfirmModal'
import { StudentFormModal, type StudentFormValues } from './components/StudentFormModal'
import { StudentTable } from './components/StudentTable'
import { supabase } from './lib/supabase'
import {
  createStudent,
  deleteStudent,
  fetchStudents,
  updateStudent,
  type Student,
} from './services/studentService'

interface BannerState {
  type: 'success' | 'error'
  text: string
}

export function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)

  const [students, setStudents] = useState<Student[]>([])
  const [loadingStudents, setLoadingStudents] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [banner, setBanner] = useState<BannerState | null>(null)

  const [formOpen, setFormOpen] = useState(false)
  const [editingStudent, setEditingStudent] = useState<Student | null>(null)
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null)

  useEffect(() => {
    let active = true

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setAuthReady(true)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      if (!nextSession) {
        setStudents([])
      }
      setAuthReady(true)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const loadStudents = useCallback(async () => {
    setLoadingStudents(true)
    try {
      const rows = await fetchStudents()
      setStudents(rows)
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลนักเรียนได้',
      })
    } finally {
      setLoadingStudents(false)
    }
  }, [])

  useEffect(() => {
    if (!session) return
    let active = true

    fetchStudents()
      .then((rows) => {
        if (!active) return
        setStudents(rows)
      })
      .catch((err) => {
        if (!active) return
        setBanner({
          type: 'error',
          text: err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลนักเรียนได้',
        })
      })

    return () => {
      active = false
    }
  }, [session])

  async function handleFormSubmit(values: StudentFormValues) {
    if (editingStudent) {
      const updated = await updateStudent(editingStudent.sid, {
        sid: values.sid,
        sname: values.sname,
        phone: values.phone,
        imageFile: values.imageFile,
        currentImage: editingStudent.image,
        removeImage: values.removeImage,
      })
      setStudents((prev) =>
        prev
          .map((row) => (row.sid === editingStudent.sid ? updated : row))
          .sort((a, b) => a.sid - b.sid),
      )
      setBanner({ type: 'success', text: `อัปเดตข้อมูล "${updated.sname ?? `#${updated.sid}`}" เรียบร้อยแล้ว` })
      return
    }

    const created = await createStudent({
      sid: values.sid,
      sname: values.sname,
      phone: values.phone,
      imageFile: values.imageFile,
    })
    setStudents((prev) => [...prev, created].sort((a, b) => a.sid - b.sid))
    setBanner({ type: 'success', text: `เพิ่มนักเรียน "${created.sname ?? `#${created.sid}`}" เรียบร้อยแล้ว` })
  }

  async function handleDeleteConfirm(sid: number) {
    const target = students.find((row) => row.sid === sid)
    await deleteStudent(sid, target?.image)
    setStudents((prev) => prev.filter((row) => row.sid !== sid))
    setBanner({ type: 'success', text: `ลบข้อมูลนักเรียน SID #${sid} เรียบร้อยแล้ว` })
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    setBanner(null)
  }

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </div>
    )
  }

  if (!session) {
    return <AuthCard />
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">ระบบจัดการข้อมูลนักเรียน</h1>
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <Database className="h-3.5 w-3.5 text-emerald-600" />
                <span>Supabase: Aphisara · public.student</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-slate-500 sm:inline">{session.user.email}</span>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>ออกจากระบบ</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">จำนวนนักเรียนทั้งหมด</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{students.length} คน</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">สิทธิ์ความปลอดภัย (RLS)</p>
            <p className="mt-1 text-sm font-semibold text-emerald-700">
              เปิดใช้งานแล้ว (Authenticated Access)
            </p>
          </div>
        </div>

        {banner && (
          <div
            className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
              banner.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            <div className="flex items-center gap-2">
              {banner.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{banner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-xs font-medium underline opacity-75 hover:opacity-100"
            >
              ปิด
            </button>
          </div>
        )}

        <StudentTable
          students={students}
          searchQuery={searchQuery}
          loading={loadingStudents}
          onSearchChange={setSearchQuery}
          onRefresh={() => void loadStudents()}
          onAdd={() => {
            setEditingStudent(null)
            setFormOpen(true)
          }}
          onEdit={(student) => {
            setEditingStudent(student)
            setFormOpen(true)
          }}
          onDelete={(student) => setDeletingStudent(student)}
        />
      </main>

      {formOpen && (
        <StudentFormModal
          key={editingStudent?.sid ?? 'new'}
          isOpen={formOpen}
          editingStudent={editingStudent}
          onClose={() => setFormOpen(false)}
          onSubmit={handleFormSubmit}
        />
      )}

      {deletingStudent && (
        <DeleteConfirmModal
          key={deletingStudent.sid}
          student={deletingStudent}
          onClose={() => setDeletingStudent(null)}
          onConfirm={handleDeleteConfirm}
        />
      )}
    </div>
  )
}

export default App
