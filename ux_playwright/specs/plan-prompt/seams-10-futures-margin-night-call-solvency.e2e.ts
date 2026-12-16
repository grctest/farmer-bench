import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Futures margin, night call and solvency chain - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Futures card in the plan queue when a
 * position is open; a Margin call banner with countdown; a top-up suggestion;
 * a payables warning if the call is unmet.
 *
 * Analysis (Partially supported): the Market desk's position book already
 * shows each futures position with entry, mark, unrealized P&L, posted margin,
 * maintenance floor, a margin-call alert with the shortfall and cure day, and
 * two gauges, and the nightly call and forced-liquidation lifecycle is real;
 * but the call is buried in the desk rather than pinned, the top-up is a
 * generic cents form with no cash/margin preview, the payable and credit
 * consequence are invisible, there is no settlement history, and the margin
 * asset is not named in the NAV breakdown.
 *
 * Results (prompt_results/entity-readiness/seams/futures-margin-night-call-solvency):
 * partially ready (Partially functional); findings 0 high, 3 medium, 3 low -
 * F1 the cure deadline is day-scoped and breaks at the year boundary, F2 the
 * position readout computes a different floor than the Night enforces, F3 a
 * stale call can liquidate immediately after a recovery.
 */
const prompt = loadPrompt('plan-prompt/seams-10-futures-margin-night-call-solvency.md');

/** Open a desk in the Farm Office. */
async function openDesk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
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
  test('A student can see a margin call, understand the amount and deadline, and top up or close without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'Market');
    await expect(office.getByText('Futures curve')).toBeVisible();
    test.fail(
      true,
      'gap: F2 (Medium, Observable: Fail) - no position is open, so no margin call card with amount and deadline is rendered, and the top-up and close actions are unguided tool entries; the readout hides marginCallDeadlineDay and names buy_futures instead of deposit_futures_margin',
    );
    await expect(office.getByText(/margin call/i).first()).toBeVisible();
  });

  test('The call is derived from the nightly mark and the maintenance floor, never typed by the player.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'deposit_futures_margin');
    expect(
      await action.getByLabel(/mark|floor/i).count(),
      'neither the mark nor the floor is an input',
    ).toBe(0);
    test.fail(
      true,
      'gap: F2 (Medium) - the position book is empty, so the mark, the maintenance floor and the call are never shown together; the readout computes the floor from entry notional without the standing factor, while the Night enforces mark x quantity x 6% x standingFactor',
    );
    await expect(action.getByText(/maintenance floor/i)).toBeVisible();
  });

  test('Topping up posts one cash transfer and a duplicate posts nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'deposit_futures_margin');
    await expect(
      action.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F4 (Low) - there is no open position or call to top up, depositFuturesMargin has no idempotency key (a retried call in a new session posts a second cash -> margin transfer), and no duplicate-top-up message is rendered',
    );
    await expect(action.getByText(/already posted/i)).toBeVisible();
  });

  test('An unmet call becomes a payable with a visible credit consequence and no minted cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'Money');
    await expect(office.getByText('Obligations')).toBeVisible();
    test.fail(
      true,
      'gap: stage-5 (Effective: Pass) - no margin call can be missed in the UI, the finance desk has no payables panel, and the payable with its credit-band consequence is never shown; the engine already posts a loss beyond margin to accounts_payable with balanced entries, so no cash is minted',
    );
    await expect(office.getByText(/margin call was not met/i)).toBeVisible();
  });

  test('The margin asset is counted once in NAV.', async ({ page }) => {
    await startFarm(page);
    const office = await openDesk(page, 'Money');
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    test.fail(
      true,
      'gap: F5 (Low) - the NAV breakdown has no futures margin line: scoring counts the margin account once, but the generic asset buckets never name it, and the bucket also includes short-option margin under a futures label, so nothing shows it counted once',
    );
    await expect(office.getByText(/futures margin/i).first()).toBeVisible();
  });

  test('A position cannot settle twice through close and expiry.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'close_position');
    await expect(
      action.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F6 (Low) and stage-2 - no position exists to close, and no refusal for a second settlement is rendered; the Night settles expiry before marking, and close removes the position, but a legacy ornamental expiry removes it without releasing its margin',
    );
    await expect(action.getByText(/already settled/i)).toBeVisible();
  });

  test('The call history and settlement history remain inspectable after the season.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'Market');
    await expect(office.getByText('Market records')).toBeVisible();
    test.fail(
      true,
      'gap: F1 (Medium) - there is no call history or settlement history panel on the futures desk; the call deadline is day-scoped, so a day-364 call promises day 367 and is marked overdue on day 1 of the next year',
    );
    await expect(office.getByText(/settlement history/i)).toBeVisible();
  });

  test('No raw tool name, JSON or contract id appears on the futures desk; the position is named by contract, side and quantity.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'deposit_futures_margin');
    await expect(action.getByLabel('Position').first()).toBeVisible();
    test.fail(
      true,
      'gap: F2 (Medium) - the position picker has no options to name, and no row reads as contract, side and quantity; the readout even points at buy_futures as the enabler for a margin call',
    );
    await expect(
      action.getByLabel('Position').first().locator('option').nth(1),
    ).toContainText(/\d+ bu|long|short/i);
  });

  test('The top-up amount is bounded by cash, defaulted to the call, and the dialog shows cash and margin after before posting.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'deposit_futures_margin');
    await expect(action.getByLabel(/amount/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: F4 (Low) - there is no call amount to default to and no margin-level readout; the cents field carries no max link, no cash/margin after state, and the deposit itself has no upper bound or idempotency key',
    );
    await expect(action.getByText(/margin level/i)).toBeVisible();
  });

  test("Equity, the maintenance floor and the call are shown together with the mark's timestamp; a missing mark is stated, not zero.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'Market');
    await expect(office.getByText('Futures curve')).toBeVisible();
    test.fail(
      true,
      'gap: F2 (Medium) - no position row exists, so equity, floor and call are never shown together, and the mark carries no timestamp or no-mark state; the readout floor disagrees with the enforced floor in both directions',
    );
    await expect(office.getByText(/no mark yet/i).first()).toBeVisible();
  });

  test('The margin asset is one NAV line with a "counted once" note, separate from cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'Money');
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    test.fail(
      true,
      'gap: F5 (Low) - the NAV breakdown has no margin-asset line, no "counted once" note and no separation from cash; the futures margin bucket silently includes option margin',
    );
    await expect(office.getByText(/counted once/i)).toBeVisible();
  });

  test('A test names the no-double-settlement behaviour: close and expiry on the same night settle once and the second attempt is refused.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'Market');
    await expect(office.getByText('Futures curve')).toBeVisible();
    test.fail(
      true,
      'gap: F3 (Medium) - no position can be closed or expired in the UI, so the one-settlement rule and the second-attempt refusal cannot be exercised; a call that survived a market recovery keeps its stale deadline and can liquidate on the next breach without a fresh 3-day window',
    );
    await expect(office.getByText(/settled once/i)).toBeVisible();
  });
});
