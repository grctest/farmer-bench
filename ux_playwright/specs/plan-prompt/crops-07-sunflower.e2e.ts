import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Sunflowers - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the plan board on a frost-free field, the
 * flowering pollination card, the Harvest banner and the Market desk's oil
 * contract.
 *
 * Analysis (Partially supported): sunflowers plant, grow, store and sell in
 * pounds, the engine applies a stricter oilseed heating gate and settles
 * shared Sclerotinia with dry beans, and the Apiary desk can book pollination
 * contracts, but the guide never shows ¢/lb, hive cost and expected pounds are
 * never priced together, and the boost is displayed as a settled-looking
 * percentage with no estimate band.
 *
 * Results (prompt_results/entity-readiness/crops/sunflower): partially
 * functional; findings 3 high, 6 medium, 4 low - the 15% severe-moisture gate
 * is skipped at specialty/direct/elevator for pound lots (SUF-01), dry_batch
 * refuses non-bushel lots so wet sunflower cannot be dried (SUF-02) and the
 * haul/elevator path counts pounds as bushels (SUF-03); economic result not
 * established.
 */
const prompt = loadPrompt('plan-prompt/crops-07-sunflower.md');

/** The Crops desk inside the Farm office. */
async function cropDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop desk' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain why sunflowers are priced by weight and not by bushel.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('button', { name: /^Plant Sunflowers/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no sunflower surface in the crop desk shows ¢/lb or lb/ac, and the guide teaches no unit story - the only pound price is a Market desk price-board row. The catalog is pound-native: 2,200 lb/ac ceiling x 25 c/lb = $550/ac gross, 22,000 seeds/ac at a 0.9 stand, and a 28-32 lb/bu test-weight band (midpoint 30) is the only lb<->bu authority',
    );
    await expect(office.getByText(/¢\/lb/).first()).toBeVisible();
  });

  test('The hive cost and pollination boost appear together before commitment and in the season review.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // Pollination contracts exist, but only on the Apiary desk.
    await office.getByRole('button', { name: 'Apiary', exact: true }).click();
    await office.getByRole('tab', { name: 'Pollination' }).click();
    await expect(office.getByText('Pollination overlap')).toBeVisible();
    test.fail(
      true,
      'gap: hive cost and expected pounds are never shown together - the field carries only a factor chip and the Apiary tab has no hive pricing - and the season review has no pollination row. The engine needs 0.5 hives/ac (sensitivity 0.5) and caps the factor at 1.075 (+7.5%, about $41/ac), while 20 hives for 40 acres cost 20 x 25,000c = $5,000 ($125/ac); SUF-08 adds that a grower with no apiary cannot rent hives at all',
    );
    await expect(office.getByText(/hive cost/i)).toBeVisible();
  });

  test('A bloom-time spray beside hives produces a clear warning and a consequence.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field conditions' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the bee hazard appears as a chip only after a bloom spray; the spray form is generic and warns nothing before confirmation. The whole-field harvest already multiplies beeHazardYieldFactor, but the zoned path omits it (SUF-04)',
    );
    await expect(office.getByText(/bee hazard/i).first()).toBeVisible();
  });

  test('The shared Sclerotinia risk with dry beans appears in the rotation decision.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Rotation timeline' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the engine settles Sclerotinia for both crops at harvest, but the shared-pathogen note is dry-bean-only and the rotation panel shows a generic reason. Sunflower and dry bean share the sclerotinia host group with a priced 2-year rotation interval, and SUF-09 leaves sunflower without the Sclerotinia spray-window alert dry bean gets',
    );
    await expect(office.getByText(/Sclerotinia/i).first()).toBeVisible();
  });

  test('A damp sunflower lot visibly self-heats and loses value.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Bins & dryer' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: damp-oilseed danger is scattered across a storage hint, a badge and a bin strip instead of one bin card that leads with self-heating, a temperature trend and value lost. The oilseed heating path is stricter than grain (15% moisture / 15 C / 12 h versus 20/20/24) and burns 0.2%/day, but SUF-02 means a wet pound lot can never be dried',
    );
    await expect(office.getByText(/self-heating/i).first()).toBeVisible();
  });

  test('Specialty oil settlement only pays the premium when its quality gates are met.', async ({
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
      'gap: the contract book and buyer board exist, but there is no sunflower-specific quality-gate card with the premium and the reason a lot qualifies or fails. SUF-07: the sunflower_oil programme declares an oil_spec document and forfeits the premium below 40% oil or above 2% FFA, but no code reads an oil or FFA value',
    );
    await expect(office.getByText(/quality gates?/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or provider id appears on a player surface; hive providers are chosen by name.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    test.fail(
      true,
      'gap: field and lot ids are printed in mono as primary labels, and there is no hive provider picker at all',
    );
    await plainLanguage(page);
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('combobox', { name: /provider/i }),
    ).toBeVisible();
  });

  test('Hive count is bounded and defaulted, and every price carries its unit in pounds and ¢/lb from preview to settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByRole('heading', { name: 'Harvest readiness' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no hive stepper and no ¢/lb on any crop surface - the pound unit only appears at the market board',
    );
    await expect(
      office.getByRole('spinbutton', { name: /hives/i }),
    ).toHaveAttribute('max', /\d+/);
  });

  test('The hive cost and the estimated boost are shown together before commitment, with the boost marked as an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field conditions' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the pollination chip prints a factor and labels its authority "settled" - there is no range, no "estimated" word and no hive cost beside it, although the engine bounds the factor to 0.925-1.075',
    );
    await expect(office.getByText(/estimated/i).first()).toBeVisible();
  });

  test('The hive booking ends in a receipt, and a missing moisture or test-weight value reads "not published", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByRole('heading', { name: 'Bins & dryer' })).toBeVisible();
    test.fail(
      true,
      'gap: hive booking is a generic action receipt with no hives, provider, placement or boost line, and missing lot values are simply absent rather than "not published"',
    );
    await expect(office.getByText(/not published/i).first()).toBeVisible();
  });

  test('The pollination and lot cards are axe-clean, keyboard complete and overflow-free at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no pollination card or hive stepper with a live region; only the crop desk could be checked for overflow and axe',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('status'),
    ).toBeVisible();
  });

  test('A test names the behaviour: the hive preview prices the expected boost against the hive cost and the receipt repeats both.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field conditions' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no hive preview exists, so neither the boost price nor its repeat on a receipt can be asserted',
    );
    await expect(office.getByText(/expected extra pounds/i)).toBeVisible();
  });
});
