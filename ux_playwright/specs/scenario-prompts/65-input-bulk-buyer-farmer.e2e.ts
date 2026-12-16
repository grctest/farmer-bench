import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Input bulk-buyer farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Market desk with an Inputs tab; a fuel
 * board; a yard tank gauge; a machine tank list; an input catalog; an order
 * dialog; a delivery queue; a shock banner; a cash strip with payables; a
 * season comparison; suggestion cards and journal/inbox lines.
 *
 * Analysis (Partially supported): the Equipment desk's Fuel card is a genuine
 * depot readout (yard gauge, 2,000 L capacity, bulk-tier ladder, delivery
 * estimate, machine tanks with reserve floors) and the Market desk lists input
 * prices and shock windows, but the refuel deal shows no price, the yard cannot
 * be restocked from the Guided form, there is no delivery queue, cash/payables
 * strip or season comparison.
 *
 * Results (prompt_results/agent-readiness-v6/input-bulk-buyer-farmer): partially
 * functional; findings 1 high, 3 medium, 5 low - delivered and ordered diesel is
 * ungraded, so machines refuse restocked yard fuel (F-01), the winter swap
 * charges fuel it never adds (F-02), the macro energy leg never receives a move
 * (F-03), and delivered fuel is floored at the 120c/L fallback (F-04).
 */
const prompt = loadPrompt('scenario-prompts/65-input-bulk-buyer-farmer.md');

/** The farm office with one desk open. */
async function officeAt(page: Page, desk: string): Promise<Locator> {
  await openOffice(page, desk);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every fuel price names its basis and the same basis reconciles across gauge, order and work-order cost.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Equipment');
    // The fuel card really does publish its tier ladder and delivery review...
    await expect(office.getByText('Delivery ladder')).toBeVisible();
    await expect(office.getByText('Delivery review')).toBeVisible();
    // ...but no single basis is reconciled across the gauge, an order and a
    // work-order cost. The report: only the gauge names its source.
    test.fail(
      true,
      'gap: the fuel card names quoted and delivered bases, but no single basis is reconciled across the gauge, an order and a work-order cost; F-03 (Medium): energyMovePct defaults to 0 and no caller supplies it, so the diesel 0.6, fertilizer 0.25 and chemical 0.15 energy betas are inert while the readout still advertises a macro signal; F-04 (Medium): fuelDeliveryCostCents floors the live quote at the 120c/L fallback',
    );
    await expect(office.getByText(/same basis/i)).toBeVisible();
  });

  test('The yard gauge shows capacity, incoming litres and any enforced reserve floor together.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Equipment');
    // The yard tank and the reserve floor really are on the card...
    await expect(office.getByText(/Yard tank/)).toBeVisible();
    await expect(office.getByText(/unreachable floor/)).toBeVisible();
    // Engine authority (stage 3): a zero-litre refuel is refused, and a yard
    // restock without a machine posts a prepaid delivery.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const zero = await submitTurn(page.request, sessionId, [
        { name: 'refuel', args: { litres: 0 } },
      ]);
      expect(zero.ok, 'a zero-litre refuel is refused').toBe(false);
      expect(zero.code).toBe('VALIDATION_ERROR');
      const before = await sessionDetail(page.request, sessionId);
      const cash = before.context?.finance?.cashCents ?? 0;
      const restock = await submitTurn(page.request, sessionId, [
        { name: 'refuel', args: { litres: 100 } },
      ]);
      expect(
        restock.ok,
        `the yard restock should post: ${restock.code}`,
      ).toBe(true);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the yard delivery is prepaid',
      ).toBeLessThan(cash);
    } finally {
      await stopSession(page.request, sessionId);
    }
    // ...but incoming litres are not shown. The report: "incoming litres only
    // in the refuel result ... no fill control." F-06: diesel bought through
    // order_input is an input_delivery lot that no yard-cap check counts.
    test.fail(
      true,
      'gap: the yard tank shows litres, capacity and the reserve floor, but no incoming litres and no fill-to control',
    );
    await expect(office.getByText(/incoming litres/i)).toBeVisible();
  });

  test('An order shows tier discount, delivery fee, stock after and the cap remaining.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Equipment');
    // The tier ladder and the delivery review are real: the tier discount and
    // the delivery fee are shown...
    await expect(office.getByText('Delivery ladder')).toBeVisible();
    await expect(office.getByText('Delivery review')).toBeVisible();
    // ...but no stock cap remaining is shown before an order. The report:
    // "Stock caps are engine-only; the order dialog cannot show what remains."
    test.fail(
      true,
      'gap: tier discount, delivery fee and tank after exist, but the stock cap remaining is never shown before an order; F-08 (Low): the cap clamps one order only - no code bounds on-hand plus in-transit holdings',
    );
    await expect(office.getByText(/cap remaining/i)).toBeVisible();
  });

  test('A partial fill or rationed order is labelled and its cash reconciled.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    // No order can be placed from this desk, so no partial fill is labelled
    // or reconciled. The report: "Pending stock only inside the order
    // summary."
    test.fail(
      true,
      'gap: no order can be placed, so no partial-fill or rationed label and no cash reconciliation is shown; the engine does return deposit, discount and rationing and schedules only the filled quantity at the filled cost',
    );
    await expect(office.getByText(/rationed/i)).toBeVisible();
  });

  test('A delivery posts once and the stock matches the order.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    // There is no delivery queue. The report: "scheduled fuel and input
    // deliveries are invisible except as a due day inside another dialog."
    test.fail(
      true,
      'gap: there is no delivery queue, so a delivery can neither be seen posting once nor matched to its order; F-07 (Low): input_delivery is absent from the 30-day payable wall, so large scheduled arrivals have no one-read visibility',
    );
    await expect(
      office.getByRole('region', { name: 'Delivery queue' }),
    ).toBeVisible();
  });

  test('A shock shows its window, multiplier and the inventory that covers it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    // No active shock exists at the start, and when one does the card shows no
    // inventory cover. The report: "the shock card shows category, severity,
    // multiplier, rationing and end day but not the inventory that covers it."
    test.fail(
      true,
      'gap: no active shock exists at the start, and the shock list (when present) shows no inventory cover and no substitution path; the engine draws a 20% supplier price shock (+25%) and a 15% strike per supplier-day and publishes substitutes, rationing and shock ids in the quote',
    );
    await expect(office.getByText(/inventory cover/i)).toBeVisible();
  });

  test('Any value the engine does not publish - a future quote, a shock end date - shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Equipment');
    // The fuel card is real...
    await expect(office.getByText('Fuel').first()).toBeVisible();
    await expect(office.getByText('Delivery review')).toBeVisible();
    // ...but there is no shock banner or future-quote slot with an honest
    // unavailable state.
    test.fail(
      true,
      'gap: there is no shock banner, and a future quote or shock end date is simply omitted rather than shown as an unavailable state',
    );
    await expect(
      office.getByRole('region', { name: 'Shock banner' }),
    ).toBeVisible();
  });

  test('The order form uses a whole-unit stepper bounded by stock cap and cash, with the input chosen from the catalog picker.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    // The input catalog is a price list, not an order form. The report:
    // "there is no Market desk Inputs tab with a quote board."
    test.fail(
      true,
      'gap: there is no order form - no whole-unit stepper with cap/cash bounds and no catalog picker',
    );
    await expect(
      office.getByRole('spinbutton', { name: /quantity|litres/i }),
    ).toBeVisible();
  });

  test('The order receipt - quantity, unit price, fee, total, cash line, delivery date - stays in the dialog until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Market');
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    // No order is placed, so no receipt keeps the deal.
    test.fail(
      true,
      'gap: no order is placed, so no receipt keeps the quantity, unit price, fee, total, cash line or delivery date',
    );
    await expect(
      office.getByRole('region', { name: 'Order receipt' }),
    ).toBeVisible();
  });

  test('A missing burn rate shows "not published", never zero use.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await officeAt(page, 'Equipment');
    await expect(office.getByText('Fuel').first()).toBeVisible();
    // Machine tanks show capacity and rated L/h when the dealership knows
    // them, but nothing labels an unknown rate. The report: "a machine with no
    // tank is silently missing rather than labelled."
    test.fail(
      true,
      'gap: a machine with no published burn rate shows nothing at all - there is no "burn rate not published" state and no zero-use guard',
    );
    await expect(office.getByText(/burn rate not published/i)).toBeVisible();
  });

  test('At 360 px the order dialog has no horizontal overflow, and axe reports no serious or critical violation on the desk or dialog.', async ({
    page,
  }) => {
    await startFarm(page);
    await officeAt(page, 'Market');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    // The market desk fits and scans clean, but there is no order dialog.
    test.fail(
      true,
      'gap: there is no order dialog - only the market desk inside the office dialog can be measured and scanned',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: 'Order dialog' }),
    ).toBeVisible();
  });
});
