import {
  CircleAlert,
  Inbox,
  RotateCw,
  SearchX,
  TriangleAlert,
} from 'lucide-react'
import type { MouseEvent } from 'react'

const SKELETON_COLUMNS = [4, 3, 4]

export function LoadingView() {
  return (
    <div
      role="status"
      className="grid h-full grid-rows-[minmax(0,1fr)] items-start gap-4 overflow-hidden md:grid-cols-3"
    >
      <span className="sr-only">Görevler yükleniyor…</span>
      {SKELETON_COLUMNS.map((cardCount, columnIndex) => (
        <div
          key={columnIndex}
          aria-hidden="true"
          className={`space-y-3 rounded-xl border border-line bg-column p-2.5 motion-safe:animate-pulse ${
            columnIndex > 0 ? 'max-md:hidden' : ''
          }`}
        >
          <div className="flex items-center justify-between px-1.5 py-1">
            <div className="h-4 w-24 rounded bg-slate-300" />
            <div className="h-5 w-9 rounded-full bg-slate-300" />
          </div>
          {Array.from({ length: cardCount }, (_, cardIndex) => (
            <div
              key={cardIndex}
              className="space-y-3 rounded-xl border border-line bg-card p-3.5"
            >
              <div className="h-5 w-14 rounded-md bg-slate-200" />
              <div className="h-3.5 w-full rounded bg-slate-200" />
              <div className="h-3.5 w-2/3 rounded bg-slate-200" />
              <div className="flex items-center gap-2">
                <div className="size-7 rounded-full bg-slate-200" />
                <div className="h-3 w-16 rounded bg-slate-200" />
                <div className="ml-auto h-3 w-20 rounded bg-slate-200" />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

export function ErrorView({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="grid h-full place-items-center">
      <div
        role="alert"
        className="w-full max-w-sm rounded-xl border border-line bg-card p-6 text-center shadow-sm"
      >
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-red-50 text-red-700">
          <CircleAlert className="size-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-lg font-bold">Görevler yüklenemedi</h2>
        <p className="mt-1 text-sm text-muted">
          Veriler alınırken bir sorun oluştu. Lütfen tekrar dene.
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
        >
          <RotateCw className="size-4" aria-hidden="true" />
          Tekrar dene
        </button>
      </div>
    </div>
  )
}

interface NoResultsViewProps {
  onClear: (event: MouseEvent) => void
}

export function NoResultsView({ onClear }: NoResultsViewProps) {
  return (
    <div className="grid h-full place-items-center">
      <div className="w-full max-w-sm rounded-xl border border-line bg-card p-6 text-center shadow-sm">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-column text-muted">
          <SearchX className="size-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-lg font-bold">Sonuç bulunamadı</h2>
        <p className="mt-1 text-sm text-muted">
          Arama ve filtrelere uyan görev yok.
        </p>
        <button
          type="button"
          onClick={onClear}
          className="mt-5 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
        >
          Filtreleri Temizle
        </button>
      </div>
    </div>
  )
}

export function EmptyColumn({ isFiltered }: { isFiltered: boolean }) {
  return (
    <div className="m-1 grid place-items-center gap-1 rounded-xl border border-dashed border-slate-300 px-4 py-10 text-center md:m-2.5">
      <Inbox className="size-6 text-muted" aria-hidden="true" />
      <p className="text-sm font-semibold">Bu sütunda görev yok</p>
      <p className="text-xs text-muted">{isFiltered
          ? 'Filtrelere uyan görev bulunamadı.'
          : 'Bu durumdaki görevler burada listelenir.'}</p>
    </div>
  )
}

export interface ToastMessage {
  id: number
  text: string
}

/** Kapsayıcı hep DOM'da kalır; ekran okuyucular yalnızca içeriği değişen bölgeyi okur. */
export function Toast({ toast }: { toast: ToastMessage | null }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 left-4 z-30 flex justify-end"
    >
      {toast && (
        <p
          key={toast.id}
          className="flex max-w-sm items-center gap-2.5 rounded-xl border border-red-200 bg-card px-4 py-3 text-sm font-semibold shadow-lg transition-[opacity,translate] duration-200 motion-reduce:transition-none starting:translate-y-2 starting:opacity-0"
        >
          <TriangleAlert
            className="size-5 shrink-0 text-red-600"
            aria-hidden="true"
          />
          {toast.text}
        </p>
      )}
    </div>
  )
}
