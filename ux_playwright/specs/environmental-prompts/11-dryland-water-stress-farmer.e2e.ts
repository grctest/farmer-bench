import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Dryland-water-stress farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Field desk with a Drought tab - a
 * soil-water card, an ET demand card, a deficit chart with Ky bands, a
 * dry-spell alert and the harvest water-stress line; a planting moisture fit;
 * and the season recap's drought panel.
 *
 * Analysis (Partially supported): Partially supported. Soil water, rain and a
 * stress percent are visible, but the ET deficit, the Ky stage weighting, the
 * dry-spell overlap and the rainfed framing are invisible, so a dry week and
 * a dry stage look the same.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/dryland-water-stress-farmer):
 * overall READY WITH CAVEATS; 7 stages (1 works through observation/forecast, 2
 * works, 3 works with a stage bias, 4 works, 5 stands alone but readouts assume
 * irrigation, 6 works, 7 consequential not measured); findings 1 high, 2 medium,
 * 2 low.
 */
const prompt = loadPrompt('environmental-prompts/11-dryland-water-stress-farmer.md');

/** The Field desk of the Farm office. */
async function fieldDesk(page: Page) {
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Field desk', exact: true }),
  ).toBeVisible();
  return office;
}

/** The Water desk of the Farm office. */
async function waterDesk(page: Page) {
  await openOffice(page, 'Water & Energy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Water desk' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Soil water, recent rain, ET demand and the dry spell outlook are visible together.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // Soil water already has its gauge on the field board.
    await expect(office.getByText('Soil water', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: soil water and rain are shown on separate surfaces and ET demand is not shown anywhere, so the four reads never sit together; etDemandMm, etActualMm, etDeficitMm and etDeficitFactor are all published but no dashboard module reads them, and get_climate carries no soil moisture, ET or dry-spell fields',
    );
    await expect(office.getByText(/ET demand/i).first()).toBeVisible();
  });

  test('The daily balance updates from infiltration, ET and drainage rather than a fixed moisture.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    test.fail(
      true,
      'gap: the Water desk shows a derived stress percent, but no daily balance from infiltration, ET and drainage - and ET deficit is never published to the client; the soil removes ET at reference et0 while the deficit denominator uses et0 * Kc, so a high-Kc stage books a structural deficit even on a well-watered field (D-1)',
    );
    await expect(office.getByText(/ET deficit/i).first()).toBeVisible();
  });

  test('The deficit is weighted by stage and the sensitive stage is named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    test.fail(
      true,
      'gap: the stress alert names a stage in engine text, but no Ky band or stage weight is shown and the sensitive stage is never named on the water surface; WATER_STRESS_KY publishes corn at overall 1.3, V6_V12 0.4, VT_R1 1.5 and R2_R5 0.8, and those weights are never rendered',
    );
    await expect(office.getByText(/Ky factor/i).first()).toBeVisible();
  });

  test('Irrigation is absent and stated as unavailable, never implied as a rescue.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    // The desk currently always offers an irrigation pass.
    await expect(office.getByText(/Irrigation/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: no surface states that irrigation is unavailable in a rainfed scenario - the Water desk always offers a pass and the rainfed flag is never published; the water-stress alert even tells the player to "check irrigation" in a scenario with no rescue (D-4), and the irrigated counterfactual is a fixed 15% haircut keyed to a boolean (D-3)',
    );
    await expect(
      office.getByText(/This scenario is rainfed: irrigation is not available\./i),
    ).toBeVisible();
  });

  test('The water-stress factor flows into the harvest settlement and the recap explains it.', async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    await expect(
      recap.getByRole('heading', { name: 'Weather and environment' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the harvest explain does not list water stress among its limiters and the recap has no per-stage deficit or yield-loss panel; the settled bushels also carry the stage bias of D-1',
    );
    await expect(recap.getByText(/water stress/i).first()).toBeVisible();
  });

  test('Every forecast dry run shows uncertainty, and any unpublished Ky value shows an unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details').first().click();
    const strip = page.locator('[aria-label="Weather strip"]');
    await expect(strip).toContainText('7-day outlook');
    test.fail(
      true,
      'gap: the run chip carries a length and p(wet tomorrow) but no uncertainty state of its own, and an unpublished Ky value can say nothing because no Ky surface exists; several catalog crops (cover mix, pumpkin) have no Ky table entry at all, so they get no stage weighting',
    );
    await expect(strip.getByText(/sensitivity not published/i)).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on the Drought tab or planting wizard; fields and crops are named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The desk currently identifies the field by its raw engine id.
    await expect(office.getByText('F-001').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Field desk lists the field as the raw engine id F-001, and there is no Drought tab or planting wizard that names it',
    );
    await plainLanguage(page);
    await expect(office.getByText('F-001')).toHaveCount(0);
  });

  test('Soil water, deficit and rain are mm, the stress factor is decimal and percent, and the stand is bounded and defaulted.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(office.getByText(/Season rain .* mm/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the stress factor appears only as a percent - never as a decimal beside it - and no deficit in mm is published to any surface; the stand field is schema-bounded but the moisture-fit verdict is not shown per date',
    );
    await expect(office.getByText(/deficit \d+ mm/i).first()).toBeVisible();
    await expect(office.getByText(/\d\.\d+ \(\d+%\)/).first()).toBeVisible();
  });

  test('The planting preview shows moisture fit, early demand and stage risk before Confirm, and the receipt keeps them.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    test.fail(
      true,
      'gap: the planting preview prints soil water as a bare millimetre figure - no good/marginal/poor fit, no early demand and no stage risk - so the receipt cannot keep them; cropCoefficient also ignores cropId, so the demand behind the fit is stage-only (D-2)',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/moisture fit/i).first()).toBeVisible();
  });

  test('No irrigation control is shown or implied; the note appears once, plainly.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await waterDesk(page);
    await expect(office.getByText(/Irrigation/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the irrigation control is always shown and no rainfed note exists, so the scenario implies a rescue it may not have; the alert copy itself suggests irrigation (D-4)',
    );
    await expect(office.getByText(/rainfed/i).first()).toBeVisible();
  });

  test('A test names the behaviour: the same deficit at flowering costs more than at emergence and the harvest line attributes it to the stage.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldDesk(page);
    test.fail(
      true,
      'gap: no Ky bands, no stage marker and no harvest water-stress line exist, so the same deficit cannot be shown costing more at flowering; today the Kc asymmetry means a well-watered flowering field books a loss anyway (D-1)',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/flowering: high sensitivity/i)).toBeVisible();
  });
});
