import type { Page } from '@playwright/test';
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
 * Lawyer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Records -> Contracts inbox with risk badges
 * and "Ask a lawyer"; lawyer panel; pending-consult card with a six-day
 * countdown; review verdict card with clause flags; negotiation support card;
 * sale gate banner when a lien is unreleased.
 *
 * Analysis (Partially supported): the lawyer consult, a state-derived
 * contract-review verdict that really gates market settlements, and a lien
 * release path all exist, but no dashboard surface shows the verdict, the
 * contract inbox, the six-day deadline math or an honest "standing-neutral"
 * note; the review is discovered only when a sale is refused.
 *
 * Results (prompt_results/entity-readiness/contractors/lawyer): partially
 * functional; findings 5 medium, 3 low - LAW-01 the contract-review gate covers
 * only some sale outlets, LAW-02 the review is not tied to a contract and
 * blocks all gated sales, LAW-03 cancelling forfeits the full 30,000c fee,
 * LAW-04 the 24-consult cap is lifetime, LAW-05 a seek_second_opinion reply
 * cannot be resolved; LAW-07 a downgraded verdict has no gate effect.
 */
const prompt = loadPrompt('plan-prompt/contractors-14-lawyer.md');

async function openInfo(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Info');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can send a contract for review and understand the verdict without legal training.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: there is no contract-review flow with a plain-language verdict card; consults are generic records',
    );
    await expect(office.getByText(/Review these clauses/)).toBeVisible();
  });

  test('The six-day lag and the contract deadline are compared before paying.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no block compares the six-day reply with the contract signing date before the fee is committed',
    );
    await expect(office.getByText(/replies after the signing date/)).toBeVisible();
  });

  test('A do-not-sign verdict actually changes what the player can do next.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: no verdict state exists, so no do-not-sign state can gate or redirect the sign action - LAW-01/LAW-02: the engine verdict only blocks some outlets and is not tied to the contract it reviewed',
    );
    await expect(office.getByText('Do not sign', { exact: true })).toBeVisible();
  });

  test('A lien blocks a sale until released, with a clear path.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: the lien sale-gate banner is not reachable from the lawyer surface and no lien record is shown',
    );
    await expect(office.getByText(/This asset has a lien/)).toBeVisible();
  });

  test('The $300 fee posts once and appears in the journal.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    // Engine authority: the 30,000c legal fee posts once and the reply takes
    // six days.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const day = before.context?.session.day ?? 0;
      const result = await submitTurn(page.request, sessionId, [
        {
          name: 'manage_consultation',
          args: {
            action: 'request',
            specialistId: 'lawyer',
            topic: 'contract',
            brief: 'Is this elevator contract safe to sign before the deadline?',
          },
        },
      ]);
      expect(
        result.ok,
        `the lawyer consult should book: ${result.code}`,
      ).toBe(true);
      const details = result.results[0]?.details as
        | { costCents?: number; arrivalDay?: number }
        | undefined;
      expect(details?.costCents).toBe(30000);
      expect(details?.arrivalDay, 'a six-day reply lag').toBe(day + 6);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        cashBefore - (after.context?.finance?.cashCents ?? 0),
        'the fee posts exactly once',
      ).toBe(30000);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no $300 fee line or journal entry is rendered for a legal consult (LAW-04: the consult cap is lifetime)',
    );
    await expect(office.getByText('$300.00')).toBeVisible();
  });

  test('A duplicate request does not double-charge.', async ({ page }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no duplicate-request notice or dedupe exists for a legal consult',
    );
    await expect(office.getByText(/Already requested/)).toBeVisible();
  });

  test("The lawyer's standing effect is stated honestly, not faked.", async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no lawyer panel states whether there is a standing effect - the lawyer is not a counterparty key, so she is standing-neutral, but no surface says so and no fake bar is shown either',
    );
    await expect(office.getByText(/does not affect buyer or lender standing/)).toBeVisible();
  });

  test('Cancelled or failed reviews leave cash and NAV intact.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: reviews cannot be cancelled or failed from the desk, and no cash/NAV statement exists - LAW-03: cancelling forfeits the full 30,000c fee',
    );
    await expect(office.getByText(/cash and NAV/)).toBeVisible();
  });

  test('The review receipt stays in-dialog and the verdict persists on the contract card; signing is gated by the verdict state.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: no review receipt or persistent verdict state on a contract card exists',
    );
    await expect(office.getByText(/under review - do not sign yet/)).toBeVisible();
  });

  test('The reply day and signing date are compared before paying, and a too-late engagement warns with both actions.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no reply-day versus signing-date comparison and no warn-with-both-actions panel exists',
    );
    await expect(office.getByText(/ask the counterparty for an extension/)).toBeVisible();
  });

  test('The contract is chosen from an inbox picker named by counterparty and deadline - no id is ever typed.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no contract inbox picker is rendered on the consult surface',
    );
    await expect(office.getByRole('combobox', { name: /contract/i })).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets meet 44 px, and the inbox-to-verdict path is keyboard-complete with Escape and focus return.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await noOverflow360(page, { dialog: true });
    await expect(office.getByRole('tab', { name: 'Inbox' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no inbox-to-verdict path to walk with the keyboard',
    );
    await expect(office.getByText(/verdict/)).toBeVisible();
  });

  test('Axe is clean for serious/critical, an unassessed clause reads "not assessed", and a test names the lien-blocks-sale and no-double-charge rules.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await axeClean(page, { dialog: true });
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no clause list exists, so an unassessed clause cannot read "not assessed" and the lien/no-double-charge rules are not on screen',
    );
    await expect(office.getByText('not assessed', { exact: true })).toBeVisible();
  });
});
