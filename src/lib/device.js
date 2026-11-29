// A random id for this browser, kept in localStorage, used for
// "one check-in per device per event" (US-1). It is a weak guard on purpose:
// clearing site data or switching browsers gets a new id (PRD §7).

const KEY = 'crowdcall.device-id'
let memoryId = null

function randomId() {
  // crypto.randomUUID only exists on https/localhost; fall back to raw bytes
  // so the app also works when opened over plain http on a local network.
  if (crypto.randomUUID) return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function getDeviceId() {
  try {
    let id = localStorage.getItem(KEY)
    if (!id) {
      id = randomId()
      localStorage.setItem(KEY, id)
    }
    return id
  } catch {
    // Storage blocked (private mode, strict settings): one id per page load.
    memoryId ??= randomId()
    return memoryId
  }
}
