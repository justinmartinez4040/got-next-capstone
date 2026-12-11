import { Route, Routes } from 'react-router-dom'
import BrowsePage from './pages/BrowsePage.jsx'
import NewEventPage from './pages/NewEventPage.jsx'
import EventPage from './pages/EventPage.jsx'
import EditEventPage from './pages/EditEventPage.jsx'
import NotFound from './pages/NotFound.jsx'
import Banner from './components/Banner.jsx'
import TopBar from './components/TopBar.jsx'
import CursorDot from './components/CursorDot.jsx'

export default function App() {
  return (
    <div className="app">
      <a className="skip-link" href="#main">Skip to content</a>
      <Banner />
      <TopBar />
      <main id="main">
        <Routes>
          <Route path="/" element={<BrowsePage />} />
          <Route path="/new" element={<NewEventPage />} />
          <Route path="/e/:id" element={<EventPage />} />
          <Route path="/e/:id/edit" element={<EditEventPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="footer">
        <div className="wrap footer__inner">
          <span>CrowdCall</span>
          <span>See the crowd before you go.</span>
        </div>
      </footer>
      <CursorDot />
    </div>
  )
}
