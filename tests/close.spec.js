import { test, expect } from '@playwright/test'
import { db, countCheckIns, deleteEvents, expectedTime, insertCheckIn, insertEvent } from './helpers.js'

// US-3 — Create and manage an event (blank name, manual close, optional end time)
// US-5 AC3 — closed or past-end-time events are not in the browse list
// Written from the acceptance criteria in docs/02-prd.md §4 and §5.

const created = []
test.afterAll(async () => {
  await deleteEvents(created)
})

async function freshEvent(fields) {
  const id = await insertEvent(fields)
  created.push(id)
  return id
}

const minutesFromNow = (m) => new Date(Date.now() + m * 60_000).toISOString()
const browseRow = (page, id) => page.locator(`[data-testid="event-row"][data-event-id="${id}"]`)

async function expectEndedPage(page) {
  await expect(page.getByTestId('event-status')).toHaveText('Ended')
  await expect(page.getByRole('button', { name: /check in/i })).toHaveCount(0)
}

async function eventsAtPlace(place) {
  const { count, error } = await db.from('events').select('*', { count: 'exact', head: true }).eq('place', place)
  if (error) throw error
  return count
}

test.describe('US-3: a blank name is blocked', () => {
  for (const [label, name] of [['empty', ''], ['only spaces', '    ']]) {
    test(`AC (negative): a ${label} name shows a clear message and no event is created`, async ({ page }) => {
      const place = `Blank Name Check ${Date.now()}`
      await page.goto('/new')
      await page.getByLabel('Name').fill(name)
      await page.getByLabel('Place').fill(place)
      await page.getByLabel('Date & time').fill('2026-12-01T19:00')
      await page.getByRole('button', { name: 'Create event' }).click()

      await expect(page.getByRole('alert')).toContainText(/name/i)
      await expect(page).toHaveURL('/new')
      expect(await eventsAtPlace(place)).toBe(0)
    })
  }
})

test.describe('US-3: the host closes an event', () => {
  test('AC: after the host closes it, the event shows as ended and has no check-in button', async ({ page }) => {
    const id = await freshEvent()
    await page.goto(`/e/${id}/edit`)
    page.once('dialog', (dialog) => dialog.accept())
    await page.getByRole('button', { name: 'End event' }).click()

    await expect(page).toHaveURL(`/e/${id}`)
    await expectEndedPage(page)
    const { data } = await db.from('events').select('closed_at').eq('id', id).single()
    expect(data.closed_at).not.toBeNull()
  })

  test('negative: cancelling the "end event" confirm leaves the event open', async ({ page }) => {
    const id = await freshEvent()
    await page.goto(`/e/${id}/edit`)
    page.once('dialog', (dialog) => dialog.dismiss())
    await page.getByRole('button', { name: 'End event' }).click()

    await expect(page).toHaveURL(`/e/${id}/edit`)
    const { data } = await db.from('events').select('closed_at').eq('id', id).single()
    expect(data.closed_at).toBeNull()
  })

  test('AC (negative): checking in to a closed event is blocked, in the app and in the database', async ({ page }) => {
    const id = await freshEvent({ closed_at: new Date().toISOString() })

    await page.goto(`/e/${id}`)
    await expectEndedPage(page)
    await expect(page.getByTestId('crowd-count')).toHaveText('0')

    const attempt = await insertCheckIn(id)
    expect(attempt.error).not.toBeNull()
    expect(await countCheckIns(id)).toBe(0)
  })

  test('US-5 AC3: a closed event no longer appears in browse', async ({ page }) => {
    const id = await freshEvent()
    await page.goto('/')
    await expect(browseRow(page, id)).toBeVisible()

    await db.from('events').update({ closed_at: new Date().toISOString() }).eq('id', id)

    await page.reload()
    await expect(page.getByTestId('event-list')).toBeVisible()
    await expect(browseRow(page, id)).toHaveCount(0)
  })
})

test.describe('US-3: optional end time (auto-close)', () => {
  test('AC: an end time can be set when creating, and the event page shows it', async ({ page }) => {
    const name = `Test End Time ${Date.now()}`
    await page.goto('/new')
    await page.getByLabel('Name').fill(name)
    await page.getByLabel('Place').fill('Quad')
    await page.getByLabel('Date & time').fill('2026-12-01T19:00')
    await page.getByLabel(/ends at/i).fill('2026-12-01T22:30')
    await page.getByRole('button', { name: 'Create event' }).click()
    await expect(page).toHaveURL(/\/e\/[0-9a-f-]{36}$/)
    created.push(page.url().split('/e/')[1])

    // 10:30 PM New York time on Dec 1, 2026 (EST, UTC-5)
    await expect(page.getByTestId('event-end-time')).toContainText(expectedTime('2026-12-02T03:30:00Z'))
  })

  test('negative: an end time before the start time is blocked with a message', async ({ page }) => {
    const place = `Backwards End ${Date.now()}`
    await page.goto('/new')
    await page.getByLabel('Name').fill('Backwards')
    await page.getByLabel('Place').fill(place)
    await page.getByLabel('Date & time').fill('2026-12-01T19:00')
    await page.getByLabel(/ends at/i).fill('2026-12-01T18:00')
    await page.getByRole('button', { name: 'Create event' }).click()

    await expect(page.getByRole('alert')).toContainText(/end/i)
    await expect(page).toHaveURL('/new')
    expect(await eventsAtPlace(place)).toBe(0)
  })

  test('AC: once the end time has passed, the event shows as ended and refuses check-ins', async ({ page }) => {
    const id = await freshEvent({ starts_at: minutesFromNow(-120), end_time: minutesFromNow(-10) })

    await page.goto(`/e/${id}`)
    await expectEndedPage(page)

    const attempt = await insertCheckIn(id)
    expect(attempt.error).not.toBeNull()
    expect(await countCheckIns(id)).toBe(0)
  })

  test('AC: an open page flips to ended by itself when the end time passes', async ({ page }) => {
    const id = await freshEvent({ starts_at: minutesFromNow(-30), end_time: new Date(Date.now() + 8_000).toISOString() })

    await page.goto(`/e/${id}`)
    await expect(page.getByRole('button', { name: /check in/i })).toBeVisible()

    await expect(page.getByTestId('event-status')).toHaveText('Ended', { timeout: 20_000 })
    await expect(page.getByRole('button', { name: /check in/i })).toHaveCount(0)
  })

  test('US-5 AC3: an event past its end time is not in browse, but one with a future end time is', async ({ page }) => {
    const past = await freshEvent({ starts_at: minutesFromNow(-120), end_time: minutesFromNow(-10) })
    const future = await freshEvent({ starts_at: minutesFromNow(-10), end_time: minutesFromNow(120) })

    await page.goto('/')
    await expect(browseRow(page, future)).toBeVisible()
    await expect(browseRow(page, past)).toHaveCount(0)
  })
})
