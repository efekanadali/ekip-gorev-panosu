import { useRef, useState, type DragEvent, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'
import type { Task, TaskStatus, User } from '../types/task'
import { STATUS_LABELS, canDropOnStatus } from '../utils/taskRules'
import { EmptyColumn } from './StateViews'
import { TaskCard } from './TaskCard'

const COLUMNS: { status: TaskStatus; accent: string; count: string }[] = [
  { status: 'todo', accent: 'bg-slate-500', count: 'bg-slate-600 text-white' },
  {
    status: 'in_progress',
    accent: 'bg-amber-500',
    count: 'bg-amber-400 text-heading',
  },
  { status: 'done', accent: 'bg-emerald-600', count: 'bg-emerald-700 text-white' },
]

// Tek sütunlu dar görünümde sürüklenecek hedef yoktur (Tailwind md sınırı).
const MIN_DRAG_WIDTH = 768

interface BoardProps {
  tasks: Task[]
  users: User[]
  selectedTaskId: number | null
  /** Dar ekranda gösterilen sütun */
  activeStatus: TaskStatus
  isFiltered: boolean
  onActiveStatusChange: (status: TaskStatus) => void
  onOpenTask: (taskId: number) => void
  onMoveTask: (task: Task) => void
  onRejectMove: (reason: string) => void
}

export function Board({
  tasks,
  users,
  selectedTaskId,
  activeStatus,
  isFiltered,
  onActiveStatusChange,
  onOpenTask,
  onMoveTask,
  onRejectMove,
}: BoardProps) {
  const [draggedTask, setDraggedTask] = useState<Task | null>(null)
  const [hoveredStatus, setHoveredStatus] = useState<TaskStatus | null>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  function handleTabKeyDown(event: KeyboardEvent, index: number) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return

    const nextIndex = (index + step + COLUMNS.length) % COLUMNS.length
    onActiveStatusChange(COLUMNS[nextIndex].status)
    tabRefs.current[nextIndex]?.focus()
  }

  /** Taşınan kart sütundan çıkınca klavye odağı kaybolmasın diye komşu karta geçer. */
  function handleMove(task: Task, columnTasks: Task[]) {
    const index = columnTasks.indexOf(task)
    const neighbor = columnTasks[index + 1] ?? columnTasks[index - 1]

    flushSync(() => onMoveTask(task))
    document
      .getElementById(neighbor ? `task-${neighbor.id}` : `column-${task.status}`)
      ?.focus()
  }

  function handleDragStart(event: DragEvent, task: Task) {
    if (window.innerWidth < MIN_DRAG_WIDTH) {
      event.preventDefault()
      return
    }

    event.dataTransfer.effectAllowed = 'move'
    // Firefox veri atanmadan sürüklemeyi başlatmaz.
    event.dataTransfer.setData('text/plain', task.title)
    setDraggedTask(task)
  }

  function endDrag() {
    setDraggedTask(null)
    setHoveredStatus(null)
  }

  function handleDragOver(event: DragEvent, status: TaskStatus) {
    if (!draggedTask) return

    // Geçersiz sütunda da bırakma kabul edilir ki nedeni bildirilebilsin.
    event.preventDefault()
    setHoveredStatus(status)
  }

  function handleDragLeave(event: DragEvent, status: TaskStatus) {
    const isInside = event.currentTarget.contains(event.relatedTarget as Node)
    if (isInside) return

    // Yeni sütuna giriş, eskisinden çıkıştan önce bildirilir; yeni değer silinmesin.
    setHoveredStatus((current) => (current === status ? null : current))
  }

  function handleDrop(event: DragEvent, status: TaskStatus) {
    if (!draggedTask) return

    event.preventDefault()
    endDrag()
    if (status === draggedTask.status) return

    const dropCheck = canDropOnStatus(draggedTask, status)
    if (!dropCheck.allowed) {
      onRejectMove(dropCheck.reason)
      return
    }

    flushSync(() => onMoveTask(draggedTask))
    document
      .getElementById(`task-${draggedTask.id}`)
      ?.scrollIntoView({ block: 'center' })
  }

  function getDropClass(status: TaskStatus): string {
    if (!draggedTask || status === draggedTask.status) return 'md:bg-column'

    const isHovered = status === hoveredStatus
    if (canDropOnStatus(draggedTask, status).allowed) {
      return `md:h-full outline-2 outline-offset-2 outline-dashed outline-primary ${
        isHovered ? 'md:bg-blue-100' : 'md:bg-column'
      }`
    }
    return isHovered
      ? 'md:h-full md:bg-red-50 outline-2 outline-offset-2 outline-dashed outline-red-400'
      : 'md:h-full md:bg-column'
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div
        role="tablist"
        aria-label="Sütunlar"
        className="grid shrink-0 grid-cols-3 gap-1 rounded-xl border border-line bg-column p-1 md:hidden"
      >
        {COLUMNS.map(({ status, count }, index) => {
          const isActive = status === activeStatus
          return (
            <button
              key={status}
              ref={(element) => {
                tabRefs.current[index] = element
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`column-${status}`}
              onClick={() => onActiveStatusChange(status)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={`flex h-10 items-center justify-center gap-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                isActive ? 'bg-card shadow-sm' : 'text-muted'
              }`}
            >
              {STATUS_LABELS[status]}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] leading-4 font-bold ${count}`}
              >
                {tasks.filter((task) => task.status === status).length}
              </span>
            </button>
          )
        })}
      </div>

      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] items-start gap-4 md:grid-cols-3">
        {COLUMNS.map(({ status, accent, count }) => {
          const columnTasks = tasks.filter((task) => task.status === status)
          return (
            <section
              key={status}
              id={`column-${status}`}
              tabIndex={-1}
              aria-labelledby={`column-${status}-title`}
              onDragEnter={(event) => handleDragOver(event, status)}
              onDragOver={(event) => handleDragOver(event, status)}
              onDragLeave={(event) => handleDragLeave(event, status)}
              onDrop={(event) => handleDrop(event, status)}
              className={`max-h-full min-w-0 flex-col md:flex md:overflow-hidden md:rounded-xl md:border md:border-line ${
                status === activeStatus ? 'flex' : 'hidden'
              } ${getDropClass(status)}`}
            >
              <div
                aria-hidden="true"
                className={`h-[3px] shrink-0 max-md:hidden ${accent}`}
              />
              <div className="shrink-0 items-center gap-2 px-4 pt-3 pb-2 max-md:sr-only md:flex">
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${accent}`}
                />
                <h2
                  id={`column-${status}-title`}
                  className="mr-auto text-sm font-bold"
                >
                  {STATUS_LABELS[status]}
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${count}`}
                >
                  {columnTasks.length}
                </span>
              </div>

              {columnTasks.length === 0 ? (
                <EmptyColumn isFiltered={isFiltered} />
              ) : (
                <ul className="min-h-0 scrollbar-slim space-y-3 overflow-y-auto overscroll-contain p-1 pr-0 pb-4 md:p-2.5 md:pr-1">
                  {columnTasks.map((task) => (
                    <li key={task.id}>
                      <TaskCard
                        task={task}
                        assignee={users.find(({ id }) => id === task.assigneeId)}
                        isSelected={task.id === selectedTaskId}
                        isDragging={task.id === draggedTask?.id}
                        onOpen={() => onOpenTask(task.id)}
                        onMove={() => handleMove(task, columnTasks)}
                        onDragStart={(event) => handleDragStart(event, task)}
                        onDragEnd={endDrag}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}
