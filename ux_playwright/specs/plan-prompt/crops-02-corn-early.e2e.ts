import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Corn (early hybrid) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the spring seed picker ("Early hybrid:
 * finishes ~8 days sooner"), the Field card frost-risk chip, the Harvest
 * banner and the season review comparing hybrids.
 *
 * Analysis (Partially supported): the generic corn loop (plant, chips, harvest
 * moisture, storage, spot sale) exists and a variety table publishes maturity
 * offset, yield potential, disease resistance and seed-cost premium, but the
 * early hybrid's actual decision - an eight-day maturity trade against frost,
 * yield, disease and seed cost - has no comparison, no dated frost-escape
 * readout and no season-review verdict, and `get_field_status` already
 * computes the frost margin that nothing renders.
 *
 * Results (prompt_results/entity-readiness/crops/corn): partially functional;
 * findings 1 medium, 7 low - green snap cannot occur because `greenSnapFactor`
 * has no caller (CG-01), the harvest window is advisory rather than enforced
 * (CG-06) and every corn magnitude carries low-confidence provenance (CG-08);
 * economic result not established.
 */
const prompt = loadPrompt('plan-prompt/crops-02-corn-early.md');

/** The Crops desk inside the Farm office. */
async function cropDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop desk' }),
  ).toBeVisible();
  return office;
}

/** The plant action dialog, opened from the corn catalog card. */
async function plantCorn(page: Page): Promise<Locator> {
  const office = await cropDesk(page);
  await office.getByRole('button', { name: /^Plant Corn/ }).first().click();
  const plant = page.getByRole('dialog').last();
  await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
  return plant;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain in one sentence why they would or would not pay the early-hybrid premium after one season.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The variety table publishes maturity, yield, disease and seed cost.
    await expect(office.getByRole('heading', { name: 'Varieties' })).toBeVisible();
    test.fail(
      true,
      'gap: the season review cannot answer the question - variety ids and per-variety yields are explicitly not reported, so frost loss avoided, yield difference and seed cost cannot be reconciled. The early hybrid is a real catalog crop (corn_early, 1,250 GDD, its own earlier windows) with corn_early_95rm at 1,150 GDD',
    );
    await expect(
      office.getByRole('columnheader', { name: 'Yield pot.' }),
    ).toBeVisible();
    await expect(office.getByText(/Was the premium worth it/i)).toBeVisible();
  });

  test('The planting dialog shows the earlier window, the seed premium and the non-RMA caveat before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantCorn(page);
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no plant case in the deal block - the player never sees the earlier harvest window, the signed seed delta or a final-planting day; the insurance deadline is a placeholder although the engine knows the RMA final day and the FINAL_PLANTING_VOID_FACTOR 0.7 coverage void',
    );
    await expect(plant.getByText(/seed premium|seed delta/i)).toBeVisible();
    await expect(plant.getByText(/harvest window/i)).toBeVisible();
  });

  test('The frost-escape benefit appears as a dated risk comparison, not a cosmetic badge.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByText('Rotation & calendar')).toBeVisible();
    test.fail(
      true,
      'gap: get_field_status already computes predictedMaturityDay, frostEscapeMarginDays and frostRisk from a fixed frost day, but nothing renders them - there is no frost strip, probability or days-before-frost counter',
    );
    await expect(office.getByText(/first frost/i)).toBeVisible();
    await expect(office.getByText(/days before frost/i)).toBeVisible();
  });

  test('A frost event on the early hybrid produces a clear loss explanation and recovery options.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByRole('heading', { name: 'Field conditions' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no frost-event panel - the engine refuses on CROP_NOT_MATURE with a raw code, and no surface explains the stage at frost, the graded frost-kill loss or the salvage options',
    );
    await expect(office.getByText(/salvage/i)).toBeVisible();
  });

  test('The season review reconciles frost loss avoided, yield difference and seed cost.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByText('Rotation timeline')).toBeVisible();
    test.fail(
      true,
      'gap: the season recap has only decision counts and failure codes; variety ids and per-variety yields are not published, so the three lines and the net cannot be shown, and CG-08 marks the corn magnitudes low-confidence provenance',
    );
    await expect(office.getByText(/frost loss avoided/i)).toBeVisible();
  });

  test("The hybrid's disease susceptibility visibly affects at least one scouting or loss message.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(office.getByRole('heading', { name: 'Field conditions' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the risk chips carry pest, water, residue and pollination but no disease-tolerance chip, and no scouting or loss message names the hybrid resistance; disease severity already maps to yield at harvest (diseaseSeverityYieldFactor)',
    );
    await expect(office.getByText(/disease resistance/i).first()).toBeVisible();
  });

  test('The planting dialog never shows a raw hybrid id, a tool name or JSON; the picker offers named varieties and the chosen one reads back in words on Review.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantCorn(page);
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: variety is an optional free-text field under More options - there is no named hybrid picker and no read-back on Review',
    );
    await plant.getByText('More options').click();
    await expect(
      plant.getByRole('combobox', { name: /variety/i }),
    ).toBeVisible();
  });

  test('Population and depth are bounded, unit-labelled and defaulted from the hybrid, and an out-of-band value is explained at the field instead of silently clamped.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantCorn(page);
    await plant.getByText('More options').click();
    // The inputs exist, but only as generic optional numbers.
    await expect(plant.getByRole('spinbutton').first()).toBeVisible();
    test.fail(
      true,
      'gap: population factor and depth are unbounded generic inputs with no hybrid default, no unit label and no out-of-band explanation; the engine already band-checks seed populations per crop and clamps the variety GDD target into the stand',
    );
    await expect(
      plant.getByRole('spinbutton', { name: /population/i }),
    ).toHaveAttribute('max', /\d+/);
  });

  test('Before Review, the dialog shows the seed premium delta, cash after planting and the earlier harvest window side by side; after planting, a receipt repeats them.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantCorn(page);
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: before Review the player sees only the selected field; seed cost, cash after and the earlier harvest window are absent, and the receipt prints raw camelCase keys',
    );
    await expect(plant.getByText(/cash after/i)).toBeVisible();
  });

  test('The frost-risk strip labels its probability as an estimate and a missing hybrid trait reads "not published", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // Maturity is printed with a bare `d` even though it is a GDD figure.
    await expect(office.getByText(/\d+d\b/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no frost strip, the maturity cell mislabels GDD °C-days as days, and a missing trait is interpolated as undefined rather than "not published"',
    );
    await expect(office.getByText('not published').first()).toBeVisible();
  });

  test('A test names the behaviour: choosing the early hybrid moves the harvest window forward in the preview and the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const plant = await plantCorn(page);
    await expect(plant.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no hybrid choice in the dialog and no harvest-window line in the preview or receipt to move forward',
    );
    await expect(plant.getByText(/harvest window/i)).toBeVisible();
  });
});
