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
      'gap: no position is open, so no margin call card with amount and deadline is rendered, and the top-up and close actions are unguided tool entries',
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
      'gap: the position book is empty, so the mark, the maintenance floor and the call are never shown together',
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
      'gap: there is no open position or call to top up, there is no once-key on the deposit, and no duplicate-top-up message is rendered',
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
      'gap: no margin call can be missed in the UI, the finance desk has no payables panel, and the payable with its credit-band consequence is never shown',
    );
    await expect(office.getByText(/margin call was not met/i)).toBeVisible();
  });

  test('The margin asset is counted once in NAV.', async ({ page }) => {
    await startFarm(page);
    const office = await openDesk(page, 'Money');
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    test.fail(
      true,
      'gap: the NAV breakdown has no futures margin line - scoring counts the asset once but the generic asset buckets never name it, so nothing shows it counted once',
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
      'gap: no position exists to close, and no refusal for a second settlement is rendered',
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
      'gap: there is no call history or settlement history panel on the futures desk',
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
      'gap: the position picker has no options to name, and no row reads as contract, side and quantity',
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
      'gap: there is no call amount to default to and no margin-level readout; the cents field carries no max link and no cash/margin after state',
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
      'gap: no position row exists, so equity, floor and call are never shown together, and the mark carries no timestamp or no-mark state',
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
      'gap: the NAV breakdown has no margin-asset line, no "counted once" note and no separation from cash',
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
      'gap: no position can be closed or expired in the UI, so the one-settlement rule and the second-attempt refusal cannot be exercised',
    );
    await expect(office.getByText(/settled once/i)).toBeVisible();
  });
});
