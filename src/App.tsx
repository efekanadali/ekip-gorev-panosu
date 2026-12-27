import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from 'react'
import { flushSync } from 'react-dom'
import { Board } from './components/Board'
import { FilterBar } from './components/FilterBar'
import { Header } from './components/Header'
import {
  ErrorView,
  LoadingView,
  NoResultsView,
  Toast,
  type ToastMessage,
} from './components/StateViews'
import { TaskDetailDrawer } from './components/TaskDetailDrawer'
import { TaskFormModal } from './components/TaskFormModal'
import { useTasks } from './hooks/useTasks'
import type { NewTask, Task, TaskStatus } from './types/task'
import { readFiltersFromUrl, writeFiltersToUrl } from './utils/filterParams'
import {
  STATUS_LABELS,
  filterTasks,
  getNextStatus,
  type TaskFilters,
} from './utils/taskRules'

const TOAST_DURATION_MS = 3000

function App() {
  const { users, tasks, loadState, retry, addTask, moveTask, toggleSubtask } =
    useTasks()
  // Kapanış geçişi sürerken içerik görünsün diye son görev saklanır.
  const [drawerTaskId, setDrawerTaskId] = useState<number | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [filters, setFilters] = useState<TaskFilters>(readFiltersFromUrl)
  const [activeStatus, setActiveStatus] = useState<TaskStatus>('todo')
  const [announcement, setAnnouncement] = useState('')
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const mainRef = useRef<HTMLElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const newTaskButtonRef = useRef<HTMLButtonElement>(null)

  const drawerTask = tasks.find(({ id }) => id === drawerTaskId)
  const drawerStatus = drawerTask?.status
  const visibleTasks = filterTasks(tasks, filters)
  const isFiltered =
    Boolean(filters.search?.trim()) ||
    filters.assigneeId !== undefined ||
    filters.priority !== undefined

  useEffect(() => {
    writeFiltersToUrl(filters)
  }, [filters])

  useEffect(() => {
    if (!toast) return

    const timer = setTimeout(() => setToast(null), TOAST_DURATION_MS)
    return () => clearTimeout(timer)
  }, [toast])

  // Çekmece kapanınca odak ilgili karta, kart listede değilse ana alana döner.
  const closeDrawer = useCallback(() => {
    flushSync(() => {
      setIsDrawerOpen(false)
      // Görev çekmeceden taşındıysa dar ekranda kartın yeni sütunu gösterilir.
      if (drawerStatus) setActiveStatus(drawerStatus)
    })
    mainRef.current?.focus()
    document.getElementById(`task-${drawerTaskId}`)?.focus()
  }, [drawerTaskId, drawerStatus])

  function handleRetry() {
    flushSync(retry)
    // "Tekrar dene" butonu kaybolunca odak sayfa başına düşmesin.
    mainRef.current?.focus()
  }

  function openDrawer(taskId: number) {
    setDrawerTaskId(taskId)
    setIsDrawerOpen(true)
  }

  function closeForm() {
    flushSync(() => setIsFormOpen(false))
    newTaskButtonRef.current?.focus()
  }

  function clearFilters(event: MouseEvent) {
    setFilters({})
    // Klavyeyle basıldıysa kaybolan butonun odağı arama kutusuna geçer.
    if (event.detail === 0) searchInputRef.current?.focus()
  }

  function handleCreate(newTask: NewTask) {
    const task = addTask(newTask)
    setActiveStatus('todo')
    setAnnouncement(`“${task.title}” To Do sütununa eklendi.`)
    // Yeni görev etkin filtrelere uymuyorsa gizli kalmasın.
    if (filterTasks([task], filters).length === 0) setFilters({})

    closeForm()
    document.getElementById(`task-${task.id}`)?.scrollIntoView({
      block: 'center',
    })
  }

  function handleMove(task: Task) {
    const nextStatus = getNextStatus(task.status)
    if (!nextStatus) return

    moveTask(task.id)
    setAnnouncement(
      `“${task.title}” ${STATUS_LABELS[nextStatus]} sütununa taşındı.`,
    )
  }

  function handleRejectMove(reason: string) {
    // Yeni id, aynı mesaj art arda geldiğinde de yeniden okunmasını sağlar.
    setToast((current) => ({ id: (current?.id ?? 0) + 1, text: `${reason}.` }))
  }

  // Dar ekranda çekmece tam ekrandır; arkadaki içerik odak alamamalı.
  const behindDrawer = isDrawerOpen
    ? 'max-lg:invisible max-lg:transition-[visibility] max-lg:duration-200'
    : ''

  return (
    <div className="flex h-dvh flex-col">
      <div className={behindDrawer}>
        <Header
          users={users}
          taskCount={tasks.length}
          isReady={loadState === 'ready'}
          newTaskButtonRef={newTaskButtonRef}
          onNewTask={() => setIsFormOpen(true)}
        />
        {loadState !== 'error' && (
          <FilterBar
            users={users}
            filters={filters}
            isFiltered={isFiltered && loadState === 'ready'}
            visibleCount={visibleTasks.length}
            totalCount={tasks.length}
            searchInputRef={searchInputRef}
            onChange={setFilters}
            onClear={clearFilters}
          />
        )}
      </div>

      <main
        ref={mainRef}
        tabIndex={-1}
        className="flex min-h-0 flex-1 gap-4 overflow-clip p-3 outline-none md:p-6"
      >
        {loadState === 'ready' ? (
          <>
            <div className={`min-w-0 flex-1 ${behindDrawer}`}>
              {isFiltered && visibleTasks.length === 0 ? (
                <NoResultsView onClear={clearFilters} />
              ) : (
                <Board
                  tasks={visibleTasks}
                  users={users}
                  selectedTaskId={isDrawerOpen ? drawerTaskId : null}
                  activeStatus={activeStatus}
                  isFiltered={isFiltered}
                  onActiveStatusChange={setActiveStatus}
                  onOpenTask={openDrawer}
                  onMoveTask={handleMove}
                  onRejectMove={handleRejectMove}
                />
              )}
            </div>
            {/* Görünürlük yalnızca kapanırken geçişe girer; açılışta odak hemen alınabilir. */}
            <div
              inert={!isDrawerOpen}
              className={`duration-200 ease-out motion-reduce:transition-none max-lg:fixed max-lg:inset-0 max-lg:z-20 lg:shrink-0 ${
                isDrawerOpen
                  ? 'transition-[width,margin,opacity,translate] lg:w-80 xl:w-96'
                  : 'invisible translate-x-6 opacity-0 transition-[width,margin,opacity,translate,visibility] lg:-ml-4 lg:w-0'
              }`}
            >
              {drawerTask && (
                <TaskDetailDrawer
                  task={drawerTask}
                  assignee={users.find(({ id }) => id === drawerTask.assigneeId)}
                  isOpen={isDrawerOpen}
                  onClose={closeDrawer}
                  onMove={() => handleMove(drawerTask)}
                  onToggleSubtask={(subtaskId) =>
                    toggleSubtask(drawerTask.id, subtaskId)
                  }
                />
              )}
            </div>
          </>
        ) : (
          <div className="min-w-0 flex-1">
            {loadState === 'loading' ? (
              <LoadingView />
            ) : (
              <ErrorView onRetry={handleRetry} />
            )}
          </div>
        )}
      </main>

      {isFormOpen && (
        <TaskFormModal
          users={users}
          onClose={closeForm}
          onSubmit={handleCreate}
        />
      )}

      <Toast toast={toast} />

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  )
}

export default App
