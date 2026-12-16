import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';

/**
 * Closed-period ledger integrity farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Finance desk's Ledger card, the Trial
 * Balance, the Period Close dialog, the Closed badge, and the Integrity desk's
 * period evidence.
 *
 * Analysis (Partially supported): Partially supported - the engine checks every
 * posting is double-entry balanced (`ledger.ts:436-522`), seals a period with
 * a tick watermark (`ledger.ts:150-165`, `:604-652`) and ships `close_period`
 * and `get_balance_sheet` tools (`finance-tax.ts:380-473`), while the dashboard
 * shows a trial balance and a closed badge only in the Integrity desk's Money
 * tab and the Runs verify tab - there is no close dialog, no difference row,
 * no unbalanced or post-close probe, no reversal path, and neither close tool
 * appears in the Guided Farm action catalog.
 *
 * Results (prompt_results/agent-extra-readiness/integrity/closed-period-ledger-integrity):
 * Fails the closed-period half, passes the double-entry half; findings 1 high
 * (LED-01 close_period reopens the ledger), 4 low (LED-02 closed status,
 * LED-03 once-key before the closed check, LED-04 close skips the balance
 * assert, LED-05 no tool-level close test).
 */
const prompt = loadPrompt('extra-prompts/integrity/12-closed-period-ledger-integrity-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every posting shows debits equal credits before it is accepted.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(
      office.getByText(/Trial balance \(\d+ accounts with a balance\)/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no posting shows a debit-versus-credit check before acceptance; the trial balance lists a balance per account with no totals or difference row',
    );
    await expect(office.getByText(/total debits/i)).toBeVisible();
  });

  test('The trial balance is derived from postings the player can inspect.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText(/Newest postings/)).toBeVisible();
    test.fail(
      true,
      'gap: trial-balance rows do not drill down to the postings that make them; the newest postings are listed separately with no link',
    );
    await expect(office.getByText(/drills down/)).toBeVisible();
  });

  test('A closed period refuses later postings.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('open period', { exact: true })).toBeVisible();
    // Results (stage 5, LED-01): close_period does run the sealed closePeriod,
    // but stores the ledger with `closed` reset, so the tool-level close seals
    // nothing even though postLedgerEntry rejects a closed ledger.
    test.fail(
      true,
      'gap: there is no period-close control, so the post-close guard cannot be exercised from the desk; LED-01 records that the only live closer reopens the ledger in the same call',
    );
    await expect(office.getByRole('button', { name: /Close period/ })).toBeVisible();
  });

  test('An unbalanced posting is rejected with both totals.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    test.fail(
      true,
      'gap: no unbalanced-entry probe exists, so there is no rejection naming both totals',
    );
    await expect(office.getByText(/does not balance/)).toBeVisible();
  });

  test('A closed-period status of "unavailable" is never shown as open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('open period', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the period status is a boolean - when it is not published it reads "open period", never "unavailable"',
    );
    await expect(office.getByText(/period status unavailable/)).toBeVisible();
  });

  test('The trial balance\'s difference row is labelled, and it says "balanced" or "out by $X".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(
      office.getByText('Cash on hand', { exact: true }).locator('..'),
    ).toContainText(/reconciled|difference/);
    test.fail(
      true,
      'gap: the trial balance has no difference row; only the cash strip prints a difference, as "reconciled" or "difference $X"',
    );
    await expect(office.getByText(/out by/)).toBeVisible();
  });

  test('The close dialog names the period range, posting count and total before the seal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    test.fail(
      true,
      'gap: the Period Close dialog does not exist, so no range, count or total is previewed before a seal',
    );
    await expect(office.getByRole('button', { name: /Seal/ })).toBeVisible();
  });

  test('A post-close probe shows the refusal with the closed period named, not a silent no-op.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    test.fail(
      true,
      'gap: no post-close probe exists and the refusal wording is not available in the desk',
    );
    await expect(office.getByText(/not accepted after close/)).toBeVisible();
  });

  test('A correction reaches a sealed period only by an explicit reversal in the open period.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    test.fail(
      true,
      'gap: postings have no detail page and no Reverse action, so a correction path cannot be seen',
    );
    await expect(office.getByRole('button', { name: /^Reverse/ })).toBeVisible();
  });

  test('A test would fail if a posting reached a closed period.', async ({
    page,
  }) => {
    await startFarm(page);
    // Results (stages 3 and 8): the double-entry half holds - every accepted
    // posting is balance-asserted and the hub re-checks cash against the
    // ledger cash account on every validated tick.
    const { sessionId } = await createSession(page.request);
    try {
      const posted = await submitTurn(page.request, sessionId, [
        { name: 'end_phase', args: {} },
      ]);
      expect(posted.ok, 'a normal posting commits').toBe(true);
      const detail = await sessionDetail(page.request, sessionId);
      const ledger = (
        detail.context as unknown as {
          desks?: {
            ledger?: { cashAccountCents: number; cashOnHandCents: number };
          };
        }
      )?.desks?.ledger;
      expect(ledger, 'the ledger desk slice is published').toBeDefined();
      expect(
        (ledger?.cashOnHandCents ?? 0) - (ledger?.cashAccountCents ?? 0),
        'cash equals the ledger cash account',
      ).toBe(0);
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
    await expect(drawer.getByText('Batch', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no labelled probe posts into a closed period; the probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate',
    );
    await expect(drawer.getByText(/reached a closed period/)).toBeVisible();
  });
});
