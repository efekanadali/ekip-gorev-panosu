import { useEffect, useState } from 'react'
import { fetchTaskBoard } from '../services/taskService'
import type { NewTask, Task, TaskBoardData } from '../types/task'
import { canMoveToNextStatus, getNextStatus } from '../utils/taskRules'

type LoadState = 'loading' | 'error' | 'ready'

const EMPTY_BOARD: TaskBoardData = { users: [], tasks: [] }

function clearErrorParam() {
  const url = new URL(window.location.href)
  url.searchParams.delete('hata')
  window.history.replaceState(window.history.state, '', url)
}

/** Görevi bir adım ilerletir ve hedef sütunun en üstüne koyar. */
function moveForward(tasks: Task[], taskId: number): Task[] {
  const task = tasks.find(({ id }) => id === taskId)
  const nextStatus = task && getNextStatus(task.status)

  if (!task || !nextStatus || !canMoveToNextStatus(task).allowed) {
    return tasks
  }

  return [
    { ...task, status: nextStatus },
    ...tasks.filter(({ id }) => id !== taskId),
  ]
}

function toggleSubtaskDone(
  tasks: Task[],
  taskId: number,
  subtaskId: number,
): Task[] {
  return tasks.map((task) => {
    // Alt görevler yalnızca görev üzerinde çalışılırken değiştirilebilir.
    if (task.id !== taskId || task.status !== 'in_progress') {
      return task
    }

    return {
      ...task,
      subtasks: task.subtasks.map((subtask) =>
        subtask.id === subtaskId
          ? { ...subtask, isDone: !subtask.isDone }
          : subtask,
      ),
    }
  })
}

export function useTasks() {
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [board, setBoard] = useState<TaskBoardData>(EMPTY_BOARD)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let isCurrent = true

    fetchTaskBoard().then(
      (data) => {
        if (!isCurrent) return
        setBoard(data)
        setLoadState('ready')
      },
      () => {
        if (isCurrent) setLoadState('error')
      },
    )

    return () => {
      isCurrent = false
    }
  }, [attempt])

  function retry() {
    clearErrorParam()
    setLoadState('loading')
    setAttempt((current) => current + 1)
  }

  /** Görevi To Do sütununun en üstüne ekler ve eklenen görevi döner. */
  function addTask(newTask: NewTask): Task {
    const task: Task = {
      ...newTask,
      id: Math.max(0, ...board.tasks.map(({ id }) => id)) + 1,
      status: 'todo',
      subtasks: [],
    }

    setBoard((current) => ({ ...current, tasks: [task, ...current.tasks] }))
    return task
  }

  function moveTask(taskId: number) {
    setBoard((current) => ({
      ...current,
      tasks: moveForward(current.tasks, taskId),
    }))
  }

  function toggleSubtask(taskId: number, subtaskId: number) {
    setBoard((current) => ({
      ...current,
      tasks: toggleSubtaskDone(current.tasks, taskId, subtaskId),
    }))
  }

  return { ...board, loadState, retry, addTask, moveTask, toggleSubtask }
}
