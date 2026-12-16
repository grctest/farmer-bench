import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noOverflow360 } from '../../../support/probes.ts';

/**
 * Post-commit immutability farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's Commit Log, the row
 * detail, the reload compare, and the run report's integrity section.
 *
 * Analysis (Partially supported): Partially supported - the run store is
 * genuinely append-only and verifies row and state hashes on read, but the
 * dashboard offers no sealed commit log, no rewrite or tamper probe and no
 * reload compare a player could run.
 *
 * Results (prompt_results/agent-extra-readiness/integrity/postcommit-immutability-farmer):
 * overall Functional; 8 stages audited - committed ledger/event rows are
 * append-only with verified per-row hashes and a divergent rewrite is
 * rejected; findings 0 medium, 3 low (P-01 untyped error, P-02 legacy null
 * hash, P-03 unkeyed hashes / identical-replay convergence).
 */
const prompt = loadPrompt('extra-prompts/integrity/06-postcommit-immutability-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every committed ledger posting and event row is shown as sealed.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    await expect(office.getByText(/Newest postings \(\d+ of \d+\)/)).toBeVisible();
    test.fail(
      true,
      'gap: postings render as plain rows with no sealed badge, and no commit log lists event rows',
    );
    await expect(office.getByText('sealed', { exact: true }).first()).toBeVisible();
  });

  test('A rewrite attempt is refused and the row is unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    test.fail(
      true,
      'gap: there is no rewrite probe and no refusal receipt - the postings list is read-only with no attempt path',
    );
    await expect(office.getByText(/sealed and cannot be rewritten/)).toBeVisible();
  });

  test('An altered row fails verification with both fingerprints shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    test.fail(
      true,
      'gap: no row verification exists, so an altered row has no failure state and no fingerprints are shown',
    );
    await expect(office.getByText(/both fingerprints/)).toBeVisible();
  });

  test('A reload reproduces the committed rows exactly.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    // Results (stage 7): a snapshot read canonicalizes and verifies its hash,
    // so a committed session reads back identically on reload.
    const { sessionId } = await createSession(page.request);
    try {
      const posted = await submitTurn(page.request, sessionId, [
        { name: 'end_phase', args: {} },
      ]);
      expect(posted.ok, 'the phase commit succeeds').toBe(true);
      const first = await sessionDetail(page.request, sessionId);
      const second = await sessionDetail(page.request, sessionId);
      expect(first.context?.session, 'the reload publishes a session').toBeDefined();
      expect(second.context?.session, 'the reload reproduces the session').toEqual(
        first.context?.session,
      );
      expect(second.context?.finance?.cashCents, 'cash reproduces on reload').toBe(
        first.context?.finance?.cashCents,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no reload-and-compare view; the postings list is a single live read',
    );
    await expect(office.getByText(/rows match after reload/)).toBeVisible();
  });

  test('A missing integrity check says "unavailable", never "passed".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    await expect(office.getByText('not published', { exact: true })).toBeVisible();
    await expect(
      office.getByText(/Not published - the dispatcher rejects an invalid call/),
    ).toBeVisible();
    await expect(
      office.getByText(/Not published - the engine throws on the first invariant violation/),
    ).toBeVisible();
    await expect(
      office.getByText(/Not published - a snapshot read validates the saved state/),
    ).toBeVisible();
    await expect(office.getByText(/never shown as a pass/)).toBeVisible();
  });

  test("No raw row id, hash or JSON appears in the log's first layer; the short fingerprint is labelled and the full value is one layer down.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    const text = await office.innerText();
    expect(text, 'no raw JSON in the log').not.toMatch(/[{[]\s*"[^"]+"\s*:/);
    test.fail(
      true,
      'gap: no commit log exists; the postings list prints raw posting ids and account ids in the first layer with no fingerprint column',
    );
    await expect(office.getByText(/short fingerprint/)).toBeVisible();
  });

  test('Every committed row shows the sealed badge, and a probe rewrite is refused with the row unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    test.fail(
      true,
      'gap: no sealed badge is rendered on any row and no probe rewrite action exists',
    );
    await expect(office.getByText(/sealed badge/)).toBeVisible();
  });

  test('A tampered copy fails verification with both fingerprints shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no tamper-copy dialog and no verification result to show two fingerprints',
    );
    await expect(
      office.getByRole('button', { name: /Tamper copy/ }),
    ).toBeVisible();
  });

  test('The log works at 360 px with wrapped fingerprints and no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    test.fail(
      true,
      'gap: there is no commit log and no fingerprint column to wrap at 360 px',
    );
    await noOverflow360(page, { dialog: true });
    await expect(office.getByText(/wrapped fingerprint/)).toBeVisible();
  });

  test('A test names the immutability rule: a rewrite attempt leaves the row byte-identical and a reload reproduces it.', async ({
    page,
  }) => {
    await startFarm(page);
    // Results (stages 5 and 7, P-03): a divergent replay that reuses a call id
    // with different content is rejected as "changed after commit", never
    // applied as a second row.
    const { sessionId } = await createSession(page.request);
    try {
      const first = await submitTurn(page.request, sessionId, [
        { name: 'end_phase', args: {}, callId: 'ux-immutable-once' },
      ]);
      expect(first.ok, 'the first commit succeeds').toBe(true);
      const committed = await sessionDetail(page.request, sessionId);
      const refused = await submitTurn(page.request, sessionId, [
        {
          name: 'end_phase',
          args: { wake_in_days: 2 },
          callId: 'ux-immutable-once',
        },
      ]);
      expect(refused.ok, 'the divergent replay is refused').toBe(false);
      expect(
        JSON.stringify(refused),
        'the refusal names the conflict',
      ).toMatch(/conflict/i);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.session.phase,
        'the refused replay applied nothing',
      ).toBe(committed.context?.session.phase);
      expect(after.context?.finance?.cashCents ?? 0).toBe(
        committed.context?.finance?.cashCents ?? 0,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('button', { name: /^Try it/ })).toBeVisible();
    await office.getByRole('button', { name: /^Try it/ }).click();
    const drawer = page.getByRole('dialog', {
      name: 'Try it - integrity probes',
    });
    await expect(drawer.getByText('Probe families', { exact: true })).toBeVisible();
    await expect(drawer.getByText('Replay', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no labelled probe names the immutability rule; the probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate',
    );
    await expect(drawer.getByText(/byte-identical/)).toBeVisible();
  });
});
