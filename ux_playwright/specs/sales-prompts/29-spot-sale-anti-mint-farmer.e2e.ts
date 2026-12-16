import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  advanceSession,
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Spot sale integrity - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Market > Spot sale card; the sale dialog;
 * the receipt drawer; a "market open" weather-style strip.
 *
 * Analysis (Partially supported): the guided sale is anti-mint by
 * construction (no price control, a bounded quantity, the engine's net quote
 * and an estimate ticket) and the action dialog ends on a receipt stage with a
 * line-sum check, but the player never sees an authoritative day-stamped quote
 * with staleness or refresh, friction is only known after settlement, and no
 * view reconciles cash-in against inventory-out for one sale.
 *
 * Results (prompt_results/agent-sales-readiness-v2/29-spot-sale-anti-mint-farmer):
 * works; findings 0 high, 3 medium, 3 low - `counterpartySalePriceCents` is a
 * dead quote authority (M1), the `authoritativePriceCentsPerUnit` /
 * `priceIsStateDerived` seam is caller-trusted (M2), and bounded caller price
 * influence survives on specialty/negotiated outlets while the spot rejection
 * carries no enabling tool (M3).
 */
const prompt = loadPrompt('sales-prompts/29-spot-sale-anti-mint-farmer.md');

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The Market desk with the guided sale wizard open inside it. */
async function guidedSale(page: Page): Promise<Locator> {
  const office = await marketDesk(page);
  await office.getByRole('button', { name: 'Guided sale' }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The spot sale form has no editable price field.', async ({ page }) => {
    await startFarm(page);
    const office = await guidedSale(page);
    await expect(office.getByText(/Pick the lot to sell/)).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /price/i }),
      'no price can be typed into the sale form',
    ).toHaveCount(0);
    await expect(
      office.getByRole('textbox', { name: /price/i }),
      'no price can be typed into the sale form',
    ).toHaveCount(0);
    // The channel step explains the absence instead of leaving it a mystery.
    const review = office.getByRole('button', { name: 'Review' });
    if (await review.isEnabled()) {
      await review.click();
      await expect(
        office.getByText(/A price field you type is ignored/),
      ).toBeVisible();
    }
    await expect(
      office.getByRole('spinbutton', { name: /price/i }),
      'the price stays display-only on every step',
    ).toHaveCount(0);
  });

  test('The spot sale form has no editable price field. - a caller price alias is refused by the engine', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request);
    try {
      // sell_spot is an evening tool; a fresh session opens in the morning.
      for (let step = 0; step < 2; step += 1) {
        await advanceSession(page.request, sessionId, 'phase');
      }
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const refused = await submitTurn(page.request, sessionId, [
        {
          name: 'sell_spot',
          args: { crop: 'corn', quantity: 1, priceCents: 400, markCents: 500 },
        },
      ]);
      expect(refused.ok, 'a caller price is refused, not settled').toBe(false);
      expect(refused.results[0]?.code).toBe('INVALID_SALE');
      expect(
        refused.results[0]?.details?.['rejectionCode'],
        'the refusal names the ignored caller pricing',
      ).toBe('CALLER_PRICING_IGNORED');
      expect(
        refused.results[0]?.ignoredArgs,
        'every supplied price alias is listed',
      ).toEqual(['priceCents', 'markCents']);
      expect(refused.results[0]?.details?.['reason']).toBe(
        'spot price is engine-controlled',
      );
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused sale moves no cash',
      ).toBe(cashBefore);
      test.fail(
        true,
        'gap: M3 - the rejection carries rejectionCode/field/ignoredArgs but no enablingTool or omit-price guidance',
      );
      expect(refused.results[0]?.details?.['enablingTool']).toBeDefined();
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The live bid, its day stamp and the unit are visible before the player sells.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    const board = office.getByRole('list', { name: 'Commodity prices' }).first();
    await expect(board).toBeVisible();
    await expect(board.locator('li').first()).toContainText(/\$\d/);
    await expect(board.locator('li').first()).toContainText(/\/[a-z]+/i);
    await expect(office.getByText(/as of day \d+/).first()).toBeVisible();
    await office.getByRole('button', { name: 'Guided sale' }).click();
    test.fail(
      true,
      'gap: the sale dialog has no authoritative day-stamped quote - the lot rows print only the client-estimated netQuote per unit, the board day stamp does not travel into the dialog, and there is no Refresh quote verb',
    );
    await expect(
      office.getByRole('button', { name: 'Refresh quote' }),
    ).toBeVisible();
  });

  test('The preview shows gross, friction and net, and the receipt shows the same net.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await guidedSale(page);
    await expect(
      office.getByText(/Quality and the engine quote come from the market projection/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: friction is invisible before commitment - it is computed and posted at settlement and returned afterwards, and the preview rows (net quote, gross estimate, handling) never include a friction line, so the quoted net cannot be compared against the receipt net',
    );
    await expect(office.getByText('Friction')).toBeVisible();
  });

  test('Cash increases by exactly the receipt net and inventory decreases by exactly the quantity sold.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Market records' }),
    ).toBeVisible();
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no view pairs the receipt net with the cash delta and the inventory delta - the Settlement desk reconciles ticket net against posted amount for a selected record, and the receipt board stores posted net only, so the anti-mint invariant is never checked on screen',
    );
    await expect(
      office.getByRole('region', { name: 'Ledger view' }),
    ).toBeVisible();
  });

  test('A stale bid is flagged and can be refreshed.', async ({ page }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('list', { name: 'Commodity prices' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no staleness state in the wizard or the board and no refresh verb - a bid from an earlier day is still presented as the price, with no dimmed stale card and no confirm gate',
    );
    await expect(
      office.getByRole('button', { name: 'Refresh quote' }),
    ).toBeVisible();
  });

  test('A lot in an incompatible unit is redirected to a valid channel, not silently mispriced.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await guidedSale(page);
    // The sale family is named from the lot's unit and crop, never a raw id.
    await expect(
      office.getByRole('heading', { name: /^Sell (grain|livestock|flowers|[a-z ]+)$/ }),
    ).toBeVisible();
    await expect(
      office.getByText(/No saleable lots in storage|Pick the lot to sell/).first(),
    ).toBeVisible();
  });

  test('A failed sale leaves the lot intact with a clear reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await guidedSale(page);
    await expect(
      office.getByText(/No saleable lots in storage|Pick the lot to sell/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the engine returns rich rejection data (rejectionCode, ignoredArgs, reason) but the dialog renders a generic outcome banner, so "the price is set by the buyer" is never read back and there is no sale-refusal surface naming the reason and next step',
    );
    await expect(
      office.getByRole('region', { name: 'Sale refusal' }),
    ).toBeVisible();
  });

  test('A failed sale leaves the lot intact with a clear reason. - an unknown lot is refused before any posting', async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request);
    try {
      for (let step = 0; step < 2; step += 1) {
        await advanceSession(page.request, sessionId, 'phase');
      }
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const refused = await submitTurn(page.request, sessionId, [
        {
          name: 'sell_spot',
          args: { crop: 'corn', quantity: 1, lotId: 'L-NOT-A-LOT' },
        },
      ]);
      expect(refused.ok, 'an unknown lot is refused').toBe(false);
      expect(refused.results[0]?.code).toBe('UNKNOWN_LOT');
      expect(
        JSON.stringify(refused.results[0]?.details),
        'the refusal names the lot that was not found',
      ).toContain('L-NOT-A-LOT');
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'nothing was posted for the failed sale',
      ).toBe(cashBefore);
      expect(
        JSON.stringify(refused),
        'the refusal carries no settlement figures',
      ).not.toMatch(/revenueCents|priceCentsPerUnit/);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('The result appears in the journal and inbox and links to the receipt and ledger entry.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Market records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Market records list a sale id but neither the journal nor the inbox links a sale to its receipt and ledger entry',
    );
    await expect(
      office.getByRole('link', { name: /ledger entry/i }),
    ).toBeVisible();
  });

  test('No raw lot id, tool name or JSON appears on the sale dialog; the lot picker shows grade, quantity and unit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await guidedSale(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the lot picker is a list of buttons printing the raw lot id and crop id in mono; it has no grade, quantity and unit table',
    );
    await expect(
      office.getByRole('columnheader', { name: 'Grade' }),
    ).toBeVisible();
  });

  test('The quantity is bounded to the lot, whole units, with a unit chip, and the price has no editable control at all.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await guidedSale(page);
    await expect(
      office.getByRole('spinbutton', { name: /price/i }),
      'the price is never a control',
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: the quantity input steps by "any", so fractional units are allowed, and it has no unit chip beside a bounded stepper; with no saleable lot the lot bound cannot be exercised',
    );
    await expect(
      office.getByRole('spinbutton', { name: /quantity to sell/i }),
    ).toHaveAttribute('step', '1');
  });

  test('Gross, friction and net are shown before commitment, marked as quoted, and the receipt shows the settled net.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await guidedSale(page);
    await expect(
      office.getByText(/Quality and the engine quote come from the market projection/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no pre-sale block marks gross, friction and net as quoted - the estimate is client-side with no "(quoted)" mark, and only the receipt shows the settled net',
    );
    await expect(office.getByText('(quoted)')).toBeVisible();
  });

  test('The sale ends on an in-dialog receipt with a "Sell another lot" action, and a test names the anti-mint invariant: cash in equals receipt net and inventory out equals quantity sold.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await guidedSale(page);
    await expect(office.getByText(/Pick the lot to sell/)).toBeVisible();
    test.fail(
      true,
      'gap: the guided sale wizard closes on confirm instead of ending on an in-dialog receipt (only the generic action dialog has a receipt, with "Do another"), and no surface names the anti-mint invariant',
    );
    await expect(
      office.getByRole('button', { name: 'Sell another lot' }),
    ).toBeVisible();
  });

  test("The sale dialog is axe-clean, has no horizontal overflow at 360 px, and the lock's accessible name matches its visible text.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await guidedSale(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(
      office.getByText(/Quality and the engine quote come from the market projection/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the quote has no lock icon and no visible "Price set by the market" text - the only price copy is one sentence on the channel step ("A price field you type is ignored")',
    );
    await expect(
      office.getByRole('img', { name: 'Price set by the market' }),
    ).toBeVisible();
  });
});
