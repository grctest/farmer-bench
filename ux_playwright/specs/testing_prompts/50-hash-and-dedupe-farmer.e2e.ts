import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, runAction } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  escapeClosesAndFocusReturns,
  idempotencyConflict,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Hash-and-dedupe farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Archive desk drill. It shows the current
 * state hash, a cached hash, the snapshot timeline as a list of (tick, hash)
 * rows, and a "mutate without commit" control that edits one persisted field in
 * a scratch copy. The Integrity desk shows the manifest chain as a vertical
 * seal list, and the Replay view shows the same run replayed tick by tick.
 *
 * Analysis (Partially supported): the evidence layer already shows the state
 * hash before and after a call, the dedupe outcome in words, duplicate-id
 * findings, committed snapshot rows and a replay frame inspector, but there is
 * no Archive desk drill, no cached hash to compare against, no
 * mutate-without-commit control and no commit preview that says whether the
 * snapshot row already exists.
 *
 * Results (prompt_results/testing-readiness/hash-and-dedupe-farmer): partially
 * functional; findings 0 critical, 1 high, 1 medium, 5 low - replay --resume can
 * never verify determinism because it resumes at its own target and compares a
 * domain-prefixed hash with a bare SHA-256 (F-50-1), the observation caches are
 * identity-keyed and escape FARMBENCH_VERIFY_CACHE (F-50-2), the dedupe indexes
 * are not UNIQUE (F-50-3), snapshot identity excludes grid truth (F-50-4), a
 * doc contradicts stateHash (F-50-5), a dead cached-hash API and duplicated
 * framing remain (F-50-6) and a manifest read accepts a missing contentHash
 * (F-50-7). stateHash itself is the uncached canonical hash, and identical
 * (run_id, tick, state_hash) commits are reused.
 */
const prompt = loadPrompt('testing_prompts/50-hash-and-dedupe-farmer.md');

/** The History desk, which publishes committed snapshots and the chain map. */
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

/** Run one chore and return the receipt with its evidence strip. */
async function settledReceipt(page: Page): Promise<Locator> {
  await runAction(page);
  const action = page.getByRole('dialog');
  // The witness strip states the engine hash and whether it moved.
  await expect(action.getByText(/before = after|changed/).first()).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('An in-place mutation changes the recomputed hash and is flagged when the cached hash does not.', async ({
    page,
  }) => {
    await startFarm(page);
    const receipt = await settledReceipt(page);
    await expect(receipt.getByText('State', { exact: true })).toBeVisible();
    await receipt.getByRole('button', { name: 'Done' }).click();
    const office = await historyDesk(page);
    await expect(
      office.getByRole('region', { name: 'Committed snapshots' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F-50-2/F-50-6 - there is no mutate-without-commit control and no cached hash beside a recomputed one: the witness strip shows only the engine hash (uncached canonicalHash, which does recompute), the observation and prompt-body caches are identity-keyed and never consult FARMBENCH_VERIFY_CACHE, and canonicalHashCached has no production caller, so a stale cache cannot be flagged',
    );
    await expect(office.getByText(/cache not invalidated/i)).toBeVisible();
  });

  test('A `(run_id, tick, state_hash)` snapshot row is unique after a double commit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await historyDesk(page);
    await expect(
      office.getByRole('region', { name: 'Committed snapshots' }),
    ).toBeVisible();
    // The call-id dedupe is already refused-not-replayed on the wire.
    await idempotencyConflict(page);
    test.fail(
      true,
      'gap: F-50-3/F-50-4 - the snapshot list has no double-commit control and no duplicate-row label for the same run, tick and hash: rows are keyed by seq, the dedupe indexes are plain (not UNIQUE) indexes, and a reused row skips grid/task/memory writes so identity excludes grid truth. The application-level SELECT-then-reuse does work in a single-writer run directory',
    );
    await expect(office.getByText(/deduplicated/i)).toBeVisible();
  });

  test('The manifest chain still verifies after a deduplicated commit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await historyDesk(page, 'Chains');
    await expect(
      office.getByRole('heading', { name: 'Chain map' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F-50-7 - no deduplicated commit can be made, so chain validity after one cannot be verified; the chain map shows link presence only and run verify is a boolean pair, not a seal list. The archive rebuild-and-compare is sound, but the season manifest read accepts an attempt with no contentHash and the seal falls back',
    );
    await expect(office.getByText(/chain valid.*after dedupe/i)).toBeVisible();
    await expect(office.getByText(/first break|sealed/i).first()).toBeVisible();
  });

  test('The observation cache is invalidated when the state version changes.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await historyDesk(page);
    await expect(
      office.getByRole('region', { name: 'Committed snapshots' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F-50-2 - no cache inspector shows an observation cache key, the state version it was built from or an invalidated verdict: the cached hash is not projected, and both observation caches are keyed by state identity while the prompt-body key also omits rounds, navCents, transcript content and the observability seed',
    );
    await expect(office.getByText(/cache invalidated/i)).toBeVisible();
  });

  test('Replaying the run reproduces the recorded hashes at every tick.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await historyDesk(page);
    await expect(
      office.getByRole('region', { name: 'Committed snapshots' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F-50-1 - there is no replay view comparing recorded and replayed hashes per tick: the replay frame inspector shows one run and a section diff, and replay --resume cannot prove equality at all because it resumes at the newest snapshot (its own target) and compares a domain-prefixed facade hash against the snapshot row\'s bare SHA-256',
    );
    await expect(office.getByText(/recorded.*replayed/i)).toBeVisible();
    await expect(office.getByText(/first divergence/i)).toBeVisible();
  });

  test('The mutated field is named by its player label with its current value, never by a raw storage key on the desk.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await historyDesk(page);
    // Snapshot rows already read as day, phase, tick and hash.
    await expect(office.getByText(/day \d+ · /).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no field picker for the scratch mutation, and the snapshot rows show raw hashes with no player-labelled field and current value',
    );
    await expect(office.getByText(/field to change/i)).toBeVisible();
  });

  test('The commit preview shows tick, recomputed hash, cached hash and row-exists before the write, and the receipt stays on the desk afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    const receipt = await settledReceipt(page);
    // The receipt already persists until the player closes it.
    await expect(receipt.getByRole('button', { name: 'Done' })).toBeVisible();
    await receipt.getByRole('button', { name: 'Done' }).click();
    const office = await historyDesk(page);
    test.fail(
      true,
      'gap: no phase-end preview shows tick, recomputed hash, cached hash or row-exists, and no receipt card stays on the desk with an "already recorded at tick N" link; the store already reuses the row for an identical (run_id, tick, state_hash) key',
    );
    await expect(office.getByText(/row already exists/i)).toBeVisible();
    await expect(office.getByText(/already recorded at tick \d+/i)).toBeVisible();
  });

  test('An absent cached hash reads "not cached", never zero or an empty string that looks like a match.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await historyDesk(page);
    await expect(
      office.getByRole('region', { name: 'Committed snapshots' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: F-50-2 - no cached hash is shown at all, so neither "not cached" nor a match badge exists - an empty cache cannot be told apart from an equal one',
    );
    await expect(office.getByText(/^not cached$/)).toBeVisible();
  });

  test('At 360 px the hash pair and timeline do not overflow horizontally; every control is keyboard reachable and focus returns after Escape.', async ({
    page,
  }) => {
    await startFarm(page);
    // The generic action shell already traps focus, closes on Escape and
    // restores the opener.
    await escapeClosesAndFocusReturns(page);
    const office = await historyDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no hash pair, no timeline table with row headers and no mutation control whose focus could return after Escape',
    );
    await expect(office.getByText(/hash pair/i)).toBeVisible();
  });

  test('Axe reports no serious/critical violations with the commit preview and a finding row open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await historyDesk(page);
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no commit preview and no finding row to open, so the axe scan cannot cover them',
    );
    await expect(office.getByText(/commit preview/i)).toBeVisible();
  });
});
