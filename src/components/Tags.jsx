// Small status tags: Ended, Private, Queue on.
export default function Tags({ event, ended, testIdPrefix = '' }) {
  const tags = []
  if (ended) tags.push(<span key="ended" className="tag tag--ended" data-testid={`${testIdPrefix}event-status`}>Ended</span>)
  if (event.is_public === false) tags.push(<span key="private" className="tag" data-testid={`${testIdPrefix}private-tag`}>Private</span>)
  if (event.queue_enabled) tags.push(<span key="queue" className="tag" data-testid={`${testIdPrefix}queue-tag`}>Queue on</span>)
  if (tags.length === 0) return null
  return <span className="tags">{tags}</span>
}
