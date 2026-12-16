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
 * Butter processing line - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Shop -> Processing; "Build butter line"
 * chore; Holdings -> Butter line card; Inbox shelf-life warning; suggestion
 * "Cream is ready to churn"; sale card.
 *
 * Analysis (Partially supported): the butter line is fully modeled at $45,000,
 * 180 kg/day, 4.5% yield, 45-day shelf and $95/kg, and the batch wizard already
 * shows the dramatic input-to-output ratio, but the desk hides most batches,
 * does not discount a near-stale lot's shown value, and offers no hold or
 * settled churn receipt.
 *
 * Results (prompt_results/entity-readiness/processing/butter-line): partially
 * functional; findings 0 critical, 2 high, 6 medium, 4 low - BL-01 labour
 * divides a per-minute rate by 60, BL-02 the direct channel is capped at book
 * value (butter's book is below the register, so it returns exactly cost),
 * BL-04 raw milk quality is discarded, BL-05 no batch idempotency guard; the
 * shelf-life/spoilage loop and the NAV structure are complete.
 */
const prompt = loadPrompt('plan-prompt/processing-02-butter-line.md');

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

/** Open the Processing desk, where the butter line and batch wizard live. */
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
  test('A student can build, batch and sell butter without JSON.', async ({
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
      'gap: no butter line is built and no cream lot exists, so the churn cannot be previewed or run and no butter sale card exists',
    );
    await batchWizard(office);
    await expect(office.getByText(/kg milk .*kg butter/i)).toBeVisible();
    await plainLanguage(page);
  });

  test('The 4.5% yield and 45-day shelf are shown before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    const shop = await shopProcessing(page);
    const butter = lineCard(shop, 'Cultured butter');
    await expect(butter.getByText(/\$45,000/)).toBeVisible();
    await expect(butter.getByText(/180 kg\/day/)).toBeVisible();
    await expect(butter.getByText(/45-day shelf/)).toBeVisible();
    await expect(butter.getByText(/sells near \$95/)).toBeVisible();
    // Results layer (stage 01): the engine profile is the authority - 4,500,000c
    // capital, 180 kg/day, 0.045 yield, 45-day shelf, 9,500c/kg - published by
    // get_value_added_status from state.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_value_added_status' },
      ]);
      expect(status.ok).toBe(true);
      const text = JSON.stringify(status);
      const profile = /"butter":\{[^}]*\}/.exec(text)?.[0] ?? '';
      expect(profile, 'the butter profile is published').not.toBe('');
      expect(profile, 'capital 4,500,000c').toContain('"capitalCents":4500000');
      expect(profile, 'capacity 180 kg/day').toContain(
        '"capacityKgPerDay":180',
      );
      expect(profile, 'yield 0.045').toContain('"yieldRatio":0.045');
      expect(profile, 'shelf life 45 days').toContain('"shelfLifeDays":45');
      expect(profile, 'register 9,500c/kg').toContain(
        '"salePriceCentsPerKg":9500',
      );
    });
    test.fail(
      true,
      'gap: the yield is only the rounded "5% yield" and the prompt\'s ratio sentence "about 4.5 kg butter per 100 kg milk" is never stated, so the dramatic input-to-output story is not taught up front',
    );
    await expect(butter.getByText(/4\.5 kg butter per 100 kg/i)).toBeVisible();
  });

  test('The preview shows input, output, shelf life and estimated value.', async ({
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
      'gap: no cream lot exists to preview - with no line the preview lists only a Cost line, and quality carried is never shown even when a line exists',
    );
    await expect(office.getByText(/estimated gross/i)).toBeVisible();
    await expect(office.getByText(/quality carried/i)).toBeVisible();
  });

  test('The sale price is read-only and consistent at all outlets.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no butter lot exists to sell, so no read-only $95/kg price is shown and no outlet is compared - the engine ignores a caller price but the UI never says so on screen; one register authority (9,500c/kg) exists, but BL-02 caps the direct channel at book value and BL-03 applies a 5% haircut because artisan is not in GRADE_DISCOUNTS',
    );
    await expect(page.getByText(/read-only/i).first()).toBeVisible();
    await expect(page.getByText(/\$95(\.00)?\/kg/).first()).toBeVisible();
  });

  test('Spoilage is warned before and reported after.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no butter batch exists, so there is no 45-day aging warning (amber 10 / red 3) and no spoilage report with kg and value lost',
    );
    await expect(page.getByText(/days? (left|to expiry)/i).first()).toBeVisible();
    await expect(page.getByText(/spoilage/i).first()).toBeVisible();
  });

  test('Quality carries from raw lot to finished lot.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: the preview uses the line profile only and the output grade is never compared with the input grade, so no quality is carried from a raw lot into a finished butter lot; BL-04 confirms grade, fat, protein, SCC and net multiplier are all discarded and the finished lot is always artisan at a flat price',
    );
    await expect(page.getByText(/quality carried/i)).toBeVisible();
  });

  test('NAV counts the line and stock once.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no butter line or butter stock exists, so no NAV contribution is shown in the desk, let alone counted once; the structure is counted once in the structures bucket, but BL-12 lets sell_structure decapitalise a live line while the line keeps producing',
    );
    await expect(page.getByText(/NAV/).first()).toBeVisible();
  });

  test('Failures are specific and recoverable.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no butter failure can be triggered, and the desk shows no refusal-with-recovery pattern for a duplicate batch, capacity or a lien; the engine rejects capacity, cash, withdrawal and expiry specifically, but BL-05 has no duplicate-batch guard, BL-06 blocks on the first matching lot and BL-07 turns an oversized direct sale into a HARNESS_ERROR',
    );
    await expect(page.getByText(/no double mint/i)).toBeVisible();
  });

  test('No lot id, tool name or JSON appears on the shop card, batch dialog or sale receipt; the id sits in Details.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    test.fail(
      true,
      'gap: the processing records list prints raw lot ids in mono and the wizard lot rows would print them too; there is no Details disclosure for a batch id',
    );
    await expect(office.getByText(/batch id/i)).toBeVisible();
    await expect(office.getByRole('group', { name: /Details/i })).toBeVisible();
  });

  test('Batch kg is bounded (1 to 180 kg/day and the lot) and defaulted; kg, $/kg and days are labelled everywhere.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    test.fail(
      true,
      "gap: batch kg is capped only by the inventory lot, never by a 180 kg/day line capacity, and `process_value_added_batch` takes no quantity, so the typed kg is discarded; no $/kg figure or day-labelled shelf is shown",
    );
    await expect(
      office.getByRole('spinbutton', { name: 'Batch quantity' }),
    ).toBeVisible();
  });

  test('The Review step shows the input-to-output ratio, shelf life and estimated gross before the batch runs; the receipt settles the sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    await expect(office.getByText(/Review/).first()).toBeVisible();
    test.fail(
      true,
      'gap: Review is unreachable without a lot and would show no input-to-output ratio, shelf life or estimated gross, and no sale receipt settles the churn',
    );
    await expect(office.getByText(/estimated gross/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Churn another' }),
    ).toBeVisible();
  });

  test('A near-stale lot shows value at risk, not full value; a lien-blocked sale explains itself in text.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no lot ages on the butter line, so no value at risk is shown, and no lien-blocked sale exists to explain itself',
    );
    await expect(page.getByText(/value at risk/i)).toBeVisible();
    await expect(page.getByText(/release the lien/i).first()).toBeVisible();
  });

  test('At 360 px no overflow, axe clean with the dialog open; a test names the 45-day aging thresholds.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    test.fail(
      true,
      'gap: no butter batch exists to age, so the 45-day amber 10 / red 3 thresholds cannot be named',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(page.getByText(/10 days left - plan the sale/i)).toBeVisible();
  });
});
