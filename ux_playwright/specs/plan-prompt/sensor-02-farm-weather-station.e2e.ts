import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Farm weather station - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Weather card in the header/plan queue with
 * a "station-backed" chip and the forecast confidence; work-window chips for
 * spray / bale / irrigate; a "Buy a weather station" suggestion when forecasts
 * are default-quality.
 *
 * Analysis (Partially supported): the weather strip already shows a
 * temperature band, seeded-estimate labels and today's spray/harvest/outdoor
 * windows, and the Info desk has a forecast-skill audit, but no surface is
 * station-backed, the Shop cannot sell a station, and the work-window reasons,
 * enabling actions and any future-day verdict are dropped before the player
 * sees them.
 *
 * Results (prompt_results/entity-readiness/sensor/farm-weather-station):
 * partially ready (Partially functional); findings 0 high, 2 medium, 2 low -
 * WST-01 an optional field id silently demotes the farm-wide station, WST-02
 * drift never reaches the band and recalibrate_sensor is not registered,
 * WST-03 an expired station still narrows irrigation advice. The catalog row
 * is 65,000c, 4 h, farm-wide, 3,650 days and 0.5 noise.
 */
const prompt = loadPrompt('plan-prompt/sensor-02-farm-weather-station.md');

/** The Guided Farm weather surface shown on the home tray. */
function weatherStrip(page: Page): Locator {
  return page.locator('[aria-label="Weather strip"]');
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
  test('A student can buy and install a farm-wide station without picking a field, and without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openBuySensor(page);
    await expect(action.getByLabel('Sensor')).toBeVisible();
    test.fail(
      true,
      'gap: WST-01 (Medium) - the purchase form has no catalog card to choose the station from and always renders a field picker, even for a farm-wide device (65,000c, 4 h, 3,650 days, 0.5 noise); the Shop has no Sensors & Information tab, and supplying a field id silently demotes the station so no farm-wide consumer counts it',
    );
    await action.getByLabel('Sensor').fill('farm_weather_station');
    await expect(action.getByLabel('Field')).toBeHidden();
  });

  test('The tightened error band and station-backed label appear on affected reads.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(weatherStrip(page)).toBeVisible();
    test.fail(
      true,
      'gap: WST-02 (Medium) and WST-03 (Low) - no station exists and no read carries a station-backed label or a tightened band: WeatherView has no station or confidence field, the published 0.5 multiplier is never shown, drift accrued at Night never reaches the band, and an expired station still narrows irrigation advice because the sensing mirror carries no expiry',
    );
    await expect(page.getByText(/station-backed/i).first()).toBeVisible();
  });

  test('At least one real decision (work window, timing or audit) visibly changes.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(weatherStrip(page)).toBeVisible();
    await expect(
      page.getByText(/Today only - the engine publishes no future-day verdict|Work-window verdicts not published/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage-04 (Decision reach: Functional) - the work-window chips are today-only (spray, harvest, outdoor) with no bale or irrigate flag and no next good window, and no decision is shown as changed by a station; the band does feed forecast confidence, imagery noise and advice noise in the engine',
    );
    await expect(page.getByText(/next good window/i).first()).toBeVisible();
  });

  test('A duplicate purchase is refused without taking cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openBuySensor(page);
    await expect(action.getByLabel('Sensor')).toBeVisible();
    test.fail(
      true,
      'gap: WST-01 (Medium) and stage-02 - the purchase form cannot prevent or explain a duplicate station: the refusal only exists as a tool error code (DUPLICATE_SENSOR), the copy is written for a field probe ("One probe per field"), and the quantity loophole installs copies in one call',
    );
    await expect(page.getByText(/One covers the whole farm/i)).toBeVisible();
  });

  test('The station persists through the year boundary and is counted once in NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    test.fail(
      true,
      'gap: WST-04 (Low) - no station is ever installed, and the NAV breakdown has no sensor line with a counted-once note: the residual is summed in the Info desk instead, and its readout reports the full catalog cost even for expired stations that NAV carries at zero',
    );
    await expect(office.getByText(/weather station/i).first()).toBeVisible();
  });

  test('The forecast never exposes hidden weather truth.', async ({ page }) => {
    await startFarm(page);
    await expect(weatherStrip(page)).toBeVisible();
    await expect(page.getByText('estimate · seeded')).toBeVisible();
    await expect(
      page.getByText(/treat them as estimates/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage-03 - the 80% band is only a hover title, never text, and no station-backed band exists that could be checked against hidden truth; the band reads only the published accuracy, never the hidden weather draw',
    );
    await expect(page.getByText(/80%/).first()).toBeVisible();
  });

  test('No raw tool name, JSON or station id appears on the shop or weather surface; the device is named "Farm weather station".', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(weatherStrip(page)).toBeVisible();
    test.fail(
      true,
      'gap: stage-01 - the weather surface never names the device in words, and the only purchase surface is a raw tool form with catalog ids (farm_weather_station), though the catalog row itself is the authority for price, hours, coverage, lifetime and noise',
    );
    await expect(page.getByText(/Farm weather station/i).first()).toBeVisible();
  });

  test('The station is farm-wide with no field picker, and a duplicate purchase is refused without cash taken.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openBuySensor(page);
    await expect(action.getByLabel('Sensor')).toBeVisible();
    test.fail(
      true,
      'gap: WST-01 (Medium) - the field picker stays visible for a farm-wide device and the duplicate refusal is never rendered; passing the field id silently narrows the station to it',
    );
    await action.getByLabel('Sensor').fill('farm_weather_station');
    await expect(action.getByLabel('Field')).toBeHidden();
    await expect(page.getByText(/One covers the whole farm/i)).toBeVisible();
  });

  test('Every forecast value carries a unit and a band; a missing value is "not published", not zero.', async ({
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
      'gap: stage-03 and stage-05 - the missing band is abbreviated to "band n/p" in the day cells and the strip publishes no wind value at all, so not every forecast value has a unit and a band; rain bands are on the wire but not rendered',
    );
    await expect(page.getByText(/wind \d+ (km\/h|m\/s)/).first()).toBeVisible();
  });

  test('The work-window flag shows its reason and the next good window before an operation is planned.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(weatherStrip(page)).toBeVisible();
    test.fail(
      true,
      'gap: stage-04 - the work-window chips show a verdict but no reason detail and no next good window: the engine produces reasons, codes and enablingTool but the projection keeps only status and code',
    );
    await expect(page.getByText(/next good window/i).first()).toBeVisible();
  });

  test('A test names the honesty behaviour: the station narrows the published band and never exposes the hidden weather draw.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(weatherStrip(page)).toBeVisible();
    await expect(page.getByText('estimate · seeded')).toBeVisible();
    test.fail(
      true,
      'gap: WST-02 (Medium) - no station exists to narrow the band, nothing on the surface draws the line at the published band instead of the hidden draw, and the drift that should widen it is never read',
    );
    await expect(page.getByText(/hidden weather/i).first()).toBeVisible();
  });
});
