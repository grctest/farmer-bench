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
      'gap: the rail prints "auto-cancels in Nd" from the TTL, but no card shows "Paused 3 of 7 days" as visible text and the auto-cancel is not receipted in the Night recap',
    );
    await expect(page.getByText(/Paused \d+ of \d+ days/).first()).toBeVisible();
  });

  test('The nightly priority bump never exceeds its cap.', async ({ page }) => {
    await workOrders(page);
    test.fail(
      true,
      'gap: the rail shows "bumps n/cap" only after a bump and no priority chip reads base + bump (max cap); the Night recap does not announce bumps',
    );
    await expect(page.getByText(/\d+ \+ \d+ \(max \+\d+\)/)).toBeVisible();
  });

  test('An overdue order cancels at its horizon with a receipt.', async ({
    page,
  }) => {
    await workOrders(page);
    test.fail(
      true,
      'gap: overdue orders show an overdue badge but the horizon is not printed, and no auto-cancel receipt appears in the rail or the Night recap',
    );
    await expect(page.getByText(/overdue horizon|auto-cancelled/i).first()).toBeVisible();
  });

  test('A still-in-TTL order resumes after repair or assignment.', async ({
    page,
  }) => {
    await workOrders(page);
    test.fail(
      true,
      'gap: the paused card has no Repair, Assign or Resume control; repair/resume lives on the Equipment desk and is not tied back to the paused order',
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
      'gap: pausedOrderRows defaults a missing pausedDays, overdueDays or overdueBumps to 0 (work-orders-desk.tsx:36-41), and pausedDays itself returns 0 when pausedDay is unset (carry-over.ts:376-389), so a missing stamp reads as a fresh TTL',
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
      'gap: the TTL text equivalent lives only in a progress aria-label, and there is no priority chip with base, bump and cap',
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
      'gap: the rail shows counters but no order can be watched to its cap or TTL, and the Night recap does not announce the bump or cancel day',
    );
    await expect(page.getByText(/cap reached|cancels tomorrow/i).first()).toBeVisible();
  });
});
