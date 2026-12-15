import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Rotation-planner farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Rotation desk with a field-history grid; a
 * Crop plan board; a Diversity meter; a Penalty explainer per field and zone;
 * an Amend dialog; suggestion cards ("Field 4 has had corn 3 years running");
 * journal and inbox.
 */
const prompt = loadPrompt('scenario-prompts/89-rotation-planner-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Field history for the last four seasons is visible before a plan is recorded.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The Rotation & calendar card groups fields by current crop...
    await expect(office.getByText(/Rotation & calendar/).first()).toBeVisible();
    // ...but shows no four-season history for a field.
    test.fail(
      true,
      'gap: the rotation card groups fields by the current crop only - there is no four-season history grid, so years since each crop cannot be read before planning',
    );
    await expect(office.getByText(/years since/i).first()).toBeVisible();
  });

  test('Acceptance verdicts distinguish advisory from enforced.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Rotation & calendar/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no plan can be recorded, so no acceptance verdict is shown and advisory is never distinguished from enforced',
    );
    await expect(office.getByText(/advised against|refused/i).first()).toBeVisible();
  });

  test('Budgets are labelled as assumptions wherever they appear.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Rotation & calendar/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no plan budget field anywhere, so no figure can be labelled an assumption',
    );
    await expect(office.getByText(/assumption/i).first()).toBeVisible();
  });

  test('Amendments create numbered revisions with a variance view.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Rotation & calendar/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no amend dialog, no numbered revision and no variance view',
    );
    await expect(
      office.getByRole('region', { name: /variance/i }),
    ).toBeVisible();
  });

  test('Plan versus actual divergence is shown per field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Rotation & calendar/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the rotation card shows one current grouping, not a planned-versus-actual state per field',
    );
    await expect(office.getByText(/diverged/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON, field id or crop id appears on the Rotation desk; fields read by name and crops by common name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Rotation & calendar/).first()).toBeVisible();
    test.fail(
      true,
      'gap: rotation entries print raw field ids and the grouping key is a raw crop id (titleCased as a fallback), with no named field or crop picker',
    );
    await expect(
      office.getByRole('combobox', { name: /field/i }),
    ).toBeVisible();
  });

  test('Field, zone, crop and year are pickers or selects; budget figures are bounded, dollar-labelled and marked as assumptions.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Rotation & calendar/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no plan form, so field, zone, crop and year are not pickers and no budget figure is bounded or marked',
    );
    await expect(
      office.getByRole('spinbutton', { name: /budget/i }),
    ).toBeVisible();
  });

  test("The plan preview shows the field's history and current stand beside the chosen crop, with the acceptance verdict, penalty change and diversity effect before commitment.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Rotation & calendar/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no plan preview, so history, stand, verdict, penalty change and diversity effect are never shown together',
    );
    await expect(office.getByRole('region', { name: /crop plan/i })).toBeVisible();
    await expect(office.getByText(/diversity/i).first()).toBeVisible();
  });

  test('Recording or amending ends in an in-dialog receipt with the new revision number and `Do another`.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Rotation & calendar/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no plan receipt with a revision number and `Do another`',
    );
    await expect(office.getByText(/Do another/).first()).toBeVisible();
  });

  test('An advisory verdict is worded "advised against" everywhere, never as a refusal; an unavailable crop is disabled with its reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Rotation & calendar/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no verdict wording exists and no crop option can be disabled with a reason',
    );
    await expect(office.getByText(/advised against/i).first()).toBeVisible();
  });

  test('A missing reading is worded, not zero; the diversity meter says whether it is readout-only.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Rotation & calendar/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no diversity meter, so it can neither word a missing reading nor say whether it is readout-only',
    );
    await expect(office.getByText(/readout.only/i).first()).toBeVisible();
  });

  test('The desk and amend dialog render at 360 px without horizontal overflow and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Rotation & calendar/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no amend dialog to render at 360 px or axe-scan; only the Crop desk exists inside the office dialog',
    );
    await expect(
      office.getByRole('region', { name: /crop plan/i }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names the behaviour: corn on corn for a third year records with the continuous-corn penalty shown, and an amendment increments the revision and links the variance.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Rotation & calendar/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no plan can be recorded or amended, so neither the continuous-corn penalty nor a revision/variance link can be observed',
    );
    await expect(office.getByText(/continuous.corn/i).first()).toBeVisible();
  });
});
