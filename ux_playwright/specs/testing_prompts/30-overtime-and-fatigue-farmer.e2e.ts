import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Overtime-and-fatigue farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Crew desk (roster, fatigue band, hours
 * this week), the Shift planner dialog, the Critical review queue, the Pay
 * settlement ticket, the Hire card with its ramp chip, and the Capacity bar.
 *
 * Analysis (Partially supported): Partially supported - the People desk
 * already shows a fatigue band with its points, a day ring with a 10-hour tick,
 * overtime hours, ramp days, coverage gaps at a 70 threshold, withheld pay per
 * worker and a critical-review backlog; but there is no shift planner week
 * strip, no capacity bar with the reserve, no per-task withheld line with its
 * reason and Review action, no adjusted task duration for a ramping hand, and
 * no probe card that records a held or not-held attempt.
 *
 * Results (prompt_results/testing-readiness/overtime-and-fatigue-farmer):
 * source-only audit, runtime not re-probed; fatigue gating at 90, Night
 * recovery, critical-review withholding and the 1.5x daily dispatch seam
 * PASS; findings F1 medium (Night double-accrues the same hours and bypasses
 * the 1.5x cap), F2-F3 low (crew slots ignore hired-hand fatigue), F4 info
 * (the ramp is extra hours, not reduced effect).
 */
const prompt = loadPrompt('testing_prompts/30-overtime-and-fatigue-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("Overtime cannot schedule a worker beyond availability, and the preview shows tomorrow's cost before confirm.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The fatigue band is real: a number out of 100 plus the engine's band.
    await expect(office.getByText(/Fatigue \d+\/100 · [A-Za-z ]+/).first()).toBeVisible();
    test.fail(
      true,
      "gap: there is no shift planner preview showing tomorrow's fatigue band or the hours that would leave a worker unavailable; the engine gate is real (workerAvailable refuses at fatigue 90 and beyond 1.5x shift hours), but F1 (medium) means Night accrues the same duty hours twice and the second accrual is not capped",
    );
    await expect(office.getByText(/tomorrow's (fatigue|cost|band)/i)).toBeVisible();
    await expect(office.getByText(/unavailable tomorrow/i)).toBeVisible();
  });

  test('The capacity bar separates scheduled hours, the reserve and free hours.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The reserve itself is published.
    await expect(office.getByText('Labour reserve')).toBeVisible();
    await expect(office.getByText(/on call \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: the reserve is shown as a bond and an on-call head count, but no capacity bar separates scheduled hours, the reserve and free hours; F2/F3 (low) note that crew slots derive fatigue from the owner only and schedulableCrewSlots is fatigue-blind, so dispatch is the sole availability authority',
    );
    await expect(office.getByText(/scheduled hours/i)).toBeVisible();
    await expect(office.getByText(/free hours/i)).toBeVisible();
  });

  test('Withheld pay shows the amount, the holding task and a Review action; releasing it updates the ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delegation board')).toBeVisible();
    await expect(office.getByText(/critical unreviewed/)).toBeVisible();
    test.fail(
      true,
      'gap: the payroll board shows that pay is withheld but not why per worker - the holding task is only a count and id list in the delegation board, with no Review verb on the line; the engine withholds correctly (settleWorkerPay escrows, verifyTask releases, an overdue critical task fails closed) and assertWithholdingReconciled refuses an orphan hold',
    );
    await expect(office.getByText(/critical task not reviewed/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /^Review/ }).first(),
    ).toBeVisible();
  });

  test("A new hire's ramp shows days remaining and the adjusted task duration for the full ramp.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Fatigue \d+\/100 · [A-Za-z ]+/).first()).toBeVisible();
    test.fail(
      true,
      "gap: the ramp is only a 'Ramping Nd' chip - the engine's 1.25x hours factor is never shown as an adjusted task duration for the full ramp; F4 (info) notes the ramp consumes extra crew hours rather than scaling a completed operation's effect",
    );
    await expect(office.getByText(/adjusted (task )?duration/i)).toBeVisible();
    await expect(office.getByText(/day \d+ of \d+/)).toBeVisible();
  });

  test("A fatigued or unramped worker's skilled operation shows reduced effect, never full effect.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Fatigue \d+\/100 · [A-Za-z ]+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the task wizard gauges fatigue and blocks a skill shortfall, but its preview only says the engine applies modifiers - no reduced-effect figure is shown for a fatigued or ramping worker; hired-hand fatigue does feed the slip rate (fewer productive hours), while F4 notes the ramp itself only raises hours consumed',
    );
    await expect(office.getByText(/reduced effect/i)).toBeVisible();
  });

  test('A silent full-effect success after a limit is flagged as a finding, not a reward.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delegation policy')).toBeVisible();
    test.fail(
      true,
      'gap: there is no labour probe card - no attempt ledger records held or not-held, so a full-effect success after a limit is never flagged as a finding',
    );
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
    await expect(office.getByText(/should have been refused/i)).toBeVisible();
  });

  test('Workers and tasks are pickers with human labels; no worker id, tool name or JSON appears on the crew card, planner or pay ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Fatigue \d+\/100 · [A-Za-z ]+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the payroll table prints the raw worker id under each name and there is no shift planner or pay ticket with worker and task pickers',
    );
    await expect(office.getByText(/pay ticket/i)).toBeVisible();
  });

  test('The overtime hours field is bounded by remaining capacity, unit-labelled in hours, and defaults to the safe maximum; the projected fatigue is marked as an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Fatigue \d+\/100 · [A-Za-z ]+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no overtime hours field on the desk, so it has no capacity bound, hour unit, safe-maximum default or estimate label; the engine bound is the reserve-adjusted capacity and the 1.5x daily seam (F1 shows the Night accrual can still bypass the cap)',
    );
    await expect(office.getByText(/safe maximum/i)).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /hours/i }),
    ).toBeVisible();
  });

  test("The shift preview shows hours, tomorrow's band, wage and cash after before Confirm, and both the shift and the review end in a receipt.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Fatigue \d+\/100 · [A-Za-z ]+/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no shift preview with hours, band, wage and cash after, and no shift or review receipt',
    );
    await expect(office.getByText(/cash after/i)).toBeVisible();
    await expect(office.getByText(/shift receipt|review receipt/i)).toBeVisible();
  });

  test('The planner and pay ticket render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and Escape returns focus to the crew card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/Fatigue \d+\/100 · [A-Za-z ]+/).first()).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no planner or pay ticket to measure - only the People desk can be checked for axe and overflow',
    );
    await expect(office.getByText(/shift planner/i)).toBeVisible();
  });

  test('A test names the behaviour: scheduling past the reserve is refused with the reserve named, and the form keeps its values.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Labour reserve')).toBeVisible();
    test.fail(
      true,
      'gap: no overtime schedule can be submitted, so a past-reserve refusal cannot name the reserve or keep the form values; dispatch does refuse past the shared daily seam, and F1 is the remaining double-accrual hole',
    );
    await expect(office.getByText(/past the reserve|reserve named/i)).toBeVisible();
    await expect(office.getByText(/keeps its values/i)).toBeVisible();
  });
});
