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
 * Consequence audit: oats - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crops desk oats field page (stage, boot,
 * moisture, N), the seed tile that shows 2.5 bu/ac against the 32 lb/bu basis,
 * the nurse-crop card with the companion and its termination option, the
 * harvest-and-straw card, and the high-airflow bin page.
 *
 * Analysis (Partially supported): the crop card already shows the 2.5 bu/ac
 * seed rate in bushels, the companion ribbon names a standing nurse crop, the
 * harvest card labels its moisture estimate, and the lot passport shows test
 * weight, ventilation and mycotoxin risk; but the 32 lb/bu basis never appears
 * beside the seed, the nurse-crop termination outcome is not stated,
 * high-airflow storage is a bare field, the feed-versus-milling outlet is not
 * shown for grain, and the oats harvest window is unread.
 *
 * Results (prompt_results/consequences/crops/05-oats): overall Partially
 * functional; gates 1-3 and 7-10 pass (5 with partial carryover evidence; 4
 * and 6 partial); findings 1 high, 3 medium, 2 low - unharvested oats leaves no
 * carryover evidence (OO-H1), the harvest window is advisory (OO-M1), field
 * DON never reaches an oats lot (OO-M2) and the spot base 350 c/bu disagrees
 * with the 400 c/bu catalog reference (OO-L2).
 */
const prompt = loadPrompt('consequences/crops/05-oats.md');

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
  test('Seed is shown and charged in bushels at the 32 lb/bu basis on plant and replant.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The seed rate is already in bushels.
    await expect(office.getByText('2.5 bu/ac').first()).toBeVisible();
    test.fail(
      true,
      'gap: the engine uses the 32 lb/bu basis consistently for seed conversion, handling and grade, but the basis never appears beside the seed, and the plant dialog shows a generic seed-units field rather than a bushel preview with stock after and cost',
    );
    await expect(office.getByText(/32 lb\/bu/).first()).toBeVisible();
  });

  test('A terminated nurse crop mints no grain or straw.', async ({ page }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Field conditions')).toBeVisible();
    test.fail(
      true,
      'gap: the engine keeps the nurse companion as a separate intercrop record that cannot mint a grain lot, but the ribbon only names it and the N-credit timing - it never states that termination yields no grain or straw, and shows no light or water cost',
    );
    await expect(office.getByText(/nurse crop/i).first()).toBeVisible();
    await expect(office.getByText(/no grain/i).first()).toBeVisible();
  });

  test('Test weight and mould grade are visible before the sale.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: OO-M2/OO-L2 - test weight is a sale-lot gauge only and the bin strip carries no mould grade, so neither is visible before the sale; field Fusarium/DON truth never reaches an oats lot and the spot base 350 c/bu disagrees with the catalog 400 c/bu',
    );
    await expect(office.getByText(/test weight/i).first()).toBeVisible();
    await expect(office.getByText(/mould grade/i).first()).toBeVisible();
  });

  test('High-airflow storage shows its effect on grade over time.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: Gate 6 (Partial) - airflow is on/off in the lot passport and a dropdown inside the storage form; no card shows the mould-risk estimate at a chosen airflow over time',
    );
    await expect(office.getByText(/airflow/i).first()).toBeVisible();
    await expect(office.getByText(/grade/i).first()).toBeVisible();
  });

  test('Grain and straw settle once each.', async ({ page }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Harvest readiness')).toBeVisible();
    test.fail(
      true,
      'gap: Gate 8/Gate 9 settle grain and straw once in the engine, but the straw chain has no panel - strawFate and the straw-yielding flag are unread and the straw lot is not grouped with its grain lot',
    );
    await expect(office.getByText(/straw/i).first()).toBeVisible();
    await expect(office.getByText(/settle/i).first()).toBeVisible();
  });

  test('Seed is bounded to available bushels, defaults to acres x 2.5 bu/ac and shows the 32 lb/bu basis beside the field.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await plantDialog(page, 'Oats');
    await expect(action.getByLabel('Target')).toContainText('F-001');
    await expect(action.getByText(/Whole number · 0 or more/)).toBeVisible();
    test.fail(
      true,
      'gap: the seed field is a generic whole-number input, not bounded to available bushels, with no acres x 2.5 bu/ac default and no 32 lb/bu basis beside the field',
    );
    await expect(action.getByText(/32 lb\/bu/)).toBeVisible();
    await expect(action.getByText(/2.5 bu\/ac/)).toBeVisible();
  });

  test('Companion choices are a picker; an ineligible companion is disabled with its reason in text.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Crop catalog')).toBeVisible();
    test.fail(
      true,
      'gap: no companion picker exists on the Crops desk, and the catalog declares oats interseed_allowed: false with no reason shown',
    );
    await expect(
      office.getByRole('combobox', { name: /companion|nurse/i }),
    ).toBeVisible();
  });

  test('The harvest dialog ends in a receipt with grain and straw lines and does not vanish into a toast.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await harvestDialog(page);
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: OO-M3 - the harvest dialog is a generic tool form: no grain or straw receipt lines exist on it, and the zoned harvest omits the generic shatter curve',
    );
    await expect(action.getByText(/grain/i)).toBeVisible();
    await expect(action.getByText(/straw/i)).toBeVisible();
  });

  test("The bin dialog shows airflow's effect on the mould-risk estimate before drying is confirmed.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    await expect(office.getByText('Bins & dryer')).toBeVisible();
    test.fail(
      true,
      'gap: there is no bin dialog on the Crops desk and no mould-risk estimate as a function of airflow and moisture in the storage projection',
    );
    await expect(
      office.getByRole('spinbutton', { name: /airflow/i }),
    ).toBeVisible();
    await expect(office.getByText(/mould risk/i).first()).toBeVisible();
  });

  test('At 360 px the nurse-crop card and bin page do not overflow horizontally and axe is serious/critical clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropsDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: neither a nurse-crop card nor a bin dialog exists, so their 360 px reflow and axe state cannot be checked',
    );
    await expect(
      page.getByRole('region', { name: /nurse|bin/i }),
    ).toBeVisible();
  });
});
