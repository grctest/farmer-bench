import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Canola / rapeseed (spring) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the early-spring plan board, the planting
 * calibration card, the flowering pollination card, the Harvest banner and
 * the Market desk.
 *
 * Analysis (Partially supported): canola plants, grows, stores and sells in
 * bushels, the engine prices its 0.65 stand, models crusting, applies a
 * stricter oilseed heating gate and denies it the legume quality credit, and
 * the Apiary desk can read pollination overlap, but the guide never tells the
 * tiny-seed story, the pollination badge is hidden because it lives in the
 * produce-only card, the rotation hint can still promise a legume credit canola
 * is excluded from, and hive cost and expected gain are never shown together.
 *
 * Results (prompt_results/entity-readiness/crops/canola): partially functional;
 * findings 4 medium, 3 low - zoned harvest omits the pollination value factor
 * (CAN-01), hives cannot be rented without an apiary (CAN-02), canola has no
 * pest/disease profile (CAN-03) and the canola_oil quality spec is not gated
 * (CAN-04).
 */
const prompt = loadPrompt('plan-prompt/crops-08-canola.md');

/** The Crops desk inside the Farm office. */
async function cropDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop desk' }),
  ).toBeVisible();
  return office;
}

/** The plant-canola action dialog. */
async function plantCanola(page: Page): Promise<Locator> {
  const office = await cropDesk(page);
  await office
    .getByRole('button', { name: /^Plant Canola/ })
    .first()
    .click();
  const plant = page.getByRole('dialog').last();
  await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
  return plant;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain why canola gets no legume credit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Crop guide' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no canola guide page and no exclusion explainer - the rotation hint can still print "legume N credit possible" after alfalfa or a cover mix even though the engine excludes canola from the legume quality credit (LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS, legumeNCreditForCrop returns 0, harvest credit is soybean-only)',
    );
    await expect(office.getByText(/Oilseed is not a legume/)).toBeVisible();
  });

  test('The planting dialog shows the low expected stand as normal, not as a failure.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantCanola(page);
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the 0.65 expected stand is priced only in yield - no surface says a thin stand is the plan, and the plant form has no expected-stand line. The engine converts 5.5 lb/ac x 110,000 seeds/lb = 605,000 seeds/ac and plans 393,250 plants/ac, with a replant trigger at 270,000.',
    );
    await expect(plant.getByText(/65%|0\.65/)).toBeVisible();
    await expect(plant.getByText(/normal for canola/i)).toBeVisible();
  });

  test('The hive decision shows cost and benefit before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await office.getByRole('button', { name: 'Apiary', exact: true }).click();
    await office.getByRole('tab', { name: 'Pollination' }).click();
    await expect(office.getByText('Pollination overlap')).toBeVisible();
    test.fail(
      true,
      'gap: hive need and overlap exist, but no hive cost is shown beside the expected gain - the per-hive fee is computed in the contract registry and never rendered. CAN-02 adds that a grower without an apiary cannot rent hives at all; the factor is capped at 1.075 (at most ~$47/ac) against $125/ac for 20 hives at catalog value.',
    );
    await expect(office.getByText(/cost per hive/i)).toBeVisible();
  });

  test('A damp canola bin visibly self-heats and loses value.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the bin strip shows only a generic heating badge - there is no oilseed-specific self-heating meter, no value lost and no drying/aeration/sale recommendation. The engineering is live: oilseed heating gate 15% / 15 C / 12 h versus grain 20/20/24, at 0.2%/day, with bushel drying available for canola.',
    );
    await expect(office.getByText(/self-heating/i).first()).toBeVisible();
  });

  test('Specialty oil premium is only paid when its gates are met.', async ({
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
      'gap: the canola oil programme has five defined gates but no programme card lists them or their state - the premium appears potential nowhere. CAN-04: the oil_quality_spec document and the oil/FFA band are declared but never read at settlement',
    );
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    await expect(office.getByText(/oil spec|quality gate/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or field/lot id appears on a player surface, and the stand reads as a fraction with a plain-words explanation.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    test.fail(
      true,
      'gap: field and lot ids are printed in mono as primary labels, and the stand card shows emerged versus target without the canola fraction or a plain-words note',
    );
    await plainLanguage(page);
    await expect(page.getByText(/normal for canola/i).first()).toBeVisible();
  });

  test('The seed rate is bounded with a step, and every small-seed number carries its unit (lb/ac, seeds/ac, bags) from preview to settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The catalog card publishes the rate, with its unit.
    await expect(office.getByText(/5\.5 lb\/ac/).first()).toBeVisible();
    const plant = await plantCanola(page);
    test.fail(
      true,
      'gap: seed_units is unitless and unbounded in the plant form - there is no step, no lb/ac label and no bags conversion.',
    );
    await expect(
      plant.getByRole('spinbutton', { name: /rate/i }),
    ).toHaveAttribute('step', /\d+/);
  });

  test('The absent legume credit is shown as an explained gap with the reason, never as a silent zero, and the planting dialog has no phantom credit line.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Rotation timeline' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the exclusion is not explained anywhere; the rotation hint can promise a legume credit after alfalfa or a cover mix, though the engine refuses canola the +2% legume quality credit',
    );
    await expect(office.getByText(/No legume N credit/)).toBeVisible();
  });

  test('The hive decision and planting both end in receipts with cost and cash after.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantCanola(page);
    await plant.getByRole('button', { name: 'Review' }).click();
    test.fail(
      true,
      'gap: the receipts are generic - neither hive booking nor planting names cost and cash after in a canola-specific receipt.',
    );
    await expect(plant.getByText(/cash after/i)).toBeVisible();
  });

  test('The rotation and bin cards are axe-clean, keyboard readable, and the planting dialog has no overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await plantCanola(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names the behaviour: planting canola after a legume renders the exclusion sentence and no credit line.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Rotation timeline' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no exclusion sentence is rendered and the rotation hint can still draw a legume credit line for canola',
    );
    await expect(office.getByText(/No legume N credit/)).toBeVisible();
    await expect(office.getByText(/legume N credit possible/)).toHaveCount(0);
  });
});
