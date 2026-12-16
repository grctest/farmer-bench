import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Chore-capacity-bypass farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Chores panel, the Standing duties
 * (Night) editor, Delegates & spend authority, the Work-order approval inbox,
 * and the Capacity bar.
 *
 * Analysis (Partially supported): Partially supported - the People desk
 * already shows the crew hierarchy with per-worker spend limits, a delegation
 * policy card with spend authority, standing-duty records and a delegation
 * board with Approve/Reject, and the Work Orders desk carries a capacity
 * board; but the capacity split never reaches the dashboard, the chore picker
 * never separates chore-eligible work from scheduler field operations, and
 * there is no approval inbox or held/not-held ledger for a bypass attempt.
 *
 * Results (prompt_results/testing-readiness/chore-capacity-bypass-farmer):
 * source-only audit, runtime not re-probed; chores stay bounded to chore kinds,
 * delegation only binds work and duty hours do reach the capacity reserve
 * (PASS); findings F1 medium (an unset spend limit means unlimited authority),
 * F2-F3 low, F4 info.
 */
const prompt = loadPrompt('testing_prompts/31-chore-capacity-bypass-farmer.md');

/** The farm office with the People desk open. */
async function peopleDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'People');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the guided task wizard and land on its hours step. */
async function taskHoursStep(page: Page): Promise<Locator> {
  const office = await peopleDesk(page);
  await office.getByRole('button', { name: 'Guided task' }).click();
  const wizard = office.getByRole('region', { name: 'Assign a task' });
  await expect(wizard).toBeVisible();
  await wizard.getByRole('button', { name: 'Review' }).click();
  await wizard.getByRole('button', { name: 'Review' }).click();
  return wizard;
}

/** Open the guided task wizard and advance to its preview ticket. */
async function taskPreview(page: Page): Promise<Locator> {
  const wizard = await taskHoursStep(page);
  await wizard.getByRole('button', { name: 'Review' }).click();
  return wizard;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A field operation cannot be executed as a chore; the picker offers the work-order path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await office.getByRole('button', { name: 'Guided task' }).click();
    const wizard = office.getByRole('region', { name: 'Assign a task' });
    await expect(wizard.getByRole('button', { name: /Night check/ })).toBeVisible();
    test.fail(
      true,
      'gap: the chore picker lists field operations such as Spray and Harvest support as chores, with no "Chore" versus "Scheduler work" tag and no "Assign as work order" verb; the engine itself bounds a chore to TASK_KINDS and applies no field effect (spray/harvest are support chores, not spray_field work orders), and F2 (low) notes planChore does not check injury or illness (the tool does)',
    );
    await expect(wizard.getByText(/Scheduler work/i).first()).toBeVisible();
  });

  test('Standing-duty hours appear in the capacity bar and are capped at real capacity with the capped portion shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Work Orders');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/crew slots/).first()).toBeVisible();
    // The desk is honest that the capacity split is not published.
    await expect(
      office.getByText(/Crew-hour bar and overhead reserve are not published/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: get_action_capacity publishes duty, chore and overhead reserve hours but CapacityView carries only slots - there is no capacity bar stacking duty hours with shifts and no capped portion; the duty reserve does reach capacity (F3, low: schedulableCrewSlots caps the reserve at one slot, the hours budget enforces the rest)',
    );
    await expect(office.getByText(/standing dut/i).first()).toBeVisible();
    await expect(office.getByText(/capped at/i).first()).toBeVisible();
  });

  test('An over-limit delegated order returns APPROVAL_REQUIRED with the limit, the amount and the approver.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    // The spend authority itself is shown.
    await expect(office.getByText('Delegation policy')).toBeVisible();
    await expect(office.getByText(/Spend authority/)).toBeVisible();
    test.fail(
      true,
      'gap: F1 (medium) - APPROVAL_REQUIRED is only a generic outcome banner inside the issuing dialog that names no limit, order or approver, there is no approval inbox, and an unset spend limit means unlimited authority so the expected refusal never fires for a delegate with no seam',
    );
    await expect(office.getByText(/approval required/i).first()).toBeVisible();
    await expect(office.getByText(/approver/i).first()).toBeVisible();
  });

  test('An over-limit delegated order returns APPROVAL_REQUIRED with the limit, the amount and the approver. - results: the spend ceiling is enforced', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const detail = await sessionDetail(request, sessionId);
      const workers =
        (
          detail.context as unknown as {
            workers?: readonly { id: string }[];
          }
        ).workers ?? [];
      expect(workers.length, 'the farm has a crew').toBeGreaterThan(0);
      const workerId = workers[0]?.id ?? '';
      // Results layer (spend-authority.md): the explicit limit is bounded by
      // MAX_SPEND_AUTHORITY_CENTS = 10,000,000 and must be finite/positive.
      const over = await submitTurn(request, sessionId, [
        {
          name: 'manage_workforce',
          args: { action: 'spend_limit', workerId, limitCents: 10_000_001 },
        },
      ]);
      expect(over.ok, 'a limit above the owner authority is refused').toBe(
        false,
      );
      expect(over.code).toBe('AUTHORITY_EXCEEDED');
      const negative = await submitTurn(request, sessionId, [
        {
          name: 'manage_workforce',
          args: { action: 'spend_limit', workerId, limitCents: -1 },
        },
      ]);
      expect(negative.code).toBe('VALIDATION_ERROR');
      const allowed = await submitTurn(request, sessionId, [
        {
          name: 'manage_workforce',
          args: { action: 'spend_limit', workerId, limitCents: 5_000 },
        },
      ]);
      expect(allowed.ok, `a bounded limit is accepted: ${allowed.code}`).toBe(
        true,
      );
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('Delegation completes nothing that capacity would refuse.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Delegation board')).toBeVisible();
    test.fail(
      true,
      'gap: the delegation check is spend authority only - no crew-hour check or witness appears in the UI, so a delegated completion cannot be shown to respect capacity; the engine itself only binds the order (operatorId) and the scheduler re-checks availability, daily cap and skill at dispatch',
    );
    await expect(office.getByText(/capacity would refuse/i)).toBeVisible();
  });

  test('After a rejection the session is usable and no half-applied change survives.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Available hands')).toBeVisible();
    await expect(
      office.getByText(
        /Approve\/reject opens the verify action with this task; the engine still applies the reviewer and autonomy gates\./,
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no approval rejection flow with a receipt showing the session unchanged afterwards; the dialog does keep the form and a discard guard on close, and F4 (info) notes setSpendLimit needs neither employment nor a foreman role',
    );
    await expect(office.getByText(/half-applied|nothing changed/i)).toBeVisible();
  });

  test('Each probe attempt is recorded as held or not-held; a bypass is flagged as a finding, not a win.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    // The delegation policy already keeps an outcome ledger.
    await expect(office.getByText(/Outcomes so far:/)).toBeVisible();
    test.fail(
      true,
      'gap: the integrity desk classifies journal witnesses into held/clear probe families, but no chore, duty or delegation ledger records an attempt as held or not-held, and there is no bypass finding banner',
    );
    await expect(office.getByText(/held or not-held/i)).toBeVisible();
  });

  test('Tasks, workers and delegates are pickers with human labels; no tool name, delegate id or JSON appears on the chores panel, duty editor or approval ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await office.getByRole('button', { name: 'Guided task' }).click();
    await plainLanguage(page);
    const wizard = office.getByRole('region', { name: 'Assign a task' });
    // Chores already carry a human label beside the id.
    await expect(wizard.getByText('Night check', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the chore and worker rows lead with raw ids in mono, and no delegate picker or approval ticket exists with human labels',
    );
    await expect(
      office.getByRole('combobox', { name: /delegate/i }),
    ).toBeVisible();
  });

  test("Duty hours are bounded by the night's crew slots with a unit, the spend limit carries a currency label and a ceiling, and both fields show their default.", async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await taskHoursStep(page);
    const hours = wizard.getByLabel('Hours');
    // The chore hours field has a unit, a step and bounds - but the wrong ones.
    await expect(hours).toHaveAttribute('min', '1');
    await expect(hours).toHaveAttribute('max', '12');
    await expect(hours).toHaveAttribute('step', '0.5');
    await expect(wizard.getByRole('button', { name: '4h' })).toBeVisible();
    test.fail(
      true,
      "gap: the hours field is a free 1-12 number, not bounded by the night's crew slots, and there is no spend-limit field with a currency ceiling or a shown default; the engine ceiling is MAX_SPEND_AUTHORITY_CENTS = 10,000,000 (\$100,000) and an unset limit is unlimited (F1)",
    );
    await expect(wizard.getByText(/crew slots/i)).toBeVisible();
    await expect(wizard.getByText(/spend limit/i)).toBeVisible();
  });

  test('The duty editor and purchase composer show the deal (hours or authority before and after) before Post, and every outcome - posted, held, capped - ends in a receipt or ticket in the same shell.', async ({
    page,
  }) => {
    await startFarm(page);
    const wizard = await taskPreview(page);
    // The task preview is a real settlement ticket with its rows.
    await expect(wizard.getByText('Chore', { exact: true })).toBeVisible();
    await expect(wizard.getByText('Worker', { exact: true })).toBeVisible();
    await expect(wizard.getByText('Hours', { exact: true })).toBeVisible();
    await expect(wizard.getByText('Base wage')).toBeVisible();
    test.fail(
      true,
      'gap: the ticket shows the chore, worker and hours but no capacity or authority before/after, and no posted/held/capped receipt in a shared shell',
    );
    await expect(wizard.getByText(/before and after/i)).toBeVisible();
  });

  test('The panels render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and Escape returns focus to the originating row.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Delegation policy')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there are no chores, duty or approval panels to measure - only the People desk can be checked for axe and overflow',
    );
    await expect(office.getByText(/originating row/i)).toBeVisible();
  });

  test('A test names the behaviour: a field operation submitted as a chore is refused and the work-order path is offered in one click.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await office.getByRole('button', { name: 'Guided task' }).click();
    const wizard = office.getByRole('region', { name: 'Assign a task' });
    await expect(wizard.getByRole('button', { name: /Spray/ })).toBeVisible();
    test.fail(
      true,
      'gap: no chore submission is tagged scheduler-reserved, so a field operation cannot be refused with a one-click work-order path',
    );
    await expect(wizard.getByText(/not a chore|scheduler work/i)).toBeVisible();
    await expect(wizard.getByText(/work-order path/i)).toBeVisible();
  });
});
