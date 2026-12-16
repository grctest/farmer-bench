import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Utility tractor (75 hp) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Shop card in Machinery ("Utility tractor -
 * 75 hp") with a "starter friendly" badge, a Holdings machine card, and a
 * "First tractor" guided checklist.
 *
 * Analysis (Partially supported): the dealer browser, a new/used compare sheet,
 * a machine dossier with power check, fuel, service, calibration, repair and
 * booking boards are real - but the three-way acquisition decision,
 * used-machine condition disclosure, implement matching by horsepower,
 * wear-multiplier job preview and auction net preview the prompt asks for are
 * missing or one layer too deep.
 *
 * Results (prompt_results/entity-readiness/equipment/utility-tractor-75):
 * overall Partially functional; technical support partial and economic
 * viability not established; stages 1, 2, 4-7 and 9-11 fully functional, 3 and
 * 8 partially functional and 12 not established; findings 0 critical, 0 high,
 * 4 medium, 3 low - a used purchase posts a day-0 NAV far below its price
 * (UT-01), routine service raises NAV far beyond its cost (UT-05), the
 * cold-exposure cap is not enforced (UT-03) and the 30 kph rating governs
 * switch travel only (UT-04).
 */
const prompt = loadPrompt('plan-prompt/equipment-01-utility-tractor-75.md');

async function openShop(page: Page, machine: string) {
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog');
  await shop.getByRole('button', { name: 'equipment', exact: true }).click();
  await shop.locator('ul button', { hasText: machine }).first().click();
  return shop;
}

/** Open the Equipment desk and select the 75 hp utility tractor. */
async function selectTractor(page: Page) {
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office
    .getByRole('button', { name: /Select machine Utility tractor/ })
    .click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy or lease a tractor and attach an implement without reading JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectTractor(page);
    // The machine card is real and shows the tractor's horsepower.
    await expect(office.getByText('Selected asset')).toBeVisible();
    await expect(office.getByText('75 hp').first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 2 Fully functional in the engine (checkMachineConfigure enforces the 75 hp ceiling at configure and activation, attach switch 0.5 h) but no attach-implement control exists on the machine card, and the purchase is only a shop row with no receipt',
    );
    await expect(
      page.getByRole('button', { name: /Attach implement/ }),
    ).toBeVisible();
  });

  test('All three acquisition options show total cost, availability and condition before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await openShop(page, 'Utility tractor');
    const table = shop.locator('table').first();
    await expect(table.getByRole('rowheader', { name: 'Buy new' })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Buy used' })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Lease' })).toBeVisible();
    await expect(table.getByRole('columnheader', { name: 'Price' })).toBeVisible();
    await expect(
      table.getByRole('columnheader', { name: 'Delivery' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: UT-01 (Medium; stage 1 Fully functional with an economic note) - the compare table has no condition column: the used unit arrives at 58% condition and 2,000 h, and its day-0 NAV basis (~609,000¢) posts 861,000¢ below the 1,470,000¢ asking price',
    );
    await expect(
      table.getByRole('columnheader', { name: /condition/i }),
    ).toBeVisible();
  });

  test('The power ceiling is explained and enforced in the UI.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectTractor(page);
    // The power check is real, but with no implement selected it can only say
    // the requirement is missing.
    await expect(office.getByRole('region', { name: 'Power check' })).toBeVisible();
    await expect(
      office.getByText('Implement power requirement is not reported.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 2 Fully functional in the engine (an implement above 75 required hp is refused with IMPLEMENT_INCOMPATIBLE at configure and activation) but the card prints only the 75 hp figure - there is no "pulls up to 75 hp" ceiling line, no matching explanation and no grouping in the implement picker',
    );
    await expect(
      office.getByText(/power ceiling|needs more horsepower/i).first(),
    ).toBeVisible();
  });

  test('Mud and frost warnings appear before a job starts.', async ({ page }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: UT-02/UT-03 (Low/Medium; stage 3 Partially functional) - the engine prices mud x2.5 wear (water >= 0.85), frozen x1.6 (below 2 °C) and forced x1.5, with fuel +15% mud and +5% frozen, but the job form shows no trafficability, mud or frost warning and no wear multiplier before the work order starts; the cold wear factor is 4, not the brief\'s 2, and the 6-exposure cold cap is not enforced',
    );
    await expect(action.getByText(/wear multiplier|wear ×|wear x/i).first()).toBeVisible();
  });

  test('A breakdown shows a recovery path and pauses work orders.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The fleet summary is real, with average condition.
    await expect(office.getByText('Avg condition')).toBeVisible();
    test.fail(
      true,
      'gap: stage 6 Fully functional in the engine (a breakdown sets outOfService with 2-day readiness, 5 if condition < 20, pauses bound orders and schedule_maintenance is the recovery) but no breakdown state or recovery path is published in the UI - only a service queue with due days, and no out-of-service banner with readiness days',
    );
    await expect(
      office.getByText(/readiness \d+ days|breakdown recovery/i).first(),
    ).toBeVisible();
  });

  test('Repair and auction previews show net cash and NAV before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectTractor(page);
    // Resale is on the dossier, but it is the only sale number.
    await expect(office.getByText('Resale value')).toBeVisible();
    test.fail(
      true,
      'gap: UT-01/UT-05 (Medium; stages 6 and 10) - resale value is shown, but there is no repair quote and no auction preview with net cash, commission, transport, lien or a NAV delta; routine service can raise NAV far beyond its 41,400¢ cost and the used NAV basis disagrees with the price',
    );
    await expect(office.getByText(/net proceeds|NAV delta/i).first()).toBeVisible();
  });

  test("The machine's state survives save and year boundary.", async ({
    page,
  }) => {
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

  test('The three acquisition options show total cost, condition and availability on the same rows, and none accepts typed numbers.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await openShop(page, 'Utility tractor');
    const table = shop.locator('table').first();
    await expect(table.getByRole('rowheader', { name: 'Buy new' })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Lease' })).toBeVisible();
    // The compare rows are read-only: no input or select accepts a typed number.
    await expect(table.locator('input, select')).toHaveCount(0);
    test.fail(
      true,
      'gap: UT-01 (Medium; stage 1) - the rows carry price and delivery, but no condition is shown on any of the three options (the used unit mints at 58% / 2,000 h)',
    );
    await expect(table.getByText(/condition/i)).toBeVisible();
  });

  test('Litres and lease terms are bounded, unit-labelled and defaulted (full tank, shortest term).', async ({
    page,
  }) => {
    await startFarm(page);
    const refuel = await openAction(page, 'refuel');
    const litres = refuel.getByRole('spinbutton', { name: 'Litres' });
    await expect(litres).toBeVisible();
    await expect(refuel.getByText(/Whole number .* L/)).toBeVisible();
    test.fail(
      true,
      'gap: UT-04/UT-05 (Medium; stage 5 Fully functional) - the engine has a 70 L tank, 7 L/h, a 5 L reserve, a 2,000 L yard tank and 120¢/L + 15¢ delivery with bulk tiers, but the litres input has no maximum and no full-tank default, there is no lease-term control, and the 30 kph catalog rating governs only switch travel',
    );
    await expect(litres).toHaveAttribute('max', /[1-9]/);
    await expect(litres).not.toHaveValue('');
  });

  test("The auction's hammer value is labelled an estimate and the net previews every deduction.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await selectTractor(page);
    test.fail(
      true,
      'gap: stage 10 Fully functional in the engine (3% commission, 15,000¢ transport, 7,500¢ relist, ±10% noise, 4%/yr age depreciation to a 0.4 floor, lien gate) but no auction preview exists on the machine card - hammer, deductions and lien are never shown before listing',
    );
    await expect(office.getByText(/hammer/i).first()).toBeVisible();
  });

  test('Purchase and repair receipts stay in the dialog and show cash and NAV deltas.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await openShop(page, 'Utility tractor');
    const table = shop.locator('table').first();
    await expect(
      table.getByRole('columnheader', { name: 'Cash after' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: UT-01 (Medium; stage 1) - the compare sheet previews cash after and defers NAV to the engine preview, and no receipt stays in a dialog after a purchase or repair; the used NAV basis (~609,000¢) is far below the 1,470,000¢ price',
    );
    await expect(table.getByText(/NAV delta/i)).toBeVisible();
  });

  test('The compare sheet at 360 px has no horizontal overflow and no serious or critical axe violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openShop(page, 'Utility tractor');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});
