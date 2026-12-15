import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Label-compliant applicator farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Spray desk with the Label card, Field
 * conditions, Buffer map, Gate summary and Consequence panel; suggestion cards
 * ("Buffer is short by 18 m for this product"); journal and inbox results.
 */
const prompt = loadPrompt('scenario-prompts/84-label-compliant-applicator-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every gate row states whether it is blocked, warned, priced or not enforced.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The field environment board publishes a spray stop line...
    await expect(office.getByText('Field environment').first()).toBeVisible();
    await expect(office.getByText(/Spray( stop not reported|:)/).first()).toBeVisible();
    // ...but there is no per-gate summary with a status word.
    test.fail(
      true,
      'gap: the spray stop is a single line - there is no gate summary with Blocked, Warned, Priced or Not enforced rows',
    );
    await expect(
      office.getByRole('region', { name: /gate summary/i }),
    ).toBeVisible();
  });

  test('The buffer requirement and the actual distance are both shown before booking.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: no buffer requirement or actual distance to a sensitive neighbour is shown anywhere before a booking',
    );
    await expect(
      office.getByRole('region', { name: /buffer map/i }),
    ).toBeVisible();
  });

  test('The re-entry, PHI and plant-back clocks are visible and enforced at the right places.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: no re-entry, PHI or plant-back clock is shown, and nothing enforces them at booking or harvest',
    );
    await expect(office.getByText(/re-entry/i).first()).toBeVisible();
  });

  test('A zone pass and a whole-field pass receive the same legal checks.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no spray form, so a zone pass and a whole-field pass cannot be compared for the same checks',
    );
    await expect(office.getByRole('combobox', { name: /zone/i })).toBeVisible();
  });

  test('Harvest refuses inside the PHI and says how long remains.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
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
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: no resistance warning names a mode of action or an alternative product',
    );
    await expect(office.getByText(/mode of action/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON, product id or field id appears on the Spray desk or in the gate summary; the label reads as rules with their label lines.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: field rows are headed by raw field ids in mono, and there is no label card that reads as rules with their label lines',
    );
    await expect(
      office.getByRole('region', { name: /label/i }),
    ).toBeVisible();
  });

  test('Rate is bounded by the label maximum with its unit and a default; zone is a picker; the boom width change updates the buffer figure live.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no spray form, so rate has no label maximum, zone no picker and boom width no live buffer figure',
    );
    await expect(
      office.getByRole('spinbutton', { name: /rate/i }),
    ).toBeVisible();
  });

  test("The gate summary shows every check's status and current value (wind, buffer, stage, clocks) beside the choice, and the deal - cost, re-entry, PHI - before booking.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no gate summary, so no wind, buffer, stage or clock value is shown beside a choice and no cost/re-entry/PHI deal is previewed',
    );
    await expect(
      office.getByRole('region', { name: /gate summary/i }),
    ).toBeVisible();
  });

  test('Booking ends in an in-dialog receipt with the re-entry clock and PHI date; a refusal keeps the typed values and names one rule to fix.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no booking step, so no receipt with re-entry clock and PHI date exists, and no refusal keeps typed values while naming one rule',
    );
    await expect(office.getByText(/PHI date/i).first()).toBeVisible();
  });

  test('A missing measurement is worded as "not measured", never shown as 0.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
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
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no spray form to render at 360 px or axe-scan; only the Field desk exists inside the office dialog',
    );
    await expect(
      office.getByRole('region', { name: /spray form/i }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names the behaviour: a short buffer blocks the booking with the required and actual distance shown, and a warned bloom gate is still recorded as warned on the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field environment').first()).toBeVisible();
    test.fail(
      true,
      'gap: no booking can be attempted, so a short buffer cannot block it and no receipt can record a warned bloom gate',
    );
    await expect(
      office.getByRole('region', { name: /gate summary/i }),
    ).toBeVisible();
    await expect(office.getByText(/bloom/i).first()).toBeVisible();
  });
});
