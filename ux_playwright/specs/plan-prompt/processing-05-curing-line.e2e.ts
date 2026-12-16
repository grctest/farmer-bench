import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Curing line - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Shop -> Processing; "Build curing line"
 * chore; Holdings -> Curing line card; Inbox "Curing batch ready" / "Stock
 * nearing expiry"; suggestion "This premium lot suits curing"; sale card.
 *
 * Analysis (Partially supported): the curing-and-smoking profile ($68,000, 90
 * kg/day, 72%, 90-day shelf, $30/kg) is published and the Processing desk
 * shows a capacity gauge, a 20/5-day aging clock, a lot picker that displays
 * grade and a read-only sale panel, but nothing helps the player pick a
 * premium lot over a bulk one, the 72% output has no premium delta against a
 * commodity lot, and the slow payback is shown only as an optimistic gross
 * estimate on the Shop card.
 *
 * Results (prompt_results/entity-readiness/processing/curing-line): partially
 * functional; findings 0 critical, 2 high, 6 medium, 4 low - CU-01 labour
 * divides a per-minute rate by 60, CU-02 the direct channel pays book value,
 * CU-04 raw meat quality is not propagated so the cured grade is always the
 * line grade; the shelf-life/spoilage loop and NAV are complete.
 */
const prompt = loadPrompt('plan-prompt/processing-05-curing-line.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request);
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

/** Open the Processing desk, where the curing line and batch wizard live. */
async function processing(page: Page) {
  await openOffice(page, 'Processing');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByText('Processing lines', { exact: true }),
  ).toBeVisible();
  return office;
}

/** The Shop's processing tab, where each line profile is priced. */
async function shopProcessing(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog', { name: 'Farm shop' });
  await expect(shop).toBeVisible();
  await shop.getByRole('button', { name: 'processing', exact: true }).click();
  return shop;
}

/** One line's card in the Shop, scoped by its published label. */
function lineCard(shop: Locator, label: string): Locator {
  return shop.getByText(label, { exact: true }).locator('..');
}

/** Open the guided batch wizard from the desk. */
async function batchWizard(office: Locator) {
  await office.getByRole('button', { name: 'Guided batch' }).click();
  await expect(
    office.getByText('Processing batch', { exact: true }),
  ).toBeVisible();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can build, batch and sell cured goods without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await expect(office.getByText(/No processing lines built/)).toBeVisible();
    test.fail(
      true,
      'gap: no curing line is built and no quality raw lot exists, so the batch cannot be previewed or run and no cured-goods sale card exists',
    );
    await batchWizard(office);
    await expect(office.getByText(/kg .*-> .*kg cured/i)).toBeVisible();
    await plainLanguage(page);
  });

  test('72% yield, 90 kg/day, 90-day shelf and $30/kg are visible before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    const shop = await shopProcessing(page);
    const curing = lineCard(shop, 'Curing and smoking');
    await expect(curing.getByText(/\$68,000/)).toBeVisible();
    await expect(curing.getByText(/90 kg\/day/)).toBeVisible();
    await expect(curing.getByText(/72% yield/)).toBeVisible();
    await expect(curing.getByText(/90-day shelf/)).toBeVisible();
    await expect(curing.getByText(/sells near \$30/)).toBeVisible();
    // Results layer (stage 01): the engine profile is the authority - 6,800,000c
    // capital, 90 kg/day, 0.72 yield, 90-day shelf, 3,000c/kg - published by
    // get_value_added_status from state.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_value_added_status' },
      ]);
      expect(status.ok).toBe(true);
      const text = JSON.stringify(status);
      const profile = /"curing":\{[^}]*\}/.exec(text)?.[0] ?? '';
      expect(profile, 'the curing profile is published').not.toBe('');
      expect(profile, 'capital 6,800,000c').toContain('"capitalCents":6800000');
      expect(profile, 'capacity 90 kg/day').toContain('"capacityKgPerDay":90');
      expect(profile, 'yield 0.72').toContain('"yieldRatio":0.72');
      expect(profile, 'shelf life 90 days').toContain('"shelfLifeDays":90');
      expect(profile, 'register 3,000c/kg').toContain(
        '"salePriceCentsPerKg":3000',
      );
    });
  });

  test("The line's slow payback is shown honestly.", async ({ page }) => {
    await startFarm(page);
    await processing(page);
    const shop = await shopProcessing(page);
    const curing = lineCard(shop, 'Curing and smoking');
    // The payback exists, but it is gross-only.
    await expect(
      curing.getByText(/Payback at full capacity: ~\d+ days/),
    ).toBeVisible();
    await expect(curing.getByText(/before labour, energy and grade/)).toBeVisible();
    test.fail(
      true,
      'gap: the payback is gross-only - at full capacity curing grosses $1,944/day but costs $981/day in labour and energy (value-added-processing.ts:404, 939-942), so the honest ~71 days is never shown, and no cumulative margin sits beside the capital',
    );
    await expect(curing.getByText(/net payback|after labour/i)).toBeVisible();
  });

  test('The sale price is read-only and consistent.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no cured lot exists to sell, so no read-only $30/kg price is shown anywhere in the desk; the register authority is 3,000c/kg, but CU-02 pays the direct channel only book value and CU-03 applies a 5% haircut because cured is not in GRADE_DISCOUNTS',
    );
    await expect(page.getByText(/read-only/i).first()).toBeVisible();
    await expect(page.getByText(/\$30(\.00)?\/kg/).first()).toBeVisible();
  });

  test('Spoilage is warned and reported.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no curing batch exists, so there is no 90-day aging warning (amber 20 / red 5, kg at risk) and no spoilage report with kg and value',
    );
    await expect(page.getByText(/days to expiry/i).first()).toBeVisible();
    await expect(page.getByText(/spoilage/i).first()).toBeVisible();
  });

  test('Quality carries through.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: the finished grade is always the line grade (value-added-processing.ts:1035-1043), so any sentence promising quality development would be false and no quality is carried from the raw lot; CU-04 confirms the carcass/meat grade is discarded and the finished lot is always cured at a flat register',
    );
    await expect(page.getByText(/quality carried/i)).toBeVisible();
  });

  test('NAV counts line and stock once.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no curing line or cured stock exists, and no desk shows a processing NAV contribution, let alone counted once; the structure is counted once in the structures bucket, but CU-12 lets sell_structure decapitalise a live line while the line keeps producing',
    );
    await expect(page.getByText(/NAV/).first()).toBeVisible();
  });

  test('Failures are specific and recoverable.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no curing failure can be triggered, and CAPACITY_EXCEEDED reads as an owner-hours sentence while expired and duplicate product codes have no player text at all; CU-05 has no duplicate-batch guard, CU-06 blocks on the first matching lot and CU-07 turns an oversized direct sale into a HARNESS_ERROR',
    );
    await expect(page.getByText(/no double mint/i)).toBeVisible();
  });

  test('The batch dialog previews kg in, 72% kg out, shelf date, estimated gross and premium delta before confirm, and the gross is labelled "estimate".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    await expect(
      office.getByText('Pick the lot, batch or product to process.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no lot exists to preview - no kg in, 72% kg out, shelf date, estimated gross or premium delta is computed, and quality carried is never shown',
    );
    await expect(office.getByText(/premium delta/i)).toBeVisible();
  });

  test('The batch kg is whole, bounded by the lot and 90 kg/day, unit-labelled and defaulted; the $30/kg price and the quality are read-only, never typed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    test.fail(
      true,
      "gap: batch kg is capped only by the inventory lot, never by 90 kg/day, and `process_value_added_batch` takes no quantity, so the typed kg is discarded; the $30/kg price and the quality are not shown as read-only values in the dialog",
    );
    await expect(
      office.getByRole('spinbutton', { name: 'Batch quantity' }),
    ).toBeVisible();
  });

  test('The build confirm, batch dialog and sale receipt share one shell and end in an in-dialog receipt with a next step.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    test.fail(
      true,
      'gap: the wizard closes into a separate action dialog, so no receipt ends in the same shell with a next step such as "Start another"',
    );
    await expect(
      office.getByRole('button', { name: 'Start another' }),
    ).toBeVisible();
  });

  test('At 360 px the batch dialog has no horizontal overflow, targets are 44 px, axe is clean, and a test names the 500 kg -> 360 kg preview.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    test.fail(
      true,
      'gap: no batch can be previewed to show the 500 kg -> 360 kg line, so the named preview cannot exist',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByText(/500 kg.*360 kg/i)).toBeVisible();
  });

  test('The picker never hides a lot silently: an unavailable row states its reason, and unknown grade or shelf date reads "not graded" / "unknown", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    await expect(
      office.getByText('Pick the lot, batch or product to process.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no lot rows exist at all - the picker filters to accepted lots so a lost lot looks like it vanished, and a missing grade or shelf date has no readout',
    );
    await expect(office.getByText(/not graded/i).first()).toBeVisible();
  });
});
