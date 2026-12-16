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
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Supplier-standing shock-hedger farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Input market desk with supplier cards,
 * the shock banner, the order dialog and the substitution picker; the
 * inventory strip; suggestion cards ("Fertilizer is rationed - your standing
 * delivers 380 of 500 L"); journal and inbox results.
 *
 * Analysis (Partially supported): the Market desk shows input list prices and
 * active supply shocks with their rationing and expiry, and the engine already
 * applies supplier standing, shock rationing and substitute recovery to an
 * order, but there is no supplier board, no advertised-versus-capped-versus-
 * delivered preview, no hold card, no substitution card and no order receipt
 * that reconciles what was ordered with what arrived.
 *
 * Results (prompt_results/agent-readiness-v6/supplier-standing-shock-hedger-farmer):
 * overall Partially functional; findings 0 critical, 0 high, 1 medium, 0 low
 * (SUP-02); supplier standing, shock rationing/pricing, substitution recovery
 * and shock expiry are live and state-derived, while a supplier hold is
 * enforced on supplier-credit requests but not on input procurement itself
 * (SUP-02).
 */
const prompt = loadPrompt('scenario-prompts/119-supplier-standing-shock-hedger-farmer.md');

/** The farm office dialog opened on the Market desk. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The guided input order dialog from the dock. */
async function orderDialog(page: Page): Promise<Locator> {
  return openAction(page, 'order-input');
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The quote shows advertised, capped and delivered quantities together, with the reason for the gap.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByText('Input prices', { exact: true })).toBeVisible();
    // The list is honest that it is a catalog price, not a delivered quote.
    await expect(
      office.getByText(/Live quotes, discounts and stock come from the input market tool/),
    ).toBeVisible();
    // Engine authority (stage 2, fully functional): the input market quote
    // publishes the standing cap, stock cap and available quantity from the
    // same formula the order path uses (SUP-01 resolved).
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const read = await submitTurn(page.request, sessionId, [
        { name: 'get_input_market' },
      ]);
      expect(read.ok, `the input market should answer: ${read.code}`).toBe(
        true,
      );
      const products =
        (
          read.results[0]?.details as {
            products?: readonly {
              productId: string;
              available: number;
              capUnits: number;
              unit: string;
              supplierStandingPriceMultiplier: number;
              substitutes: readonly unknown[];
            }[];
          }
        ).products ?? [];
      expect(products.length, 'the market lists products').toBeGreaterThan(0);
      for (const quote of products) {
        expect(
          quote.available,
          `${quote.productId}: available never exceeds the cap`,
        ).toBeLessThanOrEqual(quote.capUnits);
        expect(quote.available).toBeGreaterThanOrEqual(0);
        expect(
          quote.supplierStandingPriceMultiplier,
          `${quote.productId}: standing prices the quote`,
        ).toBeGreaterThan(0);
        expect(quote.unit.length, 'each product carries its unit').toBeGreaterThan(0);
        expect(Array.isArray(quote.substitutes)).toBe(true);
      }
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no quote card - advertised availability, the standing cap, the stock cap and the delivered quantity are computed engine-side but never shown together with a reason',
    );
    await expect(office.getByText(/advertised/i).first()).toBeVisible();
    await expect(office.getByText(/delivered/i).first()).toBeVisible();
  });

  test('A hold blocks ordering and has a visible clearing action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByText('Input prices', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the supplier hold is invisible - supplierHold exists in the credit engine but no component reads it, and there is no hold card or clearing action; SUP-02: order_input still sells inputs for cash while the hold is on record, and placeInputOrder has no hold check',
    );
    await expect(office.getByText(/On hold/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Pay|Clear hold/i }).first(),
    ).toBeVisible();
  });

  test('A substitution fills only the shortfall and never increases inventory beyond the order.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByText('Input prices', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: substitution happens silently inside the engine - the player is never offered a substitute nor told how much of the shortfall it fills',
    );
    await expect(office.getByText(/substitute/i).first()).toBeVisible();
  });

  test('An expired shock no longer changes the quote, and the history says when it ended.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByText('Input prices', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: an expired shock is dropped from the Market slice silently - no dated "shock ended" line exists, so the player cannot tell a lifted tax from a new price',
    );
    await expect(office.getByText(/shock ended/i).first()).toBeVisible();
  });

  test('Supplier standing persists and affects the next order.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByText('Input prices', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: supplier standing is applied engine-side and credited on settlement, but nothing in the UI shows the band or its effect on the next order',
    );
    await expect(office.getByText(/standing/i).first()).toBeVisible();
  });

  test('Input cost and substitutions reconcile to cash and inventory.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('region', { name: 'NAV breakdown' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no reconciliation joins input cost, substitutions and holds to cash, inventory and NAV - the receipt is generic money details',
    );
    await expect(office.getByText(/reconcil/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or supplier/product id appears on the desk or the order dialog; supplier and product pickers show human names with band and unit.', async ({
    page,
  }) => {
    await startFarm(page);
    await marketDesk(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the input list leads with the raw product id and a bare supplier id - there is no picker showing a human name with its band and unit',
    );
    await expect(
      page.getByText(/ - (Trusted|Watch|On hold) - /).first(),
    ).toBeVisible();
  });

  test('Order quantity is bounded by the delivered cap, unit-labelled (L, kg) and defaulted to a defensible need; price lines are per unit with tabular figures.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await orderDialog(page);
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    // The product picker is a real form field, and quantities carry a unit.
    await expect(action.getByLabel(/product/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the quantity is a bounded integer with quick values but no delivered cap, no unit chip and no defensible default (the planned planting need or the cap)',
    );
    await expect(
      action.getByRole('spinbutton', { name: /quantity/i }).first(),
    ).toHaveAttribute('max', /\d+/);
  });

  test('The order dialog shows current state (stock, hold, shock) next to the quantity choice and the full deal before Confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await orderDialog(page);
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the form shows no stock, hold or shock line beside the quantity, and the preview has no advertised-versus-delivered deal block',
    );
    await expect(action.getByText(/stock/i).first()).toBeVisible();
    await expect(action.getByText(/shock/i).first()).toBeVisible();
  });

  test('The order ends in an in-dialog receipt with ordered, delivered and back-ordered lines, and the dialog is axe-clean at 360 px with no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await orderDialog(page);
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the receipt is the generic money-detail stage with no ordered, delivered or back-ordered lines, and the dialog has not been shown axe-clean.',
    );
    await axeClean(page, { dialog: true });
    await expect(action.getByText(/back-ordered/i)).toBeVisible();
  });

  test('A test names the behaviour: the advertised/capped/delivered separation and the substitution-fills-only-the-shortfall reconciliation.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await orderDialog(page);
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: neither behaviour has a surface - no advertised/capped/delivered lines and no substitution reconciliation are rendered anywhere.',
    );
    await expect(action.getByText(/standing cap/i)).toBeVisible();
    await expect(action.getByText(/shortfall/i).first()).toBeVisible();
  });
});
