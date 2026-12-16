import type { Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice, openTray } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Sorting-rasterization farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Queue board with ranked job rows and a
 * "Why this order?" popover, the Field map with a coverage overlay and legend,
 * and the pause banner when a job is preempted. The coverage detail note lives
 * on the order card.
 *
 * Analysis (Partially supported): the ranked queue, the why-this-order
 * disclosure, the fairness summary and an exact-percentage coverage receipt
 * exist, but there is no preemption banner, no priority or pause verb on the
 * queue surface, and no worked-cell map to trust or to fall back from.
 *
 * Results (prompt_results/agent-extra-readiness/operations/sorting-rasterization-farmer):
 * sorting and preemption hold, caps are live and noted, observability and the
 * column cap are weak; findings 0 critical, 0 high, 0 medium, 3 low -
 * `sortWorkOrders` is deterministic (priority desc, due day, created tick, id)
 * with live callers, preemption pauses/stales/releases through the same binding
 * release authority and rasterization recomputes the worked prefix from total
 * progress on every advance; but `MAX_COVERAGE_COLS` is exported and never used
 * (FB-05-01), `cellM = 1` hits the cell cap above ~24.71 acres (FB-05-02) and
 * the fallback has no durable per-order record (FB-05-03).
 */
const prompt = loadPrompt('extra-prompts/operations/05-sorting-rasterization-farmer.md');

/** The Crew tray's Work orders desk. */
async function workOrders(page: Page) {
  await openTray(page, 'Crew');
  await expect(page.getByText('Work orders').first()).toBeVisible();
  return page
    .locator('[data-slot="card"]')
    .filter({ hasText: 'Work orders' })
    .first();
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Queue order is deterministic and explainable: priority first, then created tick, then id.', async ({
    page,
  }) => {
    await startFarm(page);
    await workOrders(page);
    const why = page.getByText('Why this order?').first();
    if ((await why.count()) > 0) {
      await why.click();
      await expect(
        page.getByText(/Ranked by the engine's priority value/),
      ).toBeVisible();
    }
    test.fail(
      true,
      'gap: the queue mirrors priority, then due day, then id - not the criterion\'s sequence (priority, then created tick, then id) - and the rank is a bare "#N" with no created day beside it; the why-popover itself admits the scheduler comparator is not published (results stage 2: the engine sort is deterministic - priority desc, due day, created tick, id)',
    );
    await expect(page.getByText(/created (day|tick) \d+/)).toBeVisible();
  });

  test('A preempted order is paused with its reason shown, keeps its progress, and releases the machine.', async ({
    page,
  }) => {
    await startFarm(page);
    const desk = await workOrders(page);
    await expect(
      desk.getByText(/No open work orders|Paused \/ overdue/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: paused rows print their reason and progress, but no surface states that the machine was released, there is no preemption banner, and the paused row offers no resume, cancel or history verb (results stage 3: the engine preemption pauses, marks stale and releases the machine through withReleasedBindings)',
    );
    await expect(page.getByText(/machine released/i)).toBeVisible();
  });

  test('The coverage overlay equals the worked prefix after every advance - no appended or doubled cells.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText(/^Coverage$/).first()).toBeVisible();
    await expect(
      page.getByText(/No zoned pass is running/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no coverage overlay with a worked prefix to compare after an advance; the coverage receipt lists acres and zone shares only, and no cell mask is rendered on any player surface (results stage 4: rasterizeOrderCoverage recomputes from total progress each advance, so the engine side has no double count)',
    );
    await expect(page.getByText(/worked prefix/i)).toBeVisible();
  });

  test('When a coverage cap forces the permille fallback, the note names the cap and the percentage stays exact.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText(/^Coverage$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: a fresh run has no zoned pass and no capped pass can be seeded from Guided Farm, so the fallback note cannot be exercised; the caps rule itself only renders when a receipt row exists (results FB-05-01: the documented MAX_COVERAGE_COLS cap is not enforced; FB-05-02: the 1 m mask hits the cell cap above ~24.71 acres)',
    );
    await expect(
      page.getByText(/Map simplified - over .* coverage runs/),
    ).toBeVisible();
    await expect(page.getByText(/Coverage caps: .* runs/)).toBeVisible();
  });

  test('When the grid is unavailable, the map shows an honest unavailable state instead of a blank or corrupt drawing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    await expect(
      page.getByRole('heading', { name: 'Grid telemetry' }),
    ).toBeVisible();
    await expect(
      page.getByText(/No grid has been allocated yet|LOD ladder/).first(),
    ).toBeVisible();
  });

  test('No raw order id, tool name or JSON appears on a player surface; ids stay in hover titles or the details disclosure, and the rank reads "#3 - priority 5, created day 12".', async ({
    page,
  }) => {
    await startFarm(page);
    await workOrders(page);
    test.fail(
      true,
      'gap: queue rows print the raw order id in the row body, the rank is a bare "#N" beside a separate priority badge, and no created day is shown at all (the engine publishes createdTick)',
    );
    await expect(
      page.getByText(/#\d+ - priority \d+, created day \d+/),
    ).toBeVisible();
  });

  test("Priority is bounded to the engine's range, unit-free but whole-numbered, defaulted, and the resulting rank is previewed next to the field.", async ({
    page,
  }) => {
    await startFarm(page);
    await expect(page.getByRole('region', { name: 'Farmstead' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no priority control when creating an order - no bounded whole-number input, no default, and no rank preview beside the field',
    );
    await expect(
      page.getByRole('spinbutton', { name: /priority/i }),
    ).toBeVisible();
  });

  test('The pause confirm shows the deal first - machine released, progress kept, rank held - and the result ends in a receipt inside the dialog.', async ({
    page,
  }) => {
    await startFarm(page);
    await workOrders(page);
    test.fail(
      true,
      'gap: there is no pause confirm dialog with the deal, and no in-dialog receipt for a pause or priority change',
    );
    await expect(page.getByText(/progress kept/i)).toBeVisible();
  });

  test('A test names the fallback behaviour: crossing the run cap keeps the exact percentage and the note names the cap, not the resolution.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText(/^Coverage$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no capped pass exists in a fresh run to cross the run cap and prove the exact percentage survives; the caps line is not even rendered without a coverage receipt row (results stage 5: the run cap 512 -> permille bands path is wired to a live note; FB-05-03: the fallback is not durably recorded per order)',
    );
    await expect(page.getByText(/run cap · \d+ runs/)).toBeVisible();
    await expect(
      page.getByText(/resolution is not a fallback cause/i),
    ).toBeVisible();
  });

  test('The queue, map legend and detail note are axe-clean (no serious/critical) and have no horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await workOrders(page);
    await noOverflow360(page);
    test.fail(
      true,
      'gap: the queue rows and tray controls are 24-32 px tall and there is no map legend or detail note; only the overflow half can be measured',
    );
    const short = await page
      .getByRole('main')
      .locator('button:visible')
      .evaluateAll((all) =>
        all
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(short, 'every visible control is at least 44 px').toEqual([]);
    await axeClean(page);
  });
});
