import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { createSession, openOffice, sessionDetail, stopSession } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Crash-consistent write-ahead replay probe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Recovery desk card that appears when a
 * run is reopened after an unclean stop. It lists the Night passes in order,
 * each with committed, interrupted or replayed, the journal entry that covers
 * it, and the ledger lines it posted. The Integrity desk shows the manifest
 * chain, and Replay shows the resumed season beside a clean run.
 */
const prompt = loadPrompt('testing_prompts/55-crash-consistent-wal-replay-probe.md');

/** The History desk publishes snapshots and rollback evidence. */
async function openHistory(page: Page, tab: 'Rollback' | 'Chains' = 'Rollback') {
  await startFarm(page);
  await openOffice(page, 'History');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Transcript entries')).toBeVisible();
  await office.getByRole('tab', { name: tab, exact: true }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A Night pass writes its journal entry before mutating committed state.', async ({
    page,
  }) => {
    const office = await openHistory(page);
    await expect(office.getByText('Snapshots')).toBeVisible();
    test.fail(
      true,
      'gap: no journal-entry viewer shows a Night pass entry written ahead of its committed state',
    );
    await expect(office.getByText(/journal entry.*before commit/i)).toBeVisible();
  });

  test('No ledger entry, indemnity, wage or upkeep is posted twice on replay.', async ({
    page,
  }) => {
    const office = await openHistory(page);
    await expect(office.getByText('Snapshots')).toBeVisible();
    test.fail(
      true,
      'gap: there is no post ledger with per-charge counts and no replay to double-post against',
    );
    await expect(office.getByText(/wage posted twice - finding/i)).toBeVisible();
  });

  test('An interrupted pass is applied exactly once, never skipped.', async ({
    page,
  }) => {
    const office = await openHistory(page);
    await expect(office.getByText('Snapshots')).toBeVisible();
    test.fail(
      true,
      'gap: no Night pass list exposes interrupted or replayed status, and no crash can be simulated from the Guided Farm',
    );
    await expect(office.getByText(/pass applied once/i)).toBeVisible();
  });

  test('State hashes, row hashes and the run manifest verify after recovery.', async ({
    page,
  }) => {
    const office = await openHistory(page, 'Chains');
    await expect(office.getByText('Chain map')).toBeVisible();
    test.fail(
      true,
      'gap: the chain map covers the community complaint chain only; no recovery exists to verify state hashes, row hashes or the run manifest afterwards',
    );
    await expect(office.getByText(/manifest chain verified/i)).toBeVisible();
  });

  test('A fresh run from the same seed reproduces the recovered state exactly.', async ({
    page,
  }) => {
    const request = page.request;
    const first = await createSession(request, { seed: '11' });
    const second = await createSession(request, { seed: '11' });
    try {
      const one = await sessionDetail(request, first.sessionId);
      const two = await sessionDetail(request, second.sessionId);
      const hash = (detail: typeof one) =>
        (detail.context as unknown as { spatial?: { liveChecksum?: string } })
          .spatial?.liveChecksum;
      expect(
        hash(two),
        'two fresh runs from one seed start identical',
      ).toBe(hash(one));
    } finally {
      await stopSession(request, first.sessionId);
      await stopSession(request, second.sessionId);
    }
    await openHistory(page);
    test.fail(
      true,
      'gap: no crashed run can be recovered, so there is no recovered state to reproduce; only two fresh same-seed runs could be compared',
    );
    await expect(page.getByText(/recovered run matches a clean run/)).toBeVisible();
  });

  test('The recovery plan is shown before replay with the passes to apply and the charges already committed, and the receipt stays on the desk after.', async ({
    page,
  }) => {
    const office = await openHistory(page);
    await expect(office.getByText('Rollback result and diff')).toBeVisible();
    test.fail(
      true,
      'gap: there is no recovery plan or recovery receipt; the Rollback panel describes a rollback, not a journal replay',
    );
    await expect(office.getByText(/recovery plan/i)).toBeVisible();
  });

  test('A pass without a journal entry is held visible as "cannot replay safely" and the run stays paused.', async ({
    page,
  }) => {
    const office = await openHistory(page);
    await expect(office.getByText('Snapshots')).toBeVisible();
    test.fail(
      true,
      'gap: there is no pass list, no "cannot replay safely" state and no paused run to hold it.',
    );
    await expect(office.getByText(/cannot replay safely/i)).toBeVisible();
  });

  test('Charge counts render "posted once"/"posted twice" in words, and a missing count is "unavailable", not zero.', async ({
    page,
  }) => {
    const office = await openHistory(page);
    await expect(office.getByText('Snapshots')).toBeVisible();
    test.fail(
      true,
      'gap: no charge counts are rendered at all; the desk has no post ledger.',
    );
    await expect(office.getByText(/charge posted once/i)).toBeVisible();
  });

  test('The chain panel names the first invalid link, not just the last seal.', async ({
    page,
  }) => {
    const office = await openHistory(page, 'Chains');
    await expect(office.getByText('Chain map')).toBeVisible();
    test.fail(
      true,
      'gap: the chain map is a complaint-chain viewer; the manifest chain with a named first invalid link exists only as the Integrity desk link list, and no break is named there.',
    );
    await expect(office.getByText(/first invalid link/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, the comparison is keyboard complete, and a test asserts the wage is not posted twice.', async ({
    page,
  }) => {
    const office = await openHistory(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(office.getByText('Snapshots')).toBeVisible();
    test.fail(
      true,
      'gap: there is no clean-run comparison and no wage post ledger; at 360 px only the History desk can be inspected.',
    );
    await expect(office.getByText(/clean-run comparison/i)).toBeVisible();
  });
});
