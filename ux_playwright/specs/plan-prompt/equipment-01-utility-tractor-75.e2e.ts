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
      'gap: no attach-implement control exists on the machine card, and the purchase is only a shop row with no receipt',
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
      'gap: the compare table has no condition column - the used unit arrives at 58% condition and unknown hours, and the sheet never says so',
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
      'gap: the card prints the 75 hp figure but there is no "pulls up to 75 hp" ceiling line, no matching explanation and no enforcement in the implement picker',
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
      'gap: the job form shows no trafficability, mud or frost warning, and no wear multiplier, before the work order starts',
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
      'gap: no breakdown state or recovery path is published - only a service queue with due days, and no out-of-service banner with readiness days',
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
      'gap: resale value is shown, but there is no repair quote and no auction preview with net cash, commission, transport, lien or a NAV delta',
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
      'gap: there is no year-boundary review that re-reads a machine, so persistence across a save and a year cannot be shown in the UI',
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
      'gap: the rows carry price and delivery, but no condition is shown on any of the three options',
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
      'gap: the litres input has no maximum (the 70 L tank is only learned from the clamp message) and no full-tank default, and there is no lease-term control at all',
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
      'gap: no auction preview exists on the machine card - hammer, 3% commission, $150 transport, $75 relist and the lien are never shown before listing',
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
      'gap: the compare sheet previews cash after and defers NAV to the engine preview, and no receipt stays in a dialog after a purchase or repair',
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
