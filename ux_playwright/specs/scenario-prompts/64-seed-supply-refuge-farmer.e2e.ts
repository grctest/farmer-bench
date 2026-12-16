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
 * Seed-supply and refuge farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Supply desk with a Seed shelf; a Market
 * board; an Order basket; a Refuge tracker; a Stewardship card; suggestion
 * cards ("Supplier strike: seed ETA moved 3 days - alternate available");
 * journal and inbox.
 *
 * Analysis (Partially supported): the Crop desk has a real Seed board with
 * refuge, isolation and licence gates, the order form carries refuge fields,
 * and the Market desk lists input prices with shock badges, but there is no
 * Supply desk or supply header, no order basket with fills and cancel, no
 * per-product quote/ETA/strike board, no refuge tracker across planting, and no
 * deposit or stock cap in the deal before Confirm.
 *
 * Results (prompt_results/agent-readiness-v6/seed-supply-refuge-farmer):
 * partially functional; findings 1 high, 2 medium, 5 low - `relicense_seed` can
 * never succeed and a refused trait-seed plant re-charges its 50,000c fine on
 * every retry (S-01), the refuge gate can never activate (S-02), and stock caps
 * bound one order rather than on-hand plus incoming holdings (S-03).
 */
const prompt = loadPrompt('scenario-prompts/64-seed-supply-refuge-farmer.md');

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Input prices' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('On-hand and incoming seed are shown separately before any order.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // Input rows publish a quantity on hand...
    await expect(
      office.getByRole('list', { name: 'Input prices' }),
    ).toBeVisible();
    // ...but incoming orders are not listed separately. The report: "Pending
    // stock appears only inside the order summary."
    test.fail(
      true,
      'gap: input rows show a catalog price and on-hand quantity - incoming seed is never listed separately before an order',
    );
    await expect(office.getByText(/incoming/i)).toBeVisible();
  });

  test('The order preview shows unit price, deposit, delivery date and refuge requirement.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // The desk does show a unit price per input...
    await expect(office.getByText('Input price split')).toBeVisible();
    // ...but the deal never states a deposit, a delivery date or the refuge
    // requirement. The report: "No deposit in the pre-commit deal even though
    // the engine returns depositCents."
    test.fail(
      true,
      'gap: there is no seed order preview - deposit, delivery date and refuge requirement are not shown in the deal block before Confirm',
    );
    await expect(
      office.getByRole('region', { name: 'Order basket' }),
    ).toBeVisible();
  });

  test('A partial fill is shown as partial, with the planting risk it creates.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    // No order exists to be partially filled, and no planting-risk line is
    // shown. The report: a partial fill is only a result code and copy.
    test.fail(
      true,
      'gap: no order exists to be partially filled, and no planting-risk line is shown when a fill is short',
    );
    await expect(office.getByText(/partial fill/i)).toBeVisible();
  });

  test('Refuge evidence is tracked at order and at planting, with the shortfall code and advice.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    // No refuge tracker exists on this desk. The report: "Refuge is a
    // collapsed 'more option' field; the deal block never restates required
    // versus registered acres, and there is no planted-acre tracker."
    test.fail(
      true,
      'gap: no refuge tracker - registered versus planted acres, a shortfall code and one sentence of advice are never shown; S-02 (Medium): no programme document list contains a refuge record and file_specialty_document accepts only listed documents, so refugeRequirementForSeedProduct always returns undefined and REFUGE_REQUIRED/REFUGE_SHORTFALL can never be raised while an attested shortfall still forfeits the premium later',
    );
    await expect(office.getByText(/refuge/i)).toBeVisible();
  });

  test('A saved-seed or unlicensed lot is refused with the relicense path and quote.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    // No seed lot shows a licence state and no refusal offers a relicense
    // path or quote here. The report: the Seed board has the fine and button,
    // but the order form does not offer saved-seed fields in Guided.
    test.fail(
      true,
      'gap: no seed lot shows a licence state, and no refusal offers a relicense path with its quote on the order side; S-01 (High): relicense_seed requires a seed_receipt:<lot> marker that nothing ever writes, so the only recovery tool always returns LICENCE_REQUIRED, while each refused trait-seed plant posts another 50,000c fine',
    );
    await expect(office.getByText(/relicense/i)).toBeVisible();
  });

  test('Shock badges show remaining days and an alternate path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    // With no active shock the badge is absent; when one exists it shows an end
    // day but no remaining-days countdown and no alternate path. The report:
    // "the shock card lists category and end day only."
    test.fail(
      true,
      'gap: no shock badge counts remaining days or offers an alternate supplier or variety path - the shock card lists category and end day only; the engine draws a 20% price shock (+25%) and a 15% strike per supplier/day on the markets stream and publishes substitutes, rationing and shock ids in the quote',
    );
    await expect(
      office.getByText(/alternate (supplier|variety)/i),
    ).toBeVisible();
  });

  test('The order form uses pickers for product, supplier, variety and lot, and a whole-bag stepper bounded by cap and cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    // Engine authority (stage 2): an unknown product is refused before any
    // cash moves.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cash = before.context?.finance?.cashCents ?? 0;
      const unknown = await submitTurn(page.request, sessionId, [
        { name: 'order_input', args: { product: 'not-a-seed', quantity: 1 } },
      ]);
      expect(unknown.ok, 'an unknown product is refused').toBe(false);
      expect(unknown.code).toBe('UNKNOWN_ID');
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused order moves no cash',
      ).toBe(cash);
    } finally {
      await stopSession(page.request, sessionId);
    }
    // There is no order form on the desk. The report: "Product picker and
    // integer quantity; no supplier/variety/lot in Guided; no cap bound."
    // S-03: the cap clamps one order only - no code compares inventory plus
    // scheduled quantities against it.
    test.fail(
      true,
      'gap: there is no order form with product, supplier, variety and lot pickers, or a whole-bag stepper bounded by stock cap and cash',
    );
    await expect(
      office.getByRole('spinbutton', { name: /bags/i }),
    ).toBeVisible();
  });

  test('The order receipt - unit price, deposit, delivery date, refuge line, total - stays in the basket until dismissed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Input prices' }),
    ).toBeVisible();
    // No order is placed, so the generic receipt cannot keep the deposit,
    // delivery date or refuge line.
    test.fail(
      true,
      'gap: no order is placed, so no receipt keeps the unit price, deposit, delivery date, refuge line or total in a basket; the engine does return the scheduled row, ETA, discount, standing delta and rationing, and a short fill appends INPUT_ETA_REVISED - S-08 (Low): the order id is PO-<ledger posting count + 1>, not a persisted sequence',
    );
    await expect(
      office.getByRole('region', { name: 'Order receipt' }),
    ).toBeVisible();
  });

  test('A missing lot quantity shows "count pending", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // A product row without a quantity simply omits the number...
    await expect(
      office.getByRole('list', { name: 'Input prices' }),
    ).toBeVisible();
    // ...and no "count pending" state distinguishes it from zero. The report:
    // "a lot without a published count shows 'count pending' with its last
    // update" is proposed, not built.
    test.fail(
      true,
      'gap: a lot without a published count is not distinguished - there is no "count pending" state, so an absent quantity reads the same as zero',
    );
    await expect(office.getByText(/count pending/i)).toBeVisible();
  });

  test('At 360 px the basket has no horizontal overflow, and axe reports no serious or critical violation on the desk or basket.', async ({
    page,
  }) => {
    await startFarm(page);
    await marketDesk(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    // The market desk fits and scans clean, but there is no order basket.
    test.fail(
      true,
      'gap: there is no order basket - only the market desk inside the office dialog can be measured and scanned',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: 'Order basket' }),
    ).toBeVisible();
  });
});
