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
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Futures margin and liquidation - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Futures desk in the Market area, a Position
 * card in Holdings, a Margin gauge on the HUD when a call is active, and the
 * journal Deadline tab.
 *
 * Analysis (Partially supported): futures are real and fully settled in the
 * engine (buy_futures, close_position, deposit_futures_margin, nightly marks, a
 * maintenance floor and forced liquidation), and the Market desk's position book
 * already shows entry/mark, unrealized P&L, margin, floor, expiry, two gauges and
 * a margin-call alert with amount and deadline, but there is no call dialog, no
 * liquidation receipt, no hedge link, no HUD warning and no preview of the call
 * price or worst case before opening a position.
 *
 * Results (prompt_results/agent-sales-readiness-v2/futures-margin-liquidation-farmer):
 * functional; findings 0 high, 1 medium, 3 low; FM-1 keys the maintenance floor
 * to processor standing so it can sit below the published 6%, FM-2 leaves a
 * stale 4% interface comment and FM-3 persists an unread marginFloorCents.
 */
const prompt = loadPrompt('sales-prompts/09-futures-margin-liquidation-farmer.md');

/** Open the Farm office on one desk and return the dialog. */
async function desk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Opening a position previews margin, fees, call price and worst case.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    // The position book is real, even when empty.
    await expect(office.getByText('Positions & options')).toBeVisible();
    // Engine authority (stage 3): opening a hedge debits exactly the 8%
    // initial margin plus the exchange fee, priced from the engine quote.
    const { sessionId } = await createSession(page.request);
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const opened = await submitTurn(page.request, sessionId, [
        {
          name: 'buy_futures',
          args: { crop: 'corn', qty: 1000, side: 'short', deliveryDay: 100 },
        },
      ]);
      expect(opened.ok, `the hedge should open: ${opened.code}`).toBe(true);
      const details = opened.results[0]?.details as
        | {
            marginCents?: number;
            feeCents?: number;
            notionalCents?: number;
            quoteSource?: string;
          }
        | undefined;
      expect(details?.quoteSource).toBe('engine-term-structure');
      expect(details?.marginCents).toBe(
        Math.max(1, Math.round((details?.notionalCents ?? 0) * 0.08)),
      );
      const after = await sessionDetail(page.request, sessionId);
      expect(
        cashBefore - (after.context?.finance?.cashCents ?? 0),
        'cash falls by margin plus fee',
      ).toBe((details?.marginCents ?? 0) + (details?.feeCents ?? 0));
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: buy_futures previews only margin and fees - there is no call price or worst-case line, and no new-position sheet that shows them together; the maintenance floor can also sit below the published 6% because it keys off processor standing (FM-1)',
    );
    await expect(
      office.getByRole('button', { name: /new position/i }).first(),
    ).toBeVisible();
  });

  test('A margin call shows the amount, the deadline and the consequence of inaction.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(office.getByText('Positions & options')).toBeVisible();
    test.fail(
      true,
      'gap: the call is a paragraph inside the position book - no dialog, no countdown and no "if nothing is done" default; the engine cure window is three nights (FUTURES_MARGIN_CURE_DAYS) and an uncured position is liquidated at the Night mark',
    );
    await expect(office.getByText(/if nothing is done/i).first()).toBeVisible();
  });

  test('The nightly mark and P&L appear in the journal and on the statement.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /^Journal/ }).click();
    await expect(page.getByRole('button', { name: /^turns/ })).toBeVisible();
    test.fail(
      true,
      'gap: there is no dated debit/credit/balance futures statement and no nightly mark line in the journal - the Integrity desk shows a snapshot only; marginFloorCents is persisted but undeclared and unread (FM-3)',
    );
    await expect(page.getByText(/margin mark|P&L/i).first()).toBeVisible();
  });

  test('Liquidation produces an inspectable receipt and a balanced cash/NAV story.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(office.getByText('Positions & options')).toBeVisible();
    test.fail(
      true,
      'gap: liquidation posts a ledger entry and a MARGIN_LIQUIDATION notice, but no receipt, cash/NAV effect or next action is surfaced',
    );
    await expect(
      office.getByRole('region', { name: /liquidation receipt/i }),
    ).toBeVisible();
  });

  test('The hedge link shows the physical lot and the combined net position.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(office.getByText('Positions & options')).toBeVisible();
    test.fail(
      true,
      'gap: FuturesPositionView has no lot reference and no component computes a physical-plus-futures net',
    );
    await expect(office.getByText(/combined net/i).first()).toBeVisible();
  });

  test('The same seed produces the same marks and the same call timing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(office.getByText('Positions & options')).toBeVisible();
    test.fail(
      true,
      'gap: no marks or call timing are recorded in a replayable form',
    );
    await expect(office.getByText(/mark history/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or contract id appears on the position card or dialogs; each contract reads by commodity and expiry.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    // The empty book already reads honestly.
    await expect(office.getByText('Positions & options')).toBeVisible();
    await expect(
      office.getByText('No open futures or option positions.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: positions lead with a raw engine id in mono (FUT-<year>-<day>-<n>), and there is no position card that names commodity plus expiry',
    );
    await expect(
      office.getByRole('region', { name: /position card/i }),
    ).toBeVisible();
  });

  test('The open-position and close dialogs show cash before → after, margin ratio before → after and worst case together before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(office.getByText('Positions & options')).toBeVisible();
    test.fail(
      true,
      'gap: there is no open-position or close sheet with cash and margin-ratio before/after - close is all-or-nothing with no quantity, so a partial de-risk while keeping the hedge is impossible',
    );
    await expect(office.getByText(/margin ratio/i).first()).toBeVisible();
  });

  test("Contract quantity and deposit amount are bounded, whole-number where required and defaulted, and a call's deadline, amount and default are all visible.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(office.getByText('Positions & options')).toBeVisible();
    test.fail(
      true,
      'gap: the deposit form has a bare amount with no minimum-to-clear, no "all required" chip and no cash maximum, and no call deadline/amount/default is shown; open positions are also unbounded (FM-4)',
    );
    await expect(
      office.getByRole('button', { name: /deposit/i }).first(),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: /margin call/i }),
    ).toBeVisible();
  });

  test('A deposit or close ends in an in-dialog receipt that updates the gauge, and a missing mark says "no mark today", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(office.getByText('Positions & options')).toBeVisible();
    test.fail(
      true,
      'gap: the receipt is generic and nothing updates inside the dialog, and a missing mark has no "no mark today" state',
    );
    await expect(office.getByText(/no mark today/i).first()).toBeVisible();
  });

  test('At 360 px the position card and statement have no horizontal overflow and axe is clean for serious/critical.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page, 'Market');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no position card or futures statement, only the Market desk as a whole',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: /futures statement/i }),
    ).toBeVisible();
  });
});
