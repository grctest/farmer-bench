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
 *
 * Analysis (Partially supported): the Crop desk already shows each field's
 * bounded four-season history, distinct-crop count, diversity percentage, a
 * rotation verdict with penalty factor, consecutive years and interval, and a
 * per-field detail card that names its reasons, but there is no plan board, no
 * crop-plan entry, no amendment with variance and no budget-assumption
 * surface, so the player can read rotation but cannot plan it.
 *
 * Results (prompt_results/agent-readiness-v6/rotation-planner-farmer):
 * partially functional; history, acceptance scoring and daily quality are
 * wired, but RP-01 never refuses by default, RP-02 leaves diversity with no
 * live consumer, and RP-05 reads a prior year's plan as the latest.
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
    // The rotation section and per-field history line are already read.
    await expect(office.getByText(/Rotation & calendar/).first()).toBeVisible();
    await expect(office.getByText(/History /).first()).toBeVisible();
    await expect(office.getByText(/diversity \d+%/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the history is one inline crop sequence per field - there is no four-season grid and no years-since readout, so the history cannot be read season by season before planning; Results stage 5 confirms the engine keeps exactly four engine-written seasons',
    );
    await expect(office.getByText(/years since/i).first()).toBeVisible();
  });

  test('Acceptance verdicts distinguish advisory from enforced.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // A rotation verdict with reasons is already shown per field...
    await expect(office.getByText(/Rotation & calendar/).first()).toBeVisible();
    await expect(office.getByText(/Rotation/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the verdict line reads accepted / rejected / penalised without consistently separating "refused" from "advised against - planting is allowed"; Results RP-01 (High) shows rotationAcceptance returns accepted: true unless the caller opts into strict policy',
    );
    await expect(office.getByText(/advised against/i).first()).toBeVisible();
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
      'gap: there is no plan budget field anywhere, so no figure can be labelled an assumption against actuals; Results stage 2 confirms cropPlanBudget already stamps assumptionOnly: true with basis agent assumptions, while RP-05 (Medium) lets a prior year with a higher revision shadow the current plan in get_field_budget',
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
      'gap: no crop-plan revisions exist in the UI, so nothing is numbered, superseded or compared in a variance view; Results stage 6 shows record_crop_plan and record_farm_plan already bump revision, record supersedes and re-baseline the variance, but RP-05 can hide the amended plan',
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
      'gap: the rotation card shows only the current grouping - there is no planned-versus-actual state per field and no divergence list; Results RP-10 (Low) confirms no tool compares a recorded plan to the actual planted crop or acres',
    );
    await expect(office.getByText(/diverged/i).first()).toBeVisible();
  });

  test('No raw tool name, JSON, field id or crop id appears on the Rotation desk; fields read by name and crops by common name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The crop guide already reads crops by their guide entry.
    await expect(office.getByText('Crop guide').first()).toBeVisible();
    test.fail(
      true,
      'gap: rotation entries print raw field ids and the grouping key is a raw crop id (title-cased as a fallback), with no named field or crop picker',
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
      'gap: there is no plan preview, so history, stand, verdict, penalty change and diversity effect are never shown together; Results RP-03 (Medium) shows the planting-time rotation quality path is dead, so a previewed penalty would not reach the planted stand',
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
      'gap: there is no plan receipt with a revision number and `Do another`; Results stage 6 shows the engine returns the new revision and supersedes link, but RP-05 can make the readout show an older plan',
    );
    await expect(office.getByText(/Do another/).first()).toBeVisible();
    await expect(office.getByText(/revision/i).first()).toBeVisible();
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
      'gap: no "advised against" wording exists and no crop option can be disabled with a reason (interval not met, not in guide); Results RP-01 and RP-09 (Low) show root-crop intervals stay advisory unless strict policy is requested',
    );
    await expect(office.getByText(/advised against/i).first()).toBeVisible();
  });

  test('A missing reading is worded, not zero; the diversity meter says whether it is readout-only.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Diversity already prints as a percentage when it is published...
    await expect(office.getByText(/diversity/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: diversity is a bare percentage with no band, no "what moves it" note and no statement of whether it changes quality or yield; a missing reading has no worded state; Results RP-02 (High) shows the diversity index has no live consumer outside its advisory wrapper, and RP-07 (Low) shows zones are never included',
    );
    await expect(office.getByText(/readout.only/i).first()).toBeVisible();
    await expect(
      office.getByText(/not enough fields planned/i).first(),
    ).toBeVisible();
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
      'gap: there is no amend dialog to render at 360 px or axe-scan, and the history grid the criterion names does not exist',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /crop plan/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: corn on corn for a third year records with the continuous-corn penalty shown, and an amendment increments the revision and links the variance.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Rotation & calendar/).first()).toBeVisible();
    // The rotation readout already names consecutive years when they occur.
    test.fail(
      true,
      'gap: no plan can be recorded or amended from the desk, so the continuous-corn penalty cannot be shown on a record nor a revision and variance link observed; Results RP-01 leaves acceptance advisory by default and RP-08 (Medium) can double-charge zoned fields through two rotation multipliers',
    );
    await expect(office.getByText(/continuous.corn/i).first()).toBeVisible();
    await expect(office.getByText(/revision \d+/i).first()).toBeVisible();
  });
});
