import { ArrowRight, Check, CircleCheck, Lock, TriangleAlert, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { Task, TaskStatus, User } from '../types/task'
import {
  STATUS_LABELS,
  canMoveToNextStatus,
  getNextStatus,
  getSubtaskProgress,
  isTaskOverdue,
} from '../utils/taskRules'
import { Avatar, DueDate, OverdueBadge, PriorityBadge } from './TaskCard'

const STATUS_COLORS: Record<TaskStatus, string> = {
  todo: 'bg-slate-600 text-white',
  in_progress: 'bg-amber-400 text-heading',
  done: 'bg-emerald-700 text-white',
}

interface TaskDetailDrawerProps {
  task: Task
  assignee: User | undefined
  isOpen: boolean
  onClose: () => void
  onMove: () => void
  onToggleSubtask: (subtaskId: number) => void
}

export function TaskDetailDrawer({
  task,
  assignee,
  isOpen,
  onClose,
  onMove,
  onToggleSubtask,
}: TaskDetailDrawerProps) {
  const panelRef = useRef<HTMLElement>(null)
  const isDone = task.status === 'done'
  const canEditSubtasks = task.status === 'in_progress'
  const nextStatus = getNextStatus(task.status)
  const moveCheck = canMoveToNextStatus(task)
  const progress = getSubtaskProgress(task)

  // Durum değişince taşıma butonu da değişir; odak panelde tutulur.
  useEffect(() => {
    if (isOpen) panelRef.current?.focus()
  }, [isOpen, task.id, task.status])

  useEffect(() => {
    if (!isOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      // Üstte açık bir form varsa Esc yalnızca formu kapatır.
      const isModalOpen = document.querySelector('dialog[open]') !== null
      if (event.key === 'Escape' && !isModalOpen) onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  return (
    <section
      ref={panelRef}
      role="dialog"
      aria-labelledby="task-detail-title"
      tabIndex={-1}
      className="flex max-h-full flex-col bg-card outline-none max-lg:h-full lg:w-80 lg:rounded-xl lg:border lg:border-line lg:shadow-xl xl:w-96"
    >
      <div className="flex shrink-0 items-start gap-3 border-b border-line p-5">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-primary">
            Görev #{task.id}
          </p>
          <h2
            id="task-detail-title"
            className="mt-1 text-base leading-6 font-bold [overflow-wrap:anywhere]"
          >
            {task.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Detayı kapat"
          className="-mt-2 -mr-2 grid size-10 shrink-0 place-items-center rounded-lg text-muted hover:bg-column"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      {/* Kilitli checkbox'lar odak alamaz; alan yine de klavyeyle kaydırılabilsin. */}
      <div
        role="region"
        aria-label="Görev bilgileri"
        tabIndex={canEditSubtasks && progress.total > 0 ? undefined : 0}
        className="scrollbar-slim min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain py-5 pr-3.5 pl-5 -outline-offset-2"
      >
        <dl className="grid grid-cols-2 gap-4 rounded-xl border border-line bg-page p-4 text-sm [&_dt]:mb-1 [&_dt]:text-xs [&_dt]:font-semibold [&_dt]:text-muted">
          <div>
            <dt>Atanan</dt>
            <dd className="flex items-center gap-2 font-semibold">
              <Avatar user={assignee} />
              {assignee ? `${assignee.name} (${assignee.role})` : 'Atanmamış'}
            </dd>
          </div>
          <div>
            <dt>Öncelik</dt>
            <dd>
              <PriorityBadge priority={task.priority} />
            </dd>
          </div>
          <div>
            <dt>Son Tarih</dt>
            <dd className="flex flex-wrap items-center gap-1.5">
              <DueDate task={task} />
              {isTaskOverdue(task, new Date()) && <OverdueBadge />}
            </dd>
          </div>
          <div>
            <dt>Durum</dt>
            <dd>
              <span
                className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS_COLORS[task.status]}`}
              >
                {STATUS_LABELS[task.status]}
              </span>
            </dd>
          </div>
        </dl>

        <section aria-labelledby="subtasks-title">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 id="subtasks-title" className="text-sm font-bold">
              Alt Görevler
            </h3>
            {progress.total > 0 && (
              <span className="text-xs font-semibold text-muted">
                {progress.completed}/{progress.total} tamamlandı
              </span>
            )}
          </div>

          {task.status === 'todo' && progress.total > 0 && (
            <p className="mb-3 flex gap-2 rounded-lg bg-blue-50 p-3 text-sm text-primary-hover">
              <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Alt görevleri işaretlemek için önce görevi başlatın.
            </p>
          )}

          {progress.total === 0 ? (
            <p className="text-sm text-muted">Bu görevin alt görevi yok.</p>
          ) : (
            <ul className="space-y-2">
              {task.subtasks.map((subtask) => (
                <li key={subtask.id}>
                  <label
                    className={`flex min-h-11 items-center gap-3 rounded-lg border border-line px-3 py-2 text-sm ${
                      canEditSubtasks
                        ? 'cursor-pointer hover:border-primary/50'
                        : 'cursor-not-allowed bg-page'
                    }`}
                  >
                    <span className="relative grid size-5 shrink-0 place-items-center">
                      <input
                        type="checkbox"
                        checked={subtask.isDone}
                        disabled={!canEditSubtasks}
                        onChange={() => onToggleSubtask(subtask.id)}
                        className="peer absolute inset-0 cursor-[inherit] appearance-none rounded-full border-2 border-slate-400 checked:border-primary checked:bg-primary"
                      />
                      <Check
                        className="pointer-events-none relative hidden size-3 stroke-[3] text-white peer-checked:block"
                        aria-hidden="true"
                      />
                    </span>
                    <span
                      className={`min-w-0 flex-1 [overflow-wrap:anywhere] ${
                        subtask.isDone ? 'text-muted line-through' : ''
                      }`}
                    >
                      {subtask.title}
                    </span>
                    {subtask.isDone && (
                      <span
                        aria-hidden="true"
                        className="text-xs font-semibold text-emerald-700"
                      >
                        Tamamlandı
                      </span>
                    )}
                  </label>
                </li>
              ))}
            </ul>
          )}
        </section>

        {!isDone && !moveCheck.allowed && (
          <p
            id="task-detail-warning"
            className="flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800"
          >
            <TriangleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>
              <strong>{moveCheck.reason}.</strong> Tüm alt görevler
              tamamlanmadan bu görev Done sütununa taşınamaz.
            </span>
          </p>
        )}
      </div>

      <div className="shrink-0 border-t border-line p-4">
        {nextStatus ? (
          <button
            type="button"
            disabled={!moveCheck.allowed}
            aria-describedby={
              moveCheck.allowed ? undefined : 'task-detail-warning'
            }
            onClick={(event) => {
              // Çift tıklama görevi iki adım birden taşımasın.
              if (event.detail <= 1) onMove()
            }}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-transparent bg-primary text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:border-line disabled:bg-slate-100 disabled:text-slate-500"
          >
            {STATUS_LABELS[nextStatus]} Sütununa Taşı
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        ) : (
          <p className="flex items-center justify-center gap-2 text-sm font-semibold text-emerald-700">
            <CircleCheck className="size-4" aria-hidden="true" />
            Görev tamamlandı
          </p>
        )}
      </div>
    </section>
  )
}
