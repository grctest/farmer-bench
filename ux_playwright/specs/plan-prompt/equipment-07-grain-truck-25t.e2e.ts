import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Grain truck + trailer (25 short tons) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Haul card on full grain lots, a Truck card
 * in Holdings, and a Compliance chip on the haul dialog.
 *
 * Analysis (Partially supported): the haul chain exists end to end (Haul &
 * settle wizard, destination board, elevator queue, settlement estimate, haul
 * tool with engine-side GVW/axle/frost/CDL checks), but the load dialog never
 * previews any of those legal limits, so the player learns about an overweight
 * or out-of-exemption load only from a refusal, and the shop card hides the
 * truck's 25-ton payload.
 */
const prompt = loadPrompt('plan-prompt/equipment-07-grain-truck-25t.md');

async function openTool(page: Page, label: string) {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await index.getByRole('textbox', { name: 'Search tools' }).fill(label);
  await index.locator('ul button').first().click();
  const action = page.getByRole('dialog').first();
  await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can complete a legal haul from bin to elevator without reading JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const haul = await openTool(page, 'Haul a load');
    // The haul form is real: lot, machine, destination and quantity.
    await expect(haul.getByLabel('Lot')).toBeVisible();
    await expect(haul.getByLabel('Machine')).toBeVisible();
    await expect(haul.getByLabel('Destination')).toBeVisible();
    await expect(haul.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no legal haul can be completed from the starting farm - there is no loaded grain lot and no dispatch flow with a ticket',
    );
    await expect(haul.getByText(/legal load/i)).toBeVisible();
  });

  test('Payload, GVW and axle weights are previewed and enforced before dispatch.', async ({
    page,
  }) => {
    await startFarm(page);
    const haul = await openTool(page, 'Haul a load');
    await expect(haul.getByLabel('Quantity')).toBeVisible();
    test.fail(
      true,
      'gap: the load dialog previews no payload, GVW or axle weights - the 80,000 lb GVW, frost axle limit and exemption are enforced only server-side and learned through a refusal code',
    );
    await expect(haul.getByText(/GVW|axle/i).first()).toBeVisible();
  });

  test('The frost restriction and CDL exemption are explained where they apply.', async ({
    page,
  }) => {
    await startFarm(page);
    const haul = await openTool(page, 'Haul a load');
    await expect(haul.getByLabel('Destination')).toBeVisible();
    test.fail(
      true,
      'gap: the haul form explains neither the spring frost axle limit (months 2-4) nor the 150-mile CDL farm exemption, so a February load looks identical to a June load',
    );
    await expect(
      haul.getByText(/frost restriction|CDL exemption/i).first(),
    ).toBeVisible();
  });

  test('Queue wait is visible and has an alternative.', async ({ page }) => {
    await startFarm(page);
    const haul = await openTool(page, 'Haul a load');
    await expect(haul.getByLabel('Destination')).toBeVisible();
    test.fail(
      true,
      'gap: the queue estimate is absent from the load dialog, and when the elevator projection is missing the whole queue section disappears, which can read as no wait',
    );
    await expect(haul.getByText(/queue|wait estimate/i).first()).toBeVisible();
  });

  test('The settlement ticket shows grade, moisture, freight and net.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Settlement');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided haul & settle' }).click();
    // The haul wizard and its destination board are real.
    await expect(page.getByText('Haul & settle').first()).toBeVisible();
    const board = page.getByRole('region', { name: 'Settlement destinations' });
    await expect(board.getByRole('heading', { name: 'Destinations' })).toBeVisible();
    await expect(board.getByRole('button', { name: 'Rank buyers' })).toBeVisible();
    test.fail(
      true,
      'gap: the estimate before dispatch and the generic settlement after are the only tickets - no haul ticket stage shows gross, grade, moisture, dockage, freight and net together',
    );
    await expect(page.getByText(/dispatch receipt|haul ticket/i).first()).toBeVisible();
  });

  test('A rejected haul leaves grain and cash untouched.', async ({ page }) => {
    await startFarm(page);
    const haul = await openTool(page, 'Haul a load');
    await expect(haul.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no over-limit rejection on the haul form, so the untouched-grain promise is untested and unexplained',
    );
    await expect(haul.getByText(/reduce load|overweight/i).first()).toBeVisible();
  });

  test('Truck state persists across save and year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: there is no year-boundary review that re-reads the truck, so persistence across a save and a year cannot be shown in the UI',
    );
    await expect(
      page.getByText(/year-end (NAV )?review|season recap/i).first(),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or buyer id appears on the load dialog; buyers are named pickers.', async ({
    page,
  }) => {
    await startFarm(page);
    const haul = await openTool(page, 'Haul a load');
    // Destination is a free-text box today, not a buyer picker.
    await expect(haul.getByLabel('Destination')).toHaveJSProperty('tagName', 'INPUT');
    test.fail(
      true,
      'gap: Destination is a free-text input, not a named buyer picker, and the machine picker prints raw ids like grain_truck_25t',
    );
    await expect(haul.getByRole('combobox', { name: 'Destination' })).toBeVisible();
  });

  test('Bushels are whole, bounded and defaulted to the legal maximum; every bar carries its number and unit (bu, tons, lb, mi).', async ({
    page,
  }) => {
    await startFarm(page);
    const haul = await openTool(page, 'Haul a load');
    const quantity = haul.getByRole('spinbutton', { name: 'Quantity' });
    await expect(quantity).toBeVisible();
    test.fail(
      true,
      'gap: the quantity field is a raw number with no legal maximum, no default and no unit, and there are no weight bars with bu/ton/lb/mi numbers',
    );
    await expect(quantity).toHaveAttribute('max', /[1-9]/);
    await expect(quantity).not.toHaveValue('');
  });

  test('Fuel, queue wait and fees are shown before Dispatch, with estimates labelled.', async ({
    page,
  }) => {
    await startFarm(page);
    const haul = await openTool(page, 'Haul a load');
    await expect(haul.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the review shows no distance, fuel estimate, queue wait estimate or freight/fee line',
    );
    await expect(haul.getByText(/fuel/i).first()).toBeVisible();
  });

  test('An unknown queue wait never renders as zero.', async ({ page }) => {
    await startFarm(page);
    const haul = await openTool(page, 'Haul a load');
    test.fail(
      true,
      'gap: no queue estimate is rendered at all, so "wait unknown" versus zero is never distinguished',
    );
    await expect(haul.getByText(/wait unknown/i).first()).toBeVisible();
  });

  test('Dispatch ends in the haul-ticket receipt with a haul-another action.', async ({
    page,
  }) => {
    await startFarm(page);
    const haul = await openTool(page, 'Haul a load');
    await expect(haul.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no haul-ticket receipt stage and no haul-another action',
    );
    await expect(haul.getByText(/Haul another load/i)).toBeVisible();
  });

  test('At 360 px the weight bars have no horizontal overflow and axe is clean with the load dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    const haul = await openTool(page, 'Haul a load');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there are no weight bars to test; only the plain haul form exists',
    );
    await axeClean(page, { dialog: true });
    await expect(haul.getByRole('heading', { name: /weight/i })).toBeVisible();
  });
});
