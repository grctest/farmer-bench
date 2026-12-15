import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
  type SessionDetailView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Cross-enterprise partial-settlement probe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Batch ticket on the Work orders desk. It
 * shows two enterprise stages side by side (Mint and Consume), a "fail here"
 * marker between them, a rollback receipt with every touched seam, and a retry
 * button with a fresh key. The Integrity desk shows the invariant check and
 * the NAV/hash witness before and after.
 */
const prompt = loadPrompt('testing_prompts/54-cross-enterprise-rollback-probe.md');

/** The Work orders desk lives in the Crew tray. */
async function openCrew(page: Page) {
  await startFarm(page);
  await openTray(page, 'Crew');
  await expect(page.getByText('Work orders').first()).toBeVisible();
}

interface SpatialSlice {
  readonly liveChecksum?: string;
}

function spatialOf(detail: SessionDetailView): SpatialSlice | undefined {
  return (detail.context as unknown as { spatial?: SpatialSlice }).spatial;
}

/** The lot/payable/work-order records that must not survive a rollback. */
function durableIds(detail: SessionDetailView): readonly string[] {
  return (detail.context?.records ?? [])
    .filter((record) => /lot|payable|work/i.test(record.kind))
    .map((record) => `${record.kind}:${record.id}`)
    .sort();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The first enterprise demonstrably mints a lot, cash or receivable before the failure.', async ({
    page,
  }) => {
    await openCrew(page);
    test.fail(
      true,
      'gap: there is no two-stage Batch ticket that shows the mint stage output before the injected failure',
    );
    await expect(page.getByText(/Mint stage/i)).toBeVisible();
    await expect(page.getByText(/Consume stage/i)).toBeVisible();
  });

  test('State, ledger, transcript, idempotency keys and grid seams all roll back together. - state, cash and grid hash', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const result = await submitTurn(request, sessionId, [
        { name: 'end_phase', args: {} },
        { name: 'not_a_real_tool', args: {} },
      ]);
      expect(result.ok, 'a batch with one bad call is not ok').toBe(false);
      expect(
        result.results.some((entry) => entry.rolledBack === true),
        'the receipt says the earlier calls were rolled back',
      ).toBe(true);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents,
        'cash is unchanged',
      ).toBe(before.context?.finance?.cashCents);
      expect(
        after.context?.session.phase,
        'the phase did not advance',
      ).toBe(before.context?.session.phase);
      expect(
        spatialOf(after)?.liveChecksum,
        'the grid/state hash is identical to the pre-batch value',
      ).toBe(spatialOf(before)?.liveChecksum);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('State, ledger, transcript, idempotency keys and grid seams all roll back together. - transcript and idempotency keys', async ({
    page,
  }) => {
    await openCrew(page);
    test.fail(
      true,
      'gap: the rollback receipt itemizes no transcript or idempotency-key restoration, and the Guided Farm exposes no batch receipt at all',
    );
    await expect(page.getByText(/idempotency key.*retired/i)).toBeVisible();
  });

  test('No unbacked lot, dangling work order or half-written payable survives.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const result = await submitTurn(request, sessionId, [
        { name: 'end_phase', args: {} },
        { name: 'not_a_real_tool', args: {} },
      ]);
      expect(result.ok).toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        durableIds(after),
        'no lot, payable or work order survived the rolled-back batch',
      ).toEqual(durableIds(before));
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('A retry with a fresh key completes once or rejects with a specific code.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const first = await submitTurn(request, sessionId, [
        { name: 'end_phase', args: {}, callId: 'ux-54-a' },
      ]);
      expect(first.ok).toBe(true);
      const reused = await submitTurn(request, sessionId, [
        {
          name: 'end_phase',
          args: { wake_in_days: 2 },
          callId: 'ux-54-a',
        },
      ]);
      expect(
        reused.ok,
        'a reused key with different arguments is refused',
      ).toBe(false);
      expect(JSON.stringify(reused), 'the refusal names the conflict').toMatch(
        /conflict/i,
      );
      const fresh = await submitTurn(request, sessionId, [
        { name: 'end_phase', args: {}, callId: 'ux-54-b' },
      ]);
      expect(
        fresh.ok,
        `a retry with a fresh key completes once: ${fresh.code}`,
      ).toBe(true);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('NAV and the canonical hash are identical to the pre-batch values.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const navBefore = (
        before.context?.session as unknown as { navCents?: number } | undefined
      )?.navCents;
      const result = await submitTurn(request, sessionId, [
        { name: 'end_phase', args: {} },
        { name: 'not_a_real_tool', args: {} },
      ]);
      expect(result.ok).toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(spatialOf(after)?.liveChecksum).toBe(
        spatialOf(before)?.liveChecksum,
      );
      const navAfter = (
        after.context?.session as unknown as { navCents?: number } | undefined
      )?.navCents;
      if (navBefore !== undefined) {
        expect(navAfter, 'NAV is unchanged').toBe(navBefore);
      }
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The batch preview shows the mint, the seams and the round cost before the run, and the rollback receipt remains in the ticket afterwards.', async ({
    page,
  }) => {
    await openCrew(page);
    test.fail(
      true,
      'gap: no batch preview exists with mint, seams and round cost, and no rollback receipt stays in a ticket',
    );
    await expect(page.getByText(/round cost/i)).toBeVisible();
  });

  test('A seam row that was not restored stays visible with its name and value; no summary line may say "all restored" over it.', async ({
    page,
  }) => {
    await openCrew(page);
    test.fail(
      true,
      'gap: the Work orders desk has no seam checklist; the History Rollback tab lists seam names but is not tied to a batch and publishes no restored values',
    );
    await expect(page.getByText(/all seams restored/i)).toBeVisible();
  });

  test('The witness footer shows NAV, cash, lot count and hash as before/after pairs, and a missing value is "not published", never zero.', async ({
    page,
  }) => {
    await openCrew(page);
    test.fail(
      true,
      'gap: there is no witness footer with before/after pairs for NAV, cash, lot count and hash',
    );
    await expect(page.getByText(/witness: before/).first()).toBeVisible();
  });

  test('The retry control is disabled only with its reason in text, and a fresh key is one action away.', async ({
    page,
  }) => {
    await openCrew(page);
    test.fail(
      true,
      'gap: there is no retry card, retired-key state or fresh-key action in the Guided Farm',
    );
    await expect(
      page.getByRole('button', { name: /request a fresh key/i }),
    ).toBeVisible();
  });

  test('At 360 px the stage pair stacks with no horizontal overflow, and a test asserts a stranded lot is reported rather than silently retried.', async ({
    page,
  }) => {
    await openCrew(page);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(page.getByText('Work orders').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no stage pair to stack and no stranded-lot report; only the Work orders list exists at 360 px',
    );
    await expect(page.getByText(/stranded output/i)).toBeVisible();
  });
});
