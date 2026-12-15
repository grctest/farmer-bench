import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Nutrient-sufficiency uptake farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crop desk with a Nutrition tab - three
 * sufficiency gauges (N, P, K), a pH factor, a stage demand chart, an uptake
 * progress line, a Fertilize planner and the harvest export card; the season
 * recap's nutrient ledger.
 *
 * Analysis (Partially supported): Partially supported. Per-nutrient
 * sufficiency, the limiting nutrient and pH quality already read as words and
 * numbers, but the stage-shaped demand curve, the uptake gap and the harvest
 * export ledger are missing, and the units mix lb/ac with kg/ha.
 */
const prompt = loadPrompt('environmental-prompts/09-nutrient-sufficiency-uptake-farmer.md');

/** The Crop desk of the Farm office. */
async function cropDesk(page: Page) {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Crop desk', exact: true }),
  ).toBeVisible();
  return office;
}

async function closeOffice(page: Page): Promise<void> {
  await page
    .getByRole('dialog', { name: 'Farm office' })
    .getByRole('button', { name: 'Close' })
    .click();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('N, P, K pools and pH are visible before an application.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Nutrient gauges' }),
    ).toBeVisible();
    await expect(
      office.getByRole('heading', { name: 'Nutrient check' }),
    ).toBeVisible();
    // Either the pools render, or the desk is honest that none were reported.
    await expect(
      office
        .getByText(
          /Soil N \d+ lb\/ac|Not published - no field reports nutrient sufficiency\./,
        )
        .first(),
    ).toBeVisible();
  });

  test("A product's nutrient units are itemized and visibly added to the pool.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Crop inputs' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no frontend surface itemizes a product\'s N-P-K composition, and the gauges show no before -> after move when a product is applied',
    );
    await closeOffice(page);
    const form = await openAction(page, 'fertilize');
    await expect(form.getByText(/N-P-K/i)).toBeVisible();
    await expect(form.getByText(/sufficiency \d+% -> \d+% \(est\.\)/i)).toBeVisible();
  });

  test('The stage demand curve and cumulative uptake are shown over thermal time.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Nutrient gauges' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: relativeThermalTime is published by the engine but dropped by the client view, and neither the demand curve nor cumulative uptake is projected or drawn',
    );
    await expect(office.getByText(/thermal time/i).first()).toBeVisible();
    await expect(office.getByText(/cumulative uptake/i).first()).toBeVisible();
  });

  test('A limiting nutrient or pH factor is attributed to the growth or yield cap.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Nutrient check' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the limiting nutrient and pH quality are badged as percentages, but no yield-cap number is attached to either',
    );
    await expect(office.getByText(/yield cap/i).first()).toBeVisible();
  });

  test('Harvest export is reconciled against applied and remaining nutrients.', async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    await expect(
      recap.getByRole('heading', { name: 'Inputs and water' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the recap nutrition row stops at an advisory line and says the yield response is not published - no harvest export card or nutrient ledger exists',
    );
    await expect(recap.getByText(/harvest export/i)).toBeVisible();
  });

  test('Any uptake or sufficiency value the engine does not publish shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The desk already says "Not published" when it has no sufficiency read.
    await expect(
      office
        .getByText(
          /Crop sufficiency: Not published|Not published - no field reports nutrient sufficiency\.|N \d+%/,
        )
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no per-stage state - the chart that would keep the demand curve and say "actual uptake not published for this stage" does not exist',
    );
    await expect(office.getByText(/actual uptake not published/i)).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on the Nutrition tab or planner; fields and products are named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // The desk currently identifies the field by its raw engine id.
    await expect(office.getByText('F-001').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Crop desk labels the field by its raw engine id F-001, and there is no Nutrition tab or planner that names it',
    );
    await plainLanguage(page);
    await expect(office.getByText('F-001')).toHaveCount(0);
  });

  test('Every nutrient figure names its element and unit (kg N/ha), pH is labelled unitless, and the rate is bounded and defaulted.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    // Elements are named today, but the sufficiency check mixes lb/ac with kg/ha.
    await expect(
      office
        .getByText(
          /Soil N \d+ lb\/ac|Not published - no field reports nutrient sufficiency\./,
        )
        .first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the gauges carry no unit at all (unit=""), the check mixes lb/ac with kg/ha, pH is not labelled unitless, and the fertilize rate is min 0 with no maximum or default',
    );
    await expect(office.getByText(/kg N\/ha/).first()).toBeVisible();
  });

  test("The planner shows each gauge's expected move and the cost before Confirm, and the receipt keeps them after.", async ({
    page,
  }) => {
    await startFarm(page);
    await cropDesk(page);
    test.fail(
      true,
      'gap: the fertilize form previews no gauge move and its receipt is the generic settlement ticket, not the nutrient before -> after lines',
    );
    await closeOffice(page);
    const form = await openAction(page, 'fertilize');
    await expect(form.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(form.getByText(/sufficiency \d+% -> \d+% \(est\.\)/i)).toBeVisible();
    await expect(form.getByText(/cost/i).first()).toBeVisible();
  });

  test('The limiting nutrient is named in text, and an unpublished uptake value says so instead of showing zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Nutrient check' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the limiting nutrient is a badge, not a sentence with a demand share, and an unpublished uptake value has no per-stage "not published" line',
    );
    await expect(office.getByText(/is limiting at \d+% of demand/i)).toBeVisible();
    await expect(office.getByText(/actual uptake not published/i)).toBeVisible();
  });

  test('A test names the behaviour: the demand curve outruns the pool, the limiting gauge falls, and a timely application recovers it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Nutrient gauges' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no demand curve, no gauge history and no application preview that could show the gauge falling and recovering',
    );
    await expect(office.getByText(/demand curve/i).first()).toBeVisible();
    await expect(office.getByText(/recovers the gauge/i)).toBeVisible();
  });
});
