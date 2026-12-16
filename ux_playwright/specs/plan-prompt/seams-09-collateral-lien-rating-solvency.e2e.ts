import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Collateral, lien, rating and solvency chain - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Credit health card in the plan queue when
 * cash or collateral is tight; a Collateral locked banner on affected lots; a
 * Distress card when the operating account goes negative; an insolvency gauge
 * when the clock starts.
 *
 * Analysis (Partially supported): the Money desk already shows a lender shelf
 * with pledged lots, receipt/payoff/lien state and a payoff button, a
 * borrowing-base panel, a collateral table with a derived lien ratio, an
 * emergency-credit card with rate and a default receipt, and a button for the
 * insolvency read; but there is no standing-band header or rating-event card,
 * no distress countdown with nightly fees and cure options, no lien badge on
 * the asset or in the pre-sale gate, no pledge preview, and no insolvency panel
 * that matches scoring before the end.
 *
 * Results (prompt_results/entity-readiness/finance/collateral-lien):
 * partially ready (Partially functional); findings 1 high, 3 medium, 2 low -
 * LIEN-05 pledged lots sell through unguarded outlets, LIEN-06 a blocked sale
 * marks a covenant breach, LIEN-07 a pledge records no secured loan, LIEN-08
 * receipts can be filed for unstored inventory.
 */
const prompt = loadPrompt('plan-prompt/seams-09-collateral-lien-rating-solvency.md');

/** Open the Money desk in the Farm Office. */
async function openDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Money');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.locator('dl[aria-label="Desk key figures"]'),
  ).toBeVisible();
  return office;
}

/** Open a tool from the "All farm tools" index, searched by its tool name. */
async function openTool(page: Page, needle: string): Promise<Locator> {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await index.getByRole('textbox', { name: 'Search tools' }).fill(needle);
  await index.locator('ul button').first().click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see why a pledged asset cannot be sold and how to release it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Collateral').first()).toBeVisible();
    test.fail(
      true,
      'gap: LIEN-05 (High) and LIEN-07 (Medium) - the Collateral table lists liens but no sale block explains why an asset cannot be sold, and no release action sits beside it: the block only arrives as a dispatch refusal and is bypassed at deliver_to_coop, trade_with_neighbour, donate, settle_negotiated_sale and crop-share lease settlement; the pledge also records no secured loan, so payoff always targets the operating line',
    );
    await expect(office.getByText(/cannot be sold until/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /release lien/i }).first(),
    ).toBeVisible();
  });

  test('Collateral value is shown as derived from the asset, never typed by the player.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(
      office.getByText(/Value as reported; ratio is lien/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: LIEN-08 (Medium) - the lien table prints the value "as reported" and never derives it from the underlying asset; rows do not expand to the asset, and a warehouse receipt can be filed for a lot with no storage structure, so the collateral value can rest on unstored, unverifiable grain',
    );
    await expect(office.getByText(/underlying asset/i).first()).toBeVisible();
  });

  test('A rating event changes the rate and borrowing base visibly, and a later draw reflects it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: LIEN-09 (Low) - the engine derives STRONG/STABLE/WATCH/RESTRICTED but the desk shows no band chip, rate, threshold markers or rating history - only the default receipt names the rating - so a later draw cannot reflect a downgrade; the whatIf guarantee rate is still caller-influenced outside the hypothetical block',
    );
    await expect(office.getByText(/rating event/i)).toBeVisible();
  });

  test('The distress panel shows days negative, fees and cure options before failure.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Emergency credit')).toBeVisible();
    test.fail(
      true,
      'gap: stage-4 - there is no distress panel with days negative, accrued nightly fees or a cure menu: the emergency credit card explains the rate and cap, but the default receipt arrives after the fact even though the Night already tracks negative-cash days, covenant check day 306, a 7-day cure window and 25,000c waiver fees',
    );
    await expect(office.getByText(/days negative/i)).toBeVisible();
  });

  test("The insolvency preview matches the terminal NAV outcome's stated reason and basis.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    test.fail(
      true,
      "gap: stage-9 - no insolvency preview is rendered on the desk: the solvency tool is a button whose reason, liquidation order and recovery only appear in the generic outcome banner, and nothing states it shares scoring's basis (scoring is lien-agnostic and pledged lots keep their inventory NAV, LC-16)",
    );
    await expect(office.getByText(/liquidation order/i)).toBeVisible();
  });

  test('Fees and cash movements post once and balance in the ledger.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Obligations')).toBeVisible();
    test.fail(
      true,
      'gap: stage-9 - no distress fee line or ledger reconciliation is shown on the desk; the engine already posts every movement through balanced ledger entries (payoff as operating-loan/cash, waiver fee as professional-fees/cash) and re-derives cash from the ledger',
    );
    await expect(office.getByText(/posted once/i).first()).toBeVisible();
  });

  test('Every block or failure has a specific reason and a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: LIEN-06 (Medium) - the only specific reason on the desk is the covenant-headroom not-published note; blocks on pledged lots and downgrades carry no reason and no next action, and six guarded outlets write the permanent collateral_sold_without_consent marker when a sale is merely blocked while an actual unguarded sale leaves no marker',
    );
    await expect(office.getByText(/next action/i).first()).toBeVisible();
  });

  test('Pledge, rating and distress state survive the tick and year boundary and remain inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Year boundary')).toBeVisible();
    test.fail(
      true,
      'gap: stage-4 - no pledge, rating or distress state exists to survive a tick or the year boundary, and the Year boundary panel shows no lien or band carry; the engine already keeps year-stamped covenant markers and drops prior-year breaches each pass',
    );
    await expect(
      office.getByText(/pledge.*year boundary|year boundary.*pledge/i),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or internal asset id appears on the lender desk or the sale block; the block names the lender and amount in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openDesk(page);
    test.fail(
      true,
      'gap: LIEN-07 (Medium) - there is no sale block at all, and pledged lots (when any exist) are named by raw lot id in mono (finance-desk.tsx:300-306), never with the lender and amount in words; the pledge marker records no holder or secured loan id, so the readout cannot even name which debt a pledge secures',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/This lot is pledged to/i)).toBeVisible();
  });

  test('The pay-down amount is bounded by cash and the balance, defaulted to a cure, and shows the after state before posting.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Credit line')).toBeVisible();
    test.fail(
      true,
      'gap: LIEN-07 (Medium) - there is no pay-down form on the desk (only the generic action form), so no bound, default or after-state preview exists; pay_off_lien always pays the operating line, even when the collateral secures a term loan',
    );
    await expect(
      office.getByLabel(/pay-down amount|amount to pay/i),
    ).toBeVisible();
  });

  test('The pledge dialog shows the asset value, advance rate and new borrowing base before consent, and the asset is a picker.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'pledge_collateral');
    await expect(
      action.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: LIEN-08 (Medium) and stage-2 - the pledge form shows no asset value, advance rate or resulting borrowing base before consent, and offers no eligible-asset picker; eligibility accepts a lot receipted without a storage structure',
    );
    await expect(action.getByText(/advance rate/i)).toBeVisible();
    await expect(action.getByLabel(/asset/i)).toBeVisible();
  });

  test('Band changes, fees and the insolvency preview are labelled by epistemic status; a missing value is not shown as zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Borrowing base').first()).toBeVisible();
    test.fail(
      true,
      'gap: LIEN-09 (Low) - band changes, distress fees and the insolvency preview are not rendered at all, so none of them carries a settled/projected label; the one hypothetical readout that exists is itself caller-influenced outside its hypothetical block',
    );
    await expect(office.getByText(/band change/i)).toBeVisible();
    await expect(office.getByText(/projected|settled/i).first()).toBeVisible();
  });

  test('A test names the one-authority behaviour: a pledged asset is refused at every outlet, an unpledged one sells, and the release path is visible from the block.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Collateral').first()).toBeVisible();
    test.fail(
      true,
      'gap: LIEN-05 (High) - no pledged lot exists and no outlet shows a refusal, so the one-authority behaviour has no surface: lienSaleGuard refuses at 16+ guarded sites while the client sale gate checks only contract, PHI, traceability, moisture, sample grade and buyer test, and five consuming outlets bypass the guard entirely',
    );
    await expect(office.getByText(/release path/i)).toBeVisible();
  });
});
