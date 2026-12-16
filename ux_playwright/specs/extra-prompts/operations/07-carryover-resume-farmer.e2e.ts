import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openTray } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noEngineIds } from '../../../support/probes.ts';

/**
 * Carryover-resume farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Paused rail in Work Orders - cards with
 * a pause reason, resume conditions, days paused, a machine-hold chip and an
 * overdue countdown. The Night recap carries any auto-resume or auto-cancel
 * with its reason.
 *
 * Analysis (Partially supported): the paused/overdue rail shows a reason, a
 * TTL bar, bumps, a resume window and a machine hold from the engine
 * projection, but there is no condition picker, no history, no resume or
 * cancel preview on the card, and no attribution of automatic decisions in
 * the morning recap.
 *
 * Results (prompt_results/agent-extra-readiness/operations/carryover-resume-farmer):
 * bounds are real and enforced - MACHINE_HOLD_DAYS, AUTO_CANCEL_PAUSED_DAYS,
 * OVERDUE_AUTO_CANCEL_DAYS and OVERDUE_BUMP_CAP are concrete numbers with live
 * Night enforcement - while bookkeeping and edge cases diverge; findings
 * 5 low (FB-07-01..FB-07-05).
 */
const prompt = loadPrompt('extra-prompts/operations/07-carryover-resume-farmer.md');

/** Open Work Orders and prove its board rendered. */
async function workOrders(page: Page): Promise<void> {
  await startFarm(page);
  await openTray(page, 'Crew');
  await expect(page.getByText(/^Work orders/).first()).toBeVisible();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A resume condition can be set, read back and cleared.', async ({
    page,
  }) => {
    await workOrders(page);
    // The rail already publishes the resume-window state it reads from the
    // engine projection.
    if ((await page.getByText('Paused / overdue').count()) > 0) {
      await expect(
        page.getByText(/resume window (open|closed)/).first(),
      ).toBeVisible();
    }
    test.fail(
      true,
      'gap: the paused card has no condition picker or condition chip - set_resume_conditions exists only as a generic specialist tool form, so a recorded condition is never read back or cleared in place; FB-07-04 (Low): the tool only checks that the order exists, so it can even mutate a complete/cancelled/failed order',
    );
    await expect(page.getByRole('button', { name: /Resume when/ })).toBeVisible();
    await expect(page.getByText(/no condition - wait for me/)).toBeVisible();
  });

  test('Auto-resume happens only when the condition is met and the day bounds allow.', async ({
    page,
  }) => {
    await workOrders(page);
    test.fail(
      true,
      'gap: nothing shows the condition evaluation or the day bounds that allow an auto-resume; the rail only prints counters and the Night recap does not attribute auto-resume decisions. Engine side (stage 3-4) resumeConditionsMet compares each gate against engine-observed values (caller-supplied observed keys are rejected) and autoResumeDecision is used by every resume path, but FB-07-05 (Low) lets a repaired machine auto-resume an operator pause with allowOperatorResume: true, contrary to the documented "operator pauses are never auto-resumed"',
    );
    await expect(page.getByText(/condition (met|not met)/i).first()).toBeVisible();
  });

  test('The machine hold is honored before resume, and the overdue bound is honored before cancel.', async ({
    page,
  }) => {
    await workOrders(page);
    // The rail already prints the hold and the remaining auto-cancel days as
    // text when the engine publishes them.
    const hold = page.getByText(/machine held for \d+d more/);
    if ((await hold.count()) > 0) await expect(hold.first()).toBeVisible();
    const ttl = page.getByText(/auto-cancels in \d+d/);
    if ((await ttl.count()) > 0) await expect(ttl.first()).toBeVisible();
    test.fail(
      true,
      'gap: the rail prints "machine held for Nd more" and "auto-cancels in Nd", but the paused card offers no Resume or Cancel action to gate on those bounds. MACHINE_HOLD_DAYS = 5 and AUTO_CANCEL_PAUSED_DAYS = 21 are enforced by the Night pass (stage 5-6), but FB-07-03 (Low) makes machineHoldRemainingDays off by one: at age 5 it reports 0 while the machine is released only at age 6',
    );
    // The ideal resume control carries the hold reason and remaining days.
    await expect(
      page.getByRole('button', { name: /Resume.*machine held/ }),
    ).toBeVisible();
  });

  test('No generic cancel or night pass skips the resume decision without an announced reason.', async ({
    page,
  }) => {
    await workOrders(page);
    test.fail(
      true,
      'gap: the Night recap lists paused work orders but does not announce auto-resume or auto-cancel decisions with the rule that made them (cancelledWorkOrders is projected but unrendered). FB-07-01 (Low): the Night stale-cancel path compares pausedDays >= AUTO_CANCEL_PAUSED_DAYS inline and calls cancelWorkOrder directly instead of isPastAutoCancelThreshold/applyResumeCancel, so it emits STALE_PAUSED_ORDER rather than the resume path\'s RESUME-CANCEL notice',
    );
    await expect(
      page.getByText(/Auto-(resumed|cancelled).*(condition|overdue)/i).first(),
    ).toBeVisible();
  });

  test('Day counters come from the engine or show an honest unavailable state.', async ({
    page,
  }) => {
    await workOrders(page);
    // The published TTL bar reads both numbers from the engine, never a guess.
    for (const label of await page
      .locator('progress[aria-label*="days before auto-cancel"]')
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute('aria-label') ?? ''),
      )) {
      expect(label).toMatch(/^Paused \d+ of \d+ days before auto-cancel$/);
    }
    const unpublished = page.getByText('Auto-cancel window not published.');
    if ((await unpublished.count()) > 0) {
      await expect(unpublished.first()).toBeVisible();
    }
    test.fail(
      true,
      'gap: pausedDays, overdueDays and overdueBumps default to 0 when the projection omits them (work-orders-desk.tsx:36-41), so a missing stamp reads as "paused 0 days, TTL fresh" instead of an honest pause day; the overdue horizon (OVERDUE_AUTO_CANCEL_DAYS) is not published at all and FB-07-03 shows the machine-hold readout is off by one',
    );
    await expect(page.getByText(/paused since day \d+/i)).toBeVisible();
  });

  test('No raw order id, tool name or JSON appears on a player surface; the order reads by field and reason, with its id only in the details disclosure.', async ({
    page,
  }) => {
    await workOrders(page);
    test.fail(
      true,
      'gap: the queue and paused rail print the raw order id in monospace on the card face (work-orders-desk.tsx:116-118, 401-403), with no details disclosure around it',
    );
    await expect(
      page.locator('details').filter({ hasText: /order id/i }).first(),
    ).toBeVisible();
    await noEngineIds(page);
  });

  test('The condition picker offers only supported conditions, defaults to "no condition", and the card reads the recorded condition back.', async ({
    page,
  }) => {
    await workOrders(page);
    test.fail(
      true,
      'gap: no condition picker exists on the paused card - the engine condition set (min_soil_temp, max_soil_moisture, wind_below, no_rain_next_ticks, smoke_index_max, lightning_clear, parsed strictly by parseResumeConditions) is never offered in plain words and no chip reads a condition back',
    );
    await expect(page.getByRole('combobox', { name: /condition/i })).toBeVisible();
  });

  test('Resume and cancel each show the deal first (re-bound crew and machine, cost, days released) and end in a receipt inside the card.', async ({
    page,
  }) => {
    await workOrders(page);
    test.fail(
      true,
      'gap: the paused card has no Resume or Cancel verb, so there is no deal preview (re-bound crew and machine, cost, days released) and no in-card receipt; FB-07-02 (Low) leaves the priced cancellation inert because sunkCostPerAcre is never supplied, so sunkCostCents is always 0',
    );
    await expect(page.getByText(/days? released/i)).toBeVisible();
  });

  test('A test names the auto-decision announcement: an auto-resume or auto-cancel always appears in the Night recap attributed to the pass that did it.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep).toBeVisible();
    await sleep.getByRole('button', { name: 'Next morning' }).click();
    const recap = page.getByRole('dialog', { name: /Day \d+ recap/ });
    await expect(recap).toBeVisible();
    test.fail(
      true,
      'gap: the Night recap reports settled work orders but never attributes an auto-resume or auto-cancel to the night pass that made the decision; stage 8 finds no per-order decision log ({decision, code, daysPaused, overdueDays, cap, tick}) - resumeTelemetry aggregates resumes but not holds or cancels',
    );
    await expect(recap.getByText(/Auto-(resumed|cancelled)/).first()).toBeVisible();
  });
});
