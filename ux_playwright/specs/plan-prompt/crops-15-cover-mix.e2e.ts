import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, keyboardShortcuts, noOverflow360 } from '../../support/probes.ts';

/**
 * Cover crop mixes (crimson clover / rye / radish) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Cover crop" field card with a biomass
 * meter, a Soil Service receipt card, and a clear banner: "No elevator sale -
 * this crop feeds the next one."
 *
 * Analysis (Partially supported): a cover stand already publishes biomass, a
 * spring termination window and the $5,000/ac service credit, and the
 * companion ribbon explains the nitrogen hand-off, but the "no elevator sale"
 * promise, the Soil Service receipt, the blend/soil-goal choice and the
 * next-crop effect chips have no player surface.
 *
 * Results (prompt_results/entity-readiness/crops/cover-mix): overall
 * Partially functional; technical support partial and economic result not
 * established; stages 1-8 and 10-12 partially functional, stage 9 a critical
 * gap and stage 13 not verifiable; findings 1 critical, 3 high, 6 medium, 2
 * low - the hay outlet sells cover biomass as hay (CM-01), the service credit
 * is granted regardless of biomass (CM-03) and terminate_intercrop banks a
 * flat N with no service credit (CM-02).
 */
const prompt = loadPrompt('plan-prompt/crops-15-cover-mix.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain what a cover crop earns without ever seeing a sale.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office
        .getByText('Cover crop mixes (crimson clover / rye / radish)')
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 12 publishes the unsellable identity to the agent (coverMix.unsellable, harvestMeans, economicLoop and the guide bulletin), but the cover mix appears only as a catalog entry in the UI - there is no "feeds the next crop" banner and no explanation of what it earns, and CM-01 (Critical) still lets the hay outlet convert it into cash',
    );
    await expect(
      office.getByText(/No elevator sale|feeds the next/i).first(),
    ).toBeVisible();
  });

  test('The service receipt lists each effect and where it lands.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The cover-mix credit row exists, but only as an empty state today.
    await expect(office.getByText('Cover-mix credit')).toBeVisible();
    await expect(office.getByText('No cover-mix stand reported.')).toBeVisible();
    test.fail(
      true,
      'gap: CM-02/CM-03 (High; stage 10 Partially functional) - no Soil Service receipt exists: the $5,000/ac credit posts in full regardless of biomass or stand failure (terminate-at-emergence mints it), terminate_intercrop banks a flat 43 kg/ha and posts no service credit, and no itemized nitrogen, quality, weed or dollar lines with a next-crop destination are projected',
    );
    await expect(
      office.getByText(/Soil Service receipt/i).first(),
    ).toBeVisible();
  });

  test('No UI ever offers a Sell action for a cover lot.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    const sale = page.getByRole('dialog').last();
    await expect(sale.getByText(/Pick the lot to sell/)).toBeVisible();
    // No cover lot is ever put in front of the sale wizard.
    await expect(
      sale.getByRole('listitem').filter({ hasText: /cover/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: CM-01 (Critical; stage 9 effective Fail) - the grain path refuses a cover lot (UNSELLABLE_CROP/UNPRICED_CROP) but the forage seam mints a saleable hay lot from cover biomass and sell_forage pays cash, so a Sell path does exist; the market surface itself has no explanation and no price',
    );
    await expect(
      sale.getByText(/don.t go to the elevator|no elevator sale/i),
    ).toBeVisible();
  });

  test('Early-versus-late termination tradeoffs are previewed before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const terminate = await openAction(page, 'terminate');
    await expect(terminate.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: CM-03/CM-10 (High/Low; stage 8 Partially functional) - terminate is curated as "Terminate a crop - End a stand early" with no early-versus-late biomass, nitrogen or rye seed-set tradeoff preview, the service credit does not fall with biomass, and the published spring window is a duplicated literal the terminate tool never enforces',
    );
    await expect(
      page.getByText(/Terminate now|Wait 10 days/i).first(),
    ).toBeVisible();
  });

  test('Grazing is discoverable when a herd exists and clearly disabled with a reason otherwise.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('H-001').first()).toBeVisible();
    test.fail(
      true,
      'gap: CM-07 (Medium; stage 5 Partially functional) - graze_cover_crop is an uncurated tool gated on livestock existing, so a no-herd farm cannot graze at all, and no Graze cover action or disabled state with a reason and enabling tool appears for the herd',
    );
    await expect(page.getByRole('button', { name: /Graze/i }).first()).toBeVisible();
  });

  test('The next crop visibly shows the effects it inherited.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: CM-11 (Medium; stage 2 Partially functional) - the rotation timeline publishes no next-crop verdict and the next crop card carries no inherited cover-effect chips: the +2% quality credit and -0.05 weed pressure exist but are keyed to the history crop id, so a 3-day cover earns the same carry as a full season',
    );
    await expect(
      office.getByText(/from your .* cover/i).first(),
    ).toBeVisible();
  });

  test('The flow is completable with a keyboard only.', async ({ page }) => {
    await startFarm(page);
    await keyboardShortcuts(page);
    test.fail(
      true,
      'gap: the global shortcuts work and stage 5 confirms blocked work is recoverable with an enabling tool, but there is no keyboard path through seeding, termination and the service receipt because those controls do not exist',
    );
    await expect(page.getByRole('button', { name: /Seed cover/ })).toBeVisible();
  });

  test('Blend, drill, herd and implement are pickers; no player surface asks for a typed entity id.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    expect(await action.getByLabel('Crop').evaluate((e) => e.tagName)).toBe(
      'SELECT',
    );
    expect(await action.getByLabel('Machine').evaluate((e) => e.tagName)).toBe(
      'SELECT',
    );
    test.fail(
      true,
      'gap: CM-02/CM-05 (High/Medium; stage 5 Partially functional) - there is no cover seeding form: the fixed 70/16/7 interseed blend is an uncurated tool that grants the full 6,178 kg/ha biomass at planting, so no blend, drill, herd or implement picker exists',
    );
    await expect(action.getByLabel('Blend')).toBeVisible();
  });

  test('Seed rate and grazing days are bounded, unit-labelled and defaulted to a safe value.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    // Numeric inputs in the form are bounded and labelled.
    await expect(action.getByText(/Whole number · 0 or more/)).toBeVisible();
    test.fail(
      true,
      'gap: CM-08/CM-05 (Medium; stages 5 and 13) - the plant form has generic seed units, not a bounded lb/ac cover seed rate, and no grazing-days control exists; with null yield and price the provisional seed fallback is exactly 0¢, while the interseed path charges 4,600¢/ac and grants full biomass immediately',
    );
    await expect(
      action.getByRole('spinbutton', { name: /seed rate/i }),
    ).toBeVisible();
  });

  test('The nitrogen credit is shown as a labelled range before seeding and as a settled line on the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    test.fail(
      true,
      'gap: CM-02/CM-05 (High/Medium; stage 3 Partially functional) - the 38 lb/ac catalog credit is scaled by biomass at termination but no pre-seeding range and no settled receipt line is shown; terminate_intercrop banks a flat 43 kg/ha instead, and plant_intercrop starts at full biomass',
    );
    await expect(page.getByText(/nitrogen credit/i).first()).toBeVisible();
  });

  test('The blend picker and receipt fit 360 px without horizontal overflow and are axe clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: CM-03/CM-12 (High/Medium; stage 10 Partially functional) - neither the blend picker nor the receipt exists, so there is no cover surface to test for 360 px fit or axe, and residue fate (returned vs removed) has no caller to forfeit the credit',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('heading', { name: /blend|soil service/i }),
    ).toBeVisible();
    await axeClean(page, { dialog: true });
  });

  test('Every effect chip on the next crop names its source ("from your rye cover") and its unit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    test.fail(
      true,
      'gap: CM-11 (Medium; stage 2 Partially functional) - the next crop card carries no inherited-effect chips at all, so none can name a source or a unit, and the flat crop-id carry makes any chip biomass-blind',
    );
    await expect(page.getByText(/from your rye cover/i).first()).toBeVisible();
  });
});
