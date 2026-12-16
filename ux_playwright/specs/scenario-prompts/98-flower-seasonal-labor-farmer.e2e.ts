import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Flower seasonal-labor farmer (peak cutting crew and delivery commitments) -
 * gameplay UX prompt
 *
 * Where it appears (Guided Farm): a People desk with a Peak calendar (bloom
 * peak band, deliveries, crew headcount), a Hire market drawer, a Crew board
 * (skill, fatigue, PPE, morale per cutter), a Delivery commitments panel, and a
 * Payroll & filings card. Suggestion cards, journal and inbox.
 *
 * Analysis (Partially supported): the People desk already carries a real crew
 * board, a payroll board with deadline and overdue state, employer-obligation
 * and reserve disclosures, coverage gaps, a training/exam ledger and a guided
 * task wizard, but there is no peak calendar, hire market, candidate card,
 * peak-premium or ramp preview, per-cutter PPE or resignation-risk state,
 * florist delivery-commitments panel, or cost-per-cut surface.
 *
 * Results (prompt_results/agent-readiness-v6/flower-farmer): partially
 * functional for the flower enterprise; the ramp is a real elapsed-day clock
 * consumed by planning and capacity (prior H-03 resolved), while FL-01 leaves
 * flower economics at estimate/low provenance and FL-02 makes the cooler a
 * mandatory 900 c/day cost.
 */
const prompt = loadPrompt('scenario-prompts/98-flower-seasonal-labor-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The peak calendar shows the bloom peak and crew headcount against need before any hire.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: no peak surface exists - isPeakHirePhase is engine-only, bloom stage is explicitly unpublished, and nothing projects a delivery date; Results from the seasonal-hiring audit (SH-01) add that a caller-declared season phase prices hiring instead of the clock',
    );
    await expect(
      office.getByRole('heading', { name: /Peak calendar/i }),
    ).toBeVisible();
    await expect(office.getByText(/cutters.*needed|of \d+ needed/i).first()).toBeVisible();
  });

  test('A hire preview states the peak premium, ramp length and first-week cost.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: the hire form asks for a bare candidate slot number and the surge/urgency premium appears only in Review details - there is no candidate card, no first-week total and no cash-after line; Results SH-02 (High) leaves no-show odds caller-authored without a market ceiling',
    );
    await expect(office.getByText(/peak premium/i).first()).toBeVisible();
    await expect(office.getByText(/first-week cost/i).first()).toBeVisible();
  });

  test('A cut is bound to a qualified cutter, and an unqualified assignment is refused with a reason.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: harvest work orders flag an unqualified operator, but the People desk has no cut binder and the guided task wizard has no flower cut chore, so a cut is never bound or refused here',
    );
    await expect(office.getByText(/qualified cutter|not qualified/i).first()).toBeVisible();
  });

  test('Fatigue, PPE and morale each show a state, a word and an action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    // Fatigue is already a labelled band with a day ring...
    test.fail(
      true,
      'gap: only fatigue is shown - there is no PPE allocation, no resignation-risk band (never projected to the desk) and no action beside each state; Results SH-06/SH-07/SH-08 show housing is a free morale lever, omitted timeOffDays clears leave, and quit odds are floored at 5%',
    );
    await expect(office.getByText(/PPE/).first()).toBeVisible();
    await expect(office.getByText(/quit risk|resignation risk/i).first()).toBeVisible();
  });

  test('A delivery shows readiness in bunches and a shortfall action before its window closes.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: florist contracts are not projected to the dashboard - there is no delivery-commitments panel with bunch readiness, a window countdown or a shortfall action',
    );
    await expect(
      office.getByRole('heading', { name: /Delivery commitments/i }),
    ).toBeVisible();
  });

  test('Payroll shows amount owed, cash, deadline and the premium separated from wages.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The payroll board publishes the obligation, deadline and overdue state...
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    // ...but not the comp split or a partial-payment remainder.
    test.fail(
      true,
      'gap: the board shows one "Wages due" figure - the 6% comp premium appears only in a preview detail and there is no partial-payment remainder field; Results stage 5 verifies pay_payroll already posts wages and the 6% premium as separate ledger lines and preserves a partial payment\'s due state',
    );
    await expect(office.getByText(/comp premium/i).first()).toBeVisible();
  });

  test('The cost per cut is shown with its breakdown (hiring, wages, ramp, comp).', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: the flower enterprise budget joins cut count to labour, but the People desk never reads it and the payroll card says no weekly cost is derived - there is no cost-per-cut figure or breakdown; Results FL-01 leaves the underlying flower economics estimate/low',
    );
    await expect(office.getByText(/cost per cut/i).first()).toBeVisible();
  });

  test('Each stage (orientation, hiring, scheduling, development, safety, payroll, delivery) has a player-facing surface with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // Crew and payroll are real; the rest are not.
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    test.fail(
      true,
      'gap: no peak calendar, hire market, delivery panel or crew-board actions for development and safety exist - the People desk is fourteen stacked cards',
    );
    await expect(office.getByRole('heading', { name: /Hire market/i })).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the Peak calendar, crew board or payroll card; candidates, cutters and filings are picked from named lists.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: crew and record rows lead with raw worker and record ids in monospace, and no candidate, cutter or filing picker exists',
    );
    await expect(
      office.getByRole('combobox', { name: /candidate|cutter|filing/i }),
    ).toBeVisible();
  });

  test('An unqualified or unavailable cutter is refused with a visible reason, and an unknown wage is labelled, not shown as zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: the roster has no unqualified/unavailable refusal card with a reason, and a candidate without a published wage has no "wage not published" label',
    );
    await expect(office.getByText(/wage not published/i).first()).toBeVisible();
  });

  test('The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Farm office stays open on Escape (only its Close button closes it), the roster tables scroll horizontally inside overflow-auto, and per-worker buttons are size="xs" below 44 px',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /hire (market|drawer)/i }),
    ).toBeVisible();
  });

  test("A test names the ramp rule: a ramped cutter's expected output is lower than a trained cutter's and the cut planner shows it.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: the ramp is a "Ramping Nd" chip with no completion date or reduced-output note, and no cut planner exists to show the expected hours of a ramped hand; Results stage 3 verifies the 14-day ramp (plus 2 in peak) and the 1.25x hours factor consumed by planChore and capacity, so only the desk readout is missing',
    );
    await expect(office.getByText(/reduced capacity until/i).first()).toBeVisible();
  });

  test('Hire and payroll previews separate the peak and comp premiums from base wages and show cash after before commitment, and each action ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    test.fail(
      true,
      'gap: no hire or payroll preview separates the peak and comp premiums from base wages or shows cash after, and payroll has no in-dialog receipt',
    );
    await expect(office.getByText(/cash after/i).first()).toBeVisible();
  });
});
