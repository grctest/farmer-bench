import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Domestic well - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a `Water` card on the farmstead map, a Well
 * detail screen, a water chip on every field card, suggestion cards ("Drought
 * is cutting your well - move this field to the river right"), journal entries
 * and inbox receipts.
 *
 * Analysis (Partially supported): the Water & Energy desk already shows the
 * well's flow, annual limit, tariff and reliability, the season capacity bars,
 * the drought gauge, per-right remaining ML and expiry with an in-place Renew,
 * the day-280 winterisation checklist and a burst banner, and the guided pass
 * wizard estimates litres, kWh and cents; but there is no well detail screen or
 * status pill, "Today's well capacity" is raw design LPM rather than the
 * drought-cut deliverable depth, the `WELL-<field>` identity never reaches a
 * player surface, the amount slider is a fixed 0-100 mm with a 12 mm default,
 * and no setback view or per-right deal preview exists.
 *
 * Results (prompt_results/entity-readiness/water/domestic-well): partially
 * ready (Partially functional; economics not verifiable); findings 0 high, 1
 * medium, 2 low - DW-01 a free implicit 25 ML / 3,000 LPM well on
 * home_yard/irrigation_pivot parcels bypasses and outclasses the 150 LPM
 * domestic well (138 LPM reliable), DW-02 a capacity downgrade is allowed by
 * default. Stages 1 and 3-11 are functional; the right costs 117,500c/yr on 40
 * acres.
 */
const prompt = loadPrompt('plan-prompt/water-01-domestic-well.md');

/** Open the Water & Energy desk in the Farm Office. */
async function openDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Water & Energy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Water desk')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can irrigate a field from the well without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: stage-11 - the pass form opens, but no well screen shows the resulting water, energy and cash, and the receipt is a queue ticket rather than the settled pass; the engine already posts integer cents once and records the irrigation event',
    );
    await expect(action.getByText(/peak window/i).first()).toBeVisible();
  });

  test('Every irrigation shows mm, litres, kWh and cents before it is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    await expect(action.getByRole('spinbutton', { name: /mm/i })).toBeVisible();
    test.fail(
      true,
      'gap: stage-05 - the form shows millimetres and an approximate litre figure only: no kWh and no cents before the pass is confirmed, and the energy estimate omits pump efficiency (settlement divides by it, 0.05..1) while the estimate reads litres x 1.8 kWh/ML at 12c/kWh',
    );
    await expect(action.getByText(/kWh/).first()).toBeVisible();
  });

  test("The drought cut and its effect on today's deliverable water are visible.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(
      office.getByText('Engine source options · drought-adjusted'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage-04 (Functional) and stage-05 - the capacity gauge sums design LPM against the annual daily share, not the drought-cut deliverable depth from wellCapacityMm = LPM x 1,440 x condition x (1 - 0.25 x severity) / (acres x L/acre-mm), and no plain sentence explains the cut or shows deliverable millimetres for today; source selection is deterministic and cheapest-first',
    );
    await expect(office.getByText(/Dry spell/i).first()).toBeVisible();
  });

  test("A right's acres, expiry and remaining volume are visible and renewable in place.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Water rights')).toBeVisible();
    test.fail(
      true,
      'gap: DW-01 (Medium) - the rights card names WR-<field> in mono with remaining ML and expiry, but WELL-<field> never appears as a card, renewal shows no price/expiry/feasibility, and a changed acres value is silently ignored because the right always covers the whole field; worse, a free implicit 25 ML / 3,000 LPM well is created on home_yard/irrigation_pivot parcels before any purchase, so buying the 150 LPM domestic well is a 3,000->138 LPM downgrade',
    );
    await expect(office.getByText(/WELL-\d/).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /^Renew/ }).first(),
    ).toBeVisible();
  });

  test('The winterisation deadline is visible for weeks and completing it is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText(/Winterise by day \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: stage-07 - the deadline is shown (day 280), but there is no 14/7/2-day countdown, no Winterise all action and no confirmation receipt on the well screen; the engine already stamps the year, posts 6,000c for winterising, and gates the burst on a missed deadline',
    );
    await expect(office.getByRole('button', { name: /Winterise all/ })).toBeVisible();
  });

  test('A burst pipe blocks irrigation, shows the repair window and can be repaired.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText(/Frost watch & winterisation/)).toBeVisible();
    test.fail(
      true,
      'gap: stage-07 - no burst is active and the per-field burstUntilDay stamp is not projected, so no repair window or repair action is rendered on the well screen; the engine already blocks with PIPE_BURST_ACTIVE for a 21-day window and repair posts 65,000c once',
    );
    await expect(office.getByText(/Repair window/).first()).toBeVisible();
  });

  test('A blocked irrigation explains one specific reason and offers a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Water service')).toBeVisible();
    test.fail(
      true,
      'gap: stage-03 (Functional) and stage-10 - the service card lists per-field status but no refused pass with its next action is rendered, and the water rejection codes (NO_WATER_RIGHT, WATER_RIGHT_ACREAGE_EXCEEDED, WATER_RIGHT_EXCEEDED, WELL_CAPACITY_EXCEEDED, PIPE_BURST_ACTIVE, SOIL_SATURATED, BELOW_WILTING_POINT) have no plain-language copy; the engine already returns each specifically and non-destructively',
    );
    await expect(office.getByText(/enabling action/i).first()).toBeVisible();
  });

  test('The result appears in the journal/inbox and can be inspected from the well screen.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Water & infrastructure records')).toBeVisible();
    test.fail(
      true,
      'gap: stage-10 - the well screen keeps records but no journal entry or inbox receipt from an irrigation can be inspected there; get_water_status already publishes the budget, window advice, winterisation and burst with enabling tools',
    );
    await expect(office.getByText(/inbox receipt/i).first()).toBeVisible();
  });

  test('A rejected action changes no water, cash or right volume.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: stage-03 and stage-11 - there is no rejected-pass state on the well screen to show an unchanged balance, and no explicit "nothing was spent" line; the engine already returns the state unchanged on every refusal and posts no cash for a burst or absent right',
    );
    await expect(action.getByText(/nothing was applied/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or right id appears on a player surface; `WELL-2` lives on the right card as a label and its id only in a hover title.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    test.fail(
      true,
      'gap: DW-03 (Low) - field ids are printed as raw mono text in the planner and a right id is a visible mono label, never a hover title; the docs also still claim fieldWaterBudgetView and frostGuardActiveOn are dead while both have live callers',
    );
    expect(
      await office.locator('table span.font-mono').count(),
      'no raw id in a table cell',
    ).toBe(0);
  });

  test("The amount is bounded by today's deliverable millimetres, unit-labelled and defaulted to the stage suggestion; a test names that a request above the limit is clamped with a visible explanation.", async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    await expect(action.getByRole('spinbutton', { name: /mm/i })).toBeVisible();
    test.fail(
      true,
      'gap: stage-05 - the millimetre field is a fixed 0-100 slider defaulted to 12, with no deliverable maximum, no stage-suggested default and no clamp explanation; the engine already rejects above deliverable mm and discloses a capacity/limit clamp with a notice',
    );
    await expect(action.getByText(/Apply \d+ mm instead/)).toBeVisible();
  });

  test('The irrigation dialog ends on a receipt stage with the settled litres, kWh, cents and annual limit after, and the receipt is announced as a live region.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'irrigate');
    await expect(action.getByRole('spinbutton', { name: /mm/i })).toBeVisible();
    test.fail(
      true,
      'gap: stage-11 - the dialog has no receipt stage with settled litres, kWh, cents and annual limit after, and no live region announces one; the settled engine event carries all four numbers',
    );
    await expect(action.getByText(/annual limit after/i)).toBeVisible();
  });

  test('At 360 px the dialog has no horizontal overflow, 44 px targets and axe is clean with the dialog and burst banner open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openAction(page, 'irrigate');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: stage-07 and stage-08 - no burst banner exists (the 21-day window is engine-only), the setback distances are never shown in the dialog, and the dialog buttons are shorter than the 44 px target',
    );
    await axeClean(page, { dialog: true });
    const shortTargets = await page
      .getByRole('dialog')
      .locator('button:visible')
      .evaluateAll((buttons) =>
        buttons
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(shortTargets).toEqual([]);
  });

  test('An unmeasured capacity reading says "Delivery not measured" and is never rendered as an empty bar; a test names that behaviour.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page);
    await expect(office.getByText('Capacity').first()).toBeVisible();
    test.fail(
      true,
      'gap: stage-10 - an unmeasured well delivery renders nothing at all: the card hides the gauge but also never says "Delivery not measured", even though the status projection already carries the per-field capacity and budget figures',
    );
    await expect(office.getByText(/Delivery not measured/i)).toBeVisible();
  });
});
