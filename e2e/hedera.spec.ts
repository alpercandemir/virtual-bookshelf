import { expect, test } from '@playwright/test';

test('March ivy grows on the visible shelf, blooms on demand and can be restored', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 2, 15));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const shelf = {
    id: 'march', name: 'March', tag: null, userId: 'reader', ordering: 0,
    roomTheme: 'antique-study', visualTheme: 'walnut', configuration: {},
    compartments: [0, 1].map(row => ({
      id: String(row), bookshelfId: 'march', row, column: 0, ordering: row,
      widthRatio: 1, heightPx: 250 + row * 60, settings: { label: `Row ${row + 1}` }, books: [],
    })),
  };
  await page.route('**/api/auth/me', route =>
    route.fulfill({ json: { user: { id: 'reader', username: 'Reader' } } })
  );
  await page.route('**/api/bookshelves', route =>
    route.fulfill({ json: { bookshelves: [shelf] } })
  );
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
