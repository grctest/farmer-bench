import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice, openTray } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { batchRollsBack } from '../../../support/probes.ts';

/**
 * Concurrent-rollback snapshot farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Runs page's Session Console, the seam
 * checklist, the rollback result, and the Integrity desk's rollback evidence.
 *
 * Analysis (Partially supported): Partially supported - a failed batch already
 * tells the player it was rolled back and keeps the failure on the journal
 * witness, and the Rollback tab enumerates the nine seams honestly, but no
 * seam publishes a before/after pair, the strike and locked-call counters are
 * live-only, and the product states outright that two sessions are two farms
 * rather than two writers on one farm.
 *
 * Results (prompt_results/agent-extra-readiness/integrity/concurrent-rollback-snapshot-farmer):
 * Pass with Low edge-case gaps; the batch snapshot covers the documented
 * mutable seams, keeps guard counters monotonic, deep-clones the grid and
 * truncates durable rows to the checkpoint; findings 0 medium, 5 low (CR-01 run
 * by reference, CR-02 transcript length restore, CR-03 harnessErrors retained
 * undocumented, CR-04 semaphore is not the ordering authority, CR-05 cache
 * telemetry not restored).
 */
const prompt = loadPrompt('extra-prompts/integrity/15-concurrent-rollback-snapshot-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A failing batch restores every listed mutable seam.', async ({ page }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    // The observable half of the restore: a failed batch leaves no applied row.
    await batchRollsBack(page);
    // Results (stage 5): the snapshot covers the documented seams and the
    // durable store is truncated to the checkpoint; CR-01 (run by reference)
    // and CR-02 (transcript restored by length) are the residual edges.
    test.fail(
      true,
      'gap: Guided Farm has no Session Console or seam checklist; batches are not exposed with a snapshot to restore, so no per-seam before/after pair exists',
    );
    await expect(page.getByText(/Restored \d+ of \d+/)).toBeVisible();
  });

  test('Failure counts and locked calls never decrease across a restore.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(
      page.getByRole('img', { name: /\d+ of \d+ actions left this phase/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the guard strip publishes identical-failure counts but there is no before/after/expected counter row across a restore',
    );
    await expect(page.getByText(/strikes \d+ -> \d+/)).toBeVisible();
  });

  test('The grid is deep-copied and the rollup cache is cleared.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no snapshot or restore evidence is exposed, so grid copying and cache clearing cannot be checked',
    );
    await expect(page.getByText(/deep-copied/)).toBeVisible();
  });

  test('Transcript lines are neither lost nor duplicated.', async ({ page }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no rollback, so the journal cannot be diffed for lost or duplicated lines',
    );
    await expect(page.getByText(/lost lines/)).toBeVisible();
  });

  test('A skipped seam is shown as a finding, not as restored.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no seam checklist, so a skipped seam has no state to distinguish from restored',
    );
    await expect(page.getByText(/skipped seam/)).toBeVisible();
  });

  test('The batch preview names the seams to snapshot and the strikes a failure would keep before Start.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no batch preview exists on the play surface, and no strike count is shown before a batch',
    );
    await expect(page.getByText(/seams to snapshot/)).toBeVisible();
  });

  test('The rollback result reads "restored N of N" and lists every skipped seam with its reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no rollback result is rendered anywhere in Guided Farm; the journal receipt says "Rolled back to the pre-batch state" without a seam count',
    );
    await expect(page.getByText(/Restored \d+ of \d+/)).toBeVisible();
  });

  test('The monotonic counter row shows before, after and expected for strikes and locked calls.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByText('Run details', { exact: true }).click();
    await expect(page.locator('[aria-label="Day phases"]')).toBeVisible();
    test.fail(
      true,
      'gap: no monotonic counter row is published - strikes and locked calls are single live values',
    );
    await expect(page.getByText(/before .* after .* expected/)).toBeVisible();
  });

  test('The transcript diff reports lost and duplicated lines, and the final length against the limit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no transcript diff, no lost/duplicated counts and no length against a limit',
    );
    await expect(page.getByText(/duplicated lines/)).toBeVisible();
  });

  test('A test would fail if a strike count decreased across a restore.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('button', { name: /^Try it/ })).toBeVisible();
    await office.getByRole('button', { name: /^Try it/ }).click();
    const drawer = page.getByRole('dialog', {
      name: 'Try it - integrity probes',
    });
    await expect(drawer.getByText('Probe families', { exact: true })).toBeVisible();
    await expect(drawer.getByText('Batch', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no labelled probe restores a session mid-failure; the probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate',
    );
    await expect(drawer.getByText(/strike count decreased/)).toBeVisible();
  });
});
