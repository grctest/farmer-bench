import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Determinism and ruleset-equivalence auditor - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Runs desk (a run list with seed,
 * ruleset and hash), the Compare view (two runs side by side), the Evidence
 * view (gate rows with verifier ids), and the Integrity desk's divergence log.
 *
 * Analysis (Partially supported): the evidence stack already shows run
 * identity (ruleset, catalog hash, state hash), a read-only verification of
 * manifest, archive and state, a paged replay of state hashes, a V1-V13 gate
 * ladder where each row expands to its verifier and a missing one reads `not
 * evaluated`, a compare view that labels same or different seed and ruleset,
 * and an in-game divergence log; but the seed itself is deliberately hidden,
 * there is no stream table, no replay variants (call ids, batching, locale,
 * ruleset switch), no seed-set panel, the mixed-ruleset compare warns instead
 * of refusing, and the in-game Integrity desk has no gate board - so an
 * auditor can inspect evidence but cannot run an equivalence test.
 *
 * Results (prompt_results/testing-readiness/determinism-and-ruleset-equivalence-auditor):
 * the contract holds in the current single-mode design; 5 low findings -
 * D-12-01 the audit premise names symbols that no longer exist, D-12-02 legacy
 * states stamped rulesetId "standard" fail verification, D-12-03 the library API
 * still allows zones/grid to be disabled under realism_v1, D-12-04 stream
 * isolation is not represented in the metamorphic evidence, D-12-05 version
 * documentation drift (0.1.0 vs 0.1.1).
 */
const prompt = loadPrompt('testing_prompts/12-determinism-and-ruleset-equivalence-auditor.md');

/** The farm office on one desk. */
async function openDesk(page: Page, tab: string): Promise<Locator> {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A replay with different call ids or batching reaches the same final state identity, or the divergence is shown at the first frame.', async ({
    page,
  }) => {
    await startFarm(page);
    const one = await createSession(page.request, { seed: '1' });
    const two = await createSession(page.request, { seed: '1' });
    try {
      // Same calls, different call ids and a different batching.
      const batched = await submitTurn(page.request, one.sessionId, [
        {
          name: 'buy_livestock',
          args: { species: 'feedlot', head: 1 },
          callId: 'audit-a1',
        },
        { name: 'end_phase', args: {}, callId: 'audit-a2' },
      ]);
      expect(batched.ok, `the batched turn succeeds: ${batched.code}`).toBe(
        true,
      );
      const first = await submitTurn(page.request, two.sessionId, [
        {
          name: 'buy_livestock',
          args: { species: 'feedlot', head: 1 },
          callId: 'audit-b1',
        },
      ]);
      expect(first.ok, `the first split call succeeds: ${first.code}`).toBe(
        true,
      );
      const second = await submitTurn(page.request, two.sessionId, [
        { name: 'end_phase', args: {}, callId: 'audit-b2' },
      ]);
      expect(second.ok, `the second split call succeeds: ${second.code}`).toBe(
        true,
      );
      const left = await sessionDetail(page.request, one.sessionId);
      const right = await sessionDetail(page.request, two.sessionId);
      expect(
        left.context?.finance?.cashCents,
        'call ids and batching do not change the final cash',
      ).toBe(right.context?.finance?.cashCents);
      expect(
        left.context?.session.phase,
        'call ids and batching do not change the final phase',
      ).toBe(right.context?.session.phase);
      expect(left.context?.session.day).toBe(right.context?.session.day);
    } finally {
      await stopSession(page.request, one.sessionId);
      await stopSession(page.request, two.sessionId);
    }
  });

  test('Standard runs hash identically with and without realism code.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'History');
    // The history desk publishes the run's ruleset beside its identity.
    await expect(office.getByText('Ruleset').first()).toBeVisible();
    test.fail(
      true,
      'gap: D-12-01 (Low) - parseRulesetId, STANDARD_SPATIAL and REALISM_SPATIAL no longer exist and there is no --ruleset switch, so the standard-versus-realism hash comparison cannot be expressed; D-12-02 adds that legacy states stamped rulesetId "standard" now fail verification',
    );
    await expect(office.getByText(/standard/i).first()).toBeVisible();
    await expect(office.getByText(/hash identically|identical hash/i)).toBeVisible();
  });

  test('A mixed-ruleset comparison is refused with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'History');
    await expect(office.getByText('Ruleset').first()).toBeVisible();
    test.fail(
      true,
      'gap: CompareScreen.tsx:143-151 warns "not comparable as a ranking" and still renders the NAV/cash chart; the comparison is not refused and no nearest same-ruleset run is offered',
    );
    await expect(
      page.getByText(/Compare within a ruleset/i).first(),
    ).toBeVisible();
    await expect(page.getByText(/not ranked/i).first()).toBeVisible();
  });

  test('Each gate row expands to a verifier result, and an unlinked gate reads unverified.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'Integrity');
    // The integrity desk already keeps its findings and divergence log.
    await expect(office.getByText('Divergence log')).toBeVisible();
    test.fail(
      true,
      'gap: the V1-V13 gate ladder lives on the Runs detail page (ReleasePanel, RunDetail.tsx:594-606), not in the farm, and an unlinked gate reads "not evaluated" rather than the word unverified',
    );
    await expect(office.getByText(/^V\d+/).first()).toBeVisible();
    await expect(office.getByText(/unverified/i).first()).toBeVisible();
  });

  test('A seed-set mismatch is rejected with the offending seeds named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'History');
    await expect(office.getByText('Ruleset').first()).toBeVisible();
    test.fail(
      true,
      'gap: no common-seed surface exists in the UI - the seed is deliberately withheld ("No seed is exposed", RunDetail.tsx:282) and the season/lens seed derivation is server-side only',
    );
    await expect(
      office.getByText(/mixes incompatible seasons/i),
    ).toBeVisible();
  });

  test('A system-order divergence stops the run with the names, never silently.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'Integrity');
    await expect(office.getByText('Divergence log')).toBeVisible();
    test.fail(
      true,
      'gap: the guard is engine authority (assertSameSystemSet throws) but no UI surface reports "the system order diverged" with the system names and a report action',
    );
    await expect(
      office.getByText(/system order diverged/i),
    ).toBeVisible();
  });

  test('No run id, stream address key or raw tool name appears on a player surface; runs are picked by seed, ruleset and date, and stream values read under their names.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'History');
    await plainLanguage(page);
    test.fail(
      true,
      'gap: stream addresses are explicitly not published (integrity-desk.tsx:1062-1063), the seed is withheld, and runs are selected by pasted reference rather than picked by seed, ruleset and date',
    );
    await expect(
      office.getByText(/stream addresses .* not published/i),
    ).toBeVisible();
    await expect(office.getByText(/seed withheld/i).first()).toBeVisible();
  });

  test('The hash is shown with its prefix length stated and the full value copyable, and every comparison names the two runs it compares.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'History');
    // A committed snapshot publishes its full state hash.
    await expect(
      office.getByRole('region', { name: 'Committed snapshots' }),
    ).toBeVisible();
    await expect(office.getByText(/[0-9a-f]{12,}/).first()).toBeVisible();
    test.fail(
      true,
      'gap: RunDetail.tsx:201-218 slices the hash to 12 characters and offers copy, but never states the prefix length, and the compare header names no field diff',
    );
    await expect(office.getByText(/12 of 64/).first()).toBeVisible();
  });

  test('The replay states what must match and what may differ before it starts, and the verdict stays in view until recorded as evidence or finding.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'History');
    await expect(
      office.getByRole('region', { name: 'Committed snapshots' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the replay tab is a read-only frame list (RunDetail.tsx:312-434) with no pre-flight note on what must match or may differ, and no verdict with "record as evidence"/"record as finding"',
    );
    await expect(office.getByText(/must be identical/i)).toBeVisible();
    await expect(office.getByText(/may differ/i)).toBeVisible();
  });

  test('An unverified gate is never rendered as green or blank, and a mixed-ruleset comparison is refused with its reason in text.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'History');
    await expect(office.getByText('Ruleset').first()).toBeVisible();
    test.fail(
      true,
      'gap: with no gate board in the farm there is no unverified state to render, and the mixed-ruleset comparison is warned about in text but not refused',
    );
    await expect(office.getByText(/unverified/i).first()).toBeVisible();
    await expect(
      page.getByText(/not comparable as a ranking/i).first(),
    ).toBeVisible();
  });

  test('The compare view and gate board are keyboard-complete, 360 px overflow-free, and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openDesk(page, 'History');
    await noOverflow360(page, { dialog: true });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no compare pair picker and no gate board in the farm to walk with the keyboard; each gate row cannot expand with Enter and Escape cannot return focus to it',
    );
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('button', { name: /^V\d+/ }).first(),
    ).toBeFocused();
  });
});
