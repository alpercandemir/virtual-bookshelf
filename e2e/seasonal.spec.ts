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

test('birthday candles go out in turn, reveal a heart and can be relit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.setFixedTime(new Date(2027, 0, 24, 12));
  await page.goto('/');
  const cake = page.getByTestId('bookshelf-birthday-cake');
  await expect(cake).toBeInViewport({ ratio: 1 });
  const flames = cake.locator('.cake-flame');
  await expect(flames).toHaveCount(3);
  await expect(flames.first()).toHaveCSS('animation-name', 'candle-flicker');
  await cake.getByRole('button', { name: 'Blow out the birthday candles' }).click();
  await expect(cake.locator('.cake-smoke')).toHaveCount(3);
  await expect(flames.last()).toHaveCSS('opacity', '0');
  await expect(cake.locator('.cake-wish')).toHaveCSS('opacity', '1');
  await expect(cake.getByRole('status')).toContainText('Happy birthday!');
  await cake.getByRole('button', { name: 'Relight the birthday candles' }).click();
  await expect(flames.last()).toHaveCSS('opacity', '1');
  await expect(cake.locator('.cake-wish, .cake-smoke')).toHaveCount(0);
});

test('birthday cake works by keyboard with reduced motion and can be restored', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 0, 27, 12));
  await page.goto('/');
  const cake = page.getByTestId('bookshelf-birthday-cake');
  const blow = cake.getByRole('button', { name: 'Blow out the birthday candles' });
  await expect(cake.locator('.cake-flame').first()).toHaveCSS('animation-name', 'none');
  await blow.press('Enter');
  await expect(cake.locator('.cake-flame').last()).toHaveCSS('opacity', '0');
  await expect(cake.locator('.cake-wish')).toHaveCSS('animation-name', 'none');
  await expect(cake.locator('.cake-wish')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(blow).toBeFocused();
  await page.keyboard.press('Tab');
  const hide = cake.getByRole('button', { name: 'Hide birthday cake' });
  await expect(hide).toBeFocused();
  await hide.press('Enter');
  await expect(cake).toHaveCount(0);
  await page.getByTestId('account-menu-btn').click();
  await page.getByRole('menuitem', { name: 'Show birthday cake' }).click();
  await expect(blow).toBeVisible();
});

test('February waffle walks to the honey, leans in and walks home', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.setFixedTime(new Date(2027, 1, 14, 12));
  await page.goto('/');
  const waffle = page.getByTestId('bookshelf-february-waffle');
  const disturb = waffle.getByRole('button', { name: 'Disturb grumpy February waffle' });
  await expect(disturb).toBeInViewport({ ratio: 1 });
  const home = (await disturb.boundingBox())!;
  const pot = (await page.getByTestId('honeypot-trigger').boundingBox())!;
  await disturb.click();
  await expect(waffle.locator('.waffle-love-face')).toBeVisible();
  await expect(waffle.locator('.waffle-foot').first()).toHaveCSS('animation-name', /waffle-step/);
  await expect.poll(async () => (await disturb.boundingBox())!.x).toBeLessThan(home.x - 50);
  await expect(waffle.locator('.waffle-valentine > g')).toHaveCSS('opacity', '1');
  const besideHoney = (await disturb.boundingBox())!;
  expect(besideHoney.x).toBeGreaterThan(pot.x + pot.width / 2);
  expect(besideHoney.x).toBeLessThan(pot.x + pot.width);
  await expect(waffle.locator('.waffle-brows')).toBeVisible();
  expect((await disturb.boundingBox())!.x).toBeCloseTo(home.x);
});

test('February waffle shows love in place with reduced motion or a hidden pot', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 1, 14, 12));
  await page.goto('/');
  const waffle = page.getByTestId('bookshelf-february-waffle');
  const disturb = waffle.getByRole('button', { name: 'Disturb grumpy February waffle' });
  await disturb.press('Enter');
  await expect(waffle.locator('.waffle-hearts')).toBeVisible();
  await expect(waffle.locator('.waffle-hearts use').first()).toHaveCSS('animation-name', 'none');
  await expect(waffle).toHaveCSS('animation-name', 'none');
  await expect(disturb).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(waffle).toHaveCount(0);
  await page.getByTestId('honeypot-close-btn').press('Enter');
  await page.getByTestId('account-menu-btn').click();
  await page.getByRole('menuitem', { name: 'Show February waffle' }).click();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await disturb.click();
  await expect(waffle.locator('.waffle-love-face')).toBeVisible();
  await expect(waffle.locator('.waffle-feet')).toBeHidden();
  await expect(waffle).toHaveCSS('animation-name', 'none');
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
