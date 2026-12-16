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
  idempotencyConflict,
  noOverflow360,
  plainLanguage,
  unitsOnNumbers,
} from '../../support/probes.ts';

/**
 * Operating line of credit - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Finance card "Operating line"; Plan-queue
 * chore "Draw working capital"; Inbox payment notices; deadline rail; journal;
 * suggestion "Cash is tight - the line is available".
 *
 * Analysis (Partially supported): the Money desk shows the line's limit,
 * drawn balance, available credit and utilisation, the lender shelf, pledged
 * lots, a covenant table and the deadline rail, and draw/repay are real tools
 * with dry-run previews; but no surface shows the rate built from prime and
 * standing, the day-275 renewal, or a next payment, and the draw is a generic
 * cents form with no fee or cash-flow preview and a receipt that drops the
 * numbers.
 *
 * Results (prompt_results/entity-readiness/finance/operating-line): partially
 * functional - 2 medium (OL-1, OL-2), 2 low (OL-3, OL-4), 0 high; draws,
 * repayments, nightly interest, the day-275 rollover, covenant checks, lien
 * gates, standing-priced terms and NAV are live, but the status tool never
 * publishes the line's own live rate (OL-1) and the Night cover draw ignores
 * the persisted package ceiling (OL-2).
 */
const prompt = loadPrompt('plan-prompt/finance-01-operating-line.md');

/** Open the Money desk and wait for the credit-line card. */
async function money(page: Page): Promise<Locator> {
  await openOffice(page, 'Money');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Credit line' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can open, draw, repay and read the cost without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(office.getByText('Utilisation')).toBeVisible();
    test.fail(
      true,
      'gap: the credit-line card shows limit, drawn and utilisation only; a draw runs through the generic action form with no rate, fee or next-payment readout, and there is no repay sheet (results: OL-1 - the line rate is never published)',
    );
    await expect(
      office.getByRole('region', { name: 'Draw sheet' }),
    ).toBeVisible();
  });

  test('Terms are read-only and derived from prime and standing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(office.getByText('Utilisation')).toBeVisible();
    test.fail(
      true,
      'gap: no rate, prime, spread or standing factor is displayed anywhere on the Money desk - get_credit_status computes them but they are not rendered (results: prime 8.0%, spreads A 2.5 / B 4.0 / C 6.0 and the standing factor are assembled only in the Night accrual)',
    );
    await expect(office.getByText(/prime \+ spread/i)).toBeVisible();
  });

  test('The draw preview shows rate, fee, next payment and deadline.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Credit line' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no draw dialog, so no rate, fee, next payment or deadline is previewed',
    );
    await expect(
      office.getByRole('region', { name: 'Draw preview' }),
    ).toBeVisible();
  });

  test('Covenants, collateral and check day are visible before a breach.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Covenants' }),
    ).toBeVisible();
    await expect(
      office.getByRole('heading', { name: 'Collateral' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: both panels are empty on a fresh farm, covenant status is derived heuristically in the client, and no check day is shown as a pre-breach warning (results: the engine checks day 306 against 500,000c / 0.6 / 1.2 / 200,000c)',
    );
    await expect(office.getByText(/day 306/)).toBeVisible();
  });

  test('A missed deadline or breach is recoverable and remembered.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Obligations' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no breach or missed-payment state with a cure path, and nothing records a default in standing - a breach row shows only a badge and days left (results: a breach posts a waiver fee, a cure-by day and a spread step-up)',
    );
    await expect(office.getByText(/cure by paying down/i)).toBeVisible();
  });

  test('Reputation visibly changes terms.', async ({ page }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Credit line' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the desk shows no standing tier, reputation score or term multiplier beside the rate',
    );
    await expect(office.getByText(/standing tier/i)).toBeVisible();
  });

  test('A lien blocks a sale with an explanation.', async ({ page }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Collateral' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no pledged asset exists to block a sale, and no plain-language lien block with a release path is rendered',
    );
    await expect(office.getByText(/pledged to your lender/i)).toBeVisible();
  });

  test('Every cash movement posts exactly once.', async ({ page }) => {
    await startFarm(page);
    await money(page);
    await idempotencyConflict(page);
  });

  test('The AI cockpit can replay the credit decision and draw.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of a credit decision or draw - finance tools have no trace domain',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or lender id appears on the draw, covenant or ledger surface; the line is named by lender and limit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    test.fail(
      true,
      'gap: the line is titled "Credit line" and never named by lender and limit, and the Inbox leaks the raw borrow_operating_line tool name',
    );
    await plainLanguage(page);
    await expect(office.getByText(/lender and limit/i)).toBeVisible();
  });

  test('Every number is bounded (whole dollars, max = available credit), unit-labelled ($, %, days) and defaulted to the smallest useful draw.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: there is no draw amount field to bound to available credit, label in dollars or default to the smallest useful amount',
    );
    // Engine authority (results stage 2): a fractional draw is a validation
    // error, never a partial posting.
    const { sessionId } = await createSession(page.request);
    try {
      const refused = await submitTurn(page.request, sessionId, [
        { name: 'borrow_operating_line', args: { amountCents: 100.5 } },
      ]);
      expect(refused.ok, 'a fractional draw is refused').toBe(false);
      expect(JSON.stringify(refused)).toMatch(/whole|integer|VALIDATION/i);
    } finally {
      await stopSession(page.request, sessionId);
    }
    await unitsOnNumbers(page);
    await expect(
      page
        .getByRole('dialog')
        .getByRole('spinbutton', { name: /draw amount/i }),
    ).toBeVisible();
  });

  test('The draw preview shows rate, fee, next payment, cash before → after and the deadline before commitment, and ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(
      office.getByRole('heading', { name: 'Credit line' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no draw sheet shows cash before → after or the deadline, and no in-dialog receipt follows a draw - the receipt keeps at most four cents details (results: OL-4 Low - a repayment that pays nothing still reports OK)',
    );
    await expect(
      office.getByRole('region', { name: 'Draw receipt' }),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets are 44 px, axe is serious/critical clean, and the chart has a text equivalent.', async ({
    page,
  }) => {
    await startFarm(page);
    await money(page);
    test.fail(
      true,
      'gap: there is no balance-over-the-season chart or text summary on the desk, so the chart criterion cannot be met',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/balance over the season/i)).toBeVisible();
  });

  test('A test names the read-only rate and the whole-dollar validation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await money(page);
    await expect(office.getByText('Utilisation')).toBeVisible();
    test.fail(
      true,
      'gap: no rate is displayed read-only and no draw amount field validates whole dollars (results: OL-2 Medium - the Night cover draw can exceed the filed package limit)',
    );
    await expect(office.getByText(/whole-dollar/i)).toBeVisible();
  });
});
