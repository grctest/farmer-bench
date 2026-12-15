import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  batchRollsBack,
  noEngineIds,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Row hoe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an "Inter-row window" card with spacing and
 * canopy status, a Row Hoe Planner, a crop-injury warning and a canopy-closed
 * refusal card.
 *
 * Analysis (Partially supported): the row hoe is a first-class action and the
 * planner row correctly disables it for broadcast crops while warning about
 * injury from stage and spacing, and the operator picker shows skill beside
 * names, but canopy status and days to closure never appear, the injury warning
 * ignores the chosen operator's skill, and booked injury is invisible
 * afterwards.
 */
const prompt = loadPrompt('plan-prompt/equipment-26-row-hoe.md');

/** The Crops desk, where the weed planner row lives. */
async function crops(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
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
  test('A student can hoe a row crop and see the weed and injury outcome without reading JSON or a tool name.', async ({
    page,
  }) => {
    await crops(page);
    const action = await openTool(page, 'Row-hoe pass');
    await expect(action.getByLabel('Target')).toBeVisible();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the pass shows no canopy strip and no injury band - the outcome (weeds removed, injury booked) is only a generic order result',
    );
    await expect(
      action.getByRole('region', { name: 'Row Hoe Planner' }),
    ).toBeVisible();
  });

  test('Row spacing, crop stage and canopy status are visible before confirming.', async ({
    page,
  }) => {
    await crops(page);
    const action = await openTool(page, 'Row-hoe pass');
    // The description already names spacing and canopy as the gates.
    await expect(
      action.getByText(/spacing and canopy allow/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: canopy status and days to closure are never projected - "late canopy" is inferred from the crop stage engine-side, and row spacing only renders when a zone carries it',
    );
    await expect(action.getByText(/days to closure/)).toBeVisible();
  });

  test('A closed canopy or non-row crop is refused with a reason and next step.', async ({
    page,
  }) => {
    const office = await crops(page);
    test.fail(
      true,
      'gap: canopy is not measured, so a closed canopy cannot be refused; the broadcast-crop refusal only exists for a surveyed weed row, with its next step in plain text above the buttons',
    );
    await expect(office.getByText(/canopy is closed/i)).toBeVisible();
  });

  test('Operator skill affects the injury warning before the pass.', async ({
    page,
  }) => {
    await crops(page);
    const action = await openTool(page, 'Row-hoe pass');
    await expect(action.getByLabel('Operator')).toBeVisible();
    test.fail(
      true,
      'gap: the injury warning ignores the chosen operator - hoeInjuryRisk uses stage and spacing only, while the engine multiplies by a low-skill penalty at settlement',
    );
    await expect(action.getByText(/Operator skill is low/)).toBeVisible();
  });

  test('Fuel, hours, condition and cash change exactly once.', async ({
    page,
  }) => {
    await crops(page);
    test.fail(
      true,
      'gap: no hoe receipt shows fuel, hours, condition and cash settling exactly once',
    );
    await expect(
      page.getByRole('region', { name: 'Settled hoe receipt' }),
    ).toBeVisible();
  });

  test('The hoeing log persists and records injury.', async ({ page }) => {
    const office = await crops(page);
    test.fail(
      true,
      'gap: no hoeing log exists - work orders are grouped by status, and booked injury (sprayDamage) is never projected',
    );
    await expect(office.getByRole('region', { name: 'Hoeing log' })).toBeVisible();
  });

  test('Retrying a rejected pass does not double-charge or double-hoe.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: a failed batch is not rolled back for the player - no receipt carries the rolledBack flag, so a retry cannot be shown to avoid a double post',
    );
    await batchRollsBack(page);
  });

  test('No raw tool name, JSON or id appears on the hoeing surface; the operator picker shows skills as words beside names.', async ({
    page,
  }) => {
    await crops(page);
    test.fail(
      true,
      'gap: the planner prints the field as a raw mono id, and no operator picker with skill words is drawn without an open action form',
    );
    await noEngineIds(page);
  });

  test('Operator skill and injury risk are visible in the preview before Hoe, and a closed canopy is refused with days-to-closure and a next step.', async ({
    page,
  }) => {
    await crops(page);
    test.fail(
      true,
      'gap: the preview is the generic dry run - no operator skill, injury band or canopy countdown is rendered',
    );
    await expect(page.getByRole('region', { name: 'Hoe preview' })).toBeVisible();
  });

  test('A forced low-skill pass books the injury on the receipt and the crop card with its reason.', async ({
    page,
  }) => {
    await crops(page);
    test.fail(
      true,
      'gap: sprayDamage is stored at settlement but never projected - the stand card has no damage row, so the injury cannot be booked or explained',
    );
    await expect(page.getByText(/injury booked/)).toBeVisible();
  });

  test('The deal (acres, hours, litres, dollars, weeds removed, injury risk) is visible before Hoe, and the receipt keeps the settled outcome.', async ({
    page,
  }) => {
    await crops(page);
    test.fail(
      true,
      'gap: no hoe deal is previewed and no receipt keeps a settled outcome',
    );
    await expect(page.getByRole('region', { name: 'Hoe deal' })).toBeVisible();
  });

  test('At 360 px the planner has no horizontal overflow and axe is clean; a test names the injury booking.', async ({
    page,
  }) => {
    await crops(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the Row Hoe Planner does not exist; only the Crops desk can be measured at 360 px, and no injury is ever booked to a receipt',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByRole('region', { name: 'Hoe receipt' })).toBeVisible();
  });
});
