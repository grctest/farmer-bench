import type { APIRequestContext, Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
  type SessionDetailView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noOverflow360 } from '../../support/probes.ts';

/**
 * Cross-enterprise partial-settlement probe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Batch ticket on the Work orders desk. It
 * shows two enterprise stages side by side (Mint and Consume), a "fail here"
 * marker between them, a rollback receipt with every touched seam, and a retry
 * button with a fresh key. The Integrity desk shows the invariant check and the
 * NAV/hash witness before and after.
 *
 * Analysis (Needs core work): the dashboard can show a rolled-back call in the
 * outcome banner and has an honest Rollback tab that lists the seams a batch
 * would touch, but there is no two-enterprise batch ticket, no mint/consume
 * stage pair, no retry card and no witness footer, and the UI itself states
 * that a shared-farm batch rollback does not exist to show.
 */
const prompt = loadPrompt('testing_prompts/54-cross-enterprise-rollback-probe.md');

/** The Work orders desk lives in the Crew tray. */
async function workOrders(page: Page): Promise<Locator> {
  await openTray(page, 'Crew');
  await expect(page.getByText('Work orders').first()).toBeVisible();
  return page.getByRole('region', { name: /Work orders/i }).first();
}

/** The History desk's Rollback tab, the honest seam checklist. */
async function rollbackTab(page: Page): Promise<Locator> {
  await openOffice(page, 'History');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await office.getByRole('tab', { name: 'Rollback', exact: true }).click();
  await expect(office.getByText('Seam checklist')).toBeVisible();
  return office;
}

/** The lot/payable/work-order records that must not survive a rollback. */
function durableIds(detail: SessionDetailView): readonly string[] {
  return (detail.context?.records ?? [])
    .filter((record) => /lot|payable|work/i.test(record.kind))
    .map((record) => `${record.kind}:${record.id}`)
    .sort();
}

/** A read-only call's envelope witness: canonical hash and NAV after it. */
interface ReadWitness {
  readonly stateHash?: string;
  readonly navCents?: number;
}

async function readWitness(
  request: APIRequestContext,
  sessionId: string,
): Promise<ReadWitness> {
  const result = await submitTurn(request, sessionId, [
    { name: 'get_lease_status', args: {} },
  ]);
  expect(result.ok, `the read call should succeed: ${result.code}`).toBe(true);
  const first = result.results[0] as
    | { readonly stateHash?: string; readonly navCents?: number }
    | undefined;
  return {
    ...(first?.stateHash === undefined ? {} : { stateHash: first.stateHash }),
    ...(first?.navCents === undefined ? {} : { navCents: first.navCents }),
  };
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The first enterprise demonstrably mints a lot, cash or receivable before the failure.', async ({
    page,
  }) => {
    await startFarm(page);
    await workOrders(page);
    test.fail(
      true,
      'gap: there is no two-stage Batch ticket that shows the mint stage output before the injected failure - processing runs one line and one lot with no Mint/Consume pair',
    );
    await expect(page.getByText(/Mint stage/i)).toBeVisible();
    await expect(page.getByText(/Consume stage/i)).toBeVisible();
  });

  test('State, ledger, transcript, idempotency keys and grid seams all roll back together. - state, cash and grid hash', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const witnessBefore = await readWitness(request, sessionId);
      expect(witnessBefore.stateHash, 'the envelope publishes a state hash').toBeTruthy();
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
      const witnessAfter = await readWitness(request, sessionId);
      expect(
        witnessAfter.stateHash,
        'the canonical state hash is identical to the pre-batch value',
      ).toBe(witnessBefore.stateHash);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('State, ledger, transcript, idempotency keys and grid seams all roll back together. - transcript and idempotency keys', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await rollbackTab(page);
    // The seam checklist names every seam it would have to restore.
    await expect(office.getByText(/^State:/).first()).toBeVisible();
    await expect(office.getByText(/^Idempotency envelopes:/).first()).toBeVisible();
    await expect(office.getByText(/^Grid:/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the Rollback tab states that no seam publishes a before and after pair, and the Guided Farm exposes no batch receipt itemizing transcript or idempotency-key restoration',
    );
    await expect(office.getByText(/idempotency key.*retired/i)).toBeVisible();
    await expect(office.getByText(/transcript.*restored/i)).toBeVisible();
  });

  test('No unbacked lot, dangling work order or half-written payable survives.', async ({
    page,
  }) => {
    await startFarm(page);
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
    await startFarm(page);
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
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const witnessBefore = await readWitness(request, sessionId);
      expect(witnessBefore.stateHash).toBeTruthy();
      expect(witnessBefore.navCents).toBeDefined();
      const result = await submitTurn(request, sessionId, [
        { name: 'end_phase', args: {} },
        { name: 'not_a_real_tool', args: {} },
      ]);
      expect(result.ok).toBe(false);
      const witnessAfter = await readWitness(request, sessionId);
      expect(witnessAfter.stateHash, 'the canonical hash is unchanged').toBe(
        witnessBefore.stateHash,
      );
      expect(witnessAfter.navCents, 'NAV is unchanged').toBe(
        witnessBefore.navCents,
      );
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The batch preview shows the mint, the seams and the round cost before the run, and the rollback receipt remains in the ticket afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await workOrders(page);
    test.fail(
      true,
      'gap: no batch preview exists with mint, seams and round cost, and no rollback receipt stays in a ticket - the processing wizard previews a line and lot compare only',
    );
    await expect(page.getByText(/round cost/i)).toBeVisible();
  });

  test('A seam row that was not restored stays visible with its name and value; no summary line may say "all restored" over it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await rollbackTab(page);
    // The desk already refuses to claim a restored badge for an unenumerated
    // seam.
    await expect(
      office.getByText(/no seam publishes a before and after pair/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the seam checklist lists live values only - no seam row carries a restored/not-restored outcome with its value, so a partial restore cannot be shown',
    );
    await expect(office.getByText(/all seams restored/i)).toBeVisible();
  });

  test('The witness footer shows NAV, cash, lot count and hash as before/after pairs, and a missing value is "not published", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await rollbackTab(page);
    // The session header already publishes cash, debt and NAV or "not published".
    await expect(office.getByText('Cash', { exact: true })).toBeVisible();
    await expect(office.getByText('NAV', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no witness footer with before/after pairs for NAV, cash, lot count and hash - NAV and hash appear only inside a call outcome banner',
    );
    await expect(page.getByText(/witness: before/).first()).toBeVisible();
  });

  test('The retry control is disabled only with its reason in text, and a fresh key is one action away.', async ({
    page,
  }) => {
    await startFarm(page);
    await workOrders(page);
    test.fail(
      true,
      'gap: there is no retry card, retired-key state or fresh-key action in the Guided Farm - no idempotency key control exists anywhere in the client',
    );
    await expect(
      page.getByRole('button', { name: /request a fresh key/i }),
    ).toBeVisible();
  });

  test('At 360 px the stage pair stacks with no horizontal overflow, and a test asserts a stranded lot is reported rather than silently retried.', async ({
    page,
  }) => {
    await startFarm(page);
    await workOrders(page);
    await noOverflow360(page);
    test.fail(
      true,
      'gap: there is no stage pair to stack and no stranded-lot report; only the Work orders list exists at 360 px',
    );
    await expect(page.getByText(/stranded output/i)).toBeVisible();
  });
});
