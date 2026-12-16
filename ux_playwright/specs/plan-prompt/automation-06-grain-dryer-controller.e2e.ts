import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Grain dryer controller - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Grain-handling card in Holdings, a Dryer
 * batch planner in the action catalog, and a wet-grain alert on the storage
 * card.
 *
 * Analysis (Partially supported): the dryer asset and its controller exist
 * (900,000¢ capital, 70,000¢ annual maintenance, 8 kW, 0.5 h saved, 0.25 h kept,
 * 60-acre gate, overnight_work_continuation rule), the Equipment desk shows the
 * dryer's throughput, fuel rate, condition and fuel on hand, and a "Dry stored
 * grain" catalog action exposes a target-moisture field; but there is no batch
 * planner, no moisture gauge with the 15% target or wet band, no bushels cap or
 * air-temperature control on screen, and the desk itself says the batch queue
 * is not persisted - so the overnight drying story has no surface of its own.
 *
 * Results (prompt_results/entity-readiness/automation/grain-dryer-controller):
 * partially functional; findings 0 critical, 0 high, 5 medium, 6 low - each wet
 * lot is planned against the full dryer capacity so a multi-lot Night can
 * accept N x MAX_DRYER_BUSHELS_PER_CALL (GD-M1); service re-bills the annual fee
 * per wear cycle (GD-M2), labour is credited for worn or unbound assets
 * (GD-M3), schemas hide `linkedId`/`assetId` (GD-M4) and outage args are
 * rejected (GD-M5).
 */
const prompt = loadPrompt('plan-prompt/automation-06-grain-dryer-controller.md');

/** The rule catalogue's own words for the rule the dryer runs under. */
const NIGHT_WORK_RULE =
  'Keeps a bound work order running through the Night for the bounded number of hours.';

/** Open the Equipment desk, where the Automation card and Power panel live. */
async function equipment(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: /Nightly farm log/ }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy, bind and dry a lot without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no dryer batch planner exists and the controller has no guided buy or bind flow - buy_automation has no catalog chore; the desk itself says the batch queue is not persisted, so only the asset is shown',
    );
    await expect(
      office.getByRole('region', { name: /Batch planner/ }),
    ).toBeVisible();
  });

  test('Drying shows a preview of bushels, moisture change and cost, and requires confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(NIGHT_WORK_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: the manual Dry stored grain form carries only action, structure, lot and target moisture - bushels, moisture change, fuel gallons and delivery cost are never previewed together; the engine also accepts availableHours and applies the per-call cap, heat-damage plan and moisture bands',
    );
    await expect(office.getByText(/bushels/i).first()).toBeVisible();
    await expect(office.getByText(/gallons/i).first()).toBeVisible();
  });

  test("The result appears in the journal/inbox and the lot's moisture updates.", async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no drying result with moisture before -> after is posted to the journal, and the lot moisture update is not shown as a receipt; the nightly notice is one engine sentence with the cap and metered fuel, not a per-lot outcome',
    );
    await expect(turns.getByText(/moisture/i)).toBeVisible();
  });

  test('The 15% target is visible on the gauge.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(NIGHT_WORK_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: there is no moisture gauge, so the 15% target is not drawn - the target exists only as a form input bound (min 8, max 25, default 15) and AUTO_DRYER_TARGET_MOISTURE_PCT = 15 in the engine',
    );
    await expect(
      office.getByRole('progressbar', { name: /moisture/i }),
    ).toBeVisible();
    await expect(office.getByText(/15% target/)).toBeVisible();
  });

  test('The per-call bushel cap is enforced and explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(NIGHT_WORK_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: the per-call bushel cap is engine-only - no planner shows it, and the manual form has no bushels field at all; GD-M1 (Medium) also plans every wet lot against the full capacity, so the aggregate can exceed MAX_DRYER_BUSHELS_PER_CALL N-fold',
    );
    await expect(office.getByText(/per-call maximum/i)).toBeVisible();
  });

  test('The temperature safety limit is enforced with an explanation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(NIGHT_WORK_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: airTemperatureC is projected but never rendered, and the maximum safe drying temperature (MAX_DRYING_AIR_TEMP_C) is not shown anywhere; heat damage is capped in the engine only',
    );
    await expect(
      office.getByRole('spinbutton', { name: /air temperature/i }),
    ).toBeVisible();
  });

  test('Fuel and delivery costs come from published values, never invented rates.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(NIGHT_WORK_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: no fuel gallons or delivery cost line is shown, so the published values are never used and no estimate is labelled; the engine prices fuel through `dryerBatchFuelGallons` and `fuelDeliveryCostCents`, so a UI estimate must derive from those and never invent a per-point fee',
    );
    await expect(office.getByText(/delivery cost/i)).toBeVisible();
  });

  test('Power loss and worn condition stop drying with a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the dryer block shows a bare condition percentage and an out-of-service warning, but no stopped state with a named next action for power or wear; the 8 kW power gate itself is live (`power_unavailable` notice)',
    );
    await expect(office.getByText(/Check power/)).toBeVisible();
  });

  test('Wet grain that is left undried is warned about before spoilage.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The storage desk does show wet-lot moisture and wet hours...
    await expect(office.getByText(/Products: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the wet-lot table is not an alert - it names no lot in a warning, does not pre-select it in the dryer form, and never says spoilage or mycotoxin; the wet-holding clock and mycotoxin/heat-damage paths are engine truth',
    );
    await expect(office.getByText(/mycotoxin|spoilage/i).first()).toBeVisible();
  });

  test('Resale updates cash and NAV once.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no dryer controller asset exists to resell, so no resale line, single cash update or NAV removal is shown; the engine prices resale at capital x condition and posts once, but GD-L5 leaves the bound rule pointing at the sold asset',
    );
    await expect(office.getByText(/resale/i).first()).toBeVisible();
  });

  test("The planner's bushels field is capped at the per-call maximum and the air temperature at the dryer's limit, both unit-labelled, and the 15% target is visible on the gauge.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(NIGHT_WORK_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: no planner exists with capped, unit-labelled bushels and air-temperature fields, and the 15% target is not on a gauge; the bounds are MAX_DRYER_BUSHELS_PER_CALL and MAX_DRYING_AIR_TEMP_C from the engine',
    );
    await expect(office.getByText(/bu max|bushels max/i)).toBeVisible();
    await expect(office.getByText(/°C/)).toBeVisible();
  });

  test('The preview shows moisture before and after, bushels, fuel gallons and delivery cost, with every derived figure marked as an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(NIGHT_WORK_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: the generic preview ticket shows no moisture before -> after, bushels, gallons or delivery cost, and nothing is marked "(estimate)"; GD-L1 can also fall back to a provisional capacity/fuel rate without saying so',
    );
    await expect(office.getByText(/\(estimate\)/).first()).toBeVisible();
  });

  test('The receipt reports the settled moisture, gallons and cost, and a rejected batch leaves the lot unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(NIGHT_WORK_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: the generic receipt prints money lines only - settled moisture, gallons and storage location are missing, and a rejected batch is not shown leaving the lot unchanged; the Night itself is idempotent through a batch-derived once key',
    );
    await expect(office.getByText(/settled moisture/i)).toBeVisible();
  });

  test('A lot with a missing moisture reading is shown as "not available", never as dry or 0%.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Products: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the dryer form and lot rows have no "not available" state for a missing moisture reading - an absent value can read as dry; the wet-grain warning must stay until a real reading exists',
    );
    await expect(office.getByText(/moisture not available/i)).toBeVisible();
  });

  test('At 360 px the planner does not overflow horizontally, and axe is clean with it open.', async ({
    page,
  }) => {
    await startFarm(page);
    await equipment(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no planner to open, so its 360 px layout and axe result cannot be checked',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog').getByRole('region', { name: /Batch planner/ }),
    ).toBeVisible();
  });
});
