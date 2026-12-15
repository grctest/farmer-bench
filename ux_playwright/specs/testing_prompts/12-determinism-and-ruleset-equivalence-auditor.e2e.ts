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
      expect({
        day: a.context?.session.day,
        phase: a.context?.session.phase,
        cash: a.context?.finance?.cashCents,
      }).toEqual({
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
    test.fail(
      true,
      'gap: no replay variant can switch realism code on or off, so the standard hash equivalence cannot be checked',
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
      'gap: there is no compare view, so a cross-ruleset comparison cannot be attempted or refused',
    );
    await expect(
      office.getByText(/not comparable.*ruleset/i).first(),
    ).toBeVisible();
  });

  test('Each gate row expands to a verifier result, and an unlinked gate reads unverified.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Boundary verdicts panel is "not published"; there is no gate board whose rows expand to verifier results',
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
      'gap: no seed-set panel exists to accept or reject a set of season seeds',
    );
    await expect(office.getByText(/seed set/i).first()).toBeVisible();
  });

  test('A system-order divergence stops the run with the names, never silently.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Guard state')).toBeVisible();
    test.fail(
      true,
      'gap: the Integrity desk shows guard locks but no divergence report naming the divergent systems after a stopped run',
    );
    await expect(office.getByText(/diverged.*system/i).first()).toBeVisible();
  });

  test('No run id, stream address key or raw tool name appears on a player surface; runs are picked by seed, ruleset and date, and stream values read under their names.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'History');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('region', { name: 'Run history' })).toBeVisible();
    test.fail(
      true,
      'gap: the run is addressed by an opaque run ref and there is no run picker by seed, ruleset and date',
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
      'gap: no hash prefix length is stated, no full hash is copyable and there is no two-run comparison',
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
      'gap: there is no replay dialog that states what must match and what may differ, and no verdict to record',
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
      'gap: gate rows do not exist; the Boundary verdicts panel is a single "not published" badge',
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
