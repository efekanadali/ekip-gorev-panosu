import boardJson from '../data/gorevler.json'
import type { TaskBoardData } from '../types/task'

const RESPONSE_DELAY_MS = 1000

function shouldSimulateError(): boolean {
  return new URLSearchParams(window.location.search).get('hata') === '1'
}

/** Kullanıcıları ve görevleri getirir. URL'de ?hata=1 varsa hata fırlatır. */
export async function fetchTaskBoard(): Promise<TaskBoardData> {
  await new Promise((resolve) => setTimeout(resolve, RESPONSE_DELAY_MS))

  if (shouldSimulateError()) {
    throw new Error('Görevler yüklenirken bir hata oluştu.')
  }

  // Kopya dönülür; çağıranın yaptığı değişiklikler kaynak veriyi etkilemez.
  return structuredClone(boardJson as TaskBoardData)
}
