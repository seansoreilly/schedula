import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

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
});
