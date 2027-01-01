import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../../support/probes.ts';

/**
 * Consequence audit: annual cut flowers - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk flower card (stage, GDD,
 * cuts taken, bloom window), the pollination card, the irrigation and nitrogen
 * panel, the cooler board (occupancy, temperature, vase life), the cutting crew
 * dialog, and the florist settlement screen.
 *
 * Analysis (Partially supported): the field stand card already reports cuts
 * taken, GDD to the next cut and the cut tool, and the florist bench carries
 * grade mix, vase life, cooler readings, demand headroom, the sale gate and the
 * grade ladder, but the four cut windows, bloom readiness, hive and pollination
 * on the flower card, a per-shelf cooler board, a lot-level hold and settle
 * flow, and a grade estimate before the cut are missing.
 *
 * Results (prompt_results/consequences/crops/16-cut-flowers): overall Partially
 * functional; gates 1-3, 6 and 9 met (5 and 8 with defects; 4, 7 and 10
 * partially met); findings 2 high, 2 medium, 1 low - a one-year flower stand is
 * not expired at the year boundary and its cut allowance renews (CF-01), cut
 * labour, PPE and shift-cap preconditions are advisory at completion (CF-02)
 * and a partial settlement force-culls the remainder (CF-03).
 */
const prompt = loadPrompt('consequences/crops/16-cut-flowers.md');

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

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('All four cut windows are gated; a cut outside the window is rejected or priced.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Stand & replant')).toBeVisible();
    test.fail(
      true,
      'gap: CF-05 - the cutting windows are catalog truth enforced at harvest but never projected, so no window can be shown or refused with the next one named, and the deadline is not observable before it closes.',
    );
    await expect(office.getByText(/cut window/i).first()).toBeVisible();
    // Four windows, four cuts: the card must show the counter out of four.
    await expect(office.getByText(/of 4 cuts|four cuts/i).first()).toBeVisible();
    await expect(office.getByText(/next window/i)).toBeVisible();
  });

  test('Pollination, water and nitrogen stress reach the grade, not just the display.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: Gate 4 (Partially met) - pollination is keyed to hives, never to the flower field, and no stress reading is tied to a grade decision.',
    );
    await expect(office.getByText(/pollination chip/i)).toBeVisible();
    await expect(office.getByText(/grade/i).first()).toBeVisible();
  });

  test('The cooler temperature, capacity and vase life are visible before a sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: the cooler is an aggregate on the florist bench with no capacity against the season\'s cuts and no per-shelf warm-hold warning; the hold is only a storage-action option, not a lot-level Hold.',
    );
    await expect(office.getByText(/cooler/i).first()).toBeVisible();
    await expect(office.getByText(/vase life/i).first()).toBeVisible();
  });

  test('A cull bunch lot is refused at every outlet and disposes once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: CF-03 and Gate 8 (Met with one settlement-truth defect) - the bench has no Dispose entry for a cull lot and no outlet list repeats the refusal, and a partial settlement force-culls the untouched remainder while a zero-priced settlement still records and blocks retry.',
    );
    await expect(office.getByText(/cull/i).first()).toBeVisible();
    await expect(office.getByRole('button', { name: /Dispose/ }).first()).toBeVisible();
  });

  test('The four-cut counter, cull grades and florist demand settlements survive the year boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: CF-01 and Gate 5 (Met, with one year-boundary defect) - no year-boundary carry line shows the four-cut counter, cull grades or demand settlements, and a one-year stand is not expired while its cut allowance renews.',
    );
    await expect(office.getByText(/cut count|four cuts/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on a player surface; `hold_flowers` and `settle_florist_demand` live only in a title.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Crop desk')).toBeVisible();
    test.fail(
      true,
      'gap: the desk still prints raw tool names (get_nutrient_status, get_nitrogen_balance) and machine ids; hold_flowers and settle_florist_demand are only reachable inside generic storage and florist forms.',
    );
    await noEngineIds(page);
  });

  test("Plant's date is bounded to days 91-140 and defaulted inside the window; water, nitrogen, temperature and vase life are unit-labelled, and the price is marked as an estimate until it settles.", async ({
    page,
  }) => {
    await startFarm(page);
    const action = await plantDialog(page, 'Cut flowers — repeat-cut bouquet flowers');
    await expect(action.getByLabel('Target')).toContainText('F-001');
    await expect(action.getByText(/Whole number · 0 or more/)).toBeVisible();
    test.fail(
      true,
      'gap: the plant form has no date control, and no water, nitrogen, temperature or vase-life readout is unit-labelled or marked an estimate.',
    );
    await expect(action.getByLabel(/plant date/i)).toBeVisible();
    await expect(action.getByText(/estimate/i).first()).toBeVisible();
  });

  test('The sale gate shows demand headroom, the cooler hold and the grade next to the choice before the sale is confirmed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: the florist bench has a gate, but no flower sale gate is visible on the desk - headroom, cooler hold and grade are not shown beside the choice before confirm.',
    );
    await expect(office.getByText(/headroom/i).first()).toBeVisible();
    await expect(office.getByText(/cooler hold/i)).toBeVisible();
  });

  test('The settlement ends in an in-dialog receipt with the excluded culls and the cash line.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: CF-03 - the settlement receipt carries money lines only, with no excluded-cull section and no in-dialog grade summary.',
    );
    await expect(office.getByText(/excluded culls/i)).toBeVisible();
    await expect(office.getByText(/^cash/i)).toBeVisible();
  });

  test('A disabled Cut or Sell names its reason in text; a test names the reason and the next action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: CF-05 - no Cut or Sell control on the flower surface carries a disabled reason, and no next action is named beside it.',
    );
    await expect(
      office.getByRole('button', { name: /^Cut/ }).first(),
    ).toBeDisabled();
    await expect(office.getByText(/window closed|opens day/i)).toBeVisible();
  });

  test('At 360 px the cooler board has no horizontal overflow and axe is clean of serious or critical violations with the sale gate open.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropsDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no cooler board and no flower sale gate dialog on the Crops desk to open.',
    );
    await expect(page.getByRole('region', { name: /cooler/i })).toBeVisible();
  });
});
