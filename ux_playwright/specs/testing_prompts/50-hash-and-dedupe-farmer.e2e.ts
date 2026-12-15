import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Hash-and-dedupe farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Archive desk drill. It shows the current
 * state hash, a cached hash, the snapshot timeline as a list of (tick, hash)
 * rows, and a "mutate without commit" control that edits one persisted field
 * in a scratch copy. The Integrity desk shows the manifest chain as a vertical
 * seal list, and the Replay view shows the same run replayed tick by tick.
 */
const prompt = loadPrompt('testing_prompts/50-hash-and-dedupe-farmer.md');

/** The History desk publishes snapshots on Rollback and the chain map on Chains. */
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
  test('An in-place mutation changes the recomputed hash and is flagged when the cached hash does not.', async ({
    page,
  }) => {
    const office = await openHistory(page);
    await expect(office.getByText('Snapshots')).toBeVisible();
    test.fail(
      true,
      'gap: there is no mutate-without-commit control and no cached hash beside a recomputed one, so a stale cache cannot be flagged',
    );
    await expect(office.getByText(/cache not invalidated/i)).toBeVisible();
  });

  test('A `(run_id, tick, state_hash)` snapshot row is unique after a double commit.', async ({
    page,
  }) => {
    const office = await openHistory(page);
    await expect(office.getByText('Snapshots')).toBeVisible();
    test.fail(
      true,
      'gap: the snapshot list has no double-commit control and no duplicate-row highlight for the same run, tick and hash',
    );
    await expect(office.getByText(/deduplicated/i)).toBeVisible();
  });

  test('The manifest chain still verifies after a deduplicated commit.', async ({
    page,
  }) => {
    const office = await openHistory(page, 'Chains');
    await expect(office.getByText('Chain map')).toBeVisible();
    test.fail(
      true,
      'gap: no deduplicated commit can be made, so chain validity after one cannot be verified; the chain map shows link presence only',
    );
    await expect(office.getByText(/chain valid.*after dedupe/i)).toBeVisible();
  });

  test('The observation cache is invalidated when the state version changes.', async ({
    page,
  }) => {
    const office = await openHistory(page);
    await expect(office.getByText('Snapshots')).toBeVisible();
    test.fail(
      true,
      'gap: no cache inspector shows an observation cache key, its state version or an invalidated verdict',
    );
    await expect(office.getByText(/cache invalidated/i)).toBeVisible();
  });

  test('Replaying the run reproduces the recorded hashes at every tick.', async ({
    page,
  }) => {
    const office = await openHistory(page);
    await expect(office.getByText('Snapshots')).toBeVisible();
    test.fail(
      true,
      'gap: there is no replay view comparing recorded and replayed hashes per tick',
    );
    await expect(office.getByText(/recorded.*replayed/i)).toBeVisible();
  });

  test('The mutated field is named by its player label with its current value, never by a raw storage key on the desk.', async ({
    page,
  }) => {
    const office = await openHistory(page);
    await expect(office.getByText('Snapshots')).toBeVisible();
    test.fail(
      true,
      'gap: there is no field picker for the scratch mutation, and the snapshot rows show raw record ids and hashes with no player label',
    );
    await expect(office.getByText(/field to change/i)).toBeVisible();
  });

  test('The commit preview shows tick, recomputed hash, cached hash and row-exists before the write, and the receipt stays on the desk afterwards.', async ({
    page,
  }) => {
    const office = await openHistory(page);
    await expect(office.getByText('Snapshots')).toBeVisible();
    test.fail(
      true,
      'gap: there is no commit preview with tick, recomputed hash, cached hash or row-exists, and no receipt card stays behind it',
    );
    await expect(office.getByText(/row already exists/i)).toBeVisible();
  });

  test('An absent cached hash reads "not cached", never zero or an empty string that looks like a match.', async ({
    page,
  }) => {
    const office = await openHistory(page);
    await expect(office.getByText('Snapshots')).toBeVisible();
    test.fail(
      true,
      'gap: no cached hash is shown at all, so the empty-cache wording cannot appear',
    );
    await expect(office.getByText(/^not cached$/)).toBeVisible();
  });

  test('At 360 px the hash pair and timeline do not overflow horizontally; every control is keyboard reachable and focus returns after Escape.', async ({
    page,
  }) => {
    const office = await openHistory(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(office.getByText('Snapshots')).toBeVisible();
    test.fail(
      true,
      'gap: there is no hash pair, no timeline table with row headers and no mutation control whose focus could return after Escape',
    );
    await expect(office.getByText(/hash pair/i)).toBeVisible();
  });

  test('Axe reports no serious/critical violations with the commit preview and a finding row open.', async ({
    page,
  }) => {
    const office = await openHistory(page);
    await expect(office.getByText('Snapshots')).toBeVisible();
    test.fail(
      true,
      'gap: there is no commit preview and no finding row to open, so the axe scan cannot cover them',
    );
    await expect(office.getByText(/commit preview/i)).toBeVisible();
  });
});
