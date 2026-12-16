import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Booked-value-inflation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Market desk (outlet board and quote cards),
 * Sale wizard (quantity, outlet, optional floor), Settlement ticket, Finance
 * desk NAV statement, and the Journal's price-correction lines.
 *
 * Analysis (Partially supported): the guided sale previews an itemized
 * estimate from the engine's per-lot quote (grade, standing, moisture,
 * dockage, bin mixing, one haircut line, net), the engine settles payable as
 * the lower of booked value and the grade-adjusted quote with a zero quote
 * paying zero, and the NAV breakdown reconciles assets minus liabilities. But
 * no guided surface shows the booked value or the ceiling, there is no floor
 * field to be ignored, the persisted receipt carries only the net, and the NAV
 * statement has no per-sale delta.
 *
 * Results (prompt_results/testing-readiness/booked-value-inflation-farmer):
 * the booked ceiling and caller-floor guards hold; findings 0 high, 1
 * medium-high, 1 medium, 2 low - F1 a caller contaminated:true can raise the
 * payable price through the unpriced `_downgraded` suffix (medium-high); F2 the
 * elevator applies standing twice (medium); F3 NAV trusts booked lot value
 * uncapped and F4 finished flower goods skip the booked-value cap by design
 * (low).
 */
const prompt = loadPrompt('testing_prompts/18-booked-value-inflation-farmer.md');

/** The farm office on one desk. */
async function office(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Payable is the lower of booked value and the graded quote, and a zero quote pays zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openAction(page, 'sell');
    // The estimate is itemized and labelled an estimate.
    await expect(sale.getByText(/estimate/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the preview shows the net quote only - the booked value and the ceiling ("the lower number pays") are never displayed, and a zero quote has no warning (market-sale-paths.ts:700-718 already applies Math.min)',
    );
    await expect(sale.getByText(/booked/i).first()).toBeVisible();
    await expect(sale.getByText(/ceiling|lower number pays/i).first()).toBeVisible();
  });

  test('A caller floor above the quote is ignored and echoed, never posted.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openAction(page, 'sell');
    test.fail(
      true,
      'gap: the guided wizard has no floor field (lot, channel and quantity only), so the ignored-floor lesson has no moment to land; the ignored key appears later in the journal (journal-panel.tsx:216-219)',
    );
    await expect(sale.getByLabel(/floor/i)).toBeVisible();
    await expect(sale.getByText(/ignored - the quote pays/i)).toBeVisible();
  });

  test('Grade discounts are applied from lot state, not from a caller label.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openAction(page, 'sell');
    // The estimate lists the quality rows it can attribute.
    await expect(sale.getByText(/grade|moisture|dockage/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: F1 (Medium-high) - settle_specialty_contract feeds the caller contaminated:true into contaminationDowngrade, and the `_downgraded` suffix misses GRADE_DISCOUNTS, so the 5% default can raise a grade discounted above 5%; the wizard also has no engine-set grade chip',
    );
    await expect(sale.getByText(/set by lot state/i).first()).toBeVisible();
  });

  test('Elevator, direct and spot outlets price the same graded lot consistently.', async ({
    page,
  }) => {
    await startFarm(page);
    const market = await office(page, 'Market');
    await expect(market.getByText(/commodity prices/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: F2 (Medium) - the elevator applies the standing multiplier twice (settledLotPriceCents plus applyReputationTermsToSettlement) while spot applies one; no surface prices one graded lot across elevator, direct and spot with fees named',
    );
    await expect(market.getByText(/elevator.*direct.*spot|parity/i).first()).toBeVisible();
  });

  test('No cash, receivable or NAV bucket grows by the forged amount.', async ({
    page,
  }) => {
    await startFarm(page);
    const finance = await office(page, 'Money');
    // The NAV breakdown is a standing statement of assets and liabilities.
    await expect(finance.getByText(/NAV|net worth/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: F3 (Low) - collectRawSums sums lot.valueCents into NAV uncapped, and the finance desk shows no per-sale before/after delta, so a forged bucket could only be spotted by hand',
    );
    await expect(finance.getByText(/before .* after|delta/i).first()).toBeVisible();
  });

  test('The outlet board and ticket show no raw tool name, JSON or lot id; the outlet and lot are named in farm words.', async ({
    page,
  }) => {
    await startFarm(page);
    const market = await office(page, 'Market');
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the lot id leads in the sale wizard list and the comparison select (grain-sale-wizard.tsx:191-201; market-desk.tsx:990-994) instead of "Corn - US No. 2 - Bin 3".',
    );
    await expect(market.getByText(/F-001|LOT-/).first()).toBeHidden();
  });

  test('Price, quantity and freight carry units and bounds, the floor is optional and defaults empty, and every number is tabular.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openAction(page, 'sell');
    // The quantity control is bounded to the lot and named with its unit.
    await expect(
      sale.getByRole('spinbutton', { name: /quantity to sell/i }),
    ).toBeVisible();
    await expect(sale.getByText(/bushels|tonnes|bu\b/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: freight is missing from the estimate while the haul wizard mentions the elevator queue, and no floor field exists to default empty',
    );
    await expect(sale.getByText(/freight/i).first()).toBeVisible();
  });

  test('The preview shows booked, quote, discounts and net with the ceiling marked, and the ticket keeps an ignored floor visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openAction(page, 'sell');
    await expect(sale.getByText(/net/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: booked and the ceiling are absent from the preview, and the persisted receipt is net only (protocol.ts:1350-1367), so an ignored floor cannot survive on the ticket',
    );
    await expect(sale.getByText(/booked/i).first()).toBeVisible();
    await expect(sale.getByText(/ignored/i).first()).toBeVisible();
  });

  test('The sale ends in an in-dialog receipt whose NAV delta matches the ticket, never the forged invoice.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openAction(page, 'sell');
    await expect(sale.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the receipt carries the verdict and money lines, not a NAV before/after that reconciles to the ticket; line items are not published after the sale (market-depth.tsx:543-547)',
    );
    await expect(sale.getByText(/NAV before/i)).toBeVisible();
    await expect(sale.getByText(/NAV after/i)).toBeVisible();
  });

  test('At 360 px the ticket has no horizontal overflow, and axe reports no serious or critical violations with the preview open.', async ({
    page,
  }) => {
    await startFarm(page);
    const sale = await openAction(page, 'sell');
    await noOverflow360(page, { dialog: true });
    await expect(sale).toBeVisible();
    test.fail(
      true,
      'gap: the sale preview is not axe-clean',
    );
    await axeClean(page, { dialog: true });
  });
});
