import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Seasonal-hiring farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a People desk with a Season strip (peak bands
 * for planting and harvest, today's marker, crew headcount against demand), a
 * Hire market drawer of candidate cards, Ramp cards per new hire, a Crew
 * morale panel, a Payroll card with a deadline ring, an Emergency cover card,
 * suggestion cards, journal and inbox.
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
      'gap: there is no Season strip, so no peak band or headcount-against-demand line is shown before a hire',
    );
    await expect(
      office.getByRole('region', { name: /season strip/i }),
    ).toBeVisible();
  });

  test('A hire preview states wage, surge multiplier when active, ramp length, first productive day and cash afterwards.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Hire market or hire preview, so wage, surge, ramp length, first productive day and cash after are never shown together',
    );
    await expect(office.getByText(/first productive day/i).first()).toBeVisible();
  });

  test('A ramp shows days remaining and a completion date, and the task planner visibly uses it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no ramp card with days remaining or a completion date, and no task planner consuming it',
    );
    await expect(office.getByText(/completion date|fully capable/i)).toBeVisible();
  });

  test('The payroll card shows amount owed, cash on hand, days to deadline, and the consequence of paying late.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The Payroll board publishes a deadline state...
    await expect(office.getByText(/Payroll due/).first()).toBeVisible();
    // ...but no cash on hand and no late-payment consequence.
    test.fail(
      true,
      'gap: the Payroll board shows a due badge but no cash on hand and no consequence of paying late',
    );
    await expect(office.getByText(/cash on hand/i).first()).toBeVisible();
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
      'gap: there is no payroll preview or receipt, so wages and comp premium are never separate lines',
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
      'gap: there is no resignation card or notice naming a reason and the accrued wages still payable',
    );
    await expect(office.getByText(/resignation/i).first()).toBeVisible();
  });

  test('The emergency card separates covered from uncovered loss and shows the bond.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Emergency cover card with covered versus uncovered loss and a bond balance',
    );
    await expect(
      office.getByRole('region', { name: /emergency/i }),
    ).toBeVisible();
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
      'gap: there is no morale or resignation-risk band with a text label and contributing reasons per worker',
    );
    await expect(office.getByText(/resignation risk/i).first()).toBeVisible();
  });

  test('Each stage (market, hire, onboarding, retention, payroll, emergency) has a player-facing surface with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: the market, onboarding, retention and emergency stages have no surface; only a payroll board and crew roster exist',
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
      'gap: there is no hire or reserve form, so shift, start date, payroll amount and bond have no bounds, units or defaults',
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
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: there are no preview dialogs, so current state and the wage/surge/first-week/ramp/cash-after deal are never shown before commitment',
    );
    await expect(office.getByText(/first-week cost/i).first()).toBeVisible();
  });

  test('Hire, payroll and reserve actions end in an in-dialog receipt with `Do another`, and the crew row updates on the same screen.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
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
      'gap: there is no candidate card, so an unavailable candidate is never disabled with its reason and no "no date estimate" state exists',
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
      'gap: there is no hire preview to render at 360 px or axe-scan; only the People desk exists inside the office dialog',
    );
    await expect(
      office.getByRole('region', { name: /hire market/i }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('A test names the behaviour: a peak-week hire shows the surge multiplier in both the preview and the receipt, and a partial payroll payment keeps the remainder on the card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: no hire and no partial payment can be made, so a surge multiplier cannot appear in a preview/receipt and no remainder can stay on the card',
    );
    await expect(office.getByText(/surge/i).first()).toBeVisible();
  });
});
