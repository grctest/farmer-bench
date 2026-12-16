import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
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
 * Holiday flower demand - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Flower Market card with a mini sparkline
 * and holiday badges; a Season Planner; suggestion cards ("Mother's Day is 9
 * days out - start cutting"); a capacity strip; a held-stock panel; a sale
 * dialog.
 *
 * Analysis (Partially supported): the Market desk already draws a commodity
 * price board with the day's close, change against base, a close sparkline, a
 * table of past closes and a same-calendar-day seasonal average and p10-p90
 * band from earlier years, which is the honest skeleton of a holiday timing
 * screen; but no holiday marker or calendar exists, the band is explicitly not
 * a forecast, flower futures have no curve, daily capacity is not projected, a
 * bunch lot's vase life is absent from the sale dialog, and unsold holiday
 * stock has no write-down or held-value view.
 *
 * Results (prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer):
 * partial - the mechanism is real but the holiday pulse is generic and weak;
 * findings 0 high, 2 medium, 2 low - the "holiday pulse" is the shared +4%
 * pre-harvest curve with no flower-specific holiday event (F64-01), peak days
 * are code literals with low-confidence provenance (F64-02), the bid read
 * refuses flower crops with NON_BUSHEL_LOT (F64-03) and an unprofiled crop
 * silently gets a generic grain season (F64-04).
 */
const prompt = loadPrompt('sales-prompts/64-flower-holiday-demand-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see a holiday window, plan a cut and sell into it without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The price board is real and readable...
    await expect(office.getByRole('heading', { name: 'Commodity prices' })).toBeVisible();
    // ...but no holiday window or cut planner exists.
    await expect(office.getByText(/Valentine|Mother's Day|holiday/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the gift-holiday pulses are anonymous peak days in the price profile - no holiday marker, calendar, strength word or recommended cutting lead time is projected',
    );
    await expect(office.getByText(/Valentine|Mother's Day/i).first()).toBeVisible();
  });

  test('The price chart marks holidays and shows the forecast band separately from actual closes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The seasonal comparison line is real, with its year count.
    await expect(
      office.getByText(/vs seasonal|Seasonal comparison not published/).first(),
    ).toBeVisible();
    // But it is a backward-looking spread, unlabelled, and there are no
    // holiday ticks.
    test.fail(
      true,
      'gap: the only band is the historical same-day spread, documented as "never a forecast" but not labelled so on screen, and no holiday marker is drawn',
    );
    await expect(office.getByText(/not a forecast/i)).toBeVisible();
  });

  test('The price chart marks holidays and shows the forecast band separately from actual closes. - flower bid read', async ({
    page,
  }) => {
    await startFarm(page);
    // Engine authority (results stage 1): the per-bunch close exists, but the
    // bid read refuses the flower crop instead of quoting it.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const bid = await submitTurn(request, sessionId, [
        { name: 'manage_markets', args: { action: 'bid', crop: 'cut_flowers' } },
      ]);
      expect(bid.ok, 'the flower bid read is refused').toBe(false);
      expect(bid.code).toBe('NON_BUSHEL_LOT');
      test.fail(
        true,
        'gap: F64-03 (Low) - manage_markets action=bid refuses cut_flowers with NON_BUSHEL_LOT even though the market carries a per-bunch close; it should quote per bunch or name the unit',
      );
      expect(bid.ok, 'a bunch crop can be read per bunch').toBe(true);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('Daily capacity is visible and enforced, with a clear message when it is reached.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // No daily capacity strip is projected.
    await expect(office.getByText(/sold today|bunches sold/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: daily direct-channel capacity is settled engine-side and never projected - only the annual florist cap exists, a different quantity, with no "capacity full" message',
    );
    await expect(office.getByText(/sold today|bunches sold/i).first()).toBeVisible();
  });

  test('Unsold perishable stock shows a warning and is written down rather than kept at full value.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // No value-today versus value-after pair exists.
    await expect(office.getByText(/value after/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: held stock is a single current value - there is no after-holiday projection, no write-down preview and no warning before value is lost',
    );
    await expect(office.getByText(/value after/i).first()).toBeVisible();
  });

  test('A player-entered price has no effect, and the UI says so.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The guided sale opens on the lot step; with no lot chosen there is no
    // price note yet, and no price field anywhere.
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText('Pick a lot first.')).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /price/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: the "price you type is ignored" note only appears at the channel step after a lot exists, and no lot-level note carries it',
    );
    await expect(office.getByText(/price .* ignored/i)).toBeVisible();
  });

  test('The realized sale appears in the journal/inbox with price versus forecast.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(page.getByRole('region', { name: /Journal turns/ })).toBeVisible();
    test.fail(
      true,
      'gap: the persisted receipt stores only the net - the estimate behind it is not kept, so price versus band cannot be printed in the journal',
    );
    await expect(page.getByText(/vs seasonal|vs band/i).first()).toBeVisible();
  });

  test('A failed sale or spoiled lot is explained and visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Nothing explains a spoiled flower lot or its write-down.
    await expect(office.getByText(/written down|spoiled/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: settlement culls leftovers into cull grades and finished goods show salvage, but no card explains a spoiled flower lot or its write-down',
    );
    await expect(office.getByText(/written down|spoiled/i).first()).toBeVisible();
  });

  test('Workers needed for a holiday spike are shown with their cost.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/extra crew|casual workers|crew needed/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: no holiday staffing estimate exists - the planner never compares required workers with available crew or their cost',
    );
    await expect(office.getByText(/extra crew|casual workers/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or market id appears on the chart or sale dialog; the unit is always "bunches".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    // Each price row carries a unit symbol, not a word.
    await expect(page.getByText(/\/bu|\/lb|\/bunch/).first()).toBeVisible();
    test.fail(
      true,
      'gap: every price row prints the raw productId in mono and the unit as a symbol (/bu, /lb, /bunch) - no row spells "bunches"',
    );
    await noEngineIds(page);
  });

  test('Every number is bounded and unit-labelled: quantity is capped by the lot and the daily capacity, the quote carries $/bunch, and the band is tagged "(estimate)".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The quote carries a unit symbol and the band carries a year count...
    await expect(office.getByText(/\/bunch|\/bu|\/lb/).first()).toBeVisible();
    // ...but no "(estimate)" tag and no daily-capacity cap exists.
    await expect(office.getByText(/\(estimate\)/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the band is a historical spread with no "(estimate)" tag, the quantity is capped only by the lot (not by daily capacity), and the unit is a symbol',
    );
    await expect(office.getByText(/\(estimate\)/i).first()).toBeVisible();
  });

  test("Current state sits beside the choice: capacity sold versus limit and the lot's vase days are visible in the sale dialog.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    // The sale dialog has neither capacity nor vase days.
    await expect(office.getByText(/daily capacity|capacity sold/i)).toHaveCount(0);
    await expect(office.getByText(/vase/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: SaleableLotView carries no vase-life field, so the sale dialog cannot show vase days, and daily capacity is not projected at all',
    );
    await expect(office.getByText(/vase/i).first()).toBeVisible();
  });

  test('The sale ends in an in-dialog receipt that sets the realized price next to the forecast band.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The settlement ticket is the honest empty state before any sale.
    await expect(office.getByText(/No settlement lines yet/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt has no band comparison - the persisted settlement keeps the posted net only, and the estimate behind it is not stored',
    );
    await expect(office.getByText(/vs seasonal|vs band/i).first()).toBeVisible();
  });

  test('A 360 px render of the market card and sale dialog has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
