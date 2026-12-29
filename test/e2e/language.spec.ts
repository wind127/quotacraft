import { expect, test } from '@playwright/test';

test('English scheduling keeps execution disabled in demo mode', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'English', exact: true }).click();
  await expect(page.locator('.task-status-label').first()).toHaveText('Queued');
  await expect(page.locator('.task-reason').filter({ hasText: 'Needs 27.0 pp' })).toHaveCount(1);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: 'Run queue automatically' })).toBeDisabled();
  await page.getByRole('button', { name: '中文', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: '自动推进任务队列' })).toBeDisabled();
});
