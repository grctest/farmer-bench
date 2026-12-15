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
      'gap: no dryer batch planner exists and the controller has no guided buy or bind flow - buy_automation has no catalog chore',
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
      'gap: the manual Dry stored grain form carries only action, structure, lot and target moisture - bushels, moisture change, fuel gallons and delivery cost are never previewed together',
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
      'gap: no drying result with moisture before -> after is posted to the journal, and the lot moisture update is not shown as a receipt',
    );
    await expect(turns.getByText(/moisture/i)).toBeVisible();
  });

  test('The 15% target is visible on the gauge.', async ({ page }) => {
    await startFarm(page);
    const office = await equipment(page);
    await expect(office.getByText(NIGHT_WORK_RULE)).toBeVisible();
    test.fail(
      true,
      'gap: there is no moisture gauge, so the 15% target is not drawn - the target exists only as a form input bound (min 8, max 25, default 15)',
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
      'gap: the per-call bushel cap is engine-only - no planner shows it, and the manual form has no bushels field at all',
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
      'gap: airTemperatureC is projected but never rendered, and the maximum safe drying temperature is not shown anywhere',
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
      'gap: no fuel gallons or delivery cost line is shown, so the published values are never used and no estimate is labelled',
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
      'gap: the dryer block shows a bare condition percentage and an out-of-service warning, but no stopped state with a named next action for power or wear',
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
      'gap: the wet-lot table is not an alert - it names no lot in a warning, does not pre-select it in the dryer form, and never says spoilage or mycotoxin',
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
      'gap: no dryer controller asset exists to resell, so no resale line, single cash update or NAV removal is shown',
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
      'gap: no planner exists with capped, unit-labelled bushels and air-temperature fields, and the 15% target is not on a gauge',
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
      'gap: the generic preview ticket shows no moisture before -> after, bushels, gallons or delivery cost, and nothing is marked "(estimate)"',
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
      'gap: the generic receipt prints money lines only - settled moisture, gallons and storage location are missing, and a rejected batch is not shown leaving the lot unchanged',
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
      'gap: the dryer form and lot rows have no "not available" state for a missing moisture reading - an absent value can read as dry.',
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
