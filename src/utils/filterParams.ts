import type { TaskPriority } from '../types/task'
import type { TaskFilters } from './taskRules'

const UNASSIGNED = 'atanmamis'

const PRIORITY_PARAMS: Record<TaskPriority, string> = {
  high: 'yuksek',
  medium: 'orta',
  low: 'dusuk',
}

function parseAssigneeId(value: string | null): TaskFilters['assigneeId'] {
  if (value === UNASSIGNED) return null
  return value !== null && /^\d+$/.test(value) ? Number(value) : undefined
}

function parsePriority(value: string | null): TaskPriority | undefined {
  const priorities = Object.keys(PRIORITY_PARAMS) as TaskPriority[]
  return priorities.find((priority) => PRIORITY_PARAMS[priority] === value)
}

/** URL'deki q, atanan ve oncelik parametrelerini okur; geçersiz değerleri yok sayar. */
export function readFiltersFromUrl(): TaskFilters {
  const params = new URLSearchParams(window.location.search)

  return {
    search: params.get('q') ?? undefined,
    assigneeId: parseAssigneeId(params.get('atanan')),
    priority: parsePriority(params.get('oncelik')),
  }
}

/** Filtreleri sayfa yenilemeden URL'ye yazar; diğer parametrelere (ör. hata) dokunmaz. */
export function writeFiltersToUrl(filters: TaskFilters) {
  const { search, assigneeId, priority } = filters
  const url = new URL(window.location.href)

  const values = {
    q: search?.trim(),
    atanan: assigneeId === null ? UNASSIGNED : assigneeId?.toString(),
    oncelik: priority && PRIORITY_PARAMS[priority],
  }
  for (const [name, value] of Object.entries(values)) {
    if (value) url.searchParams.set(name, value)
    else url.searchParams.delete(name)
  }

  if (url.href !== window.location.href) {
    window.history.replaceState(window.history.state, '', url)
  }
}
