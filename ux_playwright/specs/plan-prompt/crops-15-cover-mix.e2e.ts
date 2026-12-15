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
      'gap: the cover mix appears only as a catalog entry - there is no "feeds the next crop" banner and no explanation of what it earns',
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
      'gap: no Soil Service receipt exists - the $5,000/ac credit is a catalog figure with no itemized nitrogen, quality, weed or dollar lines and no next-crop destination',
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
      'gap: a cover lot has no market surface and no explanation - the market simply has no price, and the generic UNPRICED_CROP line is all a harvest attempt would reach',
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
      'gap: terminate is curated as "Terminate a crop - End a stand early" with no early-versus-late biomass, nitrogen or rye seed-set tradeoff preview',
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
      'gap: no Graze cover action exists for the herd - graze_cover_crop is an uncurated tool and no disabled state explains that grazing needs a cover stand',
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
      'gap: the rotation timeline publishes no next-crop verdict and the next crop card carries no inherited cover-effect chips (the +2% legume quality credit is engine-only)',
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
      'gap: the global shortcuts work, but there is no keyboard path through seeding, termination and the service receipt because those controls do not exist',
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
      'gap: there is no cover seeding form - the fixed 70/16/7 interseed blend is an uncurated tool, so no blend, drill, herd or implement picker exists',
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
      'gap: the plant form has generic seed units, not a bounded lb/ac cover seed rate, and no grazing-days control exists',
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
      'gap: the 38 lb/ac catalog credit is scaled by biomass at termination but no pre-seeding range and no settled receipt line is shown',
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
      'gap: neither the blend picker nor the receipt exists, so there is no cover surface to test for 360 px fit or axe',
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
      'gap: the next crop card carries no inherited-effect chips at all, so none can name a source or a unit',
    );
    await expect(page.getByText(/from your rye cover/i).first()).toBeVisible();
  });
});
