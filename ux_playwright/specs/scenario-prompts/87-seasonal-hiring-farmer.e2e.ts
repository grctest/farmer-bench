import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Seasonal-hiring farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a People desk with a Season strip (peak bands
 * for planting and harvest, today's marker, crew headcount against demand), a
 * Hire market drawer of candidate cards, Ramp cards per new hire, a Crew
 * morale panel, a Payroll card with a deadline ring, an Emergency cover card,
 * suggestion cards, journal and inbox.
 *
 * Analysis (Partially supported): the People desk already has a real payroll
 * board with a deadline, a crew roster with ramp notes, a labour-reserve line
 * and a delegated-task board, but the season strip, hire market cards, morale
 * and resignation-risk bands, ramp completion dates, emergency cover card and
 * crew season recap are absent, so hiring is a form rather than a decision.
 *
 * Results (prompt_results/agent-readiness-v6/seasonal-hiring-farmer):
 * partially functional; the hire market, ramp, morale/quit pass and payroll are
 * live, but SH-01 lets a caller-declared season phase price hiring, SH-02
 * leaves no-show odds caller-authored, and SH-03 settles no losses or overtime
 * cash on the Night emergency path.
 */
const prompt = loadPrompt('scenario-prompts/87-seasonal-hiring-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The Season strip shows the next peak and crew headcount against demand before any hire.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: no season strip exists - the People desk opens with stat chips and a crew hierarchy, and nothing reads peak bands or labour demand',
    );
    // Engine authority (stage 2, SH-01): the market read should report the
    // clock's phase even when the caller declares another one.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const market = await submitTurn(page.request, sessionId, [
        { name: 'get_hire_market', args: { seasonPhase: 'harvest' } },
      ]);
      expect(market.ok).toBe(true);
      expect(
        market.results[0]?.details?.['seasonPhase'],
        'SH-01: the caller-declared phase must not override the clock phase',
      ).toBe(market.results[0]?.details?.['clockDerivedSeasonPhase']);
    } finally {
      await stopSession(page.request, sessionId);
    }
    const strip = office.getByRole('region', { name: /season strip/i });
    await expect(strip).toBeVisible();
    await expect(strip.getByText(/peak/i).first()).toBeVisible();
    await expect(strip.getByText(/of \d+ needed|against demand/i).first()).toBeVisible();
  });

  test('A hire preview states wage, surge multiplier when active, ramp length, first productive day and cash afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Available hands').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no hire market or hire preview - the candidate pool is only readable as a tool result and the form asks for a bare candidate slot, so wage, surge, ramp and cash after are never shown together',
    );
    await expect(office.getByText(/surge/i).first()).toBeVisible();
    await expect(office.getByText(/first productive day/i).first()).toBeVisible();
    await expect(office.getByText(/cash after/i).first()).toBeVisible();
  });

  test('A ramp shows days remaining and a completion date, and the task planner visibly uses it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    // The roster names ramp days when a worker is ramping ("Ramping Nd").
    test.fail(
      true,
      'gap: the ramp is a chip with days left only - no completion date, no first productive day and no task planner consuming the reduced output; Results stage 3 confirms H-03 is resolved in the engine (rampDaysRemaining is published, planChore prices 1.25x hours and capacity divides by it), so only the desk readout is missing',
    );
    await expect(office.getByText(/fully capable on/i).first()).toBeVisible();
    await expect(office.getByText(/reduced capacity/i).first()).toBeVisible();
  });

  test('The payroll card shows amount owed, cash on hand, days to deadline, and the consequence of paying late.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The payroll board publishes the obligation and its deadline state...
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    // ...but not cash on hand or what a late payment costs.
    test.fail(
      true,
      'gap: the payroll board shows wages due, withheld and overdue but no cash on hand and no penalty rule for paying late; Results stage 5 shows pay_payroll already settles integer amounts before the seven-day deadline, splits wages and the 6% comp premium into two ledger lines, keeps a partial payment\'s due state and cannot double-charge',
    );
    await expect(office.getByText(/cash on hand/i).first()).toBeVisible();
    await expect(office.getByText(/penalty/i).first()).toBeVisible();
  });

  test("Wages and workers' comp premiums are separate lines on the payroll preview and receipt.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    test.fail(
      true,
      "gap: the board shows one wages figure - the 6% workers' comp premium appears only in the pay_payroll result, so no preview or receipt splits the two lines; Results stage 5 verifies the engine posts them as separate labor/cash and insurance/cash lines",
    );
    await expect(office.getByText(/comp premium/i).first()).toBeVisible();
  });

  test('A resignation names the reason and the accrued wages that remain payable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: resignation risk is never projected to the desk, so a departure is a surprise with no reason card and no accrued-wages line; Results stage 4 shows the Night quit roll is real and the WORKER_QUIT notice states that accrued wages remain payable, but nothing surfaces it before the morning after',
    );
    await expect(office.getByText(/resignation/i).first()).toBeVisible();
    await expect(office.getByText(/accrued wages/i).first()).toBeVisible();
  });

  test('The emergency card separates covered from uncovered loss and shows the bond.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The labour reserve line publishes the bond and on-call head already.
    await expect(office.getByText('Labour reserve').first()).toBeVisible();
    await expect(office.getByText(/bond/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: the reserve line shows bond and on-call head but not what an uncovered night would lose, and resolve_night_emergency has no UI at all; Results SH-03 (High) settles no overtime cash or uncovered losses on the Night path, SH-04 trusts caller wage/hours with no once-key and SH-09 leaves the bond unescrowed',
    );
    const cover = office.getByRole('region', { name: /emergency/i });
    await expect(cover).toBeVisible();
    await expect(cover.getByText(/covered/i).first()).toBeVisible();
    await expect(cover.getByText(/uncovered/i).first()).toBeVisible();
  });

  test('Morale and resignation risk show a band, a text label and the contributing reasons.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: morale is one numeric badge with no band or reason list, and no resignation-risk band is projected at all; Results SH-06 (Medium) lets declared housing lift morale for free and SH-07 (Low) clears approved leave when timeOffDays is omitted',
    );
    await expect(office.getByText(/resignation risk/i).first()).toBeVisible();
    await expect(office.getByText(/morale: /i).first()).toBeVisible();
    await expect(office.getByText(/reason/i).first()).toBeVisible();
  });

  test('Each stage (market, hire, onboarding, retention, payroll, emergency) has a player-facing surface with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Payroll and the roster are real surfaces...
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: the market, onboarding, retention and emergency stages have no surface - only the payroll board and crew roster exist',
    );
    await expect(
      office.getByRole('region', { name: /hire market/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or worker id appears on the People desk; candidates and workers read by name and role.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: the payroll board prints each worker id in mono under the name, and there is no candidate list reading by name and role',
    );
    await noEngineIds(page);
    await expect(
      office.getByRole('combobox', { name: /candidate|worker/i }),
    ).toBeVisible();
  });

  test('Shift, start date, payroll amount and bond are bounded, unit-labelled and defaulted; the wage is read-only with the surge as a separate line.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no hire or reserve form, so shift, start date, payroll amount and bond have no bounds, units or defaults, and no wage line separates the surge',
    );
    await expect(
      office.getByRole('spinbutton', { name: /bond|amount/i }),
    ).toBeVisible();
  });

  test('Each preview shows the current state (headcount vs demand, cash, days to deadline) beside the choice, and the deal - wage, surge, first-week cost, ramp day, cash after - before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there are no preview dialogs, so the current state and the wage/surge/first-week/ramp/cash-after deal are never shown before commitment',
    );
    await expect(office.getByText(/first-week cost/i).first()).toBeVisible();
  });

  test('Hire, payroll and reserve actions end in an in-dialog receipt with `Do another`, and the crew row updates on the same screen.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    test.fail(
      true,
      'gap: no hire, payroll or reserve action produces an in-dialog receipt with `Do another`',
    );
    await expect(office.getByText(/Do another/).first()).toBeVisible();
  });

  test('An unavailable candidate is disabled with a written reason; "no date estimate" never reads as "no risk".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no candidate card, so an unavailable candidate is never disabled with its reason, and no "no date estimate" state exists beside the risk band',
    );
    await expect(office.getByText(/no date estimate/i).first()).toBeVisible();
  });

  test('The desk and hire preview render at 360 px without horizontal overflow and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no hire preview to render at 360 px or axe-scan, and the roster action buttons are size="xs" below the 44 px target',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /hire market/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: a peak-week hire shows the surge multiplier in both the preview and the receipt, and a partial payroll payment keeps the remainder on the card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    test.fail(
      true,
      'gap: no hire and no partial payment can be made, so no surge multiplier can appear in a preview and receipt and no remainder can stay on the card; Results SH-01 (High) prices surge from the caller-declared season phase, so even the engine\'s multiplier is not the clock\'s',
    );
    await expect(office.getByText(/surge/i).first()).toBeVisible();
    await expect(office.getByText(/remainder/i).first()).toBeVisible();
  });
});
