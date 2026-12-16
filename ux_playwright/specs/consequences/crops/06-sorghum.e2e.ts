import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Consequence audit: sorghum - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk sorghum field page (stage,
 * boot, moisture, heat), the drought-hedge comparison card that puts sorghum
 * and corn side by side on the same site, the 38 °C heat card, the frost-tail
 * calendar, the header-scope note at harvest and the grain bin page.
 *
 * Analysis (Partially supported): the field card shows stage, GDD progress,
 * soil water against field capacity, pest pressure and compaction, the harvest
 * card labels its moisture estimate, and the sale wizard prices each lot from
 * its own engine quote; but the drought-hedge comparison, the 38 °C heat
 * ceiling, the frost-tail calendar, the header-scope check and the 450¢/bu
 * stamp have no surface, and sorghum's Sep 15-Oct 31 harvest window is unread.
 *
 * Results (prompt_results/consequences/crops/06-sorghum): overall Partially
 * functional; gates 1-3 and 9-10 pass (7 with caveats; 5, 6 and 8 partial);
 * findings 1 high, 3 medium, 1 low - unharvested sorghum leaves no carryover
 * evidence (SO-H1), the harvest window is advisory (SO-M1), the spot base
 * 500 c/bu disagrees with the 450 c/bu reference (SO-M2) and the zoned harvest
 * omits the shatter curve (SO-M3).
 */
const prompt = loadPrompt('consequences/crops/06-sorghum.md');

/** The farm office with the Crops desk open. */
async function cropsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the catalog Plant dialog for one crop and return it. */
async function plantDialog(page: Page, crop: string): Promise<Locator> {
  const office = await cropsDesk(page);
  await office.getByRole('button', { name: `Plant ${crop}` }).click();
  const action = page.getByRole('dialog').last();
  await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
  return action;
}

/** Open the harvest action from the dock and return its dialog. */
async function harvestDialog(page: Page): Promise<Locator> {
  await page.locator('button[data-game-action="harvest"]').first().click();
  const action = page.getByRole('dialog').last();
  await expect(
    action.getByRole('heading', { name: 'Harvest a field' }),
  ).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The drought-hedge card shows sorghum's 0.65 curve against corn's 1.3 in words and numbers.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: the engine hedge is real (WATER_STRESS_KY.sorghum.overall = 0.65 against corn 1.3), but there is no crop-comparison surface at all - the two curves are never put side by side on one site',
    );
    await expect(office.getByText(/0\.65/)).toBeVisible();
    await expect(office.getByText(/1\.3/)).toBeVisible();
  });

  test('The heat card shows the 38 °C ceiling and that loss begins above it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: the 38 °C catalog heat ceiling is not projected to any card; a heat alert reaches the suggestion board without naming the threshold',
    );
    await expect(office.getByText(/38 °C/)).toBeVisible();
    await expect(office.getByText(/loss begins above/i)).toBeVisible();
  });

  test('A late planting shows the projected maturity against the frost tail.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: SO-M1 - no frost-tail calendar exists and projected maturity is not computed anywhere in the client; the Sep 15-Oct 31 harvest window is projected but read only for produce, and the window is advisory rather than a gate',
    );
    await expect(office.getByText(/frost tail/i)).toBeVisible();
    await expect(office.getByText(/projected maturity/i)).toBeVisible();
  });

  test('A header mismatch is caught before harvest.', async ({ page }) => {
    await startFarm(page);
    const action = await harvestDialog(page);
    await expect(action.getByRole('combobox', { name: 'Machine' })).toBeVisible();
    test.fail(
      true,
      'gap: harvest takes a machine and operator only - nothing compares an owned header to the crop before commit',
    );
    await expect(action.getByText(/header/i).first()).toBeVisible();
    await expect(action.getByText(/mismatch/i).first()).toBeVisible();
  });

  test("Sorghum lots settle at 450¢/bu, never corn's price.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      "gap: SO-M2 - no sorghum commodity stamp exists: the 450 c/bu reference and its difference from corn 460 c/bu never appear on any surface, and the spot market base 500 c/bu disagrees with the catalog reference",
    );
    await expect(office.getByText(/450/)).toBeVisible();
  });

  test('Irrigation is bounded, labelled in acre-inches, defaulted from the soil-water shortfall and shows its fuel cost.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.locator('button[data-game-action="irrigate"]').first().click();
    const action = page.getByRole('dialog').last();
    await expect(action.getByRole('heading', { name: 'Irrigate a field' })).toBeVisible();
    // The depth field is unit-labelled, but in millimetres.
    await expect(action.getByText('(MM)')).toBeVisible();
    test.fail(
      true,
      'gap: Gate 7 (pass with caveats) - the depth is entered in millimetres, not acre-inches, with no soil-water-shortfall default and the fuel cost only in the preview; replant has no sorghum trigger row',
    );
    await expect(action.getByText(/acre-in/i)).toBeVisible();
    await expect(action.getByText(/fuel cost/i)).toBeVisible();
  });

  test('The corn header appears disabled with a visible reason, never hidden or silently accepted.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await harvestDialog(page);
    // The corn header is listed today, but selectable.
    const corn = action.getByRole('option', { name: /Corn header/ });
    await expect(corn).toBeAttached();
    test.fail(
      true,
      'gap: the corn header is offered like any other machine, with no disabled state and no mismatch reason.',
    );
    await expect(corn).toBeDisabled();
    await expect(action.getByText(/mismatch|not for this crop/i)).toBeVisible();
  });

  test('The plant dialog shows projected maturity against the frost tail before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await plantDialog(page, 'Sorghum (millet)');
    await expect(action.getByLabel('Target')).toContainText('F-001');
    await expect(action.getByRole('combobox', { name: 'Crop' })).toBeVisible();
    test.fail(
      true,
      'gap: SO-M1 - the plant form has no maturity estimate and no frost-tail band before commitment.',
    );
    await expect(action.getByText(/frost tail/i)).toBeVisible();
    await expect(action.getByText(/maturity/i).first()).toBeVisible();
  });

  test('The sale receipt stamps sorghum\'s 450¢/bu and itemises each moisture and frost discount.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: SO-M2/SO-M3 - no sorghum sale receipt exists on the desk; the lot quote never carries a commodity stamp or itemised moisture and frost discounts, and the zoned harvest omits the generic shatter curve',
    );
    await expect(office.getByText(/450/)).toBeVisible();
    await expect(office.getByText(/frost discount/i)).toBeVisible();
  });

  test('At 360 px the comparison card and calendar do not overflow horizontally and axe is serious/critical clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropsDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: neither the drought comparison card nor the frost calendar exists, so their 360 px reflow and axe state cannot be checked',
    );
    await expect(
      page.getByRole('region', { name: /drought|frost/i }),
    ).toBeVisible();
  });
});
