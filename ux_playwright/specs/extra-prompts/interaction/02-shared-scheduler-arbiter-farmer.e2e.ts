import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  openTray,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noOverflow360 } from '../../../support/probes.ts';

/**
 * Fair queue across enterprises - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Work queue board (grouped by
 * enterprise, sortable by priority), the dispatch ticker, the enterprise
 * cards' waiting badges, the plan panel, and the journal line for each
 * dispatch or preemption.
 *
 * Analysis (Partially supported): the Work orders desk already shows the
 * queue with enterprise tags, priority and fairness ages and names the
 * starvation threshold, but there is no dispatch ticker, preemption receipt,
 * priority preview, plan-to-queue split or per-enterprise fairness verdict.
 *
 * Results (prompt_results/agent-extra-readiness/interaction/shared-scheduler-arbiter-farmer):
 * PARTIAL - the anti-starvation machinery is real and live (enterprise
 * round-robin, the 40-tick aging bypass and preemption from the dispatch
 * loop), but enterprise identity is never populated (it defaults to the field
 * id) and priority is zero at creation; findings 1 high, 3 medium, 2 low
 * (F1-F6).
 */
const prompt = loadPrompt('extra-prompts/interaction/02-shared-scheduler-arbiter-farmer.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request);
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

/** The observation payload as text, for field-presence assertions. */
async function observationText(page: Page, sessionId: string): Promise<string> {
  const observed = await submitTurn(page.request, sessionId, [
    { name: 'get_observation' },
  ]);
  expect(observed.ok, `get_observation answers: ${observed.code}`).toBe(true);
  return JSON.stringify(observed);
}

/** Open the Crew tray, where the shared work queue lives. */
async function crewDesk(page: Page): Promise<void> {
  await startFarm(page);
  await openTray(page, 'Crew');
  await expect(page.getByText('Work orders')).toBeVisible();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every queued order shows its originating enterprise, priority and age before dispatch.', async ({
    page,
  }) => {
    await crewDesk(page);
    // What is published today: the queue (or its honest empty state) and the
    // capacity totals every dispatch draws from.
    await expect(
      page.getByText(
        /^Queue$|No open work orders\. Started orders appear here with their status\./,
      ),
    ).toBeVisible();
    await expect(page.getByText(/\d+ crew slots/)).toBeVisible();
    // Results layer (stages 1, 5, 7): the observation publishes the queue with
    // capacity counters and, per queued order, the aging fairness slice whose
    // threshold is STARVATION_WAIT_TICKS = 40 ticks (10 simulated days).
    await engineSession(page, async (sessionId) => {
      const text = await observationText(page, sessionId);
      expect(text, 'the queue and its capacity are published').toContain(
        'workOrders',
      );
      expect(text, 'the capacity counters are published').toMatch(
        /"machineSlots":\d+/,
      );
      expect(text, 'the capacity counters are published').toMatch(
        /"crewSlots":\d+/,
      );
      for (const wait of text.matchAll(/"starvationWaitTicks":(\d+)/g)) {
        expect(
          Number(wait[1]),
          'the aging bypass threshold is 40 ticks',
        ).toBe(40);
      }
      for (const wait of text.matchAll(/"waitTicks":(\d+)/g)) {
        expect(
          Number(wait[1]),
          'a queued order publishes a non-negative wait',
        ).toBeGreaterThanOrEqual(0);
      }
    });
    test.fail(
      true,
      'gap: F1 (high) - enterprise identity is never populated: createWorkOrder sets enterpriseId to the field id and no caller passes one, so the UI can only show a raw field-derived badge; F2 (medium) - priority is 0 for every order at creation; and the row prints its age as "waited N ticks" instead of days with a priority word',
    );
    await expect(
      page.getByText(/priority (Urgent|High|Normal|Low)/).first(),
    ).toBeVisible();
    await expect(page.getByText(/waited \d+ days?/).first()).toBeVisible();
    await engineSession(page, async (sessionId) => {
      const text = await observationText(page, sessionId);
      // The prompt's priority band is 1-5; the engine currently defaults to 0.
      for (const priority of text.matchAll(/"priority":(-?\d+)/g)) {
        expect(
          Number(priority[1]),
          'priority is the bounded 1-5 band',
        ).toBeGreaterThanOrEqual(1);
      }
      // The arbitration unit is the enterprise, not the field.
      const orders = [...text.matchAll(/"fieldId":"([^"]+)"/g)];
      for (const field of orders) {
        expect(
          text,
          `no order is attributed to the field ${field[1]} as its enterprise`,
        ).not.toContain(`"enterpriseId":"${field[1]}"`);
      }
    });
  });

  test('A low-priority enterprise order eventually dispatches under a fixed seed, or the UI explains exactly why it cannot.', async ({
    page,
  }) => {
    await startFarm(page, { seed: 'ux-fair-queue' });
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders')).toBeVisible();
    await expect(page.getByText(/active \d+/).first()).toBeVisible();
    // Results layer (stage 7): starvation is bounded by construction - the
    // 40-tick aging bypass, the round-robin, the overdue bump cap and the
    // 21-day auto-cancel - and the bypass threshold is published per order.
    await engineSession(page, async (sessionId) => {
      const text = await observationText(page, sessionId);
      for (const wait of text.matchAll(/"starvationWaitTicks":(\d+)/g)) {
        expect(Number(wait[1]), 'the bypass threshold is 40 ticks').toBe(40);
      }
    });
    test.fail(
      true,
      'gap: the engine bounds starvation, but the UI never reports a dispatch outcome or names a starved enterprise, and F6 (low) shows the bypass counts createdTick so a weather-blocked order consumes the same aging advantage as a contention-blocked one; no fixed-seed two-enterprise scenario is offered',
    );
    await expect(
      page.getByText(/has not run in \d+ days|low-priority .* dispatched/i),
    ).toBeVisible();
  });

  test('A preemption returns the displaced order to the queue with its age and any progress preserved and visible.', async ({
    page,
  }) => {
    await crewDesk(page);
    test.fail(
      true,
      'gap: preemption exists only as an engine pause note ("preempted by higher-priority order ...") in the paused rail; F5 (low) - no structured preemptedBy field is exposed, no dispatch ticker entry names who displaced whom, and the displaced order\'s kept age or progress is never displayed',
    );
    await expect(page.getByText(/progress kept/i)).toBeVisible();
  });

  test('The fairness readout per enterprise reconciles submitted, dispatched and still-waiting orders.', async ({
    page,
  }) => {
    await crewDesk(page);
    // Results layer (stage 1): per queued order the observation carries the
    // fairness slice (waitTicks, starvationWaitTicks, longestWaiting).
    await engineSession(page, async (sessionId) => {
      const text = await observationText(page, sessionId);
      expect(text).toContain('fairness');
      expect(text).toMatch(/"longestWaiting":(true|false)/);
    });
    test.fail(
      true,
      'gap: the fairness list aggregates only queued orders that already carry a fairness slice and prints "N queued · longest Nt" per enterprise; there are no submitted or dispatched totals, no last-dispatch day and no verdict (F1 also makes the enterprise a field id)',
    );
    await expect(page.getByText(/submitted \d+/i)).toBeVisible();
    await engineSession(page, async (sessionId) => {
      const text = await observationText(page, sessionId);
      expect(
        text,
        'the fairness view publishes a last dispatch day per enterprise',
      ).toContain('lastDispatchDay');
    });
  });

  test('The priority preview names every order that moves and every order that would be preempted before the change is applied.', async ({
    page,
  }) => {
    await crewDesk(page);
    test.fail(
      true,
      'gap: priority is a read-only chip; there is no reorder control, no "what moves" preview and no warning that an in-progress order would be preempted; F2 - reorder_work_order accepts any integer with no 1-5 bound',
    );
    await expect(
      page.getByText(/moves? to position|would be preempted by/i),
    ).toBeVisible();
  });

  test('A paused order shows its reason and a resume action on the same row.', async ({
    page,
  }) => {
    await crewDesk(page);
    test.fail(
      true,
      'gap: the paused/overdue rail shows status, overdue days and an auto-cancel bar, but the engine pause reason (published as pausedReason) is not read onto the row and no Resume action is offered there',
    );
    await expect(page.getByRole('button', { name: /^Resume/ })).toBeVisible();
  });

  test('Each dispatch and preemption entry links to its settlement receipt.', async ({
    page,
  }) => {
    await crewDesk(page);
    test.fail(
      true,
      'gap: the protocol publishes no dispatch or preemption history, so there is no dispatch ticker and no settlement receipt link - the queue is a static list, and coverage/settlement links live on other desks',
    );
    await expect(page.getByRole('link', { name: /receipt/i })).toBeVisible();
  });

  test('The queue at 360 px has no horizontal overflow and keeps lane headings visible.', async ({
    page,
  }) => {
    await crewDesk(page);
    await noOverflow360(page);
    test.fail(
      true,
      'gap: there are no In progress / Queued / Waiting long lanes, so there are no lane headings to keep visible (status <details> groups and a flat queue list instead)',
    );
    await expect(page.getByText('Waiting long')).toBeVisible();
  });

  test('A test would fail if a low-priority enterprise starved under a fixed seed.', async ({
    page,
  }) => {
    await startFarm(page, { seed: 'ux-starvation' });
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders')).toBeVisible();
    // Results layer (stage 7): the helper-level bypass is unit-tested, so the
    // engine evidence exists at that level even without a multi-enterprise season.
    await engineSession(page, async (sessionId) => {
      const text = await observationText(page, sessionId);
      for (const wait of text.matchAll(/"starvationWaitTicks":(\d+)/g)) {
        expect(Number(wait[1]), 'the bypass threshold is 40 ticks').toBe(40);
      }
    });
    test.fail(
      true,
      'gap: no multi-enterprise season demonstrates the bypass - the unit test covers the helper only (tests/unit/engine/queue-discipline.test.ts:157-160), the fairness policy is static copy, and F1/F2 mean a "fair" season may never exercise enterprise arbitration at all, so nothing would fail if an enterprise starved',
    );
    await expect(
      page.getByText(/low-priority enterprise .* (served|dispatched)/i),
    ).toBeVisible();
  });
});
