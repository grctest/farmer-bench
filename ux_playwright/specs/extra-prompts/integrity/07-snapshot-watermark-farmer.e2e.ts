import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { batchRollsBack } from '../../../support/probes.ts';

/**
 * Snapshot watermark farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm / evidence view): the Runs page's Save Stream
 * card, the cursor chip, the replay compare, and the Integrity desk's cursor
 * evidence.
 *
 * Analysis (Partially supported): Partially supported - the store keeps append
 * watermarks and a checkpointed save cursor, and the Runs detail shows the
 * cursor and a replay of frames, but nothing shows a range, a row count, a
 * commit preview, a rollback or an exactly-once replay count.
 *
 * Results (prompt_results/agent-extra-readiness/integrity/snapshot-watermark-farmer):
 * overall Functional; 8 stages audited - watermark writes are transactional
 * with the row append and a rollback resets them in the same transaction;
 * findings 0 medium, 3 low (W-01 cursor not observable, W-02 prefix not
 * verified, W-03 transcript append on crash-retry).
 */
const prompt = loadPrompt('extra-prompts/integrity/07-snapshot-watermark-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A successful commit advances the cursor exactly once by the rows appended.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    await expect(
      page.getByRole('img', { name: /\d+ of \d+ actions left this phase/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: Guided Farm has no save-stream cursor; the Runs page save-stream card is a separate route and publishes no cursor chip here; W-01 records the append watermarks are not observable to the agent or operator',
    );
    await expect(page.getByText(/committed through row/)).toBeVisible();
  });

  test('A failed commit rolls back with the cursor unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    // Results (stage 6): a failed batch leaves no applied row, so the
    // commit cursor cannot have advanced past it.
    await batchRollsBack(page);
    test.fail(
      true,
      'gap: there is no rollback probe and no cursor to hold; a failed turn only reports its error code',
    );
    await expect(page.getByText(/cursor stayed at/)).toBeVisible();
  });

  test('Replay shows each committed row exactly once.', async ({ page }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    // Results (stages 3 and 7): a commit is one transaction and a replay of
    // the same call id is served from the committed outcome, not executed a
    // second time.
    const { sessionId } = await createSession(page.request);
    try {
      const first = await submitTurn(page.request, sessionId, [
        { name: 'end_phase', args: {}, callId: 'ux-replay-once' },
      ]);
      expect(first.ok, 'the commit succeeds').toBe(true);
      const committed = await sessionDetail(page.request, sessionId);
      const replay = await submitTurn(page.request, sessionId, [
        { name: 'end_phase', args: {}, callId: 'ux-replay-once' },
      ]);
      expect(
        replay.results[0]?.dedupeOutcome,
        'the replay is served from the cache',
      ).toBe('cached');
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.session.phase,
        'the replay advanced nothing',
      ).toBe(committed.context?.session.phase);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no replay table; the journal lists turns with no occurrence count per committed row',
    );
    await expect(page.getByText(/each row once/)).toBeVisible();
  });

  test('A gap or duplicate is named with its row ids.', async ({ page }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no gap or duplicate card exists; replay is not offered anywhere in Guided Farm',
    );
    await expect(page.getByText(/duplicate card/)).toBeVisible();
  });

  test('An unavailable cursor says "unavailable", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no cursor is shown at all, so its unavailable state cannot be distinguished from zero; the projection coerces a missing max id to 0',
    );
    await expect(page.getByText(/cursor unavailable/)).toBeVisible();
  });

  test('No raw row id or JSON appears on the cursor chip; the range reads as start to end in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no cursor chip; the HUD publishes only the day number and year, never a committed row range',
    );
    await expect(page.getByText(/committed through row/)).toBeVisible();
  });

  test('The commit preview shows the rows appended and the cursor after before commitment, and the receipt shows both.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: advancing a phase shows no commit preview with rows appended and a cursor after',
    );
    await expect(page.getByText(/moves the cursor to/)).toBeVisible();
  });

  test('A rolled-back commit leaves the cursor unchanged and says so in the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByText(/Day \d+ · Year \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: a failed turn keeps its error in the journal but there is no cursor and no receipt saying it stayed put',
    );
    await expect(page.getByText(/cursor unchanged/)).toBeVisible();
  });

  test('The replay table shows an occurrence count of 1 per row, and a duplicate or gap is named by row id.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no replay table with an occurrences column; the journal is an append list, not a replay compare',
    );
    await expect(page.getByText(/occurrences/)).toBeVisible();
  });

  test('A test names the watermark rule: one commit advances the cursor exactly once and replay reads each row once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const farmOffice = page.getByRole('dialog', { name: 'Farm office' });
    await expect(farmOffice.getByRole('button', { name: /^Try it/ })).toBeVisible();
    await farmOffice.getByRole('button', { name: /^Try it/ }).click();
    const drawer = page.getByRole('dialog', {
      name: 'Try it - integrity probes',
    });
    await expect(drawer.getByText('Probe families', { exact: true })).toBeVisible();
    await expect(drawer.getByText('Replay', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no labelled probe names the watermark rule; the probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate',
    );
    await expect(drawer.getByText(/one commit advances the cursor/)).toBeVisible();
  });
});
