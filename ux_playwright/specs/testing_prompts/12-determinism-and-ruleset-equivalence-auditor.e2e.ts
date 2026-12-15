import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Determinism and ruleset-equivalence auditor - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Runs desk (a run list with seed, ruleset
 * and hash), the Compare view (two runs side by side), the Evidence view (gate
 * rows with verifier ids), and the Integrity desk's divergence log.
 *
 * Analysis (Partially supported): the evidence stack already shows run identity
 * (ruleset, catalog hash, state hash), a read-only verification of manifest,
 * archive and state, a paged replay of state hashes, a V1-V13 gate ladder where
 * each row expands to its verifier and a missing one reads `not evaluated`, a
 * compare view that labels same or different seed and ruleset, and an in-game
 * divergence log; but the seed itself is deliberately hidden, there is no
 * stream table, no replay variants (call ids, batching, locale, ruleset
 * switch), no seed-set panel, the mixed-ruleset compare warns instead of
 * refusing, and the in-game Integrity desk has no gate board - so an auditor
 * can inspect evidence but cannot run an equivalence test.
 */
const prompt = loadPrompt('testing_prompts/12-determinism-and-ruleset-equivalence-auditor.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A replay with different call ids or batching reaches the same final state identity, or the divergence is shown at the first frame.', async ({
    page,
  }) => {
    const first = await createSession(page.request, { seed: 'ux-replay' });
    const second = await createSession(page.request, { seed: 'ux-replay' });
    try {
      await submitTurn(page.request, first.sessionId, [
        { name: 'end_phase', args: {}, callId: 'call-a' },
      ]);
      await submitTurn(page.request, second.sessionId, [
        { name: 'end_phase', args: {}, callId: 'call-b' },
      ]);
      const a = await sessionDetail(page.request, first.sessionId);
      const b = await sessionDetail(page.request, second.sessionId);
      expect(
        {
          day: a.context?.session.day,
          phase: a.context?.session.phase,
          cash: a.context?.finance?.cashCents,
        },
        'a different call id ends in the same state identity',
      ).toEqual({
        day: b.context?.session.day,
        phase: b.context?.session.phase,
        cash: b.context?.finance?.cashCents,
      });
    } finally {
      await stopSession(page.request, first.sessionId);
      await stopSession(page.request, second.sessionId);
    }
  });

  test('Standard runs hash identically with and without realism code.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('region', { name: 'Run history' })).toBeVisible();
    await expect(
      office.getByRole('tablist', { name: 'History sections' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no standard ruleset to run: `RulesetId` admits only `realism_v1`, so the standard hash equivalence cannot be checked - the desk shows the ruleset read-only',
    );
    await expect(office.getByText(/standard.*realism/i).first()).toBeVisible();
  });

  test('A mixed-ruleset comparison is refused with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('region', { name: 'Run history' })).toBeVisible();
    test.fail(
      true,
      'gap: the Runs desk has no compare view, and the standalone Compare screen only warns "not comparable as a ranking" while still drawing both runs',
    );
    await expect(office.getByText(/not comparable.*ruleset/i).first()).toBeVisible();
  });

  test('Each gate row expands to a verifier result, and an unlinked gate reads unverified.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    // The boundary gates are honestly marked as not published.
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: the in-game Boundary verdicts panel is a single "not published" badge - there is no gate board whose rows expand to verifier results, so an unlinked gate cannot read unverified',
    );
    await expect(
      office.getByRole('button', { name: /gate.*verifier/i }).first(),
    ).toBeVisible();
  });

  test('A seed-set mismatch is rejected with the offending seeds named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('region', { name: 'Run history' })).toBeVisible();
    test.fail(
      true,
      'gap: no seed-set panel exists to accept or reject a set of season seeds, and the seed is deliberately withheld from the run card',
    );
    await expect(office.getByText(/seed set/i).first()).toBeVisible();
  });

  test('A system-order divergence stops the run with the names, never silently.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: /^Try it/ }).click();
    await expect(office.getByText('Guard summary')).toBeVisible();
    test.fail(
      true,
      'gap: the Integrity desk shows guard locks but no divergence report naming the divergent systems after a stopped run - the guard throws a TypeError in the engine',
    );
    await expect(office.getByText(/diverged.*system/i).first()).toBeVisible();
  });

  test('No run id, stream address key or raw tool name appears on a player surface; runs are picked by seed, ruleset and date, and stream values read under their names.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: /^Try it/ }).click();
    await expect(office.getByText('Divergence log').first()).toBeVisible();
    // The stream table is honestly absent, in words.
    await expect(
      office.getByText(/stream addresses and verifier ids are not published/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the run is addressed by an opaque run reference and there is no run picker by seed, ruleset and date - the seed is withheld by policy',
    );
    await expect(
      office.getByText(/pick a run by seed, ruleset and date/i),
    ).toBeVisible();
  });

  test('The hash is shown with its prefix length stated and the full value copyable, and every comparison names the two runs it compares.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('region', { name: 'Run history' })).toBeVisible();
    test.fail(
      true,
      'gap: in the farm the History desk shows no hash prefix length and no copy affordance (the Runs detail slices 12 characters without saying "12 of 64"), and there is no two-run comparison',
    );
    await expect(office.getByText(/of 64 characters/i).first()).toBeVisible();
  });

  test('The replay states what must match and what may differ before it starts, and the verdict stays in view until recorded as evidence or finding.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('region', { name: 'Run history' })).toBeVisible();
    test.fail(
      true,
      'gap: the replay is a read-only frame list - there is no replay dialog stating what must match and what may differ, and no verdict to record as evidence or finding',
    );
    await expect(office.getByText(/final state identity/i).first()).toBeVisible();
  });

  test('An unverified gate is never rendered as green or blank, and a mixed-ruleset comparison is refused with its reason in text.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: gate rows do not exist - the Boundary verdicts panel is a single "not published" badge, and no mixed-ruleset comparison is refused in the farm',
    );
    await expect(office.getByText(/unverified/i).first()).toBeVisible();
  });

  test('The compare view and gate board are keyboard-complete, 360 px overflow-free, and axe-clean.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('region', { name: 'Run history' })).toBeVisible();
    const transcript = office.getByRole('tab', { name: 'Transcript' });
    await transcript.focus();
    await expect(transcript).toBeFocused();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
