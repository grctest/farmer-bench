import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openTray } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noEngineIds } from '../../../support/probes.ts';

/**
 * Paused-TTL-overdue-bump farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Paused/Overdue rail in Work Orders -
 * cards with "Paused 3 of 7 days", "Priority +1 of +2", an overdue badge and
 * the repair/resume actions. Night recap entries announce every auto-cancel and
 * bump.
 *
 * Analysis (Partially supported): the Work Orders desk renders a Paused/Overdue
 * rail with a TTL bar, overdue badge, bump count against its cap, machine-hold
 * days and resume-window state from the engine's carry-over projection, but the
 * cards carry no repair/assign/resume verbs, no base-plus-bump priority chip,
 * and the Night recap never receipts a bump or an auto-cancel.
 *
 * Results (prompt_results/agent-extra-readiness/operations/paused-ttl-overdue-bump-farmer):
 * both bounds are live and observable - the Night pass cancels paused orders at
 * AUTO_CANCEL_PAUSED_DAYS = 21 and bumps overdue orders at most
 * OVERDUE_BUMP_CAP = 7 times; findings 1 medium, 5 low - repair auto-resume
 * skips the bounded resume rules (F5), the Night TTL path re-implements the
 * comparator (F1), overdue cancel uses a strict > at the 21-day horizon (F2),
 * the observation mislabels the overdue horizon (F3), a missing due year reads
 * as year 0 (F4) and an order with pausedDay null never expires (F6).
 */
const prompt = loadPrompt('extra-prompts/operations/13-paused-ttl-overdue-bump-farmer.md');

/** Open Work Orders and prove its board rendered. */
async function workOrders(page: import('@playwright/test').Page): Promise<void> {
  await startFarm(page);
  await openTray(page, 'Crew');
  await expect(page.getByText(/^Work orders/).first()).toBeVisible();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A paused order cancels at its TTL bound and not before.', async ({
    page,
  }) => {
    await workOrders(page);
    // The TTL bar is the engine's own count, published as a progress label.
    for (const label of await page
      .locator('progress[aria-label*="days before auto-cancel"]')
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('aria-label') ?? ''),
      )) {
      expect(label).toMatch(/^Paused \d+ of \d+ days before auto-cancel$/);
    }
    test.fail(
      true,
      'gap: the rail prints "auto-cancels in Nd" from the TTL, but no card shows "Paused 3 of 7 days" as visible text and the auto-cancel is not receipted in the Night recap. The 21-day bound is enforced in the Night pass, but F1 (Low) means the Night path inlines the comparator instead of isPastAutoCancelThreshold, and F6 (Low) means an order with pausedDay null never expires at all',
    );
    await expect(page.getByText(/Paused \d+ of \d+ days/).first()).toBeVisible();
  });

  test('The nightly priority bump never exceeds its cap.', async ({ page }) => {
    await workOrders(page);
    test.fail(
      true,
      'gap: the rail shows "bumps n/cap" only after a bump and no priority chip reads base + bump (max cap); the Night recap does not announce bumps. The engine cap is real: OVERDUE_BUMP_CAP = 7 on a persisted overdueBumps counter, with no unbounded bump path (stage 4)',
    );
    await expect(page.getByText(/\d+ \+ \d+ \(max \+\d+\)/)).toBeVisible();
  });

  test('An overdue order cancels at its horizon with a receipt.', async ({
    page,
  }) => {
    await workOrders(page);
    test.fail(
      true,
      'gap: overdue orders show an overdue badge but the horizon is not printed, and no auto-cancel receipt appears in the rail or the Night recap. OVERDUE_AUTO_CANCEL_DAYS = 21 is enforced, but F2 (Low) uses a strict > so an order exactly 21 days overdue is cancelled at 22, F3 (Low) publishes the pause TTL as the overdue horizon, and F4 (Low) reads a missing due year as year 0',
    );
    await expect(page.getByText(/overdue horizon|auto-cancelled/i).first()).toBeVisible();
  });

  test('A still-in-TTL order resumes after repair or assignment.', async ({
    page,
  }) => {
    await workOrders(page);
    test.fail(
      true,
      'gap: the paused card has no Repair, Assign or Resume control; repair/resume lives on the Equipment desk and is not tied back to the paused order. F5 (Medium): completeReadyRepairs resumes a repaired order directly with resumeWorkOrder, skipping autoResumeDecision and therefore the agronomic-window cancel, the weather hold, the resumeConditions gates and the pause-TTL cap',
    );
    await expect(
      page.getByRole('button', { name: /^(Repair|Assign|Resume)/ }).first(),
    ).toBeVisible();
  });

  test('Counters and bumps come from the engine or show an honest unavailable state.', async ({
    page,
  }) => {
    await workOrders(page);
    // The published TTL label always carries both numbers, never a guessed 0.
    for (const label of await page
      .locator('progress[aria-label*="days before auto-cancel"]')
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('aria-label') ?? ''),
      )) {
      expect(label).toMatch(/^Paused \d+ of \d+ days before auto-cancel$/);
      expect(label).not.toMatch(/Paused 0 of 0/);
    }
    const unpublished = page.getByText('Auto-cancel window not published.');
    if ((await unpublished.count()) > 0) {
      await expect(unpublished.first()).toBeVisible();
    }
    test.fail(
      true,
      'gap: pausedOrderRows defaults a missing pausedDays, overdueDays or overdueBumps to 0 (work-orders-desk.tsx:36-41), and pausedDays itself returns 0 when pausedDay is unset (carry-over.ts:376-389), so a missing stamp reads as a fresh TTL; F6 (Low) confirms such an order can stay paused forever and block a machine or operator slot',
    );
    await expect(page.getByText(/paused since day \d+/i)).toBeVisible();
  });

  test('No raw order id, tool name or JSON appears on a player surface; the job reads by field and reason, with its id only in the details disclosure.', async ({
    page,
  }) => {
    await workOrders(page);
    test.fail(
      true,
      'gap: the paused rail and queue print the raw order id in monospace on the card face (work-orders-desk.tsx:116-118, 401-403) instead of a details disclosure',
    );
    await expect(
      page.locator('details').filter({ hasText: /order id/i }).first(),
    ).toBeVisible();
    await noEngineIds(page);
  });

  test('The TTL bar, priority chip and bump cap each have a unit-labelled text equivalent ("3 of 7 days", "5 + 1 (max +2)").', async ({
    page,
  }) => {
    await workOrders(page);
    test.fail(
      true,
      'gap: the TTL text equivalent lives only in a progress aria-label, and there is no priority chip with base, bump and cap (OVERDUE_BUMP_CAP = 7, so the ideal chip reads like "5 + 1 (max +7)")',
    );
    await expect(page.getByText(/\d+ of \d+ days/).first()).toBeVisible();
    await expect(page.getByText(/\d+ \+ \d+ \(max \+\d+\)/)).toBeVisible();
  });

  test('Repair, assign, resume and cancel each preview their cost and status change and end in a receipt; auto decisions are receipted in the Night recap.', async ({
    page,
  }) => {
    await workOrders(page);
    test.fail(
      true,
      'gap: none of repair, assign, resume or cancel is offered on the paused card, so there is no cost preview or in-card receipt, and the Night recap does not receipt auto decisions',
    );
    await expect(page.getByText(/cost settled|status after/i).first()).toBeVisible();
  });

  test('A test names the bound behaviour: the nightly bump stops at its cap and a paused order cancels at its TTL, not one day before.', async ({
    page,
  }) => {
    await workOrders(page);
    test.fail(
      true,
      'gap: the rail shows counters but no order can be watched to its cap or TTL, and the Night recap does not announce the bump or cancel day. The engine has no unbounded bump or premature cancel path, but F2 (Low) cancels overdue work one day late (strict > at 21) rather than exactly on the documented bound',
    );
    await expect(page.getByText(/cap reached|cancels tomorrow/i).first()).toBeVisible();
  });
});
