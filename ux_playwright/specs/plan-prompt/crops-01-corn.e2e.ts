import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Corn (field) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the spring plan board ("Corn fits River
 * Bottom"), the Field card, the Today checklist, the Harvest banner, the
 * Market desk and the Storage tab.
 *
 * Analysis (Partially supported): corn has a real end-to-end toolchain and the
 * dashboard already reads field stress and risk chips, planting windows,
 * soil-temperature gate, rotation effect, harvest moisture bands, nitrogen
 * uptake and storage lot passports, but the corn guide is a generic crop card,
 * the planting preview openly says the insurance deadline is not published,
 * the spray form has no pollinator adjacency, and the bin and sale surfaces do
 * not tie a yield loss to a named cause or a graded ticket to the price the
 * student receives.
 *
 * Results (prompt_results/entity-readiness/crops/corn): partially functional;
 * findings 1 medium, 7 low - green snap cannot occur because `greenSnapFactor`
 * has no caller (CG-01), the harvest window is advisory rather than enforced
 * (CG-06) and every corn magnitude carries low-confidence provenance (CG-08);
 * economic result not established.
 */
const prompt = loadPrompt('plan-prompt/crops-01-corn.md');

/** The Crops desk inside the Farm office. */
async function cropDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop desk' }),
  ).toBeVisible();
  return office;
}

/** The plant-corn action dialog, opened from the corn catalog card. */
async function plantCorn(page: Page): Promise<Locator> {
  const office = await cropDesk(page);
  await office.getByRole('button', { name: /^Plant Corn/ }).first().click();
  const plant = page.getByRole('dialog').last();
  await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
  return plant;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can go from empty field to sold corn without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // Corn is in the catalog with its plant verb and guide entry.
    await expect(office.getByRole('button', { name: /^Plant Corn/ }).first()).toBeVisible();
    await expect(office.getByRole('heading', { name: 'Crop guide' })).toBeVisible();
    test.fail(
      true,
      'gap: the corn guide is a generic crop card - no season ribbon, no likes/struggles chips, no rotation-memory explainer and no "What can go wrong" checklist, so the plant -> tend -> harvest -> store -> sell loop is not taught. The catalog already carries the season: 1,425 GDD (base 10 / upper 30), Apr 15-Jun 5 planting with Apr 25-May 20 optimum, Sep 20-Nov 10 harvest, 33,500 seeds/ac at 0.955 stand, 220 bu/ac ceiling, 460c/bu spot',
    );
    await expect(office.getByText(/This crop likes/)).toBeVisible();
  });

  test('The planting dialog shows the window position, soil-temperature gate and insurance deadline before the player commits.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await office.getByRole('button', { name: 'Guided season' }).click();
    await expect(
      office.getByRole('region', { name: 'Crop season' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: the preview reads the crop already on the field, so an empty field never shows the planting window, optimum band or 10 °C soil-temperature gauge; the insurance deadline is printed as 'not published to this view' although the engine knows the RMA final day (151, May 31) and applies FINAL_PLANTING_VOID_FACTOR 0.7 after it",
    );
    await expect(office.getByText(/Insurance deadline/)).toBeVisible();
  });

  test('Every yield-loss event has a named cause, a magnitude and a suggested response in the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // Stress and risk chips are real, but a loss is only explained when an
    // alert happens to name it.
    await expect(
      office.getByRole('heading', { name: 'Field conditions' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: yield-loss causes come only from alert text - a loss with no alert has no named cause and there is no "why this yield" expander on the harvest result. CG-01: green snap (V8-V12 wind) is a named corn risk whose helper is never called, so that loss cannot even be attributed',
    );
    await expect(office.getByText(/why this yield/i)).toBeVisible();
  });

  test('The harvest panel previews moisture, shrink, drying cost and storage risk before the combine is booked.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The moisture gauge and its bands are published.
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the panel shows moisture and reasons only - no shrink, drying cost or storage-risk preview is priced before the combine is booked. The published bands are 15-20% market, 13-15% safe storage, 22% severe gate and 56 lb/bu test weight, with drying fuel 0.02 gal/bu per moisture point',
    );
    await expect(office.getByText(/Safe storage \d+-\d+%/)).toBeVisible();
    await expect(office.getByText(/drying cost/i)).toBeVisible();
  });

  test('A badly stored lot visibly loses value, and the bin card explains why.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByRole('heading', { name: 'Bins & dryer' })).toBeVisible();
    test.fail(
      true,
      'gap: the bin strip is a status board - a lot shows moisture and a heating badge at most, with no spoilage clock, value loss or cost of each option (dry, aerate, sell now, hold). Storage is real engine-side: Night decay lowers grade and bushels, heating risk fires above ~20% moisture and 20 C, and a mixed bin spreads spoilage',
    );
    await expect(office.getByText(/spoilage/i).first()).toBeVisible();
  });

  test('Every sale channel shows the same graded settlement the player actually receives, and no caller-supplied price path exists in the UI.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the guided sale shows an estimate ladder and the record detail a settlement estimate, but there is no graded ticket (grade, test weight, dockage, shrink) matching what the student receives. The engine already settles every outlet through one lot-price authority (settledLotPriceCents) with no caller price',
    );
    await expect(office.getByText(/test weight/i).first()).toBeVisible();
  });

  test('A rejected or unsellable lot has a defined next action and never turns into unexplained cash.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByRole('heading', { name: 'Bins & dryer' })).toBeVisible();
    test.fail(
      true,
      'gap: the lot card explains nothing when a lot is unsellable - there is no reason, no drying/haircut/feed-diversion choice and no hard stop. The engine already refuses lots above the 22% severe gate with ELEVATOR_REJECTED and the manage_storage/dry_batch path, prices an unsigned contract at CONTRACT_FALLBACK_FACTOR 0.8, and CG-04 leaves the harvest-mint cleanout gate unwired',
    );
    await expect(office.getByText(/unsellable|rejected/i).first()).toBeVisible();
  });

  test('A flowering spray beside hives shows the hazard before the player confirms.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field conditions' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the engine prices bee-hazard exposure (beeHazardYieldFactor 0.88 at harvest) and the Sprayer care card lists bloom alerts, but the spray decision dialog names neither the hives nor the fields',
    );
    await expect(office.getByText(/bee hazard/i)).toBeVisible();
  });

  test('Replaying the same season reproduces the same rotation penalty and the same storage outcome for the same choices.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // Rotation memory is published per field with its penalty factor.
    await expect(
      office.getByRole('heading', { name: 'Rotation timeline' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no replay surface or determinism receipt - the same seed is not exposed with the rotation and storage outcomes to compare across runs; CG-08 also marks every corn magnitude as low-confidence provenance, so a replay can repeat the wiring but not yet a calibrated result',
    );
    await expect(office.getByText(/same seed/i)).toBeVisible();
  });

  test('No raw tool name, lot id or JSON appears on the field card or the grain ticket; ids live only in hover titles.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    test.fail(
      true,
      'gap: field and lot ids are printed in mono as primary labels (the rotation list, bin strip and records), not tucked into hover titles',
    );
    await plainLanguage(page);
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .locator('span.font-mono')
        .first(),
    ).toHaveAttribute('title', /./);
  });

  test("The planting dialog's inputs are bounded, unit-labelled and defaulted, and the soil-temperature gate is shown before Confirm.", async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantCorn(page);
    // The generic form offers the optional agronomy inputs under More options.
    await expect(plant.getByText('More options')).toBeVisible();
    test.fail(
      true,
      'gap: the plant form has only optional variety, seed lot, population factor and depth - no bounds, no unit labels, no hybrid defaults and no soil-temperature gate before Confirm. The engine clamps the chosen variety GDD into the stand, band-checks seed populations per crop, and refuses planting below the calibrated 10 C soil gate',
    );
    await plant.getByText('More options').click();
    await expect(
      plant.getByRole('spinbutton', { name: /population/i }),
    ).toHaveAttribute('min', /\d+/);
  });

  test('Every number on the harvest panel and market desk is unit-labelled, and every projection is marked as an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    // The moisture gauge carries its % unit and its estimate label.
    await expect(office.getByText(/^Moisture/).first()).toBeVisible();
    await expect(office.getByText(/%/).first()).toBeVisible();
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('Planting and selling each end in an in-dialog receipt, not a toast.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantCorn(page);
    await plant.getByRole('button', { name: 'Review' }).click();
    // The review step is in-dialog, before the receipt.
    await expect(
      plant.getByRole('button', { name: /^(Do it|Plant)$/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the receipt stage is the generic one and prints raw camelCase keys and unformatted values, with no "Plant another field" beside "Done"',
    );
    await expect(plant.getByText(/harvest window/i)).toBeVisible();
  });

  test('A 360 px render of the planting dialog has no horizontal overflow, and axe reports no serious or critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await plantCorn(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('The harvest panel previews moisture, shrink, drying cost and storage risk before the combine is booked. - moisture estimate keeps its label', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    const moisture = office.getByText(/^Moisture/).first();
    await expect(moisture).toBeVisible();
    // The label must keep saying so whenever the reading is projected.
    await expect(moisture).toHaveText(/^Moisture( \(estimate\))?$/);
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });
});
