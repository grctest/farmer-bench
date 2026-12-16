import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { advanceSession, openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * LOD-delta farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the morning briefing's downgrade banner, the
 * map detail badge, the field memory card, the checkpoint detail's
 * dirty-chunk list and the Season report's Map detail evidence card.
 *
 * Analysis (Partially supported): the engine decides LOD on the 1/5/10 ladder
 * with a bounded memory estimate, records a downgrade notice and publishes it
 * to the Field desk's Grid telemetry drawer and the season recap, but the
 * morning-briefing banner, map detail badge, memory meter with the ladder and
 * the dirty-chunk/delta detail are missing.
 *
 * Results (prompt_results/agent-extra-readiness/spatial/09-lod-delta-farmer):
 * not ready for this lens; findings 2 high, 3 medium, 3 low - the downgrade
 * branch is unreachable at shipped farm sizes and cap (HIGH-1), the notice is
 * a droppable passive one (HIGH-2), computeDirtyChunks has no live caller
 * (MEDIUM-1) and persisted deltas are redundant over the full base snapshot
 * (MEDIUM-2).
 */
const prompt = loadPrompt('extra-prompts/spatial/09-lod-delta-farmer.md');

/** Advance exactly one day through the API the UI calls, then reload. */
async function nextDay(page: Page): Promise<void> {
  const sessionId = new URL(page.url()).searchParams.get('session');
  expect(sessionId).not.toBeNull();
  await advanceSession(page.request, sessionId ?? '', 'day');
  await page.reload();
  await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
}

/** The Field desk after one settled day, when the grid exists. */
async function fieldDeskAfterDay(page: Page): Promise<Locator> {
  await startFarm(page);
  await nextDay(page);
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(page.getByRole('heading', { name: 'Field desk' })).toBeVisible();
  return office;
}

/** Advance exactly one day through the UI: Rest… then Next morning. */
async function nextMorning(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Rest…' }).click();
  const sleep = page.getByRole('dialog', { name: 'Sleep' });
  await expect(sleep).toBeVisible();
  await sleep.getByRole('button', { name: 'Next morning' }).click();
}

test.describe(prompt.title, () => {
  // A day advance runs the whole engine day, so every test gets triple time.
  test.beforeEach(() => {
    test.slow();
  });

  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The map detail is always visible when coarsened, with the reason.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    await expect(
      office.getByText('LOD ladder 1 → 5 → 10 m · a degraded field says why'),
    ).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'LOD' })).toBeVisible();
    await expect(office.getByText('Full').first()).toBeVisible();
    test.fail(
      true,
      'gap: HIGH-1 and HIGH-2 - the LOD cell reads only Full or Degraded with a tooltip and a table caption; no map detail badge exists on the field cards, the downgrade branch is unreachable at shipped sizes, and the notice is a droppable passive one, so "5 m · smoothed" with its reason is never shown',
    );
    await expect(office.getByText(/smoothed/).first()).toBeVisible();
  });

  test('Coarsening uses only the 1/5/10 ladder and never goes below 10 m.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    await expect(office.getByText(/LOD ladder 1 → 5 → 10 m/)).toBeVisible();
    test.fail(
      true,
      'gap: HIGH-1 - the ladder logic is bounded in lod.ts, but the 10 m floor cannot be exercised or seen: no detail control exists, maxGridMB is not configurable, and the failure copy "Map detail cannot be reduced below 10 m; this field is too large" has no surface',
    );
    await expect(office.getByText(/cannot be reduced below 10 m/)).toBeVisible();
  });

  test('A downgrade is marked in the decision record and the briefing.', async ({
    page,
  }) => {
    await startFarm(page);
    await nextMorning(page);
    const recap = page.getByRole('dialog', { name: /Day \d+ recap/ });
    await expect(recap).toBeVisible();
    await expect(recap.getByText('Night close · fixed order').first()).toBeVisible();
    test.fail(
      true,
      'gap: HIGH-2 (the passive notice can be dropped by the 100-notice slice) and LOW-2 (it is not restricted to Morning) - the briefing shows cash, messages, alerts, deadlines and the Night-close order, but no map detail or downgrade line, and no decision record is published',
    );
    await expect(recap.getByText(/Map detail reduced to \d+ m/)).toBeVisible();
  });

  test('Dirty chunks for a delayed day are complete, sorted and replayable.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    await expect(office.getByText(/\d+ chunk\(s\) closed/).first()).toBeVisible();
    test.fail(
      true,
      'gap: MEDIUM-1 (computeDirtyChunks has no live caller) and MEDIUM-2 (the persisted delta is layered over a full base) - the Day close line only counts dirty chunks ("N dirty chunk(s) left"); no dirty-chunk list with ids, layers and counts is shown, and there is no replay control',
    );
    await expect(office.getByRole('columnheader', { name: /chunk/i })).toBeVisible();
  });

  test('A delta replay matches the pre-delay grid or is reported as a mismatch.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    await expect(
      office.getByText(/Snapshot layers and checkpoints need a run store attached/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: stage 7 and MEDIUM-2 - no delta replay control and no match or mismatch report exists in the dashboard; the persisted base already equals the post-delta state, so the round-trip cannot fail even if the delta were wrong, and the CLI replay prints resumedMatches without an equality verdict',
    );
    await expect(
      office.getByText(/Replay from the delta matched|delta does not match/),
    ).toBeVisible();
  });

  test('The memory estimate is labelled as an estimate and shown beside the actual allocation.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    await expect(office.getByText(/memory estimate: .* MB at .* m/).first()).toBeVisible();
    test.fail(
      true,
      'gap: stage 2 - the memory line is labelled an estimate but no actual allocation in MB sits beside it; only the cell count and the allocated cell size are published, and the 256 MB limit is never shown',
    );
    await expect(
      office.getByText(/actual allocation|allocated .* MB/i),
    ).toBeVisible();
  });

  test('The detail rung is chosen from the 1/5/10 ladder only, with the current rung marked, a default, and the memory estimate labelled.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    await expect(office.getByText(/LOD ladder 1 → 5 → 10 m/)).toBeVisible();
    test.fail(
      true,
      'gap: stage 3 reachability - the detail rung is not choosable: there are no 1 m / 5 m / 10 m controls, no current-rung marker and no default; cellM is fixed at 1 by buildGridRefForField',
    );
    await expect(office.getByRole('radio', { name: /5 m/ })).toBeVisible();
  });

  test('The deal (memory before and after, smoothed layers, reason) is visible before Confirm, and a downgrade ends in a receipt that stays in the briefing until acknowledged.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    await expect(office.getByText(/memory estimate/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: HIGH-1 and HIGH-2 - there is no detail-change dialog, so no before/after memory preview, no smoothed-layer list and no downgrade receipt kept until acknowledged; the notice persists in state but the briefing does not require acknowledgement',
    );
    await expect(office.getByRole('button', { name: /Raise detail/ })).toBeVisible();
  });

  test('No chunk id or layer id appears in the briefing or badge; they live in the dirty-chunk table with copy.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    await expect(
      office.getByText('LOD ladder 1 → 5 → 10 m · a degraded field says why'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: MEDIUM-1 - there is no dirty-chunk table and no copy control; the LOD badge carries only the field id and a tooltip reason, and the published chunk helper is bench-only',
    );
    await expect(office.getByRole('button', { name: /Copy chunk/ })).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, the rung controls are 44 px, and axe is clean with the dialog open.', async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    test.fail(
      true,
      'gap: there are no rung controls and no detail dialog to open; only the Field desk itself can be checked at 360 px',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const rungs = office.getByRole('button', { name: /^(1|5|10) m$/ });
    await expect(rungs.first()).toBeVisible();
    const heights = await rungs.evaluateAll((all) =>
      all.map((element) => Math.round(element.getBoundingClientRect().height)),
    );
    expect(heights.filter((height) => height < 44)).toEqual([]);
  });

  test("A test names the behaviour: a delayed day's dirty-chunk list is sorted, complete and replays to a matching checksum.", async ({
    page,
  }) => {
    const office = await fieldDeskAfterDay(page);
    await expect(office.getByText(/checksum /).first()).toBeVisible();
    test.fail(
      true,
      'gap: MEDIUM-1 and MEDIUM-2 - no dirty-chunk list and no replay exist, so a sorted, complete list and its matching replay checksum cannot be exercised; the live dirty truth is the DirtyChunks bitset, not the published computeDirtyChunks',
    );
    await expect(office.getByText(/sorted/).first()).toBeVisible();
  });
});
