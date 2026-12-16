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
 *
 * Results (prompt_results/entity-readiness/crops/potato): overall Partially
 * functional; technical support partially functional and economic viability
 * not established; stages 5, 9, 10, 11 and 13 partially functional with the
 * rest fully functional; findings 1 high, 5 medium, 4 low - a zoned lift
 * mints a bushel lot that root storage refuses (POT-01), a generic planter is
 * accepted for potato planting (POT-04) and the cure is a static number, not
 * a clock (POT-02).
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
      'gap: POT-02 (Medium; stage 11 Partially functional) - the guide card says nothing beyond maturity and seed rate: the cure is a static number, not a clock (curingDays comes from harvest soil temperature, not the 13-16 °C cure band, and no cure start/complete day is persisted), and holding at the documented cure temperature is priced as out-of-band warm by rootCellarConditionMultiplier (band 4-10 °C)',
    );
    await expect(
      guideEntry.getByText(/why cure|cure .*10.14 days|13.16 °C/i),
    ).toBeVisible();
    // The documented profile the guide should carry: 10-14 d at 13-16 °C,
    // then 4-10 °C at 90-95% RH (stage 11).
    await expect(guideEntry.getByText(/4.10 °C|90.95% RH/).first()).toBeVisible();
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
      'gap: POT-04 (Medium; stage 5 Partially functional) - the machine picker lists every machine with no scope or capability filter, so a generic planter is accepted for potato planting (an empty crop_scope is treated as unrestricted in machine-capability.ts) even though the harvest side correctly requires the scoped root lifter; the fix returns CROP_SCOPE_MISMATCH with enablingTool buy_machine',
    );
    await expect(
      action.getByText(/potato planter|requires a potato/i).first(),
    ).toBeVisible();
    await expect(
      action.getByText(/CROP_SCOPE_MISMATCH|not for potato/i).first(),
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
      'gap: POT-06 (Medium; stage 4 Fully functional for late blight) - no blight alert card exists: pressure and the protectant window are engine-side (potatoBlightPressure, CROP_SPRAY_WINDOWS.potato), the Pest desk is generic labels and resistance with no leaf-wetness hours or spray cost/benefit, and PVY/blackleg are advisory profiles with no grade channel or spray window',
    );
    await expect(page.getByText(/blight pressure/i).first()).toBeVisible();
    await expect(page.getByText(/leaf.wetness/i).first()).toBeVisible();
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
      'gap: POT-02/POT-07 (Medium/Low; stage 11 Partially functional) - the cellar is a storage list, not a dashboard: the nightly idealMonthlyLoss is clamp((1 - storability) x 30, 1, 12) but no projected dollar loss, grade trend or "deliver now" recommendation is shown, and rootHoldingDays collapses the 7-14 day potato window to 11 days',
    );
    await expect(
      office.getByText(/cellar dashboard|30-day loss|deliver now/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/1-12%|1–12%/).first()).toBeVisible();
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
      'gap: POT-03 (Medium; stage 10 Partially functional) - the lot card carries a grade word but never explains US No. 1 / No. 2 / sample (GRADE_DISCOUNTS 0, 0.02 and 0.15), the cure outcome that sets the potato grade is not shown, and the processor refusal of a sample lot is advisory only (POTATO_GRADE_OUTLET_ROWS, advisoryOnly: true)',
    );
    await expect(sale.getByText(/US No\. ?1/i).first()).toBeVisible();
    await expect(sale.getByText(/US No\. ?2/i).first()).toBeVisible();
    await expect(sale.getByText(/sample/i).first()).toBeVisible();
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
      'gap: stage 2 Fully functional in the engine (plowRequiredNext is set at harvest, held at plant and cleared only by a till; a skipped plow costs a 15% yield haircut and pauses the follower plant) but the report row stays partial - no frontend card reads plowRequiredAlert, so the obligation and its haircut are never named to the player',
    );
    await expect(
      office.getByText(/next-season plow|plow obligation/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/15%|0\.85/).first()).toBeVisible();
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
      'gap: stage 1 catalog identity is fully functional, but the picker prints the raw machine id (e.g. "Planter (8-row) (planter_8row)") and never states the crop requirement in words; POT-04 shows the crop scope is not enforced at planting either',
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
      'gap: POT-02/POT-07 (Medium/Low; stage 11 Partially functional) - no cure or cellar controls exist: temperature and humidity have no bounded, unit-labelled inputs and no out-of-band explanation (chilling below the 4 °C cellar floor, rot above the cure ceiling), the 13-16 °C cure band conflicts with the 10-15 °C note in grain-handling.json, and the holding window is averaged to 11 days',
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
      'gap: POT-01/POT-02 (High/Medium; stages 9 and 11 Partially functional) - no cellar dashboard exists: current readings, the dollar loss projection and the cure and delivery receipts are all absent, and a zoned potato lift mints a bushel lot that store_root_crop refuses with INVALID_ROOT_UNIT',
    );
    await expect(
      office.getByText(/projected 30-day loss|loss per 30 days/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/receipt/i).first()).toBeVisible();
  });

  test('The machine gate lists incompatible machines with a visible reason and a keyboard-reachable hire option.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'plant');
    await expect(action.getByLabel('Machine')).toBeVisible();
    test.fail(
      true,
      'gap: POT-04 (Medium; stage 5 Partially functional) - the machine picker is a flat list of every machine: no "unavailable" reason is announced, incompatible machines are not grouped, and no hire option is offered; only the harvest side enforces the scoped root lifter',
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
      'gap: POT-02/POT-08 (Medium/Low; stage 11 Partially functional) - no cellar dashboard exists to test: the crop desk has no cellar reading at all, so a missing one can never read "not published", no 44 px target check can run against it, and the documented pollination_dependent identity is absent (pollination_effect is null)',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('heading', { name: /cellar/i }),
    ).toBeVisible();
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/not published/i)
        .first(),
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
      'gap: POT-04 (Medium; stage 5 Partially functional) - planting potatoes with the generic planter is allowed; the CROP_SCOPE_MISMATCH refusal naming the potato planter and the hire option do not exist',
    );
    await expect(action.getByText(/potato planter/i).first()).toBeVisible();
    await expect(
      action.getByRole('button', { name: /hire/i }),
    ).toBeVisible();
  });
});
