import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noOverflow360 } from '../../support/probes.ts';

/**
 * Wind turbine site - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Shop card under Energy ("Wind turbine"),
 * a map energy overlay, and a Wind Site card in holdings with "Settle
 * contract" and "Sell export" suggested actions.
 *
 * Analysis (Partially supported): a field can be converted to a wind site and
 * the site's capacity, performance ratio, capital, annual revenue and
 * decommission appear in the Water & Energy desk, with the export share
 * settleable - but the wind multiplier, the generation breakdown, the
 * solar-versus-wind comparison and the settlement receipt the prompt centres on
 * are absent from every player surface.
 *
 * Results (prompt_results/entity-readiness/energy/wind-turbine): overall
 * Partially functional; technical support partially functional and economic
 * viability not established; stages 1, 3 and 6 fully functional with 2, 4, 5,
 * 7, 8, 9 and 10 partially functional; findings 0 critical, 0 high, 5 medium,
 * 7 low - conversion accepts occupied fields (EN-WIN-01), settlement is not
 * tied to ownership time (EN-WIN-03) and the published wind revenue exceeds
 * the metered physics (EN-WIN-05).
 */
const prompt = loadPrompt('plan-prompt/energy-02-wind-turbine.md');

async function openEnergyTool(page: Page, label: string) {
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
  test('A student can build a wind site and see it on the map without reading JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openEnergyTool(page, 'Convert a field to energy');
    // Wind is a real option of a real select, never a typed id.
    await action.getByLabel('Technology').selectOption('wind');
    await expect(action.getByLabel('Technology')).toHaveValue('wind');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: 'Do it' }).click();
    test.fail(
      true,
      'gap: EN-WIN-02 (Medium; stage 2 Partially functional) - at 1,400,000¢/acre, converting 40 acres needs $560,000 against $100,000 cash, so the wind run is refused with INSUFFICIENT_FUNDS and no turbine ever appears on the map; a staged conversion would also write whole-field energyUse while only the staged acres earn',
    );
    await expect(action.getByText(/That is done/)).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'Farmstead' }).getByText(/energy site/i).first(),
    ).toBeVisible();
  });

  test('The build preview shows capital, decommission and expected revenue before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openEnergyTool(page, 'Convert a field to energy');
    await action.getByLabel('Technology').selectOption('wind');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/560,000/).first()).toBeVisible();
    test.fail(
      true,
      'gap: EN-WIN-06 (Low; stage 1 Fully functional in the engine) - the review shows the required capital only, with no decommission liability and no expected annual revenue; navDeltaCentsPerAcre (-540,000/acre) counts a year of revenue as an asset instead of the real -700,000/acre NAV change',
    );
    await expect(action.getByText(/decommission/i)).toBeVisible();
    await expect(action.getByText(/expected annual revenue/i)).toBeVisible();
  });

  test('The applied wind multiplier is visible in the site status or generation breakdown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Energy & export')).toBeVisible();
    test.fail(
      true,
      'gap: EN-WIN-07/EN-WIN-12 (Low; stage 4 Partially functional) - stage 3 is Fully functional in the engine (kWh = 6 kW/ac x 0.35 x 8,760 h x multiplier, multiplier clamp 0.4-1.6, persisted and invariant-bounded) but the observation projects it to no component: there is no wind chip, no generation breakdown, and the prospective multiplier is never published before settlement',
    );
    await expect(office.getByText(/wind multiplier/i).first()).toBeVisible();
  });

  test('Settlement and export are separate, labelled actions with receipts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(
        'Energy sites settle once a year, and the export meter is the cash-out step.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: EN-WIN-03/EN-WIN-04 (Medium; stages 5-6) - the desk explains the two streams but offers no Settle contract or Sell export action and no receipts at day 1: settlement ignores installedDay and has no deadline alert, and the export meter is a standing receivable with no settlement prompt',
    );
    await expect(
      office.getByRole('button', { name: /Settle contract/ }),
    ).toBeVisible();
    await expect(office.getByRole('button', { name: /Sell export/ })).toBeVisible();
  });

  test('Duplicate settlement is refused with a friendly explanation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    test.fail(
      true,
      'gap: EN-WIN-11 (Low; stage 5 Partially functional) - with no wind site there is no settlement action, so a duplicate can never be refused; ALREADY_SETTLED has no copy in language.ts and gives no next-year hint or prior receipt link',
    );
    await expect(page.getByText(/already settled/i).first()).toBeVisible();
  });

  test('Storm damage is visible and repairable, never silently ignored.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    test.fail(
      true,
      'gap: stage 9 Partially functional - a storm lowers structure condition and repair_structure restores it in the engine, but there is no storm alert, no inspect or repair verb on an energy site, and no settlement receipt printing the condition factor',
    );
    await expect(page.getByText(/storm damage|repair.*site/i).first()).toBeVisible();
  });

  test('Site NAV, cash and meter survive save and year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    test.fail(
      true,
      'gap: EN-WIN-03/EN-WIN-07 (Medium/Low; stages 7 and 10) - no wind site is ever created, so its NAV, cash and meter cannot be checked across a save or a year boundary; settlement ignores ownership time and the capacity factor never reaches NAV',
    );
    await expect(
      page.getByText(/site NAV|export meter balance/i).first(),
    ).toBeVisible();
  });

  test('The compare sheet shows solar and wind on identical rows and stacks without overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openEnergyTool(page, 'Convert a field to energy');
    // Both technologies are offered by the select.
    await expect(
      action.getByLabel('Technology').locator('option', { hasText: 'solar' }),
    ).toHaveCount(1);
    await expect(
      action.getByLabel('Technology').locator('option', { hasText: 'wind' }),
    ).toHaveCount(1);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: stage 1 Fully functional in the engine (wind 6 kW/ac, PR 0.35, $14,000/ac capital, $1,600/ac revenue versus solar 12 kW/ac, PR 0.8, $9,000/ac) but there is no compare sheet - the technology picker offers bare words "solar"/"wind" with no capital, revenue, land use or weather-dependence rows',
    );
    await expect(
      action.getByText(/kW\/acre|weather dependence/i).first(),
    ).toBeVisible();
  });

  test('Capital, decommission and the expected kWh band are labelled estimates before conversion.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openEnergyTool(page, 'Convert a field to energy');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/560,000/).first()).toBeVisible();
    test.fail(
      true,
      'gap: EN-WIN-06 (Low; stage 1 Fully functional in the engine) - capital is shown as a raw required cents figure; the decommission liability and the expected kWh band are not shown at all, so none of them can be labelled an estimate',
    );
    await expect(action.getByText(/decommission/i)).toBeVisible();
    await expect(action.getByText(/kWh band|expected.*kWh/i)).toBeVisible();
  });

  test('The site card at 360 px is axe clean and the generation formula is unit-labelled end to end.', async ({
    page,
  }) => {
    await startFarm(page);
    await openEnergyTool(page, 'Convert a field to energy');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: EN-WIN-07 (Low; stage 3 Fully functional in the engine) - there is no site card and no generation formula: 6 kW/ac x 0.35 x 8,760 h x wind multiplier is engine-only, so neither axe cleanliness nor a unit-labelled formula can be checked',
    );
    await expect(
      page.getByRole('dialog').getByText(/kW .* .* .* h .* kWh/i),
    ).toBeVisible();
  });

  test('Settlement and export receipts stay in the dialog and reconcile to the meter.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Export meter')).toBeVisible();
    test.fail(
      true,
      'gap: EN-WIN-03/EN-WIN-04 (Medium; stages 5-6) - no settlement or export can run at day 1, so no receipt can reconcile to the meter; the settlement window is not ownership-prorated and the export meter has no settlement prompt',
    );
    await expect(page.getByText(/metered kWh/i).first()).toBeVisible();
  });

  test('No player surface accepts a typed kWh, price or technology id.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openEnergyTool(page, 'Convert a field to energy');
    expect(
      await action.getByLabel('Technology').evaluate((e) => e.tagName),
    ).toBe('SELECT');
    await expect(
      action.getByRole('textbox', { name: /kWh|price|technology id/i }),
    ).toHaveCount(0);
  });
});
