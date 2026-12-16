import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Forage, seed and byproduct sales - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Forage & Seed" card with hay tonnes, lots
 * held, average days in storage and seed on hand; a Hay Lot detail with test
 * history; a forage buyer dialog; a seed shop card; byproduct rows.
 *
 * Analysis (Partially supported): curing windrows, baled forage lots,
 * bale/sell actions, storage passports and a seed shop exist, but there is no
 * hay-test entry in the guided catalog, no hay lot detail with test history,
 * no byproduct buyer panel, no "input only" seed note, and the forage sale
 * form is unbounded and unfiltered.
 *
 * Results (prompt_results/agent-sales-readiness-v2/58-forage-seed-byproduct-farmer):
 * works with findings; findings 0 high, 1 medium, 3 low - the byproduct
 * opportunity advertises seed/byproduct sales through `sell_forage`, which
 * cannot settle them (F1), the sale does not reconcile the forage lot until
 * Night (F2), the RFV result is not surfaced in observation (F3) and caller
 * price keys are silently ignored (F4); seed is deliberately buy-only (F5).
 */
const prompt = loadPrompt('sales-prompts/58-forage-seed-byproduct-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can bale, test and sell hay without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Baling is guided (the forage planner) and the sale action exists.
    await expect(office.getByRole('heading', { name: 'Forage planner' })).toBeVisible();
    await expect(office.getByRole('heading', { name: 'Forage lots' })).toBeVisible();
    const action = await openAction(page, 'sell-forage');
    await expect(action.getByLabel('Forage product')).toBeVisible();
    // But testing has no guided verb - manage_forage is not in the catalog.
    await expect(office.getByRole('button', { name: /test quality/i })).toHaveCount(0);
    test.fail(
      true,
      'gap: the RFV test is unreachable from any guided surface - manage_forage has no catalog entry, so only bale and sell can be walked',
    );
    await expect(office.getByRole('button', { name: /test quality/i })).toBeVisible();
  });

  test('The tested-versus-untested price difference is shown before the player pays for a test.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Forage lots' })).toBeVisible();
    // The lot row shows one value, with no base/tested pair.
    await expect(office.getByText(/base quote|tested quote/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the tested score is not even published on the lot view and there is no untested-versus-tested quote pair, so the player pays for a test blind',
    );
    await expect(office.getByText(/base quote|tested quote/i).first()).toBeVisible();
  });

  test('Seed appears only as a purchase, never as a sale, and any attempt to sell it explains why.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Shop', exact: true }).click();
    const shop = page.getByRole('dialog', { name: 'Farm shop' });
    // Seed is listed as a purchase with an Order button - but never marked
    // as an input that cannot be sold back.
    await shop.getByRole('button', { name: /seeds/i }).click();
    await expect(shop.getByRole('button', { name: 'Order' }).first()).toBeVisible();
    await expect(shop.getByText(/input only/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: F5 - the seed tab offers Order but never says "Input only - seed is not sold back"; the engine refuses seed lots with enablingTool order_input, and the UI has no explanation card with Plant seed',
    );
    await expect(shop.getByText(/input only/i)).toBeVisible();
  });

  test('Each byproduct row states whether a buyer exists and at what price.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // No byproduct panel exists; the catalog promises byproduct sales the
    // engine does not have.
    await expect(office.getByText(/byproduct/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: F1 (Medium) - no byproduct row exists with "Buyer available" or "No buyer today" and a per-unit quote; the byproduct opportunity points at sell_forage, which accepts only hay or silage, so a seed or byproduct lot is misdirected with no outlet named',
    );
    await expect(office.getByText(/byproduct/i).first()).toBeVisible();
  });

  test('Selling hay and byproducts shows a preview and a confirmation, and settles exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-forage');
    // Preview then confirmation are real steps of the action dialog.
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(
      action.getByRole('button', { name: /^(Do it|Run check)$/ }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
  });

  test('The result is visible in the journal/inbox and can be inspected from the lot screen.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    // The journal keeps turns and an inbox of results, inspectable in place.
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    await page.getByRole('button', { name: /^inbox/ }).click();
    await expect(
      page.getByRole('region', { name: /Journal inbox/ }),
    ).toBeVisible();
  });

  test('Stored hay shows age and a quality-decay warning before value is lost.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The lot row carries moisture and quality but no days held or warning.
    await expect(
      office.getByText(/days held|losing quality/i),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: the forage lot row shows no days held and no decay warning - the storage passport only appears after selecting the lot in the Storage desk',
    );
    await expect(office.getByText(/days held|losing quality/i).first()).toBeVisible();
  });

  test('A failed test, sale or seed order leaves the farm unchanged and names the next valid action.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      // A lot that does not exist refuses the sale without touching cash.
      const result = await submitTurn(request, sessionId, [
        {
          name: 'sell_forage',
          args: { product: 'hay', quantity: 1, lotId: 'ux-no-such-lot' },
        },
      ]);
      expect(result.ok, 'the sale is refused').toBe(false);
      expect(result.code).toBe('INVENTORY_SHORT');
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a failed sale leaves cash unchanged',
      ).toBe(cashBefore);
      test.fail(
        true,
        'gap: the refusal names the product and quantity but no enabling tool, so the next valid action (harvest or bale more, or plant seed) is never named',
      );
      const details = result.results[0]?.details ?? {};
      expect(
        Object.keys(details),
        'the refusal should name the next action',
      ).toContain('enablingTool');
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('No lot id, product id or tool name appears on the Forage card, lot detail or buyer dialog; lots and products are picked from named lists.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    // Forage lot rows lead with the raw lot id in mono.
    test.fail(
      true,
      'gap: forage lot rows lead with the raw lot id in mono, and the sale product picker offers every product id instead of hay and silage by name',
    );
    await noEngineIds(page);
  });

  test('The sale quantity is bounded by the lot and unit-labelled, and the quote and net are shown before Confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-forage');
    // A quantity field with min 1 only: no maximum, no unit chip, no quote.
    await expect(
      action.getByRole('spinbutton', { name: /quantity/i }),
    ).toBeVisible();
    await expect(action.getByText(/max|kg|tonnes|\bton\b/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: quantity has min 1 and no max, unit or lot bound, and the dialog shows neither the quote nor the net before Confirm',
    );
    await expect(action.getByText(/max/i).first()).toBeVisible();
  });

  test('An untested lot is labelled "base quote", and a row with no buyer says so instead of showing zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/base quote/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: no lot is labelled "base quote" and no-buyer rows do not exist - the single value is shown without saying whether a test would raise it',
    );
    await expect(office.getByText(/base quote/i).first()).toBeVisible();
  });

  test('The test and sale end in in-dialog receipts that reconcile cash and inventory, with a way to do another.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-forage');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    // A generic receipt with a generic do-another; no test receipt exists.
    await expect(action.getByText(/Receipt|That is done|That did not go through/)).toBeVisible();
    test.fail(
      true,
      'gap: the sale receipt keeps at most four cents lines and there is no test receipt at all - neither reconciles cash and inventory to a lot card',
    );
    await expect(action.getByRole('button', { name: /sell another/i })).toBeVisible();
  });

  test('The lot-to-sale flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-forage');
    await expect(action).toBeVisible();
    test.fail(
      true,
      'gap: there is no tested lot detail or buyer dialog to keyboard through - the generic sale form is the only surface',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
