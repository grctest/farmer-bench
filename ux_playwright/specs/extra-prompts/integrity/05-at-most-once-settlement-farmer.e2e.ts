import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import {
  idempotencyConflict,
  noOverflow360,
  plainLanguage,
} from '../../../support/probes.ts';

/**
 * At-most-once settlement farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Ecosystem desk's credit card, the
 * settlement receipt, the Night summary, and the Integrity desk's credit
 * ledger.
 *
 * Analysis (Partially supported): Partially supported - the engine settles an
 * ecosystem credit at most once through a typed marker, a shared ledger
 * once-key and a stable notice id, but the dashboard never shows the marker,
 * the receipt, the Night skip or a dual-path proof to the player.
 *
 * Results (prompt_results/agent-extra-readiness/integrity/at-most-once-settlement):
 * overall Functional for the lens; 8 stages audited - the completion marker is
 * checked before posting on all three payment paths and no double-credit was
 * found; findings 0 medium, 3 low (E-01 marker shape, E-02 status readout,
 * E-03 Night pricing and notice id).
 */
const prompt = loadPrompt('extra-prompts/integrity/05-at-most-once-settlement-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Settling a record and then advancing to Night produces exactly one cash credit and one `other_income` posting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Night settlement', { exact: true })).toBeVisible();
    await expect(
      office.getByText(/Not published as a per-obligation receipt/),
    ).toBeVisible();
    // Results (stages 3 and 7): whichever Night pass reaches the record first
    // posts once; the second sees the marker and only expires it, and cash is
    // re-read from the ledger after each ecosystem posting.
    test.fail(
      true,
      'gap: there is no ecosystem credit card or settle action, and the Night settlement card publishes no per-obligation receipt to count one cash credit and one other_income posting',
    );
    await expect(office.getByText(/paid once seal/)).toBeVisible();
  });

  test('The Night summary states why a settled record was skipped.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Night settlement', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the Night settlement card says per-obligation receipts are not published, so it can never state why a settled record was skipped',
    );
    await expect(office.getByText(/already settled - receipt/)).toBeVisible();
  });

  test('The completion marker is visible on the receipt.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Bankruptcy', { exact: true })).toBeVisible();
    // Results (stage 4): the 'credits settled' marker is the shared guard read
    // by the explicit tool and both Night passes, and it is written in the
    // same state transition as the posting - but no component renders it.
    test.fail(
      true,
      'gap: no settlement receipt exists, so the "credits settled" completion marker is never shown',
    );
    await expect(office.getByText(/completion marker/)).toBeVisible();
  });

  test('A record with no amount shows "unavailable", never a guessed value.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(
      office.getByText(/Not published as a per-obligation receipt/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an unpublished amount reads "Not published" or "not reported", never the word "unavailable"',
    );
    await expect(office.getByText(/amount unavailable/)).toBeVisible();
  });

  test('No raw record id, account code or tool name appears on the credit card; the practice and verified date come first.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no credit card; the ledger prints raw account ids and posting ids in its first layer, and no verified date is shown',
    );
    await expect(office.getByText(/verified date/)).toBeVisible();
  });

  test('The settle preview names the amount, the account in words and the Night skip before commitment, and the receipt shows the marker and posting id after.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Night settlement', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no settle action or preview exists; nothing states the amount, the account in words or "Night will skip this record" before commitment',
    );
    await expect(office.getByText(/Night will skip this record/)).toBeVisible();
  });

  test('Every skipped Night row states "already settled - receipt #..." and never appears as paid.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Night settlement', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the Night summary has no rows at all - the card only notes that per-obligation receipts are not published',
    );
    await expect(office.getByText(/already settled - receipt/)).toBeVisible();
  });

  test('The Night summary works at 360 px without horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Night settlement', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no Night summary table of settled and skipped rows to stack at 360 px',
    );
    await noOverflow360(page, { dialog: true });
    await expect(office.getByText(/skipped rows/)).toBeVisible();
  });

  test('A test names the at-most-once rule: settling then advancing to Night yields exactly one cash credit and one posting.', async ({
    page,
  }) => {
    await startFarm(page);
    // Results (stage 2): the explicit tool resolves the record first and
    // refuses an unknown id with UNKNOWN_RECORD without moving cash.
    const { sessionId } = await createSession(page.request);
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const refused = await submitTurn(page.request, sessionId, [
        {
          name: 'settle_ecosystem_credits',
          args: { recordId: 'ux-no-such-record' },
        },
      ]);
      expect(refused.ok, 'an unknown credit record is refused').toBe(false);
      expect(
        JSON.stringify(refused),
        'the refusal names the unknown record',
      ).toMatch(/UNKNOWN_RECORD/);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refusal moves no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(page.request, sessionId);
    }
    // The engine's once-key half of the rule: a reused call id is refused,
    // never replayed as a second settlement.
    await idempotencyConflict(page);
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
      'gap: no labelled probe names the at-most-once rule; the probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate',
    );
    await expect(drawer.getByText(/exactly one cash credit/)).toBeVisible();
  });
});
