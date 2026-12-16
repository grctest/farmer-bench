import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Yield monitor - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Field sensors strip with the monitor chip;
 * a per-pass yield card after harvest; a variety comparison table; a
 * strip-trial result card with confidence labels; a harvest-location
 * suggestion.
 *
 * Analysis (Partially supported): the monitor is buyable, field-bound and
 * listed, harvest lots and a variety catalog reach the Crop desk, and a
 * strip-trial table exists, but no surface turns a pass into a yield estimate
 * with a band, the trial table's interval and confidence columns never fill
 * because the engine estimate is dropped at the seam, and the device's only
 * live effect is on pest-scouting noise.
 *
 * Results (prompt_results/entity-readiness/sensor/yield-monitor): partially
 * ready (Partially functional); findings 1 high, 4 medium, 5 low - YM-01 the
 * advertised per-pass yield observations do not exist, YM-03 quantity > 1
 * bypasses the duplicate guard, YM-05 the bundled catalog disagrees on price
 * and scope. The catalog row is 42,000c, 2 owner-hours, 120 acres, 3,650 days
 * and 0.6 noise.
 */
const prompt = loadPrompt('plan-prompt/sensor-04-yield-monitor.md');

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
  test('A student can buy, install and read a monitor without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openSensors(page);
    await expect(
      office.getByRole('heading', { name: 'Coverage matrix' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: YM-05 (Medium) and YM-01 (High) - the Info desk only lists installed devices and the Shop has no Sensors & Information tab: there is no monitor shop card (42,000c, 2 owner-hours, 120 acres, 3,650 days, 0.6 noise), no install flow and no per-pass yield read; the bundled catalog prices the same device at 220,000c with farm-wide coverage',
    );
    await expect(office.getByText(/yield monitor/i).first()).toBeVisible();
  });

  test('Yield is always an estimate with a band; hidden truth is never shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: YM-01 (High) - no yield estimate with a band is rendered: the harvest readiness card only shows a moisture estimate, and the day recap prints settled bushels over acres with no band or monitor attribution; harvest code never reads sensors, so no per-pass observation exists at all',
    );
    await expect(office.getByText(/yield estimate/i).first()).toBeVisible();
  });

  test('A duplicate or unbound install is refused without taking cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openBuySensor(page);
    await expect(action.getByLabel('Sensor')).toBeVisible();
    test.fail(
      true,
      'gap: YM-03 (Medium) - the form cannot prevent or explain a duplicate or field-less install: the refusal only exists as a tool error code (DUPLICATE_SENSOR), the copy is generic probe text, and quantity > 1 installs copies because the guard runs once before the loop',
    );
    await expect(page.getByText(/already has a yield monitor/i)).toBeVisible();
  });

  test('The estimate changes a real variety, strip-trial or harvest decision.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: YM-01 (High) and stage-04 - no variety comparison, strip-trial card or harvest-location suggestion reads a monitor estimate: the strip-trial interval and confidence columns are dropped at the seam (toStripTrialState zeroes seasonsObserved), and the only live monitor effect is trial-plot and scouting noise, never per-pass yield',
    );
    await expect(office.getByText(/bands overlap/i).first()).toBeVisible();
  });

  test('The purchase posts once, persists through the year boundary and is counted once in NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV breakdown')).toBeVisible();
    test.fail(
      true,
      'gap: YM-04 (Medium) and YM-10 (Low) - no monitor is ever purchased, and the NAV breakdown has no sensor line with a counted-once note; expired records permanently consume the 40-slot cap, and the forced-liquidation basis halves the carried value',
    );
    await expect(office.getByText(/yield monitor/i).first()).toBeVisible();
  });

  test('The canonical yield record is unaffected by the device.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage-05 - no monitor estimate exists beside the canonical harvest record, so the separation cannot be seen; the harvest path reads no sensors, so the canonical yield is untouched by construction but also never paired with an estimate',
    );
    await expect(
      office.getByText(/monitor-backed estimate/i).first(),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or sensor id appears on the shop, harvest or comparison surface; the device is named "Yield monitor".', async ({
    page,
  }) => {
    await startFarm(page);
    await openSensors(page);
    test.fail(
      true,
      'gap: YM-06 (Low) - no shop or comparison surface names the device: installed devices (when any exist) are listed by raw kind and id in mono, and the handler aliases sensor/sensor_id are rejected at the boundary',
    );
    await expect(page.getByText(/Yield monitor/i).first()).toBeVisible();
  });

  test('Every estimate is a number with a band and a confidence word; a missing estimate is stated, not zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: YM-09 (Low) and stage-03 - no estimate carries a band or a confidence word, and no "no estimate yet" state is rendered; the residual fallback would even price this monitor as the 18,000c rain gauge',
    );
    await expect(office.getByText(/no estimate yet/i).first()).toBeVisible();
  });

  test('The install field is a picker; a duplicate install is refused without cash taken.', async ({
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
      'gap: YM-03 (Medium) - the field picker never shows an existing monitor, so a duplicate install cannot be seen or prevented, and quantity bypasses the guard',
    );
    await expect(
      field.locator('option', { hasText: /monitor|sensor/i }).first(),
    ).toBeVisible();
  });

  test('The variety verdict is plain text and never implies a winner when bands overlap.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: YM-02 (Medium) - no variety comparison table exists: the static catalog potential could be mistaken for a measured estimate, no overlap verdict is rendered, and the moisture-focus authorities disagree about what the monitor kind covers',
    );
    await expect(office.getByText(/no clear difference/i).first()).toBeVisible();
  });

  test('A test names the honesty behaviour: the monitor never renders the hidden yield draw and the canonical harvest record is unchanged by it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: YM-01 (High) - there is no monitor estimate to compare against the canonical harvest record, and nothing states the hidden yield draw is never shown; the strip-trial estimate is already honest (noisy means and an 80% interval, never trueYieldA/B), but no per-pass read exists',
    );
    await expect(office.getByText(/hidden yield/i).first()).toBeVisible();
  });
});
