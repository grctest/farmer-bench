import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Limit orders and price provenance - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk Orders panel, a
 * working-order chip on the lot card, and fill notifications in the journal
 * Inbox.
 *
 * Analysis (Partially supported): limit orders really work (a parked order is
 * evaluated at the Night close, fills at the authoritative spot quote and
 * settles through the normal sale path, with rejection and expiry notices),
 * and the price board already carries a source badge from the engine's
 * provenance, but there is no order ticket, no orders panel with lifecycle
 * states, no fill receipt, no stop orders and no source drawer - parked orders
 * render as a generic key/value readout.
 *
 * Results (prompt_results/agent-sales-readiness-v2/limit-order-price-provenance-farmer):
 * partially functional; findings 3 medium, 1 low - the due year is not
 * persisted so a cross-year expiry fires immediately (LO-1), order ids can
 * duplicate after a fill (LO-2), no stop-order surface exists (LO-3) and the
 * base-price literals sit outside both provenance registers (LO-4).
 */
const prompt = loadPrompt('sales-prompts/12-limit-order-price-provenance-farmer.md');

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The published price board rows, each with its price, day and source badge. */
function priceBoard(office: Locator): Locator {
  return office.getByRole('list', { name: 'Commodity prices' }).first();
}

/** The payload one tool returned, as the dispatcher reports it. */
function detailsOf(result: TurnResultView, index = 0): Record<string, unknown> {
  return result.results[index]?.details ?? {};
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every price displays its source and as-of day on request.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    const firstRow = priceBoard(office).locator('li').first();
    await expect(firstRow).toContainText(/\$\d/);
    // The board stamps each quote with the day it was observed.
    await expect(firstRow).toContainText(/day \d+/);
    // And the source badge carries the provenance label as its title.
    await expect(firstRow.locator('[title]').first()).toBeVisible();
    // Engine authority (stage 4): every quoted base price carries provenance
    // from the catalog, with a source id, label and confidence.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const prices = await submitTurn(page.request, sessionId, [
        { name: 'get_market_prices', args: {} },
      ]);
      expect(prices.ok, `the market should read: ${prices.code}`).toBe(true);
      const provenance = detailsOf(prices)['priceProvenance'] as Record<
        string,
        { sourceId: string; sourceLabel: string; confidence: string }
      >;
      expect(
        Object.keys(provenance).length,
        'every traded commodity has a provenance row',
      ).toBeGreaterThan(0);
      const corn = provenance['corn'];
      expect(
        corn?.sourceId,
        'the run-opening price is attributed to a real register',
      ).not.toBe('code-literal:markets.ts#BASE_PRICES_CENTS');
      expect(
        ['low', 'medium', 'high'],
        'the confidence is a published grade',
      ).toContain(corn?.confidence);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the source is an inert badge whose visible text is the register id and whose human label is a hover title only - there is no on-request drawer with the source name, value, unit, observed day and a trust sentence, and the as-of day is board-wide, not per source; LO-4 leaves the fallback and seasonal constants outside both registers',
    );
    await expect(
      office.getByRole('button', { name: /price source/i }),
    ).toBeVisible();
    await expect(office.getByText(/treat as estimate/i)).toBeVisible();
  });

  test('A provisional estimate is labeled everywhere it appears.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: MarketPriceView carries the engine's confidence but no surface labels a provisional estimate in words - the badge prints the source id and the confidence never reaches the player",
    );
    await expect(office.getByText(/provisional/i).first()).toBeVisible();
  });

  test("An order's full lifecycle is visible, with a reason for every state change.", async ({
    page,
  }) => {
    await startFarm(page);
    // Notices from fills and expiries land in the journal, as free text.
    await openTray(page, 'Journal');
    await expect(page.getByText('Farm journal')).toBeVisible();
    await page.getByRole('button', { name: /^notices/ }).click();
    await expect(
      page.getByRole('region', { name: 'Journal notices' }),
    ).toBeVisible();
    // Engine authority (stage 2): a placed order is resting, moves no cash and
    // fills only at the Night close - but it does not persist its due year.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const placed = await submitTurn(page.request, sessionId, [
        {
          name: 'place_limit_order',
          args: {
            productId: 'corn',
            quantity: 100,
            priceCents: 500,
            expiresDay: 200,
          },
        },
      ]);
      expect(placed.ok, `the order should park: ${placed.code}`).toBe(true);
      const order = detailsOf(placed);
      expect(order['status'], 'a placed order is resting').toBe('resting');
      expect(order['fillsAt'], 'fills are Night-close work').toBe('night_close');
      expect(order['cashEffectCents'], 'placing moves no cash').toBe(0);
      expect(
        order['dueYearIndex'],
        'the order persists the year it expires in',
      ).toBeDefined();
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: notices are a flat text list with no order identity - the orders panel has no state vocabulary (working, partially filled, filled, expired, cancelled, rejected) and no reason per state change, and parked orders vanish once filled or expired; LO-1 additionally drops dueYearIndex, so a cross-year expiry is due immediately, and LO-2 lets ids collide after a fill',
    );
    await expect(
      page.getByText(/working|filled|expired|cancelled|rejected/i).first(),
    ).toBeVisible();
  });

  test('A fill produces a real settlement ticket with itemized fees and net.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a fill settles through the spot sale path and appends a notice, but no fill receipt names the executed price, the fees and the net, and nothing links the fill to a settlement ticket',
    );
    await expect(
      office.getByRole('region', { name: 'Settlement ticket' }),
    ).toBeVisible();
    await expect(office.getByText(/itemized fees/i)).toBeVisible();
  });

  test('If fills are not implemented, the UI says so and never shows a fake fill.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    // Fills do happen (only at the Night close) but the UI never says when.
    test.fail(
      true,
      'gap: the fill engine exists but no panel states that resting orders are checked only at the Night close, so the player cannot tell a working order from one that will never fill',
    );
    await expect(
      office.getByText(/checked at the Night close|no fill engine/i),
    ).toBeVisible();
  });

  test('The same seed produces the same closes and the same fill outcomes.', async ({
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
    const first = await createSession(page.request, { seed: 'ux-limit-orders' });
    const second = await createSession(page.request, {
      seed: 'ux-limit-orders',
    });
    try {
      expect(
        await fingerprint(second.sessionId),
        'the same seed rebuilds the same closes and order outcomes',
      ).toBe(await fingerprint(first.sessionId));
    } finally {
      await stopSession(page.request, first.sessionId);
      await stopSession(page.request, second.sessionId);
    }
  });

  test('No raw tool name, JSON, register id or lot id appears on the ticket or orders panel; each price reads with its source name and as-of day.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await plainLanguage(page);
    await expect(priceBoard(office).locator('li').first()).toContainText(
      /day \d+/,
    );
    test.fail(
      true,
      'gap: prices read as a bare product id and a source badge printing the register id - no source name plus as-of day is written out anywhere, and an order panel with lot ids does not exist',
    );
    await expect(office.getByText(/source: /i).first()).toBeVisible();
  });

  test('The ticket shows the current price with its source, the gap, the estimated net and the "if it never fills" outcome before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the limit-order ticket is the generic form - no current price with source, no gap in percent, no estimated net at target and no "if it never fills" line before commitment',
    );
    await expect(office.getByText(/if it never fills/i)).toBeVisible();
  });

  test('Quantity, target price and expiry are bounded, unit-labelled and defaulted, and a stop order states that its fill price can differ from the trigger.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    // Engine authority (stage 2, LO-3): the expiry defaults to today when it
    // is omitted, and no stop-order tool is published at all.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const context = await turnContext(page.request, sessionId);
      const defaulted = await submitTurn(page.request, sessionId, [
        {
          name: 'place_limit_order',
          args: { productId: 'corn', quantity: 100, priceCents: 500 },
        },
      ]);
      expect(defaulted.ok, `the order should park: ${defaulted.code}`).toBe(
        true,
      );
      expect(
        detailsOf(defaulted)['dueDay'],
        'an omitted expiry defaults to today',
      ).toBe(context.session.day);
      expect(
        (context.tools ?? []).some((tool) => /stop/i.test(tool.name)),
        'a stop-order tool is published',
      ).toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no stop-order tool exists (LO-3), the target is not defaulted to the close with a gap line, and the expiry is a raw day number defaulted to today when omitted instead of a picker of open market days 30 days out',
    );
    await expect(
      office.getByText(/fill price can differ/i),
    ).toBeVisible();
  });

  test('A fill ends in an in-dialog receipt linked to the full settlement ticket, and a working order never removes the lot from Holdings.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Inventory' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no working-order state or chip on the lot card, so the lot cannot show that an order is resting, and no fill receipt links to the settlement ticket',
    );
    await expect(office.getByText(/working order/i)).toBeVisible();
  });

  test('At 360 px the orders panel and source drawer have no horizontal overflow and axe is clean for serious/critical.', async ({
    page,
  }) => {
    await startFarm(page);
    await marketDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});
