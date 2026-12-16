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
 * Union representative - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Crew panel -> "Ask the union rep"; labour
 * plan card with wage bands and condition toggles; pending-consult chip with a
 * one-night countdown; reply card with advice and a "Apply to labour plan"
 * suggestion (never automatic).
 *
 * Analysis (Partially supported): the $50 one-night union consult exists with
 * a dedicated tool, a reply card and no fake standing bar, but there is no
 * labour plan, no wage-band surface, no representation section in the crew
 * panel, and the supposedly advisory reply actually blocks payroll when it is
 * stale or low-confidence.
 *
 * Results (prompt_results/entity-readiness/contractors/union-representative):
 * partially functional; findings 3 medium, 4 low - UN-01 the 24-consult cap is
 * lifetime, UN-02 the advice never changes a wage or condition term (it only
 * blocks pay_payroll when stale or below threshold), UN-03 a
 * seek_second_opinion reply cannot be resolved; UN-04 the rep is
 * standing-neutral, UN-06 legacy replies never expire.
 */
const prompt = loadPrompt('plan-prompt/contractors-15-union-representative.md');

async function openInfo(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Info');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can consult the rep, read the advice and then make or decline a wage change.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: no union-rep reply card or labour-plan wage decision is rendered; consults are generic records (UN-02: advice only blocks payroll, it never changes a term)',
    );
    await expect(office.getByRole('button', { name: 'Open labour plan' })).toBeVisible();
  });

  test('The advice alone changes no wage or condition.', async ({ page }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice reads')).toBeVisible();
    test.fail(
      true,
      'gap: no advice-only banner states that no wage or condition changed - worse, a stale or low-confidence reply silently blocks pay_payroll (labor-payroll.ts:51-60), turning advice into authority; UN-02: the advice never changes a wage or condition term at all',
    );
    await expect(office.getByText(/advice only/i)).toBeVisible();
  });

  test('The $50 fee posts once and the one-night lag is visible.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    // Engine authority: the 5,000c fee posts once and the reply takes one day.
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
            specialistId: 'union_rep',
            topic: 'labour',
            brief: 'Crew is asking for a wage band adjustment before harvest.',
          },
        },
      ]);
      expect(
        result.ok,
        `the union consult should book: ${result.code}`,
      ).toBe(true);
      const details = result.results[0]?.details as
        | { costCents?: number; arrivalDay?: number }
        | undefined;
      expect(details?.costCents).toBe(5000);
      expect(details?.arrivalDay, 'a one-day reply lag').toBe(day + 1);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        cashBefore - (after.context?.finance?.cashCents ?? 0),
        'the fee posts exactly once',
      ).toBe(5000);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no $50 fee line and no one-night countdown ("Replies tonight") is rendered (UN-01: the consult cap is lifetime)',
    );
    await expect(office.getByText('Replies tonight')).toBeVisible();
  });

  test('Applying a change shows cost before confirmation and updates payroll once.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no labour-plan change form or payroll delta preview exists on this surface',
    );
    await expect(office.getByText(/payroll delta/i)).toBeVisible();
  });

  test("The rep's standing effect is stated honestly.", async ({ page }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no union-rep panel states a standing effect or its absence',
    );
    await expect(office.getByText(/standing-neutral/)).toBeVisible();
  });

  test('Out-of-scope, duplicate and no-cash paths are specific and charge nothing wrongly.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no specific rejection copy exists for the union rep (out of scope, duplicate, no cash)',
    );
    await expect(office.getByText(/Try the accountant for tax/)).toBeVisible();
  });

  test('The pending consult and its reply night are inspectable.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: no pending-consult chip with a reply night is rendered on the desk',
    );
    await expect(office.getByText(/reply night/i)).toBeVisible();
  });

  test('The consult and payroll-change receipts stay in-dialog, and the reply alone never changes a wage.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Consult replies')).toBeVisible();
    test.fail(
      true,
      'gap: no consult or payroll-change receipt exists, and no no-change statement is shown with a reply',
    );
    await expect(office.getByText(/old → new|old -> new/)).toBeVisible();
  });

  test('The brief is bounded with a counter, the role is a picker named by visible state, and the wage is bounded by the band with the payroll delta shown before Confirm.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: the brief composer has no counter, role picker or band-bounded wage stepper with a payroll delta',
    );
    await expect(office.getByText(/4000 characters/)).toBeVisible();
  });

  test('A missing wage-band value reads "not published", never $0.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: no wage-band table is rendered on the consult surface, so an unpublished band has no "not published" state',
    );
    await expect(office.getByText('not published', { exact: true }).first()).toBeVisible();
  });

  test('At 360 px there is no overflow, targets meet 44 px, the flow is keyboard-complete with Escape and focus return, and axe is clean for serious/critical.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByRole('tab', { name: 'Inbox' })).toBeVisible();
  });

  test('A test names the advice-only rule and the fee-posts-once rule.', async ({
    page,
  }) => {
    const office = await openInfo(page);
    await expect(office.getByText('Advice inbox')).toBeVisible();
    test.fail(
      true,
      'gap: neither the advice-only rule nor the fee-posts-once rule is stated on screen, so no test can name them',
    );
    await expect(office.getByText(/fee posts once/i)).toBeVisible();
  });
});
