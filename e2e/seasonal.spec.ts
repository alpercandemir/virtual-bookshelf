import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const shelf = {
    id: 'seasonal', name: 'Seasonal', tag: null, userId: 'reader', ordering: 0,
    roomTheme: 'antique-study', visualTheme: 'walnut', configuration: {},
    compartments: [0, 1].map(row => ({
      id: String(row), bookshelfId: 'seasonal', row, column: 0, ordering: row,
      widthRatio: 1, heightPx: 250 + row * 60, settings: { label: `Row ${row + 1}` }, books: [],
    })),
  };
  await page.route('**/api/auth/me', route =>
    route.fulfill({ json: { user: { id: 'reader', username: 'Reader' } } })
  );
  await page.route('**/api/bookshelves', route =>
    route.fulfill({ json: { bookshelves: [shelf] } })
  );
});

test('March ivy grows on the visible shelf, blooms on demand and can be restored', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 2, 15));
  await page.goto('/');

  const ivy = page.getByTestId('bookshelf-march-hedera');
  const bloom = ivy.getByRole('button', { name: 'Bloom March Hedera' });
  const leaf = ivy.locator('.hedera-leaf').first();
  await expect(leaf).toBeVisible();
  await expect(ivy.locator('.hedera-stem').first()).toHaveCSS('animation-name', 'none');
  await expect(bloom).toHaveAttribute('aria-pressed', 'false');
  await bloom.press('Enter');
  await expect(ivy.locator('.hedera-bee')).toBeVisible();
  await expect(ivy.locator('.hedera-runners .hedera-blossoms').first()).toHaveCSS('opacity', '1');

  const next = page.getByRole('button', { name: 'Next compartment' });
  if (await next.isVisible()) {
    const vines = ivy.locator('.hedera-runners');
    const initial = await vines.getAttribute('viewBox');
    await next.click();
    await expect(vines).not.toHaveAttribute('viewBox', initial!);
  }

  await bloom.click();
  await expect(ivy.locator('.hedera-bee')).toHaveCount(0);
  await expect(leaf).toBeVisible();
  await ivy.getByRole('button', { name: 'Hide March Hedera' }).click();
  await expect(ivy).toHaveCount(0);
  await page.getByTestId('account-menu-btn').click();
  await page.getByRole('menuitem', { name: 'Show March Hedera' }).click();
  await expect(leaf).toBeVisible();
});

test('May sandwich can be eaten, refilled, hidden and restored with reduced motion', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 4, 15));
  await page.goto('/');
  const plate = page.getByTestId('bookshelf-may-sandwich');
  const bite = plate.getByRole('button', { name: /Take a bite/ });
  await expect(plate).toBeInViewport({ ratio: 1 });
  await bite.press('Enter');
  await expect(plate.getByRole('status')).toHaveText('Two bites left.');
  await expect(plate.locator('.may-crumb').first()).toHaveCSS('animation-name', 'none');
  await bite.click();
  await bite.click();
  await expect(plate.locator('.may-heart')).toBeVisible();
  await plate.getByRole('button', { name: 'Serve another May sandwich' }).press('Space');
  await expect(bite).toBeFocused();
  await page.keyboard.press('Tab');
  const hide = plate.getByRole('button', { name: 'Hide May sandwich' });
  await expect(hide).toBeFocused();
  await hide.press('Enter');
  await expect(plate).toHaveCount(0);
  await page.getByTestId('account-menu-btn').click();
  await page.getByRole('menuitem', { name: 'Show May sandwich' }).click();
  await expect(bite).toBeVisible();
});
