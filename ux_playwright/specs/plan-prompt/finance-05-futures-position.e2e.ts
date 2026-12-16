import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
  unitsOnNumbers,
} from '../../support/probes.ts';

/**
 * Futures position - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a `Money desk` card with a `Futures` section.
 * Each position is a row with crop, direction, contracts, entry price, current
 * price, unrealized P&L and a `Margin` mini-gauge. A margin call is a pinned
 * `Needs attention` banner above the chore groups. Actions live in the row and
 * in the action dialog.
 *
 * Analysis (Partially supported): the Market desk already shows each futures
 * position with entry, mark, unrealized P&L, posted margin, maintenance floor,
 * margin-call shortfall, cure deadline and two gauges, and the nightly
 * call/liquidation lifecycle is real; but the call is buried inside the desk
 * rather than pinned, there is no deposit preview or Cure fully, no hedge view,
 * no per-day settlement history, and a loss past margin simply drives cash
 * negative instead of becoming a named payable.
 *
 * Results (prompt_results/entity-readiness/finance/futures-position): partially
 * functional - 1 high (FUT-04), 3 medium (FUT-05, FUT-06, FUT-07), 3 low
 * (FUT-08, FUT-09, FUT-10); the 8% initial margin, 6% maintenance floor,
 * nightly mark, call/cure/liquidation lifecycle and max(0, margin+P&L)
 * settlement (excess loss to accounts payable) are source-verified, but a
 * same-day open/close/open reuses a position id (FUT-04).
 */
const prompt = loadPrompt('plan-prompt/finance-05-futures-position.md');

/** Open the Market desk and wait for the market records panel. */
async function market(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Market records' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain maintenance margin and why a position can lose more than the margin deposited.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(
      office.getByText('No open futures or option positions.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no margin explanation exists on the desk, so the loss-beyond-margin lesson is never stated - the initial 8% margin is only in the tool description (results stage 3: the 6% maintenance floor is a mark-based engine value)',
    );
    await expect(office.getByText(/maintenance margin/i)).toBeVisible();
  });

  test('A margin call always shows the shortfall, the deadline and at least two legal next actions.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no margin call can occur, so no shortfall, deadline or pair of legal actions is shown - the call is not pinned and the cure deadline is not a deadline item (results: FUT-06 Medium - the deadline is never cleared on recovery and can print day 367)',
    );
    await expect(
      office.getByRole('region', { name: 'Call banner' }),
    ).toBeVisible();
  });

  test('Losses past margin appear in the payable wall and NAV, never silently vanish.', async ({
    page,
  }) => {
    await startFarm(page);
    await market(page);
    test.fail(
      true,
      'gap: no position can lose past its margin, and no payable wall line exists - liquidation drives cash negative with no "Owed to broker" record (results stage 3: settlement does credit accounts_payable for the unpaid remainder, but nothing labels it "Owed to broker" in the obligations view; FUT-07 Medium - the liquidation is not recorded as a default)',
    );
    await expect(page.getByText(/Owed to broker/)).toBeVisible();
  });

  test('A missed call produces a liquidation receipt with a recovery path, not a crash or a dead end.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no liquidation can happen, so no receipt with a recovery path exists - the notice is one sentence and the outcome banner is the only trace (results stage 4: forced liquidation uses the balanced settlement helper and never throws)',
    );
    await expect(
      office.getByRole('region', { name: 'Liquidation receipt' }),
    ).toBeVisible();
  });

  test('The hedge view makes the relationship between the cash crop and the futures position understandable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no hedge view compares the cash crop with the futures position - saleable lots and futures sit in different cards',
    );
    await expect(office.getByText('Hedge view')).toBeVisible();
  });

  test('The AI cockpit can replay each mark, call and cure without changing the farm.', async ({
    page,
  }) => {
    await startFarm(page);
    await market(page);
    test.fail(
      true,
      'gap: the Guided Farm has no AI cockpit replay of marks, calls or cures',
    );
    await expect(
      page.getByRole('region', { name: /AI cockpit/ }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or position id appears on the row, banner or receipt; the position is named by crop, month and direction.', async ({
    page,
  }) => {
    await startFarm(page);
    await market(page);
    test.fail(
      true,
      'gap: no futures row, call banner or receipt exists; the positions book leads with the raw id when a position is open (results: FUT-04 High - the count-based id suffix can duplicate after a same-day close/open)',
    );
    await plainLanguage(page);
    await expect(
      page
        .getByRole('dialog')
        .getByRole('region', { name: 'Position row' }),
    ).toBeVisible();
  });

  test('Every number is bounded and unit-labelled ($, contracts, days), the deposit defaults to the shortfall, and margin figures are read-only.', async ({
    page,
  }) => {
    await startFarm(page);
    await market(page);
    test.fail(
      true,
      'gap: no deposit field exists to bound, label or default to the shortfall',
    );
    await unitsOnNumbers(page);
    await expect(
      page
        .getByRole('dialog')
        .getByRole('spinbutton', { name: /deposit/i }),
    ).toBeVisible();
  });

  test('The call banner shows shortfall, deadline and two legal actions, and every deposit or close ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await market(page);
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no call banner exists, and no deposit or close receipt is kept in the dialog (results: FUT-05 Medium - the observation slice floor disagrees with the settlement authority; FUT-10 Low - the row points at buy_futures)',
    );
    await expect(
      office.getByRole('region', { name: 'Deposit receipt' }),
    ).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets are 44 px, axe is serious/critical clean, and margin status is word + shape + colour.', async ({
    page,
  }) => {
    await startFarm(page);
    await market(page);
    test.fail(
      true,
      'gap: no margin gauge exists to check its 360 px layout, target size or axe result',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      page
        .getByRole('dialog')
        .getByRole('region', { name: 'Margin gauge' }),
    ).toBeVisible();
  });

  test('A test names the liquidation receipt recovery path and the "owed to broker" payable.', async ({
    page,
  }) => {
    await startFarm(page);
    await market(page);
    test.fail(
      true,
      'gap: neither a liquidation receipt nor an "owed to broker" payable exists to name',
    );
    await expect(page.getByText(/What to do next/)).toBeVisible();
  });
});
