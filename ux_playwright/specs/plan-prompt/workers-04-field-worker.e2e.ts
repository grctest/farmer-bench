import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
  type CallSpec,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Field worker - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Crew card and Crew panel, field quick
 * actions, the task board, the plan queue, inbox soil-test results, and
 * journal lines.
 *
 * Analysis (Partially supported): a field hand can be hired, ramped and
 * tasked, and the engine already prices onboarding, vague instructions and
 * long days, but the work-order wizard cannot capture an instruction, the
 * preview hides the ramp multiplier and fatigue afterwards, and a soil sample
 * has no visible home while the lab waits.
 *
 * Results (prompt_results/entity-readiness/workers/field-worker): overall
 * partially functional; findings 0 critical, 0 high, 1 medium, 5 low - the
 * soil_test enabling tool is inverted (FW-01), and vague instructions are
 * penalised twice (FW-04).
 */
const prompt = loadPrompt('plan-prompt/workers-04-field-worker.md');

/** Open the Farm office on the People desk. */
async function openPeople(page: Page) {
  await startFarm(page);
  await openOffice(page, 'People');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Guided task')).toBeVisible();
  return office;
}

/**
 * Submit one turn through the API and wait for it to settle. The turn
 * endpoint answers before the engine finishes, so the next turn id is the
 * signal that the receipt exists.
 */
async function submitAndSettle(
  page: Page,
  sessionId: string,
  calls: readonly CallSpec[],
): Promise<{ readonly ok?: boolean; readonly code?: string }> {
  const before = await turnContext(page.request, sessionId);
  await submitTurn(page.request, sessionId, calls);
  await expect
    .poll(async () => (await turnContext(page.request, sessionId)).turnId, {
      timeout: 30_000,
    })
    .not.toBe(before.turnId);
  const detail = await sessionDetail(page.request, sessionId);
  const inbox = (detail.inbox ?? []) as readonly {
    readonly ok?: boolean;
    readonly code?: string;
  }[];
  return inbox[inbox.length - 1] ?? {};
}

/** Roles of the crew as published in the raw turn context. */
function crewRoles(detail: { readonly context?: unknown }): string[] {
  const context = detail.context as {
    readonly workers?: readonly Record<string, unknown>[];
  };
  return (context.workers ?? []).map((worker) => String(worker['role']));
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can hire a field hand and assign scouting without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText('Guided task')).toBeVisible();
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const outcome = await submitAndSettle(page, sessionId, [
        { name: 'hire_worker', args: { role: 'field' } },
      ]);
      expect(outcome.ok, 'hiring a field hand succeeds').toBe(true);
      expect(crewRoles(await sessionDetail(request, sessionId))).toContain(
        'field',
      );
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: hands can be hired, but there is no work-order dialog on the desk that assigns scouting to a named hand with hours and instructions',
    );
    await expect(office.getByRole('region', { name: /Work order/i })).toBeVisible();
  });

  test('The hours preview includes the onboarding multiplier before the player confirms.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    // The ramp is a sentence and a roster column, not a preview line.
    await expect(
      office.getByRole('columnheader', { name: 'Onboarding' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the preview shows base wage only - the onboarding multiplier (1.25x for 14 days) is never written into an hours breakdown before Confirm; results: the ramp is ONBOARDING_RAMP_DAYS = 14 at 1.25x (+2 days in peak seasons), skipped at skill >= 0.8, and a sub-0.5 hire cannot do field work at all (FW-02)',
    );
    await expect(office.getByText(/onboarding multiplier/i)).toBeVisible();
  });

  test('A soil test stays visibly pending for up to three days with an expected day, then arrives in the inbox.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: the lab wait is invisible - availableAt and turnaroundBusinessDays are stored on the record but no field chip or pending card shows the sample or its expected day, and no inbox entry announces the result; results: the latency is a real 1-3 business-day draw, the record persists on the field even if the hand quits (stage-9), and FW-01 swaps the OPERATOR_EXHAUSTED enabling tool between hire_worker and set_worker_schedule',
    );
    await expect(office.getByText(/Results in 1-3 days/i)).toBeVisible();
  });

  test('Going over eight hours shows the fatigue consequence before commitment and recovers overnight.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: no preview shows the fatigue consequence of an over-eight-hour assignment (only a base-wage warning), and no overnight recovery (12 points) is reported; results: fatigue is 5 x max(0, hours - 8) with 12 points recovered at Night (stage-4)',
    );
    await expect(office.getByText(/Fatigue \d+ → \d+/)).toBeVisible();
  });

  test('A blocked assignment names the reason and offers the next valid action.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: no assignment can be blocked in this view, and no reason with a next valid action is printed for one',
    );
    await expect(office.getByText(/next valid action/i)).toBeVisible();
  });

  test('Injured or absent hands never silently drop queued work; it stays visible and reassignable.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText('Reassignment hints')).toBeVisible();
    test.fail(
      true,
      'gap: the reassignment hint is text only (worker, task, reason) - there is no Reassign button beside it, so queued work cannot be moved from the card',
    );
    await expect(
      office.getByRole('button', { name: /Reassign task/ }),
    ).toBeVisible();
  });

  test("The work order dialog's hand picker is a picker with disabled reasons, and hours are bounded by the shift cap with a unit and a default.", async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: there is no work-order dialog with a hand picker or a bounded hours stepper - the guided task wizard offers hands one at a time with no hours control',
    );
    await expect(office.getByRole('combobox', { name: /hand/i })).toBeVisible();
    await expect(office.getByRole('spinbutton', { name: /hours/i })).toBeVisible();
  });

  test('The confirm block shows the hours breakdown (including onboarding), cost, fatigue before → after and the outcome before commitment, and ends in a receipt.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: there is no confirm block with an hours breakdown, cost, fatigue before → after or field outcome, and no receipt with Assign another / Done',
    );
    await expect(office.getByText(/fatigue before → after/i)).toBeVisible();
  });

  test('A pending soil test reads `Results pending (day N of M)`, never 0 nutrients, and stays visible until it lands.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: no soil sample is drawn anywhere, so the nutrient panel cannot distinguish a pending test from a zero reading',
    );
    await expect(office.getByText(/Results pending \(day \d+ of \d+\)/)).toBeVisible();
  });

  test('The dialog is axe clean, keyboard-complete (Enter, Escape, focus return), and overflow-free at 360 px.', async ({
    page,
  }) => {
    await openPeople(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no work-order dialog to open (the guided task lives inside the office dialog), and its buttons are size="sm" (28 px)',
    );
    await axeClean(page, { dialog: true });
    await expect(
      page.getByRole('dialog', { name: /Work order/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: vague instructions add the multiplier, a tired hand is blocked with reassignment, and a no-show keeps the task on the board.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText('Reassignment hints')).toBeVisible();
    test.fail(
      true,
      'gap: instructions are not part of any assignment here, no tired hand is blocked, and the task board has no no-show card (TASK_VAGUE and TASK_NO_SHOW have no player text); results: VAGUE_HOURS_MULTIPLIER is 1.5 and is charged both on the chore hours and on crew capacity (FW-04)',
    );
    await expect(office.getByText(/vague instructions add/i)).toBeVisible();
  });
});
