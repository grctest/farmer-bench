import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Second grain truck - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Haul Capacity card with a "second truck"
 * upgrade suggestion when the harvest bottleneck is hauling, and a Two-truck
 * Dispatch board.
 *
 * Analysis (Partially supported): two truck units can exist as separate
 * machines with separate dossiers, fuel gauges and work orders, and the plan
 * tray can stage two hauls in one round, but there is no two-lane dispatch
 * board, no shared-bottleneck panel, no with/without comparator and no
 * bottleneck-driven upgrade suggestion, so the "prove the upgrade pays" loop is
 * not playable.
 *
 * Results (prompt_results/entity-readiness/equipment/second-grain-truck):
 * overall Partially functional; technical support partially supported and
 * economic result not established; stages 1-4, 6-7 and 9-11 fully functional, 5
 * and 8 partially functional and 12 not verifiable; findings 0 critical, 0
 * high, 3 medium, 4 low - road-haul fuel charges one-way distance per load
 * (S25-F01), payload/GVW/axle math uses a 56 lb/bu default (S25-F02) and the
 * elevator queue idle is quoted but not posted (S25-F03).
 */
const prompt = loadPrompt('plan-prompt/equipment-08-second-grain-truck.md');

async function openShop(page: Page, machine: string) {
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog');
  await shop.getByRole('button', { name: 'equipment', exact: true }).click();
  await shop.locator('ul button', { hasText: machine }).first().click();
  return shop;
}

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
  test('The second truck is a distinct unit with its own condition, fuel and service clock.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The grain truck is real in the fleet, but there is only one and it has no ordinal.
    await expect(
      office.getByText('Grain truck + trailer (25 short tons)').first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stages 1 and 6 Fully functional in the engine (distinct catalog id, per-machine condition, fuel, hours and service clocks) but only one grain truck exists and it is not labelled Truck 1 - two units would share the catalog name and be told apart only by an opaque id',
    );
    await expect(office.getByText(/Truck 1/).first()).toBeVisible();
  });

  test('Two hauls can be dispatched in the same tick from the board.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: stage 2 Fully functional in the engine (truck slots equal serviceable trucks and one unit cannot be double-bound: TRUCK_ALREADY_BOUND) but there is no two-truck dispatch board - two hauls can only be staged as plan-tray chores, with no lanes, ETA or per-lane status',
    );
    await expect(page.getByRole('heading', { name: /dispatch board/i })).toBeVisible();
  });

  test('Shared bottlenecks are shown, not hidden behind an optimistic throughput number.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: stage 2 source-verifies the shared bottleneck (elevator 500 bu/h x 10 h/day, one yard tank, one dryer - the second truck adds truck-hours, not elevator hours) but no shared-constraints panel names the elevator queue, bin space or dryer throughput as a cap on the second truck',
    );
    await expect(
      page.getByText(/this caps your second truck|shared bottleneck/i).first(),
    ).toBeVisible();
  });

  test('A one-truck breakdown leaves the other productive.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: stage 11 Fully functional in the engine (a breakdown is per machine and the other keeps its slot and orders) but there is no second unit and no per-lane status, so a contained breakdown, contractor or transfer cannot be shown',
    );
    await expect(
      page.getByText(/stalled load|other (lane|truck) keeps working/i).first(),
    ).toBeVisible();
  });

  test('The with/without comparison reports delivered bushels and cost honestly.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: stage 12 Not verifiable (no fixed-seed run with and without the second truck) and no with/without comparator exists - the season recap has no per-truck delivered bushels, fuel, maintenance or net',
    );
    await expect(
      page.getByRole('button', { name: /with\/without|compare scenarios/i }),
    ).toBeVisible();
  });

  test('Compliance checks apply per load per truck.', async ({ page }) => {
    await startFarm(page);
    const haul = await openTool(page, 'Haul a load');
    await expect(haul.getByLabel('Machine')).toBeVisible();
    await expect(haul.getByLabel('Lot')).toBeVisible();
    test.fail(
      true,
      'gap: stage 2 Fully functional in the engine (per-load payload, GVW, axle, frost and CDL gates) but the haul form has no axle, GVW, frost or exemption check at all, let alone one per truck; S25-F02 under-weighs heavy grain at the 56 lb/bu default',
    );
    await expect(haul.getByText(/axle|GVW/i).first()).toBeVisible();
  });

  test("Both units' state persists across save and year boundary.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: stage 12 source-verifies per-unit persistence of hours, odometer, condition and service clock across a year boundary, but there is no year-boundary review in the UI that re-reads the fleet, so two-unit persistence cannot be shown',
    );
    await expect(
      page.getByText(/year-end (NAV )?review|season recap/i).first(),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or machine id appears on the board; the two units are named "Truck 1" and "Truck 2" everywhere, and their accessible names match.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Selected asset')).toBeVisible();
    test.fail(
      true,
      'gap: stage 1 is Fully functional on identity (a distinct catalog id, not an alias) but there is no "Truck 1"/"Truck 2" naming anywhere - the two units would share the catalog name and be distinguished only by an opaque id',
    );
    await expect(
      office.getByRole('button', { name: 'Select machine Truck 1' }),
    ).toHaveCount(1);
    await expect(
      office.getByRole('button', { name: 'Select machine Truck 2' }),
    ).toHaveCount(1);
  });

  test("Each load's bushels are bounded by the source lot and the unit's payload, with units shown.", async ({
    page,
  }) => {
    await startFarm(page);
    const haul = await openTool(page, 'Haul a load');
    const quantity = haul.getByRole('spinbutton', { name: 'Quantity' });
    await expect(quantity).toBeVisible();
    test.fail(
      true,
      'gap: S25-F07 (Low; stage 2 Fully functional) - the quantity field has no legal maximum tied to the lot or payload, no default and no unit; capacity rounds to 893 bu while the gate floors to 892',
    );
    await expect(quantity).toHaveAttribute('max', /[1-9]/);
    await expect(quantity).not.toHaveValue('');
  });

  test('The purchase deal - price or lease, delivery date, cash after - is visible before confirming.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await openShop(page, 'Second grain truck');
    const table = shop.locator('table').first();
    await expect(table.getByRole('rowheader', { name: 'Buy new' })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Lease' })).toBeVisible();
    await expect(table.getByRole('columnheader', { name: 'Delivery' })).toBeVisible();
    await expect(
      table.getByRole('columnheader', { name: 'Cash after' }),
    ).toBeVisible();
  });

  test('A parallel dispatch ends in a two-line receipt, and a refused lane keeps its load with the reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: stage 11 source-verifies that a rejected haul activation moves no grain, cash or hours and the other unit is isolated, but no parallel dispatch exists, so there is no shared two-line receipt and no refused lane that keeps its load',
    );
    await expect(
      page.getByText(/Dispatch another pair|refused lane/i).first(),
    ).toBeVisible();
  });

  test('At 360 px the lanes stack with no horizontal overflow and axe is clean on the board.', async ({
    page,
  }) => {
    await startFarm(page);
    await openShop(page, 'Second grain truck');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});
