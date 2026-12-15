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
      'gap: there is no two-path calibration comparison - neither registry claims nor band acceptance is shown',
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
      'gap: no two verdicts exist to disagree, and no release attempt can be blocked',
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
      'gap: there is no skip probe and no publication path, so one path publishing alone cannot be tested',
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
      'gap: no path verdict exists at all, so "not run" cannot be distinguished from a pass',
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
      'gap: no calibration path is shown, so no advisory path can be labelled',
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
      'gap: no path cards exist, so their labels cannot lead with what they check',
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
      'gap: no artifact list or path verdict exists to show a missing input, let alone the release effect',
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
      'gap: no agreement banner and no Publish control exist in the Guided Farm evidence view',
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
      'gap: nothing can be skipped or restored, so no re-evaluation or announcement exists',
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
