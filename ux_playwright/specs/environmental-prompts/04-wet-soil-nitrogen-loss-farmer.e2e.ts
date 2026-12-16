import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Wet-soil nitrogen loss farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Field desk > Nitrogen tab - a pool card, a
 * saturation chip, a flux list, and a balance receipt; the Fertilize wizard
 * with a wet-spring timing note; a Wet spell card after a saturated run; and
 * the season recap's N ledger.
 *
 * Analysis (Partially supported): Partially supported - the Crop inputs card
 * renders a Nitrogen planner with the soil pool, mineralization,
 * denitrification, leaching, uptake, MRTN and credits, and the Water desk
 * shows drainage beside pore space and ponding; but there is no Nitrogen tab,
 * no saturation band in words, no wet-spell card, no balance receipt with a
 * residual, no wet-spring retention note at application, and no season N
 * ledger that connects the losses to yield or profit.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/wet-soil-nitrogen-loss-farmer):
 * stages 1 ready, 1 over-scaled, 1 partial, 1 over-drained, 1 partially
 * reconcilable, 1 inconclusive; findings 3 high, 4 medium, 2 low.
 */
const prompt = loadPrompt('environmental-prompts/04-wet-soil-nitrogen-loss-farmer.md');

/** The Crop desk of the Farm office. */
async function cropDesk(page: Page) {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop desk', exact: true }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The pool card shows mineral N and saturation before any application.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Crop inputs' }),
    ).toBeVisible();
    await expect(
      office.getByRole('heading', { name: 'Nutrient gauges' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no pool card - the Nitrogen planner prints one "Soil pool kg/ha" sentence and a saturation word or reason exists nowhere; get_nitrogen_balance reads daily-rate estimates while the tick applies them four times a day, so the orientation number is a quarter of the settled flux (M-1)',
    );
    await expect(
      office.getByText(/Saturated - \d+% pore space/),
    ).toBeVisible();
  });

  test('A saturated spell visibly removes N, split into denitrification and leaching.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Crop inputs' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: denitrification and leaching appear at most as one lowercase "Daily N flux" sentence - there is no wet-spell card and no separate signed rows per pathway; both daily rates are applied on every quarter-day tick, so a wet day loses roughly four times the published rate (H-1)',
    );
    await expect(office.getByText(/Denitrified/).first()).toBeVisible();
    await expect(office.getByText(/Leached/).first()).toBeVisible();
  });

  test('Tile drainage is shown as an influence on saturation and loss timing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Drainage').first()).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Pore space' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: tile state, retention and ponding are tabled, but nothing ties drainage to saturation or to the timing of N loss (the leaching formula uses them invisibly); tile drainage is also called without the quarter-day hours, so up to four times the design drainage is available per day (H-2)',
    );
    await expect(
      office.getByRole('columnheader', { name: /saturation/i }),
    ).toBeVisible();
  });

  test('The balance receipt reconciles applied, uptake, export and losses against the pool change, residual included.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Crop inputs' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no N balance receipt exists - there is no added/removed ledger, no pool change and no residual line; conservation is asserted inside updateSoilWithFlux but no tool publishes opening pool + applied - uptake - losses = closing pool (M-4)',
    );
    await expect(office.getByText(/Pool change/)).toBeVisible();
    await expect(office.getByText(/Residual .*kg N\/ha/)).toBeVisible();
  });

  test('The wet-spring retention state is shown honestly, including "not applied" when the engine does not pass it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Crop inputs' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the engine settles a retention factor at completion, but no surface reads it and the fertilize form shows neither the factor nor "retention not applied"; springPrecipMm is caller-asserted (default 0) and the wet_spring_loss warning is dropped at booking (H-3)',
    );
    await expect(office.getByText(/retention not applied/i)).toBeVisible();
  });

  test('Any N flux the engine does not publish shows an unavailable state rather than a zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Crop inputs' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: unpublished N fluxes are omitted from the planner (its flux sentence drops undefined rows), which reads as no flux rather than "not published"; the readout and the ledger also disagree because the readout evaluates one daily rate while the ledger records four ticks (M-1)',
    );
    await expect(office.getByText(/flux not published/i)).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on the pool card, flux list or fertilize wizard; fields and products are named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The Crop desk currently identifies the field by its raw engine id.
    await expect(office.getByText('F-001').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Crop desk labels the field by its raw engine id F-001, and there is no pool card, flux list or fertilize wizard that names it',
    );
    await plainLanguage(page);
    await expect(office.getByText('F-001')).toHaveCount(0);
  });

  test('The rate is bounded and unit-labelled (kg product/ha) with nutrient units itemized, and defaulted to a defensible value.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: rate_lb_ac is bounded only by min 0 with no maximum, carries a lb/ac unit rather than kg product/ha, has no itemized N-P-K units and no defensible default',
    );
    // The engine does expose the product band and N-P-K units to the wizard;
    // the schema just does not bound the field to them (action-fields.ts:558).
    const form = await openAction(page, 'fertilize');
    await expect(form.getByText(/kg product\/ha/i)).toBeVisible();
    await expect(form.getByText(/N-P-K/i)).toBeVisible();
  });

  test('The wizard shows pool, saturation, cost and the wet-spring state before Confirm, and the receipt repeats them after.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: the fertilize form shows neither pool, saturation nor wet-spring state before Confirm, and its receipt does not repeat them; the retention factor reaches the application (L-1) but the wet-spring state is never surfaced to the player (H-3)',
    );
    const form = await openAction(page, 'fertilize');
    await expect(form.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(form.getByText(/wet-spring/i)).toBeVisible();
    await expect(form.getByText(/saturation/i)).toBeVisible();
  });

  test('The balance receipt shows its residual rather than forcing it to zero, and an unpublished flux says "not published".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Crop inputs' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no balance receipt to show a residual, and an unpublished flux is silently omitted instead of saying "not published"; the engine asserts the mass balance internally (residual above 1e-6 kg/ha fails closed) but the residual is never published (M-4)',
    );
    await expect(office.getByText(/Residual .*kg N\/ha/)).toBeVisible();
    await expect(office.getByText(/not published/).first()).toBeVisible();
  });

  test('A test names the behaviour: a saturated spell posts denitrification and leaching as separate rows and the receipt still balances against the pool change.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Crop inputs' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a saturated spell cannot be driven from the UI, the pathways have no separate rows, and there is no receipt that balances against a pool change; the engine does debit both pathways from nitrate through applyNutrientFlux, but at roughly four times the published daily rate (H-1)',
    );
    await expect(office.getByText(/Denitrified/).first()).toBeVisible();
    await expect(office.getByText(/Leached/).first()).toBeVisible();
    await expect(office.getByText(/Pool change/)).toBeVisible();
  });
});
