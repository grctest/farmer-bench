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
 * Canning line - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Shop -> Processing; "Build canning line"
 * chore; Holdings -> Canning line card; Inbox "Jars aging - 30 days to expiry"
 * (rare); suggestion "Turn this harvest glut into canned goods"; sale card.
 *
 * Analysis (Partially supported): the canning line is the cheapest and
 * highest-yield line in the engine and the desk already shows capacity, an
 * aging clock and a read-only price, but the raw-lot picker does not sort
 * surplus or low-grade lots first, the 365-day lesson is not actually
 * triggered by the ladder, and there is no premium-lot forgiveness preview,
 * batch queue or settled jar receipt.
 *
 * Results (prompt_results/entity-readiness/processing/canning-line): partially
 * functional; findings 0 critical, 3 high, 6 medium, 3 low - CN-01 labour
 * divides a per-minute rate by 60, CN-02 the direct channel pays book value,
 * CN-03 an expired/spoiled graded lot is accepted as raw input and laundered
 * into a fresh 365-day lot; the shelf-life/spoilage loop and NAV are complete.
 */
const prompt = loadPrompt('plan-prompt/processing-03-canning-line.md');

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

/** Open the Processing desk, where the canning line and batch wizard live. */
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
  test('A student can build, batch and sell canned goods without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await expect(office.getByText(/No processing lines built/)).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Guided batch' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no canning line is built and no produce lot exists, so the batch cannot be previewed or run and no canned-goods sale card exists',
    );
    await batchWizard(office);
    await expect(office.getByText(/kg .*-> .*kg canned/i)).toBeVisible();
    await plainLanguage(page);
  });

  test('90% yield and 365-day shelf are visible before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    const shop = await shopProcessing(page);
    const canning = lineCard(shop, 'Canning line');
    await expect(canning.getByText(/\$32,000/)).toBeVisible();
    await expect(canning.getByText(/240 kg\/day/)).toBeVisible();
    await expect(canning.getByText(/90% yield/)).toBeVisible();
    await expect(canning.getByText(/365-day shelf/)).toBeVisible();
    await expect(canning.getByText(/sells near \$12/)).toBeVisible();
    // Results layer (stage 01): the engine profile is the authority - 3,200,000c
    // capital, 240 kg/day, 0.9 yield, 365-day shelf, 1,200c/kg - published by
    // get_value_added_status from state.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_value_added_status' },
      ]);
      expect(status.ok).toBe(true);
      const text = JSON.stringify(status);
      const profile = /"canning":\{[^}]*\}/.exec(text)?.[0] ?? '';
      expect(profile, 'the canning profile is published').not.toBe('');
      expect(profile, 'capital 3,200,000c').toContain('"capitalCents":3200000');
      expect(profile, 'capacity 240 kg/day').toContain(
        '"capacityKgPerDay":240',
      );
      expect(profile, 'yield 0.9').toContain('"yieldRatio":0.9');
      expect(profile, 'shelf life 365 days').toContain('"shelfLifeDays":365');
      expect(profile, 'register 1,200c/kg').toContain(
        '"salePriceCentsPerKg":1200',
      );
    });
  });

  test('The sale price is read-only and consistent.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no canned lot exists to sell, so no read-only $12/kg price is shown anywhere in the desk; the register authority exists at 1,200c/kg, but CN-02 pays the direct channel only book value and CN-04 applies a 5% haircut because preserved is not in GRADE_DISCOUNTS',
    );
    await expect(page.getByText(/read-only/i).first()).toBeVisible();
    await expect(page.getByText(/\$12(\.00)?\/kg/).first()).toBeVisible();
  });

  test('Spoilage is warned and reported even on the long clock.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no jar batch exists, and "a year is still a clock" only fires above 365 days left (processing-plan.ts:281-287), so at exactly 365 it never shows; spoilage has no report with kg and value',
    );
    await expect(page.getByText(/a year is still a clock/i)).toBeVisible();
  });

  test('Quality carries into the finished lot.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: the preview uses the line profile only and the input grade is never compared with the output grade, so no quality is carried from a raw lot into a canned lot; CN-05 confirms a graded lot\'s state-derived grade, storage loss, bruise and chilling are discarded and the output is always preserved at a flat register',
    );
    await expect(page.getByText(/quality carried/i)).toBeVisible();
  });

  test('NAV counts line and stock once.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no canning line or jar stock exists, so no NAV contribution is shown in the desk, let alone counted once; the structure is counted once in the structures bucket, but CN-12 lets sell_structure decapitalise a live line while the line keeps producing',
    );
    await expect(page.getByText(/NAV/).first()).toBeVisible();
  });

  test('Failures are specific and recoverable.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no canning failure can be triggered, and the desk shows no refusal-with-recovery pattern for a duplicate batch, capacity or a lien; CN-03 lets an expired graded lot through intake, CN-06 has no duplicate-batch guard, CN-07 blocks on the first matching lot and CN-08 turns an oversized direct sale into a HARNESS_ERROR',
    );
    await expect(page.getByText(/no double mint/i)).toBeVisible();
  });

  test('No lot id, tool name or JSON appears on the shop card, batch dialog or receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    test.fail(
      true,
      'gap: the processing records list prints raw lot ids in mono and the wizard lot rows would print them too; no receipt hides the id behind Details',
    );
    await expect(office.getByText(/batch id/i)).toBeVisible();
  });

  test('Batch kg is bounded (1 to 240 kg/day and the lot) and defaulted; kg, $/kg and days are labelled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    test.fail(
      true,
      "gap: batch kg is capped only by the inventory lot, never by a 240 kg/day line capacity, and `process_value_added_batch` takes no quantity, so the typed kg is discarded; no $/kg figure or day-labelled shelf is shown",
    );
    await expect(
      office.getByRole('spinbutton', { name: 'Batch quantity' }),
    ).toBeVisible();
  });

  test('The Review step shows 90% output, shelf life and estimated gross before running; the receipt settles the sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    await expect(office.getByText(/Review/).first()).toBeVisible();
    test.fail(
      true,
      'gap: Review is unreachable without a lot and would show no 90% output, shelf life or estimated gross, and no sale receipt settles the jars',
    );
    await expect(office.getByText(/90%/)).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Jar another' }),
    ).toBeVisible();
  });

  test('A premium lot shows its forgone value before batching; a 365-day lot still shows days to expiry.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no premium-lot forgiveness preview exists - the picker is unsorted with no surplus/premium label and no value-if-sold-fresh line - and the 365-day expiry lesson never renders',
    );
    await expect(page.getByText(/forgone/i)).toBeVisible();
    await expect(page.getByText(/days to expiry/i).first()).toBeVisible();
  });

  test('At 360 px no overflow, axe clean with the dialog open; a test names the 90% yield and the expiry warning.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    test.fail(
      true,
      'gap: no canned batch exists to show a 90% output line or an expiry warning',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByText(/90%/)).toBeVisible();
    await expect(office.getByText(/a year is still a clock/i)).toBeVisible();
  });
});
