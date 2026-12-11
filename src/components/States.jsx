// Shared loading and error states so every page looks the same while waiting.

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="wrap state" data-testid="loading">
      <p className="eyebrow">Hang on</p>
      <p className="state__text loading-text" role="status">{label}</p>
    </div>
  )
}

export function ErrorState({ title, message, onRetry }) {
  return (
    <div className="wrap state" role="alert" data-testid="error-state">
      <p className="eyebrow">Something broke</p>
      <p className="state__title">{title}</p>
      <p className="state__text">{message}</p>
      {onRetry && (
        <button type="button" className="btn" onClick={onRetry}>Try again</button>
      )}
    </div>
  )
}
