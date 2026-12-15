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
 * Subsoiler - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Break the hardpan" card when deep
 * compaction is detected, a Deep Tillage Planner, a fuel-cost warning and a
 * root-zone benefit card next season.
 *
 * Analysis (Partially supported): the engine has a real deep-rip seam (depth
 * must reach below 25 cm, shank spacing changes relief, deep passes raise draft
 * fuel), but the dashboard hides it: the deep arguments sit under "More
 * options", there is no compaction profile, no moisture-window verdict and no
 * shallow-pass fuel compare, so the expensive, high-stakes pass is the least
 * explained one.
 */
const prompt = loadPrompt('plan-prompt/equipment-19-subsoiler.md');

/** The Equipment desk. The subsoiler is not in the opening fleet. */
async function desk(page: Page): Promise<Locator> {
  await openOffice(page, 'Equipment');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The dealer list with the subsoiler selected, showing its compare table. */
async function shopRow(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Shop', exact: true }).click();
  const shop = page.getByRole('dialog', { name: 'Farm shop' });
  await shop.getByRole('button', { name: 'equipment', exact: true }).click();
  await shop.locator('ul button', { hasText: 'Subsoiler' }).first().click();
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
  test('A student can relieve deep compaction without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const shop = await shopRow(page);
    await expect(shop.getByText('Subsoiler').first()).toBeVisible();
    await plainLanguage(page);
    await shop.getByRole('button', { name: 'Close' }).click();
    await desk(page);
    const action = await openTool(page, 'Prep a field (till)');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: there is no compaction diagnosis on the tillage surface - no layer strip, hardpan depth or "roots restricted" line, so the deep pass cannot be aimed',
    );
    await expect(
      page.getByRole('region', { name: 'Deep Tillage Planner' }),
    ).toBeVisible();
  });

  test('The fuel cost and the expected benefit are both shown before confirming.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    const action = await openTool(page, 'Prep a field (till)');
    await expect(
      action.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the preview shows the dry-run cost only - there is no shallow-pass fuel compare and no relief estimate beside it',
    );
    await expect(
      action.getByRole('region', { name: 'Fuel compare' }),
    ).toBeVisible();
    await expect(action.getByText(/relief/i)).toBeVisible();
  });

  test('A pass too shallow to reach the layer is called out.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    const action = await openTool(page, 'Prep a field (till)');
    await expect(
      action.getByRole('spinbutton', { name: 'Depth cm' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: at a depth above the layer the engine simply gets small deepReach - nothing in the UI says "no relief" before commit',
    );
    await expect(
      action.getByText(/stops above the hardpan/i),
    ).toBeVisible();
  });

  test('Wet or frozen ground is refused with a next window.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The soil-water gauge and trafficability are real on the field board.
    await expect(
      office.getByRole('region', { name: 'Field environment for F-001' }),
    ).toBeVisible();
    await expect(office.getByText('Soil water')).toBeVisible();
    test.fail(
      true,
      'gap: moisture is a soil-water gauge, not a deep-work window - no verdict ties it to the till pass and no next window is offered',
    );
    await expect(office.getByText(/Wet soil smears/i)).toBeVisible();
  });

  test('The compaction profile and the crop response are inspectable afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    test.fail(
      true,
      'gap: only a compaction warning string exists in field conditions - no vertical profile, no before/after, and no next-season rooting note',
    );
    await expect(
      page.getByRole('region', { name: 'Compaction profile' }),
    ).toBeVisible();
  });

  test('Fuel, hours, condition and cash change exactly once per pass.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    test.fail(
      true,
      'gap: no deep-tillage receipt shows fuel, hours, condition and cash settling exactly once',
    );
    await expect(
      page.getByRole('region', { name: 'Settled deep-tillage receipt' }),
    ).toBeVisible();
  });

  test('Retrying a rejected pass does not double-charge or double-rip.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: a failed batch is not rolled back for the player - no receipt carries the rolledBack flag, so a retry cannot be shown to avoid a double post',
    );
    await batchRollsBack(page);
  });

  test('No raw tool name, JSON or id appears on the deep-tillage surface; depth, spacing and field are chosen from labelled controls.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    test.fail(
      true,
      'gap: the fleet list prints raw machine ids, and the deep arguments (deepDepthCm, shankSpacingCm) are raw schema fields under "More arguments" - no labelled depth or spacing control exists',
    );
    await noEngineIds(page);
  });

  test('Depth and shank spacing are bounded, unit-labelled and defaulted to the compaction layer and the catalog recommendation.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    const action = await openTool(page, 'Prep a field (till)');
    await expect(
      action.getByRole('spinbutton', { name: 'Depth cm' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no shank-spacing control, no compaction-layer default and no catalog recommendation - the deep arguments are hidden behind "More arguments"',
    );
    await expect(
      action.getByRole('spinbutton', { name: /Shank spacing/ }),
    ).toBeVisible();
  });

  test('The fuel compare is visible above the primary button, and compaction relief is labelled an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    const action = await openTool(page, 'Prep a field (till)');
    await expect(
      action.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no fuel compare sits above the primary button, and relief is never shown - so it is never labelled an estimate either',
    );
    await expect(
      action.getByRole('region', { name: 'Fuel compare' }),
    ).toBeVisible();
  });

  test('A depth that stops above the hardpan shows "no relief", and an unmeasured moisture reading shows "unknown", never dry.', async ({
    page,
  }) => {
    await startFarm(page);
    await desk(page);
    const action = await openTool(page, 'Prep a field (till)');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: neither verdict exists - the layer is not published, so depth cannot be compared with it, and the moisture reading has no unknown state on the till form',
    );
    await expect(action.getByText(/no relief/i)).toBeVisible();
  });

  test('At 360 px the planner has no horizontal overflow and axe is clean; a test names the too-shallow verdict.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the Deep Tillage Planner does not exist; only the Equipment desk can be measured at 360 px',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: 'Deep Tillage Planner' }),
    ).toBeVisible();
  });
});
