import { CircleAlert, X } from 'lucide-react'
import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import type { NewTask, TaskPriority, User } from '../types/task'
import { PRIORITY_LABELS, toDateKey } from '../utils/taskRules'

const MIN_TITLE_LENGTH = 3

const LABEL_CLASS = 'mb-1.5 block text-sm font-semibold'
const FIELD_CLASS =
  'h-11 w-full rounded-lg border border-line bg-card px-3 text-base hover:border-primary/40 aria-invalid:border-red-600 md:text-sm'

interface FormErrors {
  title?: string
  dueDate?: string
}

function validateTitle(title: string): string | undefined {
  if (title === '') return 'Başlık zorunludur.'
  if (title.length < MIN_TITLE_LENGTH) {
    return `Başlık en az ${MIN_TITLE_LENGTH} karakter olmalıdır.`
  }
}

function validateDueDate(input: HTMLInputElement): string | undefined {
  if (input.value !== '' && input.value < toDateKey(new Date())) {
    return 'Son tarih bugünden önce olamaz.'
  }
  // Yarım bırakılan tarih boş değer döner; yalnızca validity ile ayırt edilir.
  if (!input.validity.valid) {
    return 'Geçerli bir tarih girin (gün, ay ve yıl).'
  }
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null

  return (
    <p
      id={id}
      className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700"
    >
      <CircleAlert className="size-3.5 shrink-0" aria-hidden="true" />
      {message}
    </p>
  )
}

interface TaskFormModalProps {
  users: User[]
  onClose: () => void
  onSubmit: (task: NewTask) => void
}

export function TaskFormModal({
  users,
  onClose,
  onSubmit,
}: TaskFormModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const dueDateRef = useRef<HTMLInputElement>(null)
  const [errors, setErrors] = useState<FormErrors>({})

  // showModal odağı pencerede tutar, arka planı kilitler ve Esc'i yönetir.
  useEffect(() => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal()
    titleRef.current?.focus()
  }, [])

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()

    const data = new FormData(event.currentTarget)
    const title = String(data.get('title')).trim()
    const assigneeId = String(data.get('assigneeId'))
    const nextErrors: FormErrors = {
      title: validateTitle(title),
      dueDate: dueDateRef.current
        ? validateDueDate(dueDateRef.current)
        : undefined,
    }

    setErrors(nextErrors)
    if (nextErrors.title) {
      titleRef.current?.focus()
      return
    }
    if (nextErrors.dueDate) {
      dueDateRef.current?.focus()
      return
    }

    onSubmit({
      title,
      assigneeId: assigneeId === '' ? null : Number(assigneeId),
      priority: data.get('priority') as TaskPriority,
      dueDate: String(data.get('dueDate')) || null,
    })
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="task-form-title"
      onClose={onClose}
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-xl border border-line bg-card text-heading shadow-xl backdrop:bg-heading/40"
    >
      <div className="flex items-center justify-between border-b border-line py-3 pr-3 pl-5">
        <h2 id="task-form-title" className="text-base font-bold">
          Yeni Görev
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Formu kapat"
          className="grid size-10 place-items-center rounded-lg text-muted hover:bg-column"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      <form noValidate onSubmit={handleSubmit} className="space-y-4 p-5">
        <div>
          <label htmlFor="new-task-title" className={LABEL_CLASS}>
            Başlık <span className="text-red-700">*</span>
          </label>
          <input
            ref={titleRef}
            id="new-task-title"
            name="title"
            type="text"
            autoComplete="off"
            required
            aria-invalid={errors.title !== undefined}
            aria-describedby={errors.title && 'new-task-title-error'}
            onChange={() => setErrors({ ...errors, title: undefined })}
            className={FIELD_CLASS}
          />
          <FieldError id="new-task-title-error" message={errors.title} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="new-task-assignee" className={LABEL_CLASS}>
              Atanan Kişi
            </label>
            <select
              id="new-task-assignee"
              name="assigneeId"
              className={FIELD_CLASS}
            >
              <option value="">Atanmamış</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="new-task-priority" className={LABEL_CLASS}>
              Öncelik <span className="text-red-700">*</span>
            </label>
            <select
              id="new-task-priority"
              name="priority"
              required
              defaultValue="medium"
              className={FIELD_CLASS}
            >
              {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="new-task-due-date" className={LABEL_CLASS}>
            Son Tarih{' '}
            <span className="font-normal text-muted">(isteğe bağlı)</span>
          </label>
          <input
            ref={dueDateRef}
            id="new-task-due-date"
            name="dueDate"
            type="date"
            min={toDateKey(new Date())}
            max="9999-12-31"
            aria-invalid={errors.dueDate !== undefined}
            aria-describedby={errors.dueDate && 'new-task-due-date-error'}
            onChange={() => setErrors({ ...errors, dueDate: undefined })}
            className={FIELD_CLASS}
          />
          <FieldError id="new-task-due-date-error" message={errors.dueDate} />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-line px-4 text-sm font-semibold hover:bg-page"
          >
            Vazgeç
          </button>
          <button
            type="submit"
            className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            Görevi Ekle
          </button>
        </div>
      </form>
    </dialog>
  )
}
