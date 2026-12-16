import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Calibration registry gate - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's Calibration release
 * card, the run report's Calibration section, and the calibration gate row on
 * the release panel.
 *
 * Analysis (Needs core work): the engine keeps two calibration ledgers (band
 * metrics and the acceptance-blocker registry) and reconciles them, but the
 * dashboard shows one V8 row, and the registry path does not currently affect
 * the V8 verdict - evaluateCalibration consumes only metrics, while blockers
 * are merely carried by the publish gate.
 *
 * Results (prompt_results/agent-extra-readiness/validity/calibration-registry-gate):
 * partially ready; findings 1 high, 3 medium, 2 low - the publication gate can
 * approve while the registry gate blocks (CR-01), the two paths use unrelated
 * band definitions (CR-02), registry metadata gaps never block (CR-03), and
 * --report-only plus --evidence-out can emit V8 evidence from a blocked
 * report (CR-04).
 */
const prompt = loadPrompt('extra-prompts/validity/05-calibration-registry-gate-farmer.md');

/** Open the Integrity desk, the evidence view the Guided Farm offers. */
async function integrityDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Integrity');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'Boundary verdicts' })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("Both paths' verdicts and consumed artifacts are visible side by side.", async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: CR-06 and stage 1 - there is no two-path calibration comparison: neither registry claims nor band acceptance is shown, and neither path is exported through the public API or CLI',
    );
    await expect(office.getByText(/registry claims/i)).toBeVisible();
  });

  test('A disagreement blocks release and names both verdicts.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: CR-01 - no two verdicts exist in the UI to disagree, and no release attempt can be blocked there; the publication path ignores the registry verdict even when it blocks',
    );
    await expect(office.getByText(/paths disagree/i)).toBeVisible();
  });

  test('Skipping one artifact cannot let the other path publish alone.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: CR-01 and CR-04 - there is no skip probe and no publication path in the UI, and even in the CLI the registry verdict is skippable while --report-only can emit evidence from a blocked report',
    );
    await expect(office.getByText(/must not publish alone/i)).toBeVisible();
  });

  test('A path that did not run shows "not run", never pass.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText(/Not published - /).first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 6 - no path verdict exists at all in the dashboard, so "not run" cannot be distinguished from a pass',
    );
    await expect(office.getByText(/^not run$/)).toBeVisible();
  });

  test('An advisory path is labelled and never counted as gating.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText(/Advisory boundaries/)).toBeVisible();
    test.fail(
      true,
      'gap: CR-01 - no calibration path is shown, so no advisory path can be labelled; at publication the registry path is effectively advisory because its verdict is never consulted',
    );
    await expect(office.getByText(/advisory path|advisory - does not gate/)).toBeVisible();
  });

  test('Paths are named by what they check; registry path ids stay out of labels.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: CR-02 - no path cards exist, so their labels cannot lead with what they check; the two paths even use two unrelated CalibrationBand definitions',
    );
    await expect(office.getByText(/band acceptance/i)).toBeVisible();
  });

  test('A missing artifact shows "not run" and cannot let the other path publish alone.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: CR-01 and CR-04 - no artifact list or path verdict exists to show a missing input, and the recorded acceptanceGate is discarded on parse so a blocked artifact can still publish',
    );
    await expect(office.getByText(/missing artifact/i)).toBeVisible();
  });

  test('The disagreement banner names both verdicts and blocks Publish visibly.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: CR-01 - no agreement banner and no Publish control exist in the Guided Farm evidence view, and the publication gate does not consult the registry blockers',
    );
    await expect(office.getByText(/release blocked/i)).toBeVisible();
  });

  test('A restore re-evaluates both paths in place, and the state change is announced.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: CR-04 - nothing can be skipped or restored, so no re-evaluation or announcement exists; a blocked report with --report-only still writes the evidence artifact',
    );
    await expect(office.getByText(/re-evaluated|restored/i).first()).toBeVisible();
  });

  test('At 360 px no horizontal overflow, and axe is clean with the skip probe active.', async ({
    page,
  }) => {
    await integrityDesk(page);
    test.fail(true, 'gap: there is no skip probe to activate');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/skip probe/i)).toBeVisible();
  });
});
