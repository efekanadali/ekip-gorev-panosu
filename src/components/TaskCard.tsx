import {
  ArrowRight,
  CircleCheck,
  Clock,
  ListChecks,
  TriangleAlert,
  UserRound,
} from 'lucide-react'
import type { DragEvent } from 'react'
import type { Task, TaskPriority, User } from '../types/task'
import {
  PRIORITY_LABELS,
  canMoveToNextStatus,
  getSubtaskProgress,
  isTaskOverdue,
} from '../utils/taskRules'

const PRIORITY_COLORS: Record<TaskPriority, string> = {
  high: 'bg-red-50 text-red-700',
  medium: 'bg-amber-50 text-amber-800',
  low: 'bg-slate-100 text-slate-600',
}

const AVATAR_COLORS = [
  'bg-slate-600 text-white',
  'bg-primary text-white',
  'bg-emerald-700 text-white',
  'bg-amber-400 text-heading',
]

const BADGE_CLASS =
  'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap'

const dateFormatter = new Intl.DateTimeFormat('tr-TR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

function formatDueDate(dueDate: string): string {
  const [year, month, day] = dueDate.split('-').map(Number)
  return dateFormatter.format(new Date(year, month - 1, day))
}

export function Avatar({ user }: { user: User | undefined }) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
        user
          ? AVATAR_COLORS[user.id % AVATAR_COLORS.length]
          : 'bg-slate-100 text-muted'
      }`}
    >
      {user ? user.name.charAt(0) : <UserRound className="size-3.5" />}
    </span>
  )
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <span className={`${BADGE_CLASS} ${PRIORITY_COLORS[priority]}`}>
      <span className="sr-only">Öncelik: </span>
      {PRIORITY_LABELS[priority]}
    </span>
  )
}

export function OverdueBadge() {
  return (
    <span className={`${BADGE_CLASS} bg-red-600 text-white`}>
      <Clock className="size-3" aria-hidden="true" />
      Gecikti
    </span>
  )
}

export function DueDate({ task }: { task: Task }) {
  if (task.dueDate === null) {
    return <span className="text-muted">Tarih yok</span>
  }

  return (
    <time
      dateTime={task.dueDate}
      className={
        isTaskOverdue(task, new Date())
          ? 'font-semibold text-red-700'
          : 'text-muted'
      }
    >
      {formatDueDate(task.dueDate)}
    </time>
  )
}

interface TaskCardProps {
  task: Task
  assignee: User | undefined
  isSelected: boolean
  isDragging: boolean
  onOpen: () => void
  onMove: () => void
  onDragStart: (event: DragEvent) => void
  onDragEnd: () => void
}

export function TaskCard({
  task,
  assignee,
  isSelected,
  isDragging,
  onOpen,
  onMove,
  onDragStart,
  onDragEnd,
}: TaskCardProps) {
  const isDone = task.status === 'done'
  const isOverdue = isTaskOverdue(task, new Date())
  const isUrl = /^https?:\/\//.test(task.title)
  const progress = getSubtaskProgress(task)
  const moveCheck = canMoveToNextStatus(task)
  const warningId = `task-${task.id}-warning`

  let frameClass = 'border-line shadow-xs hover:border-primary/40 hover:shadow-md'
  if (isSelected) frameClass = 'border-primary shadow-md ring-2 ring-primary/25'
  else if (isOverdue) frameClass = 'border-red-300 shadow-xs hover:border-red-400 hover:shadow-md'

  return (
    // Tıklama kartın tamamında dinlenir; klavyeyle başlık butonundan buraya ulaşır.
    <article
      draggable={!isDone}
      onClick={onOpen}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={`relative cursor-pointer rounded-xl border bg-card p-3.5 transition-[border-color,box-shadow,opacity] duration-200 ease-out xl:p-4 ${frameClass} ${
        isDragging ? 'opacity-50' : ''
      }`}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-auto flex">
          <PriorityBadge priority={task.priority} />
        </span>
        {progress.total > 0 && (
          <span
            className={`${BADGE_CLASS} ${
              progress.completed === progress.total
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-page text-muted'
            }`}
          >
            <ListChecks className="size-3.5" aria-hidden="true" />
            <span className="sr-only">Alt görev ilerlemesi: </span>
            {progress.completed}/{progress.total}
          </span>
        )}
        {isOverdue && <OverdueBadge />}
        {isDone && (
          <span className={`${BADGE_CLASS} bg-emerald-50 text-emerald-700`}>
            <CircleCheck className="size-3" aria-hidden="true" />
            Tamamlandı
          </span>
        )}
      </div>

      <h3 className="mt-3">
        {/* Fareyi karta bırakır: Firefox, buton üzerinden sürüklemeyi başlatmaz. */}
        <button
          type="button"
          id={`task-${task.id}`}
          aria-haspopup="dialog"
          className="pointer-events-none block w-full text-left outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-primary"
        >
          <span
            className={`line-clamp-3 [overflow-wrap:anywhere] ${
              isUrl
                ? 'font-mono text-xs leading-5 text-primary'
                : 'text-sm leading-5 font-semibold'
            }`}
          >
            {task.title}
          </span>
        </button>
      </h3>

      {task.status === 'in_progress' &&
        progress.completed > 0 &&
        progress.completed < progress.total && (
          <div
            aria-hidden="true"
            className="mt-3 h-1 overflow-hidden rounded-full bg-column"
          >
            <div
              className="h-full rounded-full bg-amber-500"
              style={{ width: `${progress.percentage}%` }}
            />
          </div>
        )}

      {!isDone && !moveCheck.allowed && (
        <p
          id={warningId}
          className="mt-3 flex items-center gap-1.5 rounded-md bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800"
        >
          <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" />
          {moveCheck.reason}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <Avatar user={assignee} />
        <span className="mr-auto text-muted">
          {assignee?.name ?? 'Atanmamış'}
        </span>
        <DueDate task={task} />
      </div>

      {!isDone && (
        <div className="mt-3 flex justify-end border-t border-line pt-3">
          <button
            type="button"
            disabled={!moveCheck.allowed}
            aria-describedby={moveCheck.allowed ? undefined : warningId}
            onClick={(event) => {
              event.stopPropagation()
              // Çift tıklama, yukarı kayan bir sonraki kartı da taşımasın.
              if (event.detail <= 1) onMove()
            }}
            className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors max-md:w-full md:h-8 disabled:cursor-not-allowed disabled:border-line disabled:bg-slate-100 disabled:text-slate-500 ${
              task.status === 'todo'
                ? 'border-primary/40 bg-blue-50 text-primary-hover hover:bg-blue-100'
                : 'border-primary bg-primary text-white hover:bg-primary-hover'
            }`}
          >
            {task.status === 'todo' ? 'Başlat' : 'Tamamla'}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </article>
  )
}
