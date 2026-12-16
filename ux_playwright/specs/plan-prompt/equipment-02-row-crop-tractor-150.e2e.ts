import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Row-crop tractor (150 hp) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Machinery Shop card ("Row-crop tractor -
 * 150 hp") with an "unlocks 150/200-hp implements" badge, a Holdings card, and
 * an upgrade checklist.
 *
 * Analysis (Partially supported): the 150-hp row-crop tractor is in the dealer
 * catalog with its price, used price, lease, 250 L tank, 14 L/h burn and a
 * 7-day lead that the compare sheet and dossier delivery window both print -
 * but the 75-versus-150 upgrade comparison, the season-overlap warning at order
 * time, an on-order card, and the T2 implement ceiling are not presented as a
 * decision.
 *
 * Results (prompt_results/entity-readiness/equipment/row-crop-tractor-150):
 * overall Partially functional; technical support partial and economic
 * viability not established; stages 1, 2, 4-7 and 9-11 fully functional, 3 and
 * 8 partially functional and 12 not established; findings 0 critical, 0 high,
 * 4 medium, 3 low - a used purchase posts a day-0 NAV far below its price
 * (RT1-01), routine service raises NAV far beyond its cost (RT1-05), the
 * cold-exposure cap is not enforced (RT1-03) and the 30 kph rating governs
 * switch travel only (RT1-04).
 */
const prompt = loadPrompt('plan-prompt/equipment-02-row-crop-tractor-150.md');

async function openShop(page: Page, machine: string) {
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog');
  await shop.getByRole('button', { name: 'equipment', exact: true }).click();
  await shop.locator('ul button', { hasText: machine }).first().click();
  return shop;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can acquire the tractor and see when it arrives without reading JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await openShop(page, 'Row-crop tractor (150 hp)');
    // The dealer row is real and states the power and the lead time.
    await expect(shop.getByText(/150 hp/).first()).toBeVisible();
    await expect(shop.getByText(/7 day lead/).first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 1 source-verifies the 7-day lead delaying availability (used delivers immediately, T2 needs the equipment_training qualification), but the lead is a column cell - the compare sheet has no arrival date and no on-order card, so the arrival can never be seen after ordering',
    );
    await expect(shop.getByText(/arrives/i).first()).toBeVisible();
  });

  test('The upgrade comparison explains what the extra horsepower unlocks.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Row-crop tractor (150 hp)').first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 1/2 Fully functional in the engine (T2 150 hp, 250 L tank, 14 L/h, a 150-hp ceiling enforced at configure and activation) but there is no 75 hp versus 150 hp upgrade comparison - no implement ceiling, tank (70 vs 250 L) or burn (7 vs 14 L/h) rows, although both catalog rows are served',
    );
    await expect(
      office.getByText(/upgrade compare|unlocks 150/i).first(),
    ).toBeVisible();
  });

  test('The 7-day lead is visible at purchase and in Holdings.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await openShop(page, 'Row-crop tractor (150 hp)');
    await expect(shop.getByText(/7 day lead/).first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 1 source-verifies the 7-day lead and delivery gating, but the lead appears in the shop row only - the order confirm does not repeat it with a date and Holdings shows no on-order card or countdown',
    );
    await expect(
      page.getByText(/on order|arrives in \d+ days/i).first(),
    ).toBeVisible();
  });

  test('Implement pairing enforces the power tier with a helpful message.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    await expect(action.getByLabel('Machine')).toBeVisible();
    test.fail(
      true,
      'gap: stage 2 Fully functional in the engine (a 200-hp implement against the 150-hp unit is refused with IMPLEMENT_INCOMPATIBLE and both horsepower figures) but the machine picker offers every tractor for every implement with no tier check - the power check only runs after attaching',
    );
    await expect(
      action.getByText(/needs a T[23] tractor|over-tier/i).first(),
    ).toBeVisible();
  });

  test('Mud and frost warnings precede field work.', async ({ page }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: RT1-02/RT1-03 (Low/Medium; stage 3 Partially functional) - the engine prices mud x2.5 wear (water >= 0.85), frozen x1.6 (below 2 °C) and forced x1.5, with fuel +15% mud and +5% frozen, but the job form shows no trafficability, mud or frost warning and no wear multiplier before the work order starts; the cold wear factor is 4, not the brief\'s 2, and the 6-exposure cold cap is not enforced',
    );
    await expect(action.getByText(/wear multiplier|wear ×|wear x/i).first()).toBeVisible();
  });

  test('Repair and sale previews show net cash and NAV.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Select machine Row-crop tractor \(150 hp\)/ })
      .click();
    await expect(office.getByText('Resale value')).toBeVisible();
    test.fail(
      true,
      'gap: RT1-01/RT1-05 (Medium; stages 6 and 10) - resale value is shown, but there is no repair quote and no sale preview with net cash or a NAV delta; scheduled service costs 85,500¢ yet can raise NAV by ~2,940,000¢ before factors, and the used NAV basis (1,522,500¢) is far below the 3,675,000¢ price',
    );
    await expect(office.getByText(/net proceeds|NAV delta/i).first()).toBeVisible();
  });

  test('State persists across save and year boundary.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: stage 12 source-verifies that machine records persist across ticks and years with no year-boundary reset, but there is no year-boundary review in the UI that re-reads a machine, so persistence across a save and a year cannot be shown to the player',
    );
    await expect(
      page.getByText(/year-end (NAV )?review|season recap/i).first(),
    ).toBeVisible();
  });

  test('The acquisition options each show price, condition and delivery date, and the 7-day lead is repeated in Holdings.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await openShop(page, 'Row-crop tractor (150 hp)');
    const table = shop.locator('table').first();
    await expect(table.getByRole('rowheader', { name: 'Buy new' })).toBeVisible();
    await expect(
      table.getByRole('columnheader', { name: 'Delivery' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: RT1-01 (Medium; stage 1) - price and delivery are on every row, but condition is missing (the used row claims "now" and hides 58% condition / 2,000 h, with a day-0 NAV basis 2,152,500¢ below its price) and Holdings never repeats the lead',
    );
    await expect(table.getByText(/condition/i)).toBeVisible();
  });

  test('Refuel litres are bounded by the 250 L tank, unit-labelled and default to a full tank.', async ({
    page,
  }) => {
    await startFarm(page);
    const refuel = await openAction(page, 'refuel');
    const litres = refuel.getByRole('spinbutton', { name: 'Litres' });
    await expect(litres).toBeVisible();
    await expect(refuel.getByText(/Whole number .* L/)).toBeVisible();
    test.fail(
      true,
      'gap: RT1-04 (Medium; stage 5 Fully functional) - the engine has a 250 L tank, 14 L/h, a 5 L reserve, a 2,000 L yard tank and 120¢/L + 15¢ delivery with bulk tiers, but the litres input has no maximum (empty max attribute, not the 250 L tank) and no default value; the clamp is discovered after submit and the 30 kph rating governs only switch travel',
    );
    await expect(litres).toHaveAttribute('max', /[1-9]/);
    await expect(litres).not.toHaveValue('');
  });

  test('The order confirm shows the season-overlap warning before the deposit is paid.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await openShop(page, 'Row-crop tractor (150 hp)');
    await shop.getByRole('button', { name: 'Buy new' }).click();
    const order = page.getByRole('dialog').last();
    await expect(order.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: stage 1 source-verifies the 7-day lead, but the order form shows no crop-window overlap warning before the deposit - the delivery DateWindow is only in the dossier after purchase',
    );
    await expect(order.getByText(/season|planting window/i).first()).toBeVisible();
  });

  test('The order and auction receipts stay in the dialog with NAV deltas.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await openShop(page, 'Row-crop tractor (150 hp)');
    await shop.getByRole('button', { name: 'Buy new' }).click();
    const order = page.getByRole('dialog').last();
    await expect(order.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: RT1-01/RT1-05 (Medium; stages 1 and 10) - the order form has no NAV delta line and no auction receipt exists; the used NAV basis and the service NAV gain make the displayed economics untrustworthy',
    );
    await expect(order.getByText(/NAV delta/i)).toBeVisible();
  });

  test('The order planner at 360 px has no horizontal overflow and no serious or critical axe violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openShop(page, 'Row-crop tractor (150 hp)');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});
