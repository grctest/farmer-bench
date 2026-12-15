import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  batchRollsBack,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Stone picker - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Stone load high" card, a Stone Picking
 * Planner with the survey, a below-ceiling refusal card and a harvest dockage
 * note.
 *
 * Analysis (Partially supported): the stone survey is already a real planner
 * row with a load-vs-tolerance meter, a pick/skip verdict and the 3 ac/h hours
 * estimate, and the engine books a pick with its trample and wet-ground
 * consequences, but the action dialog shows none of that, the below-ceiling
 * "plan anyway" path is refused by the engine, and no pass is traceable
 * afterwards.
 */
const prompt = loadPrompt('plan-prompt/equipment-23-stone-picker.md');

/** The Crops desk, where the stone survey planner row lives. */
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
  test('A student can decide whether to pick a field and run the pass without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await crops(page);
    await plainLanguage(page);
    // The planner row is real, and an unsurveyed field is kept with a badge.
    await expect(office.getByText('Stone survey')).toBeVisible();
    await expect(office.getByText('no survey')).toBeVisible();
    const action = await openTool(page, 'Pick stones');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: the survey lives only in the crop desk planner - the Pick stones dialog shows only field, machine and operator, with no load, ceiling, hours or verdict',
    );
    await expect(
      action.getByRole('region', { name: 'Stone Picking Planner' }),
    ).toBeVisible();
  });

  test('The stone load and crop tolerance are shown as a comparable meter.', async ({
    page,
  }) => {
    const office = await crops(page);
    test.fail(
      true,
      'gap: the load-vs-tolerance meter only draws when both numbers are projected; with no standing crop there is no tolerance ceiling, so the row shows only a headline',
    );
    await expect(office.getByRole('meter', { name: 'Stone load' })).toBeVisible();
    await expect(office.getByText(/tolerance/)).toBeVisible();
  });

  test('A below-ceiling field is warned, and the result is honestly small if forced.', async ({
    page,
  }) => {
    const office = await crops(page);
    // The row still invites a pass it knows the engine may refuse.
    await expect(
      office.getByRole('button', { name: /Plan pass anyway|Plan stone pass/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: below the ceiling the engine refuses (BELOW_STONE_CEILING) while the row still offers "Plan pass anyway" - the UI promises agency the engine denies',
    );
    await expect(
      office.getByText(/engine will not book this pass/i),
    ).toBeVisible();
  });

  test('The 3 ac/h time cost is prominent before confirming.', async ({
    page,
  }) => {
    const office = await crops(page);
    // The time cost is real on the planner row.
    await expect(office.getByText(/13\.3 h · 3 ac\/h/)).toBeVisible();
    const action = await openTool(page, 'Pick stones');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: the 3 ac/h time cost is only in the planner chip - the dialog, queue and shop never repeat it',
    );
    await expect(action.getByText(/3 ac\/h/)).toBeVisible();
  });

  test('The harvest consequence that is actually modeled is visible after the pass.', async ({
    page,
  }) => {
    await crops(page);
    test.fail(
      true,
      'gap: harvest dockage from stones is priced in the engine but no UI links a pick to the dockage forecast',
    );
    await expect(
      page.getByRole('region', { name: 'Dockage forecast' }),
    ).toBeVisible();
  });

  test('Fuel, hours, condition and cash change exactly once.', async ({
    page,
  }) => {
    await crops(page);
    test.fail(
      true,
      'gap: no stone-pick receipt shows fuel, hours, condition and cash settling exactly once',
    );
    await expect(
      page.getByRole('region', { name: 'Settled stone-pick receipt' }),
    ).toBeVisible();
  });

  test('The picking log persists and is inspectable.', async ({ page }) => {
    const office = await crops(page);
    test.fail(
      true,
      'gap: no stone-picking log exists - work orders are grouped by status only',
    );
    await expect(office.getByRole('region', { name: 'Stone log' })).toBeVisible();
  });

  test('Retrying a rejected pass does not double-charge or double-pick.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: a failed batch is not rolled back for the player - no receipt carries the rolledBack flag, so a retry cannot be shown to avoid a double post',
    );
    await batchRollsBack(page);
  });

  test('No raw tool name, JSON or id appears on the picking surface; the field is chosen by name with its survey verdict.', async ({
    page,
  }) => {
    const office = await crops(page);
    await expect(office.getByText('F-001').first()).toBeVisible();
    test.fail(
      true,
      'gap: the planner row names the field by raw id in mono, with no crop or survey verdict beside the name',
    );
    await expect(office.getByText(/tolerance/)).toBeVisible();
  });

  test('A field below the stone ceiling is warned with the cost comparison, and a forced pass reports an honestly small result.', async ({
    page,
  }) => {
    const office = await crops(page);
    test.fail(
      true,
      'gap: the cost comparison only appears when load and ceiling are both known, and a forced pass is refused rather than reporting a small result',
    );
    await expect(office.getByText(/costs time and tramples/)).toBeVisible();
  });

  test('"No stone survey" is shown instead of an implied clean field.', async ({
    page,
  }) => {
    const office = await crops(page);
    // This is already honest on the planner row.
    await expect(office.getByText('no survey')).toBeVisible();
    await expect(
      office.getByText('No stone survey reported for this field.'),
    ).toBeVisible();
  });

  test('The 3 ac/h hours estimate and the deal (fuel, cost, stone removed, dockage gain) are prominent before Pick stones, and the receipt keeps the settled before/after.', async ({
    page,
  }) => {
    const office = await crops(page);
    await expect(office.getByText(/3 ac\/h/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no deal preview shows litres, dollars, stone removed or dockage gain, and no receipt keeps the settled before/after',
    );
    await expect(page.getByRole('region', { name: 'Stone deal' })).toBeVisible();
  });

  test('At 360 px the planner has no horizontal overflow and axe is clean; a test names the dockage-only promise (no quality claim the engine does not model).', async ({
    page,
  }) => {
    await crops(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: no dockage promise is shown anywhere, so the test cannot yet name it',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/dockage/i)).toBeVisible();
  });
});
