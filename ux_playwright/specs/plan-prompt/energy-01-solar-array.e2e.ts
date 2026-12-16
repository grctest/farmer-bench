import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noOverflow360 } from '../../support/probes.ts';

/**
 * Solar array - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Shop card under Energy ("Solar array"), a
 * farm-map energy overlay, and an Energy Site card in holdings with "Settle
 * contract" and "Sell export" suggested actions.
 *
 * Analysis (Partially supported): a converted field's site already shows
 * capacity, performance ratio, condition, capital, annual revenue,
 * decommission liability and last settled kWh in the Water desk, and export
 * settles from a real meter, but conversion has no shop card, eligibility,
 * preview or map presence, and the annual contract settlement has no dashboard
 * verb or receipt.
 *
 * Results (prompt_results/entity-readiness/energy/solar-array): overall
 * Partially functional; technical support partially functional and economic
 * viability not established; stages 1, 3, 4 and 6 fully functional with 2, 5,
 * 7, 8, 9 and 10 partially functional; findings 0 critical, 0 high, 4 medium,
 * 7 low - conversion accepts already-occupied fields (EN-SOL-01), a staged
 * conversion blocks the whole field (EN-SOL-02) and settlement is not tied to
 * ownership time (EN-SOL-03).
 */
const prompt = loadPrompt('plan-prompt/energy-01-solar-array.md');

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
  test('A student can convert a field and see the site on the map without reading JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openEnergyTool(page, 'Convert a field to energy');
    await expect(action.getByText(/F-001/).first()).toBeVisible();
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: 'Do it' }).click();
    test.fail(
      true,
      'gap: EN-SOL-02 (Medium; stage 2 Partially functional) - converting 40 acres needs $360,000 against $100,000 cash, so the run is refused with INSUFFICIENT_FUNDS and no solar site ever appears on the map; a staged conversion would also write whole-field energyUse while only the staged acres earn',
    );
    await expect(action.getByText(/That is done/)).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'Farmstead' }).getByText(/energy site/i).first(),
    ).toBeVisible();
  });

  test('The build preview shows capital, decommission liability and expected revenue before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openEnergyTool(page, 'Convert a field to energy');
    await action.getByRole('button', { name: 'Review' }).click();
    // Capital is previewed, as a required-cents line.
    await expect(action.getByText(/360,000/).first()).toBeVisible();
    test.fail(
      true,
      'gap: EN-SOL-05 (Low; stage 1 Fully functional in the engine) - the review shows the required capital only, with no decommission liability and no expected annual revenue; navDeltaCentsPerAcre mixes one year of revenue into the asset delta (-330,000/acre) instead of the real -450,000/acre NAV change',
    );
    await expect(action.getByText(/decommission/i)).toBeVisible();
    await expect(action.getByText(/expected annual revenue/i)).toBeVisible();
  });

  test("Generation is explained as capacity x performance x weather, with today's value visible.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Energy & export')).toBeVisible();
    await expect(office.getByText(/No energy installations reported/)).toBeVisible();
    test.fail(
      true,
      'gap: stage 3/4 Fully functional in the engine (kWh = capacityKw x performanceRatio x solarMj / 3.6, whole kWh, regime-aware weather) but no generation breakdown exists on the dashboard - solar radiation is published but unread, and the desk shows no capacity, performance ratio or kWh today',
    );
    await expect(
      office.getByText(/capacity .* performance|kWh today/i).first(),
    ).toBeVisible();
  });

  test('Contract settlement and export are separate, labelled actions with receipts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk explains the two streams, but offers neither at day 1.
    await expect(
      office.getByText(
        'Energy sites settle once a year, and the export meter is the cash-out step.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: EN-SOL-03/EN-SOL-04 (Medium; stages 5-6) - the desk explains the two streams but offers no Settle contract or Sell export action and no receipts at day 1: settlement is not prorated to ownership time and has no deadline alert, and the export meter is a standing receivable with no settlement prompt',
    );
    await expect(
      office.getByRole('button', { name: /Settle contract/ }),
    ).toBeVisible();
    await expect(office.getByRole('button', { name: /Sell export/ })).toBeVisible();
  });

  test('Ineligible fields explain why and link to the fix.', async ({ page }) => {
    await startFarm(page);
    const action = await openEnergyTool(page, 'Convert a field to energy');
    expect(await action.getByLabel('Target').evaluate((e) => e.tagName)).toBe(
      'SELECT',
    );
    test.fail(
      true,
      'gap: EN-SOL-01 (Medium; stage 2 Partially functional) - the field picker lists every field equally and the engine refuses only a live crop stand or an existing energy use: "standing crop" and "already an energy site" appear only as codes after the player commits, and no link to the fix exists (a perennial block, easement, pond or pasture field converts anyway)',
    );
    await expect(
      action
        .getByLabel('Target')
        .locator('option', { hasText: /standing crop|already an energy site/ }),
    ).toHaveCount(1);
  });

  test('Duplicate settlement is refused with a friendly message, not a code.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Export meter')).toBeVisible();
    test.fail(
      true,
      'gap: EN-SOL-10 (Low; stage 5 Partially functional) - with no energy site there is no settlement action, so a duplicate can never be refused; ALREADY_SETTLED has no copy in language.ts and names no next-year path',
    );
    await expect(page.getByText(/already settled/i).first()).toBeVisible();
  });

  test('The site, its NAV and its cash survive a save and a year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    test.fail(
      true,
      'gap: EN-SOL-03/EN-SOL-06 (Medium/Low; stages 7 and 10) - no energy site is ever created, so its NAV and cash cannot be checked across a save or a year boundary; settlement ignores ownership time and the generation capacity factor never reaches NAV',
    );
    await expect(
      page.getByText(/energy site.*NAV|NAV.*energy site/i).first(),
    ).toBeVisible();
  });

  test('The field picker lists ineligible fields with their reason instead of hiding them.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openEnergyTool(page, 'Convert a field to energy');
    expect(await action.getByLabel('Target').evaluate((e) => e.tagName)).toBe(
      'SELECT',
    );
    test.fail(
      true,
      'gap: EN-SOL-01 (Medium; stage 2 Partially functional) - the Target picker carries no eligibility state, so no ineligible field is listed with "standing crop" or "already an energy site" (and occupied perennial, pond or easement fields are not refused at all)',
    );
    await expect(
      action
        .getByLabel('Target')
        .locator('option', { hasText: /standing crop|already an energy site/ }),
    ).toHaveCount(1);
  });

  test('Capital, decommission liability and the expected kWh band are labelled estimates and visible before conversion.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openEnergyTool(page, 'Convert a field to energy');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/360,000/).first()).toBeVisible();
    test.fail(
      true,
      'gap: EN-SOL-05 (Low; stage 1 Fully functional in the engine) - capital is shown as a raw required cents figure, and the decommission liability and expected kWh band are not shown at all - let alone labelled estimates; the published navDeltaCents is not the NAV delta',
    );
    await expect(action.getByText(/decommission/i)).toBeVisible();
    await expect(action.getByText(/kWh band|expected.*kWh/i)).toBeVisible();
  });

  test('Settle and export are separate one-click actions whose receipts stay in the dialog.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: EN-SOL-03/EN-SOL-04 (Medium; stages 5-6) - neither settlement nor export is actionable at day 1, so no receipt can stay in a dialog; the settlement window ignores installedDay and the export meter waits for an explicit second call',
    );
    await expect(
      office.getByRole('button', { name: /Settle contract|Settle export/ }),
    ).toBeVisible();
  });

  test('The site card at 360 px has no horizontal overflow and no serious or critical axe violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openEnergyTool(page, 'Convert a field to energy');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: EN-SOL-03/EN-SOL-04 (Medium; stage 8 Partially functional) - there is no site card, only the conversion dialog, with no capacity, condition or meter to inspect, so no axe pass can target one; no settlement-deadline or meter-standing alert exists',
    );
    await expect(
      page.getByRole('dialog').getByRole('heading', { name: /site card|energy site/i }),
    ).toBeVisible();
  });

  test('The generation line is unit-labelled and its accessible name matches the visible text.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The export meter is honest about a missing reading instead of showing 0.
    await expect(
      office.getByText(
        'Not published - the market desk slice carries no metered export or digester credit.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 3/4 Fully functional in the engine (whole kWh and whole cents from one generation authority) but no generation line is rendered, so it can carry neither a unit nor an accessible name matching the visible text',
    );
    await expect(office.getByText(/kWh today|generation:/i).first()).toBeVisible();
  });
});
