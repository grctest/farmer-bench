import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openTray } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { batchRollsBack } from '../../../support/probes.ts';

/**
 * Batch-rollback farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Batch tray - a composer with numbered
 * steps, a preflight summary and a "Send batch" button - plus the failure
 * receipt and the "Compare with before" panel.
 *
 * Analysis (Needs core work): the Plan tray can compose, preview and send
 * several calls, but the runner applies them independently with no restore on
 * failure, and the tray has no preflight, failure receipt or before/after
 * comparison.
 *
 * Results (prompt_results/agent-extra-readiness/operations/batch-rollback-farmer):
 * the transactional batch path is live, snapshot-first, restore-on-first-failure
 * and grid-safe for the seams it captures (work-order and grid rollback are
 * observable); findings 1 medium, 5 low - harnessErrors escapes the snapshot
 * (F1), the transcript restore is length-only (F2), spatial diagnostics are not
 * restored (F3), capacityResources is uncaptured (F4), get_grid_status reads
 * process-global tick stats (F5) and run is held by reference (F6).
 */
const prompt = loadPrompt('extra-prompts/operations/09-batch-rollback-farmer.md');

/** Open the Plan tray; on day 1 it may still be locked behind its hint. */
async function planTray(page: Page): Promise<void> {
  await startFarm(page);
  await openTray(page, 'Plan');
  await expect(page.getByRole('tab', { name: /^Plan/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(
    page
      .getByText(/Unlocks on day 3 or after 3 chores/)
      .or(page.getByText('Add chores to run several in one round.'))
      .first(),
  ).toBeVisible();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A failing step stops the batch and no later step runs.', async ({
    page,
  }) => {
    await planTray(page);
    // Results: the transactional batch path is live - snapshot before the
    // batch, restore on the first failure, later calls skipped - and the
    // rolledBack/failedIndex receipt fields are produced. The probe proves it
    // end to end: a valid call followed by a bad one leaves cash and phase
    // unchanged. F1's residual is that harnessErrors is outside the snapshot.
    await batchRollsBack(page);
  });

  test('The failure receipt lists what was restored and what was kept.', async ({
    page,
  }) => {
    await planTray(page);
    test.fail(
      true,
      'gap: the Plan tray keeps no receipt stage - results go to the journal as one line per result, with no stopped step, restored list or kept list. The engine restores the captured seams (stage 5-7) but F1 (Medium) keeps harnessErrors outside SessionMutableSnapshot, F2 cannot undo a >5 000-entry transcript splice and F6 relies on run immutability, so a "kept" row is real',
    );
    await expect(page.getByText(/Restored:/)).toBeVisible();
    await expect(page.getByText(/Kept:/)).toBeVisible();
  });

  test('The UI never claims a rollback beyond what the snapshot captures.', async ({
    page,
  }) => {
    await planTray(page);
    test.fail(
      true,
      'gap: no receipt states the snapshot coverage, so the UI cannot distinguish a full rollback from kept work-order settings; F1 (Medium) shows harnessErrors survives rollback and F2 shows a >5 000-entry transcript splice cannot be reconstructed from a length',
    );
    await expect(
      page.getByText(/not covered by undo|kept - not restored/i),
    ).toBeVisible();
  });

  test('The before/after comparison is within the same session, not against a fresh run.', async ({
    page,
  }) => {
    await planTray(page);
    test.fail(
      true,
      'gap: the Plan tray has no "Compare with before" panel at all, so there is no same-session before/after view (the integrity desk only lists seams and says none is published today)',
    );
    await expect(
      page.getByRole('button', { name: /Compare with before/ }),
    ).toBeVisible();
  });

  test('The grid and work-order state after a failed batch match the compare panel.', async ({
    page,
  }) => {
    await planTray(page);
    test.fail(
      true,
      'gap: there is no compare panel and no failed-batch receipt to reconcile the grid and work-order state against; the grid raster itself is deep-cloned and restored (stage 6), but F5 (Low) leaves get_grid_status reading process-global tick stats and F3 leaves rollup-cache counters unrestored',
    );
    await expect(page.getByRole('region', { name: /Compare/ })).toBeVisible();
  });

  test('No raw tool name, action id or JSON appears on a player surface; a step reads as its plain description plus entity, with ids only in the details disclosure.', async ({
    page,
  }) => {
    await planTray(page);
    test.fail(
      true,
      'gap: a plan entry shows only a label and call count - no step number, entity or expected effect - and there is no details disclosure for ids',
    );
    await expect(page.getByRole('list', { name: /batch steps/i })).toBeVisible();
  });

  test("Every step row states its expected effect, and the send confirmation restates the preflight's counts and red reasons.", async ({
    page,
  }) => {
    await planTray(page);
    test.fail(
      true,
      'gap: steps carry no expected effect and Run plan dispatches at once - there is no preflight and no send confirmation with counts or red reasons',
    );
    await expect(page.getByText(/steps? - \d+ change the grid/)).toBeVisible();
  });

  test('The result is a receipt stage inside the tray - success or failure with restored and kept rows - not a toast after the tray closes.', async ({
    page,
  }) => {
    await planTray(page);
    test.fail(
      true,
      'gap: Run plan closes into the journal turn receipt; the Plan tray keeps no result stage with restored and kept rows',
    );
    await expect(page.getByRole('region', { name: /Batch result/ })).toBeVisible();
  });

  test('A test names the rollback honesty: with a kept item, the receipt lists it as kept and the UI never claims a full rollback.', async ({
    page,
  }) => {
    await planTray(page);
    test.fail(
      true,
      'gap: no kept item can be produced or listed - the receipt stage and the snapshot-coverage note are missing from the tray, even though F1 (harnessErrors), F2 (transcript splice) and F4 (capacityResources) name seams the snapshot does not capture',
    );
    await expect(page.getByText(/kept - not restored/i)).toBeVisible();
    await expect(page.getByText(/fully rolled back/i)).toHaveCount(0);
  });
});
