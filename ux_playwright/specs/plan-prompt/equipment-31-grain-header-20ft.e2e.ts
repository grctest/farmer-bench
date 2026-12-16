import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  submitTurn,
  stopSession,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Grain header (20 ft) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a shop card with the width, combine-mounted
 * note, crop chips, three prices, a 7-day delivery note and a
 * starting-condition note; a combine/header bay with the 1-hour switch; a
 * harvest dialog with field status and settings; a pass card; a storage
 * handoff; a lot card; a mismatch banner; a receipt.
 *
 * Analysis (Partially supported): the header is a real catalog machine, its
 * crop scope is enforced at harvest, header loss and settings are shown on the
 * machine dossier, and the harvest tool accepts header and combine settings,
 * but the player-facing form hides all of that behind "More arguments" and
 * never warns about a mismatch or previews loss before the pass.
 *
 * Results (prompt_results/entity-readiness/equipment/grain-header-20ft):
 * partially functional; the catalog entry, three-way price basis, combine-only
 * mount, six-crop scope, 6.1 m / 8 kph capacity, one-hour switch, 18% mismatch
 * pricing and NAV are wired end to end, and economics are not established;
 * findings 1 high (GH-03 a header can be bound without an owned, delivered
 * fleet record), 3 medium (GH-01 fixed setting windows, GH-02 weather-derived
 * lodging, GH-04 opening NAV anchor above the sale quote) and 4 low
 * (GH-05..GH-08).
 */
const prompt = loadPrompt('plan-prompt/equipment-31-grain-header-20ft.md');

/** The Equipment desk with the opening grain header selected. */
async function headerDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Equipment');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  const row = office.getByRole('button', {
    name: 'Select machine Grain header (20 ft)',
  });
  await expect(row).toBeVisible();
  await row.click();
  await expect(
    office.getByRole('region', { name: 'Dossier for grain_header_20ft' }),
  ).toBeVisible();
  return office;
}

/** The dealer list with the grain header selected, showing its compare table. */
async function shopRow(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog', { name: 'Farm shop' });
  await shop.getByRole('button', { name: 'equipment', exact: true }).click();
  await shop.locator('ul button', { hasText: 'Grain header (20 ft)' }).first().click();
  return shop;
}

/** Open a tool from the office's full tool index by its player label. */
async function openTool(page: Page, label: string): Promise<Locator> {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await expect(index).toBeVisible();
  await index.getByRole('textbox', { name: 'Search tools' }).fill(label);
  await index.locator('ul button').first().click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can mount, set, cut and store grain without reading JSON.', async ({
    page,
  }) => {
    const office = await headerDesk(page);
    // The header's own dossier section is real.
    await expect(
      office.getByRole('region', { name: 'Header and loss' }),
    ).toBeVisible();
    const action = await openTool(page, 'Harvest a field');
    await expect(action.getByLabel('Target')).toBeVisible();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no combine/header bay and no settings renderer - headerId and the five combine settings sit under More arguments; GH-03 (High) also lets a header be mounted from its catalog id without an owned, delivered fleet record, skipping the purchase or the 7-day lead',
    );
    await expect(action.getByRole('region', { name: 'Harvest dialog' })).toBeVisible();
  });

  test('The three price figures are distinctly labelled.', async ({ page }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    const table = shop.locator('table').first();
    await expect(table.getByRole('rowheader', { name: 'Buy new' })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Buy used' })).toBeVisible();
    await expect(table.getByRole('rowheader', { name: 'Lease' })).toBeVisible();
    await expect(table.getByRole('columnheader', { name: 'Price' })).toBeVisible();
    await expect(table.getByRole('columnheader', { name: 'Delivery' })).toBeVisible();
    await expect(table.getByRole('columnheader', { name: 'Cash after' })).toBeVisible();
  });

  test('The 7-day lead and 1-hour switch are visible in the plan and receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    await expect(shop.getByText('7 day lead')).toBeVisible();
    await shop.getByRole('button', { name: 'Close' }).click();
    // Engine authority (stage 1): the header is 2,800,000 c with a 7-day
    // lead, and a second unit (the opening fleet has one) still observes it.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const bought = await submitTurn(request, sessionId, [
        { name: 'buy_machine', args: { equipmentId: 'grain_header_20ft' } },
      ]);
      expect(bought.ok, `the header should be orderable: ${bought.code}`).toBe(
        true,
      );
      expect(bought.results[0]?.details?.['purchasePriceCents']).toBe(2_800_000);
      expect(bought.results[0]?.details?.['leadTimeDays']).toBe(7);
      expect(bought.results[0]?.details?.['delivered']).toBe(false);
    } finally {
      await stopSession(request, sessionId);
    }
    const office = await headerDesk(page);
    await expect(
      office.getByRole('region', { name: 'Delivery window' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the 1-hour switch is charged to the bound order but is invisible in the plan and the receipt - no switch-hours line exists',
    );
    await expect(office.getByText(/1 h/).first()).toBeVisible();
  });

  test('Crop scope is enforced; the mismatch case is a real, visible loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    // The scope is printed as raw ids today.
    await expect(
      shop.getByText('Crops: soybean, winter_wheat, oats, barley, canola, dry_bean'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a wrong header is refused with IMPLEMENT_INCOMPATIBLE and a generic sentence (no language entry), and no bushel or dollar estimate is previewed before a forced mismatch',
    );
    await expect(shop.getByText(/18%/)).toBeVisible();
  });

  test('Settings show safe ranges and a loss preview before cutting.', async ({
    page,
  }) => {
    const office = await headerDesk(page);
    await expect(
      office.getByRole('region', { name: 'Header and loss' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: header loss is a static readout of the machine fields - there are no sliders, window markers or per-setting loss preview',
    );
    await expect(
      office.getByRole('region', { name: 'Settings with loss preview' }),
    ).toBeVisible();
  });

  test('Wet grain and full bins are blocked with a next step.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The readiness card is real and publishes the moisture gates.
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    await expect(
      office.getByText(/No field selected|No fields reported|Not ready|Ready/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the wet-grain and bin-full gates are not on the harvest form - moisture bands live on the readiness card and the BIN_FULL preflight is server-side, neither with a next step beside the pass',
    );
    await expect(
      office.getByRole('region', { name: 'Wet grain refusal' }),
    ).toBeVisible();
  });

  test('Wear, repair and lay-up are reachable and settle once.', async ({
    page,
  }) => {
    const office = await headerDesk(page);
    // Repair and auction surfaces are real for the selected header.
    await expect(
      office.getByRole('region', { name: 'Repair and resume' }),
    ).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Auction check' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no lay-up entry on the header page and no repair receipt that settles once',
    );
    await expect(
      office.getByRole('region', { name: 'Repair receipt' }),
    ).toBeVisible();
  });

  test('The lot card shows bushels, moisture and grade after the pass.', async ({
    page,
  }) => {
    await headerDesk(page);
    test.fail(
      true,
      'gap: the lot passport shows bushels, moisture and grade, but the header-attributed loss is not broken out and no pass card exists',
    );
    await expect(page.getByRole('region', { name: 'Lot card' })).toBeVisible();
  });

  test('The AI cockpit can replay the same decisions and losses.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: the AI cockpit shows only a generic decision trace with tool rounds and no loss attribution',
    );
    await expect(page.getByRole('region', { name: 'AI run trace' })).toBeVisible();
  });

  test('No raw header, combine or setting id appears; settings read as named controls with units.', async ({
    page,
  }) => {
    await headerDesk(page);
    test.fail(
      true,
      'gap: the fleet list prints raw machine ids such as grain_header_20ft, and settings are raw argument keys under More arguments',
    );
    await noEngineIds(page);
  });

  test('Every setting is bounded to its published window, defaults mid-window and shows its unit.', async ({
    page,
  }) => {
    const office = await headerDesk(page);
    const action = await openTool(page, 'Harvest a field');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: no setting is rendered as a named bounded control - the window, the mid-window default and the unit exist only in the engine schema',
    );
    await expect(action.getByRole('spinbutton', { name: /Reel speed/ })).toBeVisible();
    await expect(office).toBeVisible();
  });

  test('The loss preview is labelled an estimate in bu and $, and the lot card keeps the booked loss separate from it.', async ({
    page,
  }) => {
    await headerDesk(page);
    test.fail(
      true,
      'gap: no loss preview in bushels or dollars exists - header loss is a static field readout and the lot card carries no booked loss',
    );
    await expect(page.getByText(/loss estimate/i)).toBeVisible();
  });

  test('The harvest dialog ends in a receipt with the loss breakdown and a next step.', async ({
    page,
  }) => {
    await headerDesk(page);
    test.fail(
      true,
      'gap: the generic receipt has no header, settings or mismatch loss split and no cut-another-field next step',
    );
    await expect(
      page.getByRole('button', { name: /Cut another field/ }),
    ).toBeVisible();
  });

  test('A test asserts forcing a non-covering header books a real loss in the lot and its sale value.', async ({
    page,
  }) => {
    await headerDesk(page);
    test.fail(
      true,
      'gap: a forced mismatch needs mismatchOverride typed under More arguments, and the priced penalty appears only after settlement - nothing books or shows it before',
    );
    await expect(page.getByText(/mismatch penalty/i)).toBeVisible();
  });
});
