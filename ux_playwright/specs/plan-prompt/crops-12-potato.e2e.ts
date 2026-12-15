import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noOverflow360 } from '../../support/probes.ts';

/**
 * Potatoes - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the early-spring plan board, the blight
 * alert card, the harvest banner, the cure countdown and the cellar
 * dashboard.
 *
 * Analysis (Partially supported): potato is fully modelled as the demanding
 * crop - crop-scoped planter and harvester, a cure outcome with storability
 * and a 1-12% loss per 30 days, a root-store and clamp path, late blight, a
 * hard next-season plow gate and a ware-potato programme - but the dashboard
 * shows almost none of it: the cure forecast and cellar clock are dropped
 * before the UI, the machine picker never states the crop scope, and the guide
 * card says nothing beyond maturity and seed rate.
 */
const prompt = loadPrompt('plan-prompt/crops-12-potato.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can state why potatoes must be cured before storage.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The guide card is real, but it reports only maturity, seed rate and
    // stand life for the potato entry.
    const guideEntry = office
      .locator('li')
      .filter({ hasText: 'Potatoes' })
      .filter({ hasText: 'Maturity' })
      .first();
    await expect(guideEntry).toBeVisible();
    await expect(guideEntry.getByText('Seed rate')).toBeVisible();
    await expect(guideEntry.getByText('Stand life')).toBeVisible();
    test.fail(
      true,
      'gap: the guide card says nothing beyond maturity and seed rate - no cure stage, no 10-14 day / 13-16 °C band and no reason to cure is published',
    );
    await expect(
      guideEntry.getByText(/why cure|cure .*10.14 days|13.16 °C/i),
    ).toBeVisible();
  });

  test('A generic planter or harvester is refused with the correct machine named.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    // The machine is a real picker, but it offers every machine.
    const machine = action.getByLabel('Machine');
    await expect(machine).toBeVisible();
    await expect(
      machine.locator('option').filter({ hasText: /planter/i }).first(),
    ).toBeAttached();
    test.fail(
      true,
      'gap: the machine picker lists every machine with no scope or capability filter, so a generic planter is never refused and no potato planter is named',
    );
    await expect(
      action.getByText(/potato planter|requires a potato/i).first(),
    ).toBeVisible();
  });

  test('Blight pressure is visible and a timely spray changes the outcome.', async ({
    page,
  }) => {
    await startFarm(page);
    const spray = await openAction(page, 'spray');
    // The blight fungicide is a real product option, but no pressure is shown.
    await expect(spray.getByLabel('Product')).toBeVisible();
    await expect(
      spray.locator('option', { hasText: /potato blight/i }).first(),
    ).toBeAttached();
    test.fail(
      true,
      'gap: no blight alert card exists - the Pest desk is generic labels and resistance, with no leaf-wetness hours, spray window or cost/benefit, so the outcome never visibly changes',
    );
    await expect(page.getByText(/blight pressure/i).first()).toBeVisible();
  });

  test('The cellar dashboard projects the 30-day loss and recommends an action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Storage is a structure list with a lot passport, not a cellar dashboard.
    await expect(office.getByText('Storage status')).toBeVisible();
    await expect(office.getByText('Lot passport')).toBeVisible();
    test.fail(
      true,
      'gap: the cellar is a storage list, not a dashboard - no projected loss in dollars, no grade trend and no "deliver now" recommendation',
    );
    await expect(
      office.getByText(/cellar dashboard|30-day loss|deliver now/i).first(),
    ).toBeVisible();
  });

  test('Grade US No.1/No.2/sample is explained on the lot card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    const sale = page.getByRole('dialog').last();
    await expect(sale.getByText(/Pick the lot to sell/)).toBeVisible();
    await expect(
      sale.getByText(/Estimate only|Pick a lot first|No saleable lots/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the lot card carries a grade word but never explains US No. 1 / No. 2 / sample, and the cure outcome that sets the potato grade is not shown',
    );
    await expect(sale.getByText(/US No\. ?1/i).first()).toBeVisible();
    await expect(sale.getByText(/grade guide|grades explained/i)).toBeVisible();
  });

  test('The next-season plow appears as a real obligation.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Rotation is present, but only as history and a verdict.
    await expect(office.getByText('Rotation & calendar')).toBeVisible();
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: the plow obligation is a code and a hidden alert - no frontend card reads plowRequiredAlert and the 15% yield haircut is never named',
    );
    await expect(
      office.getByText(/next-season plow|plow obligation/i).first(),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or machine id appears on a player surface; machines read by name with the crop requirement in words.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    const machine = action.getByLabel('Machine');
    await expect(machine).toBeVisible();
    test.fail(
      true,
      'gap: machine options print the raw id (e.g. "Planter (8-row) (planter_8row)") and never state the crop requirement in words',
    );
    const labels = await machine.locator('option').allTextContents();
    expect(
      labels.filter((label) => /_[a-z0-9]+/.test(label)),
      'machine options read by name, never a raw id',
    ).toEqual([]);
    await expect(
      machine.locator('option').filter({ hasText: /requires a potato planter/i }),
    ).toHaveCount(1);
  });

  test('Cure temperature, days, cellar temperature and humidity are bounded, unit-labelled and defaulted inside their bands, and a value outside the band is explained (chilling below the cellar floor, rot above the cure ceiling) instead of silently clamped.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Units are published where the crop is priced: $/cwt on the price board.
    const potatoRow = office
      .getByRole('list', { name: 'Commodity prices' })
      .getByRole('listitem')
      .filter({ hasText: /potato/i })
      .first();
    await expect(potatoRow).toBeVisible();
    await expect(potatoRow).toContainText(/\/cwt/);
    test.fail(
      true,
      'gap: no cure or cellar controls exist, so temperature and humidity have no bounded, unit-labelled inputs and no out-of-band explanation (chilling below the cellar floor, rot above the cure ceiling)',
    );
    await expect(
      office.getByRole('spinbutton', { name: /cure temperature|cellar temperature/i }),
    ).toBeVisible();
    await expect(
      office.getByText(/chilling|rot above/i).first(),
    ).toBeVisible();
  });

  test('The cellar dashboard shows current readings beside any new setting, projects the 30-day loss in dollars before commitment, and both cure and delivery end in receipts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk does follow the "not published, never a safe zero" convention.
    await expect(office.getByText(/Not published/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no cellar dashboard exists - current readings, the dollar loss projection and the cure and delivery receipts are all absent',
    );
    await expect(
      office.getByText(/projected 30-day loss|loss per 30 days/i).first(),
    ).toBeVisible();
  });

  test('The machine gate lists incompatible machines with a visible reason and a keyboard-reachable hire option.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    await expect(action.getByLabel('Machine')).toBeVisible();
    test.fail(
      true,
      'gap: the machine picker is a flat list of every machine - no "unavailable" reason is announced and no hire option is offered',
    );
    await expect(
      action.getByText(/unavailable: requires a potato planter/i),
    ).toBeVisible();
    await expect(
      action.getByRole('button', { name: /hire/i }),
    ).toBeVisible();
  });

  test('The dashboard is axe-clean, keyboard complete, and fits 360 px with 44 px targets; a missing reading reads "not published", never a safe zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    // The office dialog does fit a phone width today.
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: no cellar dashboard exists to test - the crop desk has no cellar reading at all, so a missing one can never read "not published", and no 44 px target check can run against it',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('heading', { name: /cellar/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: a generic planter is refused with the potato planter named and the hire option offered.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    await expect(action.getByLabel('Crop')).toBeVisible();
    test.fail(
      true,
      'gap: planting potatoes with the generic planter is allowed - the refusal naming a potato planter and the hire option do not exist',
    );
    await expect(action.getByText(/potato planter/i).first()).toBeVisible();
    await expect(action.getByRole('button', { name: /hire/i })).toBeVisible();
  });
});
