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
 *
 * Results (prompt_results/entity-readiness/equipment/root-storage-cellar):
 * partially functional - 1 high (RC-05), 4 medium (RC-01, RC-03, RC-04,
 * RC-06), 2 low (RC-07, RC-08); cwt/t/short-ton accounting, capacity refusal,
 * grain refusal, frost exposure and clamp multipliers are live, but caller-
 * reported cellar temperature/humidity drive decay (RC-05) and there is no
 * staged cure phase (RC-03).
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
      'gap: there is no guided build, load, cure, hold or sell flow for root storage - build_root_storage, store_root_crop and configure_root_store are specialist tools with no curated action (results: RC-01 Medium - build_root_storage is registered in the operations domain, not storage)',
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
      'gap: no root-weight structure exists, and no unit converter between cwt, tonnes and short tons is rendered in one field (results: the engine converts at 22.046226 cwt/t and 20 cwt/short ton, and RC-07 Low notes a float edge at the exact-capacity boundary)',
    );
    await expect(
      office.getByRole('combobox', { name: /unit/i }),
    ).toBeVisible();
    await expect(office.getByText(/cwt/i).first()).toBeVisible();
  });

  test('Capacity is enforced before loading.', async ({ page }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText(/free$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: free capacity is shown, but there is no load action that enforces it or refuses an overfill - the refusal only arrives from the engine, explained as a labour problem (results stage 5: CAPACITY_EXCEEDED carries the cwt shortfall and a bushel-equivalent overflow)',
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
      'gap: no cure/hold band, day counter or loss outcome is rendered - the lot view carries only holdingWindowDays, not curing days or stage (results: RC-03 Medium - the 13-16 °C cure band is priced as a warm-storage penalty, and RC-05 High - caller-reported temperature/RH drive decay)',
    );
    await expect(office.getByText(/13-16 °C/)).toBeVisible();
    await expect(office.getByText(/4-10 °C/)).toBeVisible();
  });

  test('Beet clamp days and frost protection are real and consequential.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no beet clamp panel with a 10-30 day window, frost forecast or protection toggle exists - clampHoldDays is engine-only and protect_clamp is buried in manage_storage (results stage 8: clamp multipliers are 1 / 1.8 / 2.4 / 3 for protected/warm/wet/frozen)',
    );
    await expect(office.getByText(/Beet clamp/i)).toBeVisible();
    await expect(office.getByText(/10-30 days/i)).toBeVisible();
  });

  test('Loss per 30 days is shown in weight and dollars.', async ({ page }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: no per-30-day loss line in weight and dollars is rendered - StorageLotView has no lossToDate or lot value (results stage 3: the engine applies the published 1-12% monthly band from storability)',
    );
    await expect(office.getByText(/this 30 days/i)).toBeVisible();
    await expect(office.getByText(/1-12%/)).toBeVisible();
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
      'gap: no failed-root-cellar spoilage multiplier or repair flow is rendered; the desk only shows a condition read-out (results: RC-04 Medium - the failed-asset +0.25 step never reaches root lots; only numeric condition scales loss)',
    );
    await expect(office.getByText(/spoilage increasing/i)).toBeVisible();
    await expect(office.getByText(/repair/i).first()).toBeVisible();
  });

  test('Grade reaches the sale price at every outlet.', async ({ page }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: no stored lot shows a grade-to-sale-price line, and the desk has no sale outlet to compare - cwt lots are even titled "Sell livestock" (results stage 9: the persisted lot grade is read at every outlet)',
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
      'gap: structure rows print the generated id as the primary label; no player-chosen cellar name exists and the id is not confined to a disclosure (results: RC-08 Low - an explicit structure id is unconstrained and may collide with infrastructure asset ids)',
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
      'gap: there is no weight input field at all, so it cannot be bounded, unit-labelled or converted between cwt, tonnes and short tons (results stage 2: the engine refuses a lot whose unit differs from the structure unit with INVALID_ROOT_UNIT)',
    );
    await expect(
      office.getByRole('spinbutton', { name: /weight/i }),
    ).toBeVisible();
    await expect(office.getByText(/short ton/i).first()).toBeVisible();
  });

  test('Cure and hold bands and day counters carry a next-step hint, and the stage changes the loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await storage(page);
    await expect(office.getByText('Storage status')).toBeVisible();
    test.fail(
      true,
      'gap: no cure or hold stage, day counter, next-step hint or stage-driven loss exists on the desk (results: RC-03 Medium - curingDays is persisted but never staged)',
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
