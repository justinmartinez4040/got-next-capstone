// localStorage that never throws (private mode, blocked storage).
export function readStorage(key) {
  try { return localStorage.getItem(key) } catch { return null }
}

export function writeStorage(key, value) {
  try { localStorage.setItem(key, value) } catch { /* not saved, that's fine */ }
}
