import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  advanceSession,
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  type SessionDetailView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Cross-session cache-isolation probe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Two-session drill on the Integrity desk.
 * It shows Farm A and Farm B side by side with their seeds, a shared strip
 * map, and a cache inspector listing each cached key, the session it belongs
 * to and its state version. A "prime in A, read in B" control makes the leak
 * attempt explicit.
 */
const prompt = loadPrompt('testing_prompts/59-cross-session-cache-isolation-probe.md');

interface SpatialSlice {
  readonly worldScope?: string;
  readonly cacheVersion?: number;
  readonly liveChecksum?: string;
}

function spatialOf(detail: SessionDetailView): SpatialSlice | undefined {
  return (detail.context as unknown as { spatial?: SpatialSlice }).spatial;
}

/** The Integrity desk is where the two-session drill would live. */
async function openIntegrity(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Integrity');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Boundary verdicts')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("A zone mean from one grid world never answers for another world's strips.", async ({
    page,
  }) => {
    test.slow();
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
      await advanceSession(request, first.sessionId, 'day');
      const oneAfter = spatialOf(await sessionDetail(request, first.sessionId));
      const twoAfter = spatialOf(await sessionDetail(request, second.sessionId));
      expect(
        oneAfter?.liveChecksum,
        'the primed world changed',
      ).not.toBe(one?.liveChecksum);
      expect(
        twoAfter?.liveChecksum,
        'the other world never answers with the primed value',
      ).toBe(two?.liveChecksum);
    } finally {
      await stopSession(request, first.sessionId);
      await stopSession(request, second.sessionId);
    }
  });

  test('A mutated chunk invalidates its rollup in the same session.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: the Integrity desk has no rollup status rows, so a chunk edit cannot be shown to invalidate its cached zone mean',
    );
    await expect(office.getByText(/rollup invalidated/i)).toBeVisible();
  });

  test('Catalog and tool-schema memoization is immutable or keyed per session.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: the registry and dispatcher caches are not surfaced, so their per-session keying cannot be inspected',
    );
    await expect(office.getByText(/registry entry/i)).toBeVisible();
  });

  test('Two runs with the same seed produce identical state hashes.', async ({
    page,
  }) => {
    const request = page.request;
    const first = await createSession(request, { seed: '1' });
    const second = await createSession(request, { seed: '1' });
    try {
      const one = spatialOf(await sessionDetail(request, first.sessionId));
      const two = spatialOf(await sessionDetail(request, second.sessionId));
      expect(
        two?.liveChecksum,
        'same seed, same state hash',
      ).toBe(one?.liveChecksum);
    } finally {
      await stopSession(request, first.sessionId);
      await stopSession(request, second.sessionId);
    }
  });

  test('Changing a seed changes only the seeded streams, with no stale cached value.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no stream list or cache inspector shows which streams a seed changed, so "only the seeded streams" cannot be verified from the UI',
    );
    await expect(office.getByText(/seeded stream/i)).toBeVisible();
  });

  test('Every cached value names its owning session and state version in text, and an absent entry reads "not cached", never zero.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: there is no cache inspector listing keys, owners and state versions, and no "not cached" state',
    );
    await expect(office.getByText(/^not cached$/)).toBeVisible();
  });

  test('The read receipt stays with the value, owner, verdict ("computed fresh" or "cross-session hit") and a next action.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: no zone read can be made from the desk, so no receipt with a value, owner, verdict and next action is rendered',
    );
    await expect(office.getByText(/computed fresh|cross-session hit/)).toBeVisible();
  });

  test('A cross-session hit is held amber with both sessions named until acknowledged; it is never styled as a normal value.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: there is no cross-session read to produce a hit, and no held amber row naming both sessions',
    );
    await expect(office.getByText(/cross-session hit/i)).toBeVisible();
  });

  test('The hash panel writes "identical"/"different" and names the first differing tick on divergence.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: there is no hash panel comparing runs by seed, so neither the words nor the first differing tick are shown',
    );
    await expect(office.getByText(/first differing tick/i)).toBeVisible();
  });

  test('At 360 px the session pair stacks without horizontal overflow, and a test asserts a zone mean from A never answers in B.', async ({
    page,
  }) => {
    const office = await openIntegrity(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    test.fail(
      true,
      'gap: the Two-session drill does not exist, so there is no session pair to stack; the API-level isolation is covered by the first test of this spec',
    );
    await expect(office.getByText(/Farm A/)).toBeVisible();
  });
});
