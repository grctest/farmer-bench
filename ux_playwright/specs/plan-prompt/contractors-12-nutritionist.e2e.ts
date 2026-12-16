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
 * Nutritionist - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Herd nutrition card with ration, FCR,
 * mineral balance and a copper-risk gauge; "Ask a nutritionist" verb; consult
 * composer; reply card with a conflict ribbon; ration change preview; feed
 * inventory link.
 *
 * Analysis (Partially supported): the ration card, mineral/copper readout, the
 * copper-risk dry run and the copper-gated advice application are real, but
 * there is no nutritionist entry point, no ration before/after preview and no
 * FCR trend for a living herd; applying the advice is a raw tool action that
 * picks the herd for the player.
 *
 * Results (prompt_results/entity-readiness/contractors/nutritionist):
 * partially functional; findings 5 medium, 3 low - NUT-01 apply_advice ignores
 * the advised herd and rations the first dairy cow/first herd, NUT-02 the ration
 * can draw species-inappropriate feed lots, NUT-03 copper risk is assessed at
 * 1 kg while up to 8 kg per lot is consumed, NUT-04 the 24-consult cap is
 * lifetime and cancelling forfeits the 12,000c fee.
 */
const prompt = loadPrompt('plan-prompt/contractors-12-nutritionist.md');

async function openInfo(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Info');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can consult, preview a ration change and apply or reject it with a recorded reason.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: no ration preview or apply/reject-with-reason flow is rendered; the consult inbox is read-only',
    );
    await expect(office.getByRole('button', { name: 'Apply ration' })).toBeVisible();
  });

  test('Advice alone never changes FCR, feed or herd state.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice reads')).toBeVisible();
    test.fail(
      true,
      'gap: no advice-only banner states that FCR, feed and herd state are unchanged by a reply',
    );
    await expect(office.getByText(/advice only/i)).toBeVisible();
  });

  test('The conflict of interest is visible before a product recommendation is accepted.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: the "sells feed" conflict ribbon is only rendered on an existing reply card and never before an accept step; applying conflicted advice is refused until a second opinion clears it, but nothing warns before booking',
    );
    await expect(office.getByText(/sells feed/i)).toBeVisible();
  });

  test('An unsafe copper ration is blocked with the numbers, regardless of the advice.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: there is no ration sheet or copper gate in the consult flow, so an unsafe level cannot be blocked with numbers - NUT-03: the gate assesses copper at a fixed 1 kg while the application can consume up to 8 kg per lot',
    );
    await expect(office.getByText(/exceed the safe copper level/)).toBeVisible();
  });

  test('Feed cost and inventory update exactly once after applying.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    // Engine authority: the nutrition consult posts its exact 12,000c fee once
    // and carries the two-day reply lag.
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
            specialistId: 'nutritionist',
            topic: 'nutrition',
            brief: 'Dairy ration is short on protein and the cows are losing condition.',
          },
        },
      ]);
      expect(
        result.ok,
        `the nutrition consult should book: ${result.code}`,
      ).toBe(true);
      const details = result.results[0]?.details as
        | { costCents?: number; arrivalDay?: number }
        | undefined;
      expect(details?.costCents).toBe(12000);
      expect(details?.arrivalDay, 'a two-day reply lag').toBe(day + 2);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        cashBefore - (after.context?.finance?.cashCents ?? 0),
        'the fee posts exactly once',
      ).toBe(12000);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no ration application exists, so no feed cost or inventory delta can be inspected (NUT-01: apply_advice ignores the advised herd)',
    );
    await expect(office.getByText(/feed cost delta/i)).toBeVisible();
  });

  test('The pending consult, due day and reply notice are inspectable.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: no pending consult tracker or reply-ready notice is rendered on the desk',
    );
    await expect(office.getByText(/reply ready/i)).toBeVisible();
  });

  test('Budget and out-of-scope rejections charge nothing.', async ({ page }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no rejection copy states a zero charge for an exhausted budget or an out-of-scope brief',
    );
    await expect(office.getByText(/Try the vet for disease/)).toBeVisible();
  });

  test('Cancellation shows standing and fee consequences first.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: consults cannot be cancelled from the desk and no standing/fee consequence preview exists - NUT-04: cancelling a nutritionist consult forfeits the full 12,000c (only accountant and union rep refund)',
    );
    await expect(office.getByText(/Cancel consult/)).toBeVisible();
  });

  test('The consult and the ration application each end in an in-dialog receipt, and the fee alone changes no herd or feed state.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: neither the consult receipt nor the ration receipt exists, and the fee-only no-change statement is absent',
    );
    await expect(office.getByText(/no herd or feed state changed/i)).toBeVisible();
  });

  test('Ration amounts are bounded by feed stock and unit-labelled in kg, and the copper level is computed and shown before Apply.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no ration editor with kg-bounded ingredient rows and a computed copper level is rendered',
    );
    await expect(office.getByText(/Copper \d/)).toBeVisible();
  });

  test('An unsafe copper plan is blocked with the limit and excess, even when the reply recommends it.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: there is no copper block with a safe limit and excess amount on the consult surface',
    );
    await expect(office.getByText(/Toxic above/)).toBeVisible();
  });

  test('An unavailable FCR or copper value reads "not available", never 0 or Safe.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no FCR or copper readout distinguishes "not available" from zero or a Safe band',
    );
    await expect(office.getByText('not available', { exact: true })).toBeVisible();
  });

  test('At 360 px there is no overflow, targets meet 44 px, the flow is keyboard-complete with Escape and focus return, axe is clean for serious/critical, and a test names the copper gate.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByRole('tab', { name: 'Inbox' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no copper gate to name and no ration flow to walk with the keyboard',
    );
    await expect(office.getByText(/copper gate/i)).toBeVisible();
  });
});
