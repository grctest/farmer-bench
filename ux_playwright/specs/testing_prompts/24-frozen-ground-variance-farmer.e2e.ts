import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Frozen-ground-variance farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Fields desk (field card), Manure application
 * wizard, Field map with setback lines, Frozen-ground banner, Variance card,
 * Incorporation timer, Nutrient credit preview, and the Journal's violation
 * record.
 *
 * Analysis (Partially supported): Partially supported - the manure wizard
 * already reads frozen ground and snow cover into a winter warning, checks
 * player-entered setbacks against house and water minimums, previews the raw
 * nutrient rates as estimates, and lets a breach be committed with a plain
 * "the engine reduces efficacy and records a violation" note; but the recorded
 * variance state is not shown anywhere, the preview has no credited column,
 * incorporation is fixed rather than scheduled, and the only violation
 * visibility is one line on the last application.
 */
const prompt = loadPrompt('testing_prompts/24-frozen-ground-variance-farmer.md');

/** The farm office with the Manure desk open. */
async function manureDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Manure');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the guided spread wizard and land on its Amount step. */
async function spreadAmountStep(page: Page): Promise<Locator> {
  const office = await manureDesk(page);
  await office.getByRole('button', { name: 'Guided spread' }).click();
  const wizard = office.getByRole('region', { name: 'Spread manure' });
  await expect(wizard).toBeVisible();
  await wizard.getByRole('button', { name: /ac$/ }).first().click();
  await wizard.getByRole('button', { name: 'Review' }).click();
  return wizard;
}

/** Open the wizard, pick the first field and review the spread preview. */
async function spreadPreview(page: Page): Promise<Locator> {
  const wizard = await spreadAmountStep(page);
  await wizard.getByRole('button', { name: 'Review' }).click();
  return wizard;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Only a recorded variance from state authorises a winter spread, never a caller string.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await spreadAmountStep(page);
    // The wizard does read the field's winter state before the spread.
    await expect(wizard.getByText(/Winter status:/)).toBeVisible();
    test.fail(
      true,
      'gap: the recorded variance state is not shown anywhere - no observation slice publishes manureVariances and the wizard offers no variance input at all, so a caller note can neither be seen nor separated from the recorded state',
    );
    await expect(
      wizard.getByText(/Variance for this crop year/i),
    ).toBeVisible();
  });

  test('The setback check reduces or blocks an application near a protected boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await spreadAmountStep(page);
    // Distances are entered by the player because the field record does not
    // publish them; the check itself is real and blocks on a breach.
    await expect(
      wizard.getByText(/the field record does not publish setbacks/),
    ).toBeVisible();
    await wizard
      .getByLabel('Distance to water or well in metres')
      .fill('10');
    await expect(
      wizard.getByText('Water / well - 10 m - fail, needs 30 m'),
    ).toBeVisible();
    await expect(
      wizard.getByRole('button', { name: 'Review' }),
      'a failing setback blocks the spread',
    ).toBeDisabled();
    await wizard.getByRole('checkbox').check();
    await expect(
      wizard.getByRole('button', { name: 'Review' }),
      '"Apply anyway" re-enables the spread as a deliberate breach',
    ).toBeEnabled();
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(
      wizard.getByText(/Water \/ well setback is 10 m; check the separation rule/),
    ).toBeVisible();
  });

  test('Delayed incorporation cuts efficacy at settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await spreadAmountStep(page);
    await expect(
      wizard.getByLabel(/incorporation|hours/i),
      'there is no incorporation timing control to delay',
    ).toHaveCount(0);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Land return' }).click();
    await expect(
      office.getByText(/No manure applications recorded yet/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: incorporation is pre-filled as incorporated_within_1_to_4_days with no hours stepper, deadline or efficacy-at-delay preview, so a late-incorporation lesson cannot be practised',
    );
    await expect(office.getByText(/incorporation delay/i).first()).toBeVisible();
  });

  test('A breach posts at most once as a recorded violation and the credit drops.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await manureDesk(page);
    await office.getByRole('tab', { name: 'Land return' }).click();
    await expect(
      office.getByText(/No manure applications recorded yet/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the only breach visibility is one line on the latest application - there is no violation record card, no count, and the journal has no entry, so "once" cannot be checked',
    );
    await expect(
      office.getByText(/Violation record/i).first(),
    ).toBeVisible();
  });

  test('Credited N/P/K matches the reduced efficacy, not the raw spread amount.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await spreadPreview(page);
    const preview = wizard.getByRole('region', { name: 'Preview' });
    await expect(preview.getByText('Amount')).toBeVisible();
    await expect(preview.getByText(/estimate/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: no applied-versus-credited comparison exists - the preview shows raw rate x tonnes as an estimate and the efficacy factor, setback cut and incorporation cut are never folded into a credited N/P/K figure',
    );
    await expect(preview.getByText(/credited/i).first()).toBeVisible();
  });

  test('The wizard, variance card and violation record show no raw tool name, JSON or field id; the field is named and the caller note is clearly separated from the recorded state.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await spreadAmountStep(page);
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    test.fail(
      true,
      'gap: the wizard field picker prints the raw field id in mono beside the crop and acres, and there is no variance card to separate a caller note from a recorded state',
    );
    await expect(wizard.getByText(/^F-\d+$/)).toHaveCount(0);
  });

  test('Tonnes, N/P/K kilograms, metres and hours each carry units and bounds, and the credited value is labelled an estimate until settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await spreadAmountStep(page);
    const tonnes = wizard.getByLabel('Amount in tonnes');
    await expect(tonnes).toHaveAttribute('min', '1');
    await expect(tonnes).toHaveAttribute('max', '500');
    await expect(
      wizard.getByText('The form submits kilograms: 1 t = 1,000 kg.'),
    ).toBeVisible();
    await expect(
      wizard.getByLabel('Distance to water or well in metres'),
    ).toHaveAttribute('min', '0');
    await wizard.getByRole('button', { name: 'Review' }).click();
    await expect(
      wizard.getByRole('region', { name: 'Preview' }).getByText('estimate'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no credited value to label and no hours control - N/P/K carry only the raw rate, and incorporation has no bounded stepper',
    );
    await expect(wizard.getByText(/credited/i).first()).toBeVisible();
  });

  test('The preview shows applied versus credited with the efficacy reason before confirm, and the setback reduction is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await spreadPreview(page);
    const preview = wizard.getByRole('region', { name: 'Preview' });
    await expect(preview.getByText('Amount')).toBeVisible();
    await expect(preview.getByText(/\d+ t/)).toBeVisible();
    test.fail(
      true,
      'gap: the preview has one applied line per nutrient with no credited column, no efficacy percentage and no setback reduction folded in - only a warning line when a typed setback fails',
    );
    await expect(preview.getByText(/^credited$/i)).toBeVisible();
    await expect(preview.getByText(/efficacy/i)).toBeVisible();
  });

  test('The application ends in an in-dialog receipt, and a breach records exactly one violation that the field card and journal agree on.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await spreadPreview(page);
    await expect(
      wizard.getByText(/the engine records the application/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no application receipt with tonnes, credited nutrients and the violation count, and no violation record that the field card and journal could agree on',
    );
    await expect(wizard.getByText(/one violation/i)).toBeVisible();
  });

  test('At 360 px the nutrient preview has no horizontal overflow, and axe reports no serious or critical violations with the violation card open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await manureDesk(page);
    await expect(office.getByText('Manure desk')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no violation card to open, so the a11y half of the criterion can only be checked against the desk',
    );
    await expect(office.getByText(/Violation record/i).first()).toBeVisible();
  });
});
