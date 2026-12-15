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
      'gap: the Info desk only lists installed devices and the Shop has no Sensors & Information tab - there is no monitor shop card, install flow or per-pass yield read',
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
      'gap: no yield estimate with a band is rendered - the harvest readiness card only shows a moisture estimate, and the day recap prints settled bushels over acres with no band or monitor attribution',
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
      'gap: the form cannot prevent or explain a duplicate or field-less install - the refusal only exists as a tool error code and the copy is generic probe text',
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
      'gap: no variety comparison, strip-trial card or harvest-location suggestion reads a monitor estimate - the strip-trial interval and confidence columns are dropped at the seam',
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
      'gap: no monitor is ever purchased, and the NAV breakdown has no sensor line with a counted-once note',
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
      'gap: no monitor estimate exists beside the canonical harvest record, so the separation cannot be seen',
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
      'gap: no shop or comparison surface names the device - installed devices (when any exist) are listed by raw kind and id in mono',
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
      'gap: no estimate carries a band or a confidence word, and no "no estimate yet" state is rendered',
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
      'gap: the field picker never shows an existing monitor, so a duplicate install cannot be seen or prevented',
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
      'gap: no variety comparison table exists - the static catalog potential could be mistaken for a measured estimate, and no overlap verdict is rendered',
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
      'gap: there is no monitor estimate to compare against the canonical harvest record, and nothing states the hidden yield draw is never shown',
    );
    await expect(office.getByText(/hidden yield/i).first()).toBeVisible();
  });
});
