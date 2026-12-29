import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

async function createMeetingWithOverlap(page: Page): Promise<void> {
  await page.goto('/');
  await page.fill('#title', 'Best Times Meeting');
  await page.fill('#creatorName', 'Test Organizer');
  await page.click('button:has-text("Create Meeting")');
  await page.waitForURL(/\/meeting\/.*/);
  const meetingId = page.url().split('/').pop();

  for (const [name, start, end] of [['Ann', '09:00', '11:00'], ['Bob', '10:00', '12:00']]) {
    const response = await page.request.post('/api/availability', {
      data: {
        meeting_id: meetingId,
        participant_name: name,
        available_date: '2030-03-01',
        start_time: start,
        end_time: end,
      },
    });
    expect(response.status()).toBe(201);
  }
  await page.reload();
}

test.describe('Best times', () => {
  test('summarises the slot that suits the most people', async ({ page }) => {
    await createMeetingWithOverlap(page);

    const best = page.getByRole('region', { name: 'Best times' });
    await expect(best).toContainText('Friday, March 1, 2030, 10:00 AM - 11:00 AM');
    await expect(best).toContainText('Everyone can make it (2 of 2)');
  });

  test('adds a best time to a calendar without converting it', async ({ page }) => {
    await createMeetingWithOverlap(page);

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: /^Download calendar file/ }).click();
    const file = await (await download).path();
    const ics = await readFile(file, 'utf8');
    expect(ics).toContain('DTSTART:20300301T100000\r\n');
    expect(ics).toContain('DTEND:20300301T110000\r\n');
    expect(ics).toContain('SUMMARY:Best Times Meeting');
    expect(ics).not.toContain(page.url().split('/').pop());

    await page.evaluate(() => {
      window.open = (url) => {
        document.body.dataset.opened = String(url);
        return null;
      };
    });
    await page.getByRole('button', { name: /^Add to Google Calendar/ }).click();
    await expect(page.locator('body')).toHaveAttribute('data-opened', /dates=20300301T100000%2F20300301T110000$/);
  });

  test('copies the best times as plain text', async ({ page }) => {
    await createMeetingWithOverlap(page);
    await page.evaluate(() => {
      navigator.clipboard.writeText = async (text) => {
        document.body.dataset.copied = text;
      };
    });

    await page.getByRole('button', { name: 'Copy summary' }).click();

    await expect(page.getByText('Summary copied').first()).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute(
      'data-copied',
      /Best times for Best Times Meeting\n- Friday, March 1, 2030, 10:00 AM - 11:00 AM/
    );
  });

  test('says times carry no time zone where they are entered and shown', async ({ page }) => {
    await createMeetingWithOverlap(page);

    await expect(page.getByText('Times are shown as entered, with no time zone.')).toHaveCount(2);
    await expect(page.getByLabel('Start Time')).toHaveAccessibleDescription(/no time zone/);
  });
});
