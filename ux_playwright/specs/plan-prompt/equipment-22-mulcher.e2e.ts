import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  batchRollsBack,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Mulcher - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Terminate cover" card, a Cover Termination
 * Planner (biomass N and residue preview), a mulch-order tip and a next-crop
 * benefit card.
 *
 * Analysis (Partially supported): cover termination is reachable through the
 * generic "Terminate a crop" action and the cover-mix row already publishes
 * biomass, the termination window, the service credit and the next tool, but
 * there is no `mulch` verb anywhere in the dashboard, no
 * N/residue/establishment preview or receipt, and the order bonus is only
 * mentioned after the fact in an inbox alert.
 */
const prompt = loadPrompt('plan-prompt/equipment-22-mulcher.md');

/** The Equipment desk. The mulcher is not in the opening fleet. */
async function desk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Equipment');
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
  test('A student can terminate a cover crop and see the N and residue result without reading JSON or a tool name.', async ({
    page,
  }) => {
    await desk(page);
    await plainLanguage(page);
    const action = await openTool(page, 'Terminate a crop');
    await expect(action.getByLabel('Target')).toBeVisible();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: termination is a generic crop action - no cover header, biomass N estimate, residue-after line or establishment-bonus verdict is previewed',
    );
    await expect(
      action.getByRole('region', { name: 'Cover termination preview' }),
    ).toBeVisible();
  });

  test('`mulch` and `terminate_cover` are presented as distinct actions with distinct results.', async ({
    page,
  }) => {
    const office = await desk(page);
    // Termination is reachable; mulch is not a verb at all.
    const terminate = await openTool(page, 'Terminate a crop');
    await expect(terminate).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: no catalog entry books operation "mulch" - the mulcher\'s residue work cannot be ordered from the dashboard, so the two operations can never read as distinct verbs',
    );
    await expect(office.getByRole('button', { name: 'Mulch residue' })).toBeVisible();
  });

  test('The establishment bonus is previewed when mulch precedes tillage and explained when it is missed.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: the order leg is derived from lastMulchDay/lastTillageDay but is never shown at decision time - only an inbox sentence mentions it after the fact',
    );
    await expect(
      page.getByText('No establishment bonus - residue came too late'),
    ).toBeVisible();
  });

  test('Terminating an immature cover warns about low N and offers to wait.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: biomass is shown but nothing compares it with the N it would bank, and no wait option sits beside terminate',
    );
    await expect(page.getByRole('button', { name: /Wait \d+ days/ })).toBeVisible();
    await expect(page.getByText(/Biomass still building/)).toBeVisible();
  });

  test('Fuel, hours, condition and cash change exactly once.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: no termination receipt shows fuel, hours, condition and cash settling exactly once',
    );
    await expect(
      page.getByRole('region', { name: 'Termination receipt' }),
    ).toBeVisible();
  });

  test('Calibration appears only if it has a live effect.', async ({ page }) => {
    await desk(page);
    const action = await openTool(page, 'Terminate a crop');
    await expect(
      action.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    // No calibration control is drawn on the termination surface today.
    await expect(
      action.getByRole('region', { name: 'Calibration' }),
    ).toHaveCount(0);
  });

  test('The termination log persists and is inspectable.', async ({ page }) => {
    const office = await desk(page);
    test.fail(
      true,
      'gap: no termination log exists - work orders are grouped by engine status only',
    );
    await expect(
      office.getByRole('region', { name: 'Termination log' }),
    ).toBeVisible();
  });

  test('Retrying a rejected job does not double-charge or double-terminate.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: a failed batch is not rolled back for the player - no receipt carries the rolledBack flag, so a retry cannot be shown to avoid a double post',
    );
    await batchRollsBack(page);
  });

  test('No raw tool name, JSON or id appears on the cover surface; Mulch and Terminate cover are distinct verbs with distinct results and receipts, never aliases.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: the fleet list prints raw machine ids, and only one verb exists ("Terminate a crop") with no mulch counterpart to contrast it with',
    );
    await noEngineIds(page);
  });

  test('The establishment bonus is previewed when earned and named as missed when the order is wrong, with "No establishment bonus - residue came too late" on the face.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: neither the earned +2.5% nor the missed reason is previewed - the plan tray does not know the mulch/till order semantics',
    );
    await expect(page.getByText(/establishment bonus/i)).toBeVisible();
  });

  test('An unmeasured cover shows "biomass not measured", not 0 kg N.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: no biomass-N estimate exists, so the unmeasured state cannot be distinguished from a zero credit',
    );
    await expect(page.getByText(/biomass not measured/i)).toBeVisible();
  });

  test('The deal (operation, acres, N credit, residue, bonus, litres, hours, dollars) is visible before commit, and the receipt records which operation ran and whether the bonus applied.', async ({
    page,
  }) => {
    await desk(page);
    test.fail(
      true,
      'gap: no termination deal is previewed and no receipt records the operation or whether the bonus applied',
    );
    await expect(
      page.getByRole('region', { name: 'Cover termination deal' }),
    ).toBeVisible();
  });

  test('At 360 px the planner has no horizontal overflow and axe is clean; a test names the mulch-then-till order effect.', async ({
    page,
  }) => {
    const office = await desk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the Cover Termination Planner does not exist; only the Equipment desk can be measured at 360 px, and the order effect has no surface',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/Mulch before tillage/)).toBeVisible();
    await expect(office).toBeVisible();
  });
});
