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
 * Calibration-waiver scope - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's Calibration card, the
 * run report's Calibration section, and the calibration gate row on the
 * release panel.
 *
 * Analysis (Needs core work): the engine already scopes a waiver by band,
 * source, source version, observed range and expiry and fails closed
 * otherwise, but the dashboard shows only one V8 gate row; there is no band
 * table, waiver drawer, probe or acceptance summary anywhere.
 *
 * Results (prompt_results/agent-extra-readiness/validity/calibration-waiver-scope):
 * partially ready; findings 1 high, 4 medium, 2 low - V8 trusts caller-supplied
 * waived booleans and bypasses the review scope (CW-01), expiry is frozen at
 * 2026-11-14 (CW-02), sourceVersion is a global constant (CW-03), scope fields
 * are optional so a review can waive forever (CW-04), and the acceptance gate
 * does not constrain V8 (CW-05).
 */
const prompt = loadPrompt('extra-prompts/validity/04-calibration-waiver-scope-farmer.md');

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
  test('Every band shows its observed value, range and unit from the run.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: CW-06 and stage 1 - no calibration band table exists on the Integrity desk: no observed value, range or unit is shown, and the calibration surface is not even exported through the public API or CLI',
    );
    await expect(office.getByRole('columnheader', { name: /observed/i })).toBeVisible();
  });

  test("A review's range, sourceVersion and expiry are each checked and shown as match, mismatch or not recorded.", async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: CW-02, CW-03 and CW-04 - no waiver drawer or review exists, so no scope dimension can be checked against the band or the run; expiry compares to a frozen 2026-11-14, sourceVersion is one global constant, and absent scope fields skip their check',
    );
    await expect(office.getByText(/sourceVersion/)).toBeVisible();
  });

  test('An expired, out-of-range or wrong-sourceVersion review cannot keep a band green.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: CW-01 and CW-02 - there are no reviews and no band states in the UI, and even engine-side a hand-written V8 metric with waived:true keeps a band green without any review lookup, while a review expired relative to the real date can stay green because asOf is frozen',
    );
    await expect(office.getByText(/no longer waived|cannot keep a band green/)).toBeVisible();
  });

  test('The acceptance gate rejects an improperly waived band and names it.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: CW-05 - no calibration acceptance gate runs in the publication path and no band can be rejected or named in the UI; the gate that would reject it is only consulted inside the calibration report script',
    );
    await expect(office.getByText(/acceptance rejected|rejected: [A-Z]-?\d+/)).toBeVisible();
  });

  test('An advisory waiver is labelled and never counted as passing.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: CW-01 - no waiver is shown, so no advisory waiver can be labelled or counted; V8 accepts the waived boolean regardless of any review decision',
    );
    await expect(office.getByText(/advisory waiver/)).toBeVisible();
  });

  test('Missing scope metadata shows an honest "cannot be validated" state rather than a default pass.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText(/never shown as a pass/)).toBeVisible();
    test.fail(
      true,
      'gap: CW-04 - no review metadata is displayed, and absent scope fields are treated as unlimited scope rather than "cannot be validated"',
    );
    await expect(office.getByText(/cannot be validated/)).toBeVisible();
  });

  test('Bands lead with metric and observed value; band and review ids appear in the drawer, not as row titles.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: CW-06 - no band rows or drawer exist to carry a metric, an observed value or ids',
    );
    await expect(office.getByRole('columnheader', { name: 'Metric' })).toBeVisible();
  });

  test('Each scope dimension (range, sourceVersion, expiry) is its own match, mismatch or not-recorded row.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: CW-03 and CW-04 - no scope rows exist for range, sourceVersion or expiry, and the version is global rather than the band source edition',
    );
    await expect(office.getByText(/scope dimension|expiry/)).toBeVisible();
  });

  test('Missing scope metadata reads "cannot be validated", and the band does not count as waived.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: CW-04 - no band or waiver state exists, and engine-side a scope-less accept review still waives the band forever instead of reading "cannot be validated"',
    );
    await expect(office.getByText(/cannot be validated/)).toBeVisible();
  });

  test('The gate row says "enforced at release" or "advisory - does not gate".', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: CW-05 - there is no calibration gate row in the office or on the release panel, and the acceptance decision is not part of the publication decision',
    );
    await expect(office.getByText(/enforced at release|advisory - does not gate/)).toBeVisible();
  });

  test('At 360 px no horizontal overflow, and axe is clean with a probe review attached.', async ({
    page,
  }) => {
    await integrityDesk(page);
    test.fail(
      true,
      'gap: CW-01 and CW-04 - there is no probe review to attach, and the probe fields that do exist can be omitted to make a waiver unbounded',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/test review/i)).toBeVisible();
  });
});
