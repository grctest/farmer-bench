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
 * Cheese processing line - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Shop -> Processing; "Build cheese line"
 * plan-queue chore; Holdings -> Cheese line card; Inbox "Cheese is aging - 12
 * days left"; suggestion "You have milk and idle capacity"; sale card.
 *
 * Analysis (Partially supported): the cheese line already exists end to end in
 * the engine and the Shop card is unusually honest about capital, yield, shelf
 * life, price and payback, but the Processing desk shows one oldest lot per
 * line, the batch quantity the player types is not the quantity the main tool
 * consumes, and there is no batch queue, hold control, quality carry-through
 * preview or settled sale receipt.
 *
 * Results (prompt_results/entity-readiness/processing/cheese-line): partially
 * functional; findings 0 critical, 2 high, 6 medium, 4 low - CL-01 labour
 * divides a per-minute rate by 60 (60x understated), CL-02 the direct channel is
 * capped at book value while sell_product pays the register, CL-04 raw-lot
 * quality never reaches the finished lot, CL-05 no batch idempotency guard; the
 * shelf-life/spoilage loop and the NAV structure are complete.
 */
const prompt = loadPrompt('plan-prompt/processing-01-cheese-line.md');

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

/** Open the Processing desk, where the cheese line and batch wizard live. */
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
  test('A student can build the line, run a batch and sell cheese without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    // The desk is honest that no line exists yet, and the guided batch is offered.
    await expect(office.getByText(/No processing lines built/)).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Guided batch' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no cheese line is built and no raw milk lot exists, so the 11% batch cannot be previewed or run and no cheese sale card exists - the loop stops after the Shop card',
    );
    await batchWizard(office);
    await expect(office.getByText(/kg milk .*kg cheese/i)).toBeVisible();
    await plainLanguage(page);
  });

  test('The $90,000 cost and the 11% yield are shown before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    const shop = await shopProcessing(page);
    const cheese = lineCard(shop, 'Farmhouse cheese');
    await expect(cheese.getByText(/\$90,000/)).toBeVisible();
    await expect(cheese.getByText(/120 kg\/day/)).toBeVisible();
    await expect(cheese.getByText(/11% yield/)).toBeVisible();
    await expect(cheese.getByText(/60-day shelf/)).toBeVisible();
    await expect(cheese.getByText(/sells near \$85/)).toBeVisible();
    // Results layer (stage 01): the engine profile is the authority behind the
    // card - 9,000,000c capital, 120 kg/day, 0.11 yield, 60-day shelf, 8,500c/kg
    // - and get_value_added_status publishes it from state.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_value_added_status' },
      ]);
      expect(status.ok).toBe(true);
      const text = JSON.stringify(status);
      const profile = /"cheese":\{[^}]*\}/.exec(text)?.[0] ?? '';
      expect(profile, 'the cheese profile is published').not.toBe('');
      expect(profile, 'capital 9,000,000c').toContain('"capitalCents":9000000');
      expect(profile, 'capacity 120 kg/day').toContain(
        '"capacityKgPerDay":120',
      );
      expect(profile, 'yield 0.11').toContain('"yieldRatio":0.11');
      expect(profile, 'shelf life 60 days').toContain('"shelfLifeDays":60');
      expect(profile, 'register 8,500c/kg').toContain(
        '"salePriceCentsPerKg":8500',
      );
    });
  });

  test('The batch preview shows input, output, shelf life and estimated value.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    // The wizard is real and asks for a lot, but nothing can be previewed yet.
    await expect(
      office.getByText('Pick the lot, batch or product to process.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the guided batch has no raw milk lot to preview - no input kg, 11% output kg, shelf life or estimated value is computed, and quality carried is not shown even when a line exists',
    );
    await expect(office.getByText(/estimated gross/i)).toBeVisible();
    await expect(office.getByText(/quality carried/i)).toBeVisible();
  });

  test('The sale price is read-only and enforced at every outlet.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no cheese lot exists to sell, so no read-only $85/kg price is shown and no outlet enforces it - the price appears only in the Sale panel when a finished lot is on hand; the register is one authority at 8,500c/kg, but CL-02 caps the direct channel at book value while sell_product pays the register, and CL-03 applies a 5% unknown-grade haircut because artisan is not in GRADE_DISCOUNTS',
    );
    await expect(page.getByText(/read-only/i).first()).toBeVisible();
    await expect(page.getByText(/\$85(\.00)?\/kg/).first()).toBeVisible();
  });

  test('Shelf life and spoilage are visible before loss and reported after.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no cheese batch exists, so there is no 60-day aging clock, no amber 15 / red 5 kg-at-risk line and no spoilage report with kg and value lost',
    );
    await expect(page.getByText(/days to expiry/i).first()).toBeVisible();
    await expect(page.getByText(/spoilage/i).first()).toBeVisible();
  });

  test('Raw-lot quality carries into the finished lot.', async ({ page }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: the batch preview reads yield and price from the line profile only and the lot inspector shows the output grade without the input grade, so no quality is carried from a raw lot into a finished cheese lot; CL-04 confirms the batch reads quantity/unit/value/withdrawal only, discarding milk grade, fat, protein, SCC and net multiplier, so every finished lot is artisan at a flat price',
    );
    await expect(page.getByText(/quality carried/i)).toBeVisible();
  });

  test('The line and stock contribute to NAV exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no cheese line or cheese stock exists, so no NAV contribution is shown in the desk, let alone counted once; the structure is counted once in the structures bucket (stage 02), but CL-12 lets sell_structure decapitalise a live line while the line record keeps producing',
    );
    await expect(page.getByText(/NAV/).first()).toBeVisible();
  });

  test('Every failure is specific, non-destructive and recoverable.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    test.fail(
      true,
      'gap: no cheese failure can be triggered, and the desk shows no refusal-with-recovery pattern for a duplicate batch, capacity or a lien; the engine rejects capacity, cash, withdrawal and expiry specifically, but CL-05 has no duplicate-batch guard (a retry mints a second batch and charges again), CL-06 blocks on the first matching lot, and CL-07 turns an oversized direct sale into a HARNESS_ERROR',
    );
    await expect(page.getByText(/no double mint/i)).toBeVisible();
  });

  test('No tool name, JSON or raw lot id appears on the shop card, batch dialog or receipt; the batch id lives in Details.', async ({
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

  test("Batch kg is a bounded whole number (1 to 120 kg/day and the lot's available kg) defaulting to a valid batch, and every figure carries kg, $/kg or days.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    test.fail(
      true,
      "gap: batch kg is capped only by the inventory lot, never by a 120 kg/day line capacity, and `process_value_added_batch` takes no quantity, so the typed kg is discarded; no $/kg figure or day-labelled shelf is shown",
    );
    await expect(
      office.getByRole('spinbutton', { name: 'Batch quantity' }),
    ).toBeVisible();
  });

  test('The Review step shows in kg -> out kg, shelf life and estimated gross before the batch runs, and the receipt settles the actual lot.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    // The wizard really does have a Review step in its step list.
    await expect(office.getByText(/Review/).first()).toBeVisible();
    test.fail(
      true,
      'gap: Review is unreachable without a lot and would show no in kg -> out kg, shelf life or estimated gross, and no receipt settles an actual processed lot',
    );
    await expect(office.getByText(/kg in .*kg out/i)).toBeVisible();
  });

  test('The payback figure is labelled an estimate with its assumptions; a stale lot shows salvage value, not zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await processing(page);
    const shop = await shopProcessing(page);
    const cheese = lineCard(shop, 'Farmhouse cheese');
    // The Shop payback is honest about being gross-only.
    await expect(
      cheese.getByText(/Payback at full capacity: ~\d+ days/),
    ).toBeVisible();
    await expect(cheese.getByText(/before labour, energy and grade/)).toBeVisible();
    test.fail(
      true,
      'gap: payback is gross-per-day only and is not repeated in the build confirm; no stale lot exists to show a salvage value instead of zero',
    );
    await expect(cheese.getByText(/net payback|after labour/i)).toBeVisible();
    await expect(page.getByText(/salvage/i).first()).toBeVisible();
  });

  test('At 360 px no overflow, axe clean with the dialog open; a test names the capacity cap and the receipt stage.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processing(page);
    await batchWizard(office);
    test.fail(
      true,
      'gap: no capacity cap or receipt stage exists for a cheese batch to name - the kg field is capped only by the lot',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(
      office.getByText(/capacity left today|up to today's remaining capacity/i),
    ).toBeVisible();
  });
});
