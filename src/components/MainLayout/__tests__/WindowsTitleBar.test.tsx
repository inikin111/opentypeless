import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { WindowsTitleBar } from '../WindowsTitleBar'

const main = vi.hoisted(() => ({
  label: 'main',
  isMaximized: vi.fn().mockResolvedValue(false),
  setDecorations: vi.fn().mockResolvedValue(undefined),
  minimize: vi.fn().mockResolvedValue(undefined),
  toggleMaximize: vi.fn().mockResolvedValue(undefined),
  close: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@tauri-apps/api/core', () => ({ isTauri: () => true }))
vi.mock('@tauri-apps/api/window', () => ({ getCurrentWindow: () => main }))
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

it('uses native window commands and tracks maximize and restore', async () => {
  const view = render(<WindowsTitleBar />)
  const minimize = await screen.findByRole('button', { name: 'shell.minimize' })
  expect(main.setDecorations).toHaveBeenCalledWith(false)
  expect(minimize.parentElement).toHaveAttribute('data-tauri-drag-region')
  expect(minimize).toHaveAttribute('data-tauri-drag-region', 'false')
  fireEvent.click(minimize)
  expect(main.minimize).toHaveBeenCalledOnce()
  main.isMaximized.mockResolvedValueOnce(true)
  fireEvent.click(screen.getByRole('button', { name: 'shell.maximize' }))
  fireEvent.click(await screen.findByRole('button', { name: 'shell.restore' }))
  await screen.findByRole('button', { name: 'shell.maximize' })
  expect(main.toggleMaximize).toHaveBeenCalledTimes(2)
  fireEvent.click(screen.getByRole('button', { name: 'common.close' }))
  expect(main.close).toHaveBeenCalledOnce()
  view.unmount()
  expect(main.setDecorations).toHaveBeenLastCalledWith(true)
})

it('does not add a second button row if the native frame cannot be hidden', async () => {
  main.setDecorations.mockRejectedValueOnce(new Error('Unavailable'))
  render(<WindowsTitleBar />)
  await waitFor(() => expect(main.setDecorations).toHaveBeenCalledWith(false))
  expect(screen.queryByRole('button')).toBeNull()
})
