import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Vitest globals kapalı olduğu için Testing Library otomatik temizlik yapmaz.
afterEach(() => {
  cleanup()
})

// jsdom yerleşim hesaplamadığı için scrollIntoView'u tanımlamaz.
Element.prototype.scrollIntoView = () => {}

// jsdom showModal'ı desteklemez; testlere yetecek kadarı taklit edilir.
// Odak hapsi ve arka plan kilidi tarayıcının işidir, burada sınanmaz.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true
  this.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return
    this.open = false
    this.dispatchEvent(new Event('close'))
  })
}
