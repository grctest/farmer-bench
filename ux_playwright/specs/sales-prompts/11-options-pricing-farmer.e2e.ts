import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Options pricing - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Options tab in the Futures desk, an
 * "insure this lot" suggestion on a grain lot card, and a payoff strip in the
 * option ticket.
 *
 * Analysis (Partially supported): the option engine is real (a catalog of
 * contracts, engine-quoted premiums, intrinsic and time value, short-option
 * margin, nightly marks and settlement), and the Market desk shows an option
 * position card with premium, a computed break-even, the mark and the expiry,
 * but there is no chain, no ticket with a payoff strip, no intrinsic/time
 * split, no margin display and no short-option call flow.
 *
 * Results (prompt_results/agent-sales-readiness-v2/options-pricing-farmer):
 * overall Functional; findings 1 medium, 2 low - a short-option margin call is
 * charged with no cure window or liquidation (OP-1), a deferred option prices
 * its underlying off spot (OP-2) and volatility is a hard-coded 20% default
 * (OP-3).
 */
const prompt = loadPrompt('sales-prompts/11-options-pricing-farmer.md');

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The payload one tool returned, as the dispatcher reports it. */
function detailsOf(result: TurnResultView, index = 0): Record<string, unknown> {
  return result.results[index]?.details ?? {};
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The ticket shows premium, intrinsic value, time value, breakeven and max loss before opening.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // The desk publishes the price board, and a position card carries the
    // premium and a computed break-even when one is open.
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    await expect(
      office.getByRole('list', { name: 'Commodity prices' }).first(),
    ).toBeVisible();
    // Engine authority (stage 1): the option book reads through get_options,
    // which reports each position's intrinsic, maintenance and call fields.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const context = await turnContext(page.request, sessionId);
      const names = (context.tools ?? []).map((tool) => tool.name);
      expect(
        names,
        'the engine publishes the option open, settle and read tools',
      ).toEqual(expect.arrayContaining(['get_options', 'open_option', 'settle_option']));
      const book = await submitTurn(page.request, sessionId, [
        { name: 'get_options', args: {} },
      ]);
      expect(book.ok, `the option book should read: ${book.code}`).toBe(true);
      expect(
        detailsOf(book)['openPositions'],
        'a fresh farm has no open option',
      ).toBe(0);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no option chain or ticket - the open form is generic (contract id, raw strike, side, quantity) and no surface splits intrinsic from time value or states max loss; OP-2 also leaves a deferred option priced off spot',
    );
    await expect(office.getByText(/intrinsic value/i)).toBeVisible();
    await expect(office.getByText(/time value/i)).toBeVisible();
    await expect(office.getByText(/max loss/i)).toBeVisible();
  });

  test('Days to expiry and time decay are visible while the position is open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an open option prints only "Expires day N" with no days left and no nightly "time value lost" decay line - OptionPositionView carries neither - and OP-3 leaves the time-value volatility a hard-coded 20% default with no catalog provenance',
    );
    await expect(office.getByText(/days left/i)).toBeVisible();
    await expect(office.getByText(/time value lost/i)).toBeVisible();
  });

  test('A short option shows its margin and any call with amount and deadline.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: marginFloorCents and pnlCents are projected but the option card renders neither, and there is no short-option call card with an amount and a cure deadline - OP-1 shows the Night call is charged unconditionally with no deadline, cure window or forced close, so cash can go negative',
    );
    await expect(office.getByText(/margin required/i)).toBeVisible();
    await expect(office.getByText(/deadline/i).first()).toBeVisible();
  });

  test('Settlement produces an inspectable receipt with the net cash effect.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: settle_option posts realized cash through the generic action receipt, which names no final value, premium or net cash effect for the option, and no options statement exists',
    );
    await expect(office.getByText(/net cash/i)).toBeVisible();
  });

  test('The same seed produces the same premiums, marks and expiry outcomes.', async ({
    page,
  }) => {
    const fingerprint = async (sessionId: string): Promise<string> => {
      const detail = await sessionDetail(page.request, sessionId);
      const context = detail.context as unknown as Record<string, unknown>;
      return JSON.stringify({
        finance: context['finance'],
        desks: context['desks'],
        crops: context['crops'],
      });
    };
    const first = await createSession(page.request, { seed: 'ux-options' });
    const second = await createSession(page.request, { seed: 'ux-options' });
    try {
      expect(
        await fingerprint(second.sessionId),
        'the same seed rebuilds the same farm state, option marks included',
      ).toBe(await fingerprint(first.sessionId));
    } finally {
      await stopSession(page.request, first.sessionId);
      await stopSession(page.request, second.sessionId);
    }
  });

  test('No raw tool name, JSON or option id appears on the chain or ticket; each option reads by commodity, strike, expiry and side.', async ({
    page,
  }) => {
    await startFarm(page);
    await marketDesk(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no option chain table - the position book shows a raw option id and the strike is printed as money without a strike header',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('columnheader', { name: /strike/i }),
    ).toBeVisible();
  });

  test('The ticket shows premium, breakeven, max loss or margin and cash after together before opening, and the expiry-day numbers match them.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the option ticket has no cash-after line and no expiry-day card repeating the same premium, break-even and max-loss numbers',
    );
    await expect(office.getByText(/cash after/i)).toBeVisible();
  });

  test("Contract quantity is bounded and whole-number, and a short option's margin field is bounded and unit-labelled.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: the option dialog has no bounded, unit-labelled margin field - a short option's required margin is not an input at all",
    );
    await expect(
      office.getByRole('spinbutton', { name: /margin/i }),
    ).toBeVisible();
  });

  test('Opening or settling ends in an in-dialog receipt with the cash or margin effect, and an unmarked position says "no mark today", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the position book prints "unmarked" instead of "no mark today" (and no last known mark beside it), and opening or settling has no receipt stage naming the cash or margin effect',
    );
    await expect(office.getByText(/no mark today/i)).toBeVisible();
  });

  test('At 360 px the chain and ticket have no horizontal overflow and axe is clean for serious/critical.', async ({
    page,
  }) => {
    await startFarm(page);
    await marketDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});
