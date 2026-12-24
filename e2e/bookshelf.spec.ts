import { randomUUID } from 'node:crypto';
import { promises as files } from 'node:fs';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

async function createReader(request: APIRequestContext, { seedSamples = false } = {}) {
  // The request fixture has its own cookie jar. The browser stays signed out.
  const admin = await request.post('/api/auth/login', {
    data: { username: 'admin', password: process.env.E2E_ADMIN_PASSWORD },
  });
  await expect(admin).toBeOK();
  const reader = { username: 'reader_' + randomUUID().slice(0, 16), password: randomUUID() };
  const created = await request.post('/api/admin/users', { data: { ...reader, seedSamples } });
  await expect(created).toBeOK();
  expect((await created.json()).user).toMatchObject({ username: reader.username, isAdmin: false });
  return reader;
}

async function signIn(page: Page, reader: { username: string; password: string }) {
  await page.goto('/');
  await page.getByLabel('Username').fill(reader.username);
  await page.getByLabel('Password').fill(reader.password);
  await page.getByRole('button', { name: 'Enter My Library' }).click();
  await expect(page.getByTestId('bookshelf-cabinet')).toBeVisible();
}

// Closing a dialog also steps back in history. Reloading before that finishes would cancel the reload.
async function reload(page: Page) {
  await page.waitForFunction(
    () =>
      (history.state?.bookshelfLayers ?? 0) ===
      document.querySelectorAll('.phone-actions, .phone-book-list, [role=dialog], [role=menu], dialog[open]').length
  );
  await page.reload();
}

test.describe('The Virtual Bookshelf — Primary E2E User Flows', () => {
  test('full lifecycle: sign in, customize shelf, search/manual add, inspect 3D cover, reorder & persist across reload, remove, logout/login', async ({
    page,
    request,
  }, testInfo) => {
    const isMobile = testInfo.project.name === 'mobile-viewport';

    // 1. Sign in to a fresh reader account stocked with curated classics.
    const reader = await createReader(request, { seedSamples: true });
    await signIn(page, reader);

    const cabinet = page.getByTestId('bookshelf-cabinet');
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
      await page.getByRole('button', { name: /Choose compartment/ }).tap();
      await page.getByRole('button', { name: 'Show Upper Right' }).tap();
      await expect(page.getByRole('button', { name: /^Meditations by/ })).toBeVisible();
      return;
    }

    // 2. Customize shelf: change wood finish to European Oak & add a 4th shelf level
    await page.getByTestId('open-customizer-btn').click();
    await page.getByRole('button', { name: /European Oak/i }).click();
    await page.getByRole('button', { name: '4', exact: true }).click();
    await page.getByRole('button', { name: 'Apply Changes' }).click();
    await expect(page.getByRole('dialog', { name: 'Customize Bookshelf' })).toBeHidden();

    await expect(cabinet).toHaveAttribute('data-theme', 'oak');
    await reload(page);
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

    // Wait for the saved move to render before testing persistence across reload.
    const movedBook = page.getByTestId(`compartment-${destCompId}`).locator(addedSpine);
    await expect(movedBook).toBeVisible();
    await reload(page);
    await expect(movedBook).toBeVisible();

    // 5. Drag-and-drop reorder within Shelf 1 (drag Moby-Dick before Dune) & verify survives reload
    const firstComp = page.locator('[data-testid^="compartment-"]').first();
    const firstCompBooksBefore = await firstComp
      .locator('.book-slot')
      .evaluateAll((els) => els.map((e) => e.getAttribute('data-book-id')));
    expect(firstCompBooksBefore.length).toBeGreaterThanOrEqual(3);

    const sourceEl = firstComp.locator('.book-slot').nth(1).locator('button');
    const targetEl = firstComp.locator('.book-slot').nth(0).locator('button');
    await sourceEl.hover();
    const tgtBox = (await targetEl.boundingBox())!;
    await page.mouse.down();
    await page.mouse.move(tgtBox.x + 4, tgtBox.y + tgtBox.height / 2, { steps: 12 });
    const reordered = page.waitForResponse('**/api/bookshelf/books/reorder');
    await page.mouse.up();
    expect((await reordered).ok()).toBe(true);

    await reload(page);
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

    await reload(page);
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

    await signIn(page, reader);
    await expect(page.getByTestId('bookshelf-cabinet')).toHaveAttribute('data-theme', 'oak');
  });

  test('auto-arranges the whole bookshelf by author last name across compartments and persists across reload', async ({
    page,
    request,
  }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile-viewport', 'Desktop sorting flow');
    await signIn(page, await createReader(request, { seedSamples: true }));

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

    await reload(page);
    await expect(page.getByTestId('bookshelf-cabinet')).toBeVisible();
    const orderedAfterReload = await readShelfOrder();
    expect(orderedAfterReload).toEqual(orderedBeforeReload);
  });
});

test('reviews a two-row import, shares a shelf, and restores a backup on mobile', async ({ page, request }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-viewport', 'Mobile workflow');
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

  await signIn(page, await createReader(request));

  await expect(page.getByRole('button', { name: 'Scan shelf photo' })).toBeVisible();
  await page.getByTestId('open-search-btn').tap();
  await page.getByTestId('scan-photo-tab-btn').tap();
  await expect(page.getByTestId('shelf-photo-camera-input')).toHaveAttribute('capture', 'environment');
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
  await expect(page.locator('[data-located] button')).toHaveAccessibleName(/^The Orchard by/);
  await reload(page);
  await expect(page.getByTestId(`compartment-${first}`).getByRole('button', { name: /^The Orchard by Alex Lee/ })).toBeVisible();
  await page.getByRole('button', { name: /Choose compartment/ }).tap();
  await page.getByRole('button', { name: 'Show Main Gallery' }).tap();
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

test('hides a cleared shelf section name after saving and reloading', async ({ page, request }, testInfo) => {
  const phone = testInfo.project.name === 'mobile-viewport';
  await signIn(page, await createReader(request));

  const cabinet = page.getByTestId('bookshelf-cabinet');
  const plaques = cabinet.locator('.shelf-brass-plaque:visible');
  const map = page.getByRole('navigation', { name: 'Bookcase map' });
  await expect(plaques.getByText('Upper Left', { exact: true })).toBeVisible();
  if (phone) await expect(map.getByRole('button', { name: 'Choose compartment, Upper Left' })).toBeVisible();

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
  await reload(page);

  await expect(cabinet).toBeVisible();
  await expect(plaques.getByText(/^(Upper Left|Level 1, column 1)$/)).toHaveCount(0);
  if (phone) {
    await expect(map.locator('.phone-location').getByText('Level 1, column 1', { exact: true })).toHaveCount(0);
    await expect(map.getByText('1 of 5 compartments')).toBeVisible();
    const toggle = map.getByRole('button', { name: /Choose compartment/ });
    await toggle.tap();
    await map.getByRole('button', { name: 'Show Upper Right' }).tap();
    await expect(plaques.getByText('Upper Right', { exact: true })).toBeVisible();
    await toggle.tap();
    const unnamedCompartment = map.getByRole('button', { name: 'Show Level 1, column 1' });
    await unnamedCompartment.tap();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toContainText('1 of 5 compartments');
  }
});

test('locates a book across bookcases and opens details separately', async ({ page, request }, testInfo) => {
  const phone = testInfo.project.name === 'mobile-viewport';
  const reader = await createReader(request);
  await expect(await page.request.post('/api/auth/login', { data: reader })).toBeOK();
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
  const selection = page.locator(phone ? '.phone-actions' : '.shelf-selection');
  await expect(selection).toContainText('Living room · Shelf 1B · 1st from left');
  await expect(page.getByTestId('book-reveal-modal')).toHaveCount(0);
  if (phone) await expect(page.locator('.phone-location')).toContainText('Shelf 1B');

  if (phone) {
    const touch = await page.context().newCDPSession(page);
    const swipeLeft = async (selector: string) => {
      const bounds = (await page.locator(selector).boundingBox())!;
      const point = { x: bounds.x + 160, y: bounds.y + 16 };
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...point, x: point.x - 90 }] });
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    await swipeLeft('.shelf-books-row:visible');
    await expect(page.locator('.phone-location')).toContainText('Shelf 1B');
    await swipeLeft('.phone-nav-bar');
    await touch.detach();
    await expect(page.locator('.phone-location')).toContainText('Shelf 2');
    await reload(page);
    await expect(page.getByRole('heading', { name: 'Living room' })).toBeVisible();
    await expect(page.locator('.phone-location')).toContainText('Shelf 2');
  }
  await find('Dune');
  await page.getByTestId('library-search-palette').getByRole('textbox').press('Enter');
  await expect(located).toHaveAccessibleName(/^Dune by/);
  await selection.getByRole('button', { name: 'Open details' }).click();
  await expect(page.getByRole('dialog', { name: 'Book details for Dune' })).toBeVisible();
  await page.keyboard.press('Escape');
  await find('Meditations');
  await page.getByRole('button', { name: 'Open details for Meditations' }).press('Enter');
  await expect(page.getByRole('dialog', { name: 'Book details for Meditations' })).toBeVisible();
});

test.describe('Phone bookshelf', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile-viewport', 'Touch interactions on a phone');
  });

  test('taps a spine, saves status and rating, moves the book and locates it from filters and the list', async ({ page, request }) => {
    await signIn(page, await createReader(request, { seedSamples: true }));
    const actions = page.getByRole('region', { name: 'Selected book' });
    const location = page.locator('.phone-location');
    await page.getByRole('button', { name: /^Dune by/ }).tap();
    await expect(actions).toContainText('Frank Herbert');
    await expect(page.getByTestId('book-reveal-modal')).toHaveCount(0);
    const reading = actions.getByRole('button', { name: 'Reading' });
    const four = actions.getByRole('button', { name: 'Rate 4 out of 5' });
    await reading.tap();
    await expect(reading).toHaveAttribute('aria-pressed', 'true');
    await four.tap();
    await expect(four).toHaveAttribute('aria-pressed', 'true');
    await actions.getByLabel('Move book to compartment').selectOption({ label: 'Level 3 — Lower Left' });
    await expect(location).toContainText('Lower Left');
    await expect(actions).toContainText('Dune');
    await reload(page);
    await expect(location).toContainText('Lower Left');
    await page.getByRole('button', { name: 'Previous compartment' }).tap();
    await expect(location).toContainText('Main Gallery');
    await page.getByRole('toolbar').getByRole('button', { name: /Reading/ }).tap();
    await expect(location).toContainText('Lower Left');
    await expect(four).toHaveAttribute('aria-pressed', 'true');
    await expect(reading).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'List all books on this bookshelf' }).tap();
    const list = page.getByRole('region', { name: 'Book list' });
    await expect(list.getByRole('button')).toHaveCount(20);
    await page.getByRole('toolbar').getByRole('button', { name: /Unread/ }).tap();
    await expect(list.getByRole('button')).toHaveCount(19);
    await list.getByRole('button', { name: /Invisible Cities/ }).tap();
    await expect(location).toContainText('Upper Left');
    await expect(actions).toContainText('Invisible Cities');
    await actions.getByRole('button', { name: 'Open details' }).tap();
    await expect(page.getByRole('dialog', { name: 'Book details for Invisible Cities' })).toBeVisible();
  });

  test('adds into the visible compartment and reveals the destination after manual entry', async ({ page, request }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await signIn(page, await createReader(request));
    await expect(page.getByRole('button', { name: 'Scan shelf photo' })).toHaveCount(0);
    await page.getByTestId('account-menu-btn').tap();
    await expect(page.getByRole('menuitem', { name: 'Scan shelf photo' })).toHaveCount(0);
    await expect(page.getByRole('menuitem', { name: 'V2 preview' })).toBeVisible();
    await page.touchscreen.tap(10, 180);
    await page.getByRole('button', { name: 'Next compartment' }).tap();
    await page.getByTestId('open-search-btn').tap();
    await expect(page.getByTestId('scan-photo-tab-btn')).toHaveCount(0);
    const target = page.getByLabel('Destination shelf compartment');
    await expect(target.locator('option:checked')).toHaveText('Level 1 — Upper Right');
    await page.getByRole('button', { name: 'Manual' }).tap();
    await expect(page.getByLabel('Pages', { exact: true })).toBeHidden();
    await page.getByRole('button', { name: 'Optional edition details' }).tap();
    await page.getByLabel('Pages', { exact: true }).fill('244');
    await page.getByRole('button', { name: 'Optional edition details' }).tap();
    await page.getByTestId('manual-title-input').fill('The Library of Babel');
    await page.getByTestId('manual-author-input').fill('Jorge Luis Borges');
    await target.selectOption({ label: 'Level 2 — Main Gallery' });
    await page.getByTestId('manual-submit-btn').tap();
    await expect(page.locator('.phone-location')).toContainText('Main Gallery');
    await expect(page.locator('[data-located] button')).toHaveAccessibleName(/^The Library of Babel by/);
    await expect(page.locator('.phone-actions')).toContainText('Jorge Luis Borges');
    await reload(page);
    await expect(page.locator('.phone-location')).toContainText('Main Gallery');
    await expect(page.getByRole('button', { name: /^The Library of Babel by/ })).toBeVisible();
  });

  test('Back closes one layer at a time, saves a note and never leaves the bookshelf', async ({ page, request }) => {
    await signIn(page, await createReader(request, { seedSamples: true }));
    const actions = page.getByRole('region', { name: 'Selected book' });
    const details = page.getByRole('dialog', { name: 'Book details for Dune' });
    const layers = () => page.evaluate(() => history.state?.bookshelfLayers ?? 0);

    await page.getByRole('button', { name: /^Dune by/ }).tap();
    await actions.getByRole('button', { name: 'Open details' }).tap();
    await expect.poll(layers).toBe(2);
    await details.locator('#book-personal-notes').fill('Read on the ferry');
    const saved = page.waitForResponse((r) => r.request().method() === 'PATCH' && r.ok());
    await page.goBack();
    await saved;
    await expect(details).toHaveCount(0);
    await expect(actions).toContainText('Dune');

    // Closing with the button drops the history entry too.
    await actions.getByRole('button', { name: 'Open details' }).tap();
    await expect(details.locator('#book-personal-notes')).toHaveValue('Read on the ferry');
    await details.getByRole('button', { name: 'Close book inspector' }).tap();
    await expect.poll(layers).toBe(1);
    await page.goBack();
    await expect(actions).toHaveCount(0);
    expect(await layers()).toBe(0);

    // One dialog can replace another, and a reload leaves no dead Back press behind.
    await page.getByTestId('account-menu-btn').tap();
    await page.getByRole('menuitem', { name: 'Customize bookshelf' }).tap();
    await expect(page.getByRole('dialog', { name: 'Customize Bookshelf' })).toBeVisible();
    await expect.poll(layers).toBe(1);
    await reload(page);
    await expect(page.getByTestId('bookshelf-cabinet')).toBeVisible();
    await expect.poll(layers).toBe(0);
    await page.getByRole('button', { name: 'List all books on this bookshelf' }).tap();
    await expect(page.getByRole('region', { name: 'Book list' })).toBeVisible();
    await expect.poll(layers).toBe(1);
    await page.goBack();
    await expect(page.getByTestId('bookshelf-cabinet')).toBeVisible();
  });

  test('holds dialogs steady and keeps their controls easy to tap', async ({ page, request }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    await signIn(page, await createReader(request, { seedSamples: true }));

    await page.getByTestId('open-library-find-btn').tap();
    const filter = page.getByRole('dialog', { name: 'Find in My Library' }).getByRole('button', { name: /^All \(/ });
    const filterRow = await filter.locator('..').boundingBox();
    expect(filterRow!.height).toBeGreaterThanOrEqual((await filter.boundingBox())!.height);
    await page.mouse.move(195, 400);
    await page.mouse.wheel(0, 4000);
    await page.mouse.wheel(0, 4000);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await page.goBack();

    await page.getByTestId('open-search-btn').tap();
    const manual = page.getByRole('button', { name: /Manual/ });
    const before = await manual.boundingBox();
    await manual.tap();
    await expect(page.getByTestId('manual-book-modal')).toBeVisible();
    expect((await manual.boundingBox())!.y).toBe(before!.y);
    await page.goBack();

    await page.getByTestId('account-menu-btn').tap();
    await page.getByRole('menuitem', { name: 'Customize bookshelf' }).tap();
    const buttons = page.getByRole('dialog', { name: 'Customize Bookshelf' }).locator('button:not([role=switch])');
    const sizes = await buttons.evaluateAll((els) =>
      els.map((el) => [el.textContent, el.getBoundingClientRect().width, el.getBoundingClientRect().height] as const)
    );
    expect(sizes.length).toBeGreaterThan(10);
    expect(sizes.filter(([, width, height]) => width < 44 || height < 44)).toEqual([]);
  });

  test('keeps the phone layout on its side, with the controls beside the shelf', async ({ page, request }) => {
    await signIn(page, await createReader(request, { seedSamples: true }));
    await page.setViewportSize({ width: 844, height: 390 });
    const dune = page.getByRole('button', { name: /^Dune by/ });
    await expect(dune).toBeInViewport({ ratio: 0.8 });
    await expect(page.locator('.shelf-compartment:visible')).toHaveCount(1);
    await dune.tap();
    const actions = page.getByRole('region', { name: 'Selected book' });
    await expect(actions).toBeInViewport({ ratio: 1 });
    await expect(dune).toBeInViewport({ ratio: 1 });
    expect((await actions.boundingBox())!.x).toBeGreaterThan(
      (await dune.boundingBox())!.x + (await dune.boundingBox())!.width
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(844);
  });
});
