import { expect, test } from '@playwright/test';

test('visitors can switch between the classic and V2 sign-in pages', async ({ page }) => {
  await page.route('**/api/auth/me', (route) => route.fulfill({ json: { user: null } }));
  await page.goto('/');
  await page.getByRole('link', { name: 'Preview the V2 design' }).click();
  await expect(page).toHaveURL('/v2');
  await page.getByRole('link', { name: 'Back to the classic edition' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('button', { name: 'Enter My Library' })).toBeVisible();
});
