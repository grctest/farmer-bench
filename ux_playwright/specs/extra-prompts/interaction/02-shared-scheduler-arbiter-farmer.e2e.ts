import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openTray } from '../../../support/flows.ts';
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
 */
const prompt = loadPrompt('extra-prompts/interaction/02-shared-scheduler-arbiter-farmer.md');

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
    test.fail(
      true,
      'gap: a queued order prints a bare "priority N" chip and its age as "waited N ticks"; there is no priority word (Urgent/High/Normal/Low), no age in days, and the enterprise appears only as a raw enterpriseId badge when the engine attributed one',
    );
    await expect(
      page.getByText(/priority (Urgent|High|Normal|Low)/).first(),
    ).toBeVisible();
    await expect(page.getByText(/waited \d+ days?/).first()).toBeVisible();
  });

  test('A low-priority enterprise order eventually dispatches under a fixed seed, or the UI explains exactly why it cannot.', async ({
    page,
  }) => {
    await startFarm(page, { seed: 'ux-fair-queue' });
    await openTray(page, 'Crew');
    await expect(page.getByText('Work orders')).toBeVisible();
    await expect(page.getByText(/active \d+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no fixed-seed two-enterprise scenario is offered, and the fairness list only counts queued orders per enterprise - it never reports a dispatch outcome or names a starved enterprise, so the UI cannot explain why a low-priority order has not run',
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
      'gap: preemption exists only as an engine pause note ("preempted by higher-priority order ...") in the paused rail; no dispatch ticker entry names who displaced whom, and the displaced order\'s kept age or progress is never displayed',
    );
    await expect(page.getByText(/progress kept/i)).toBeVisible();
  });

  test('The fairness readout per enterprise reconciles submitted, dispatched and still-waiting orders.', async ({
    page,
  }) => {
    await crewDesk(page);
    test.fail(
      true,
      'gap: the fairness list aggregates only queued orders that already carry a fairness slice and prints "N queued · longest Nt" per enterprise; there are no submitted or dispatched totals, no last-dispatch day and no verdict',
    );
    await expect(page.getByText(/submitted \d+/i)).toBeVisible();
  });

  test('The priority preview names every order that moves and every order that would be preempted before the change is applied.', async ({
    page,
  }) => {
    await crewDesk(page);
    test.fail(
      true,
      'gap: priority is a read-only chip; there is no reorder control, no "what moves" preview and no warning that an in-progress order would be preempted',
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
      'gap: the paused/overdue rail shows status, overdue days and an auto-cancel bar, but the engine pause reason is not read onto the row and no Resume action is offered there',
    );
    await expect(page.getByRole('button', { name: /^Resume/ })).toBeVisible();
  });

  test('Each dispatch and preemption entry links to its settlement receipt.', async ({
    page,
  }) => {
    await crewDesk(page);
    test.fail(
      true,
      'gap: there is no dispatch ticker and no settlement receipt link - the queue is a static list, and coverage/settlement links live on other desks',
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
    test.fail(
      true,
      'gap: the fairness policy is only static copy and the queue is engine-driven; no seeded scenario can starve an enterprise, so nothing would fail if one did',
    );
    await expect(
      page.getByText(/low-priority enterprise .* (served|dispatched)/i),
    ).toBeVisible();
  });
});
