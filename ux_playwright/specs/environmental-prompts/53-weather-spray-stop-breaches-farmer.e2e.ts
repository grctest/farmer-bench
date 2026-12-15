import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Weather spray stops and breaches - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the spray job card with the live gauge, the
 * stop dialog, the breach confirmation, the drift panel and the rainfast
 * countdown.
 *
 * Analysis (Partially supported): Partially supported - the engine checks
 * wind, drift, rainfast and buffer against the label, prices a breach at
 * completion and records it in compliance, and the pest desk publishes the
 * product label terms, but there is no live gauge, no stop dialog, no breach
 * price before the choice, no drift picture and no rainfast countdown in the
 * dashboard.
 */
const prompt = loadPrompt('environmental-prompts/53-weather-spray-stop-breaches-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The spray ticket shows stop rules, buffer, drift terms and rainfast interval.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: the label catalog is per product, not a per-job spray ticket - field, product, rate and window are spread across the generic spray_field form with no buffer or stop-rule summary (action-fields.ts:544-556)',
    );
    await expect(office.getByText(/stop rule/i).first()).toBeVisible();
    await expect(office.getByText(/buffer/i).first()).toBeVisible();
    await expect(office.getByText(/rainfast/i).first()).toBeVisible();
    await expect(office.getByText(/drift/i).first()).toBeVisible();
  });

  test('A wind or rain rule trip offers stop or a priced breach, never a silent continue.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: there is no stop dialog - the breach is detected and priced only when the work order completes, so the player never chooses stop or continue with a price in front of them (crop-operations.ts:1214-1280)',
    );
    await expect(office.getByRole('button', { name: /stop the job/i })).toBeVisible();
    await expect(office.getByText(/breach/i).first()).toBeVisible();
  });

  test('The breach receipt itemizes the penalty and the drift factor.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no breach receipt exists - the $15/h rebook debit and the compliance penalty are split engine numbers that never appear before or after as one itemized receipt (crop-operations.ts:127,1238; compliance.ts:832)',
    );
    await expect(office.getByText(/drift factor/i)).toBeVisible();
    await expect(office.getByText(/penalty/i).first()).toBeVisible();
  });

  test('Rain inside the rainfast interval forces rework with its cost shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: rainfast is a label magnitude with no countdown, rain probability or rework cost - the washout consequence is engine-side only (application-constraints.ts:294-300)',
    );
    await expect(office.getByText(/rework/i).first()).toBeVisible();
    await expect(office.getByText(/rework cost/i)).toBeVisible();
  });

  test('Forecast uncertainty is shown on the gauge and window.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: there is no spray gauge or spray window, so neither can carry a forecast uncertainty band - the weather strip spray chip is today-only and names no rule (weather-strip.tsx:143-159)',
    );
    await expect(office.getByText(/forecast band/i)).toBeVisible();
  });

  test('No raw field or product id appears; field, product and window are pickers and the reason note is bounded and optional.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    test.fail(
      true,
      'gap: no spray ticket form exists with field, product and window pickers or a bounded optional reason note - the label panel itself prints the raw product id',
    );
    await noEngineIds(page);
    await expect(page.getByText(/product picker|field picker/i)).toBeVisible();
  });

  test('The breach price and drift factor appear in the stop dialog before Continue, and the receipt itemizes them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: there is no stop dialog, so the breach price and drift factor are never shown before a Continue choice',
    );
    await expect(office.getByRole('button', { name: /Continue.*\$/ })).toBeVisible();
    await expect(office.getByText(/drift factor/i)).toBeVisible();
  });

  test('STOP is the default and primary action; continuing requires an explicit acknowledgement.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: there is no stop dialog with STOP as the primary action and an acknowledgement before continuing',
    );
    await expect(office.getByRole('button', { name: /^STOP/ })).toBeVisible();
    await expect(office.getByText(/acknowledg/i).first()).toBeVisible();
  });

  test("The gauge carries the measured value with units and the forecast band's time, and nothing is colour-only.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: there is no live spray gauge with a measured wind value, units and the forecast band time - and the label panel prints only magnitudes, no state words',
    );
    await expect(office.getByText(/measured at the field/i)).toBeVisible();
    await expect(office.getByText(/km\/h/).first()).toBeVisible();
    await expect(office.getByText(/band.*(as of|updated|issued)|(as of|updated|issued).*band/i)).toBeVisible();
  });

  test('A test names the stop-not-failure copy and asserts the job is held, not failed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Quick actions')).toBeVisible();
    test.fail(
      true,
      'gap: no mid-job stop exists and a stopped job is not modelled as held - there is no job state, remaining area, next window or resume verb',
    );
    await expect(office.getByText(/job is held/i)).toBeVisible();
    await expect(office.getByText(/next window/i)).toBeVisible();
    await expect(office.getByText(/held at \d+%/i)).toBeVisible();
  });
});
