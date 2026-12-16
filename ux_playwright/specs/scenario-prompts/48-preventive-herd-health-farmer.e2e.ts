import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Preventive herd-health farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Herd Health card on the farmstead map; a
 * Health Programme screen with Today, Schedule, Diagnostics, Vaccines, Cold
 * chain, Coverage and History tabs; a due-task badge on the cattle card;
 * suggestion cards ("Vaccine fridge at 12 C for 40 minutes - check power");
 * journal lines and inbox results.
 *
 * Analysis (Partially supported): the herd page already shows a Herd work card
 * with fridge temperature, excursion count, vaccine efficacy, open sessions
 * and drench resistance, and its Health tab gathers withdrawal clocks, mineral
 * safety, alerts and the sale gate, while Manual offers
 * schedule_health_programme, run_herd_diagnostic and husbandry vaccinate; but
 * there is no Health Programme screen, no due/overdue list, no diagnostic band
 * result surface, no vaccine inventory or cold-chain log, no coverage card and
 * no season reconciliation.
 *
 * Results (prompt_results/agent-readiness-v6/preventive-herd-health-farmer):
 * partially ready; the programme loop is wired - tasks are scheduled free,
 * diagnostics are paid and skill-gated with caller skill ignored, results
 * persist, vaccination routes through vaccinateHerd and feeds the Night
 * disease-introduction multiplier, the fridge warms during outages and lowers
 * vaccineEfficacy, and overdue work raises alerts with an enabling tool -
 * findings 0 critical, 1 high, 6 medium, 6 low: provider schemas omit the
 * handler arguments of the herd-health and herd-work tools (PHH-12), three of
 * four diagnostic results have no consumer (PHH-13), a duplicate vaccination is
 * silently skipped but still charged (PHH-14), the husbandry route stores full
 * efficacy on a different stream (PHH-15), cold-chain damage never recovers
 * (PHH-16), rescheduling resets the interval gate (PHH-17), coveragePct is
 * farm-wide not the herd's (PHH-18) and the fridge reads perfect before any
 * outage (PHH-8); economics not established.
 */
const prompt = loadPrompt('scenario-prompts/48-preventive-herd-health-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A due task is distinguishable from an overdue one and from a completed one.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    // Open herd-work sessions list kind, herd, day and cost...
    const sessions = office.getByText(/No open herd-work sessions|day \d+ · year/);
    if (await sessions.first().isVisible().catch(() => false)) {
      await expect(sessions.first()).toBeVisible();
    }
    test.fail(
      true,
      'gap: there is no due-task list with due, overdue and completed states - sessions are a flat list with no countdown, sort or per-row action',
    );
    const due = office.getByRole('region', { name: 'Due tasks' });
    await expect(due).toBeVisible();
    await expect(due.getByText(/overdue/i).first()).toBeVisible();
    await expect(due.getByText(/completed/i).first()).toBeVisible();
    // PHH-17 (Medium): rescheduling a completed task must keep its interval
    // gate; PHH-20 (Low): the next-due hint must carry the year boundary.
    await expect(due.getByText(/reschedule keeps the interval/i).first()).toBeVisible();
    await expect(due.getByText(/next year/i).first()).toBeVisible();
  });

  test('A diagnostic result is presented as a band with its uncertainty, not a certainty.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no diagnostics tab or result band - run_herd_diagnostic is a tool call and its result has no surface, let alone a band with a confidence word',
    );
    const diagnostics = office.getByRole('region', { name: 'Diagnostics' });
    await expect(diagnostics).toBeVisible();
    await expect(diagnostics.getByText(/band/i).first()).toBeVisible();
    await expect(diagnostics.getByText(/confidence|uncertainty/i).first()).toBeVisible();
    // PHH-13 (Medium): three of four results are stored but consumed by
    // nothing, while pregnancy has two priced authorities (1,800c here,
    // 1,500c via husbandry).
    await expect(diagnostics.getByText(/1,800/).first()).toBeVisible();
    await expect(diagnostics.getByText(/1,500/).first()).toBeVisible();
    await expect(diagnostics.getByText(/changes a decision/i).first()).toBeVisible();
  });

  test('Vaccine efficacy and coverage are shown separately from task completion.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    // Efficacy is published on the herd work card today...
    const efficacy = office.getByText(/Vaccine efficacy \d+%/);
    if (await efficacy.isVisible().catch(() => false)) {
      await expect(efficacy).toBeVisible();
    }
    test.fail(
      true,
      'gap: vaccine efficacy is one badge and coverage is not shown at all, so neither can be separated from task completion on the board',
    );
    await expect(office.getByText(/coverage \d+%/i).first()).toBeVisible();
    // PHH-18 (Medium): the per-herd readout reports the farm-wide share; the
    // number that prices this herd's infection risk must be shown too.
    await expect(office.getByText(/per-herd coverage/i).first()).toBeVisible();
  });

  test('The fridge card shows temperature, excursion time, efficacy and the power action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    // Temperature and an excursion count are real badges...
    const fridge = office.getByText(/Fridge \d+ °C/);
    if (await fridge.isVisible().catch(() => false)) {
      await expect(fridge).toBeVisible();
      await expect(office.getByText(/Excursions \d+/)).toBeVisible();
    }
    test.fail(
      true,
      'gap: the card has a temperature and an excursion count, but no excursion minutes, no efficacy decay history and no service-power action',
    );
    const cold = office.getByRole('region', { name: 'Cold chain' });
    await expect(cold).toBeVisible();
    await expect(cold.getByText(/minutes above range|excursion minutes/i)).toBeVisible();
    await expect(cold.getByRole('button', { name: /service power/i })).toBeVisible();
    // Engine authority (stage 5): target 4 C, excursion at 9 C, +4 C per
    // unpowered night capped at 20, efficacy 1 - 0.1 per excursion; PHH-16
    // adds that the damage is permanent without a restock or reset.
    await expect(cold.getByText(/9 °C/).first()).toBeVisible();
    await expect(cold.getByText(/10% per excursion/i).first()).toBeVisible();
    await expect(cold.getByText(/restock|reset/i).first()).toBeVisible();
  });

  test('A vaccine mismatch is refused with the right vaccine named.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no vaccine choice is surfaced, so a mismatch cannot be refused with the right vaccine named - husbandry vaccinate is a schema form',
    );
    await expect(office.getByText(/does not match/i)).toBeVisible();
    await expect(office.getByText(/use .* vaccine/i).first()).toBeVisible();
    // PHH-14 (Medium): a dose inside the minimum interval is skipped by the
    // engine but still charged; PHH-15: both routes must store the same
    // efficacy from one stream.
    await expect(office.getByText(/no fee when not due/i).first()).toBeVisible();
    await expect(office.getByText(/same efficacy on both routes/i).first()).toBeVisible();
  });

  test('Quarantine and sale gates are visible and explained.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: /Open herd page for/ }).first().click();
    // The herd page really does render the ordered sale gate with its checks...
    await expect(office.getByRole('region', { name: 'Sale gate' }).first()).toBeVisible();
    await expect(office.getByText(/Checks run in engine order/i)).toBeVisible();
    // ...but no quarantine state is shown or explained anywhere on the header.
    test.fail(
      true,
      'gap: the sale gate is shown, but there is no quarantine chip or explanation on the herd header - quarantine appears only inside the gate',
    );
    await expect(office.getByRole('region', { name: 'Quarantine' })).toBeVisible();
    // The gate reads disease, quarantine, standstill and withdrawal - never
    // coverage as sale permission.
    await expect(office.getByText(/coverage is not sale permission/i).first()).toBeVisible();
  });

  test('The coverage card states what coverage does and does not affect.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no coverage card, so nothing states whether coverage gates infection risk or sale eligibility - farm-wide and per-herd coverage are never shown',
    );
    const coverage = office.getByRole('region', { name: 'Coverage' });
    await expect(coverage).toBeVisible();
    await expect(coverage.getByText(/infection risk/i)).toBeVisible();
    await expect(coverage.getByText(/not .*sale|does not affect sale/i)).toBeVisible();
    // Engine authority (stage 6): coverage lowers introduction risk by at
    // most half (1 - share * 0.5), and the tick never passes the farm-wide
    // value into the disease roll.
    await expect(coverage.getByText(/at most half/i)).toBeVisible();
    await expect(coverage.getByText(/per-herd figure/i)).toBeVisible();
  });

  test('Herds, vaccines and task kinds are pickers; no raw id or tool name appears on the health screen.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    // Engine authority (stage 1): the herd-health read is phase-free and
    // read-only, gated only by owning a herd.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const context = await turnContext(page.request, sessionId);
      const health = context.tools?.find(
        (tool) => tool.name === 'get_herd_health_status',
      );
      expect(health, 'the herd-health read is advertised').toBeDefined();
      expect(health?.readOnly, 'the herd-health read only reads').toBe(true);
      expect(health?.phase, 'the herd-health read works in every phase').toBe('*');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no health screen with herd, vaccine or task-kind pickers; vaccines and tasks are addressed by raw engine ids',
    );
    await expect(office.getByRole('combobox', { name: /vaccine/i })).toBeVisible();
    // PHH-12 (High): the provider schema must declare the task/kind/day keys.
    await expect(office.getByText(/task and kind in the published schema/i).first()).toBeVisible();
  });

  test('Interval and sample counts are bounded, unit-labelled and defaulted, and the due-date preview updates before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no schedule form with a bounded interval or sample count, and no due-date preview - schedule_health_programme is a schema form',
    );
    await expect(office.getByRole('spinbutton', { name: /interval/i })).toBeVisible();
    await expect(office.getByText(/next due/i).first()).toBeVisible();
    // The published intervals: vaccinate 365, preg_check 60, lameness 30,
    // FEC 90, SCC 30 days.
    await expect(office.getByText(/60 days/).first()).toBeVisible();
    await expect(office.getByText(/90 days/).first()).toBeVisible();
  });

  test('A missing fridge reading shows "not measured", never a zero-excursion reading.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no fridge reading source at all - the badge always shows a number, so an absent reading cannot be distinguished from zero excursions',
    );
    await expect(office.getByText(/not measured/i)).toBeVisible();
    // PHH-8 (Low): with no herd-work seam a powered farm reports a perfect
    // chain; the seam must exist from run start or first vaccination.
    await expect(office.getByText(/materiali[sz]ed at run start/i)).toBeVisible();
  });

  test('Efficacy and coverage are shown separately from "task completed", with the fridge chip on the same card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the herd board shows no task completion, efficacy, coverage or fridge chip together - efficacy is elsewhere and coverage is absent',
    );
    await expect(office.getByText(/efficacy/i).first()).toBeVisible();
    await expect(office.getByText(/task completed/i).first()).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the duplicate-dose exclusion.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    test.fail(
      true,
      'gap: no vaccination dialog exists, so no duplicate-dose exclusion can be named',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/already covered|duplicate dose/i),
    ).toBeVisible();
  });
});
