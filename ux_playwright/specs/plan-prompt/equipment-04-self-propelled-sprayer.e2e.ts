import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Self-propelled sprayer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Machinery Shop card ("Self-propelled
 * sprayer"), a Spray Plan card on fields with pest pressure, and a
 * Certification chip on the crew panel.
 *
 * Analysis (Partially supported): the sprayer's care loop is well surfaced
 * (tank residue, stored product, label reference, calibration consequence
 * board, pollinator notices, rinsate, boom spills), but the spray decision
 * itself is still a bare field-work form: wind, buffer, PHI/REI, bee hazard and
 * applicator certification are never assembled into one pre-flight, and an
 * uncalibrated pass posts its waste to the inbox instead of stamping the field.
 *
 * Results (prompt_results/entity-readiness/equipment/self-propelled-sprayer):
 * overall Partially functional; technical support partial and economic
 * viability not established; stages 1, 2, 5, 6, 7, 9, 10 and 11 fully
 * functional with 3, 4 and 8 partially functional and 12 not established;
 * findings 0 critical, 0 high, 5 medium, 4 low - a used purchase posts a day-0
 * NAV far below its price (SP-01), overlap waste is zero whenever RTK is
 * installed (SP-05), routine service raises NAV beyond its cost (SP-08) and
 * over-application does not draw the extra chemical from inventory (SP-10).
 */
const prompt = loadPrompt('plan-prompt/equipment-04-self-propelled-sprayer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can spray a field legally without reading JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const spray = await openAction(page, 'spray');
    // The product picker is a real, named list and the rate carries its unit.
    await expect(spray.getByLabel('Product')).toBeVisible();
    await expect(
      spray.locator('option', { hasText: 'Broadleaf herbicide' }),
    ).toHaveCount(1);
    await expect(spray.getByText(/\(L\/ac\)/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: no wind, PHI/REI, certification or calibration gate exists in the form, so a pass is never checked for legality before submit',
    );
    await expect(spray.getByText(/PHI|REI/).first()).toBeVisible();
  });

  test('Certification and calibration are visible gates with plain explanations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The sprayer care card is real, but it is a hygiene card, not a gate.
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    await expect(
      office.getByText(/Register your machine|Label pre-flight/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 2 Fully functional for the gates (sprayer_applicator and wps_handler are required before binding and the order stays queued) and stage 4 Partially functional (180-day calibration, SP-05 overlap waste is zero whenever RTK is installed) but no applicator certification chip, WPS handler state or calibration due date is assembled as a gate in the UI - the crew ledger holds the certs, the spray plan shows none',
    );
    await expect(
      office.getByText(/certified applicator|calibration overdue/i).first(),
    ).toBeVisible();
  });

  test('Wind, drift, PHI/REI and bee hazard are previewed before confirmation.', async ({
    page,
  }) => {
    await startFarm(page);
    const spray = await openAction(page, 'spray');
    await expect(spray.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: stage 2 Fully functional in the engine (the drift gate refuses before chemical is consumed, PHI/REI/plant-back/buffer are hard gates, and bee exposure is priced or hard-blocked) but the review shows the product and rate only - no wind number or band, drift buffer, PHI/REI dates or bee-hazard chip',
    );
    await expect(spray.getByText(/wind/i).first()).toBeVisible();
  });

  test('An overdue calibration produces a visible waste and a drift notice.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: SP-05/SP-10 (Medium/Low; stage 4 Partially functional) - the uncalibrated pass posts its waste to the inbox while no field-level drift record is published; overlap waste is zero whenever RTK is installed, and the extra litres are not drawn from chemical inventory although the cash waste is posted',
    );
    await expect(
      page.getByText(/drift notice|overdue calibration/i).first(),
    ).toBeVisible();
  });

  test('A blocked spray offers wait, calibrate or contractor options.', async ({
    page,
  }) => {
    await startFarm(page);
    const spray = await openAction(page, 'spray');
    await expect(spray.getByLabel('Product')).toBeVisible();
    test.fail(
      true,
      'gap: stage 11 Fully functional in the engine (drift, certification, calibration and lien refusals are specific, non-destructive and carry enabling tools) but the spray form is never pre-checked, so it is never blocked in the UI and offers no wait, calibrate or contractor choices - the refusal arrives after submit',
    );
    await expect(
      spray.getByRole('button', { name: /Wait|Contractor/i }).first(),
    ).toBeVisible();
  });

  test('Repair and sale show net cash and NAV.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /Select machine Pull-type sprayer/ })
      .click();
    await expect(office.getByText('Resale value')).toBeVisible();
    test.fail(
      true,
      'gap: SP-01/SP-08 (Medium; stages 6 and 10) - the machine card has no repair quote and no sale or auction preview with net cash or a NAV delta; the used NAV basis (3,045,000¢) is far below the 7,350,000¢ price and service can raise NAV beyond its 159,000¢ cost',
    );
    await expect(office.getByText(/net proceeds|NAV delta/i).first()).toBeVisible();
  });

  test('State persists across save and year boundary.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: stage 12 source-verifies that machine records and the 180-day calibration clock persist across ticks and years, but there is no year-boundary review in the UI that re-reads a machine, so persistence across a save and a year cannot be shown to the player',
    );
    await expect(page.getByText(/year-end (NAV )?review|season recap/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON or product id appears on the planner; the product picker shows names and the field is a labelled chip.', async ({
    page,
  }) => {
    await startFarm(page);
    const spray = await openAction(page, 'spray');
    await expect(
      spray.locator('option', { hasText: 'Broadleaf herbicide' }),
    ).toHaveCount(1);
    test.fail(
      true,
      'gap: stage 1 catalog identity is fully functional, but the machine picker prints ids like sprayer_pull_60ft beside the names, so a raw id is on the planner',
    );
    expect(await spray.getByText(/sprayer_pull_60ft/).count()).toBe(0);
  });

  test('Rate is bounded to the nozzle range with a unit label and a tank-limited maximum, and the wind number is never colour-only.', async ({
    page,
  }) => {
    await startFarm(page);
    const spray = await openAction(page, 'spray');
    await expect(spray.getByText(/\(L\/ac\)/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: SP-04 (Medium; stage 2 Fully functional) - the engine enforces the label maximum rate, but the rate stepper has no published nozzle range or tank-limited maximum, and there is no wind number at all, let alone a labelled band; the sprayer publishes no field speed',
    );
    await expect(spray.getByText(/wind/i).first()).toBeVisible();
  });

  test('The deal - chemical, fuel, hours, round cost, cash after - is visible before Spray is pressed, with estimates labelled.', async ({
    page,
  }) => {
    await startFarm(page);
    const spray = await openAction(page, 'spray');
    await expect(spray.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: SP-01/SP-08 (Medium; stage 12 not established) - the review shows no chemical cost, fuel, applicator hours, round cost or cash-after line, and no estimate is labelled; the used NAV basis and service NAV gain make the economics untrustworthy from source alone',
    );
    await expect(spray.getByText(/cash after/i).first()).toBeVisible();
  });

  test('The pass ends in a receipt stage with a do-another action, and a drifted pass shows its notice there.', async ({
    page,
  }) => {
    await startFarm(page);
    const spray = await openAction(page, 'spray');
    await expect(spray.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: stage 9 Fully functional in the engine (calibration waste posts to crop_protection and SPRAYER_UNCALIBRATED is published) but there is no post-pass efficacy ticket, no drift notice in the receipt and no spray-another action - the receipt is the generic one',
    );
    await expect(spray.getByText(/Spray another field/i)).toBeVisible();
  });

  test('At 360 px the planner has no horizontal overflow, and axe is clean for serious/critical issues with the drift dialog open.', async ({
    page,
  }) => {
    await startFarm(page);
    const spray = await openAction(page, 'spray');
    await expect(spray.getByLabel('Product')).toBeVisible();
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: SP-05 (Medium; stage 4 Partially functional) - there is no drift dialog to open, and the planner has no drift section to make axe-clean; overlap waste is only derived in the overdue branch and vanishes with RTK',
    );
    await expect(spray.getByRole('heading', { name: /drift/i })).toBeVisible();
    await axeClean(page, { dialog: true });
  });

  test('An unmeasured wind never renders as calm, and a test names that behaviour.', async ({
    page,
  }) => {
    await startFarm(page);
    const spray = await openAction(page, 'spray');
    test.fail(
      true,
      'gap: SP-03 (Medium; stages 3 and 8 Partially functional) - no wind reading is rendered at all, so an unmeasured wind can neither read "wind not measured" nor be mistaken for calm; the drift gate is engine-side and the six-exposure cold cap is not enforced',
    );
    await expect(spray.getByText(/wind not measured/i)).toBeVisible();
  });
});
