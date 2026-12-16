import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Processor counterparty - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Processor card in Neighbours or the
 * Market screen, the Send to processing flow, the Finished goods shelf and
 * spoilage alerts.
 *
 * Analysis (Partially supported): the Processing desk already reads lines,
 * batches, finished lots, an aging ladder and a read-only sale panel, and the
 * batch wizard previews the deal, but the processor itself is one counterparty
 * row: there is no processor card, no welfare grade, no standing effect, no
 * pickup-day contract, no dated receivable tracker and no single finished-goods
 * shelf.
 *
 * Results (prompt_results/entity-readiness/workers/processor): partially
 * functional; findings 0 high, 1 medium, 0 low; PR-M1 leaves the catalog
 * per-processor reputation key unseeded, so a read through it falls back to the
 * base processor key with a fabricated neutral score.
 */
const prompt = loadPrompt('plan-prompt/workers-20-processor.md');

/** Open the Farm office on one desk and return the dialog. */
async function desk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can send a lot to processing and understand the payout and pickup date without reading JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Processing');
    // The desk and its guided batch flow are real...
    await expect(
      office.getByRole('heading', { name: 'Processing lines' }),
    ).toBeVisible();
    await expect(
      office.getByRole('button', { name: 'Guided batch' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the shipment contract is hidden in a generic form - the receipt drops the pickup day, standing delta and welfare multiplier the engine returns (the standing key it reports may not be the one it read, PR-M1)',
    );
    await expect(office.getByText(/Pickup day/i).first()).toBeVisible();
    await expect(office.getByText(/Payout estimate/i).first()).toBeVisible();
  });

  test('Finished goods show an expiry countdown and are blocked from sale when spoiled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Processing');
    await expect(
      office.getByRole('heading', { name: 'Packhouse' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the spoilage clock is informational - the aging ladder warns in words but the shelf has no per-item Sell/Dispose and no blocked state',
    );
    await expect(office.getByText(/blocked/i).first()).toBeVisible();
    await expect(office.getByText(/days left/i).first()).toBeVisible();
  });

  test('Processor standing changes with welfare and quality events and affects terms.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    // Counterparty standing is a real band and gauge...
    await expect(
      office.getByRole('heading', { name: 'Buyer standing' }),
    ).toBeVisible();
    // Engine authority (stage 3): welfare writes the standing that then prices
    // the payout and shortens the settlement lag (14 / termsMultiplier days).
    const { sessionId } = await createSession(page.request);
    try {
      const turn = await submitTurn(page.request, sessionId, [
        { name: 'get_reputation', args: { counterpartyId: 'processor' } },
      ]);
      expect(turn.ok, `the processor standing should answer: ${turn.code}`).toBe(
        true,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the processor has no card with a welfare grade, no standing event history and no stated effect on price or terms; PR-M1 makes the catalog per-processor key a fabricated neutral read, and welfare +1..3 / -1..-5 moves only the base key',
    );
    await expect(
      office.getByText(/welfare.*standing|standing.*welfare/i).first(),
    ).toBeVisible();
  });

  test('A receivable is dated and collected once.', async ({ page }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    // Obligations carry the scheduled amount...
    await expect(
      office.getByRole('heading', { name: 'Obligations' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no processor receivable tracker exists - the dated scheduling item and ledger entry surface only through obligations and buyer totals, though the pickup-day collection removes the item once',
    );
    await expect(office.getByText(/pending/i).first()).toBeVisible();
    await expect(office.getByText(/collected/i).first()).toBeVisible();
  });

  test('A spoiled or rejected lot never becomes cash.', async ({ page }) => {
    await startFarm(page);
    const office = await desk(page, 'Processing');
    await expect(
      office.getByRole('heading', { name: 'Packhouse' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Packhouse offers "Sell for salvage" on a spoiled lot, so spoiled goods can still become cash',
    );
    await expect(
      office.getByText(/cannot be sold/i).first(),
    ).toBeVisible();
  });

  test('The processor is shown as a counterparty, not a persona.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await expect(office.getByText('Relationship board')).toBeVisible();
    await expect(office.getByText(/processor/i).first()).toBeVisible();
    await expect(
      office.getByText(/wife|husband|children|birthday|home life/i),
    ).toHaveCount(0);
  });

  test('No raw tool name, JSON or lot id appears on the send dialog or shelf; each shelf item names its product and status in words.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Processing');
    await plainLanguage(page);
    await expect(
      office.getByRole('heading', { name: 'Processing records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: processing records and shelf lots are listed by raw id, and there is no send dialog with a named product and status per item',
    );
    await expect(office.getByText(/status: (good|expiring|blocked)/i).first()).toBeVisible();
    await expect(office.getByText(/finished goods shelf/i).first()).toBeVisible();
  });

  test('Expiry is a date, a countdown and a status word, and the payout is labelled an estimate until the receivable posts.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Processing');
    await expect(
      office.getByRole('heading', { name: 'Packhouse' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Packhouse shows days left only, not a date plus countdown plus status word, and there is no payout estimate',
    );
    await expect(office.getByText(/expires? (on )?day \d+/i).first()).toBeVisible();
  });

  test('The send preview restates standing, payout, pickup date and shelf life, and the booked shipment ends in an in-dialog receipt with "Send another".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Processing');
    await expect(
      office.getByRole('button', { name: 'Guided batch' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the send preview shows an outcome banner and changed sections only - no standing, payout, pickup or shelf life - and there is no booking receipt with "Send another"',
    );
    await expect(
      office.getByRole('button', { name: 'Send another' }),
    ).toBeVisible();
  });

  test('A pending receivable is never shown as collected, and a disposed item can no longer be sold.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Processing');
    await expect(
      office.getByRole('heading', { name: 'Processing lines' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no receivable states exist and a disposed item is not tracked back to the shelf',
    );
    await expect(
      office.getByText(/pending.*not collected|disposed.*cannot be sold/i).first(),
    ).toBeVisible();
  });

  test('At 360 px the shelf and tracker do not overflow horizontally, axe is clean of serious/critical violations, and a test names the spoilage block.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page, 'Processing');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: a spoiled shelf lot is not blocked from sale, so the spoilage block cannot be named',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/cannot be sold/i).first()).toBeVisible();
  });
});
