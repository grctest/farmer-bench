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
 * Grid-snapshot-replay farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the season menu's Checkpoints entry, the
 * checkpoint card, the replay dialog, the post-replay comparison and the
 * Season report's Replay evidence card.
 *
 * Analysis (Partially supported): grid snapshots are persisted as sorted
 * chunk deltas, verified by hash, and restored by a CLI replay that compares
 * the resumed checksum, but the Guided Farm has no checkpoint card, replay
 * dialog, comparison or replay evidence; the grid drawer explicitly defers
 * snapshots and checkpoints to get_grid_status.
 *
 * Results (prompt_results/agent-extra-readiness/spatial/08-grid-snapshot-replay-farmer):
 * partially ready; findings 2 medium, 2 low - the replay prints the resumed
 * checksum without comparing it (M1), a missing grid row set reads as an empty
 * grid (M2), base rasters are stored beside the deltas (L1) and replay is
 * CLI-only, not agent-dispatchable (L2).
 */
const prompt = loadPrompt('extra-prompts/spatial/08-grid-snapshot-replay-farmer.md');

/** The History desk's Rollback tab, where committed snapshots are listed. */
async function snapshotDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'History');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('tab', { name: 'Rollback' }).click();
  const snapshots = office.getByRole('region', { name: 'Committed snapshots' });
  await expect(snapshots.getByRole('heading', { name: 'Snapshots' })).toBeVisible();
  await expect(snapshots.getByText(/committed snapshot/).first()).toBeVisible();
  return snapshots;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A checkpoint shows its id, checksum and the layers it contains.', async ({
    page,
  }) => {
    const snapshots = await snapshotDesk(page);
    await expect(snapshots.getByText('latest').first()).toBeVisible();
    await expect(snapshots.getByText(/Save cursor: snapshot \d+/).first()).toBeVisible();
    // The committed row carries its day, phase and tick, but the hash is
    // printed as an unlabelled digest and no layer list exists.
    await expect(snapshots.getByText(/day \d+ · \w+/).first()).toBeVisible();
    await expect(snapshots.getByText(/tick \d+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the snapshot row shows a state hash and the save cursor, but no layer list and no codec - the grid layers a snapshot contains are never shown, and the Grid seam reads "not published"',
    );
    await expect(snapshots.getByText(/layers included/i)).toBeVisible();
  });

  test('A tampered snapshot is rejected before replay.', async ({ page }) => {
    const snapshots = await snapshotDesk(page);
    await expect(snapshots.getByText(/committed snapshot/).first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 3 verifies the checksum engine-side and throws on a tampered record, but there is no verify or replay control on a snapshot, so a tampered checksum cannot be detected, named or rejected before replay in the UI',
    );
    await expect(snapshots.getByText(/does not match its checksum/)).toBeVisible();
  });

  test('Replay from a persisted checkpoint restores the same final fingerprint as the uninterrupted run, or is labelled unavailable.', async ({
    page,
  }) => {
    const snapshots = await snapshotDesk(page);
    await expect(snapshots.getByText(/Snapshots are written per phase/).first()).toBeVisible();
    await expect(
      snapshots.getByText(/restore is used only by resume and branch/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: M1 and L2 - persisted grid replay is CLI-only and prints the resumed checksum without comparing it to a recorded pre-stop value or a post-replay stateHash, so no dashboard route, verification level or final fingerprint is published',
    );
    await expect(snapshots.getByText(/restored fingerprint|in-memory/i)).toBeVisible();
  });

  test('Replay never overwrites the original run.', async ({ page }) => {
    const snapshots = await snapshotDesk(page);
    await expect(snapshots.getByText(/Branching is a practice-run action/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no replay or branch action exists for a scored run - branching is only a practice-run header action, so "Keep the current run" cannot be offered as the replay default',
    );
    await expect(snapshots.getByText(/Keep the current run/)).toBeVisible();
  });

  test('The comparison shows what was compared and at what verification level.', async ({
    page,
  }) => {
    const snapshots = await snapshotDesk(page);
    await expect(
      snapshots.getByText(/no seam publishes a before and after pair/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no post-replay comparison exists - there is no side-by-side fingerprint, cell count or verification level, and stage 7 reports only a printable resumed checksum',
    );
    await expect(snapshots.getByText(/cells compared/)).toBeVisible();
  });

  test('Checkpoints are ordered and readable by field.', async ({ page }) => {
    const snapshots = await snapshotDesk(page);
    await expect(
      snapshots.getByRole('listitem').first().getByText('latest'),
      'the list is newest first',
    ).toBeVisible();
    await expect(snapshots.getByText(/day \d+ · \w+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 6 orders persisted rows by field_id, but the snapshot list has no field column - it orders by commit sequence only, with no checksum prefix or verification level',
    );
    await expect(snapshots.getByRole('columnheader', { name: 'Field' })).toBeVisible();
  });

  test('Checkpoints are chosen from a sorted table with day, field, checksum prefix and verification level; no snapshot id is typed.', async ({
    page,
  }) => {
    const snapshots = await snapshotDesk(page);
    await expect(
      snapshots.getByRole('textbox'),
      'nothing is typed: the list is read-only',
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: checkpoints are a plain list, not a sorted table with day, field, checksum prefix and verification level; the full state hash is printed instead of a prefix',
    );
    await expect(snapshots.getByRole('table')).toBeVisible();
    await expect(
      snapshots.getByRole('columnheader', { name: /verification/i }),
    ).toBeVisible();
  });

  test('The replay deal (day, layers, branch behaviour, verification level) is visible before Replay, and the result ends in a side-by-side receipt.', async ({
    page,
  }) => {
    const snapshots = await snapshotDesk(page);
    await expect(snapshots.getByText(/day \d+ · \w+/).first()).toBeVisible();
    await expect(snapshots.getByText(/Branching is a practice-run action/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no replay dialog - no day, layers, branch choice or verification level is shown before a Replay action, and no side-by-side receipt follows',
    );
    await expect(snapshots.getByRole('button', { name: /^Replay/ })).toBeVisible();
    await expect(snapshots.getByText(/restored vs original/i)).toBeVisible();
  });

  test('No raw snapshot id, chunk key or storage row appears on the card; ids live in the detail disclosure with copy.', async ({
    page,
  }) => {
    const snapshots = await snapshotDesk(page);
    await expect(snapshots.getByText(/Save cursor: snapshot \d+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the snapshot row prints the full state hash and the save cursor prints raw snapshot, transcript and day-log ids, with no disclosure and no copy action',
    );
    await expect(snapshots.getByRole('button', { name: /Copy/ })).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, row actions are 44 px, and axe is clean with the replay dialog open.', async ({
    page,
  }) => {
    const snapshots = await snapshotDesk(page);
    test.fail(
      true,
      'gap: no replay dialog exists, and the snapshot rows offer no actions; the only buttons are the desk tabs, all below the 44 px touch target',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const heights = await snapshots
      .locator('button:visible')
      .evaluateAll((all) =>
        all.map((element) => Math.round(element.getBoundingClientRect().height)),
      );
    expect(
      heights.filter((height) => height > 0 && height < 44),
      'every visible action target is at least 44 px',
    ).toEqual([]);
  });

  test('A test names the behaviour: a tampered checksum disables Replay and the card says "does not match its checksum".', async ({
    page,
  }) => {
    const snapshots = await snapshotDesk(page);
    await expect(snapshots.getByText(/Snapshots are written per phase/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no checksum verification or Replay action exists on the checkpoint card, so tampering cannot disable anything',
    );
    await expect(snapshots.getByText(/does not match its checksum/)).toBeVisible();
    await expect(snapshots.getByRole('button', { name: /^Replay/ })).toBeDisabled();
  });
});
