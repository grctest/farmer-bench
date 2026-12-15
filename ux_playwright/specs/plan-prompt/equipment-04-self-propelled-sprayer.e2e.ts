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
      'gap: no applicator certification chip, no WPS handler state and no calibration due date is assembled as a gate - the crew ledger holds the certs, the spray plan shows none',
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
      'gap: the review shows the product and rate only - no wind number or band, drift buffer, PHI/REI dates or bee-hazard chip',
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
      'gap: the uncalibrated pass posts its waste to the inbox while no field-level drift record is published - nothing shows an overdue calibration with its over-application waste',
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
      'gap: the spray form is never pre-checked, so it is never blocked and offers no wait, calibrate or contractor choices - the refusal arrives after submit',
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
      'gap: the machine card has no repair quote and no sale or auction preview with net cash or a NAV delta',
    );
    await expect(office.getByText(/net proceeds|NAV delta/i).first()).toBeVisible();
  });

  test('State persists across save and year boundary.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    test.fail(
      true,
      'gap: there is no year-boundary review that re-reads a machine, so persistence across a save and a year cannot be shown in the UI',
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
      'gap: the machine picker prints ids like sprayer_pull_60ft beside the names, so a raw id is on the planner',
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
      'gap: the rate stepper has no published nozzle range or tank-limited maximum, and there is no wind number at all, let alone a labelled band',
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
      'gap: the review shows no chemical cost, fuel, applicator hours, round cost or cash-after line, and no estimate is labelled',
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
      'gap: there is no post-pass efficacy ticket, no drift notice and no spray-another action - the receipt is the generic one',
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
      'gap: there is no drift dialog to open, and the planner has no drift section to make axe-clean',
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
      'gap: no wind reading is rendered at all, so an unmeasured wind can neither read "wind not measured" nor be mistaken for calm',
    );
    await expect(spray.getByText(/wind not measured/i)).toBeVisible();
  });
});
