import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import {
  createSession,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noOverflow360 } from '../../../support/probes.ts';

/**
 * Work-order-lifecycle farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Work Orders board grouped by status
 * (Waiting, Working, Paused, Finished), each job card carrying a status stamp
 * and its legal next verbs. The job drawer holds the timeline, the receipt and
 * the sealed record.
 *
 * Analysis (Partially supported): the Work Orders desk now groups open orders
 * by status with progress, a fairness-aware queue, a paused/overdue TTL rail, a
 * coverage receipt and a capacity board, but statuses stay raw engine words,
 * terminal orders vanish instead of sealing, and there is no job drawer,
 * transition timeline, itemized completion receipt or duplicate-as-new.
 *
 * Results (prompt_results/agent-extra-readiness/operations/work-order-lifecycle-farmer):
 * the lifecycle is real, the transition authority is not universal; findings
 * 0 critical, 0 high, 1 medium, 4 low - the status and operation vocabularies
 * are authoritative and illegal transitions are domain errors (LIMIT_REACHED),
 * and no field/operation rebind path was found, but terminal/queued statuses
 * are written outside the lifecycle authority (FB-03-01), activate_work_order
 * cannot resume a paused_zone_blocked order (FB-03-02), TypeError guards would
 * classify as harness faults (FB-03-03), reorder_work_order mutates terminal
 * orders (FB-03-04) and legal next operations are not observable (FB-03-05).
 */
const prompt = loadPrompt('extra-prompts/operations/03-work-order-lifecycle-farmer.md');

/** The Work Orders board in the Crew tray. */
async function workOrdersDesk(page: import('@playwright/test').Page) {
  await openTray(page, 'Crew');
  const desk = page
    .locator('[data-slot="card"]')
    .filter({ hasText: 'Work orders' })
    .first();
  await expect(desk).toBeVisible();
  return desk;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("Only legal operations are offered for an order's current status, and an illegal attempt is a domain message, not a crash.", async ({
    page,
  }) => {
    const { sessionId } = await createSession(page.request, {
      seed: 'ux-orders',
    });
    try {
      const result = await submitTurn(page.request, sessionId, [
        { name: 'activate_work_order', args: { workOrderId: 'WO-NOPE' } },
      ]);
      expect(result.ok, 'an unknown order is refused').toBe(false);
      expect(result.results.length, 'one structured refusal').toBe(1);
      expect(
        typeof result.results[0]?.code,
        'the refusal is a domain code',
      ).toBe('string');
      expect(
        result.results[0]?.code,
        'a lifecycle refusal is a domain rejection, never a harness fault',
      ).not.toBe('HARNESS_ERROR');
      expect(
        JSON.stringify(result),
        'never a crash or a stack trace',
      ).not.toMatch(/TypeError|ReferenceError|at \w+ \(/);
    } finally {
      await stopSession(page.request, sessionId);
    }
  });

  test('A done or cancelled order offers no rebind verb, and duplicate-as-new is the visible alternative.', async ({
    page,
  }) => {
    await startFarm(page);
    const desk = await workOrdersDesk(page);
    await expect(desk.getByText(/No open work orders/)).toBeVisible();
    test.fail(
      true,
      'gap: terminal orders are filtered out of the observation instead of sealing, so a done or cancelled order is never shown at all - there is no job drawer, no sealed order and no "Duplicate as new" alternative (results FB-03-01/FB-03-04: terminal status is not strictly immutable - direct status writes bypass the lifecycle authority and reorder_work_order still mutates terminal orders)',
    );
    await expect(
      page.getByRole('button', { name: /Duplicate as new/ }),
    ).toBeVisible();
  });

  test('Completion settles exactly once and produces an itemized receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const desk = await workOrdersDesk(page);
    await expect(desk.getByText(/No open work orders/)).toBeVisible();
    test.fail(
      true,
      'gap: no completion verb exists in the Guided Farm UI, so nothing settles and no itemized completion receipt with a seal is produced (results FB-03-01: completeWorkOrder is not the single settlement path - winterise, tile repair and fish harvest write terminal status directly)',
    );
    await expect(page.getByText(/Sealed/)).toBeVisible();
  });

  test("The status vocabulary shown matches the engine's full set - no invented or missing statuses.", async ({
    page,
  }) => {
    await startFarm(page);
    const sessionId = new URL(page.url()).searchParams.get('session') ?? '';
    const detail = await sessionDetail(page.request, sessionId);
    const orders =
      (detail.context as unknown as {
        workOrders?: readonly { id: string; status: string }[];
      })?.workOrders ?? [];
    // Results (stage 2): the engine's ten-status vocabulary is authoritative.
    const engineStatuses = [
      'proposed',
      'reserved',
      'queued',
      'active',
      'paused_weather',
      'paused_operator',
      'paused_zone_blocked',
      'complete',
      'cancelled',
      'failed',
    ];
    for (const order of orders) {
      expect(
        engineStatuses,
        `the served status ${order.status} is one of the engine's own`,
      ).toContain(order.status);
    }
    const desk = await workOrdersDesk(page);
    if (orders.length === 0) {
      await expect(desk.getByText(/No open work orders/)).toBeVisible();
    }
    for (const order of orders) {
      await expect(
        desk.getByText(new RegExp(order.status)).first(),
        `the engine status ${order.status} is shown`,
      ).toBeVisible();
    }
    test.fail(
      true,
      'gap: the engine has ten statuses, but the desk prints the raw id (for example paused_weather) as the group heading and badge, with no plain-language gloss, no icon-plus-word stamp and no "what this status means" line',
    );
    await expect(
      desk.getByText(/^Waiting$|^Working$|^Paused$|^Finished$/).first(),
    ).toBeVisible();
  });

  test('The primary verb states the crew hours, seed and cash the transition will move.', async ({
    page,
  }) => {
    await startFarm(page);
    await workOrdersDesk(page);
    test.fail(
      true,
      'gap: a job row has no primary verb - statuses are read-only and the only actions are generic tool chips that do not state the crew hours, seed or cash of a transition',
    );
    await expect(
      page.getByRole('button', { name: /crew hours/ }).first(),
    ).toBeVisible();
  });

  test('Completion produces one itemized, copyable receipt, and a retry is matched to the same receipt id.', async ({
    page,
  }) => {
    await startFarm(page);
    await workOrdersDesk(page);
    test.fail(
      true,
      'gap: there is no completion receipt, no receipt id and no copy action, so a retry cannot be matched to one',
    );
    await expect(page.getByText(/receipt id/i)).toBeVisible();
  });

  test('A sealed order shows no mutating verb except duplicate-as-new.', async ({
    page,
  }) => {
    await startFarm(page);
    await workOrdersDesk(page);
    test.fail(
      true,
      'gap: orders are never sealed in the Guided Farm UI - finished orders are filtered out of the observation - and there is no sealed banner or duplicate-as-new action (results FB-03-04: reorder_work_order can still change a terminal order\'s priority)',
    );
    await expect(page.getByText(/This job is finished/)).toBeVisible();
  });

  test('At 360 px the board and drawer have no horizontal overflow and stamps and verbs keep 44 px targets.', async ({
    page,
  }) => {
    await startFarm(page);
    await workOrdersDesk(page);
    await noOverflow360(page);
    test.fail(
      true,
      'gap: there is no job drawer, and the tray, chips and status controls are 24-32 px tall, below the 44 px target',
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
  });

  test('Axe reports no serious or critical violations with the drawer open; status stamps are icon plus word, readable in grayscale.', async ({
    page,
  }) => {
    await startFarm(page);
    await workOrdersDesk(page);
    test.fail(
      true,
      'gap: there is no job drawer to open for axe, and status groups are plain words with no icon, so the stamp is not icon plus word',
    );
    await expect(page.getByRole('dialog', { name: /job/i })).toBeVisible();
  });
});
