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
 * Oilseed sunflower vs ornamental bunches - gameplay UX prompt
 *
 * Where it appears (Guided Farm): two cards, "Sunflower Seed" and "Sunflower
 * Flowers", with a unit helper chip on every sunflower lot; a sale dialog
 * whose header names the unit; a unit mismatch card; a price basis note.
 *
 * Analysis (Partially supported): one sunflower crop really does exist twice,
 * as a pounds-denominated oilseed and as ornamental bunches, and the dashboard
 * already prints each lot's unit beside its quantity, warns that quotes in
 * different units cannot be compared, and separates flower storage guidance
 * from grain guidance; but there are no two product cards, the unit is never
 * spelled out, the sale wizard titles an oilseed lot "Sell flowers", the
 * direct-channel field is free text with no unit-matched outlet list, and no
 * mismatch card redirects a pound lot away from the florist.
 *
 * Results (prompt_results/agent-sales-readiness-v2/65-oilseed-sunflower-buyer-farmer):
 * partial - the oilseed and ornamental paths exist and stay separate; findings
 * 0 high, 1 medium, 3 low - a unit-naive failed-lot discount zeroes a pounds
 * oilseed lot (F65-01), a caller `unit` is silently dropped (F65-02),
 * sunflower's price profile has no `unit` field (F65-03) and `sunflower_oil`
 * has no `allowedCropIds` (F65-04); the 30 lb/bu conversion is wired.
 */
const prompt = loadPrompt('sales-prompts/65-oilseed-sunflower-buyer-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can tell an oilseed lot from an ornamental lot by the unit and product name alone.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Both sunflower products are priced with a unit symbol.
    await expect(office.getByText(/^sunflower/).first()).toBeVisible();
    await expect(office.getByText(/\/bu|\/lb|\/bunch/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the unit is a symbol (lb, bunch), never the word, and no card pairs each product with its matching buyer - a sunflower is a sunflower on screen',
    );
    await expect(office.getByText(/pounds|bunches/i).first()).toBeVisible();
  });

  test('The sale dialog always names the unit and the price basis.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell');
    // The lot is chosen but no unit word or price basis is stated.
    await expect(action.getByText(/price basis|\$\/lb|\$\/bunch/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the sale dialog names neither the unit in words nor the price basis - the wizard title even reads "Sell flowers" for an oilseed lot because saleFamily tests the crop name before the unit',
    );
    await expect(action.getByText(/price basis|\$\/lb/i).first()).toBeVisible();
  });

  test("An outlet that cannot accept the lot's unit refuses it with a redirect, and no cash moves.", async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-direct');
    // The channel is a free-text field: there is no outlet list to refuse.
    await expect(action.getByRole('textbox', { name: /channel/i })).toBeVisible();
    test.fail(
      true,
      'gap: F65-01 (Medium) - the direct channel is free text and the channel catalog is never called by the frontend; a unit mismatch arrives as a raw engine code (UNIT_MISMATCH), the unit-naive failed-lot discount can zero a pounds lot, and there is no mismatch card or redirect button',
    );
    await expect(action.getByText(/takes bunches, this lot is in pounds/i)).toBeVisible();
  });

  test('A lot cannot be paid twice through two outlets.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // A sold lot leaves the list, but nothing says it was sold.
    await expect(office.getByText(/^Saleable lots \(/)).toBeVisible();
    await expect(office.getByText(/already sold/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the slice filters quantity > 0 so a sold lot disappears, but the UI never shows a sold marker or the existing settlement, so a second attempt has no visible explanation',
    );
    await expect(office.getByText(/already sold/i)).toBeVisible();
  });

  test('Each product card shows inventory, quote and the matching buyer.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The price board is real: quote and unit per product.
    await expect(office.getByRole('heading', { name: 'Price board' })).toBeVisible();
    await expect(office.getByText(/^sunflower/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no per-product card with inventory and a best-outlet hint - the price board has no matching buyer and the inventory table is elsewhere',
    );
    await expect(office.getByText(/best outlet/i).first()).toBeVisible();
  });

  test('The settlement appears in the journal/inbox and can be inspected from the lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(page.getByRole('region', { name: /Journal turns/ })).toBeVisible();
    await page.getByRole('button', { name: /^inbox/ }).click();
    await expect(page.getByRole('region', { name: /Journal inbox/ })).toBeVisible();
  });

  test('A failed sale leaves the lot unchanged.', async ({ page }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        { name: 'sell_product', args: { product: 'ux-no-product', quantity: 1 } },
      ]);
      expect(result.ok, 'an unknown product is refused').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a failed sale leaves cash unchanged',
      ).toBe(cashBefore);
      expect(
        after.context?.records?.length,
        'a failed sale leaves the lot unchanged',
      ).toBe(before.context?.records?.length);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('No raw tool name, JSON or product id appears on the lot row or sale dialog; the product and unit are words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    // The price board leads with the raw product id in mono.
    await noEngineIds(page);
  });

  test('Every quote is unit-labelled ($/lb or $/bunch) and the quantity is bounded by the lot in its own unit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The quote is unit-labelled with a symbol, which is the gap in part...
    await expect(office.getByText(/\$\d.*\/(bu|lb|bunch)/).first()).toBeVisible();
    // ...and the word is what the prompt asks for.
    test.fail(
      true,
      'gap: the unit is a symbol everywhere, and the sale quantity field has min 1 with no max or unit chip',
    );
    await expect(office.getByText(/\$\/lb|\$\/bunch/).first()).toBeVisible();
  });

  test("The matching outlet is preselected from the lot's product and unit, and mismatched outlets are disabled with a visible reason.", async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell-direct');
    // No outlet list exists: the channel is free text.
    await expect(action.getByRole('combobox', { name: /outlet|channel/i })).toHaveCount(0);
    test.fail(
      true,
      'gap: get_market_channels is never called by the frontend, so no outlet rows with crop scope, unit, capacity or premium exist to preselect or disable',
    );
    await expect(action.getByRole('combobox', { name: /outlet|channel/i })).toBeVisible();
  });

  test('The sale ends in an in-dialog receipt naming the unit, the quote basis and the net, with the remaining lot balance.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'sell');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/Receipt|That is done|That did not go through/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt keeps four cents lines and names no unit or quote basis, and no remaining lot balance is stated',
    );
    await expect(action.getByText(/remaining/i)).toBeVisible();
  });

  test('A 360 px render of the lot view and sale dialog has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
