import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Crash-consistent write-ahead replay probe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Recovery desk card that appears when a run
 * is reopened after an unclean stop. It lists the Night passes in order, each
 * with committed, interrupted or replayed, the journal entry that covers it,
 * and the ledger lines it posted. The Integrity desk shows the manifest chain,
 * and Replay shows the resumed season beside a clean run.
 *
 * Analysis (Partially supported): the run store is genuinely WAL-backed and a
 * paused run can be resumed from the Play screen, while committed snapshots,
 * save cursors, Night-close rows and a replay inspector are visible, but there
 * is no Recovery desk, no crash simulation, no Night-pass list with
 * committed/interrupted/replayed states, no post-count ledger and no clean-run
 * comparison.
 *
 * Results (prompt_results/testing-readiness/crash-consistent-wal-replay-probe):
 * partially functional; findings 0 critical, 0 high, 4 medium, 5 low - there is
 * no per-Night-pass write-ahead intent journal, the phase commit is the
 * durability boundary (MED-1), replay-resume equality compares two hash
 * families and is vacuous by default (MED-2), season resume cannot reopen a
 * killed attempt (MED-3) and a torn progress line aborts resume (MED-4); plus
 * five lows (directory fsync, busy WAL checkpoint, checkpoint max merge,
 * transcript tail lag, unreconciled inference requests). SQLite runs WAL with
 * synchronous = FULL, one phase commit is one transaction, and ledger/event rows
 * are content-addressed behind watermarks.
 */
const prompt = loadPrompt('testing_prompts/55-crash-consistent-wal-replay-probe.md');

/** The History desk publishes snapshots, save cursors and rollback evidence. */
async function historyDesk(
  page: Page,
  tab: 'Rollback' | 'Chains' = 'Rollback',
): Promise<Locator> {
  await openOffice(page, 'History');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Transcript entries')).toBeVisible();
  await office.getByRole('tab', { name: tab, exact: true }).click();
  return office;
}

/** The stable, seed-derived facts of a session's opening turn context. */
async function openingFacts(
  detail: Awaited<ReturnType<typeof sessionDetail>>,
): Promise<string> {
  const context = detail.context;
  return JSON.stringify({
    day: context?.session.day,
    phase: context?.session.phase,
    roundsLeft: context?.session.roundsLeft,
    cash: context?.finance?.cashCents,
    records: (context?.records ?? [])
      .map((record) => `${record.kind}:${record.id}`)
      .sort(),
  });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A Night pass writes its journal entry before mutating committed state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await historyDesk(page);
    // The run store is WAL-backed and the desk shows committed snapshots.
    await expect(
      office.getByRole('region', { name: 'Committed snapshots' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: MED-1 - no journal-entry viewer shows a Night pass entry written ahead of its committed state: the Night is one in-memory fold and the first durable write is the single phase-commit transaction after it, so a kill mid-fold discards the pass and recomputes it from the last snapshot (crash-consistent, but not journal replay). The Integrity desk says WAL replay rows have no published slice',
    );
    await expect(office.getByText(/journal entry.*before commit/i)).toBeVisible();
  });

  test('No ledger entry, indemnity, wage or upkeep is posted twice on replay.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await historyDesk(page);
    await expect(
      office.getByRole('region', { name: 'Committed snapshots' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: MED-2 - there is no post ledger with per-charge counts and no replay to double-post against - wages, upkeep, indemnity and transfers are never separated. The store itself is exactly-once per posting id: ON CONFLICT DO NOTHING plus a payload comparison that throws when a committed posting changed',
    );
    await expect(office.getByText(/wage posted twice - finding/i)).toBeVisible();
  });

  test('An interrupted pass is applied exactly once, never skipped.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await historyDesk(page);
    await expect(
      office.getByRole('region', { name: 'Rollback seams' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: MED-1 - no Night pass list exposes interrupted or replayed status, and no crash can be simulated from the Guided Farm; an interrupted pass is recomputed from the last committed snapshot rather than replayed from an intent record',
    );
    await expect(office.getByText(/pass applied once/i)).toBeVisible();
  });

  test('State hashes, row hashes and the run manifest verify after recovery.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await historyDesk(page, 'Chains');
    await expect(office.getByRole('heading', { name: 'Chain map' })).toBeVisible();
    test.fail(
      true,
      'gap: LOW-2 - the chain map covers the community complaint chain only; run verification is a boolean pair, and no recovery exists to verify state hashes, row hashes or the run manifest afterwards. The read chain is strong (snapshot and row hashes re-derived on read, manifest re-verified), but a busy WAL checkpoint can archive an incomplete tree that still verifies against itself',
    );
    await expect(office.getByText(/manifest chain verified/i)).toBeVisible();
  });

  test('A fresh run from the same seed reproduces the recovered state exactly.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const first = await createSession(request, { seed: '11' });
    const second = await createSession(request, { seed: '11' });
    try {
      const one = await sessionDetail(request, first.sessionId);
      const two = await sessionDetail(request, second.sessionId);
      expect(
        await openingFacts(two),
        'two fresh runs from one seed open with identical context',
      ).toBe(await openingFacts(one));
    } finally {
      await stopSession(request, first.sessionId);
      await stopSession(request, second.sessionId);
    }
    await historyDesk(page);
    test.fail(
      true,
      'gap: MED-2 - no crashed run can be recovered, so there is no recovered state to reproduce; only two fresh same-seed runs could be compared, and replay --resume compares a domain-prefixed hash with a bare SHA-256 so it can never prove the equality it reports',
    );
    await expect(
      page.getByText(/recovered run matches a clean run/),
    ).toBeVisible();
  });

  test('The recovery plan is shown before replay with the passes to apply and the charges already committed, and the receipt stays on the desk after.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await historyDesk(page);
    await expect(office.getByText('Rollback result and diff')).toBeVisible();
    test.fail(
      true,
      'gap: MED-1 - there is no recovery plan or recovery receipt: the Rollback panel describes a rollback, not a journal replay, and Resume has no preview of the passes to apply, the charges already committed or the round cost',
    );
    await expect(office.getByText(/recovery plan/i)).toBeVisible();
    await expect(office.getByText(/charges already committed/i)).toBeVisible();
  });

  test('A pass without a journal entry is held visible as "cannot replay safely" and the run stays paused.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await historyDesk(page);
    await expect(
      office.getByRole('region', { name: 'Committed snapshots' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: MED-1 - there is no pass list, no "cannot replay safely" state and no paused-run card to hold it; the durability unit is the phase commit, so a pass has no intent record to be missing',
    );
    await expect(office.getByText(/cannot replay safely/i)).toBeVisible();
  });

  test('Charge counts render "posted once"/"posted twice" in words, and a missing count is "unavailable", not zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await historyDesk(page);
    await expect(office.getByText('Monotonic counters')).toBeVisible();
    test.fail(
      true,
      'gap: LOW-5 - no charge counts are rendered at all: the desk has counters, not a post ledger, and the day recap only totals postings; inference_request rows stay started forever because nothing reconciles them on reopen',
    );
    await expect(office.getByText(/charge posted once/i)).toBeVisible();
  });

  test('The chain panel names the first invalid link, not just the last seal.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await historyDesk(page, 'Chains');
    await expect(office.getByRole('heading', { name: 'Chain map' })).toBeVisible();
    test.fail(
      true,
      'gap: LOW-2 - the chain map is a complaint-chain viewer: the manifest chain with a named first invalid link exists only as a boolean pair, and no break is named there. Per-row hashes do verify on read with STATE_HASH_MISMATCH / ROW_HASH_MISMATCH',
    );
    await expect(office.getByText(/first invalid link/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, the comparison is keyboard complete, and a test asserts the wage is not posted twice.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await historyDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no clean-run comparison and no wage post ledger; at 360 px only the History desk can be inspected',
    );
    await expect(office.getByText(/clean-run comparison/i)).toBeVisible();
  });
});
