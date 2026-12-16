import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  escapeClosesAndFocusReturns,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Input supplier counterparty - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Shop -> Inputs tab; supplier card; order
 * dialog; delivery chip; Inbox; Journal; a Relationships section in Holdings.
 *
 * Analysis (Partially supported): the Market desk lists input catalog prices
 * with a price split from the input-market readout and active supply shocks,
 * and the Shop opens the order form with quantity and delivery hints; but
 * there is no supplier card with standing, no quote panel with bulk tiers, no
 * partial-fill or strike preview, no delivery tracker, and no cancel-order
 * surface even though the engine supports partial fills, restocking fees and
 * standing.
 *
 * Results (prompt_results/entity-readiness/workers/input-supplier): partially
 * functional; findings 1 high, 0 medium, 3 low; NEW-01 mints supplier standing
 * by placing then cancelling an order, INS-01 has no supplier-specific standing
 * view and INS-03 passes a 0..1 fraction to inputAvailability under the name
 * reputation.
 */
const prompt = loadPrompt('plan-prompt/workers-22-input-supplier.md');

/** Open the Farm office on one desk and return the dialog. */
async function desk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can find the supplier, quote, order, track delivery and read standing without JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    // The supplier and its price list are on the Market desk...
    await expect(office.getByText('Input prices')).toBeVisible();
    await expect(
      office.getByRole('heading', { name: 'Input price split' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no supplier card with standing, no quote panel, no delivery tracker and no standing drawer',
    );
    await expect(
      office.getByRole('region', { name: /supplier card/i }),
    ).toBeVisible();
  });

  test('The quote shows every player-relevant price line before purchase.', async ({
    page,
  }) => {
    await startFarm(page);
    // The Market readout itemises its split...
    const office = await desk(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Input price split' }),
    ).toBeVisible();
    // Engine authority (stage 1/3): the quote board prices each product from
    // persisted supplier standing and publishes the applied multiplier.
    const { sessionId } = await createSession(page.request);
    try {
      const turn = await submitTurn(page.request, sessionId, [
        { name: 'get_input_market', args: {} },
      ]);
      expect(turn.ok, `the input market should answer: ${turn.code}`).toBe(true);
      expect(
        JSON.stringify(turn.results[0]?.details ?? {}),
        'the quote names the supplier and the applied standing multiplier',
      ).toMatch(/"supplierStandingPriceMultiplier":/);
    } finally {
      await stopSession(page.request, sessionId);
    }
    const action = await openAction(page, 'order-input');
    test.fail(
      true,
      'gap: the order form has no itemized quote - no base, market-index, shock, standing or bulk-tier lines (bulk is only a lesson sentence)',
    );
    await expect(action.getByText(/bulk discount/i).first()).toBeVisible();
    await expect(action.getByText(/itemized quote/i).first()).toBeVisible();
  });

  test('Standing changes are visible, explained and never silent.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    // Standing is a band and gauge, with a causes list.
    await expect(office.getByRole('heading', { name: 'Standing' })).toBeVisible();
    test.fail(
      true,
      'gap: supplier standing is at best a raw record field or split line - no band announcement, history or explanation of a change; INS-01 has no supplier-specific view tying band to consequence and next tool, and INS-02 mirrors every delta onto the shared legacy key',
    );
    await expect(
      office.getByText(/supplier standing (rose|fell)/i).first(),
    ).toBeVisible();
  });

  test('A cancelled order refunds once, shows the fee, and docks standing once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(office.getByText('Input prices')).toBeVisible();
    test.fail(
      true,
      'gap: cancel_input_order exists in the engine but no control references it - the refund, restocking fee and standing dock are never shown or guarded; NEW-01 credits +1/+2 at placement but docks only -1 on cancel, so a large non-seed order is cash-neutral and nets +1 standing',
    );
    await expect(office.getByText(/restocking fee/i).first()).toBeVisible();
  });

  test('Stock-out, strike, partial fill and no-cash each offer a next valid action.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'order-input');
    // The bounded quantity field is real...
    await expect(action.getByLabel('Quantity')).toBeVisible();
    test.fail(
      true,
      'gap: partial fill is treated as success by the outcome banner, the shortfall is buried in receipt details, and no stock-out, strike or no-cash recovery is offered before ordering',
    );
    await expect(action.getByText(/partial/i).first()).toBeVisible();
    await expect(
      action.getByRole('button', { name: /substitute|reduce/i }).first(),
    ).toBeVisible();
  });

  test('Seed cannot be planted before its delivery, and the UI says why.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    // The plant dialog explains the inventory requirement in words.
    await expect(
      action.getByText(/Seed must be in inventory/i),
    ).toBeVisible();
  });

  test('Delivery and price-shock events land in the Inbox and stay inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    // Shocks are inspectable on the Market desk...
    await expect(
      office.getByRole('heading', { name: 'Input-market shocks' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no delivery or price-shock event is generated into the Inbox by the order flow - scheduled deliveries only leave an inbox line at settlement',
    );
    await page.getByRole('tab', { name: /^Journal/ }).click();
    await page.getByRole('tab', { name: /Inbox/ }).click();
    await expect(
      page.getByText(/bags of seed arrived|prices jumped/i).first(),
    ).toBeVisible();
  });

  test('The flow works keyboard-only, with reduced motion and color-independent standing.', async ({
    page,
  }) => {
    await startFarm(page);
    // The order dialog traps focus and restores it on Escape.
    await escapeClosesAndFocusReturns(page, { actionId: 'order-input' });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await desk(page, 'Neighbours');
    test.fail(
      true,
      'gap: standing is not rendered as word + icon + number anywhere, so it stays colour-dependent',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/standing: (word|icon|number)/i).first(),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the supplier card, quote or order dialog; product and order are pickers and the quantity is bounded, unit-labelled and defaulted.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'order-input');
    await plainLanguage(page);
    // The order form already has pickers and a bounded, defaulted quantity.
    await expect(action.getByLabel('Product')).toBeVisible();
    await expect(action.getByLabel('Quantity')).toHaveValue('1');
    test.fail(
      true,
      'gap: there is no supplier card or quote panel, so the product and order are not presented as named pickers with a unit-labelled quantity beside them; the availability factor takes a 0..1 fraction under the name reputation (INS-03)',
    );
    await expect(
      action.getByRole('combobox', { name: /product/i }).first(),
    ).toBeVisible();
  });

  test('Cash before -> after, delivery day and partial-fill risk are visible before Order, and Order ends in an in-dialog receipt with "Order another".', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'order-input');
    // The delivery day is a real bounded field.
    await expect(action.getByLabel('Deliver on day')).toBeVisible();
    test.fail(
      true,
      'gap: the order form shows no cash-before/after block and no partial-fill risk, and its receipt has no "Order another"',
    );
    await expect(action.getByText(/cash after/i).first()).toBeVisible();
    await expect(
      action.getByRole('button', { name: 'Order another' }),
    ).toBeVisible();
  });

  test('A disabled Order states its reason in text and offers the next valid quantity or substitute.', async ({
    page,
  }) => {
    await startFarm(page);
    await openAction(page, 'order-input');
    test.fail(
      true,
      'gap: a disabled order control publishes no reason and no next valid quantity or substitute',
    );
    await expect(
      page.getByText(/you need \$.* more|no stock today/i).first(),
    ).toBeVisible();
  });

  test('The order dialog at 360 px has no horizontal overflow, keeps 44 px targets, and axe reports no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openAction(page, 'order-input');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const height = await page.evaluate(() => {
      const button = document.querySelector(
        '[role="dialog"] button',
      ) as HTMLElement | null;
      return button === null ? 0 : button.getBoundingClientRect().height;
    });
    test.fail(
      true,
      'gap: the dialog buttons are size="sm" at 28 px, below the 44 px touch target the prompt requires',
    );
    expect(height, 'interactive targets keep 44 px').toBeGreaterThanOrEqual(44);
  });

  test('A test names the double-cancel guard: one refund and one standing dock per order.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    await expect(office.getByText('Input prices')).toBeVisible();
    test.fail(
      true,
      'gap: no cancel-order guard exists in the UI, so a double cancel cannot be exercised or named; the engine docks once per order (input_supplier_cancelled:<orderId>) but under-docks the placement credit (NEW-01)',
    );
    await expect(
      office.getByRole('button', { name: /cancel order/i }).first(),
    ).toBeVisible();
  });
});
