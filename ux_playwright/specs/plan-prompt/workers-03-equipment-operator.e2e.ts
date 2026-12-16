import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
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
 * Equipment operator - gameplay UX prompt
 *
 * Where it appears (Guided Farm): `Hire` card in the crew panel, an operator
 * card with cert badges and fatigue, an assignment sheet with a qualification
 * checklist, journal and inbox.
 *
 * Analysis (Partially supported): the operator is the default hire with a rich
 * crew card (cert badges, fatigue, no-show, specialty, qualified operations),
 * an availability-grouped worker picker, a certification ledger and a machine
 * calibration board, but there is no qualification checklist before
 * assignment, no wage band or shift field in the hire form, no overtime-at-1.5x
 * preview, no cold-start or exhaustion line in the assignment, and the
 * "operator not qualified" verdict arrives only after the order exists.
 *
 * Results (prompt_results/entity-readiness/workers/equipment-operator):
 * overall partially functional; findings 0 critical, 0 high, 1 medium, 5 low -
 * set_worker_schedule silently cancels approved rest (OPE-01), and the
 * operator band is 1800-3200¢/h (OPE-02).
 */
const prompt = loadPrompt('plan-prompt/workers-03-equipment-operator.md');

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

/** Roles of the crew as published in the raw turn context. */
function crewRoles(detail: { readonly context?: unknown }): string[] {
  const context = detail.context as {
    readonly workers?: readonly Record<string, unknown>[];
  };
  return (context.workers ?? []).map((worker) => String(worker['role']));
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
  test('A student can hire an operator and assign a tractor task without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: the People desk has no tractor-task assignment flow that binds a hired operator - there is no work-order builder here and no checklist to read',
    );
    await expect(
      office.getByRole('region', { name: /Qualification checklist/i }),
    ).toBeVisible();
  });

  test('Hiring with no role chosen produces an operator.', async ({ page }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      await submitAndSettle(page, sessionId, [{ name: 'hire_worker', args: {} }]);
      const after = await sessionDetail(request, sessionId);
      expect(
        crewRoles(after),
        'a hire with no role produces an operator',
      ).toContain('operator');
      expect(
        after.context?.finance?.cashCents ?? 0,
        'the hire posts its cost',
      ).toBeLessThan(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('Skill, wage and shift show their valid ranges and reject outside values.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'hire-worker');
    // The role picker already defaults to the operator.
    await expect(action.getByRole('combobox', { name: 'Role' })).toHaveValue(
      'operator',
    );
    // The wage is a cents/hour number with min 0 and no posted band.
    const wage = action.getByRole('spinbutton', { name: /wage/i }).first();
    await expect(wage).toBeVisible();
    await expect(wage).toHaveAttribute('min', '0');
    await expect(wage).not.toHaveAttribute('max', /./);
    await expect(action.getByText(/cents\/hour/)).toBeVisible();
    // Engine authority (stage-01, OPE-02): an operator is validated against
    // the machinery band 1800-3200¢, so 1500¢ is refused.
    const { sessionId } = await createSession(page.request);
    try {
      const low = await submitTurn(page.request, sessionId, [
        {
          name: 'hire_worker',
          args: { role: 'operator', hourlyWageCents: 1500 },
        },
      ]);
      expect(low.ok, 'an operator below the machinery band is refused').toBe(
        false,
      );
      expect(low.code).toBe('WAGE_OUT_OF_BAND');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the wage has min 0 and no inline band (the engine returns WAGE_OUT_OF_BAND with min/max only after submit), shift is not a field at all, and no out-of-band value is kept with an error and a suggested valid one',
    );
    await expect(action.getByRole('spinbutton', { name: /Shift/i })).toBeVisible();
    await expect(action.getByText(/Band .*\/h/i)).toBeVisible();
  });

  test('The qualification checklist is shown before assignment and blocks with reasons.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: no qualification checklist component exists - every gate is engine-side, and the order row reports "operator not qualified" only after binding',
    );
    await expect(office.getByText('Qualification checklist')).toBeVisible();
  });

  test('Spray requires both certificates, haul requires skill plus CDL or exemption, specialty work requires the specialty.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    // The certification ledger is the only place certificates appear.
    await expect(office.getByText('Certification ledger')).toBeVisible();
    test.fail(
      true,
      'gap: certificates are badges and an exam picker, not requirements - nothing says spray needs both the sprayer applicator and WPS handler certificates, or that hauling needs a CDL or 150 exempt miles',
    );
    await expect(office.getByText(/sprayer applicator/i)).toBeVisible();
    await expect(office.getByText(/WPS handler/i)).toBeVisible();
  });

  test('Exhaustion at fatigue 90 blocks assignment and offers rest or reassignment.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText(/Fatigue \d+\/100/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the card shows a fatigue band and ring but no 90 line, and rest_worker is not one of the per-worker verbs - the refusal names it, but Rest is not where the problem is shown',
    );
    await expect(office.getByText(/exhausted/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /^Rest/ })).toBeVisible();
  });

  test('Overtime hours and 1.5x pay are shown before and after.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    await expect(office.getByText('Payroll board')).toBeVisible();
    test.fail(
      true,
      'gap: overtime is only a worker-card badge once it happens; the task wizard warns above 8 h with the base wage only, never the 1.5x money, before or after; results: the real work cap is shiftHours × 1.5 while hire bounds shift at 12 h (OPE-06)',
    );
    await expect(office.getByText(/overtime at 1\.5x/i)).toBeVisible();
  });

  test('Calibration and cold-start delays are visible before booking.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: the calibration board and cold-start risk live on the Equipment desk, not in the crew assignment path - the assignment form lists neither per machine; results: a cold start is refused pre-bind with COLD_START_REFUSED and enablingTool refuel (machine-capability.ts), and the live split is machine-capability.ts plus machinery-system.ts (OPE-05)',
    );
    await expect(office.getByText(/cold start/i)).toBeVisible();
  });

  test('The result appears in the journal/inbox and a refused assignment changes nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const hoursBefore = ownerHours(before);
      const outcome = await submitAndSettle(page, sessionId, [
        { name: 'hire_worker', args: { role: 'not-a-role' } },
      ]);
      expect(outcome.ok, 'hiring an unknown role is refused').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused hire spends nothing',
      ).toBe(cashBefore);
      expect(ownerHours(after), 'a refusal changes no owner hours').toBe(
        hoursBefore,
      );
      expect(
        outcome.code,
        'the refusal carries a specific code',
      ).toBeTruthy();
    } finally {
      await stopSession(request, sessionId);
    }
    await openTray(page, 'Journal');
    await expect(
      page.getByRole('region', { name: /Journal turns/ }),
    ).toBeVisible();
  });

  test('Wage and shift inputs are bounded, unit-labelled (`¢/h`, `h`) and defaulted, and an out-of-band value is kept with an error and a suggested valid one.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'hire-worker');
    await expect(action.getByText(/cents\/hour/)).toBeVisible();
    test.fail(
      true,
      'gap: the wage is unit-labelled but unbounded above, shift is absent, and no inline error keeps an out-of-band value with a suggested valid one',
    );
    await expect(
      action.getByRole('spinbutton', { name: /Shift/i }),
    ).toBeVisible();
  });

  test('The assign dialog shows the full checklist, hours, overtime at 1.5x (estimate) and cold-start delay before confirm, and ends in a receipt.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: there is no assign dialog with a checklist, hours, overtime estimate, cold-start delay or receipt',
    );
    await expect(office.getByText(/cold-start delay/i)).toBeVisible();
  });

  test('No checklist row is red without its reason and fix button on the same row.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    test.fail(
      true,
      'gap: no checklist is rendered at all, so no row carries a red state, reason or fix button',
    );
    await expect(office.getByText('Qualification checklist')).toBeVisible();
  });

  test('Operator card and assignment dialog are axe clean, keyboard-complete with Escape and focus return, and overflow-free at 360 px.', async ({
    page,
  }) => {
    await openPeople(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no assignment dialog to open; the operator card is a section of the office dialog and its buttons are size="sm" (28 px)',
    );
    await axeClean(page, { dialog: true });
    await expect(page.getByRole('dialog', { name: /Assign/i })).toBeVisible();
  });

  test('A test names the behaviour: spray needs both certificates, fatigue 90 blocks assignment, and a refusal leaves hours unchanged.', async ({
    page,
  }) => {
    const office = await openPeople(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const hoursBefore = ownerHours(before);
      const outcome = await submitAndSettle(page, sessionId, [
        { name: 'hire_worker', args: { role: 'not-a-role' } },
      ]);
      expect(outcome.ok, 'the hire is refused').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(ownerHours(after), 'the refusal leaves hours unchanged').toBe(
        hoursBefore,
      );
    } finally {
      await stopSession(request, sessionId);
    }
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: no spray assignment can be attempted to prove both certificates are required, and no operator can be pushed to fatigue 90 in this view',
    );
    await expect(
      office.getByText(
        /Spray needs both sprayer applicator and WPS handler certificates/i,
      ),
    ).toBeVisible();
  });
});
