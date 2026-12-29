import { test, expect } from '@playwright/test';

test('remembers a meeting only when asked, lists it on the home page and clears it', async ({ page }) => {
  await page.goto('/');
  await page.fill('#title', 'Remembered Meeting');
  await page.fill('#creatorName', 'Test Organizer');
  await page.click('button:has-text("Create Meeting")');
  await page.waitForURL(/\/meeting\/.*/);
  const meetingPath = new URL(page.url()).pathname;
  const home = page.getByRole('link', { name: 'Schedula' });
  const heading = page.getByRole('heading', { name: 'Meetings remembered on this device' });

  const checkbox = page.getByLabel('Remember this meeting on this device');
  await expect(checkbox).not.toBeChecked();
  await home.click();
  await expect(heading).toHaveCount(0);

  await page.goto(meetingPath);
  await checkbox.check();
  await home.click();
  await expect(page.getByRole('link', { name: 'Remembered Meeting' })).toHaveAttribute('href', meetingPath);

  await page.getByRole('button', { name: 'Clear list' }).click();
  await expect(heading).toHaveCount(0);
  // The owner token is separate: clearing the list must not take away editing.
  await page.goto(meetingPath);
  await expect(checkbox).not.toBeChecked();
  await expect(page.getByRole('button', { name: 'Edit meeting title' })).toHaveCount(1);
});
