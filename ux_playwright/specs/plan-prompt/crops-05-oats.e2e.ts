import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Oats - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the early-spring plan board ("Oats: first in
 * the ground"), the Today card for a frost warning, the Field card, and the
 * Market desk's feed/food split.
 *
 * Analysis (Partially supported): oats exist in the catalog and the generic
 * crop loop shows the 2.5 bu/ac seed rate, a 32 lb/bu test-weight gauge and
 * the 16% severe gate, but the one thing the prompt is about - the bushel is
 * not a bushel - never becomes a visible conversion chain: the plant form asks
 * for unitless `seed_units`, the "population" gauge reports bushels, and no
 * screen ties 32 lb/bu to pounds, seeds, bags, grade and price.
 *
 * Results (prompt_results/entity-readiness/crops/oats): partially functional;
 * findings 6 medium, 4 low - advertised co-op and CSA oats channels are absent
 * (OA-01), food-grade moisture/test-weight documents are never checked at
 * settlement (OA-02), the 90 bu/ac ceiling is not a bound (OA-03) and the
 * harvest window is advisory (OA-04); economic result not established.
 */
const prompt = loadPrompt('plan-prompt/crops-05-oats.md');

/** The Crops desk inside the Farm office. */
async function cropDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop desk' }),
  ).toBeVisible();
  return office;
}

/** The oats card in the crop catalog. */
function oatsCard(office: Locator): Locator {
  return office
    .getByRole('button', { name: /^Plant Oats/ })
    .locator('..')
    .locator('..');
}

/** The plant-oats action dialog. */
async function plantOats(page: Page): Promise<Locator> {
  const office = await cropDesk(page);
  await office.getByRole('button', { name: /^Plant Oats/ }).first().click();
  const plant = page.getByRole('dialog').last();
  await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
  return plant;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain why oats are seeded in bushels and how the 32 lb/bu weight affects the lot.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The catalog card already prints the oats seed rate in bu/ac.
    await expect(oatsCard(office).getByText('2.5 bu/ac')).toBeVisible();
    test.fail(
      true,
      'gap: there is no "Why bushels?" card and no conversion chain - the glossary defines test weight but nothing ties 32 lb/bu to pounds, seeds, bags, grade and price. The engine already converts 2.5 bu/ac x 32 lb/bu x 15,500 seeds/lb = 1,240,000 seeds/ac',
    );
    await expect(office.getByText(/32 lb\/bu/).first()).toBeVisible();
  });

  test('The planting dialog shows bu/ac, seeds/ac, frost exposure and cost before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantOats(page);
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: seed_units is unitless and crop-dependent, and the form labels neither bu/ac nor seeds/ac; there is no frost line and no cost chain before commitment. The engine accepts a 500,000-1,800,000 seeds/ac band and the frost gate only runs at submit',
    );
    await expect(plant.getByText(/seeds\/ac/i)).toBeVisible();
    await expect(plant.getByText(/frost/i)).toBeVisible();
  });

  test('A damp bin shows mould risk and a concrete airflow or sale recommendation.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the bin strip shows moisture and a heating badge at most - there is no mould-risk meter, no airflow status and no "run airflow / dry / sell now" recommendation with discounts; the Night storage path (wet clock, heating above ~20% / 20 C, mycotoxin) already prices the loss',
    );
    await expect(office.getByText(/mould risk/i).first()).toBeVisible();
  });

  test('Feed and food grade are clearly distinguished with the reason for the grade.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await office.getByRole('button', { name: 'Market', exact: true }).click();
    await expect(
      office.getByRole('heading', { name: 'Price board' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the market shows buyer rows and a grade string, but no feed-versus-food comparison card with each grade requirement and the reason a lot grades one way. OA-01: coop_contract and direct_csa do not list oats; OA-02: the 75c/bu food-grade programme lists moisture_record and test_weight_record but settlement never reads them',
    );
    await expect(office.getByText(/food grade/i).first()).toBeVisible();
  });

  test('The nurse-crop option changes something visible in the field plan.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field conditions' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: intercrop tools and the companion ribbon exist, but nothing states what oats as a nurse crop does to either crop and no oats nurse-crop choice appears in the plant flow',
    );
    await expect(office.getByText(/nurse crop/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or bin id appears on a player surface; bins are chosen by name and the seed chain reads in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    test.fail(
      true,
      'gap: the bin strip and records print raw lot and field ids in mono, and no seed chain exists to read in words',
    );
    await plainLanguage(page);
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('combobox', { name: /bin/i }),
    ).toBeVisible();
  });

  test('Acres and the bu/ac rate are bounded, unit-labelled and defaulted, and an invalid entry is explained at the field instead of clamped.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantOats(page);
    test.fail(
      true,
      'gap: the seed input carries no unit label, no bound and no oat default; invalid values are only rejected by the engine, not explained at the field (the engine band is 500,000-1,800,000 seeds/ac)',
    );
    await expect(
      plant.getByRole('spinbutton', { name: /seed/i }),
    ).toHaveAttribute('min', /\d+/);
  });

  test('The calculator shows the full 32 lb/bu chain with cost and cash after before commitment, and the planting ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantOats(page);
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no seed calculator exists - the chain stops at a server-side seed count, and the receipt is generic with no acres, bags, frost exposure or round spent. The seed SKU itself is sane here: 45c/bu x 2.5 bu/ac = $1.125/ac',
    );
    await expect(plant.getByText(/pounds/i)).toBeVisible();
    await expect(plant.getByText(/bags/i)).toBeVisible();
  });

  test('The bin card\'s mould risk is text plus number, is announced, and a missing sensor value reads "not published", not zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no mould meter on the bin card, so nothing is announced and a missing moisture or temperature reading is simply absent',
    );
    await expect(office.getByText(/not published/i).first()).toBeVisible();
  });

  test('The calculator is axe-clean, keyboard complete and overflow-free at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await plantOats(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no seed calculator; only the generic plant form could be checked for overflow and axe',
    );
    await expect(
      page
        .getByRole('dialog')
        .last()
        .getByRole('status'),
    ).toBeVisible();
  });

  test('A test names the behaviour: entering acres and a bu/ac rate renders pounds, seeds and bags with the 32 lb/bu weight named.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantOats(page);
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no acres or bu/ac entry whose conversion renders pounds, seeds and bags; the only gauge multiplies rate by acres and calls the result "Population (bu)"',
    );
    await expect(plant.getByText(/15,500 seeds\/lb/)).toBeVisible();
  });
});
