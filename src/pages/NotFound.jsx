import { Link } from 'react-router-dom'
import Highlight from '../components/Highlight.jsx'

export default function NotFound() {
  return (
    <section className="wrap page notfound" data-testid="not-found">
      <p className="eyebrow">No signal</p>
      <h1 className="display">Event <Highlight>not found</Highlight></h1>
      <p className="lead">
        That link doesn't go anywhere. The event may have been deleted, or the link got cut off on the way here.
      </p>
      <p><Link to="/" className="btn btn--primary">Browse events</Link></p>
    </section>
  )
}
