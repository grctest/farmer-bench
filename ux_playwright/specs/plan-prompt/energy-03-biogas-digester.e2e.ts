import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Biogas digester - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Shop card under Energy ("Biogas
 * digester") with a herd-size requirement chip, a Digester card in holdings,
 * and a Digestate card in inventory.
 *
 * Analysis (Needs core work): the digester can be built, settled and its
 * digestate applied only through generic specialist actions, while the herd
 * gate, the digester card, the digestate card and the NAV reconciliation the
 * prompt is built around are not projected to the dashboard at all.
 */
const prompt = loadPrompt('plan-prompt/energy-03-biogas-digester.md');

async function openTool(page: Page, label: string) {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await index.getByRole('textbox', { name: 'Search tools' }).fill(label);
  await index.locator('ul button').first().click();
  const action = page.getByRole('dialog').first();
  await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
  return action;
}

/** Open the digester build, run it, and return the refusal dialog. */
async function runDigesterBuild(page: Page) {
  const action = await openTool(page, 'Build a digester');
  await action.getByRole('button', { name: 'Review' }).click();
  await action.getByRole('button', { name: 'Do it' }).click();
  await expect(action.getByText('Scale not met.')).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see why a digester is locked or available from the herd count alone.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await runDigesterBuild(page);
    // The refusal carries the exact counts, but only after submitting.
    await expect(action).toContainText(/Required Head\s*\d+/);
    await expect(action).toContainText(/Current Head\s*\d+/);
  });

  test('Building shows capital and NAV change, with no double-count.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await runDigesterBuild(page);
    await expect(action.getByText('Nav Delta Cents')).toBeVisible();
    test.fail(
      true,
      'gap: the refused build shows a raw "Nav Delta Cents 0" field and no capital figure - the one-season NAV delta is exactly zero by construction and is never itemised',
    );
    await expect(action.getByText(/capital/i).first()).toBeVisible();
  });

  test('Settlement posts once and a repeat is explained.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Energy & export')).toBeVisible();
    test.fail(
      true,
      'gap: no digester exists, so there is no settlement action and no repeat-settlement explanation - ALREADY_SETTLED has no copy in language.ts',
    );
    await expect(office.getByText(/already settled/i).first()).toBeVisible();
  });

  test('Digestate is a visible inventory with a field application path.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'Apply digestate');
    expect(await action.getByLabel('Field').evaluate((e) => e.tagName)).toBe(
      'SELECT',
    );
    test.fail(
      true,
      'gap: the apply form exists, but no digestate inventory (kg on hand or value) is shown anywhere - the inventory value is folded into a storage total',
    );
    await expect(action.getByText(/kg on hand|available/i).first()).toBeVisible();
  });

  test('Every rejection is specific and offers a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await runDigesterBuild(page);
    await expect(action).toContainText(/Required Head\s*\d+/);
    await expect(
      action.getByRole('button', { name: 'Open buy_livestock' }),
    ).toBeVisible();
  });

  test('The digester, its NAV and its cash survive save and year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    test.fail(
      true,
      'gap: no digester is ever built, so its NAV and cash cannot be checked across a save or a year boundary',
    );
    await expect(
      page.getByText(/digester.*NAV|NAV.*digester/i).first(),
    ).toBeVisible();
  });

  test('The head gate shows current and required head counts with a herd link, and Build stays disabled until it passes.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'Build a digester');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: Build is not a gate - the counts appear only after "Do it" runs and is refused, and the only herd path is the raw tool name "Open buy_livestock", with no Grow your herd link',
    );
    await expect(action.getByText(/of 100 head|head short/i)).toBeVisible();
    await expect(
      action.getByRole('button', { name: /Grow your herd/ }),
    ).toBeVisible();
  });

  test('Capital, NAV and the flat annual payment are labelled and reconciled in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await runDigesterBuild(page);
    test.fail(
      true,
      'gap: the refusal receipt shows no capital, no annual payment and no period label - only a zero NAV memo, so "flat, not monthly" is never stated',
    );
    await expect(
      page.getByText(/flat .*per year|annual payment/i).first(),
    ).toBeVisible();
  });

  test('Digestate kg, N/P/K and handling cost are bounded, unit-labelled and previewed before Apply.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'Apply digestate');
    expect(await action.getByLabel('Field').evaluate((e) => e.tagName)).toBe(
      'SELECT',
    );
    test.fail(
      true,
      'gap: the apply form has no kg/rate control (the engine applies min(lot, max(1, acres)) kg) and previews no N/P/K contribution or handling cost before Apply',
    );
    await expect(
      action.getByRole('spinbutton', { name: /kg|rate/i }),
    ).toBeVisible();
  });

  test('The head-gate and digestate dialogs at 360 px have no horizontal overflow and no serious or critical axe violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await runDigesterBuild(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no head-gate dialog (the build runs and is refused afterwards), and the digestate dialog was not checked for axe',
    );
    await expect(
      action.getByRole('heading', { name: /head gate/i }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
  });

  test('The field picker marks ineligible fields with reasons; no player surface accepts a typed field id.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'Apply digestate');
    expect(await action.getByLabel('Field').evaluate((e) => e.tagName)).toBe(
      'SELECT',
    );
    await expect(
      action.getByRole('textbox', { name: /field id/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: the field picker marks no ineligible field with a reason such as "energy site - not eligible" or "already applied today"',
    );
    await expect(
      action
        .getByLabel('Field')
        .locator('option', { hasText: /not eligible|already applied/ }),
    ).toHaveCount(1);
  });
});
