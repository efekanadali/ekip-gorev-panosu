import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import App from '../App'

// Gerçek servis ~1 sn gecikir ve 200 kart çizilir; varsayılan süre dar kalabilir.
vi.setConfig({ testTimeout: 30_000 })

async function renderBoard() {
  const user = userEvent.setup()
  render(<App />)
  await screen.findByText('4 üye · 200 görev', undefined, { timeout: 5_000 })
  return user
}

function getColumn(name: string) {
  return screen.getByRole('region', { name })
}

function getNewTaskButton() {
  return within(screen.getByRole('banner')).getByRole('button', {
    name: 'Yeni Görev',
  })
}

/** Kullanıcı gibi Tab'a basarak ilerler; öğeye ulaşılamazsa test düşer. */
async function tabTo(user: UserEvent, getTarget: () => HTMLElement) {
  for (let step = 0; step < 25; step += 1) {
    if (document.activeElement === getTarget()) return
    await user.tab()
  }
  expect(getTarget()).toHaveFocus()
}

describe('faresiz kullanım', () => {
  it('klavyeyle görev ekler ve Done sütununa kadar taşır', async () => {
    const user = await renderBoard()
    const title = 'Klavye ile eklenen görev'

    await tabTo(user, getNewTaskButton)
    await user.keyboard('{Enter}')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(getNewTaskButton()).toHaveFocus()

    await user.keyboard('{Enter}')
    const form = screen.getByRole('dialog', { name: 'Yeni Görev' })
    expect(within(form).getByLabelText(/Başlık/)).toHaveFocus()

    await user.keyboard(title)
    await tabTo(user, () =>
      within(form).getByRole('button', { name: 'Görevi Ekle' }),
    )
    await user.keyboard('{Enter}')

    expect(form).not.toBeInTheDocument()
    expect(getNewTaskButton()).toHaveFocus()
    const firstCard = within(getColumn('To Do')).getAllByRole('article')[0]
    expect(firstCard).toHaveTextContent(title)

    await tabTo(user, () => within(firstCard).getByText(title).closest('button')!)
    await user.keyboard('{Enter}')
    const drawer = screen.getByRole('dialog', { name: title })
    expect(drawer).toHaveFocus()

    await tabTo(user, () =>
      within(drawer).getByRole('button', { name: 'In Progress Sütununa Taşı' }),
    )
    await user.keyboard('{Enter}')
    expect(within(getColumn('In Progress')).getByText(title)).toBeVisible()
    expect(within(getColumn('To Do')).queryByText(title)).toBeNull()

    await tabTo(user, () =>
      within(drawer).getByRole('button', { name: 'Done Sütununa Taşı' }),
    )
    await user.keyboard(' ')
    const doneCardTitle = within(getColumn('Done')).getByText(title)
    expect(within(getColumn('In Progress')).queryByText(title)).toBeNull()

    await user.keyboard('{Escape}')
    expect(doneCardTitle.closest('button')).toHaveFocus()
  })

  it('kart üzerindeki butonla taşıyınca odak sıradaki karta geçer', async () => {
    const user = await renderBoard()
    const [card, nextCard] = within(getColumn('To Do')).getAllByRole('article')
    const cardTitle = within(card).getByRole('heading').textContent!

    await tabTo(user, () => within(card).getByRole('button', { name: 'Başlat' }))
    await user.keyboard('{Enter}')

    const movedCard = within(getColumn('In Progress')).getAllByRole('article')[0]
    expect(movedCard).toHaveTextContent(cardTitle)
    expect(within(nextCard).getByRole('heading').firstChild).toHaveFocus()
  })
})

describe('yeni görev formu doğrulaması', () => {
  it('hatalı girişte mesaj gösterir ve görevi eklemez', async () => {
    const user = await renderBoard()
    await user.click(getNewTaskButton())

    const form = screen.getByRole('dialog', { name: 'Yeni Görev' })
    const titleInput = within(form).getByLabelText(/Başlık/)
    const dueDateInput = within(form).getByLabelText(/Son Tarih/)
    const submitButton = within(form).getByRole('button', {
      name: 'Görevi Ekle',
    })

    await user.click(submitButton)
    expect(titleInput).toHaveAccessibleDescription('Başlık zorunludur.')
    expect(titleInput).toBeInvalid()
    expect(titleInput).toHaveFocus()

    await user.type(titleInput, ' ab ')
    await user.click(submitButton)
    expect(titleInput).toHaveAccessibleDescription(
      'Başlık en az 3 karakter olmalıdır.',
    )

    await user.type(titleInput, 'c')
    await user.type(dueDateInput, '2020-01-01')
    await user.click(submitButton)
    expect(titleInput).toBeValid()
    expect(dueDateInput).toHaveAccessibleDescription(
      'Son tarih bugünden önce olamaz.',
    )
    expect(dueDateInput).toHaveFocus()

    expect(form).toBeInTheDocument()
    expect(screen.getByText('4 üye · 200 görev')).toBeInTheDocument()
  })
})

describe('arama ve filtreler', () => {
  it('Türkçe aramayı filtrelerle birleştirir ve temizler', async () => {
    const user = await renderBoard()
    const filterBar = within(screen.getByRole('search'))
    const searchInput = filterBar.getByRole('searchbox')
    const getTitles = () =>
      screen
        .getAllByRole('article')
        .map((card) => within(card).getByRole('heading').textContent)

    await user.type(searchInput, 'ÖDEME')
    await user.selectOptions(
      filterBar.getByRole('combobox', { name: /Atanan/ }),
      'Atanmamış',
    )
    await user.selectOptions(
      filterBar.getByRole('combobox', { name: /Öncelik/ }),
      'Yüksek',
    )
    expect(getTitles()).toEqual(['Ödeme formu: kod tekrarını azalt'])
    expect(
      filterBar.getByText('1 / 200 görev listeleniyor'),
    ).toBeInTheDocument()

    // Atanmamış tek "Giriş ekranı" görevi düşük öncelikli.
    await user.clear(searchInput)
    await user.type(searchInput, 'GİRİŞ EKRANI')
    expect(
      screen.getByRole('heading', { name: 'Sonuç bulunamadı' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('article')).toBeNull()

    await user.selectOptions(
      filterBar.getByRole('combobox', { name: /Öncelik/ }),
      'Düşük',
    )
    expect(getTitles()).toEqual(['Giriş ekranı: filtre seçeneklerini ekle'])

    await user.type(searchInput, ' yok')
    await user.click(
      within(screen.getByRole('main')).getByRole('button', {
        name: 'Filtreleri Temizle',
      }),
    )
    expect(searchInput).toHaveValue('')
    expect(filterBar.queryByText(/görev listeleniyor/)).toBeNull()
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(200))
  })
})

describe('To Do alt görev kilidi', () => {
  it('checkbox kilitlidir ve bilgi notu görünür; görev başlayınca açılır', async () => {
    const user = await renderBoard()
    const lockNote = 'Alt görevleri işaretlemek için önce görevi başlatın.'
    // ID 4: To Do sütununda, 4 alt görevli
    const title = 'Arama sonuçları: kullanıcı geri bildirimlerini incele'

    await user.click(within(getColumn('To Do')).getAllByText(title)[0])
    const drawer = within(screen.getByRole('dialog', { name: title }))

    const lockedCheckboxes = drawer.getAllByRole('checkbox')
    expect(lockedCheckboxes).toHaveLength(4)
    lockedCheckboxes.forEach((checkbox) => expect(checkbox).toBeDisabled())
    expect(drawer.getByText(lockNote)).toBeVisible()

    await user.click(lockedCheckboxes[0])
    expect(lockedCheckboxes[0]).not.toBeChecked()

    await user.click(
      drawer.getByRole('button', { name: 'In Progress Sütununa Taşı' }),
    )
    expect(drawer.queryByText(lockNote)).toBeNull()
    const [checkbox] = drawer.getAllByRole('checkbox')
    await user.click(checkbox)
    expect(checkbox).toBeChecked()
    expect(drawer.getByText('3 alt görev tamamlanmadı.')).toBeVisible()
    expect(
      drawer.getByRole('button', { name: 'Done Sütununa Taşı' }),
    ).toBeDisabled()
  })
})
