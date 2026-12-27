import { useCallback, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Board } from './components/Board'
import { Header } from './components/Header'
import { ErrorView, LoadingView } from './components/StateViews'
import { TaskDetailDrawer } from './components/TaskDetailDrawer'
import { useTasks } from './hooks/useTasks'
import type { Task } from './types/task'
import { STATUS_LABELS, getNextStatus } from './utils/taskRules'

function App() {
  const { users, tasks, loadState, retry, moveTask, toggleSubtask } = useTasks()
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const mainRef = useRef<HTMLElement>(null)
  const selectedTask = tasks.find(({ id }) => id === selectedTaskId)

  // Çekmece kapanınca odak ilgili karta, kart görünür değilse ana alana döner.
  const closeDrawer = useCallback(() => {
    flushSync(() => setSelectedTaskId(null))
    mainRef.current?.focus()
    document.getElementById(`task-${selectedTaskId}`)?.focus()
  }, [selectedTaskId])

  function handleMove(task: Task) {
    const nextStatus = getNextStatus(task.status)
    if (!nextStatus) return

    moveTask(task.id)
    setAnnouncement(
      `“${task.title}” ${STATUS_LABELS[nextStatus]} sütununa taşındı.`,
    )
  }

  // Dar ekranda çekmece tam ekrandır; arkadaki içerik odak alamamalı.
  const behindDrawer = selectedTask ? 'max-lg:invisible' : ''

  return (
    <div className="flex h-dvh flex-col">
      <div className={behindDrawer}>
        <Header
          users={users}
          taskCount={tasks.length}
          isReady={loadState === 'ready'}
        />
      </div>

      <main
        ref={mainRef}
        tabIndex={-1}
        className="flex min-h-0 flex-1 gap-4 p-3 outline-none md:p-6"
      >
        {loadState === 'ready' ? (
          <>
            <div className={`min-w-0 flex-1 ${behindDrawer}`}>
              <Board
                tasks={tasks}
                users={users}
                selectedTaskId={selectedTaskId}
                onOpenTask={setSelectedTaskId}
                onMoveTask={handleMove}
              />
            </div>
            {selectedTask && (
              <TaskDetailDrawer
                task={selectedTask}
                assignee={users.find(({ id }) => id === selectedTask.assigneeId)}
                onClose={closeDrawer}
                onMove={() => handleMove(selectedTask)}
                onToggleSubtask={(subtaskId) =>
                  toggleSubtask(selectedTask.id, subtaskId)
                }
              />
            )}
          </>
        ) : (
          <div className="min-w-0 flex-1">
            {loadState === 'loading' ? (
              <LoadingView />
            ) : (
              <ErrorView onRetry={retry} />
            )}
          </div>
        )}
      </main>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  )
}

export default App
