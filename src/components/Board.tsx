import { useRef, useState, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'
import type { Task, TaskStatus, User } from '../types/task'
import { STATUS_LABELS } from '../utils/taskRules'
import { EmptyColumn } from './StateViews'
import { TaskCard } from './TaskCard'

const COLUMNS: { status: TaskStatus; dot: string; count: string }[] = [
  { status: 'todo', dot: 'bg-slate-500', count: 'bg-slate-600 text-white' },
  {
    status: 'in_progress',
    dot: 'bg-amber-500',
    count: 'bg-amber-400 text-heading',
  },
  { status: 'done', dot: 'bg-emerald-600', count: 'bg-emerald-700 text-white' },
]

interface BoardProps {
  tasks: Task[]
  users: User[]
  selectedTaskId: number | null
  onOpenTask: (taskId: number) => void
  onMoveTask: (task: Task) => void
}

export function Board({
  tasks,
  users,
  selectedTaskId,
  onOpenTask,
  onMoveTask,
}: BoardProps) {
  const [activeStatus, setActiveStatus] = useState<TaskStatus>('todo')
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  function handleTabKeyDown(event: KeyboardEvent, index: number) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
    if (!step) return

    const nextIndex = (index + step + COLUMNS.length) % COLUMNS.length
    setActiveStatus(COLUMNS[nextIndex].status)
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
              onClick={() => setActiveStatus(status)}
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
        {COLUMNS.map(({ status, dot, count }) => {
          const columnTasks = tasks.filter((task) => task.status === status)
          return (
            <section
              key={status}
              id={`column-${status}`}
              tabIndex={-1}
              aria-labelledby={`column-${status}-title`}
              className={`max-h-full min-w-0 flex-col md:flex md:rounded-xl md:border md:border-line md:bg-column ${
                status === activeStatus ? 'flex' : 'hidden'
              }`}
            >
              <div className="hidden shrink-0 items-center gap-2 px-4 pt-3 pb-2 md:flex">
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-full ${dot}`}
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
                <EmptyColumn />
              ) : (
                <ul className="min-h-0 space-y-3 overflow-y-auto overscroll-contain p-1 pb-4 md:p-2.5">
                  {columnTasks.map((task) => (
                    <li key={task.id}>
                      <TaskCard
                        task={task}
                        assignee={users.find(({ id }) => id === task.assigneeId)}
                        isSelected={task.id === selectedTaskId}
                        onOpen={() => onOpenTask(task.id)}
                        onMove={() => handleMove(task, columnTasks)}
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
