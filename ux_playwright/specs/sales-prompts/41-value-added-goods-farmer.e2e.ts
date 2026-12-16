import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Value-added goods - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Creamery / Cannery" building card once a
 * processing line is owned; a finished-goods shelf card; suggestion cards
 * ("Your cheddar is ready to sell", "Butter expires in 3 days"); inbox sale
 * results.
 *
 * Analysis (Partially supported): the Processing desk is the strongest sales
 * surface in the dashboard (line cards with capacity and aging clocks, a
 * guided batch wizard with a live yield preview, raw-versus-processed
 * comparison and expiry alerts), but the finished-goods shelf is a read-only
 * sale line, the spoiled-good disposal is not reachable from the guided
 * catalog, and the batch cost is never itemized.
 *
 * Results (prompt_results/agent-sales-readiness-v2/41-value-added-goods-farmer):
 * partial; findings 2 high, 6 medium, 5 low - an expired first lot blocks every
 * sale of the same product (H1), the spoilage refusal drops the enabling tool
 * and lot id (H2), sale and disposal disagree on expiry (M1), standing is
 * written but never priced (M2) and the sale receipt carries no cost basis
 * (M5).
 */
const prompt = loadPrompt('sales-prompts/41-value-added-goods-farmer.md');

/** The farm office with the Processing desk open. */
async function processingDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Processing');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The Processing desk with the guided batch wizard open inside it. */
async function batchWizard(page: Page): Promise<Locator> {
  const office = await processingDesk(page);
  await office.getByRole('button', { name: 'Guided batch' }).click();
  await expect(
    office.getByRole('heading', { name: 'Processing batch' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can run a batch from raw lot to finished lot to sale without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await batchWizard(page);
    await expect(
      office.getByText(/Pick the line that will run the batch|No processing lines are built yet/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the batch wizard hands off to the generic action form and there is no finished-goods shelf or sale stage to complete the chain',
    );
    await expect(
      office.getByRole('region', { name: 'Finished goods shelf' }),
    ).toBeVisible();
  });

  test('The recipe card shows yield, cost, expected price and shelf life before a batch starts.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await batchWizard(page);
    // The wizard previews yield, shelf life and gross as an estimate.
    await expect(office.getByRole('list', { name: 'Steps' })).toContainText('Review');
    test.fail(
      true,
      'gap: there is no per-recipe card with yield, cost, expected price and shelf life - the preview states that cost is posted by the engine (labour + energy) rather than itemizing it',
    );
    await expect(
      office.getByRole('region', { name: 'Recipe card' }),
    ).toBeVisible();
  });

  test('The finished lot shows a live freshness state and the days remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processingDesk(page);
    await expect(office.getByText('Processing lines', { exact: true })).toBeVisible();
    // Engine authority (stages 1 and 8): the status read publishes shelf life,
    // prices and expected revenue, and a read changes no state or cash.
    const { sessionId } = await createSession(page.request);
    try {
      const first = await submitTurn(page.request, sessionId, [
        { name: 'get_value_added_status', args: {} },
      ]);
      expect(first.ok, `the status read answers: ${first.code}`).toBe(true);
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const second = await submitTurn(page.request, sessionId, [
        { name: 'get_value_added_status', args: {} },
      ]);
      expect(
        second.results[0]?.stateHash,
        'the status read is read-only',
      ).toBe(first.results[0]?.stateHash);
      const after = await sessionDetail(page.request, sessionId);
      expect(after.context?.finance?.cashCents ?? 0).toBe(cashBefore);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the aging clock is drawn per line for its oldest batch only - no finished lot on a shelf shows its own freshness state and days remaining',
    );
    await expect(
      office.getByRole('region', { name: 'Finished goods shelf' }),
    ).toBeVisible();
  });

  test('Selling an in-date lot posts the published price; an expired lot is rejected with an explanation and a disposal action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processingDesk(page);
    await expect(office.getByText('Processing lines', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the sale line is read-only text - no sell verb carries the lot, expired disposal is not in the guided catalog, and the copy promises a salvage value that no path pays (the engine returns EXPIRED_PRODUCT)',
    );
    await expect(office.getByRole('button', { name: 'Discard' })).toBeVisible();
  });

  test('The player can compare "sell raw" versus "process and sell" before committing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await batchWizard(page);
    await expect(office.getByRole('list', { name: 'Steps' })).toContainText('Review');
    test.fail(
      true,
      'gap: the compare strip lists each line\'s gross for the lot, but the raw sale value is not one of the rows, so "sell raw instead" is never shown beside the processed value',
    );
    await expect(office.getByText('Sell raw instead')).toBeVisible();
  });

  test('Batch size trade-offs (more product versus spoilage risk) are visible in the preview.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await batchWizard(page);
    await expect(office.getByRole('list', { name: 'Steps' })).toContainText('Review');
    test.fail(
      true,
      'gap: the preview relates no batch size to spoilage risk or days of demand - there is no demand estimate to warn with',
    );
    await expect(office.getByText(/spoilage risk/i)).toBeVisible();
  });

  test('The sale ticket reconciles to the price shown on the shelf.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processingDesk(page);
    await expect(office.getByText('Processing lines', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no shelf price and no finished-good sale ticket - the sale is sell_direct with a generic receipt, so nothing reconciles',
    );
    await expect(office.getByText(/shelf price .* ticket price/i)).toBeVisible();
  });

  test('A spoiled lot is kept visible in history and never mints cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processingDesk(page);
    await expect(office.getByText('Processing lines', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the spoiled batch record is deleted on disposal and no card keeps it with a cause note - the sale line even advertises a salvage value that the engine refuses to pay',
    );
    await expect(office.getByText('EXPIRED - cannot be sold')).toBeVisible();
  });

  test('No raw tool name, JSON, recipe id or lot id appears on the line, shelf or receipt; the recipe is named and finished goods are named by product.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processingDesk(page);
    await expect(office.getByText('Processing lines', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: processing records and lot rows are listed by raw id and product id, and no finished goods are named by product on a shelf',
    );
    await expect(
      office.getByRole('region', { name: 'Finished goods shelf' }),
    ).toBeVisible();
  });

  test('The batch size is bounded by the line capacity and the raw lot, unit-labelled and defaulted, with the yield preview updating as it changes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await batchWizard(page);
    await expect(office.getByRole('list', { name: 'Steps' })).toContainText('Review');
    test.fail(
      true,
      'gap: process_value_added_batch has no quantity argument, so the wizard previews a quantity the engine will not honour - there is no bounded, unit-labelled batch-size control',
    );
    await expect(
      office.getByRole('spinbutton', { name: 'Batch quantity' }),
    ).toBeVisible();
  });

  test('The batch review shows yield, cost lines, expected revenue, shelf life and the sell-raw alternative before Start.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await batchWizard(page);
    await expect(office.getByRole('list', { name: 'Steps' })).toContainText('Review');
    test.fail(
      true,
      'gap: the preview shows planned kg, output kg, shelf life and estimated gross, but no cost lines (raw value, labour, energy, packaging) and no sell-raw alternative',
    );
    await expect(
      office.getByRole('region', { name: 'Batch review' }),
    ).toBeVisible();
  });

  test('Starting a batch and selling a lot each end on an in-dialog receipt, and the sale ticket price equals the shelf price or the sale is blocked.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await batchWizard(page);
    await expect(office.getByRole('list', { name: 'Steps' })).toContainText('Review');
    test.fail(
      true,
      'gap: the wizard opens the action form instead of ending on a receipt, and there is no finished-good sale ticket to reconcile with a shelf price',
    );
    await expect(
      office.getByRole('region', { name: 'Batch receipt' }),
    ).toBeVisible();
  });

  test('The freshness state is a word plus days remaining, and an expired lot says "EXPIRED - cannot be sold" in text before any discard action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processingDesk(page);
    await expect(office.getByText('Processing lines', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no finished lot sits on a shelf, so no word-plus-days freshness state or expired text precedes a discard action - only spoiled batch badges exist',
    );
    await expect(office.getByText('EXPIRED - cannot be sold')).toBeVisible();
  });

  test('A test names the no-spoilage-mint rule: an expired lot cannot produce a cash posting on any path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await processingDesk(page);
    await expect(office.getByText('Processing lines', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no surface states or proves that an expired lot cannot mint cash - finishedGoodSaleGate returns EXPIRED_PRODUCT and the disposal posts a loss plus a fee, but the UI still shows a salvage value',
    );
    await expect(office.getByText(/expired lot cannot mint cash/i)).toBeVisible();
  });
});
