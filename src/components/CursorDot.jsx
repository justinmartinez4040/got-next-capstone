import { useEffect, useRef, useState } from 'react'

const INTERACTIVE = 'a, button, input, select, textarea, label, summary, [role="button"]'

// A small dot that follows the mouse and grows over links and buttons.
// Desktop only: it never mounts on touch screens or coarse pointers.
// The normal cursor stays visible; the dot is extra, never a replacement.
export default function CursorDot() {
  const ref = useRef(null)
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
    const update = () => setEnabled(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (!enabled) return undefined
    const el = ref.current
    let frame = 0
    let x = 0
    let y = 0

    const move = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return
      x = e.clientX
      y = e.clientY
      el.dataset.visible = 'true'
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0
          el.style.transform = `translate3d(${x}px, ${y}px, 0)`
        })
      }
    }
    const over = (e) => {
      el.dataset.hover = e.target instanceof Element && e.target.closest(INTERACTIVE) ? 'true' : 'false'
    }
    const hide = () => { el.dataset.visible = 'false' }

    window.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerover', over)
    document.documentElement.addEventListener('pointerleave', hide)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerover', over)
      document.documentElement.removeEventListener('pointerleave', hide)
    }
  }, [enabled])

  if (!enabled) return null
  return (
    <div ref={ref} className="cursor-dot" aria-hidden="true" data-visible="false">
      <span className="cursor-dot__dot" />
    </div>
  )
}
