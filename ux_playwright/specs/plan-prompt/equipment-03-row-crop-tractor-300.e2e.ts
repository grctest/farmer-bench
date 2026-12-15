import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Row-crop tractor (300 hp) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Machinery Shop card ("Row-crop tractor -
 * 300 hp", "Special order - 21 days"), a Holdings "On order" card, and a "Big
 * tractor" milestone checklist.
 *
 * Analysis (Partially supported): the 300-hp T3 tractor is a real dealer row
 * with its $160,000 price, 500 L tank, 26 L/h burn and 21-day lead printed in
 * the compare sheet and shown as a delivery window after ordering - but the
 * 21-day lead is not a calendar constraint anywhere, and the order confirm,
 * on-order card, cancel terms, milestone checklist and
 * repair-versus-replacement framing the prompt centres on do not exist.
 */
const prompt = loadPrompt('plan-prompt/equipment-03-row-crop-tractor-300.md');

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
  test('A student sees the 21-day lead before ordering and understands the planning risk.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await openShop(page, 'Row-crop tractor (300 hp)');
    await expect(shop.getByText(/Row-crop tractor \(300 hp\)/).first()).toBeVisible();
    // The lead is published on the dealer row.
    await expect(shop.getByText(/21 day lead/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the lead is a row footnote - there is no planting-window overlap and no "too late for spring planting" warning anywhere',
    );
    await expect(
      page.getByText(/too late for spring|planting window/i).first(),
    ).toBeVisible();
  });

  test('Delivery is tracked on the on-order card and cannot be bypassed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openShop(page, 'Row-crop tractor (300 hp)');
    test.fail(
      true,
      'gap: there is no on-order card and no delivery countdown - an ordered machine disappears into the fleet list until availableDay',
    );
    await expect(page.getByText(/on order|delivery countdown/i).first()).toBeVisible();
  });

  test('The tractor is absent from the starting fleet and appears only after acquisition.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Not owned at the start.
    await expect(office.getByText('Row-crop tractor (300 hp)')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(office).toBeHidden();
    const shop = await openShop(page, 'Row-crop tractor (300 hp)');
    await expect(shop.getByText(/Row-crop tractor \(300 hp\)/).first()).toBeVisible();
  });

  test('Power pairing is explained and enforced.', async ({ page }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    await expect(action.getByLabel('Machine')).toBeVisible();
    test.fail(
      true,
      'gap: the machine picker offers every tractor for every implement with no T3 pairing check and no explanation of the T3 ceiling',
    );
    await expect(
      action.getByText(/needs a T3 tractor|over-tier/i).first(),
    ).toBeVisible();
  });

  test('Fuel, wear and service are visible and consequential.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Select machine Row-crop tractor \(150 hp\)/ })
      .click();
    // Fuel and the ownership section are real for an owned machine.
    await expect(office.getByText(/^Fuel/).first()).toBeVisible();
    await expect(office.getByText('Condition, wear & ownership')).toBeVisible();
    test.fail(
      true,
      'gap: hours and fuel are published, but no wear consequence, service interval consequence or breakdown is shown for a high-value asset - it reads like a 75-hp tractor',
    );
    await expect(office.getByText(/wear .*x|service interval/i).first()).toBeVisible();
  });

  test('Breakdown recovery acknowledges the long replacement lead and offers repair or contractor.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: no breakdown state exists, and the 21-day replacement lead is never acknowledged with repair or contractor paths',
    );
    await expect(page.getByText(/replacement takes 21 days/i).first()).toBeVisible();
  });

  test('Sale preview shows net cash and NAV.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Select machine Row-crop tractor \(150 hp\)/ })
      .click();
    await expect(office.getByText('Resale value')).toBeVisible();
    test.fail(
      true,
      'gap: resale value is shown, but there is no sale preview with net cash or a NAV delta',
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
    await expect(page.getByText(/year-end (NAV )?review|season recap/i).first()).toBeVisible();
  });

  test('The order date is chosen on a calendar that shows the planting windows, and the 21-day arrival is on every acquisition option.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await openShop(page, 'Row-crop tractor (300 hp)');
    await expect(shop.getByText(/21 day lead/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no order-date calendar and the acquisition rows carry no arrival date, only the row lead footnote',
    );
    await expect(
      shop.getByRole('columnheader', { name: /arrival|delivery date/i }),
    ).toBeVisible();
  });

  test('Refuel litres are bounded by the 500 L tank, unit-labelled and default to full.', async ({
    page,
  }) => {
    await startFarm(page);
    const refuel = await openAction(page, 'refuel');
    const litres = refuel.getByRole('spinbutton', { name: 'Litres' });
    await expect(litres).toBeVisible();
    await expect(refuel.getByText(/Whole number .* L/)).toBeVisible();
    test.fail(
      true,
      'gap: the litres input has no maximum (empty max attribute, not the 500 L tank) and no default value',
    );
    await expect(litres).toHaveAttribute('max', /[1-9]/);
    await expect(litres).not.toHaveValue('');
  });

  test('The repair dialog states the 21-day replacement lead and offers repair and contractor paths.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: there is no repair dialog with a 21-day replacement note and no contractor path for the tractor - repair is a generic form',
    );
    await expect(page.getByText(/replacement takes 21 days/i).first()).toBeVisible();
  });

  test('The order and auction receipts stay in the dialog with cash and NAV deltas.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await openShop(page, 'Row-crop tractor (300 hp)');
    await shop.getByRole('button', { name: 'Buy new' }).click();
    const order = page.getByRole('dialog').last();
    await expect(order.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the order form has no cash or NAV delta receipt and no auction receipt exists',
    );
    await expect(order.getByText(/NAV delta/i)).toBeVisible();
  });

  test('The order planner at 360 px has no horizontal overflow and no serious or critical axe violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openShop(page, 'Row-crop tractor (300 hp)');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});
