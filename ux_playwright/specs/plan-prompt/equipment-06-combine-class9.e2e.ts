import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Combine (class 9) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Machinery Shop card ("Combine - class 9",
 * "Special order - 35 days") with a "harvest capacity" badge, an On-order card,
 * and a Harvest Capacity card comparing combines.
 *
 * Analysis (Partially supported): the class-9 combine can be browsed, bought
 * and inspected as a $240,000 asset with a 35-day lead, a delivery window and a
 * full machine dossier, but the feature's core promise - deciding whether to
 * order it in time for harvest, and seeing the capacity gain over the class 7 -
 * has no surface, and the 420 bu tank still has no unload flow in Guided Farm.
 */
const prompt = loadPrompt('plan-prompt/equipment-06-combine-class9.md');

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
  test('The 35-day lead is visible before ordering and tracked afterward.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await openShop(page, 'Combine (class 9)');
    await expect(shop.getByText(/Combine \(class 9\)/).first()).toBeVisible();
    await expect(shop.getByText(/35 day lead/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the lead appears in the shop row only - there is no on-order card, deposit or cancel terms to track the delivery',
    );
    await expect(page.getByText(/on order|arrives in \d+ days/i).first()).toBeVisible();
  });

  test('The class-9 capacity gain over class-7 is explained, not just priced.', async ({
    page,
  }) => {
    await startFarm(page);
    await openShop(page, 'Combine (class 9)');
    test.fail(
      true,
      'gap: no capacity comparison (420 bu tank, 45 L/h, ~7 ac/h versus 350 bu, 32 L/h, 4 ac/h) explains what the class 9 buys over the class 7',
    );
    await expect(
      page.getByText(/capacity compare|acres\/day/i).first(),
    ).toBeVisible();
  });

  test('Header matching and settings loss are previewed.', async ({ page }) => {
    await startFarm(page);
    const harvest = await openAction(page, 'harvest');
    await expect(harvest.getByLabel('Machine')).toBeVisible();
    test.fail(
      true,
      'gap: the harvest form asks only field, machine and operator - no header picker and no settings with a loss estimate',
    );
    await expect(harvest.getByText(/header loss|rotor loss/i)).toBeVisible();
  });

  test('The 420 bu tank and unload flow are visible in play.', async ({ page }) => {
    await startFarm(page);
    await openShop(page, 'Combine (class 9)');
    test.fail(
      true,
      'gap: the class 9 is not owned and the grain tank is projected but never rendered - no 420 bu fill bar, no unload action and no receiver picker',
    );
    await expect(page.getByText(/420 bu/i).first()).toBeVisible();
  });

  test('Breakdown recovery accounts for the long replacement lead.', async ({
    page,
  }) => {
    await startFarm(page);
    await openAction(page, 'harvest');
    test.fail(
      true,
      'gap: no breakdown state or recovery path is published, and the 35-day replacement lead is never mentioned',
    );
    await expect(page.getByText(/35-day replacement|replacement lead/i).first()).toBeVisible();
  });

  test('Auction preview shows net cash and NAV.', async ({ page }) => {
    await startFarm(page);
    await openShop(page, 'Combine (class 9)');
    test.fail(
      true,
      'gap: no auction preview is reachable for the class 9, so neither net cash nor a NAV delta is shown',
    );
    await expect(page.getByText(/auction|hammer/i).first()).toBeVisible();
  });

  test('State persists across save and year boundary.', async ({ page }) => {
    await startFarm(page);
    await openShop(page, 'Combine (class 9)');
    test.fail(
      true,
      'gap: there is no year-boundary review that re-reads a machine, so persistence across a save and a year cannot be shown in the UI',
    );
    await expect(page.getByText(/year-end (NAV )?review|season recap/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or machine id appears on the shop or on-order card.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await openShop(page, 'Combine (class 9)');
    expect(await shop.innerText()).not.toMatch(/combine_class9/);
    expect(await shop.innerText()).not.toMatch(/[{[]\s*"[^"]+"\s*:/);
    test.fail(
      true,
      'gap: there is no on-order card to check, so this criterion is verified on the shop only',
    );
    await expect(page.getByRole('region', { name: /on order/i })).toBeVisible();
  });

  test('The order dialog shows price or lease obligation, delivery date against the harvest window, and cash after before Confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await openShop(page, 'Combine (class 9)');
    const table = shop.locator('table').first();
    await expect(
      table.getByRole('columnheader', { name: 'Cash after' }),
    ).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Lease' })).toBeVisible();
    test.fail(
      true,
      'gap: the compare sheet shows price, delivery and cash after, but never the delivery date against the harvest window, and lease is not actionable',
    );
    await expect(table.getByText(/harvest window/i)).toBeVisible();
  });

  test('The delivery date is labelled an estimate, and a disabled option carries its reason in text.', async ({
    page,
  }) => {
    await startFarm(page);
    await openShop(page, 'Combine (class 9)');
    const table = page.getByRole('dialog').locator('table').first();
    await expect(table.getByRole('rowheader', { name: 'Buy new' })).toBeVisible();
    test.fail(
      true,
      'gap: the delivery column is a bare lead-day count with no "estimate" label, and the used/lease rows are omitted rather than disabled with a reason',
    );
    await expect(table.getByText(/estimate/i)).toBeVisible();
  });

  test('The order and the harvest each end in a receipt stage.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await openShop(page, 'Combine (class 9)');
    await shop.getByRole('button', { name: 'Buy new' }).click();
    const order = page.getByRole('dialog').last();
    await expect(order.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the order form has no order ticket receipt (option, price, delivery date, cash after) and no harvest loss report exists',
    );
    await expect(order.getByText(/That is done/)).toBeVisible();
  });

  test('At 360 px the capacity compare and unload card have no horizontal overflow and axe is clean with the order dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openShop(page, 'Combine (class 9)');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});
