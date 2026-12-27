export type TaskStatus = 'todo' | 'in_progress' | 'done'

export type TaskPriority = 'low' | 'medium' | 'high'

export type UserRole = 'Yönetici' | 'Üye'

export interface User {
  id: number
  name: string
  role: UserRole
}

export interface Subtask {
  id: number
  title: string
  isDone: boolean
}

export interface Task {
  id: number
  title: string
  /** null: görev kimseye atanmamış */
  assigneeId: number | null
  priority: TaskPriority
  /** YYYY-MM-DD biçiminde; null: son tarih yok */
  dueDate: string | null
  status: TaskStatus
  subtasks: Subtask[]
}

/** Yeni görev formunda kullanıcının belirlediği alanlar */
export type NewTask = Pick<
  Task,
  'title' | 'assigneeId' | 'priority' | 'dueDate'
>

/** gorevler.json dosyasının kök yapısı */
export interface TaskBoardData {
  users: User[]
  tasks: Task[]
}
