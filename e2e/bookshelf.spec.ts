import { promises as files } from 'node:fs';
import { expect, test } from '@playwright/test';

test.describe('The Virtual Bookshelf — Primary E2E User Flows', () => {
  test('full lifecycle: register, customize shelf, search/manual add, inspect 3D cover, reorder & persist across reload, remove, logout/login', async ({
    page,
    browserName,
  }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile-viewport';
    const username = `e2e_${browserName}_${isMobile ? 'm' : 'd'}_${Date.now()}`;
    const password = 'LibraryPassword123';

    await page.goto('/');

    // 1. Register a fresh isolated account (with curated classics)
    await page.getByRole('button', { name: 'Create Account' }).click();
    await page.getByLabel('Username').fill(username);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Create My Bookshelf' }).click();

    // Bookshelf renders as physical cabinet with books
    const cabinet = page.getByTestId('bookshelf-cabinet');
    await expect(cabinet).toBeVisible();
    await expect(cabinet).toHaveAttribute('data-theme', 'walnut');

    // Verify books have distinct heights/widths on the shelf
    const duneSpine = page.locator('button[aria-label^="Dune by Frank Herbert"]');
    const calvinoSpine = page.locator('button[aria-label^="Invisible Cities by Italo Calvino"]');
    await expect(duneSpine).toBeVisible();
    await expect(calvinoSpine).toBeVisible();

    const duneBox = await duneSpine.boundingBox();
    const calvinoBox = await calvinoSpine.boundingBox();
    expect(duneBox).not.toBeNull();
    expect(calvinoBox).not.toBeNull();
    expect(duneBox!.width).toBeGreaterThan(calvinoBox!.width);
    expect(duneBox!.height).toBeGreaterThan(calvinoBox!.height);

    // On phones, one compartment fits the viewport and the map reaches the rest.
    if (isMobile) {
      const cabinetBox = await cabinet.boundingBox();
      expect(cabinetBox!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
      const compartment = page.locator('.shelf-compartment:visible');
      await expect(compartment).toHaveCount(1);
      expect((await compartment.boundingBox())!.width).toBeGreaterThan(cabinetBox!.width * 0.8);
      await page.getByRole('button', { name: 'Show Upper Right' }).click();
      await expect(page.getByRole('button', { name: /^Meditations by/ })).toBeVisible();
      return;
    }

    // 2. Customize shelf: change wood finish to European Oak & add a 4th shelf level
    await page.getByTestId('open-customizer-btn').click();
    await page.getByRole('button', { name: /European Oak/i }).click();
    await page.getByRole('button', { name: '4', exact: true }).click();
    await page.getByRole('button', { name: 'Apply Changes' }).click();

    await expect(cabinet).toHaveAttribute('data-theme', 'oak');
    await page.reload();
    await expect(page.getByTestId('bookshelf-cabinet')).toHaveAttribute('data-theme', 'oak');

    // 3. Add a custom book manually & verify immediate arrival + persistence
    await page.getByTestId('open-search-btn').click();
    await page.getByRole('button', { name: /Manual Entry/i }).click();
    await expect(page.getByTestId('manual-book-modal')).toBeVisible();
    await page.getByTestId('manual-title-input').fill('The Library of Babel');
    await page.getByTestId('manual-author-input').fill('Jorge Luis Borges');
    await page.getByTestId('manual-submit-btn').click();

    const addedSpine = page.locator('button[aria-label^="The Library of Babel by Jorge Luis Borges"]');
    await expect(addedSpine).toBeVisible();

    // 4. Click book spine -> 3D Book Reveal Modal -> check metadata, estimated badge, & move shelf
    await addedSpine.click();
    const modal = page.getByTestId('book-reveal-modal');
    await expect(modal).toBeVisible();
    await expect(modal.getByText('Estimated Dimensions')).toBeVisible();

    // Rotate 3D book to inspect spine & back
    await modal.getByRole('button', { name: 'Inspect Spine' }).click();
    await modal.getByRole('button', { name: 'Turn to Front Cover' }).click();

    // Move book to another shelf compartment using accessible Shelf Position controls
    await modal.getByRole('button', { name: 'Shelf Position' }).click();
    const select = modal.locator('#move-compartment-select');
    const optionValues = await select.locator('option').evaluateAll((opts) =>
      opts.map((o) => (o as HTMLOptionElement).value)
    );
    const destCompId = optionValues[optionValues.length - 1];
    await select.selectOption(destCompId);
    await modal.getByRole('button', { name: 'Return to Shelf' }).click();

    // Verify new compartment placement survives full page reload!
    await page.reload();
    const destCompartment = page.getByTestId(`compartment-${destCompId}`);
    await expect(
      destCompartment.locator('button[aria-label^="The Library of Babel by Jorge Luis Borges"]')
    ).toBeVisible();

    // 5. Drag-and-drop reorder within Shelf 1 (drag Moby-Dick before Dune) & verify survives reload
    const firstComp = page.locator('[data-testid^="compartment-"]').first();
    const firstCompBooksBefore = await firstComp
      .locator('.book-slot')
      .evaluateAll((els) => els.map((e) => e.getAttribute('data-book-id')));
    expect(firstCompBooksBefore.length).toBeGreaterThanOrEqual(3);

    const sourceEl = firstComp.locator('.book-slot').nth(1).locator('button');
    const targetEl = firstComp.locator('.book-slot').nth(0).locator('button');
    const srcBox = await sourceEl.boundingBox();
    const tgtBox = await targetEl.boundingBox();
    if (srcBox && tgtBox) {
      await page.mouse.move(srcBox.x + srcBox.width / 2, srcBox.y + srcBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(tgtBox.x + 4, tgtBox.y + tgtBox.height / 2, { steps: 12 });
      await page.mouse.up();
      await page.waitForTimeout(450);
    }

    await page.reload();
    await expect(
      page.locator('[data-testid^="compartment-"]').first().locator('.book-slot').first()
    ).toBeVisible();
    const firstCompBooksAfter = await page
      .locator('[data-testid^="compartment-"]')
      .first()
      .locator('.book-slot')
      .evaluateAll((els) => els.map((e) => e.getAttribute('data-book-id')));
    expect(firstCompBooksAfter[0]).toBe(firstCompBooksBefore[1]);

    // 6. Remove the manually added book & verify persisted removal
    await page
      .locator('button[aria-label^="The Library of Babel by Jorge Luis Borges"]')
      .click();
    await page.getByTestId('remove-book-btn').click();
    await page.getByTestId('confirm-remove-book-btn').click();
    await expect(
      page.locator('button[aria-label^="The Library of Babel by Jorge Luis Borges"]')
    ).toHaveCount(0);

    await page.reload();
    await expect(
      page.locator('button[aria-label^="The Library of Babel by Jorge Luis Borges"]')
    ).toHaveCount(0);

    // 7. Search modal opens & queries live catalog cleanly
    await page.getByTestId('open-search-btn').click();
    await expect(page.getByTestId('book-search-modal')).toBeVisible();
    await page.getByTestId('book-search-input').fill('9780141439518');
    await page.getByTestId('book-search-submit').click();
    await expect(page.locator('[data-testid^="search-result-"]').first()).toBeVisible({
      timeout: 15_000,
    });
    await page.keyboard.press('Escape');

    // 8. Logout & Login persistence check
    await page.getByTestId('account-menu-btn').click();
    await page.getByTestId('logout-btn').click();
    await expect(page.getByRole('button', { name: 'Enter My Library' })).toBeVisible();

    await page.getByLabel('Username').fill(username);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Enter My Library' }).click();
    await expect(page.getByTestId('bookshelf-cabinet')).toHaveAttribute('data-theme', 'oak');
  });

  test('auto-arranges the whole bookshelf by author last name across compartments and persists across reload', async ({
    page,
    browserName,
  }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile-viewport', 'Desktop sorting flow');
    const username = `e2e_sort_${browserName}_${Date.now()}`;

    await page.goto('/');
    await page.getByRole('button', { name: 'Create Account' }).click();
    await page.getByLabel('Username').fill(username);
    await page.getByLabel('Password').fill('LibraryPassword123');
    await page.getByRole('button', { name: 'Create My Bookshelf' }).click();
    await expect(page.getByTestId('bookshelf-cabinet')).toBeVisible();

    await page.getByTestId('open-customizer-btn').click();
    await page.getByTestId('sort-shelf-author-last-name').click();
    await expect(page.getByText('Arranged bookshelf by author last name.')).toBeVisible();
    await page.getByRole('button', { name: 'Close customizer' }).click();

    const readShelfOrder = async () =>
      page
        .locator('[data-testid^="compartment-"] .book-slot button')
        .evaluateAll((buttons) =>
          buttons.map((b) => b.getAttribute('aria-label') ?? '')
        );

    const orderedBeforeReload = await readShelfOrder();
    expect(orderedBeforeReload.length).toBeGreaterThanOrEqual(10);
    // Christopher Alexander (Alexander) comes before Marcus Aurelius (Aurelius) and Jane Austen (Austen),
    // and all of them come before Leo Tolstoy (Tolstoy) and Carlos Ruiz Zafón (Zafón) across the whole shelf.
    expect(orderedBeforeReload[0]).toMatch(/^A Pattern Language by Christopher Alexander/);
    expect(orderedBeforeReload[1]).toMatch(/^Meditations by Marcus Aurelius/);
    expect(orderedBeforeReload[2]).toMatch(/^Pride and Prejudice by Jane Austen/);
    expect(orderedBeforeReload[orderedBeforeReload.length - 1]).toMatch(
      /^The Shadow of the Wind by Carlos Ruiz Zafón/
    );

    await page.reload();
    await expect(page.getByTestId('bookshelf-cabinet')).toBeVisible();
    const orderedAfterReload = await readShelfOrder();
    expect(orderedAfterReload).toEqual(orderedBeforeReload);
  });
});

test('reviews a two-row import, shares a shelf, and restores a backup on mobile', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-viewport', 'Mobile workflow');
  const username = `e2e_scan_${Date.now()}`;
  await page.route('**/api/books/scan-shelf/status', (route) =>
    route.fulfill({ json: { enabled: true, model: 'test' } })
  );
  await page.route('**/api/books/scan-shelf', (route) => route.fulfill({
    json: {
      model: 'test',
      cached: false,
      detectedCount: 2,
      matchedCount: 0,
      books: [
        { scanId: 'front', shelfRow: 1, position: 1, detectedTitle: 'The Orchard', detectedAuthor: 'Alex Lee' },
        { scanId: 'back', shelfRow: 2, position: 1, detectedTitle: 'A Garden of Paper', detectedAuthor: 'Sam Kaya' },
      ].map((book) => ({
        ...book, language: null, spineColorHex: null, confidence: 'high', matchStatus: 'unmatched', matches: [],
      })),
    },
  }));

  await page.goto('/');
  await page.getByRole('button', { name: 'Create Account' }).click();
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill('LibraryPassword123');
  await page.getByLabel('Stock with classic sample editions').uncheck();
  await page.getByRole('button', { name: 'Create My Bookshelf' }).click();

  await page.getByTestId('open-search-btn').click();
  await page.getByTestId('scan-photo-tab-btn').click();
  await page.getByTestId('shelf-photo-input').setInputFiles({
    name: 'rows.png',
    mimeType: 'image/png',
    buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aLdUAAAAASUVORK5CYII=', 'base64'),
  });
  await page.getByTestId('analyze-shelf-btn').click();
  await page.getByLabel('Keep photo layout').check();
  const first = await page.getByLabel('Photo row 1').inputValue();
  const second = await page.getByLabel('Photo row 2').inputValue();
  expect(first).not.toBe(second);
  await page.getByRole('button', { name: 'Shelve 2 Books' }).click();

  await expect(page.getByTestId('book-search-modal')).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId(`compartment-${first}`).getByRole('button', { name: /^The Orchard by Alex Lee/ })).toBeVisible();
  await page.getByRole('button', { name: 'Show Main Gallery' }).click();
  await expect(page.getByTestId(`compartment-${second}`).getByRole('button', { name: /^A Garden of Paper by Sam Kaya/ })).toBeVisible();

  await page.getByTestId('account-menu-btn').click();
  await page.getByRole('menuitem', { name: 'Share shelf' }).click();
  const preview = page.getByRole('img', { name: 'Image of My Personal Library' });
  await expect(preview).toBeVisible();
  await expect.poll(() => preview.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(1000);
  const [shelfImage] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download PNG' }).click(),
  ]);
  expect(shelfImage.suggestedFilename()).toBe('My-Personal-Library.png');
  const png = await files.readFile(await shelfImage.path());
  expect(png.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  await page.getByRole('button', { name: 'Close share dialog' }).click();
  await expect(preview).toHaveCount(0);

  await page.getByTestId('account-menu-btn').click();
  const [backup] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: 'Download library backup' }).click(),
  ]);
  expect(backup.suggestedFilename()).toBe('bookshelf-backup.json');
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('menuitem', { name: 'Restore shelves as copies' }).click(),
  ]);
  await chooser.setFiles({
    name: backup.suggestedFilename(),
    mimeType: 'application/json',
    buffer: await files.readFile(await backup.path()),
  });
  await expect(page.getByText('Restored 1 shelf as copies.')).toBeVisible();
  const library = await page.request.get('/api/bookshelves');
  expect((await library.json()).bookshelves).toHaveLength(2);
});

test('hides a cleared shelf section name after saving and reloading', async ({ page }, testInfo) => {
  const phone = testInfo.project.name === 'mobile-viewport';
  const registration = await page.request.post('/api/auth/register', {
    data: {
      username: `label_${phone ? 'phone' : 'desktop'}_${Date.now()}`,
      password: 'LibraryPassword123',
      seedSamples: false,
    },
  });
  expect(registration.ok()).toBe(true);
  await page.goto('/');

  const cabinet = page.getByTestId('bookshelf-cabinet');
  const plaques = cabinet.locator('.shelf-brass-plaque:visible');
  const map = page.getByRole('navigation', { name: 'Bookcase map' });
  await expect(plaques.getByText('Upper Left', { exact: true })).toBeVisible();
  if (phone) await expect(map.getByText('Upper Left', { exact: true })).toBeVisible();

  if (phone) {
    await page.getByTestId('account-menu-btn').click();
    await page.getByRole('menuitem', { name: 'Customize bookshelf' }).click();
  } else {
    await page.getByTestId('open-customizer-btn').click();
  }
  const customizer = page.getByRole('dialog', { name: 'Customize Bookshelf' });
  await customizer.getByRole('button', { name: 'Architecture & Sort' }).click();
  await customizer.getByPlaceholder('Compartment 1 plaque label').first().fill('');
  await customizer.getByRole('button', { name: 'Apply Changes' }).click();
  await expect(customizer).toBeHidden();
  await page.reload();

  await expect(cabinet).toBeVisible();
  await expect(plaques.getByText(/^(Upper Left|Level 1, column 1)$/)).toHaveCount(0);
  if (phone) {
    await expect(map.getByText('Level 1, column 1', { exact: true })).toHaveCount(0);
    await expect(map.getByText('1 of 5 compartments')).toBeVisible();
    await map.getByRole('button', { name: 'Show Upper Right' }).click();
    await expect(plaques.getByText('Upper Right', { exact: true })).toBeVisible();
    const unnamedCompartment = map.getByRole('button', { name: 'Show Level 1, column 1' });
    await unnamedCompartment.click();
    await expect(unnamedCompartment).toHaveAttribute('aria-pressed', 'true');
  }
});

test('locates a book across bookcases and opens details separately', async ({ page }, testInfo) => {
  const phone = testInfo.project.name === 'mobile-viewport';
  const username = 'browse_' + (phone ? 'phone_' : 'desktop_') + Date.now();
  const registration = await page.request.post('/api/auth/register', {
    data: { username, password: 'LibraryPassword123', seedSamples: false },
  });
  expect(registration.ok()).toBe(true);
  const creation = await page.request.post('/api/bookshelves', {
    data: { name: 'Living room', seedSamples: true },
  });
  expect(creation.ok()).toBe(true);
  await page.goto('/');
  const find = async (title: string) => {
    await page.getByRole('button', { name: 'Find in my library' }).click();
    await page.getByTestId('library-search-palette').getByRole('textbox').fill(title);
  };
  await find('Meditations');
  await page.getByRole('button', { name: 'Show Meditations on shelf' }).click();
  await expect(page.getByRole('heading', { name: 'Living room' })).toBeVisible();
  const located = page.locator('[data-located] button');
  await expect(located).toBeFocused();
  await expect(located).toHaveAccessibleName(/^Meditations by/);
  await expect(page.locator('.shelf-selection')).toContainText('Living room · Shelf 1B · 1st from left');
  await expect(page.getByTestId('book-reveal-modal')).toHaveCount(0);
  if (phone) await expect(page.getByRole('button', { name: 'Show Shelf 1B' })).toHaveAttribute('aria-pressed', 'true');

  if (phone) {
    const row = page.locator('.shelf-compartment:visible');
    const bounds = (await row.boundingBox())!;
    const point = { x: bounds.x + 160, y: bounds.y + 16 };
    const touch = await page.context().newCDPSession(page);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...point, x: point.x - 90 }] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await touch.detach();
    await expect(page.getByRole('button', { name: 'Show Shelf 2', exact: true })).toHaveAttribute('aria-pressed', 'true');
  }
  await find('Dune');
  await page.getByTestId('library-search-palette').getByRole('textbox').press('Enter');
  await expect(located).toHaveAccessibleName(/^Dune by/);
  await page.locator('.shelf-selection').getByRole('button', { name: 'Open details' }).click();
  await expect(page.getByRole('dialog', { name: 'Book details for Dune' })).toBeVisible();
  await page.keyboard.press('Escape');
  await find('Meditations');
  await page.getByRole('button', { name: 'Open details for Meditations' }).press('Enter');
  await expect(page.getByRole('dialog', { name: 'Book details for Meditations' })).toBeVisible();
});
