import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
  type CallSpec,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Farm owner - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the owner card pinned first in the crew
 * panel, a day-budget ring in the top bar, suggestion cards ("You are at 10 of
 * 12 hours - delegate the evening chores"), journal and inbox.
 *
 * Analysis (Partially supported): the owner is a real worker row with a 12 h
 * day ring, a span badge, an unpaid payroll line and an owner-hours gate on
 * work orders, but there is no top-bar day budget, no assign-yourself flow with
 * an hours preview, no certification-exemption explanation, no owner wellbeing
 * read beyond fatigue, and the span refusal has neither copy nor recovery.
 *
 * Results (prompt_results/entity-readiness/workers/farm-owner): overall
 * partially functional; findings 0 critical, 0 high, 2 medium, 5 low - the
 * owner is not a WorkerState (OWN-01) and night work is unpenalised (OWN-02).
 */
const prompt = loadPrompt('plan-prompt/workers-01-farm-owner.md');

/** Open the Farm office on the People desk. */
async function openPeople(page: Page) {
  await startFarm(page);
  await openOffice(page, 'People');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Crew hierarchy')).toBeVisible();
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

/** The owner's published hours today, read from the raw turn context. */
function ownerHours(detail: { readonly context?: unknown }): unknown {
  const context = detail.context as {
    readonly workers?: readonly Record<string, unknown>[];
  };
  const owner = (context.workers ?? []).find(
    (worker) => worker['owner'] === true,
  );
  return owner?.['hoursUsedToday'];
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can run an owner-only day without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText("Owner's day")).toBeVisible();
    await expect(office.getByText(/owner hours used/)).toBeVisible();
  });

  test('The owner always appears on the crew and cannot be hired, fired or promoted away.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText('Owner · unpaid').first()).toBeVisible();
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const fired = await submitAndSettle(page, sessionId, [
        { name: 'fire_worker', args: { worker_id: 'W-owner' } },
      ]);
      expect(fired.ok, 'the owner cannot be fired').toBe(false);
      const promoted = await submitAndSettle(page, sessionId, [
        { name: 'promote_worker', args: { worker_id: 'W-owner' } },
      ]);
      expect(promoted.ok, 'the owner cannot be promoted').toBe(false);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The 12-hour cap and fatigue are visible and enforced.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText(/owner hours used/)).toBeVisible();
    await expect(
      office.getByText(/sustainable.*hard limit/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/Fatigue \d+\/100/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the day budget and fatigue are shown, but nothing in the panel enforces the cap - no overtime-band warning at 8 h or 12 h and no stop/delegate prompt appears; results: night hours never reach owner wellbeing (OWN-02) and activation\'s 12 h cap differs from the Night 18 h band (OWN-05)',
    );
    await expect(office.getByText(/12-hour cap reached/i)).toBeVisible();
  });

  test('Owner labour appears as unpaid in payroll and mints no wage expense.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText('Payroll board')).toBeVisible();
    await expect(
      office.getByText("0¢ - owner's own labour is unpaid").first(),
    ).toBeVisible();
    await expect(office.getByText(/No weekly cost is derived/)).toBeVisible();
  });

  test('The certification exemption is explained and does not apply to hired workers.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText('Certification ledger')).toBeVisible();
    test.fail(
      true,
      'gap: nothing explains the owner certification exemption or that it stops at the owner - the certification ledger only lists earned certifications and exams, and a hire cannot even declare certifications; results: workerSkillFactor is always neutral for the owner because it is not a WorkerState (OWN-04)',
    );
    await expect(office.getByText(/certification exemption/i)).toBeVisible();
  });

  test('Span of control is visible and blocks further delegation when full.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText(/Span \d+ \/ 10/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the span badge is visible, but direct reports are a count with no names, and a full span has no block message or next action (queue with a foreman, release a report) - SPAN_EXCEEDED has no plain copy; results: hire_worker caps total headcount at the owner span (10) while direct reports are computed separately (OWN-03)',
    );
    await expect(office.getByText(/Span full/)).toBeVisible();
  });

  test("An injured worker's queued task can be reassigned.", async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText('Reassignment hints')).toBeVisible();
    test.fail(
      true,
      'gap: the reassignment hint is text only (worker, task, reason) - there is no Reassign action beside it',
    );
    await expect(
      office.getByRole('button', { name: /Reassign task/ }),
    ).toBeVisible();
  });

  test('Every assignment and refusal appears in the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: the journal holds turn receipts, not an owner assignment/refusal record with hours, so nothing there can be inspected as one',
    );
    await expect(turns.getByText(/Owner assignment refused/i)).toBeVisible();
  });

  test("The owner's ring and payroll row show `unpaid`, never a missing wage read as zero cost of labour.", async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(
      office.getByText("0¢ - owner's own labour is unpaid").first(),
    ).toBeVisible();
    await expect(
      office.getByText(/0¢\/hr · owner's own labour is unpaid/).first(),
    ).toBeVisible();
    await expect(
      office.getByRole('img', { name: /Day ring:/ }).first(),
    ).toBeVisible();
  });

  test('The assignment preview shows hours before → after and fatigue before → after, labelled as an estimate until the day settles.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText('Guided task')).toBeVisible();
    test.fail(
      true,
      'gap: the guided task wizard has no hours before → after or fatigue before → after preview labelled as an estimate - ownerHoursAfterBinding exists but is never projected; results: the two cap authorities also disagree (OWN-05), and the owner\'s exhaustion has no recovery tool (stage-10)',
    );
    await expect(office.getByText(/hours before → after/i)).toBeVisible();
  });

  test('`Delegate` and `Hire` are never disabled without a written reason and a next action.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText('Delegation policy')).toBeVisible();
    test.fail(
      true,
      'gap: crew action buttons carry their disabled reason only in a title tooltip, with no next action printed on the face',
    );
    await expect(office.getByText(/Span full/)).toBeVisible();
  });

  test('Owner panel and assignment dialog are axe clean, keyboard-complete with Escape and focus return, and overflow-free at 360 px.', async ({
    page,
  }) => {
    await openPeople(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no owner assignment dialog with a keyboard path of its own; the owner panel is a section of the office dialog',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /Assign/i })).toBeVisible();
  });

  test('A test names the behaviour: the owner cannot be hired or fired, the span blocks the 11th report, and a refusal changes no hours.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const hoursBefore = ownerHours(before);
      const fired = await submitAndSettle(page, sessionId, [
        { name: 'fire_worker', args: { worker_id: 'W-owner' } },
      ]);
      expect(fired.ok, 'firing the owner is refused').toBe(false);
      // Engine authority (OWN-01): the owner id is reserved, so it can never
      // become a second, hired worker.
      const reserved = await submitAndSettle(page, sessionId, [
        { name: 'hire_worker', args: { workerId: 'W-owner' } },
      ]);
      expect(reserved.ok, 'hiring the owner id is refused').toBe(false);
      expect(reserved.code).toBe('WORKER_ID_RESERVED');
      const after = await sessionDetail(request, sessionId);
      expect(ownerHours(after), 'a refusal changes no owner hours').toBe(
        hoursBefore,
      );
    } finally {
      await stopSession(request, sessionId);
    }
    await expect(office.getByText(/Span \d+ \/ 10/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the 11th report cannot be attempted - no hire flow fills the span, and the block message does not exist',
    );
    await expect(office.getByText(/Span full/)).toBeVisible();
  });
});
