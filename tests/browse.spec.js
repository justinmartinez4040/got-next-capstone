import { test, expect } from '@playwright/test'
import { SEED, expectedTime, watchForErrors } from './helpers.js'

// US-5 — Browse events (docs/02-prd.md)
// Criterion 3 (closed / past-end-time events are hidden) has no test here:
// the app has no end time or closed flag yet, so there is nothing to test.

function listRow(page, id) {
  return page.locator(`[data-testid="event-row"][data-event-id="${id}"]`)
}

test('US-5 AC1: open events are listed with name, time, and count, highest count first', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('event-list')).toBeVisible()

  // Seed events (supabase/test-seed.sql): C=9, A=5, B=2 check-ins.
  const seeded = [
    { id: SEED.C, name: 'Seed C', startsAt: '2026-11-16T17:00:00-05:00', count: '9' },
    { id: SEED.A, name: 'Seed A', startsAt: '2026-11-14T19:30:00-05:00', count: '5' },
    { id: SEED.B, name: 'Seed B', startsAt: '2026-11-15T12:00:00-05:00', count: '2' },
  ]
  for (const e of seeded) {
    const row = listRow(page, e.id)
    await expect(row, `${e.name} missing: re-run supabase/test-seed.sql`).toBeVisible()
    await expect(row.getByTestId('row-name')).toHaveText(e.name)
    await expect(row.getByTestId('row-time')).toHaveText(expectedTime(e.startsAt))
    await expect(row.getByTestId('row-count')).toHaveText(e.count)
  }

  // The whole list is ordered highest count first.
  const counts = (await page.getByTestId('row-count').allTextContents()).map(Number)
  expect(counts).toEqual([...counts].sort((a, b) => b - a))

  // And the seeded events appear in that order relative to each other.
  const ids = await page.getByTestId('event-row').evaluateAll((rows) => rows.map((r) => r.dataset.eventId))
  const positions = seeded.map((e) => ids.indexOf(e.id))
  expect(positions).toEqual([...positions].sort((a, b) => a - b))
})

test('US-5 AC2: with no events, the browse view shows a clear empty state', async ({ page }) => {
  // The tests share one real database, so instead of deleting every event,
  // the list request is answered with an empty result. The page code is unchanged.
  await page.route('**/rest/v1/events_with_counts*', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }),
  )
  const errors = watchForErrors(page)

  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'Events' })).toBeVisible()
  await expect(page.getByText('No events yet.')).toBeVisible()
  await expect(page.getByText('Loading…')).toHaveCount(0)
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByTestId('event-list')).toHaveCount(0)
  expect(errors).toEqual([])
})
