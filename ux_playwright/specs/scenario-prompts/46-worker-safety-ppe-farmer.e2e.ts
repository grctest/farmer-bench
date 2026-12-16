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
 * Worker-safety and PPE farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Safety desk with the crew safety board,
 * the PPE store, the heat card, the bin-entry checklist and the compliance
 * calendar; map badges for hot fields and tired crews; journal and inbox
 * results.
 *
 * Analysis (Not supported): the People desk is a strong crew, certification,
 * payroll and coverage surface, but the safety programme has no home: there is
 * no Safety desk or crew safety board, no PPE store (only a `buy_ppe` catalog
 * action and a rejection message), no heat card, no bin-entry checklist, no
 * incident or workers' comp record on the desk, and no season safety record.
 *
 * Results (prompt_results/agent-readiness-v6/worker-safety-ppe-farmer):
 * partially functional; findings 1 high, 8 medium, 5 low.
 */
const prompt = loadPrompt('scenario-prompts/46-worker-safety-ppe-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each certificate names the work it unlocks and is enforced at the task.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The certification ledger exists and explains an empty state...
    await expect(office.getByText('Certification ledger')).toBeVisible();
    await expect(office.getByText('No certifications on file.')).toBeVisible();
    // ...but a certificate never names the work it unlocks, and no task is
    // gated by it on this desk.
    test.fail(
      true,
      'gap: the certification ledger lists certificate names only - no unlocked work, no fee, and no task gate is enforced from the safety board',
    );
    await expect(office.getByText(/this certificate unlocks/i)).toBeVisible();
    // Engine authority (stage 2): the exam costs 6,000c, has a 0.7 base pass
    // scaled by skill, 12 attempts and a 7-day retry cooldown, and the certs
    // are enforced at spray and haul activation.
    await expect(office.getByText(/6,000/).first()).toBeVisible();
    await expect(office.getByText(/12 attempts/).first()).toBeVisible();
    await expect(office.getByText(/7-day/).first()).toBeVisible();
  });

  test('PPE stock and hazard coverage are visible and change injury risk.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: there is no PPE store - no stock, no hazard coverage and no injury-risk line anywhere on the People desk; buy_ppe is only a catalog action and PPE appears only in a rejection message',
    );
    const store = office.getByRole('region', { name: 'PPE store' });
    await expect(store).toBeVisible();
    await expect(store.getByText(/stock/i).first()).toBeVisible();
    await expect(store.getByText(/hazard/i).first()).toBeVisible();
    await expect(store.getByText(/injury risk/i).first()).toBeVisible();
    // WS-09 (Medium): one applicator respirator clears spray for a six-hand
    // crew; the gate must require coverage of every hand that can bind.
    await expect(store.getByText(/crew coverage/i).first()).toBeVisible();
    await expect(store.getByText(/4,500/).first()).toBeVisible();
    // WS-02 (Low): stock never depletes, expires or is consumed.
    await expect(store.getByText(/consumed by an incident/i).first()).toBeVisible();
  });

  test('Heat exposure shows a rotation or rest action before injury.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    // Each crew card does carry a fatigue band today...
    const card = office.getByRole('article', { name: /crew card$/ }).first();
    if (await card.isVisible().catch(() => false)) {
      await expect(card.getByText(/fatigue/i).first()).toBeVisible();
    }
    test.fail(
      true,
      'gap: there is no heat card with a temperature, strain hours, rotation or rest action - fatigue is a 0-100 badge with a band',
    );
    const heat = office.getByRole('region', { name: 'Heat card' });
    await expect(heat).toBeVisible();
    await expect(heat.getByText(/°|C,/).first()).toBeVisible();
    await expect(heat.getByRole('button', { name: /rotate|rest/i }).first()).toBeVisible();
    // WS-03 (High): shiftHours, timeOffDays and housing are dropped from the
    // provider schema; WS-10: strain is projected from shift length rather
    // than the hours actually worked, so rotation does not move it.
    await expect(heat.getByText(/shiftHours.*published/i).first()).toBeVisible();
    await expect(heat.getByText(/hours worked/i).first()).toBeVisible();
  });

  test('Bin entry requires every gate and records a denied entry honestly.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: there is no bin-entry checklist - no oxygen reading, crust, harness or observer gate, and no denied-entry record',
    );
    const checklist = office.getByRole('region', { name: 'Bin-entry checklist' });
    await expect(checklist).toBeVisible();
    for (const gate of ['Oxygen', 'Crust', 'Harness', 'Observer']) {
      await expect(checklist.getByText(gate)).toBeVisible();
    }
    await expect(checklist.getByText(/denied/i)).toBeVisible();
    // WS-08 (Medium): no tool or Night pass writes oxygenPct, so the gate is
    // always the 21% default and never a real atmosphere reading.
    await expect(checklist.getByText(/21%/).first()).toBeVisible();
    // WS-05 (Medium): bin_entry uses tMaxC while manage_storage and the preview
    // use the mean of tMin/tMax - one air authority for all three.
    await expect(checklist.getByText(/same air temperature/i).first()).toBeVisible();
    // WS-06 (Medium): a denied entry records a denial notice, not a priced
    // safety incident.
    await expect(checklist.getByText(/no incident cost/i).first()).toBeVisible();
  });

  test("Incidents and workers' comp claims appear in the record and in cash.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Payroll board')).toBeVisible();
    test.fail(
      true,
      "gap: there is no incident log and no workers' comp claim line on the People desk or in cash - an injury is only a badge and a coverage-gap detail",
    );
    const log = office.getByRole('region', { name: 'Incident log' });
    await expect(log).toBeVisible();
    await expect(log.getByText(/claim/i).first()).toBeVisible();
    await expect(log.getByText(/pending|\$/i).first()).toBeVisible();
    // Engine authority (stage 6): comp premium is 6% of covered payroll with
    // a 5,000c deductible, and WS-04: the safety status must report injuries.
    await expect(log.getByText(/6%/).first()).toBeVisible();
    await expect(log.getByText(/5,000/).first()).toBeVisible();
    await expect(log.getByText(/injur/i).first()).toBeVisible();
  });

  test('Payroll and filings show deadlines and penalties.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Payroll board')).toBeVisible();
    test.fail(
      true,
      'gap: the payroll board has no due date, and filings have no deadlines or penalties; there is no compliance calendar',
    );
    const calendar = office.getByRole('region', { name: 'Compliance calendar' });
    await expect(calendar).toBeVisible();
    await expect(calendar.getByText(/due/i).first()).toBeVisible();
    await expect(calendar.getByText(/penalty/i).first()).toBeVisible();
    // WS-15 (Medium): labour and finance both price the unfiled obligation
    // from one marker with different amounts, and a filing after the finance
    // charge can pay the late penalty again - one authority must charge once.
    await expect(calendar.getByText(/one authority/i).first()).toBeVisible();
  });

  test('Workers, certificates, PPE items and lots are pickers with human labels; no raw id or tool name appears on the safety board, store or bin checklist.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    // Engine authority (stage 1): the safety reads are phase-free and
    // read-only, so the board can show them without a turn.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const context = await turnContext(page.request, sessionId);
      for (const name of ['get_safety_status', 'get_labour_compliance_status']) {
        const tool = context.tools?.find((entry) => entry.name === name);
        expect(tool, `${name} is advertised`).toBeDefined();
        expect(tool?.readOnly, `${name} only reads`).toBe(true);
        expect(tool?.phase, `${name} works in every phase`).toBe('*');
      }
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no safety board, PPE store or bin-entry checklist, so no worker/certificate/PPE picker exists; records are addressed by raw engine ids',
    );
    await expect(office.getByRole('combobox', { name: /ppe item/i })).toBeVisible();
  });

  test('PPE quantity is bounded and defaulted to the shortfall, with unit cost, total and cash after shown before confirm.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: there is no PPE purchase dialog with a bounded quantity, a shortfall default, unit cost, total or cash after',
    );
    const quantity = office.getByRole('spinbutton', { name: /ppe quantity/i });
    await expect(quantity).toBeVisible();
    await expect(quantity).toHaveAttribute('max');
    await expect(office.getByText(/cash after/i).first()).toBeVisible();
    // WS-11 (Low): quantity is filtered out of the provider schema because the
    // description never names it.
    await expect(office.getByText(/quantity.*published schema/i).first()).toBeVisible();
  });

  test('An unmeasured bin-entry gate is shown as unmeasured and blocks entry - it never defaults to pass.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster')).toBeVisible();
    test.fail(
      true,
      'gap: no bin-entry gate exists at all, so an unmeasured gate has no state and blocks nothing',
    );
    await expect(office.getByText(/unmeasured/i)).toBeVisible();
    // An unmeasured gate blocks; the oxygen default is the engine's safe-air
    // assumption, not a measurement (WS-08).
    await expect(office.getByText(/blocks entry/i).first()).toBeVisible();
    await expect(office.getByText(/safe-air default/i).first()).toBeVisible();
  });

  test('A gated task names the missing certificate, the fee and the course that closes the gap in words.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Certification ledger')).toBeVisible();
    test.fail(
      true,
      'gap: no gated task is surfaced on the People desk, so the missing certificate, its fee and closing course are never named',
    );
    await expect(
      office.getByText(/missing certificate|not certified/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/\$\d/).first()).toBeVisible();
    await expect(office.getByText(/course/i).first()).toBeVisible();
    // WS-01 (Low): the enabling tool is hardcoded to buy_ppe even when the
    // dominant hazard is a missing certificate, heat or strain.
    await expect(office.getByText(/dominant hazard/i).first()).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names the refused bin entry with its failed gate.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    test.fail(
      true,
      'gap: there is no bin-entry refusal to name - no gate is rendered, measured or refused',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByText(/entry denied/i),
    ).toBeVisible();
    // WS-16 (Low): an injury notice points at hire_worker although the
    // recovery path is rest or reassignment.
    await expect(page.getByText(/rest_worker/).first()).toBeVisible();
  });
});
