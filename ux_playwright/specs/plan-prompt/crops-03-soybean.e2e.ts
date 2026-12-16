import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Soybeans - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the spring plan board rotation suggestion,
 * the Field card at flowering and harvest, the Today card for a shatter-risk
 * day, the Market desk for food-grade and high-oleic channels.
 *
 * Analysis (Partially supported): the engine really banks a 40 lb/ac legume
 * credit at soybean harvest and the Crop desk shows a rotation verdict with a
 * soybean-specific note, but the credit is never presented as next-season
 * value, and the flowering pollination note, shatter warning and 60 lb/bu lot
 * identity that make soybean feel different from corn are scattered details
 * rather than a soybean experience.
 *
 * Results (prompt_results/entity-readiness/crops/soybean): partially
 * functional; findings 1 high, 8 medium, 4 low - the seed-soybean integer-cent
 * floor prices seed above maximum gross revenue (SBA-01), N fixation is never
 * suppressed by abundant soil N (SBA-02), the 70 bu/ac ceiling is a potential
 * baseline rather than a bound (SBA-03) and zoned harvest omits the calibrated
 * shatter rule (SBA-04); economic result not established.
 */
const prompt = loadPrompt('plan-prompt/crops-03-soybean.md');

/** The Crops desk inside the Farm office. */
async function cropDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop desk' }),
  ).toBeVisible();
  return office;
}

/** The plant-soybeans action dialog. */
async function plantSoybeans(page: Page): Promise<Locator> {
  const office = await cropDesk(page);
  await office.getByRole('button', { name: /^Plant Soybeans/ }).first().click();
  const plant = page.getByRole('dialog').last();
  await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
  return plant;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain what the legume credit is and where it went after one soybean season.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Rotation timeline' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the credit is a present-tense number (legume 40 lb/ac) while the rotation timeline explicitly says the legume N credit ledger is not published - nothing says what next spring needs less of. The engine banks the 40 lb/ac credit plus the +2% legume rotation quality at harvest (1,200 C-days, 140,000 seeds/ac, 0.875 stand)',
    );
    await expect(office.getByText(/next season/i).first()).toBeVisible();
  });

  test('The planting dialog shows low starter N, the credit and the pollination flag before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantSoybeans(page);
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no plant case in the deal block - low starter N, the legume-credit preview and the pollination flag are all absent before commitment. SBA-01 also makes the advertised seed-soybean SKU a trap: 140,000 seeds/ac at 1c/seed is $1,400/ac against an $805/ac ceiling gross',
    );
    await expect(plant.getByText(/starter N/i)).toBeVisible();
    await expect(plant.getByText(/pollination/i)).toBeVisible();
  });

  test('Shatter and moisture losses appear as bushels and dollars on the harvest and sale screens.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the calibrated shatter curve is only applied at harvest and reported in details afterwards; the readiness card shows moisture bands but no shatter risk in bu/ac or dollars (0.5 bu/ac per moisture point below 11%; market 13%, storage 11-13%, severe 18%). SBA-04: the zoned harvest path, which is the default mode, omits the shatter rule entirely',
    );
    await expect(office.getByText(/shatter/i).first()).toBeVisible();
  });

  test('A specialty soybean lot only earns its premium after its identity gates are shown as met.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByText('Varieties')).toBeVisible();
    test.fail(
      true,
      'gap: food-grade/high-oleic identity gates (protein, oil, cleanout) are not shown beside the commodity channel - outlets render only on the produce card. SBA-06: the 75c/bu high-oleic premium has gates but no oil/composition test, and SBA-07 leaves the soybean programmes with no allowedCropIds so crop scope is vacuous',
    );
    await expect(office.getByText(/identity gate|high-oleic/i).first()).toBeVisible();
  });

  test('Consecutive soybean plantings visibly raise pathogen pressure.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field conditions' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: continuous-soybean pressure is a generic rotation reason in a desk panel, with no pathogen-pressure figure and no break-crop suggestion in the plant flow (consecutive-corn penalties of -5/-10/-15% are already computed from field history for corn)',
    );
    await expect(office.getByText(/pathogen/i).first()).toBeVisible();
  });

  test("The next season's field plan displays the carried N credit.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Rotation timeline' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the banked credit is not carried into any field plan or ledger view - the rotation timeline refuses it as not published',
    );
    await expect(office.getByText(/carried/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or field/lot id appears on a player surface; the rotation panel and lot card use named fields and lots.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    test.fail(
      true,
      'gap: the rotation list and records print field and lot ids in mono as primary labels instead of named fields and lots',
    );
    await plainLanguage(page);
    await expect(
      page.getByRole('dialog', { name: 'Farm office' }).getByText(/Soybeans/).first(),
    ).toBeVisible();
  });

  test('Population is bounded and unit-labelled (seeds/ac), and the inoculant choice is defaulted with a visible reason rather than silently on.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantSoybeans(page);
    await plant.getByText('More options').click();
    await expect(plant.getByRole('spinbutton').first()).toBeVisible();
    test.fail(
      true,
      'gap: population is an unbounded factor with no seeds/ac unit, and there is no inoculant control at all, let alone a defaulted one with a why (catalog rate is 140,000 seeds/ac at a 0.875 stand)',
    );
    await expect(
      plant.getByRole('checkbox', { name: /inoculant/i }),
    ).toBeVisible();
  });

  test('The planting dialog shows low starter N as intentional next to the credit preview, and the credit is labelled "next season" so it is never read as this season\'s cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantSoybeans(page);
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no starter-N intent, no credit preview and no next-season label exist - the plan cannot separate next season\'s credit from this season\'s cash-after line',
    );
    await expect(plant.getByText(/next season/i)).toBeVisible();
  });

  test('The action ends in a receipt with the credit line, and the N-credit moment is announced as text, not only as a green arrow.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantSoybeans(page);
    await plant.getByRole('button', { name: 'Review' }).click();
    await expect(
      plant.getByRole('button', { name: /^(Do it|Plant)$/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the receipt is generic and prints raw camelCase keys (nitrogenCreditKgHa in kg/ha, not lb/ac) with no next-season credit line and no text announcement',
    );
    await expect(plant.getByText(/nitrogen credit/i)).toBeVisible();
  });

  test("A test names the behaviour: after a soybean sale, next season's field plan shows the carried N credit (and a missing value shows as \"not published\", not zero).", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByRole('heading', { name: 'Rotation timeline' })).toBeVisible();
    test.fail(
      true,
      'gap: no next-season field plan exists, and the current views leave a missing credit blank rather than saying "not published"',
    );
    await expect(office.getByText(/not published/i).first()).toBeVisible();
  });
});
