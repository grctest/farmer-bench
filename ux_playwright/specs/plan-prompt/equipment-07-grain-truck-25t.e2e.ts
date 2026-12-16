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
 *
 * Results (prompt_results/entity-readiness/equipment/grain-truck-25t): overall
 * Partially functional; technical support partially supported and economic
 * result not established; stages 1-4, 6-7 and 9-11 fully functional, 5 and 8
 * partially functional and 12 not verifiable; findings 0 critical, 0 high, 3
 * medium, 4 low - road-haul fuel charges one-way distance per load (T25-F01),
 * payload/GVW/axle math uses a 56 lb/bu default for every crop (T25-F02) and
 * the elevator queue idle cost is quoted but not posted on the haul path
 * (T25-F03).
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
      'gap: stage 2 Fully functional in the engine (a legal load moves bushels to buyer storage and increments elevator tickets; over-limit orders are refused with PAYLOAD_EXCEEDED/GVW_BREACH/SPRING_FROST_AXLE_LIMIT and reduce_bushels/reschedule) but no legal haul can be completed from the starting farm - there is no loaded grain lot and no dispatch flow with a ticket',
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
      'gap: T25-F02 (Medium; stage 2 Fully functional) - the load dialog previews no payload, GVW or axle weights: the 80,000 lb GVW, the Feb-Apr 15,000 lb spring axle limit and the 150-mile exemption are enforced only server-side (892 bu payload binds before 1,428 bu GVW; 803 bu axle in months 2-4), and every weight uses a 56 lb/bu default regardless of the crop',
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
      'gap: stage 2 Fully functional in the engine (the 150-mile CDL farm exemption derives distance from the persisted destination and refuses past it with REGULATORY_BLOCK and manage_workforce/train_worker) but the haul form explains neither the spring frost axle limit (months 2-4) nor the exemption, so a February load looks identical to a June load',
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
      'gap: T25-F03 (Medium; stage 5 Partially functional) - the queue estimate is absent from the load dialog: the elevator queue wait (500 bu/h) and idle cost are computed, but the demurrage figure is never posted on the haul path (only sell_spot posts it), and a missing projection removes the whole section, which can read as no wait',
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
      'gap: stages 9-10 Fully functional in the engine (the received lot carries the quality facts and settlement uses one price authority) but the estimate before dispatch and the generic settlement after are the only tickets - no haul ticket stage shows gross, grade, moisture, dockage, freight and net together',
    );
    await expect(page.getByText(/dispatch receipt|haul ticket/i).first()).toBeVisible();
  });

  test('A rejected haul leaves grain and cash untouched.', async ({ page }) => {
    await startFarm(page);
    const haul = await openTool(page, 'Haul a load');
    await expect(haul.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: stage 11 Fully functional in the engine (over-limit activation returns before the freight post, so grain and cash are untouched; a HAUL_SOURCE_UNAVAILABLE posts no received lot but leaves freight charged) but there is no over-limit rejection on the haul form, so the untouched-grain promise is untested and unexplained',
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
      'gap: stage 12 source-verifies that engine hours, odometer and the service clock persist across a year boundary (the 500 km clock resets only on service), but there is no year-boundary review in the UI that re-reads the truck, so persistence cannot be shown to the player',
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
      'gap: stage 2 Fully functional in the engine (distance resolves from the persisted destination and a caller distance is ignored), but Destination is a free-text input, not a named buyer picker, and the machine picker prints raw ids like grain_truck_25t',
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
      'gap: T25-F07 (Low; stage 2 Fully functional) - the quantity field is a raw number with no legal maximum, no default and no unit, and there are no weight bars with bu/ton/lb/mi numbers; truckCapacityBu rounds to 893 while the haul gate floors to 892',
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
      'gap: T25-F01/T25-F03 (Medium; stage 5 Partially functional) - the review shows no distance, fuel estimate, queue wait estimate or freight/fee line; road-haul fuel charges the one-way distance per load so the return leg is never paid, and the queue idle cost is never posted',
    );
    await expect(haul.getByText(/fuel/i).first()).toBeVisible();
  });

  test('An unknown queue wait never renders as zero.', async ({ page }) => {
    await startFarm(page);
    const haul = await openTool(page, 'Haul a load');
    test.fail(
      true,
      'gap: stage 5 Partially functional - no queue estimate is rendered at all, so "wait unknown" versus zero is never distinguished; a missing elevator projection currently removes the whole queue section',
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
      'gap: stages 9-10 Fully functional in the engine (idempotent haul receipt, quality-carrying lot, shared settlement) but there is no haul-ticket receipt stage and no haul-another action',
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
