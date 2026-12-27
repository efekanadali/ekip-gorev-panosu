import { ChevronDown, Search, SlidersHorizontal } from 'lucide-react'
import {
  useState,
  type ChangeEvent,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from 'react'
import type { TaskPriority, User } from '../types/task'
import { PRIORITY_LABELS, type TaskFilters } from '../utils/taskRules'

const ALL = 'all'
const UNASSIGNED = 'unassigned'

interface FilterSelectProps {
  label: string
  value: string
  onChange: (value: string) => void
  children: ReactNode
}

function FilterSelect({ label, value, onChange, children }: FilterSelectProps) {
  return (
    <label className="relative flex h-10 min-w-0 items-center rounded-lg border border-line bg-card pl-3 text-sm outline-offset-2 outline-primary hover:border-primary/40 has-focus-visible:outline-2 md:h-9 md:text-xs">
      <span className="shrink-0 text-muted">{label}:</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-full min-w-0 flex-1 cursor-pointer appearance-none bg-transparent pr-8 pl-1.5 font-semibold outline-none"
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 size-4 text-muted"
        aria-hidden="true"
      />
    </label>
  )
}

interface FilterBarProps {
  users: User[]
  filters: TaskFilters
  isFiltered: boolean
  visibleCount: number
  totalCount: number
  searchInputRef: Ref<HTMLInputElement>
  onChange: (filters: TaskFilters) => void
  onClear: (event: MouseEvent) => void
}

export function FilterBar({
  users,
  filters,
  isFiltered,
  visibleCount,
  totalCount,
  searchInputRef,
  onChange,
  onClear,
}: FilterBarProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const { search = '', assigneeId, priority } = filters
  const selectCount =
    Number(assigneeId !== undefined) + Number(priority !== undefined)

  let assigneeValue = ALL
  if (assigneeId === null) assigneeValue = UNASSIGNED
  else if (assigneeId !== undefined) assigneeValue = String(assigneeId)

  function handleAssigneeChange(value: string) {
    let nextAssigneeId: TaskFilters['assigneeId']
    if (value === UNASSIGNED) nextAssigneeId = null
    else if (value !== ALL) nextAssigneeId = Number(value)

    onChange({ ...filters, assigneeId: nextAssigneeId })
  }

  function handlePriorityChange(value: string) {
    onChange({
      ...filters,
      priority: value === ALL ? undefined : (value as TaskPriority),
    })
  }

  return (
    <div
      role="search"
      aria-label="Görevleri ara ve filtrele"
      className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line bg-card px-3 py-2.5 md:gap-3 md:px-6"
    >
      <div className="relative w-full md:w-64">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input
          ref={searchInputRef}
          type="search"
          value={search}
          onChange={(event: ChangeEvent<HTMLInputElement>) =>
            onChange({ ...filters, search: event.target.value })
          }
          placeholder="Görev başlığında ara…"
          aria-label="Görev başlığında ara"
          className="h-10 w-full rounded-lg border border-line bg-card pr-3 pl-9 text-base placeholder:text-muted hover:border-primary/40 md:h-9 md:text-sm"
        />
      </div>

      <button
        type="button"
        aria-expanded={isExpanded}
        aria-controls="filter-options"
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex h-10 w-full items-center gap-2 rounded-lg border border-line bg-card px-3 text-sm font-semibold md:hidden"
      >
        <SlidersHorizontal className="size-4 text-muted" aria-hidden="true" />
        Filtreler
        {selectCount > 0 && (
          <span className="grid size-5 place-items-center rounded-full bg-primary text-xs font-bold text-white">
            {selectCount}
            <span className="sr-only"> aktif filtre</span>
          </span>
        )}
        <ChevronDown
          className={`ml-auto size-4 text-muted transition-transform ${
            isExpanded ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      <div
        id="filter-options"
        className={`w-full gap-2 md:flex md:w-auto md:gap-3 ${
          isExpanded ? 'grid' : 'hidden'
        }`}
      >
        <FilterSelect
          label="Atanan"
          value={assigneeValue}
          onChange={handleAssigneeChange}
        >
          <option value={ALL}>Tümü</option>
          <option value={UNASSIGNED}>Atanmamış</option>
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name}
            </option>
          ))}
        </FilterSelect>

        <FilterSelect
          label="Öncelik"
          value={priority ?? ALL}
          onChange={handlePriorityChange}
        >
          <option value={ALL}>Tümü</option>
          {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </FilterSelect>
      </div>

      {/* Bölge hep DOM'da kalır; ekran okuyucu sonuç sayısını duyurabilir. */}
      <div
        className={
          isFiltered
            ? 'flex items-center justify-between gap-4 max-md:w-full md:ml-auto'
            : 'sr-only'
        }
      >
        {isFiltered && (
          <button
            type="button"
            onClick={onClear}
            className="order-last rounded-md px-1.5 py-1 text-xs font-semibold text-primary hover:underline md:order-first"
          >
            Filtreleri Temizle
          </button>
        )}
        <p role="status" className="text-xs font-medium text-muted">
          {isFiltered && `${visibleCount} / ${totalCount} görev listeleniyor`}
        </p>
      </div>
    </div>
  )
}
