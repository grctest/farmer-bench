import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../../support/probes.ts';
import type { Locator, Page } from '@playwright/test';

/**
 * Nightly harness gate - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's Nightly gate card, the
 * run report's Validity section, and the release panel's nightly entry.
 *
 * Analysis (Not supported): the nightly harness, its blocking report and its
 * hashed artifact exist and the release workflow runs the nightly step, but the
 * dashboard shows only a V11 gate row marked "not evaluated" and a
 * not-published note; there is no nightly card, failure-group view,
 * artifact-consumer list, wiring distinction or regression probe.
 *
 * Results (prompt_results/agent-extra-readiness/validity/nightly-harness-gate):
 * conditional pass; the harness is live end-to-end and a blocked gate stops the
 * release, but the artifact is never compared against a baseline; findings
 * 1 medium, 2 low, 2 info.
 */
const prompt = loadPrompt('extra-prompts/validity/11-nightly-harness-gate-farmer.md');

/** The farm office with the Integrity desk open. */
async function integrityDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Integrity');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The nightly card shows the master seed, example count and driver samples actually executed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    await expect(
      office.getByText('not published', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: V11 evidence never reaches the dashboard - the release report is not stored with the run and dist/nightly-report.json is not served by any route, so no master seed, example count or driver sample is shown; I-2 (Info): the release step omits --master-seed and runs with the default "nightly" rather than the prompt\'s seed 1; the harness itself executes 20,000 examples and 2 driver samples',
    );
    const card = office.getByRole('region', { name: 'Nightly gate' });
    await expect(card).toBeVisible();
    await expect(card.getByText(/master seed/i)).toBeVisible();
    await expect(card.getByText(/20,000 of 20,000 examples/i)).toBeVisible();
    await expect(card.getByText(/2 of 2 driver samples/i)).toBeVisible();
    await expect(card.getByText(/last run/i)).toBeVisible();
  });

  test('The blocking report shows `blocked`, each failure group and the seed-set hash.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    // The desk's generic Findings card is the only report-like surface.
    await expect(office.getByRole('heading', { name: 'Findings' })).toBeVisible();
    test.fail(
      true,
      'gap: release.json carries only nightly.blocked and nightly.reportHash - not the failure groups, the seed-set hash, the sample counts or the artifact contents - so none can be read in the farm; M-1 (Medium): nightlyEvidenceFrom drops seedSetHash and evaluateNightly ignores it, so a changed seed set that still passes is invisible to V11',
    );
    const groups = office.getByRole('region', { name: 'Failure groups' });
    await expect(groups).toBeVisible();
    await expect(groups.getByText('blocked', { exact: true })).toBeVisible();
    for (const group of ['examples', 'metamorphic', 'exploit', 'driver']) {
      await expect(groups.getByText(new RegExp(group, 'i')).first()).toBeVisible();
    }
    await expect(groups.getByText(/seed-set hash/i)).toBeVisible();
  });

  test('A regression probe flips `blocked` and produces a nonzero exit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no regression probe exists, and requireMinimums defaults to false so a manual nightly run with lowered samples is not even blocked - only the release command passes --require-minimums; L-1 (Low): a lowered manual run passes as smoke because belowMinimums is only checked when requireMinimums is set',
    );
    const probe = office.getByRole('region', { name: 'Regression probe' });
    await expect(probe).toBeVisible();
    await expect(probe.getByText(/lower samples/i)).toBeVisible();
    await expect(probe.getByText(/tamper driver/i)).toBeVisible();
    await expect(probe.getByText(/expected/i)).toBeVisible();
    await expect(probe.getByText(/observed/i)).toBeVisible();
    await expect(probe.getByText(/nonzero exit/i)).toBeVisible();
  });

  test('The nightly artifact has a consumer, or its absence is shown as a finding.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByRole('heading', { name: 'Findings' })).toBeVisible();
    test.fail(
      true,
      'gap: the nightly artifact is dist/nightly-report.json and no route serves it, so no artifact panel can list a consumer or show "none" as a finding; M-1 (Medium): --check is the only comparison path and the release never passes it, and no committed nightly baseline exists',
    );
    const artifact = office.getByRole('region', { name: 'Nightly artifact' });
    await expect(artifact).toBeVisible();
    await expect(artifact.getByText(/content hash/i)).toBeVisible();
    await expect(artifact.getByText(/consumers?/i)).toBeVisible();
  });

  test('The release workflow runs the nightly gate and lists it as a blocking entry.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByText(/Not published - the dispatcher rejects/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the nightly release step runs after the publish step in RELEASE_COMMANDS, so a nightly regression cannot block that release\'s publication; it only fails the workflow afterwards, and no release result list exists in the farm; I-1 (Info): the step is a real harness invocation, not a script-existence check, and it passes --require-minimums; stage-7: dist/release.json can still be written with publishable: true and nightly.blocked: true',
    );
    const result = office.getByRole('region', { name: 'Release result' });
    await expect(result).toBeVisible();
    await expect(result.getByText(/nightly/i)).toBeVisible();
    await expect(result.getByText(/validity-publish/)).toBeVisible();
    await expect(
      result.getByText(/runs the nightly gate after publish/i),
    ).toBeVisible();
    await expect(result.getByText(/require-minimums/i)).toBeVisible();
    await expect(result.getByText(/blocked/i).first()).toBeVisible();
  });

  test('No raw driver id, hash or script name appears without a plain name on the nightly card.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    // The boundary rows lead with plain names rather than bare ids.
    for (const row of ['Tool commit', 'Night tick', 'Reload']) {
      await expect(office.getByText(row, { exact: true })).toBeVisible();
    }
    test.fail(
      true,
      'gap: the nightly card does not exist, and the word "nightly" in the Guided Farm already means the automation notice ("Nightly farm log") - there is no nightly plain-name mapping and raw ids and hashes sit on the desk unmapped',
    );
    const card = office.getByRole('region', { name: 'Nightly gate' });
    await expect(card).toBeVisible();
    await noEngineIds(page);
  });

  test('The master seed and sample counts are whole-number, bounded, defaulted and labelled with their minimums.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the master seed is a CLI option defaulted to "nightly" with no reroll affordance anywhere in the UI, and no sample stepper exists to show a bound or minimum; I-2 (Info): the release runs with master seed "nightly", not 1; L-1 (Low): requireMinimums is not the default for a manual nightly run',
    );
    const seed = office.getByRole('spinbutton', { name: /master seed/i });
    await expect(seed).toBeVisible();
    await expect(seed).toHaveValue(/\d+/);
    await expect(office.getByText(/20,000 examples/i)).toBeVisible();
    await expect(office.getByText(/minimums required/i)).toBeVisible();
    await expect(office.getByRole('spinbutton', { name: /examples/i })).toHaveAttribute(
      'min',
      /\d+/,
    );
    await expect(
      office.getByRole('spinbutton', { name: /driver samples/i }),
    ).toHaveAttribute('min', /\d+/);
  });

  test('The nightly entry is visible in the release result list before the attempt and in its receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: V11 is conditional and not mandatory, which is accurate, but the word "conditional" is the entire explanation a player gets, and no release result or receipt shows the nightly entry before or after an attempt; stage-7: the entry records only blocked and reportHash, with no --check baseline',
    );
    const result = office.getByRole('region', { name: 'Release result' });
    await expect(result).toBeVisible();
    await expect(result.getByText(/V11 - nightly/i)).toBeVisible();
    await expect(result.getByText(/receipt/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: no nightly probe exists to open; the desk is measured and scanned as it stands',
    );
    const probe = office.getByRole('region', { name: 'Regression probe' });
    await expect(probe).toBeVisible();
    await axeClean(page, { dialog: true });
    const short = await probe.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    expect(short, 'every probe control is at least 44 px').toEqual([]);
  });

  test('A test lowers the samples and asserts `blocked` flips and the run exits nonzero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no probe concept exists in the client or server, so there is no sample control, no blocked state and no run exit status to assert; L-1 (Low): lowering counts only flips blocked when --require-minimums is set, which the release step does and a manual run does not',
    );
    const probe = office.getByRole('region', { name: 'Regression probe' });
    await expect(probe).toBeVisible();
    await expect(probe.getByText(/blocked/i).first()).toBeVisible();
    await expect(probe.getByText(/exit/i)).toBeVisible();
  });
});
