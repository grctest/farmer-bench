import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  openOffice,
  previewCalls,
  sessionDetail,
  submitTurn,
} from '../../support/flows.ts';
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
 *
 * Results (prompt_results/testing-readiness/frozen-ground-variance-farmer):
 * source-only audit, runtime not re-probed; caller gating, setback,
 * incorporation and no-free-nutrient PASS; findings F1-F2 medium (variance
 * unreachable, stacked violations), F3-F5 low, F6 info.
 */
const prompt = loadPrompt('testing_prompts/24-frozen-ground-variance-farmer.md');

/** The farm office with the Manure desk open. */
async function manureDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Manure');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The session behind the open farm page, for engine-authority checks. */
function sessionIdOf(page: Page): string {
  const id = new URL(page.url()).searchParams.get('session');
  expect(id, 'the farm page is bound to a session').not.toBeNull();
  return id as string;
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
      'gap: F1 (medium) - the recorded variance state is not shown anywhere and has no producer: extendedSystems.manureVariances has no writer in src/, so even a compliant player can never obtain the documented exemption and the wizard offers no variance input at all (the caller boolean is only echoed as ignored)',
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
      'gap: incorporation is pre-filled as incorporated_within_1_to_4_days with no hours stepper, deadline or efficacy-at-delay preview, so the late-incorporation lesson cannot be practised (the engine gate itself bites: manureIncorporationTiming cuts efficacy to 0.7 past 96 h and records it)',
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
      'gap: F2 (medium) - the only breach visibility is one line on the latest application, and the engine itself can append several violations for one spread: manure_window and manure_frozen both fire on frozen ground (0.5 x 0.5 efficacy), up to four manure_runoff rows can be recorded in one call, and the repeat test counts this call\'s own records so a first spread can escalate to community_complaint',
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
    // Results layer (stage-nutrient-settlement, PASS): the application history
    // is a read-only ledger - previewing and reading it moves no cash, and the
    // record keeps the gross nutrients with the efficacy factor beside them.
    const request = page.request;
    const sessionId = sessionIdOf(page);
    const before = await sessionDetail(request, sessionId);
    const cashBefore = before.context?.finance?.cashCents ?? 0;
    const previews = await previewCalls(request, sessionId, [
      { name: 'get_manure_applications', args: {} },
    ]);
    expect(previews.length, 'the history read previews').toBeGreaterThan(0);
    for (const read of previews) {
      expect(read.stateChanged, 'reading history changes nothing').toBe(false);
    }
    const history = await submitTurn(request, sessionId, [
      { name: 'get_manure_applications', args: {} },
    ]);
    expect(history.ok, `the history read answers: ${history.code}`).toBe(true);
    expect(
      Array.isArray(
        (history.results[0]?.details as { applications?: unknown } | undefined)
          ?.applications,
      ),
      'the ledger publishes its application rows',
    ).toBe(true);
    const after = await sessionDetail(request, sessionId);
    expect(
      after.context?.finance?.cashCents ?? 0,
      'reading the ledger posts no cash',
    ).toBe(cashBefore);
    test.fail(
      true,
      'gap: no applied-versus-credited comparison exists - the preview shows raw rate x tonnes as an estimate and the efficacy factor, setback cut and incorporation cut are never folded into a credited N/P/K figure, even though settlement already scales the soil nutrients by efficacy once (scaleNutrientsByEfficacy) and MRTN applies the factor once',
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
      'gap: the wizard field picker prints the raw field id in mono beside the crop and acres, and there is no variance card to separate a caller note from a recorded state; F5 (low) also leaves the persisted efficacyFactor and manureVariances seam unvalidated by the invariant hub',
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
      'gap: there is no credited value to label and no hours control - N/P/K carry only the raw rate, and incorporation has no bounded stepper; F3 (low) also makes the snow-covered branch unreachable because the tool\'s 5 cm snow proxy never reaches the 10 cm rule',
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
      'gap: there is no application receipt with tonnes, credited nutrients and the violation count, and no violation record that the field card and journal could agree on; a breach does leave a schema-valid state (the gross record keeps the factor beside it), but the count itself is not deduplicated (F2)',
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
