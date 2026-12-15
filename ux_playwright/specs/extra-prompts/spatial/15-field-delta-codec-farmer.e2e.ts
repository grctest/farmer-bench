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
 * Field-delta-codec farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the checkpoint detail's Delta record card,
 * the replay dialog, the codec mismatch banner and the Season report's Replay
 * codec evidence card.
 *
 * Analysis (Partially supported): persistence really writes per-layer
 * grid-chunk-delta-v1 records and hashes each record on read, replay rebuilds
 * them into a fresh world and verifies the checksum after the delta overlay,
 * and the CLI prints resumedMatches; but no dashboard surface names a codec or
 * reports a chunk count, and the only chunk-level view is the raw
 * get_grid_status tool.
 */
const prompt = loadPrompt('extra-prompts/spatial/15-field-delta-codec-farmer.md');

/** Open the History desk's Rollback tab, where checkpoints are listed. */
async function checkpointDesk(page: Page): Promise<Locator> {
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
  test('The checkpoint detail names the codec used and the chunk count.', async ({
    page,
  }) => {
    const snapshots = await checkpointDesk(page);
    await expect(snapshots.getByText(/day \d+ · \w+/).first()).toBeVisible();
    await expect(snapshots.getByText(/Save cursor: snapshot \d+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the snapshot detail publishes no codec name, version or chunk count - only day, phase, tick and a state hash',
    );
    await expect(snapshots.getByText(/codec/i).first()).toBeVisible();
  });

  test('Replay decodes the same codec that persistence wrote.', async ({
    page,
  }) => {
    const snapshots = await checkpointDesk(page);
    await expect(snapshots.getByText(/Branching is a practice-run action/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no replay action and no persisted codec is displayed, so writer and reader cannot be compared',
    );
    await expect(snapshots.getByText(/written with|reader codec/i).first()).toBeVisible();
  });

  test('A geometry mismatch or missing chunk aborts the restore and keeps the original.', async ({
    page,
  }) => {
    const snapshots = await checkpointDesk(page);
    await expect(snapshots.getByText(/Branching is a practice-run action/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no restore runs from this card, so a geometry mismatch or missing chunk cannot abort one or keep the original branch selected',
    );
    await expect(snapshots.getByText(/geometry mismatch/)).toBeVisible();
  });

  test('The restore receipt reports chunks restored out of total.', async ({
    page,
  }) => {
    const snapshots = await checkpointDesk(page);
    await expect(snapshots.getByText(/committed snapshot/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no restore receipt exists - nothing reports n of total chunks restored',
    );
    await expect(snapshots.getByText(/\d+\/\d+ chunks restored/)).toBeVisible();
  });

  test('A bench-only codec is labelled as not used for replay.', async ({
    page,
  }) => {
    const snapshots = await checkpointDesk(page);
    await expect(snapshots.getByText(/Snapshots are written per phase/).first()).toBeVisible();
    await expect(
      snapshots.getByText(/Grid: not published/),
      'the Grid seam publishes no codec at all',
    ).toBeVisible();
    test.fail(
      true,
      'gap: no codec is named at all, so the bench helper (snapshot-delta.ts, described as worker-transfer deltas) cannot be labelled as separate from the persistence path',
    );
    await expect(snapshots.getByText(/bench/i).first()).toBeVisible();
  });

  test('Evidence rows are pass, fail or unavailable.', async ({ page }) => {
    const snapshots = await checkpointDesk(page);
    await expect(snapshots.getByText(/Snapshots are written per phase/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the Season report only opens when the run completes, so its Replay codec evidence rows cannot be read mid-season',
    );
    await expect(snapshots.getByText(/pass, fail or unavailable/i)).toBeVisible();
  });

  test('The checkpoint detail names the codec in plain words and shows the chunk count; chunk ids stay in the table.', async ({
    page,
  }) => {
    const snapshots = await checkpointDesk(page);
    await expect(snapshots.getByText(/Save cursor/)).toBeVisible();
    test.fail(
      true,
      'gap: no codec and no chunk count are shown anywhere - the snapshot row is a state hash and the save cursor',
    );
    await expect(snapshots.getByText(/chunk count|chunks\b/i).first()).toBeVisible();
  });

  test('Replay is disabled with a visible reason on a codec mismatch, and the reason names the writing codec.', async ({
    page,
  }) => {
    const snapshots = await checkpointDesk(page);
    await expect(snapshots.getByText(/committed snapshot/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Replay control at all, so it cannot be disabled with a reason naming the writing codec',
    );
    await expect(snapshots.getByRole('button', { name: /Replay/ })).toBeVisible();
  });

  test('The receipt reports chunks restored out of total and the fingerprint comparison in place, with a link to the branch.', async ({
    page,
  }) => {
    const snapshots = await checkpointDesk(page);
    await expect(snapshots.getByText(/Branching is a practice-run action/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no receipt reports restored chunks or a fingerprint comparison, and there is no link to a branch',
    );
    await expect(snapshots.getByText(/fingerprint .* matches/i)).toBeVisible();
  });

  test('At 360 px the chunk list has no horizontal overflow, and axe is clean with the mismatch banner shown.', async ({
    page,
  }) => {
    const snapshots = await checkpointDesk(page);
    test.fail(
      true,
      'gap: there is no chunk list and no mismatch banner to show; only the snapshot list itself can be checked',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(snapshots.getByRole('table', { name: /chunk/i })).toBeVisible();
  });

  test('A test names the behaviour: write with the field codec, replay with the reader codec, assert a byte-identical raster.', async ({
    page,
  }) => {
    const snapshots = await checkpointDesk(page);
    await expect(snapshots.getByText(/committed snapshot/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no codec is exposed and no replay can be run, so a byte-identical raster round-trip cannot be exercised from the Guided Farm',
    );
    await expect(snapshots.getByText(/byte-identical/)).toBeVisible();
  });
});
