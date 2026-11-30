import { useState } from 'react'
import { readStorage, writeStorage } from '../lib/storage.js'

const KEY = 'crowdcall.banner-closed'

// Dusty-pink note above the top bar. Once closed, it stays closed.
export default function Banner() {
  const [open, setOpen] = useState(() => readStorage(KEY) !== '1')
  if (!open) return null

  function close() {
    writeStorage(KEY, '1')
    setOpen(false)
  }

  return (
    <div className="banner" role="region" aria-label="Announcement" data-testid="banner">
      <div className="wrap banner__inner">
        <p className="banner__text">Check-ins update live. No refresh needed.</p>
        <button type="button" className="banner__close" aria-label="Close announcement" onClick={close} data-testid="banner-close">
          <span aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
