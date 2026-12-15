import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Root storage cellar - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Holdings "Root cellar" card; Plan-queue chore
 * "Build root storage"; storage choice at harvest; Inbox cure/frost alerts;
 * journal; suggestion "Cure is done - cool the cellar to 4-10 °C".
 *
 * Analysis (Partially supported): the engine owns real root storage (build,
 * load, cure/hold climate, beet clamp regime, frost exposure and
 * condition-scaled spoilage) and the Storage desk renders the structure and its
 * lots, but the guided flow has no unit conversion or cure/hold stage, the
 * clamp and climate verbs sit outside the guided action list, and loading with
 * no structure chosen silently builds and charges a cellar.
 */
const prompt = loadPrompt('plan-prompt/equipment-34-root-storage-cellar.md');

/** Open the Storage desk and wait for its structure list. */
async function storage(page: Page): Promise<Locator> {
  await openOffice(page, 'Storage');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Storage status')).toBeVisible();
  return office;
}

/** Open the first structure's detail inside the Storage desk. */
async function firstStructure(page: Page): Promise<Locator> {
  const office = await storage(page);
  await office
    .getByRole('button', { name: /Inspect structure/ })
    .first()
    .click();
  await expect(
    office.getByRole('region', { name: /Structure detail/ }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can build a cellar, load roots, cure, hold and sell without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText(/Structures: \d+/).first()).toBeVisible();
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: there is no guided build, load, cure, hold or sell flow for root storage - build_root_storage, store_root_crop and configure_root_store are specialist tools with no curated action',
    );
    await expect(
      office.getByRole('region', { name: 'Root cellar workflow' }),
    ).toBeVisible();
  });

  test('cwt / t / short ton are consistent and always labelled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await firstStructure(page);
    await expect(office.getByText('Capacity', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no root-weight structure exists, and no unit converter between cwt, tonnes and short tons is rendered in one field',
    );
    await expect(
      office.getByRole('combobox', { name: /unit/i }),
    ).toBeVisible();
  });

  test('Capacity is enforced before loading.', async ({ page }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText(/free$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: free capacity is shown, but there is no load action that enforces it or refuses an overfill - the refusal only arrives from the engine, explained as a labour problem',
    );
    await expect(office.getByText(/cellar full/i)).toBeVisible();
  });

  test('Cure and hold bands and day counters are visible and change the outcome.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: no cure/hold band, day counter or loss outcome is rendered - the lot view carries only holdingWindowDays, not curing days or stage',
    );
    await expect(office.getByText(/13-16 °C/)).toBeVisible();
  });

  test('Beet clamp days and frost protection are real and consequential.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no beet clamp panel with a 10-30 day window, frost forecast or protection toggle exists - clampHoldDays is engine-only and protect_clamp is buried in manage_storage',
    );
    await expect(office.getByText(/Beet clamp/i)).toBeVisible();
  });

  test('Loss per 30 days is shown in weight and dollars.', async ({ page }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: no per-30-day loss line in weight and dollars is rendered - StorageLotView has no lossToDate or lot value',
    );
    await expect(office.getByText(/this 30 days/i)).toBeVisible();
  });

  test('Frost, storm and flood are observable with a recovery action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await firstStructure(page);
    await expect(office.getByText('Storm damage', { exact: true })).toBeVisible();
    await expect(
      office.getByText('Flood protection', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: storm and flood are read-out rows (often "Not published") and frost is absent; no recovery action is offered for any of them',
    );
    await expect(office.getByText(/Frost risk/i)).toBeVisible();
  });

  test('A failed cellar raises spoilage and can be repaired.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await firstStructure(page);
    await expect(office.getByText('Condition', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no failed-root-cellar spoilage multiplier or repair flow is rendered; the desk only shows a condition read-out',
    );
    await expect(office.getByText(/spoilage increasing/i)).toBeVisible();
  });

  test('Grade reaches the sale price at every outlet.', async ({ page }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: no stored lot shows a grade-to-sale-price line, and the desk has no sale outlet to compare - cwt lots are even titled "Sell livestock"',
    );
    await expect(office.getByText(/projected sale value/i)).toBeVisible();
  });

  test('The AI cockpit can replay a storage season and show the loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of a storage season or its loss lines',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test("The generated store id never appears on a player surface; the cellar reads as the player's name, with the id only in a details disclosure.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    // Structure rows lead with the generated id in monospace.
    await expect(
      office.locator('[aria-label^="Inspect structure"] .font-mono').first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: structure rows print the generated id as the primary label; no player-chosen cellar name exists and the id is not confined to a disclosure',
    );
    await expect(
      office.getByRole('button', { name: /Name this storage/ }),
    ).toBeVisible();
  });

  test('Weight is bounded by free capacity, unit-labelled, and convertible between cwt, t and short ton in one field.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText(/free$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no weight input field at all, so it cannot be bounded, unit-labelled or converted between cwt, tonnes and short tons',
    );
    await expect(
      office.getByRole('spinbutton', { name: /weight/i }),
    ).toBeVisible();
  });

  test('Cure and hold bands and day counters carry a next-step hint, and the stage changes the loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no cure or hold stage, day counter, next-step hint or stage-driven loss exists on the desk',
    );
    await expect(office.getByText(/cool to 4-10 °C/i)).toBeVisible();
  });

  test('The load and draw dialogs end in a receipt with weight, stage, grade and projected value.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no load or draw dialog for roots exists, so no receipt with weight, stage, grade and projected value can appear',
    );
    await expect(
      office.getByRole('region', { name: 'Load receipt' }),
    ).toBeVisible();
  });

  test('A test asserts that crossing the 30-day clamp window raises the loss line.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: no beet clamp or loss line exists, so nothing can cross the 30-day window and raise it',
    );
    await expect(office.getByText(/clamp over 30 days/i)).toBeVisible();
  });
});
