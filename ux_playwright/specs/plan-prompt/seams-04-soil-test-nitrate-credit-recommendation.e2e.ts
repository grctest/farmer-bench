import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Soil test, nitrate credit and recommendation chain - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Soil health card on the field detail and in
 * the plan queue when a field is near planting; a "Test your soil" suggestion
 * with cost and turnaround; a Nitrate credit chip with a freshness bar; a
 * Nitrogen recommendation card; a link to the fertilizer work order.
 *
 * Analysis (Partially supported): the engine samples with a real per-composite
 * cost and a 1-3 business-day lab delay, publishes analytes with an error model,
 * decays the nitrate credit on a 30-day half-life, settles it once and stamps
 * it, and the dashboard already has a nitrogen planner and a generic `Soil test
 * a field` action; but no surface shows the lab result, the nitrate credit, its
 * freshness or a recommendation that visibly subtracts it, and the sampling
 * form exposes only the field.
 *
 * Results (prompt_results/entity-readiness/seams/soil-test-nitrate-credit-recommendation):
 * partially ready (Partially functional); findings 0 high, 3 medium, 3 low -
 * F1 the Night settlement tops the sampled pool back up while the
 * recommendation also subtracts the same measurement, F2 freshness differs
 * between advice, order and settlement, F3 sampling labour is optional.
 */
const prompt = loadPrompt('plan-prompt/seams-04-soil-test-nitrate-credit-recommendation.md');

/** Open a tool from the "All farm tools" index, searched by its tool name. */
async function openTool(page: Page, needle: string): Promise<Locator> {
  await page.getByRole('button', { name: 'More tools' }).click();
  const index = page.getByRole('dialog', { name: 'All farm tools' });
  await index.getByRole('textbox', { name: 'Search tools' }).fill(needle);
  await index.locator('ul button').first().click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can sample a field, read the result and create a fertilizer order without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'soil_test');
    await action.getByLabel('Target').selectOption({ index: 0 });
    await expect(
      action.getByRole('button', { name: 'Review' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F3 (Medium) and F6 (Low) - the sampling form exposes only the field: no result card is rendered in the guided UI and no fertilizer order is offered from the result, so the action\'s rich response dies in the outcome banner; sampling labour is optional (no operator, hours or wage posted), and the immediate-credit branch persists no one-shot marker',
    );
    await expect(action.getByText(/fertilizer order/i)).toBeVisible();
    await expect(action.getByText(/result day/i)).toBeVisible();
  });

  test('The nitrate credit comes from the measured result, never a typed value, and its freshness is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'soil_test');
    await expect(action.getByLabel('Target')).toBeVisible();
    expect(
      await action.getByLabel(/nitrate/i).count(),
      'no nitrate number is an input',
    ).toBe(0);
    test.fail(
      true,
      'gap: F2 (Medium) - two nitrates share one label: the planner shows the live soil pool (input-plan.ts:593) while the decayed lab credit (30-day half-life, 0.5 ** (age / 30) only under active growth, soil-test.ts:484-525) never reaches the screen, and advice, order and settlement compute its freshness differently, so no freshness bar, age or expiry day is shown',
    );
    await expect(
      action.getByText(/freshness|days old|half-life/i).first(),
    ).toBeVisible();
  });

  test('The recommendation subtracts the same credit the field shows.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'soil_test');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: F1 (Medium) and F2 (Medium) - no nitrogen recommendation card exists: the MRTN band and rotation credits are shown (crop-desk.tsx:1310-1330) but there is no soil-test credit line, so "crop need - credit = rate" is never displayed; the engine also subtracts the same measurement from the rate that Night settlement writes back into the pool',
    );
    await expect(action.getByText(/crop need/i)).toBeVisible();
    await expect(action.getByText(/credit/i).first()).toBeVisible();
  });

  test('The credit settles once per season and a second attempt is refused with an explanation.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'soil_test');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: F1 (Medium) and F6 (Low) - no credit is ever applied or stamped in the UI: the settlement stamps nitrateCreditSettlement on the record (soil-test.ts:563-570) but no tool reports it, a second test re-credits the same nitrate after a top-up, and the immediate-credit branch can mutate soil without the marker, so no second-attempt refusal with the first day is shown',
    );
    await expect(action.getByText(/already applied/i)).toBeVisible();
    await expect(action.getByText(/applied on day \d+/i)).toBeVisible();
  });

  test('A voided or stale result fails closed and suggests resampling.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'soil_test');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: F1 (Medium) - no stale or voided result state is rendered: the conditions assessment (soil-test.ts:1023-1068) is ignored and echoed back, and no resampling suggestion exists; an invalidated analyte already yields a null credit, which is the honest state the UI should surface',
    );
    await expect(action.getByText(/resample/i)).toBeVisible();
    await expect(action.getByText(/cannot be used|voided/i)).toBeVisible();
  });

  test('The fertilizer order debits inventory and cash once.', async ({
    page,
  }) => {
    await startFarm(page);
    const fertilize = await openTool(page, 'fertilize');
    await expect(
      fertilize.getByText(/Soil test first so you apply the right nutrient/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F4 (Low) - no fertilizer order is ever created from a soil-test recommendation, so the single inventory and cash debit cannot be observed; the soil-test fee itself sets cash from the previous cash field instead of the ledger balance, so a pre-existing divergence drifts silently',
    );
    await expect(fertilize.getByText(/inventory on hand/i)).toBeVisible();
  });

  test('Harvest quality visibly connects to the net credited nitrogen.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F5 (Low) and stage-05 - the stand card shows a quality percentage (field-desk.tsx:848-850) but never mentions net credited nitrogen or the soil test that produced it; the quality path is applyCropNutrientUptake -> nutrientQuality -> dailyQualityProduct -> biologicalYield, not the documented yieldPotential',
    );
    await expect(office.getByText(/net credited nitrogen/i).first()).toBeVisible();
  });

  test('The test record survives the tick and year boundary and is inspectable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage-01 (Durable: Pass) - the record is ordinary persisted state validated by assertSoilTestRecord, but no soil-test record is listed on the field desk, so nothing shows it surviving a tick or the year boundary',
    );
    await expect(office.getByText(/soil test history/i)).toBeVisible();
  });

  test('The soil test, credit and recommendation surfaces carry no raw tool name, JSON or analyte id; every number shows its unit.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'soil_test');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: no analyte rows with values, error bands and units are rendered in the guided UI - the result only comes back as raw ppm fields in the unguided receipt',
    );
    await expect(action.getByText(/± ?\d+ ?%/).first()).toBeVisible();
    await expect(action.getByText(/kg\/ha|ppm/).first()).toBeVisible();
  });

  test('Composite count is a bounded whole number with a default and a live total cost; the field is a picker, not a typed id.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'soil_test');
    const target = action.getByLabel('Target');
    await expect(target).toBeVisible();
    expect(
      await target.evaluate((element) => element.tagName),
      'the field is a picker, not a typed id',
    ).toBe('SELECT');
    test.fail(
      true,
      'gap: stage-01 - the composite count max(1, ceil(acres/20)) is derived from acres (soil-test.ts:227) with no control, no default shown and no total cost beside it - each composite costs 1,500c ($15)',
    );
    await expect(action.getByLabel(/composite/i)).toBeVisible();
    await expect(action.getByText(/\$15 each|total cost/i).first()).toBeVisible();
  });

  test('The credit chip, the recommendation line item and the fertilizer preview show the same credit value before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'soil_test');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: F2 (Medium) - none of the three surfaces (credit chip, recommendation line item, fertilizer preview) exists, so no shared credit value can be compared before commitment; even if they did, advice, order and settlement apply different freshness rules to the same test',
    );
    await expect(action.getByText(/credit/i).first()).toBeVisible();
  });

  test('An unavailable analyte is labelled "not measured" with its reason and is never rendered as zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'soil_test');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: stage-01 - the analyte result table is not rendered in the guided UI, so an unavailable analyte has no "not measured" state with its reason; the engine already returns a null credit for invalidated analytes rather than a fabricated value',
    );
    await expect(action.getByText(/not measured/i)).toBeVisible();
  });

  test('A test names the freshness behaviour: the credit decays with age, the recommendation stops subtracting it when stale, and a second settlement is refused.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openTool(page, 'soil_test');
    await expect(action.getByLabel('Target')).toBeVisible();
    test.fail(
      true,
      'gap: F1 (Medium) and F2 (Medium) - no credit, recommendation or settlement surface exists, so the 30-day half-life decay, the stale cutoff and the second-settlement refusal have nothing to show; the engine itself re-credits the same nitrate after a top-up and disagrees on freshness between paths',
    );
    await expect(action.getByText(/decay|stale/i).first()).toBeVisible();
    await expect(action.getByText(/already applied/i)).toBeVisible();
  });
});
