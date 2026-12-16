import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Sorghum (millet) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the plan board on a hot, dry field
 * ("Sorghum tolerates this ground better than corn"), the Field card
 * heat/drought chips, the Harvest banner and the Market desk.
 *
 * Analysis (Partially supported): sorghum grows through the same generic crop
 * loop with its warm window, 56 lb/bu handling and corn-header scope already in
 * the catalog, but the drought-hedge decision has no field-fit comparison, no
 * heat-ceiling chip and no confidence note, and the engine's own generic-stage
 * fallback flag (`kyStageFallback`) is projected and then never shown - which
 * is exactly the honesty the prompt demands.
 *
 * Results (prompt_results/entity-readiness/crops/sorghum): partially
 * functional; findings 7 medium, 3 low - three of four advertised sale
 * channels are absent (SG-01), the seed SKU prices above maximum gross revenue
 * (SG-02), the 110 bu/ac ceiling is not a bound (SG-03), the harvest window is
 * advisory (SG-04) and ip_sorghum has no allowedCropIds (SG-07); economic
 * result not established.
 */
const prompt = loadPrompt('plan-prompt/crops-06-sorghum.md');

/** The Crops desk inside the Farm office. */
async function cropDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop desk' }),
  ).toBeVisible();
  return office;
}

/** The plant-sorghum action dialog. */
async function plantSorghum(page: Page): Promise<Locator> {
  const office = await cropDesk(page);
  await office
    .getByRole('button', { name: /^Plant Sorghum/ })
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
  test('A student can explain the sorghum drought hedge and when it should beat corn.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('button', { name: /^Plant Sorghum/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the guide is the generic crop card - there is no heat-ceiling dial, no water-response chart and no corn-versus-sorghum explanation of the hedge. The engine already has an explicit sorghum Ky of 0.65 overall (flatter than corn 1.3 overall / 1.5 at VT-R1) and a 38 C heat ceiling with 2-4%/day flowering loss.',
    );
    await expect(office.getByText(/drought hedge/i)).toBeVisible();
  });

  test("The comparison screen uses this field's soil and weather, not a generic claim.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // Field-level soil and stress data is published on the desk...
    await expect(
      office.getByRole('heading', { name: 'Field conditions' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no comparison component exists at all - get_crop_guide returns one requested crop at a time, so there is no field picker and no per-field corn/sorghum bands.',
    );
    const compare = office.getByRole('region', { name: /Compare/ });
    await expect(compare).toBeVisible();
    await expect(compare.getByRole('combobox', { name: /field/i })).toBeVisible();
  });

  test('Any non-crop-specific drought response is visibly labeled as an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field conditions' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: waterStressKy and kyStageFallback are in every field observation, but the desk renders only a water-stage multiplier - a generic curve and a sorghum-specific one look identical. The 38 C ceiling and Ky 0.65 are live engine facts, so the missing piece is the confidence note, not the response.',
    );
    await expect(office.getByText(/estimated/i).first()).toBeVisible();
    await expect(office.getByText(/generic stage/i).first()).toBeVisible();
  });

  test('A heat event inside the ceiling is explained differently from one above it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field conditions' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: floweringHotDays is projected but unrendered, and the 38 °C ceiling exists only as a GDD upper cutoff in the catalog plus the flowering heat rule - no chip distinguishes inside from above.',
    );
    await expect(office.getByText(/38 °C/).first()).toBeVisible();
  });

  test('The corn header is accepted for sorghum harvest without a mismatch penalty.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Harvest readiness' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: header crop scope lives in the shop text and a tool description, not at the harvest decision - no check is shown before booking. The engine side already holds: corn_header_8row.crop_scope includes sorghum and headerCoversCrop accepts it with no mismatch penalty.',
    );
    await expect(office.getByText(/Corn header covers sorghum/i)).toBeVisible();
  });

  test("Sorghum settles at its own reference price, not corn's.", async ({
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
      "gap: the price row carries no sorghum reference identity or provenance, so the player cannot tell the 450¢/bu reference from corn's price. The engine keeps them distinct (sorghum 450c vs corn 460c; marketCrop maps only corn_early to corn), and only the elevator spot lists sorghum (SG-01).",
    );
    await expect(office.getByText(/sorghum reference/i)).toBeVisible();
  });

  test('No raw tool name, JSON or field/header id appears on a player surface; the header check reads in words ("Corn header covers sorghum").', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    test.fail(
      true,
      'gap: field ids are printed in mono as primary labels and there is no header check to read in words',
    );
    await plainLanguage(page);
  });

  test('Population and depth are bounded, unit-labelled and defaulted, and an invalid value is explained at the field.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantSorghum(page);
    await plant.getByText('More options').click();
    await expect(plant.getByRole('spinbutton').first()).toBeVisible();
    test.fail(
      true,
      'gap: population factor and depth are unbounded generic inputs with no sorghum default, no unit label and no field-level explanation. The engine already band-checks 40,000-150,000 seeds/ac and gates planting at 12 C soil.',
    );
    await expect(
      plant.getByRole('spinbutton', { name: /population/i }),
    ).toHaveAttribute('min', /\d+/);
  });

  test('Every projected yield band is a labelled range marked "estimated" in words, never a single settled number.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The varieties table publishes single yield-potential numbers.
    await expect(office.getByText('Varieties')).toBeVisible();
    test.fail(
      true,
      'gap: no projected yield band exists, and the one yield figure published is a single settled percentage with no "estimated" word or range.',
    );
    await expect(office.getByText(/%/).first()).toBeVisible();
    await expect(office.getByText(/estimated/).first()).toBeVisible();
  });

  test('The comparison is run against a chosen field, and the planting ends in a receipt with the window and round.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantSorghum(page);
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no comparison, and the generic receipt carries no warm-soil window and no round spent.',
    );
    await expect(plant.getByText(/round/i)).toBeVisible();
  });

  test('The comparison chart is axe-clean, keyboard readable, and has a table alternative that fits 360 px without overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no comparison chart, so there is no table alternative; only the crop desk could be checked for overflow and axe.',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('table', { name: /comparison/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: a generic drought curve renders with an "estimated" label and a sorghum-specific one does not.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field conditions' }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the generic-stage fallback flag never reaches the screen, so the two curves cannot be told apart.',
    );
    await expect(office.getByText(/generic stage response/i)).toBeVisible();
  });
});
