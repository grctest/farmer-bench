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
 *
 * Results (prompt_results/entity-readiness/equipment/combine-class9): overall
 * Partially functional; technical support partial and economic viability not
 * established; stages 1, 2, 4-7 and 9-11 fully functional, 3 and 8 partially
 * functional and 12 not established; findings 0 critical, 0 high, 3 medium, 2
 * low - a used purchase posts a day-0 NAV far below its price (C9-01), routine
 * service raises NAV beyond its cost (C9-04) and the six-exposure cold cap is
 * not enforced (C9-03).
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
      'gap: stage 1 Fully functional in the engine (35-day lead delays availability, an order that cannot clear the year is refused with LEAD_TIME_EXCEEDS_HORIZON, T2 needs equipment_training) but the lead appears in the shop row only - there is no on-order card, deposit or cancel terms to track the delivery',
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
      'gap: stage 1/2 Fully functional in the engine (420 bu tank, 45 L/h, 7 ac/h versus the class 7 350 bu, 32 L/h, 4 ac/h; the larger tank buffers longer before an unload) but no capacity comparison explains what the class 9 buys over the class 7',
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
      'gap: stages 2 and 4 Fully functional in the engine (header crop scope and mount gates, 18% mismatch + 5% dockage; concave 4-20 mm, fan 600-1200 rpm, speed <= 8 kph, rotor base 2% capped 12%, dock capped 4%) but the harvest form asks only field, machine and operator - no header picker and no settings with a loss estimate',
    );
    await expect(harvest.getByText(/header loss|rotor loss/i)).toBeVisible();
  });

  test('The 420 bu tank and unload flow are visible in play.', async ({ page }) => {
    await startFarm(page);
    await openShop(page, 'Combine (class 9)');
    test.fail(
      true,
      'gap: stage 5 Fully functional in the engine (420 bu bounds the pass, unload_grain splits lots without duplication) but the class 9 is not owned and the grain tank is projected and never rendered - no 420 bu fill bar, no unload action and no receiver picker',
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
      'gap: stage 11 Fully functional in the engine (breakdown pauses the order, repair/maintenance are named, the 35-day lead is refused if it cannot clear the year) but no breakdown state or recovery path is published, and the 35-day replacement lead is never mentioned',
    );
    await expect(page.getByText(/35-day replacement|replacement lead/i).first()).toBeVisible();
  });

  test('Auction preview shows net cash and NAV.', async ({ page }) => {
    await startFarm(page);
    await openShop(page, 'Combine (class 9)');
    test.fail(
      true,
      'gap: C9-01/C9-04 (Medium; stages 6 and 10) - no auction preview is reachable for the class 9, so neither net cash nor a NAV delta is shown; the used NAV basis (5,220,000¢) is far below the 12,600,000¢ price and service can raise NAV beyond its 264,000¢ cost',
    );
    await expect(page.getByText(/auction|hammer/i).first()).toBeVisible();
  });

  test('State persists across save and year boundary.', async ({ page }) => {
    await startFarm(page);
    await openShop(page, 'Combine (class 9)');
    test.fail(
      true,
      'gap: stage 12 source-verifies that machine records and the 365-day calibration clock persist across ticks and years, but there is no year-boundary review in the UI that re-reads a machine, so persistence across a save and a year cannot be shown to the player',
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
      'gap: stage 1 (Fully functional) leaves no on-order card to check, so this criterion is verified on the shop only',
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
      'gap: C9-01 (Medium; stage 1) - the compare sheet shows price, delivery and cash after, but never the delivery date against the harvest window, and lease is not actionable; the used NAV basis is hidden',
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
      'gap: stage 1 source-verifies the 35-day lead and the in-year refusal, but the delivery column is a bare lead-day count with no "estimate" label, and the used/lease rows are omitted rather than disabled with a reason',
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
      'gap: C9-01/C9-04 (Medium; stages 1 and 6) - the order form has no order ticket receipt (option, price, delivery date, cash after) and no harvest loss report exists; used NAV and service NAV gains distort the figures it would show',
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
