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
      'gap: the lead is a column cell - the compare sheet has no arrival date and no on-order card, so the arrival can never be seen after ordering',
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
      'gap: there is no 75 hp versus 150 hp upgrade comparison - no implement ceiling, tank (70 vs 250 L) or burn (7 vs 14 L/h) rows, although both catalog rows are served',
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
      'gap: the lead appears in the shop row only - the order confirm does not repeat it with a date and Holdings shows no on-order card or countdown',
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
      'gap: the machine picker offers every tractor for every implement with no tier check - the power check only runs after attaching',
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
      'gap: the job form shows no trafficability, mud or frost warning and no wear multiplier before the work order starts',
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
      'gap: resale value is shown, but there is no repair quote and no sale preview with net cash or a NAV delta',
    );
    await expect(office.getByText(/net proceeds|NAV delta/i).first()).toBeVisible();
  });

  test('State persists across save and year boundary.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: there is no year-boundary review that re-reads a machine, so persistence across a save and a year cannot be shown in the UI',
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
      'gap: price and delivery are on every row, but condition is missing (the used row claims "now" and hides 58% condition) and Holdings never repeats the lead',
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
      'gap: the litres input has no maximum (empty max attribute, not the 250 L tank) and no default value - the clamp is discovered after submit',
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
      'gap: the order form shows no crop-window overlap warning before the deposit - the delivery DateWindow is only in the dossier after purchase',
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
      'gap: the order form has no NAV delta line and no auction receipt exists',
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
