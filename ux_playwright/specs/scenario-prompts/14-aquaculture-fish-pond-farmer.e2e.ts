import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Aquaculture / fish-pond farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Ponds card on the farmstead map; a Pond
 * screen with Water, Stock, Feed, Harvest, Sell and History tabs; a growth
 * timeline with the 120-day cycle; suggestion cards ("Pond water is low -
 * check the inlet"); journal lines and inbox results.
 *
 * Analysis (Partially supported): the Animals desk has a real pond card with
 * grow-out progress, survival, oxygen, season window and harvest readiness,
 * but there is no pond on the farm map, no Pond screen or tabs, no weight or
 * price readout, no visible harvest work order or lien, and the fish sale is a
 * generic specialist form rather than a pond flow.
 *
 * Results (prompt_results/agent-readiness-v6/aquaculture-fish-pond-farmer):
 * partially functional; findings 0 high, 3 medium, 2 low, plus an unranked
 * economic note - a harvest order can complete without harvesting the pond
 * (AQ-01), a grade-C lot has no lawful exit (AQ-02), sell_fish ignores lotId
 * and draws FIFO (AQ-03), restock keeps stale per-cycle state (AQ-04) and
 * harvest completion leaks machine/operator bindings (AQ-05). One stocked
 * acre earns at most 412,500 c (grade A) against 400,000 c capital plus
 * 150,000 c stocking plus care, so a second cycle is what can turn a profit.
 */
const prompt = loadPrompt('scenario-prompts/14-aquaculture-fish-pond-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Building requires an owned, unoccupied field and shows capital and capacity.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the opening farm has no pond and no pond entry point - build_fish_pond is only a generic specialist action, so the owned-and-unoccupied field check, capital and capacity are never previewed; results stage 2 verifies the engine refuses a leased parcel with FIELD_NOT_OWNED (enabling buy_land), an occupied field with FIELD_UNAVAILABLE, requires exact full-field acres and costs 400,000 c per acre, minting POND-<year>-<n> under MAX_FISH_PONDS = 20',
    );
    await expect(office.getByText(/pond capacity/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /build a pond/i })).toBeVisible();
    await expect(office.getByText(/per acre/i).first()).toBeVisible();
  });

  test('Stocking respects the per-acre cap and is one-time per cycle.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no pond exists, and the stock action never shows MAX_FINGERLINGS_PER_ACRE (500) live as "4,000 of 6,000 allowed" nor states that stocking is one time for the cycle; results stage 3 verifies floor(acres x 500) with FINGERLING_CAP_EXCEEDED, 300 c per fingerling (200 + 100 feed), and ALREADY_STOCKED until harvest clears the cycle',
    );
    await expect(office.getByText(/of \d[\d,]* allowed/i)).toBeVisible();
    await expect(office.getByText(/one time/i)).toBeVisible();
    await expect(office.getByText(/already stocked/i)).toBeVisible();
  });

  test('The growth timeline shows day, survival and a clearly labeled weight estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no pond and no growth timeline - PondView publishes no pounds or weight band, so survival and a labelled estimate cannot be read together with the cycle day',
    );
    await expect(office.getByText(/weight estimate/i)).toBeVisible();
    await expect(office.getByText(/survival/i).first()).toBeVisible();
  });

  test('Harvest requires the work order, crew and maturity gate, and mints one lot with an id.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: harvest needs a workOrderId but the pond card prefills only pondId and shows no work-order status, crew requirement or lot id - with no pond none of the gates can even be seen; results stage 5 verifies the scheduler can complete a fish order without harvesting the pond while harvest_fish_pond requires an active order (AQ-01), and that harvest completion leaks machine/operator bindings (AQ-05). The engine mints one FISH-<pond>-<year>-<day> lot of round(fingerlings x 1.5 lb x min(1, growthDays/120)) with grade A >= 85, B >= 70, C below',
    );
    await expect(office.getByText(/harvest work order/i)).toBeVisible();
    await expect(office.getByText(/crew/i).first()).toBeVisible();
    await expect(office.getByText(/lb|pounds/i).first()).toBeVisible();
  });

  test('The sale ticket names the lot consumed and marks the provisional price.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no fish sale ticket - sell_fish is a specialist form while the visible Sell actions target sell_product, so neither the consumed lot nor the provisional price is ever shown; results stage 6 verifies the engine prices each consumed lot from its own value and grade (A 1.1, B 1.0, C 0.85) at the provisional 500 c/lb, but sell_fish ignores lotId and draws FIFO (AQ-03), the lien guard covers every fish lot, and a C-grade lot is refused as UNSOUND_LOT with an enabling tool that cannot clear it (AQ-02)',
    );
    await expect(office.getByText(/lot consumed/i)).toBeVisible();
    await expect(office.getByText(/provisional price/i)).toBeVisible();
    await expect(office.getByText(/grade/i).first()).toBeVisible();
  });

  test('The lien guard is visible before a sale is attempted.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: fishLienSaleGuard checks every fish lot but no pond, lot or ticket shows a lien chip - the herd sale gate names withdrawal and standstill only',
    );
    await expect(office.getByText(/under a lien|lien guard/i)).toBeVisible();
  });

  test('A second cycle can be stocked after harvest and NAV holds both the pond and the lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: nothing records a closed pond cycle (stocked count, feed, harvested pounds, grade, revenue), so there is no restock flow and no NAV panel holding a pond and a fish lot side by side',
    );
    await expect(office.getByText(/second cycle|restock/i)).toBeVisible();
    await expect(office.getByText(/NAV/i)).toBeVisible();
  });

  test('No raw tool name, JSON or pond/lot id appears on a player surface; pond, field and lot pickers show human names with acres, cycle day or pounds.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: the pond card prints pond.id in monospace and the raw fieldId, the pond picker label repeats the id, and there are no lot pickers showing pounds',
    );
    await plainLanguage(page);
    await expect(
      office.getByRole('combobox', { name: /pond/i }),
    ).toBeVisible();
  });

  test('Stocking, feed and sale quantities are bounded (per-acre cap, stock on hand, lot pounds), unit-labelled and defaulted; the weight estimate is a labelled band and the price is badged provisional everywhere it appears.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no stocking, feed or sale control is on a pond surface, so nothing is bounded by cap, stock or lot pounds; there is no weight band and no provisional badge anywhere',
    );
    await expect(office.getByText(/provisional/i).first()).toBeVisible();
    await expect(office.getByText(/est\./i).first()).toBeVisible();
  });

  test('The stock, harvest and sale dialogs show current state (cap, maturity, lien) next to the choice and the full deal before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the pond stock, harvest and sale dialogs do not exist as a pond flow, so cap, maturity and lien never sit beside the choice and no deal block precedes confirmation',
    );
    await expect(office.getByText(/cap/i).first()).toBeVisible();
    await expect(office.getByText(/maturity/i).first()).toBeVisible();
    await expect(office.getByText(/lien/i).first()).toBeVisible();
  });

  test('Each action ends in an in-dialog receipt naming the lot consumed, and the Pond screen is reachable at 360 px with no horizontal overflow and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    // The Animals desk itself can be measured at 360 px and with axe; the
    // missing half is the Pond screen and its lot receipt.

    test.fail(
      true,
      'gap: there is no Pond screen to reach at 360 px and no pond action receipt naming a consumed lot - only the generic Animals desk receipt exists',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(page.getByRole('tab', { name: 'Harvest' })).toBeVisible();
    await expect(
      page.getByRole('dialog').getByText(/lot consumed/i),
    ).toBeVisible();
  });

  test('A test names the behaviour: the sale ticket names the lot the engine consumed, and the harvest is gated on maturity, crew and the work order.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no fish sale ticket names a consumed lot and no harvest control shows the maturity, crew and work-order gates on its face; results AQ-01 (scheduler-completed order cannot be harvested) and AQ-03 (sell_fish is a FIFO quantity draw that ignores lotId) are the engine facts this behaviour would have to name',
    );
    await expect(office.getByText(/crew short|not mature/i)).toBeVisible();
    await expect(office.getByText(/work order/i).first()).toBeVisible();
    await expect(office.getByText(/pounds|lb/i).first()).toBeVisible();
  });
});
