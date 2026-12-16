import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openOffice, turnContext } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Drought well-capacity irrigation-supply farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Water desk's Water card (right, limit
 * used and left, well capacity in mm and LPM, drought severity band, pumping
 * energy), the Field card's water budget row, the Irrigation pass wizard, and
 * the inbox notice when a pass is clamped or refused.
 *
 * Analysis (Partially supported): Partially supported. The Water desk already
 * separates right, well and drought, and the Irrigation wizard shows source
 * options, an energy estimate and the engine's next refusal, but the wizard
 * never checks requested megalitres against what the discounted well can
 * deliver, and the capacity shown is the undiscounted farm total.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/drought-well-capacity-irrigation-supply-farmer):
 * verdict Partial; findings 1 high, 4 medium, 4 low - WELL-02 drought severity
 * ignores the seeded climate regime (event only), WELL-01 drought never raises
 * pumping energy, WELL-03 the lazy default well is 3,000 LPM against a 150 LPM
 * catalog domestic well, WELL-04 no water-supply counterfactual lens, WELL-06
 * no top-level severity or undiscounted capacity, WELL-07 the named enabling
 * tool is the failing tool.
 */
const prompt = loadPrompt('environmental-prompts/64-drought-well-capacity-irrigation-supply-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The Water card shows drought severity, discounted well capacity and pumping energy before an order is planned.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Water desk' }),
    ).toBeVisible();
    // The capacity card exists with the well gauge and the drought gauge.
    await expect(office.getByText("Today's well capacity")).toBeVisible();
    await expect(office.getByText(/Drought · droughtSeverity/)).toBeVisible();
    // Results (stage 1): the water authority is advertised before any order
    // and is read-only; it publishes per-field capacity at the live severity.
    const sessionId = new URL(page.url()).searchParams.get('session') ?? '';
    const context = await turnContext(page.request, sessionId);
    const waterStatus = context.tools?.find(
      (tool) => tool.name === 'get_water_status',
    );
    expect(waterStatus, 'the water authority is advertised').toBeDefined();
    expect(waterStatus?.readOnly, 'reading supply changes nothing').toBe(true);
    test.fail(
      true,
      'gap: the drought gauge is a bare percentage with the raw source key as its label (no Severe / Moderate / Mild word), and the well is the undiscounted farm total with no capacity discount beside it; WELL-06: get_water_status publishes severity only inside source rows, never at top level with the pre-discount capacity',
    );
    await expect(office.getByText(/Severe drought/)).toBeVisible();
    await expect(office.getByText(/kWh\/ML/)).toBeVisible();
  });

  test('The wizard checks required litres against discounted capacity, the annual limit and the energy cost separately, each with its own state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided irrigation' }).click();
    const wizard = office.getByRole('region', { name: 'Irrigation pass' });
    await expect(wizard.getByText('Pick the field to water.')).toBeVisible();
    for (let step = 0; step < 3; step += 1) {
      await wizard.getByRole('button', { name: 'Review' }).click();
    }
    // The preview already prints the right, the energy and the cost.
    await expect(wizard.getByText(/ML left|no water-right limit/)).toBeVisible();
    await expect(wizard.getByText('Estimate energy')).toBeVisible();
    await expect(wizard.getByText('Estimate cost')).toBeVisible();
    test.fail(
      true,
      'gap: the preview has one estimate block (volume, energy, cost) and a water-budget strip; there is no separate check and state for well capacity, annual limit and energy cost, and no shortfall is computed; WELL-08: the projected energy is a base pass only - it ignores stage weight, pivot uniformity and drought',
    );
    await expect(wizard.getByText(/shortfall/i)).toBeVisible();
  });

  test('A pass over capacity is refused or clamped with the shortfall and an enabling action, and the notice names the drought.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided irrigation' }).click();
    const wizard = office.getByRole('region', { name: 'Irrigation pass' });
    for (let step = 0; step < 3; step += 1) {
      await wizard.getByRole('button', { name: 'Review' }).click();
    }
    await expect(
      wizard.getByRole('region', { name: 'Preview' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no clamped or refused pass is shown with its shortfall and an enabling action, and no inbox notice names the drought - the engine gate prints a code and next step only; WELL-07: the refusal names irrigate_field, the tool that just failed, and the clamp notice names no next step at all',
    );
    await expect(wizard.getByText(/clamped|shortfall .* ML/i)).toBeVisible();
    await expect(wizard.getByText(/drought/i).first()).toBeVisible();
  });

  test('Severity is derived from the active event, and the UI labels the capacity an estimate derived from its inputs.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Water desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the drought gauge is a percentage with a source word but no severity band, and well capacity carries no estimate label or input breakdown (flow x condition x drought); WELL-02: severity reads only the active event, so a seeded drought-regime year reports severity 0 while the weather is dry',
    );
    await expect(
      office.getByText(/estimated from flow .* condition .* drought/i),
    ).toBeVisible();
  });

  test('The energy actually charged matches the receipt, and a mismatch would be visibly reconciled in the season summary.', async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    await expect(
      recap.getByRole('region', { name: 'Weather and environment' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the desk shows today\'s energy spend, but no per-pass receipt exists to compare it with and the season summary has no reconciliation line; WELL-01: energy has no drought term, so the charged cost cannot move with severity and the drought-vs-normal reconciliation has nothing to show',
    );
    await expect(recap.getByText(/reconciled/i)).toBeVisible();
  });

  test('A field left dry in drought shows water stress and the yield consequence at harvest.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // The field board publishes the soil-water band against wilting point.
    const board = office.getByRole('region', {
      name: 'Field environment for F-001',
    });
    await expect(board.getByText('Soil water')).toBeVisible();
    await expect(board.getByText(/wilting point 80 mm/)).toBeVisible();
    test.fail(
      true,
      'gap: the field environment board shows soil water against wilting point, but no drought water-stress state and no yield consequence at harvest; WELL-04: no counterfactual lens measures the drought yield or cash penalty',
    );
    await expect(office.getByText(/water stress/i).first()).toBeVisible();
  });

  test('The field and right are chosen from pickers that show crop, stage, capacity and remaining ML; no id is typed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided irrigation' }).click();
    const wizard = office.getByRole('region', { name: 'Irrigation pass' });
    await expect(wizard.getByText('F-001')).toBeVisible();
    await expect(wizard.getByText(/fallow/)).toBeVisible();
    test.fail(
      true,
      'gap: the field choice prints the raw field id and the right is a well/river toggle, not a picker showing capacity and remaining ML; WELL-03: the field well is the farm-wide sum of an implied 3,000 LPM well, not that field\'s service',
    );
    await expect(wizard.getByText(/remaining ML/i).first()).toBeVisible();
  });

  test("Depth is bounded to the deliverable volume with the shortfall written at the input, and defaults from the field's last pass or the stage need.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided irrigation' }).click();
    const wizard = office.getByRole('region', { name: 'Irrigation pass' });
    await wizard.getByRole('button', { name: 'Review' }).click();
    const depth = wizard.getByLabel('Irrigation depth in millimetres');
    await expect(depth).toBeVisible();
    await expect(depth).toHaveValue('12');
    test.fail(
      true,
      'gap: depth is a fixed 0-100 mm slider and number input, not bounded to the deliverable volume, with no shortfall written at the input and no default from the last pass or stage need; WELL-03: with the implied 3,000 LPM well ordinary depths never reach the bound at all',
    );
    await expect(
      wizard.getByText(/drought-discounted well can deliver/i),
    ).toBeVisible();
  });

  test('The wizard previews the deal (needed / deliverable / shortfall, energy, limit after) before Confirm, and the receipt repeats the applied depth and charge.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided irrigation' }).click();
    const wizard = office.getByRole('region', { name: 'Irrigation pass' });
    for (let step = 0; step < 3; step += 1) {
      await wizard.getByRole('button', { name: 'Review' }).click();
    }
    await expect(
      wizard.getByRole('region', { name: 'Preview' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the preview shows depth, acres, volume, energy and cost estimates plus a budget strip, but no needed/deliverable/shortfall lines and no limit after; the receipt is a separate settled-pass paragraph; WELL-08: the energy estimate has no stage weight or uniformity term',
    );
    await expect(wizard.getByText('Deliverable')).toBeVisible();
    await expect(wizard.getByText(/limit after/i)).toBeVisible();
  });

  test('The capacity number is labelled an estimate derived from its inputs wherever it appears; a 0 ML right is not shown as unlimited.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Water desk' }),
    ).toBeVisible();
    await expect(office.getByText("Today's well capacity")).toBeVisible();
    test.fail(
      true,
      'gap: well capacity is printed as a plain ML/LPM figure with no estimate label, and a zero-ML right has no distinct "annual limit used" state; WELL-06: the undiscounted capacity and the severity that discounts it are not published together',
    );
    await expect(
      office.getByText(/estimated from flow|annual limit used/i),
    ).toBeVisible();
  });

  test('At 360 px the Water card and preview do not overflow horizontally, controls are 44 px, and axe is clean with the wizard open. - overflow', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided irrigation' }).click();
    const wizard = office.getByRole('region', { name: 'Irrigation pass' });
    for (let step = 0; step < 3; step += 1) {
      await wizard.getByRole('button', { name: 'Review' }).click();
    }
    await expect(
      wizard.getByRole('region', { name: 'Preview' }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('At 360 px the Water card and preview do not overflow horizontally, controls are 44 px, and axe is clean with the wizard open. - controls', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided irrigation' }).click();
    const wizard = office.getByRole('region', { name: 'Irrigation pass' });
    for (let step = 0; step < 3; step += 1) {
      await wizard.getByRole('button', { name: 'Review' }).click();
    }
    await expect(
      wizard.getByRole('region', { name: 'Preview' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the shared button size is h-8 (32 px), below the 44 px target the prompt promises for the depth chips and Confirm',
    );
    const shortTargets = await wizard.locator('button:visible').evaluateAll(
      (buttons) =>
        buttons
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
    );
    expect(shortTargets, 'every control is at least 44 px tall').toEqual([]);
    await expect(wizard.getByText(/limit after/i)).toBeVisible();
  });

  test('A test names the behaviour: a pass over capacity is clamped at the well, the notice names the drought, and the energy charged equals the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Water desk' }),
    ).toBeVisible();
    await expect(office.getByText(/Drought · droughtSeverity/)).toBeVisible();
    test.fail(
      true,
      'gap: no player surface shows a pass clamped at the well or a drought notice, and there is no receipt to compare the charged energy against; the engine does clamp and disclose (IRRIGATION_CAPACITY_CLAMPED) but WELL-07 leaves the notice without a next step, and WELL-01 means the charged energy does not reflect the drought',
    );
    await expect(office.getByText(/clamped at the well/i)).toBeVisible();
  });
});
