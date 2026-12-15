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
      'gap: the spray stop is a single line - there is no gate summary with Blocked, Warned, Priced or Not enforced rows, and refusals are only codes explained elsewhere',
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
      'gap: no buffer requirement or actual distance to a sensitive neighbour is shown together before a booking - the label has a buffer and the pre-flight has a distance, but there is no map',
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
      'gap: no re-entry, PHI or plant-back clock is shown as a started clock, and nothing enforces them at booking or harvest - PHI/REI are static label rows',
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
      'gap: there is no spray form, so a zone pass and a whole-field pass cannot be compared for the same checks - zone work is a hint only',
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
      'gap: no harvest card carries the PHI clock, so a harvest inside the interval is neither refused nor told how long remains',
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
      'gap: the resistance row exists on the Crop desk but no warning names a mode of action or an alternative product',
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
      'gap: there is no Spray desk or gate summary - the label panel calls its magnitudes provisional and says they never block, while the spray tool treats PHI/REI/plant-back/buffer as hard gates, and the strict/standard split is unexplained',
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
      'gap: there is no spray form with a label-bounded rate, a zone picker or a boom width that updates the buffer - boom, zone and setup are buried raw arguments',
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
      'gap: there is no gate summary - SprayLabelCheckView already publishes stage, rate, annual applied, distance, buffer, harvest day, hours since application, plant-back, mode of action and the strict flag, but no view renders it, and only the first field is covered',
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
      'gap: there is no booking step, so no receipt with the re-entry clock and PHI date exists, and no refusal keeps the typed values while naming one rule',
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
      'gap: the buffer distance has no surface at all, so a missing measurement can never be worded "not measured" instead of 0 m',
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
      'gap: no booking can be attempted, so a short buffer cannot block it with required and actual distances, and no receipt can record a warned bloom gate',
    );
    await expect(
      office.getByRole('region', { name: /gate summary/i }),
    ).toBeVisible();
    await expect(office.getByText(/bloom/i).first()).toBeVisible();
  });
});
