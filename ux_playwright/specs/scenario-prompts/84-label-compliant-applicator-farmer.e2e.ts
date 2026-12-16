import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Label-compliant applicator farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Spray desk with the Label card, Field
 * conditions, Buffer map, Gate summary and Consequence panel; suggestion cards
 * ("Buffer is short by 18 m for this product"); journal and inbox results.
 *
 * Analysis (Partially supported): the Pest and Crop desks publish a real
 * label catalog, the Crop desk lists PHI/REI/buffer/resistance per label
 * record, the Sprayer care card shows a label pre-flight for the first field,
 * and the spray tool enforces hard gates; but there is no Spray desk, no gate
 * summary with Blocked/Warned/Priced/Not-enforced words, no buffer map with
 * required versus actual distance, and no consequence panel or started-clock
 * view.
 *
 * Results (prompt_results/agent-readiness-v6/label-compliant-applicator-farmer):
 * partially functional; findings 1 high, 3 medium, 4 low - a caller bufferM
 * replaces the label buffer (LA-1), strict policy is the default while the
 * published policy says standard (LA-2), per-zone checks use the field stage
 * (LA-3), the annual-rate cap ignores queued orders (LA-4), the REI supervisor
 * is not roster-validated (LA-5), the rate unit names drift (LA-6), REI is a
 * hardcoded 12 h (LA-7) and reiEntryOutcome is unwired (LA-8); the prior
 * strict-policy finding is resolved and the numeric-override finding only
 * survives for bufferM.
 */
const prompt = loadPrompt('scenario-prompts/84-label-compliant-applicator-farmer.md');

/** The farm office with the Fields desk open. */
async function fieldsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Fields');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every gate row states whether it is blocked, warned, priced or not enforced.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    // The field environment board publishes a spray stop line...
    await expect(office.getByText('Field environment').first()).toBeVisible();
    await expect(office.getByText(/Spray( stop not reported|:)/).first()).toBeVisible();
    // ...but there is no per-gate summary with a status word.
    test.fail(
      true,
      'gap: LA-2 (Medium) - the spray stop is a single line; there is no gate summary with Blocked, Warned, Priced or Not enforced rows. The engine blocks PHI, REI, plant-back, buffer and unlabelled crop, and under the strict default also stage, pollinator, max rate, annual rate, RUP, wind, drift, rainfast and inversion, while standard mode would only price them',
    );
    await expect(
      office.getByRole('region', { name: /gate summary/i }),
    ).toBeVisible();
  });

  test('The buffer requirement and the actual distance are both shown before booking.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: LA-1 (High) - no buffer requirement or actual distance to a sensitive neighbour is shown together before a booking; the label has a buffer and the pre-flight has a distance, but there is no map, and a caller bufferM (even 0) replaces the label buffer so the BUFFER block never fires',
    );
    await expect(
      office.getByRole('region', { name: /buffer map/i }),
    ).toBeVisible();
  });

  test('The re-entry, PHI and plant-back clocks are visible and enforced at the right places.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: LA-5/LA-7 (Low/Low) - no re-entry, PHI or plant-back clock is shown as a started clock, and nothing enforces them at booking or harvest; PHI/REI are static label rows, REI is a hardcoded 12 h for every product, and the supervisor override id is not roster-validated',
    );
    await expect(office.getByText(/re-entry/i).first()).toBeVisible();
  });

  test('A zone pass and a whole-field pass receive the same legal checks.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: LA-3/LA-4 (Medium/Medium) - there is no spray form, so a zone pass and a whole-field pass cannot be compared for the same checks; the engine shares the threshold set but judges every zone by the field stage, and the annual-rate cap ignores queued/active orders',
    );
    await expect(office.getByRole('combobox', { name: /zone/i })).toBeVisible();
  });

  test('Harvest refuses inside the PHI and says how long remains.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: no harvest card carries the PHI clock; the engine downgrades an inside-PHI harvest to sample grade with a violation, but the player is neither told how long remains nor refused',
    );
    await expect(office.getByText(/pre-harvest interval|PHI/i).first()).toBeVisible();
  });

  test('A resistance warning names the mode of action and an alternative.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: the resistance row exists on the Crop desk and same-mode passes accrue resistance, but no warning names a mode of action or an alternative product',
    );
    await expect(office.getByText(/mode of action/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON, product id or field id appears on the Spray desk or in the gate summary; the label reads as rules with their label lines.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The label catalog is a real desk projection...
    await expect(
      office.getByText('Crop protection labels').first(),
    ).toBeVisible();
    await expect(office.getByText('provisional magnitudes').first()).toBeVisible();
    test.fail(
      true,
      'gap: LA-2 (Medium) - there is no Spray desk or gate summary; the label panel calls its magnitudes provisional and says they never block, while the spray tool blocks PHI/REI/plant-back/buffer and, by default, the strict set, and the strict/standard split is unexplained',
    );
    await expect(
      office.getByRole('region', { name: /gate summary/i }),
    ).toBeVisible();
  });

  test('Rate is bounded by the label maximum with its unit and a default; zone is a picker; the boom width change updates the buffer figure live.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: LA-1/LA-6 (High/Low) - there is no spray form with a label-bounded rate, a zone picker or a boom width that updates the buffer; boom, zone and setup are buried raw arguments, and the label max-rate field is named lb/acre while holding L/acre',
    );
    await expect(
      office.getByRole('spinbutton', { name: /rate/i }),
    ).toBeVisible();
  });

  test("The gate summary shows every check's status and current value (wind, buffer, stage, clocks) beside the choice, and the deal - cost, re-entry, PHI - before booking.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no gate summary - SprayLabelCheckView already publishes stage, rate, annual applied, distance, buffer, harvest day, hours since application, plant-back, mode of action and the strict flag, but no view renders it, only the first field is covered, and the buffer it shows can be caller-replaced (LA-1)',
    );
    await expect(
      office.getByRole('region', { name: /gate summary/i }),
    ).toBeVisible();
  });

  test('Booking ends in an in-dialog receipt with the re-entry clock and PHI date; a refusal keeps the typed values and names one rule to fix.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no booking step, so no receipt with the re-entry clock and PHI date exists, and no refusal keeps the typed values while naming one rule (the engine returns LABEL_VIOLATION with per-zone or whole-field blocks)',
    );
    await expect(office.getByText(/PHI date/i).first()).toBeVisible();
  });

  test('A missing measurement is worded as "not measured", never shown as 0.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: the buffer distance has no surface at all, so a missing measurement can never be worded "not measured" instead of 0 m; a caller bufferM of 0 is exactly the silent zero the prompt forbids (LA-1)',
    );
    await expect(office.getByText(/not measured/i).first()).toBeVisible();
  });

  test('The desk and form render at 360 px without horizontal overflow and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no spray form to render at 360 px or axe-scan; only the Field desk exists inside the office dialog',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /spray form/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: a short buffer blocks the booking with the required and actual distance shown, and a warned bloom gate is still recorded as warned on the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: LA-1/LA-2 (High/Medium) - no booking can be attempted, so a short buffer cannot block it with required and actual distances (a caller bufferM can disable the block), and no receipt can record a warned bloom gate because the strict default blocks it instead of warning',
    );
    await expect(
      office.getByRole('region', { name: /gate summary/i }),
    ).toBeVisible();
    await expect(office.getByText(/bloom/i).first()).toBeVisible();
  });
});
