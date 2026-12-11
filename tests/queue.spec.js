import { test, expect } from '@playwright/test'
import { deleteEvents, insertEvent, newDevice, uniqueName } from './helpers.js'

// US-6 — Optional ordered check-in (queue)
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

const queueToggle = (page) => page.getByLabel(/queue/i)
const entries = (page) => page.getByTestId('queue-entry')

async function setQueueViaEdit(page, id, on) {
  await page.goto(`/e/${id}/edit`)
  await queueToggle(page).setChecked(on)
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page).toHaveURL(`/e/${id}`)
}

async function checkIn(page, id, expectedCount) {
  await page.goto(`/e/${id}`)
  await page.getByTestId('checkin-button').click()
  await expect(page.getByTestId('crowd-count')).toHaveText(String(expectedCount))
}

test('AC1: the queue is off by default, and a check-in only adds to the count', async ({ page }) => {
  await page.goto('/new')
  await expect(queueToggle(page)).not.toBeChecked()

  await page.getByLabel('Name').fill(uniqueName('Queue Default'))
  await page.getByLabel('Place').fill('Archbold Gym')
  await page.getByLabel('Date & time').fill('2026-12-02T18:00')
  await page.getByRole('button', { name: 'Create event' }).click()
  await expect(page).toHaveURL(/\/e\/[0-9a-f-]{36}$/)
  const id = page.url().split('/e/')[1]
  created.push(id)

  await page.goto(`/e/${id}/edit`)
  await expect(queueToggle(page)).not.toBeChecked()

  await checkIn(page, id, 1)
  await expect(page.getByTestId('queue-list')).toHaveCount(0)
  await expect(entries(page)).toHaveCount(0)
})

test('AC2: with the queue on, each check-in joins an ordered, timestamped list anyone can see', async ({ page, browser }) => {
  const id = await freshEvent()
  await setQueueViaEdit(page, id, true)
  await expect(page.getByTestId('queue-list')).toBeVisible()
  await expect(entries(page)).toHaveCount(0)

  const first = await newDevice(browser)
  const second = await newDevice(browser)
  await checkIn(first, id, 1)
  await checkIn(second, id, 2)

  // A third person who never checked in sees the same list, in order.
  const viewer = await newDevice(browser)
  await viewer.goto(`/e/${id}`)
  await expect(entries(viewer)).toHaveCount(2)
  const times = await viewer.getByTestId('queue-entry').locator('time').evaluateAll((els) =>
    els.map((el) => el.getAttribute('datetime')),
  )
  expect(times).toHaveLength(2)
  for (const t of times) expect(Number.isNaN(Date.parse(t))).toBe(false)
  expect(Date.parse(times[0])).toBeLessThanOrEqual(Date.parse(times[1]))

  // Each device sees itself in its own spot: first in #1, second in #2.
  await first.reload()
  await expect(entries(first).nth(0)).toContainText(/you/i)
  await expect(entries(first).nth(1)).not.toContainText(/you/i)
  await second.reload()
  await expect(entries(second).nth(1)).toContainText(/you/i)
  await expect(entries(second).nth(0)).not.toContainText(/you/i)

  for (const p of [first, second, viewer]) await p.context().close()
})

test('AC1 (negative): someone who checked in while the queue was off is not added to the list later', async ({ page, browser }) => {
  const id = await freshEvent()
  const early = await newDevice(browser)
  await checkIn(early, id, 1)

  await setQueueViaEdit(page, id, true)
  await checkIn(page, id, 2)

  await expect(entries(page)).toHaveCount(1)
  await expect(entries(page).first()).toContainText(/you/i)
  await early.context().close()
})

test('turning the queue back off hides the list but keeps the count', async ({ page }) => {
  const id = await freshEvent({ queue_enabled: true })
  await checkIn(page, id, 1)
  await expect(entries(page)).toHaveCount(1)

  await setQueueViaEdit(page, id, false)

  await expect(page.getByTestId('queue-list')).toHaveCount(0)
  await expect(page.getByTestId('crowd-count')).toHaveText('1')
})
