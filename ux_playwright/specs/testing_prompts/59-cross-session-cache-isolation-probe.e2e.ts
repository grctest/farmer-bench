import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  advanceSession,
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  type SessionDetailView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noOverflow360 } from '../../support/probes.ts';

/**
 * Cross-session cache-isolation probe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Two-session drill on the Integrity desk. It
 * shows Farm A and Farm B side by side with their seeds, a shared strip map,
 * and a cache inspector listing each cached key, the session it belongs to and
 * its state version. A "prime in A, read in B" control makes the leak attempt
 * explicit.
 *
 * Analysis (Partially supported): each session already owns its own grid world
 * and uniquely scoped roll-up cache, dirty writes bump and clear that cache,
 * the zone key carries world scope, grid identity, geometry and strips, and the
 * grid drawer shows the scope, version, entry count, bumps and last invalidation
 * reason; but there is no two-session drill, no cache inspector listing keys
 * with an owner, no side-by-side session pair and no same-seed hash comparison.
 *
 * Results (prompt_results/testing-readiness/cross-session-cache-isolation-probe):
 * mostly isolated; findings 0 critical, 0 high, 1 medium, 3 low - a
 * module-global activeEquipmentView is shared across sessions built from
 * different catalogs (MED-1), the legacy world-less grid store is process-wide
 * (LOW-1), the roll-up registry is never pruned and invalidates every session
 * (LOW-2) and lensSeedProfitability caches rejected promises forever (LOW-3).
 * Grid truth and zone-mean keys are per world, RNG caches are seed-keyed and
 * bounded, and canonical caching is identity-keyed.
 */
const prompt = loadPrompt('testing_prompts/59-cross-session-cache-isolation-probe.md');

interface SpatialSlice {
  readonly worldScope?: string;
  readonly cacheVersion?: number;
  readonly cacheEntries?: number;
  readonly cacheBumps?: number;
  readonly lastBumpReason?: string;
}

function spatialOf(detail: SessionDetailView): SpatialSlice | undefined {
  return (detail.context as unknown as { spatial?: SpatialSlice }).spatial;
}

/** The Fields desk's grid drawer, which publishes the roll-up cache rows. */
async function gridTelemetry(page: Page): Promise<Locator> {
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Grid telemetry' }),
  ).toBeVisible();
  await expect(office.getByText('Roll-up cache scope')).toBeVisible();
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
    cash: context?.finance?.cashCents,
    recordKinds: (context?.records ?? [])
      .map((record) => record.kind)
      .sort(),
  });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("A zone mean from one grid world never answers for another world's strips.", async ({
    page,
  }) => {
    test.slow();
    await startFarm(page);
    const request = page.request;
    const first = await createSession(request, { seed: '1' });
    const second = await createSession(request, { seed: '1' });
    try {
      const one = spatialOf(await sessionDetail(request, first.sessionId));
      const two = spatialOf(await sessionDetail(request, second.sessionId));
      expect(one?.worldScope, 'the first world is named').toBeDefined();
      expect(
        two?.worldScope,
        'equal seeds still get separate worlds',
      ).not.toBe(one?.worldScope);
      expect(one?.cacheVersion, 'the roll-up cache is versioned').toBeDefined();
      const versionBefore = one?.cacheVersion;
      await advanceSession(request, first.sessionId, 'day');
      const oneAfter = spatialOf(await sessionDetail(request, first.sessionId));
      const twoAfter = spatialOf(await sessionDetail(request, second.sessionId));
      expect(
        oneAfter?.cacheVersion,
        'the primed world bumped its own cache',
      ).not.toBe(versionBefore);
      expect(
        twoAfter?.cacheVersion,
        'the other world never answers with the primed value',
      ).toBe(two?.cacheVersion);
      // LOW-1 caveat: only direct engine calls that omit a world share the
      // legacy process-wide store; sessions always pass their own GridWorld.
      expect(one?.worldScope, 'the primed world keeps its own scope').toBe(
        oneAfter?.worldScope,
      );
    } finally {
      await stopSession(request, first.sessionId);
      await stopSession(request, second.sessionId);
    }
  });

  test('A mutated chunk invalidates its rollup in the same session.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await gridTelemetry(page);
    // The drawer publishes the cache version and entry count it can see.
    await expect(office.getByText('Roll-up cache', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: LOW-2 - the drawer publishes one aggregate row: no per-rollup fresh/invalidated status exists, so a chunk edit cannot be shown to invalidate its cached zone mean. The engine does bump the version, clear entries and record the reason, but notifyZoneCommits invalidates every live session cache and the registry is never pruned',
    );
    await expect(office.getByText(/rollup invalidated/i)).toBeVisible();
  });

  test('Catalog and tool-schema memoization is immutable or keyed per session.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: /^Try it/ }).first().click();
    const drawer = page.getByRole('dialog', {
      name: /Try it - integrity probes/,
    });
    // The desk is explicit that cache owner labels are not projected.
    await expect(
      drawer.getByText(/Cache owner labels.*have no published slice/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: MED-1 - the registry and dispatcher caches are not surfaced, so their per-session keying cannot be inspected: activeEquipmentView is one mutable module global written at machinery-system construction and read by fuel accounting, so two sessions built from different catalogs in one process can read each other\'s equipment. The desk only says the owner labels are not published',
    );
    await expect(drawer.getByText(/registry entry/i)).toBeVisible();
  });

  test('Two runs with the same seed produce identical state hashes.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const first = await createSession(request, { seed: '1' });
    const second = await createSession(request, { seed: '1' });
    try {
      const one = await sessionDetail(request, first.sessionId);
      const two = await sessionDetail(request, second.sessionId);
      expect(
        await openingFacts(two),
        'same seed, same opening context',
      ).toBe(await openingFacts(one));
      // Engine authority (stage 4): the canonical hash is a pure function of
      // state, and caches are memo-only, so same seed -> same state hash.
      const hashOf = async (sessionId: string): Promise<string | undefined> => {
        const read = await submitTurn(request, sessionId, [
          { name: 'get_lease_status', args: {} },
        ]);
        expect(read.ok, `the read answers: ${read.code}`).toBe(true);
        return (
          read.results[0] as { readonly stateHash?: string } | undefined
        )?.stateHash;
      };
      const hashOne = await hashOf(first.sessionId);
      const hashTwo = await hashOf(second.sessionId);
      expect(hashOne, 'the envelope publishes a state hash').toBeTruthy();
      expect(hashTwo, 'same seed, same canonical state hash').toBe(hashOne);
    } finally {
      await stopSession(request, first.sessionId);
      await stopSession(request, second.sessionId);
    }
    const office = await gridTelemetry(page);
    test.fail(
      true,
      'gap: the state hashes of two same-seed runs are never compared on a panel - Compare only says whether the seed matches',
    );
    await expect(office.getByText(/identical/).first()).toBeVisible();
  });

  test('Changing a seed changes only the seeded streams, with no stale cached value.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const first = await createSession(request, { seed: '1' });
    const second = await createSession(request, { seed: '2' });
    try {
      const one = await sessionDetail(request, first.sessionId);
      const two = await sessionDetail(request, second.sessionId);
      expect(one.context, 'the first context is published').toBeDefined();
      expect(two.context, 'the second context is published').toBeDefined();
      expect(
        spatialOf(two)?.worldScope,
        'a different seed is a different world',
      ).not.toBe(spatialOf(one)?.worldScope);
      // Engine authority (stage 4): RNG caches are keyed by the full
      // coordinate, so a different seed cannot serve a stale draw.
      const hashOf = async (sessionId: string): Promise<string | undefined> => {
        const read = await submitTurn(request, sessionId, [
          { name: 'get_lease_status', args: {} },
        ]);
        expect(read.ok, `the read answers: ${read.code}`).toBe(true);
        return (
          read.results[0] as { readonly stateHash?: string } | undefined
        )?.stateHash;
      };
      expect(
        await hashOf(second.sessionId),
        'a different seed produces a different state',
      ).not.toBe(await hashOf(first.sessionId));
    } finally {
      await stopSession(request, first.sessionId);
      await stopSession(request, second.sessionId);
    }
    const office = await gridTelemetry(page);
    test.fail(
      true,
      'gap: no stream list or cache inspector shows which streams a seed changed, so "only the seeded streams" cannot be verified from the UI',
    );
    await expect(office.getByText(/seeded stream/i)).toBeVisible();
  });

  test('Every cached value names its owning session and state version in text, and an absent entry reads "not cached", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await gridTelemetry(page);
    test.fail(
      true,
      'gap: the cache inspector lists no keys with owners and state versions - only aggregate counts (scope, version, entries, bumps, last reason) - and no "not cached" state exists',
    );
    await expect(page.getByText(/^not cached$/)).toBeVisible();
  });

  test('The read receipt stays with the value, owner, verdict ("computed fresh" or "cross-session hit") and a next action.', async ({
    page,
  }) => {
    await startFarm(page);
    await gridTelemetry(page);
    test.fail(
      true,
      'gap: no zone read can be made from the desk, so no receipt with a value, owner, verdict and next action is rendered',
    );
    await expect(page.getByText(/computed fresh|cross-session hit/)).toBeVisible();
  });

  test('A cross-session hit is held amber with both sessions named until acknowledged; it is never styled as a normal value.', async ({
    page,
  }) => {
    await startFarm(page);
    await gridTelemetry(page);
    test.fail(
      true,
      'gap: MED-1 - there is no cross-session read to produce a hit, and no held amber row naming both sessions; the one real cross-session share is the catalog-scoped equipment view, which the drill cannot yet show',
    );
    await expect(page.getByText(/cross-session hit/i)).toBeVisible();
  });

  test('The hash panel writes "identical"/"different" and names the first differing tick on divergence.', async ({
    page,
  }) => {
    await startFarm(page);
    await gridTelemetry(page);
    test.fail(
      true,
      'gap: there is no hash panel comparing runs by seed, so neither the words nor the first differing tick are shown',
    );
    await expect(page.getByText(/first differing tick/i)).toBeVisible();
  });

  test('At 360 px the session pair stacks without horizontal overflow, and a test asserts a zone mean from A never answers in B.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: the Two-session drill does not exist, so there is no session pair to stack; the API-level isolation is covered by the first test of this spec',
    );
    await expect(office.getByText(/Farm A/)).toBeVisible();
  });
});
