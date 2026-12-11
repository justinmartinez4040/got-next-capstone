import { test, expect } from '@playwright/test'
import { db, deleteEvents, expectedTime, insertCheckIn, insertEvent, newDevice, uniqueName } from './helpers.js'

// US-3 AC5 — public or private setting
// US-4 — anyone with the link can see the event (including private ones)
// Written from the acceptance criteria in docs/02-prd.md §4 and §5.

const created = []
test.afterAll(async () => {
  await deleteEvents(created)
})

const browseRow = (page, id) => page.locator(`[data-testid="event-row"][data-event-id="${id}"]`)

async function createViaForm(page, { name, visibility }) {
  await page.goto('/new')
  await page.getByLabel('Name').fill(name)
  await page.getByLabel('Place').fill('Bird Library')
  await page.getByLabel('Date & time').fill('2026-12-03T20:00')
  if (visibility) await page.getByLabel(visibility).check()
  await page.getByRole('button', { name: 'Create event' }).click()
  await expect(page).toHaveURL(/\/e\/[0-9a-f-]{36}$/)
  const id = page.url().split('/e/')[1]
  created.push(id)
  return id
}

async function setVisibilityViaEdit(page, id, visibility) {
  await page.goto(`/e/${id}/edit`)
  await page.getByLabel(visibility).check()
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page).toHaveURL(`/e/${id}`)
}

test('AC: public is the default, and a public event appears in browse', async ({ page }) => {
  await page.goto('/new')
  await expect(page.getByLabel('Public')).toBeChecked()
  await expect(page.getByLabel('Private')).not.toBeChecked()

  const name = uniqueName('Public')
  const id = await createViaForm(page, { name })

  await page.goto('/')
  await expect(browseRow(page, id).getByTestId('row-name')).toHaveText(name)
})

test('AC: a private event is reachable by its link, by someone on another device', async ({ page, browser }) => {
  const name = uniqueName('Private Link')
  const id = await createViaForm(page, { name, visibility: 'Private' })
  const shareUrl = await page.getByTestId('share-link').inputValue()
  await expect(page.getByTestId('private-tag')).toBeVisible()

  const stranger = await newDevice(browser)
  await stranger.goto(shareUrl)
  await expect(stranger.getByTestId('event-name')).toHaveText(name)
  await expect(stranger.getByTestId('event-time')).toHaveText(expectedTime('2026-12-04T01:00:00Z'))
  await expect(stranger.getByTestId('crowd-count')).toHaveText('0')
  await stranger.context().close()
})

test('AC (negative): a private event does not appear in browse, even when it is the busiest', async ({ page }) => {
  const id = await insertEvent({ name: uniqueName('Private Busy'), is_public: false })
  created.push(id)
  for (let i = 0; i < 12; i++) expect((await insertCheckIn(id)).error).toBeNull()

  await page.goto('/')
  await expect(page.getByTestId('event-list')).toBeVisible()
  await expect(browseRow(page, id)).toHaveCount(0)
})

test('AC: switching an event to private in edit hides it from browse; switching back shows it again', async ({ page }) => {
  const id = await createViaForm(page, { name: uniqueName('Flip') })

  await setVisibilityViaEdit(page, id, 'Private')
  const { data } = await db.from('events').select('is_public').eq('id', id).single()
  expect(data.is_public).toBe(false)
  await page.goto('/')
  await expect(page.getByTestId('event-list')).toBeVisible()
  await expect(browseRow(page, id)).toHaveCount(0)

  await setVisibilityViaEdit(page, id, 'Public')
  await page.goto('/')
  await expect(browseRow(page, id)).toBeVisible()
})
