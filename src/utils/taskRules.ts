import type { Task, TaskPriority, TaskStatus } from '../types/task'

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Done',
}

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  high: 'Yüksek',
  medium: 'Orta',
  low: 'Düşük',
}

const NEXT_STATUS: Record<TaskStatus, TaskStatus | null> = {
  todo: 'in_progress',
  in_progress: 'done',
  done: null,
}

export type MoveCheck =
  | { allowed: true }
  | { allowed: false; reason: string }

export interface SubtaskProgress {
  completed: number
  total: number
  /** 0-100 arası tam sayı; alt görev yoksa 0 */
  percentage: number
}

export interface TaskFilters {
  /** Boş veya verilmemişse başlığa göre filtrelenmez */
  search?: string
  /** undefined: herkes, null: atanmamış görevler */
  assigneeId?: number | null
  /** undefined: tüm öncelikler */
  priority?: TaskPriority
}

/** Sonraki durumu döner; görev son durumdaysa null döner. */
export function getNextStatus(status: TaskStatus): TaskStatus | null {
  return NEXT_STATUS[status]
}

export function getSubtaskProgress(
  task: Pick<Task, 'subtasks'>,
): SubtaskProgress {
  const total = task.subtasks.length
  const completed = task.subtasks.filter((subtask) => subtask.isDone).length

  return {
    completed,
    total,
    // Aşağı yuvarlanır; eksik alt görev varken %100 görünmez.
    percentage: total === 0 ? 0 : Math.floor((completed / total) * 100),
  }
}

/** Tamamlanmamış alt görevi olan bir görev "done" durumuna geçemez. */
export function canMoveToNextStatus(
  task: Pick<Task, 'status' | 'subtasks'>,
): MoveCheck {
  const nextStatus = getNextStatus(task.status)

  if (nextStatus === null) {
    return { allowed: false, reason: 'Görev zaten tamamlandı' }
  }

  if (nextStatus === 'done') {
    const { completed, total } = getSubtaskProgress(task)
    const remaining = total - completed

    if (remaining > 0) {
      return { allowed: false, reason: `${remaining} alt görev tamamlanmadı` }
    }
  }

  return { allowed: true }
}

/** Yerel takvim gününü YYYY-MM-DD biçiminde döner. */
export function toDateKey(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Son tarihi bugünden önce olan ve tamamlanmamış görevler gecikmiştir.
 * Son tarihi bugün olan görev gecikmiş sayılmaz. Karşılaştırma yerel takvim
 * gününe göre yapılır; `new Date('YYYY-MM-DD')` UTC yorumladığı için kullanılmaz.
 */
export function isTaskOverdue(
  task: Pick<Task, 'dueDate' | 'status'>,
  today: Date,
): boolean {
  if (task.dueDate === null || task.status === 'done') {
    return false
  }

  return task.dueDate < toDateKey(today)
}

const STATUS_ORDER: TaskStatus[] = ['todo', 'in_progress', 'done']

/** Görevin, sürüklendiği farklı bir sütuna bırakılıp bırakılamayacağını söyler. */
export function canDropOnStatus(
  task: Pick<Task, 'status' | 'subtasks'>,
  targetStatus: TaskStatus,
): MoveCheck {
  if (STATUS_ORDER.indexOf(targetStatus) < STATUS_ORDER.indexOf(task.status)) {
    return { allowed: false, reason: 'Görevler geri taşınamaz' }
  }

  if (targetStatus !== getNextStatus(task.status)) {
    return {
      allowed: false,
      reason: `Görevler ${STATUS_LABELS[task.status]} sütunundan doğrudan ${STATUS_LABELS[targetStatus]} sütununa taşınamaz`,
    }
  }

  return canMoveToNextStatus(task)
}

function normalizeText(text: string): string {
  return text.trim().toLocaleLowerCase('tr-TR')
}

/** Verilen tüm filtreleri birlikte (VE mantığıyla) uygular. */
export function filterTasks(tasks: Task[], filters: TaskFilters): Task[] {
  const { assigneeId, priority } = filters
  const search = normalizeText(filters.search ?? '')

  return tasks.filter(
    (task) =>
      normalizeText(task.title).includes(search) &&
      (assigneeId === undefined || task.assigneeId === assigneeId) &&
      (priority === undefined || task.priority === priority),
  )
}
