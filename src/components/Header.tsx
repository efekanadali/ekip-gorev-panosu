import { Plus, SquareKanban } from 'lucide-react'
import type { Ref } from 'react'
import type { User } from '../types/task'
import { Avatar } from './TaskCard'

interface HeaderProps {
  users: User[]
  taskCount: number
  isReady: boolean
  newTaskButtonRef: Ref<HTMLButtonElement>
  onNewTask: () => void
}

export function Header({
  users,
  taskCount,
  isReady,
  newTaskButtonRef,
  onNewTask,
}: HeaderProps) {
  const summary = `${users.length} üye · ${taskCount} görev`

  return (
    <header className="shrink-0 border-b border-line bg-card">
      <div className="h-[3px] bg-linear-to-r from-brand-from via-brand-via to-brand-to" />
      <div className="flex min-h-14 items-center gap-3 px-4 py-2 md:px-6">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-white">
          <SquareKanban className="size-5" aria-hidden="true" />
        </span>

        <div className="flex min-w-0 flex-col md:flex-row md:items-center md:gap-3">
          <h1 className="truncate text-base font-bold md:text-lg">
            Ekip Görev Panosu
          </h1>
          {isReady && (
            <span className="text-xs font-medium whitespace-nowrap text-muted md:rounded-full md:bg-column md:px-3 md:py-1 md:font-semibold">
              {summary}
            </span>
          )}
        </div>

        <p className="hidden border-l border-line pl-3 text-xs text-muted lg:block">
          Intellium Dönem Stajı - Vaka Çalışması
        </p>

        <div className="ml-auto flex shrink-0 items-center gap-4">
          <ul className="hidden -space-x-1.5 md:flex" aria-label="Ekip üyeleri">
            {users.map((user) => (
              <li
                key={user.id}
                title={`${user.name} (${user.role})`}
                className="rounded-full ring-2 ring-card"
              >
                <Avatar user={user} />
                <span className="sr-only">{user.name}</span>
              </li>
            ))}
          </ul>

          <button
            ref={newTaskButtonRef}
            type="button"
            disabled={!isReady}
            aria-haspopup="dialog"
            aria-label="Yeni Görev"
            onClick={onNewTask}
            className="flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60 md:px-4"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>
              Yeni<span className="max-md:hidden"> Görev</span>
            </span>
          </button>
        </div>
      </div>
    </header>
  )
}
