import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Rain gauge - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Field sensors strip on field detail with a
 * rain-gauge chip and recent rainfall; a scouting card that shows "local gauge"
 * versus "farm estimate"; a Shop suggestion before the first scouting visit.
 *
 * Analysis (Partially supported): the gauge is a real catalog device that
 * already tightens scouting noise and appears as a sensor chip in the Field and
 * Info desks, but no surface names it, shows a field-local rainfall number or
 * explains what it is not - and the engine files it as a moisture sensor, which
 * contradicts the card's honesty promise.
 *
 * Results (prompt_results/entity-readiness/sensor/rain-gauge): partially ready
 * (Partially functional); findings 0 high, 5 medium, 5 low - RG-01 moisture
 * scope has three disagreeing authorities, RG-04 quantity > 1 bypasses the
 * duplicate guard, RG-06 the two public sensor catalogs disagree on price. The
 * catalog row is 18,000c, 1 owner-hour, 80 acres, 1,825 days and 0.72 noise.
 */
const prompt = loadPrompt('plan-prompt/sensor-03-rain-gauge.md');

/** The Guided Farm weather surface shown on the home tray. */
function weatherStrip(page: Page): Locator {
  return page.locator('[aria-label="Weather strip"]');
}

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
  test('A student can buy, install and use a gauge without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSensors(page);
    await expect(
      office.getByRole('heading', { name: 'Coverage matrix' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: RG-06 (Medium) - the Info desk only lists installed devices and the Shop has no Sensors & Information tab: there is no gauge card (18,000c, 1 owner-hour, 80 acres, 1,825 days, 0.72 noise) to buy, no install step and no scouting read to use it on; the bundled public catalog also omits rain_gauge and prices the other devices differently from the debited authority',
    );
    await expect(office.getByText(/rain gauge/i).first()).toBeVisible();
  });

  test("The gauge's scope is explicit: scouting covered, moisture and forecast not covered.", async ({
    page,
  }) => {
    await startFarm(page);
    await openSensors(page);
    test.fail(
      true,
      'gap: RG-01 (Medium) - the coverage matrix is only a kind list per field: no scope explainer says the gauge covers pest, weed and stand scouting but not soil moisture or the forecast, and no link points to the probe or station; three authorities disagree on whether the gauge helps moisture (focus map includes field_sensor, scout_field_visit excludes it, irrigation advice counts it via the soil_moisture alias)',
    );
    await expect(page.getByText(/does not cover/i).first()).toBeVisible();
  });

  test('A duplicate or unbound install is refused without taking cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openBuySensor(page);
    await expect(action.getByLabel('Sensor')).toBeVisible();
    test.fail(
      true,
      'gap: RG-04 (Medium) - the form cannot prevent or explain a duplicate or field-less install: the field choice lists no existing gauge first, the refusal only exists as a tool error code (DUPLICATE_SENSOR), and quantity > 1 bypasses the guard because it is checked once before the install loop',
    );
    await expect(page.getByText(/already has a rain gauge/i)).toBeVisible();
  });

  test('A reading visibly improves at least one scouting or intervention decision.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(weatherStrip(page)).toBeVisible();
    test.fail(
      true,
      'gap: RG-02 (Medium) and stage-04 - no gauge reading exists, and the scouting read shows neither a local-gauge source nor a before/after band: the scouting noise effect is real (errorBand from the published multiplier, feeding pest economics) but invisible, and get_sensors advertises a per-focus multiplier it never returns',
    );
    await expect(page.getByText(/source: rain gauge on this field/i).first()).toBeVisible();
  });

  test('The purchase posts once, persists through the year boundary, and is counted once in NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    test.fail(
      true,
      'gap: RG-03 (Medium) and RG-10 (Low) - no gauge is ever purchased, and the NAV breakdown has no sensor line with a counted-once note: the Info desk sums record fields instead of the published residual map, expired records permanently consume the 40-slot cap, and forced-liquidation NAV carries the device at half its cost',
    );
    await expect(office.getByText(/rain gauge/i).first()).toBeVisible();
  });

  test('The gauge never publishes hidden field truth.', async ({ page }) => {
    await startFarm(page);
    await expect(weatherStrip(page)).toBeVisible();
    await expect(
      page.getByText(/treat them as estimates/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage-03 - no gauge read exists, and nothing on the surface shows that a gauge read is a band rather than the hidden rainfall draw; the band arithmetic already derives the error band from the published multiplier, never the realized draw',
    );
    await expect(page.getByText(/hidden field truth/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or sensor id appears on the shop, field or scouting surface; the device is named "Rain gauge".', async ({
    page,
  }) => {
    await startFarm(page);
    await openSensors(page);
    test.fail(
      true,
      'gap: RG-05 (Low) - no shop or scouting surface names the device: installed devices (when any exist) are listed by raw kind and record id in mono, and the handler aliases sensor/sensor_id are rejected at the boundary even though the handler reads them',
    );
    await expect(page.getByText(/Tipping-bucket rain gauge/i).first()).toBeVisible();
  });

  test('The install field is a picker that shows any existing gauge; a duplicate or unbound install is refused without cash taken.', async ({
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
      'gap: RG-04 (Medium) - the field picker lists fields only and never shows an existing gauge on them, so a duplicate install cannot be seen or prevented, and quantity bypasses the guard',
    );
    await expect(
      field.locator('option', { hasText: /gauge|sensor/i }).first(),
    ).toBeVisible();
  });

  test('Rainfall is a number with a band, a unit and a field-local label; a missing value is not 0 mm.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(weatherStrip(page)).toBeVisible();
    await expect(page.getByText(/mm$/).first()).toBeVisible();
    await expect(
      page.getByText(/days without a band have uncertainty not published/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: RG-01 (Medium) - no rain read carries the field-local label (the strip is farm-wide with no band) and no gauge band is rendered; the installed record carries no reading at all',
    );
    await expect(page.getByText(/field-local/i).first()).toBeVisible();
  });

  test('The scouting card shows the before/after band and its source before the visit is planned.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(weatherStrip(page)).toBeVisible();
    test.fail(
      true,
      'gap: RG-02 (Medium) - no scouting card with a before/after band or a source label is rendered; the tool returns sensorMultiplier and subscriptionMultiplier but the surface never shows the band it paid for',
    );
    await expect(
      page.getByText(/source: (rain gauge|farm estimate)/i).first(),
    ).toBeVisible();
  });

  test('A test names the scope behaviour: the gauge never renders a moisture or forecast number and points to the probe or station instead.', async ({
    page,
  }) => {
    await startFarm(page);
    await openSensors(page);
    test.fail(
      true,
      'gap: RG-01 (Medium) - the gauge is actually filed as a soil_moisture sensor in the engine mapping and is counted by irrigation advice, while scout_field_visit excludes it, and there is no coverage explainer or wrong-device message pointing from a rain gauge to the soil probe or the weather station',
    );
    await expect(page.getByText(/not a moisture probe/i).first()).toBeVisible();
  });
});
