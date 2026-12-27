import { describe, expect, it } from 'vitest'
import type { Subtask, Task, TaskStatus } from '../types/task'
import {
  canDropOnStatus,
  canMoveToNextStatus,
  filterTasks,
  getNextStatus,
  getSubtaskProgress,
  isTaskOverdue,
  toDateKey,
} from '../utils/taskRules'

function createTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 1,
    title: 'Örnek görev',
    assigneeId: 1,
    priority: 'medium',
    dueDate: null,
    status: 'todo',
    subtasks: [],
    ...overrides,
  }
}

function createSubtasks(...doneStates: boolean[]): Subtask[] {
  return doneStates.map((isDone, index) => ({
    id: index + 1,
    title: `Alt görev ${index + 1}`,
    isDone,
  }))
}

describe('getNextStatus', () => {
  it('görevi todo -> in_progress -> done sırasıyla ilerletir', () => {
    expect(getNextStatus('todo')).toBe('in_progress')
    expect(getNextStatus('in_progress')).toBe('done')
  })

  it('todo durumundan doğrudan done durumuna atlamaz', () => {
    expect(getNextStatus('todo')).not.toBe('done')
  })

  it('done son durumdur, devamı yoktur', () => {
    expect(getNextStatus('done')).toBeNull()
  })

  it('hiçbir durumdan geriye dönmez', () => {
    const order: TaskStatus[] = ['todo', 'in_progress', 'done']

    order.forEach((status, index) => {
      const next = getNextStatus(status)
      if (next) expect(order.indexOf(next)).toBe(index + 1)
    })
  })
})

describe('canMoveToNextStatus', () => {
  it.each([
    { subtasks: createSubtasks(true, false, false), remaining: 2 },
    { subtasks: createSubtasks(true, false), remaining: 1 },
  ])(
    '$remaining eksik alt görev varken done engellenir ve kalan sayı söylenir',
    ({ subtasks, remaining }) => {
      const task = createTask({ status: 'in_progress', subtasks })

      expect(canMoveToNextStatus(task)).toEqual({
        allowed: false,
        reason: `${remaining} alt görev tamamlanmadı`,
      })
    },
  )

  it('tüm alt görevler bitince done durumuna izin verir', () => {
    const task = createTask({
      status: 'in_progress',
      subtasks: createSubtasks(true, true),
    })

    expect(canMoveToNextStatus(task)).toEqual({ allowed: true })
  })

  it('alt görevi olmayan görev done olabilir', () => {
    const task = createTask({ status: 'in_progress', subtasks: [] })

    expect(canMoveToNextStatus(task)).toEqual({ allowed: true })
  })

  it('eksik alt görevler todo -> in_progress geçişini engellemez', () => {
    const task = createTask({ subtasks: createSubtasks(false, false) })

    expect(canMoveToNextStatus(task)).toEqual({ allowed: true })
  })

  it('done durumundaki görev taşınamaz', () => {
    const task = createTask({ status: 'done' })

    expect(canMoveToNextStatus(task)).toMatchObject({ allowed: false })
  })
})

describe('canDropOnStatus', () => {
  it('bir sonraki sütuna bırakmaya izin verir', () => {
    expect(canDropOnStatus(createTask(), 'in_progress').allowed).toBe(true)
    expect(
      canDropOnStatus(createTask({ status: 'in_progress' }), 'done').allowed,
    ).toBe(true)
  })

  it.each([
    { from: 'in_progress', to: 'todo' },
    { from: 'done', to: 'in_progress' },
    { from: 'done', to: 'todo' },
  ] as const)('$from -> $to geri taşımasını reddeder', ({ from, to }) => {
    expect(canDropOnStatus(createTask({ status: from }), to)).toEqual({
      allowed: false,
      reason: 'Görevler geri taşınamaz',
    })
  })

  it('todo -> done atlamasını reddeder', () => {
    expect(canDropOnStatus(createTask(), 'done')).toEqual({
      allowed: false,
      reason:
        'Görevler To Do sütunundan doğrudan Done sütununa taşınamaz',
    })
  })

  it('eksik alt görevle done sütununa bırakmayı reddeder', () => {
    const task = createTask({
      status: 'in_progress',
      subtasks: createSubtasks(false, false),
    })

    expect(canDropOnStatus(task, 'done')).toEqual({
      allowed: false,
      reason: '2 alt görev tamamlanmadı',
    })
  })
})

describe('getSubtaskProgress', () => {
  it('tamamlanan ve toplam sayıyı döner', () => {
    const task = createTask({ subtasks: createSubtasks(true, true, false) })

    expect(getSubtaskProgress(task)).toEqual({
      completed: 2,
      total: 3,
      percentage: 66,
    })
  })

  it('alt görev yoksa sıfır döner', () => {
    expect(getSubtaskProgress(createTask())).toEqual({
      completed: 0,
      total: 0,
      percentage: 0,
    })
  })
})

describe('isTaskOverdue', () => {
  // Gece yarısından hemen sonrası: UTC'ye çevrilirse gün kayması yakalanır.
  const today = new Date(2026, 11, 27, 0, 30)

  it.each([
    { dueDate: '2026-12-26', expected: true },
    { dueDate: '2026-12-27', expected: false },
    { dueDate: '2026-12-28', expected: false },
  ])('$dueDate için $expected döner', ({ dueDate, expected }) => {
    expect(isTaskOverdue(createTask({ dueDate }), today)).toBe(expected)
  })

  it('in_progress durumundaki geçmiş tarihli görev gecikmiştir', () => {
    const task = createTask({ status: 'in_progress', dueDate: '2026-12-10' })

    expect(isTaskOverdue(task, today)).toBe(true)
  })

  it('tarihi olmayan görev gecikmiş sayılmaz', () => {
    expect(isTaskOverdue(createTask({ dueDate: null }), today)).toBe(false)
  })

  it('done durumundaki geçmiş tarihli görev gecikmiş sayılmaz', () => {
    const task = createTask({ status: 'done', dueDate: '2026-12-10' })

    expect(isTaskOverdue(task, today)).toBe(false)
  })
})

describe('toDateKey', () => {
  it('yerel günü sıfır dolgulu YYYY-MM-DD olarak döner', () => {
    expect(toDateKey(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05')
  })
})

describe('filterTasks', () => {
  const tasks = [
    createTask({ id: 1, title: 'Ödeme formu', priority: 'high' }),
    createTask({
      id: 2,
      title: 'Ödeme formu',
      priority: 'high',
      assigneeId: null,
    }),
    createTask({ id: 3, title: 'Giriş ekranı', assigneeId: null }),
    createTask({ id: 4, title: 'IŞIK ayarı', priority: 'low' }),
  ]

  function filterIds(...args: Parameters<typeof filterTasks>) {
    return filterTasks(...args).map(({ id }) => id)
  }

  it('filtre yoksa tüm görevleri döner', () => {
    expect(filterIds(tasks, {})).toEqual([1, 2, 3, 4])
    expect(filterIds(tasks, { search: '   ' })).toEqual([1, 2, 3, 4])
  })

  it.each([
    { search: 'ÖDEME', expected: [1, 2] },
    { search: 'GİRİŞ', expected: [3] },
    { search: 'ışık', expected: [4] },
    { search: 'işik', expected: [] },
  ])('"$search" aramasında Türkçe harfleri eşler', ({ search, expected }) => {
    expect(filterIds(tasks, { search })).toEqual(expected)
  })

  it('assigneeId null ise yalnızca atanmamış görevleri döner', () => {
    expect(filterIds(tasks, { assigneeId: null })).toEqual([2, 3])
  })

  it('arama, kişi ve öncelik filtrelerini birlikte uygular', () => {
    expect(
      filterIds(tasks, { search: 'ödeme', assigneeId: null, priority: 'high' }),
    ).toEqual([2])
    expect(
      filterIds(tasks, { search: 'giriş', assigneeId: null, priority: 'high' }),
    ).toEqual([])
  })
})
