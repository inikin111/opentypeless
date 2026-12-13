import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { isTauri } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'

export function WindowsTitleBar() {
  const { t } = useTranslation()
  const [active, setActive] = useState(false)
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    if (!isTauri()) return
    const main = getCurrentWindow()
    if (main.label !== 'main') return
    let disposed = false
    let changed = false
    let revision = 0
    const sync = async () => {
      const request = ++revision
      const value = await main.isMaximized()
      if (!disposed && request === revision) setMaximized(value)
    }
    const resize = () => void sync().catch(() => {})
    const enable = async () => {
      await sync()
      if (disposed) return
      await main.setDecorations(false)
      changed = true
      if (disposed) {
        await main.setDecorations(true)
        return
      }
      setActive(true)
      window.addEventListener('resize', resize)
    }
    void enable().catch(() => console.warn('Using native window controls'))
    return () => {
      disposed = true
      window.removeEventListener('resize', resize)
      if (changed) void main.setDecorations(true).catch(() => {})
    }
  }, [])

  if (!active) return <div data-tauri-drag-region className="h-[12px] shrink-0" />

  const run = async (action: 'minimize' | 'toggleMaximize' | 'close') => {
    const main = getCurrentWindow()
    try {
      await main[action]()
      if (action === 'toggleMaximize') setMaximized(await main.isMaximized())
    } catch {
      await main.setDecorations(true)
      setActive(false)
    }
  }

  const controls = [
    ['minimize', t('shell.minimize'), '\uE921'],
    [
      'toggleMaximize',
      maximized ? t('shell.restore') : t('shell.maximize'),
      maximized ? '\uE923' : '\uE922',
    ],
    ['close', t('common.close'), '\uE8BB'],
  ] as const

  return (
    <div data-tauri-drag-region className="flex h-8 shrink-0 justify-end select-none">
      {controls.map(([action, label, glyph]) => (
        <button
          type="button"
          key={action}
          aria-label={label}
          title={label}
          data-tauri-drag-region="false"
          onClick={() => void run(action)}
          className={`grid w-[46px] cursor-default place-items-center border-none bg-transparent p-0 text-[10px] text-text-primary transition-colors duration-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
            action === 'close'
              ? 'hover:bg-[#c42b1c] hover:text-white active:bg-[#ad261a]'
              : 'hover:bg-fill-hover active:bg-fill-selected'
          }`}
        >
          <span
            aria-hidden="true"
            style={{ fontFamily: '"Segoe Fluent Icons", "Segoe MDL2 Assets"' }}
          >
            {glyph}
          </span>
        </button>
      ))}
    </div>
  )
}
