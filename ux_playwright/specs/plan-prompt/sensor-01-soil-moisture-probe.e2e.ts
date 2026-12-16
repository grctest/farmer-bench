import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Soil-moisture probe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Irrigation card on irrigated fields with a
 * moisture gauge, the probe status and a suggested mm target; a "Buy a
 * soil-moisture probe" suggestion when moisture is unknown; a feasibility line
 * under the target.
 *
 * Analysis (Partially supported): the probe is a real catalog device that can
 * be bought from a field and it does narrow moisture noise, and the Water desk
 * publishes per-field soil water, a confidence gauge and the engine's gate
 * code, but the Shop cannot sell it, no surface reads moisture as a number ±
 * band ± word, and the engine's probe-derived millimetre advice is unreachable
 * from the dashboard.
 *
 * Results (prompt_results/entity-readiness/sensor/soil-moisture-probe):
 * partially ready (Partially functional); findings 0 high, 3 medium, 2 low -
 * SMP-01 expired probes keep improving advice, SMP-02 drift never reaches the
 * band and recalibrate_sensor is not registered, SMP-03 quantity up to 10
 * stacks identical probes. The catalog row is 24,000c, 1.5 h, 60 ac, 1,460
 * days and 0.62 noise.
 */
const prompt = loadPrompt('plan-prompt/sensor-01-soil-moisture-probe.md');

/** Open the Info desk on the sensors tab. */
async function openSensors(page: Page): Promise<Locator> {
  await openOffice(page, 'Info');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('tab', { name: /Sources & plans/ }).click();
  await expect(office.getByText('My sensors')).toBeVisible();
  return office;
}

/** Open the sensor purchase form from the tool index. */
async function openBuySensor(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await index.getByRole('textbox', { name: 'Search tools' }).fill('buy_sensor');
  await index.locator('ul button').first().click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy, install and read a probe without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSensors(page);
    await expect(
      office.getByRole('heading', { name: 'Coverage matrix' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: SMP-04 (Low) and stage-01 - the Info desk only lists installed devices and the Shop has no Sensors & Information tab: there is no probe shop card with its 24,000c price, 0.62 accuracy, 1.5 install hours, 60-acre coverage or 1,460-day lifetime, no install flow and no moisture read; expired sensors also keep consuming the 40-sensor budget forever',
    );
    await expect(office.getByText(/Soil.moisture probe/i).first()).toBeVisible();
  });

  test("The probe's accuracy is shown as an error band, not false precision.", async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openBuySensor(page);
    await expect(action.getByLabel('Sensor')).toBeVisible();
    test.fail(
      true,
      'gap: SMP-02 (Medium) and stage-03 - the purchase form names no catalog sensor with its accuracy: the 0.62 noise multiplier is never explained as an effect on the band, drift (0.02/day at Night, capped at 1) never enters the band because the published value always wins, and no registered recalibrate_sensor tool exists, so no error band is shown anywhere',
    );
    await expect(action.getByText(/error band/i)).toBeVisible();
  });

  test('A duplicate install is refused without taking cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openBuySensor(page);
    await expect(action.getByLabel('Sensor')).toBeVisible();
    test.fail(
      true,
      'gap: SMP-03 (Medium) - the form cannot prevent or explain a duplicate install: the field choice does not list an existing probe first, the refusal only exists as a tool error code (DUPLICATE_SENSOR), and one call with quantity up to 10 still stacks identical probes on one field (0.62^10 to the 0.15 floor) while only the irrigation band multiplies them',
    );
    await expect(action.getByText(/already has a .*probe/i)).toBeVisible();
  });

  test('The advice gives a mm target and names every failed feasibility gate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Irrigation planner')).toBeVisible();
    test.fail(
      true,
      'gap: stage-04 (Functional) - the planner publishes no millimetre target (it says the suggested depth is not published) even though schedule_irrigation returns advisedMm, and the saturation refusal is shown only as a code, not a named gate with an enabling action; the engine target is fieldCapacity x 0.75 capped at a 50 mm deficit',
    );
    await expect(office.getByText(/mm target/i)).toBeVisible();
  });

  test('Irrigation water and energy post once and appear in the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('No irrigation logged today.')).toBeVisible();
    test.fail(
      true,
      'gap: SMP-05 (Low) and stage-05 - no irrigation run is reconciled here; the settled water, kWh and cents line never appears in the desk or the journal, and the completion handler sets cash from the previous cash field instead of the posted ledger balance',
    );
    await expect(office.getByText(/Irrigated Field/)).toBeVisible();
  });

  test('The probe persists through the year boundary and its residual value is counted in NAV at most once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    test.fail(
      true,
      'gap: SMP-01 (Medium) - no probe is ever installed, and the NAV breakdown carries no sensor residual line with a counted-once note: the Info desk sums record fields instead of reading the published residualBySensorId, and an expired probe keeps improving advice after NAV has dropped the asset',
    );
    await expect(office.getByText(/sensor residual/i)).toBeVisible();
  });

  test('An expired or missing probe falls back to the default band and says so.', async ({
    page,
  }) => {
    await startFarm(page);
    await openSensors(page);
    test.fail(
      true,
      'gap: SMP-01 (Medium) - the desk shows no fallback band or expiry note for a missing probe, and the irrigation mirror carries no expiry at all, so an expired probe never falls back',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/default band/i)).toBeVisible();
  });

  test('No raw tool name, JSON or sensor id appears on the shop, field or advice surface; the device is named "Soil-moisture probe".', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openBuySensor(page);
    await expect(action.getByLabel('Sensor')).toBeVisible();
    test.fail(
      true,
      'gap: stage-01 - the sensor is chosen from raw catalog ids (soil_moisture_probe) and no named device card exists - the catalog name never reaches the surface, though the engine already assigns readable ids like SEN-<sensorId>-<year>-<day>-<index>',
    );
    await expect(
      action.getByText('Soil-moisture probe', { exact: true }),
    ).toBeVisible();
  });

  test('The install field is a picker that shows any existing probe; a duplicate is refused without cash taken.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openBuySensor(page);
    const field = action.getByLabel('Field');
    await expect(field).toBeVisible();
    expect(
      await field.evaluate((element) => element.tagName),
      'the field is a picker',
    ).toBe('SELECT');
    test.fail(
      true,
      'gap: SMP-03 (Medium) - the field picker lists fields only and never shows an existing probe on them, so a duplicate install cannot be seen or prevented, and the per-call duplicate guard is bypassed by quantity',
    );
    await expect(
      field.locator('option', { hasText: /probe|sensor/i }).first(),
    ).toBeVisible();
  });

  test('Moisture is always a number with a band and a word; a missing reading is stated, not zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage-03 - soil water is shown as a single number or "not published": no band and no confidence word is ever paired with it, and the field strip drops the value the tile type allows; the band is the published accuracy times each active probe, never the hidden draw',
    );
    await expect(office.getByText(/±\s*\d/).first()).toBeVisible();
  });

  test('The advice card shows the mm target, the gates and the water and energy estimate before the run is enabled.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Irrigation planner')).toBeVisible();
    test.fail(
      true,
      'gap: stage-04 - the planner row has no mm target, no gate chips and no water or energy estimate before the Irrigate button; schedule_irrigation already returns advisedMm, observedMoistureMm and confidencePct and creates a real work order through the feasibility gates',
    );
    await expect(office.getByText(/water and energy estimate/i)).toBeVisible();
  });

  test('A test names the band behaviour: the displayed band comes from the published accuracy and never from hidden moisture.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sensor confidence')).toBeVisible();
    await expect(
      office.getByText(/Sensor advice is an estimate, not truth/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: SMP-02 (Medium) - no sensor reading with its band is rendered on the desk: readBands exists but is never applied to the field moisture strip, so the band cannot be checked against the published accuracy, and drift never widens it anyway',
    );
    await expect(office.getByText(/published accuracy/i).first()).toBeVisible();
  });
});
