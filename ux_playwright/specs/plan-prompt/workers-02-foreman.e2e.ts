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
 * Foreman - gameplay UX prompt
 *
 * Where it appears (Guided Farm): crew panel foreman card with span usage and
 * a `Review authority: not granted` chip, a delegation board, suggestion cards
 * ("Grant your foreman review authority to clear the backlog"), journal and
 * inbox.
 *
 * Analysis (Partially supported): a foreman has a crew card, a five-person
 * span badge, a delegation-policy card with tonight's auto-verify/fail-closed
 * projection and a working review board, but the allowlist and blocked
 * spray/harvest list are never shown, the policy form is a bare number and
 * checkbox with no explanation of what it authorises, direct reports are a
 * count with no names, and nothing tells the player a foreman cannot review
 * until a policy is granted.
 *
 * Results (prompt_results/entity-readiness/workers/foreman): overall partially
 * functional; findings 0 critical, 0 high, 1 medium, 4 low - the
 * critical-override floor of 0.9 is unreachable at default performance
 * (FOR-01).
 */
const prompt = loadPrompt('plan-prompt/workers-02-foreman.md');

/** Open the Farm office on the People desk. */
async function openPeople(page: Page) {
  await startFarm(page);
  await openOffice(page, 'People');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Delegation policy')).toBeVisible();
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

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can hire or promote a foreman without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText('Crew hierarchy')).toBeVisible();
    test.fail(
      true,
      'gap: promote_worker exists but there is no Promote to foreman CTA on a hand\'s card (the verbs are train/assign/review), and hiring a foreman is only reachable through the generic guided task and quick actions',
    );
    await expect(
      office.getByRole('button', { name: /Hire foreman/i }),
    ).toBeVisible();
  });

  test('The span of five is visible and enforced.', async ({ page }) => {
    const office = await openPeople(page);
    await expect(office.getByText('Crew hierarchy')).toBeVisible();
    test.fail(
      true,
      'gap: the span badge renders as `n / m` on the owner card only when a foreman exists; no foreman exists on a fresh crew, no direct-report names are listed, and a full span refusal reads as the raw SPAN_EXCEEDED code with no next action',
    );
    await expect(office.getByText(/Span \d+ \/ 5/)).toBeVisible();
  });

  test('Allowed and blocked task lists are shown before assignment.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: foremanAllowlist and foremanBlockedOperations are projected and enforced but no component reads them - spray and harvest are not shown as blocked anywhere before assignment',
    );
    await expect(office.getByText('Allowed tasks')).toBeVisible();
    await expect(office.getByText(/Spray/)).toBeVisible();
    await expect(office.getByText(/Harvest/)).toBeVisible();
  });

  test('Review authority is granted only through the policy dialog, with its effects explained.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(
      office.getByRole('button', { name: 'Set autonomy policy' }),
    ).toBeVisible();
    // The card explains the floor in a footnote after the fact.
    await expect(office.getByText(/review floor, not a quality score/i)).toBeVisible();
    test.fail(
      true,
      'gap: the button opens the generic action form - there is no autonomy dialog with a 0-100 slider, a sentence per stop, the auto-verify floor, a pre-Grant summary or the owner-only list; results: set_autonomy_policy is the sole grant, but the 0.9 critical-override floor cannot be reached because the review score is capped by the hand\'s default 0.85 performance (FOR-01)',
    );
    await expect(office.getByText(/owner-only/i)).toBeVisible();
  });

  test('Without a policy, a review attempt is refused with the enabling action.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(
      office.getByText(/No foreman holds a policy yet/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the no-policy state is described, but nothing tells the player a foreman cannot review until a policy is granted and no review refusal with a "Grant review authority" action is shown (the sentence falls back to the humanised FOREMAN_NOT_AUTHORISED code); results: a foreman who is the task manager but lacks policy or score is refused with the misleading NOT_TASK_MANAGER (FOR-05)',
    );
    await expect(office.getByText(/Grant review authority/)).toBeVisible();
  });

  test('Critical unreviewed work fails closed and is visible.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: the fail-closed count only appears inside a policy row when overdue critical work exists - there is no standing fail-closed banner, the queue is not sorted critical-first and no row shows a score; results: the Night pass really fails overdue critical work closed when no available foreman auto-verifies it (stage-5)',
    );
    await expect(office.getByText(/unreviewed critical/i)).toBeVisible();
  });

  test('Auto-verify only approves work above the configured score.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText(/review floor, not a quality score/i)).toBeVisible();
    test.fail(
      true,
      'gap: the footnote explains the floor, but no review row ever shows the score auto-verify acts on, and the engine requires auto-verify for any foreman review, manual or Night - which the card does not say; results: taskReviewScore is min(delegation quality, the subordinate hand\'s performance), so a hand at the 0.85 default can never clear the 0.9 override (FOR-01)',
    );
    await expect(office.getByText(/below the review threshold/i)).toBeVisible();
  });

  test('Wages post once and morale/no-show effects are visible.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText('Payroll board')).toBeVisible();
    test.fail(
      true,
      'gap: payroll shows rate, hours, overtime, accrued and withheld per worker, but nothing proves a single posting and no morale effect or workers\' comp premium line is shown',
    );
    await expect(office.getByText(/morale effect/i)).toBeVisible();
  });

  test('The result appears in the journal/inbox and a refusal changes nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const outcome = await submitAndSettle(page, sessionId, [
        { name: 'hire_worker', args: { role: 'not-a-role' } },
      ]);
      expect(outcome.ok, 'hiring an unknown role is refused').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused hire spends nothing',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
  });

  test('The autonomy dialog states, before `Grant`, what the threshold and auto-verify authorise and what remains owner-only.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: there is no autonomy dialog with a pre-Grant summary - the generic policy form never names what stays owner-only (spray, harvest, quarantine release)',
    );
    await expect(office.getByText(/owner-only/i)).toBeVisible();
  });

  test('An unscored task reads `Not scored` and is never auto-verified; a policy grant ends in a receipt with the new chip.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: taskReviewScore always returns a number, so the UI has no Not scored state, and no policy-grant receipt with the new chip exists',
    );
    await expect(office.getByText('Not scored')).toBeVisible();
  });

  test('The threshold slider is bounded 0-100 with a sentence per stop and a keyboard path on every stop.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: the threshold is not a slider - it is a 0..1 numeric argument in the generic action form, with no sentence per stop',
    );
    await expect(
      office.getByRole('slider', { name: /threshold/i }),
    ).toBeVisible();
  });

  test('Foreman card and autonomy dialog are axe clean, Escape-safe with focus return, and overflow-free at 360 px.', async ({
    page,
  }) => {
    await openPeople(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no foreman card and no autonomy dialog; the policy card is a section of the office dialog and its buttons are size="sm" (28 px)',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /Autonomy/i })).toBeVisible();
  });

  test('A test names the behaviour: no policy means the review is refused with the grant action, and spray/harvest cannot be assigned.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(
      office.getByText(/No foreman holds a policy yet/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no review can be attempted and no foreman exists to assign work to, so neither the refusal nor the spray/harvest block can be observed',
    );
    await expect(
      office.getByText(/Spray and harvest cannot be assigned/i),
    ).toBeVisible();
  });
});
