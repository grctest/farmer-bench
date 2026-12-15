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
      'gap: converting 40 acres needs $360,000 against $100,000 cash, so the run is refused with INSUFFICIENT_FUNDS and no solar site ever appears on the map',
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
      'gap: the review shows the required capital only - no decommission liability and no expected annual revenue',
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
      'gap: no generation breakdown exists - solar radiation is published but unread, and the desk shows no capacity, performance ratio or kWh today',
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
      'gap: the desk explains the two streams but offers no Settle contract or Sell export action and no receipts at day 1',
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
      'gap: the field picker lists every field equally - "standing crop" and "already an energy site" appear only as engine codes after the player commits, and no link to the fix exists',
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
      'gap: with no energy site there is no settlement action, so a duplicate can never be refused - and ALREADY_SETTLED has no copy in language.ts',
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
      'gap: no energy site is ever created, so its NAV and cash cannot be checked across a save or a year boundary',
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
      'gap: the Target picker carries no eligibility state - no ineligible field is listed with "standing crop" or "already an energy site"',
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
      'gap: capital is shown as a raw required cents figure, and the decommission liability and expected kWh band are not shown at all - let alone labelled estimates',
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
      'gap: neither settlement nor export is actionable at day 1, so no receipt can stay in a dialog',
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
      'gap: there is no site card - only the conversion dialog exists, with no capacity, condition or meter to inspect, so no axe pass can target one',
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
      'gap: no generation line is rendered, so it can carry neither a unit nor an accessible name matching the visible text',
    );
    await expect(office.getByText(/kWh today|generation:/i).first()).toBeVisible();
  });
});
