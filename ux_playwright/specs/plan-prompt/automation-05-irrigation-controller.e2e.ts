import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Irrigation controller - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Irrigation card in Holdings, a Field
 * moisture strip on the farm map, an Automation panel with two sub-cards, and
 * a work-order chip in the plan queue.
 *
 * Analysis (Partially supported): the controller exists (1,200,000¢ capital,
 * 90,000¢ annual maintenance, 2 kW, 0.5 h saved, 0.25 h kept, 40-acre pivot
 * gate, irrigation_timer rule), pivot uniformity is shown in the Water desk and
 * the irrigation wizard, and the timer really creates an irrigation work order
 * that appears in the Work Orders desk; but the two effects are never presented
 * as two, the threshold/amount are only generic schema fields with no current
 * moisture beside them, and the work order's "needs activation" state is a raw
 * engine sentence rather than a player step.
 *
 * Results (prompt_results/entity-readiness/automation/irrigation-controller):
 * partially functional; findings 0 critical, 1 high, 4 medium, 6 low - the
 * opt-in auto-activation binds the automation asset id as a work-order
 * `machineId`, so the scheduler pauses the order and no water is applied
 * (IC-H1); service re-bills the annual fee per wear cycle (IC-M1), labour is
 * credited for worn or unbound assets (IC-M2), schemas hide `linkedId`/
 * `assetId` (IC-M3) and outage args are rejected (IC-M4).
 */
const prompt = loadPrompt('plan-prompt/automation-05-irrigation-controller.md');

/** The rule catalogue's own words for the irrigation timer. */
const TIMER_RULE =
  'Runs the bound field irrigation when the soil-moisture trigger is met, applying the bounded millimetre amount.';

/** Open the Equipment desk, where the Automation card and Power panel live. */
async function equipment(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: /Nightly farm log/ }),
  ).toBeVisible();
  return office;
}

/** Open the Water desk, which already carries the pivot and planner readouts. */
async function water(page: Page): Promise<Locator> {
  await openOffice(page, 'Water & Energy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Pivot panel')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy, bind, set a threshold and activate a run without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(TIMER_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: no irrigation controller exists and there is no buy, bind, threshold or activate-run flow in the Guided catalog; IC-H1 (High) also breaks the auto-activation path - the order is reserved with `controller.id` as `machineId`, the scheduler cannot resolve it as a machine and pauses it in the same tick',
    );
    await expect(
      office.getByRole('region', { name: /Rule drawer/ }),
    ).toBeVisible();
  });

  test('Purchase, threshold change and run activation show a preview and confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(TIMER_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: the threshold and amount are generic set_automation schema fields with no unit, bound or default, and no purchase or activation dialog previews its effect; the engine defaults are `triggerPct ?? 40` and `amount ?? 6` mm',
    );
    await expect(
      office.getByRole('spinbutton', { name: /threshold/i }),
    ).toBeVisible();
  });

  test('The timer work order and uniformity change appear in the journal/inbox.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no timer work order or uniformity line is posted to the journal for inspection - the engine creates the order but the journal line is a raw engine sentence; IC-L7 reports `applied: true` for a merely proposed order',
    );
    await expect(turns.getByText(/uniformity/i)).toBeVisible();
  });

  test('Pivot tuning and the timer work order are shown as separate effects.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await water(page);
    // The Water desk keeps the pivot and the planner in two cards...
    await expect(office.getByText('Irrigation planner')).toBeVisible();
    test.fail(
      true,
      'gap: no screen puts the tuning line and the timer line side by side as two effects - the automation card shows one generic rule and the engine notice that they are separate is only in the log; tuning raises `pivotUniformityPct` by AUTO_IRRIGATION_UNIFORMITY_GAIN = 2 per night and feeds `pivotUniformityFactor`, while the timer proposes the `irrigate_run` order',
    );
    await expect(
      office.getByRole('region', { name: 'Pivot tuning' }),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Irrigation timer' }),
    ).toBeVisible();
  });

  test('A missing pivot is surfaced instead of silently doing nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await water(page);
    // The pivot panel is honest that none is reported...
    await expect(office.getByText('No pivot reported.')).toBeVisible();
    test.fail(
      true,
      'gap: the tuning has no no-pivot warning of its own with an Assign pivot verb - the Water desk line is unrelated to the controller, and the engine note stays in the log (AUTOMATION_NO_PIVOT has no enabling tool, IC-L6)',
    );
    await expect(
      office.getByRole('button', { name: /Assign pivot/ }),
    ).toBeVisible();
  });

  test('The threshold and amount defaults are visible and editable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(TIMER_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: the engine defaults 40% and 6 mm but the form never states them - set_automation has no curated fields, so trigger and amount are plain unbounded numbers (bounds are 0-100% and an amount cap)',
    );
    await expect(office.getByText(/40%/)).toBeVisible();
    await expect(office.getByText(/6 mm/)).toBeVisible();
  });

  test('Water unavailability blocks the run with a reason and an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await water(page);
    await expect(office.getByText('Water rights')).toBeVisible();
    test.fail(
      true,
      'gap: no run preview exists to block, and no reason plus enabling action is shown beside the timer - the water rights rows live on another desk; completion does gate on water rights, well capacity and burst before writing `zoneSoils[zoneId].waterMm`',
    );
    await expect(office.getByText(/water not available/i).first()).toBeVisible();
  });

  test('Power loss and worn condition stop the controller with a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: with no controller asset there is no stopped state and no named next action; the power gate itself is live (2 kW against backup, `power_unavailable` notice)',
    );
    await expect(office.getByText(/Check power/)).toBeVisible();
  });

  test('The 40-acre minimum and cap are enforced clearly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText('Automation', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the 40-acre gate (SCALE_NOT_MET on pivot acres) and the 20-asset cap (RECORD_CAP_EXCEEDED) appear only after a refusal; the cap header renders only once an asset exists',
    );
    await expect(office.getByText(/40 irrigated acres/)).toBeVisible();
    await expect(office.getByText(/of 20|asset cap/i)).toBeVisible();
  });

  test('Resale updates cash and NAV once.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(
      office.getByRole('heading', { name: 'Power & backup' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no controller asset exists, so no resale line, single cash update or NAV removal is shown; the engine prices resale at capital x condition and posts once, but IC-L4 leaves the bound rule pointing at the sold asset',
    );
    await expect(office.getByText(/resale/i).first()).toBeVisible();
  });

  test("The timer's threshold and amount are bounded, unit-labelled and defaulted (40%, 6 mm), and the current field moisture sits beside them.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await water(page);
    await expect(office.getByText('Irrigation planner')).toBeVisible();
    test.fail(
      true,
      'gap: the timer inputs carry no bounds, units or defaults, and no current soil moisture is shown beside them - soil water lives only in the Water planner table; the engine compares `(1 - waterStress(field.soil)) * 100` to the threshold',
    );
    await expect(office.getByText(/below 40%/)).toBeVisible();
    await expect(office.getByText(/apply 6 mm/)).toBeVisible();
  });

  test('The work order reads in player words ("Waiting to activate"), never the raw `needs_activation` status code.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: /Nightly farm log/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the only "needs activation" text is the engine sentence needs_activation: WO-... is proposed; call activate_work_order, printed in the day recap; the Work Orders desk groups by the raw status word, and no Activate button sits where the order is read (only the farm-desk needs-you row)',
    );
    await expect(page.getByText('Waiting to activate')).toBeVisible();
  });

  test('The run preview states millimetres, field, water volume and availability before activation, and the receipt reports what was applied.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(TIMER_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: no run preview exists - millimetres, field, implied water volume and availability are never shown before activation, and no receipt reports what was applied; IC-H1 means an auto-activated run reports success while paused and never applies water',
    );
    await expect(page.getByText(/about \d+ water units/)).toBeVisible();
  });

  test('Pivot tuning and the timer each have their own line, so no message claims a merged "irrigation improved".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(TIMER_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: there is no tuning line and no timer line, so the separation the engine notice states is invisible to the player',
    );
    await expect(office.getByText(/Uniformity/)).toBeVisible();
    await expect(office.getByText(/work order/i).first()).toBeVisible();
  });

  test('At 360 px the sub-cards and dialogs do not overflow horizontally, and axe is clean with the timer dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await equipment(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no timer dialog with sub-cards to open, so its 360 px layout and axe result cannot be checked',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog').getByRole('region', { name: 'Irrigation timer' }),
    ).toBeVisible();
  });
});
