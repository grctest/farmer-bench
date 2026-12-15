import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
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
    test.fail(
      true,
      'gap: the source is an inert badge whose visible text is the register id and whose human label is a hover title only - there is no on-request drawer with the source name, value, unit, observed day and a trust sentence, and the as-of day is board-wide, not per source',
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
    test.fail(
      true,
      'gap: notices are a flat text list with no order identity - the orders panel has no state vocabulary (working, partially filled, filled, expired, cancelled, rejected) and no reason per state change, and parked orders vanish once filled or expired',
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
    test.fail(
      true,
      'gap: no stop-order tool exists, the target is not defaulted to the close with a gap line, and the expiry is a raw day number defaulted to today when omitted instead of a picker of open market days 30 days out',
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
