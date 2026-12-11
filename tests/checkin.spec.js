import { test, expect } from '@playwright/test'
import { countCheckIns, deleteEvents, insertCheckIn, insertEvent, newDevice } from './helpers.js'

// US-1 — Check in to an event
// US-2 — See the live crowd count
// Written from the acceptance criteria in docs/02-prd.md §5.

const created = []
test.afterAll(async () => {
  await deleteEvents(created)
})

async function freshEvent(fields) {
  const id = await insertEvent(fields)
  created.push(id)
  return id
}

const checkInButton = (page) => page.getByTestId('checkin-button')
const crowdCount = (page) => page.getByTestId('crowd-count')
const browseRow = (page, id) => page.locator(`[data-testid="event-row"][data-event-id="${id}"]`)

test.describe('US-1: check in', () => {
  test('AC1: tapping "Check in" records my check-in and the count goes up by 1', async ({ page }) => {
    const id = await freshEvent()
    await page.goto(`/e/${id}`)
    await expect(crowdCount(page)).toHaveText('0')
    await expect(checkInButton(page)).toHaveAccessibleName(/check in/i)

    await checkInButton(page).click()

    await expect(crowdCount(page)).toHaveText('1')
    await expect(checkInButton(page)).toHaveAccessibleName(/you're in/i)
    expect(await countCheckIns(id)).toBe(1)
  })

  test('AC1: after a reload the page still shows I am checked in', async ({ page }) => {
    const id = await freshEvent()
    await page.goto(`/e/${id}`)
    await checkInButton(page).click()
    await expect(crowdCount(page)).toHaveText('1')

    await page.reload()

    await expect(checkInButton(page)).toHaveAccessibleName(/you're in/i)
    await expect(crowdCount(page)).toHaveText('1')
  })

  test('AC2 (negative): a second tap from the same device is blocked with a friendly message and the count stays the same', async ({ page }) => {
    const id = await freshEvent()
    await page.goto(`/e/${id}`)
    await checkInButton(page).click()
    await expect(crowdCount(page)).toHaveText('1')

    await checkInButton(page).click()

    await expect(page.getByTestId('checkin-message')).toContainText(/already/i)
    await expect(crowdCount(page)).toHaveText('1')
    expect(await countCheckIns(id)).toBe(1)
  })

  test('AC2 (negative): the same device in a second tab is still blocked', async ({ page, context }) => {
    const id = await freshEvent()
    await page.goto(`/e/${id}`)
    await checkInButton(page).click()
    await expect(crowdCount(page)).toHaveText('1')

    const secondTab = await context.newPage()
    await secondTab.goto(`/e/${id}`)
    await expect(checkInButton(secondTab)).toHaveAccessibleName(/you're in/i)
    await checkInButton(secondTab).click()

    await expect(secondTab.getByTestId('checkin-message')).toContainText(/already/i)
    await expect(crowdCount(secondTab)).toHaveText('1')
    expect(await countCheckIns(id)).toBe(1)
  })

  test('AC2 (negative): the database refuses a second check-in from the same device, even without the app', async () => {
    const id = await freshEvent()
    const device = `dup-${crypto.randomUUID()}`

    const first = await insertCheckIn(id, device)
    expect(first.error).toBeNull()
    const second = await insertCheckIn(id, device)
    expect(second.error).not.toBeNull()

    expect(await countCheckIns(id)).toBe(1)
  })

  test('a different device can still check in, so the count reaches 2', async ({ page, browser }) => {
    const id = await freshEvent()
    await page.goto(`/e/${id}`)
    await checkInButton(page).click()
    await expect(crowdCount(page)).toHaveText('1')

    const phone2 = await newDevice(browser)
    await phone2.goto(`/e/${id}`)
    await expect(checkInButton(phone2)).toHaveAccessibleName(/check in/i)
    await checkInButton(phone2).click()

    await expect(crowdCount(phone2)).toHaveText('2')
    expect(await countCheckIns(id)).toBe(2)
    await phone2.context().close()
  })
})

test.describe('US-2: live crowd count', () => {
  test('AC1: the event page count updates when someone else checks in, without a refresh', async ({ page, browser }) => {
    const id = await freshEvent()
    await page.goto(`/e/${id}`)
    await expect(crowdCount(page)).toHaveText('0')

    let reloads = 0
    page.on('framenavigated', (frame) => { if (frame === page.mainFrame()) reloads++ })

    const phone2 = await newDevice(browser)
    await phone2.goto(`/e/${id}`)
    await checkInButton(phone2).click()
    await expect(crowdCount(phone2)).toHaveText('1')

    // The first page was never reloaded, but its number still changed.
    await expect(crowdCount(page)).toHaveText('1', { timeout: 10_000 })
    expect(reloads).toBe(0)
    await phone2.context().close()
  })

  test('AC1: the browse list count updates on its own too', async ({ page }) => {
    const id = await freshEvent()
    await page.goto('/')
    await expect(browseRow(page, id).getByTestId('row-count')).toHaveText('0')

    let reloads = 0
    page.on('framenavigated', (frame) => { if (frame === page.mainFrame()) reloads++ })

    expect((await insertCheckIn(id)).error).toBeNull()
    expect((await insertCheckIn(id)).error).toBeNull()

    await expect(browseRow(page, id).getByTestId('row-count')).toHaveText('2', { timeout: 10_000 })
    expect(reloads).toBe(0)
  })

  test('AC2: an event with zero check-ins shows "0", not a blank', async ({ page }) => {
    const id = await freshEvent()

    await page.goto(`/e/${id}`)
    await expect(crowdCount(page)).toHaveText('0')

    await page.goto('/')
    await expect(browseRow(page, id).getByTestId('row-count')).toHaveText('0')
  })
})
