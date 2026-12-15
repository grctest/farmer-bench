import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Flower seasonal-labor farmer (peak cutting crew and delivery commitments) -
 * gameplay UX prompt
 *
 * Where it appears (Guided Farm): a People desk with a **Peak calendar**
 * (bloom peak band, deliveries, crew headcount), a **Hire market** drawer, a
 * **Crew board** (skill, fatigue, PPE, morale per cutter), a **Delivery
 * commitments** panel, and a **Payroll & filings** card. Suggestion cards,
 * journal and inbox.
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
      'gap: there is no peak calendar with the bloom peak band and a headcount-against-need line; the People desk shows a roster and coverage gaps only',
    );
    await expect(
      office.getByRole('heading', { name: /Peak calendar/i }),
    ).toBeVisible({ timeout: 1_000 });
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
      'gap: no hire market drawer and no hire preview exist; hiring is a generic action form with no peak premium, ramp length or first-week cost.',
    );
    await expect(office.getByText(/peak premium/i).first()).toBeVisible({
      timeout: 1_000,
    });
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
      'gap: no cut scheduling exists that binds a qualified cutter or refuses an unqualified one with a reason',
    );
    await expect(office.getByText(/qualified cutter|not qualified/i).first()).toBeVisible(
      { timeout: 1_000 },
    );
  });

  test('Fatigue, PPE and morale each show a state, a word and an action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: the crew roster has no fatigue hours, PPE state or morale chip per worker, and no action beside them',
    );
    await expect(office.getByText(/PPE stock|PPE state/i).first()).toBeVisible({
      timeout: 1_000,
    });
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
      'gap: no delivery-commitments panel shows bunch readiness or a shortfall action before a window closes',
    );
    await expect(
      office.getByRole('heading', { name: /Delivery commitments/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('Payroll shows amount owed, cash, deadline and the premium separated from wages.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    test.fail(
      true,
      'gap: the payroll board shows wages owed against cash but no premium line separated from base wages, and no deadline when the engine does not publish one',
    );
    await expect(office.getByText(/comp premium|workers.? comp/i).first()).toBeVisible(
      { timeout: 1_000 },
    );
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
      'gap: no cost-per-cut figure or breakdown exists anywhere on the desk',
    );
    await expect(office.getByText(/cost per cut/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Each stage (orientation, hiring, scheduling, development, safety, payroll, delivery) has a player-facing surface with an enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: the People desk has roster, payroll and coverage cards, but no peak calendar, hire market, delivery panel or crew-board actions for development and safety',
    );
    await expect(
      office.getByRole('heading', { name: /Hire market/i }),
    ).toBeVisible({ timeout: 1_000 });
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
    await expect(office.getByText(/named lists/i).first()).toBeVisible({
      timeout: 1_000,
    });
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
      'gap: no hire or payroll preview separates peak and comp premiums from base wages or shows cash after, and payroll has no in-dialog receipt',
    );
    await expect(office.getByText(/cash after/i).first()).toBeVisible({
      timeout: 1_000,
    });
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
      'gap: no unqualified/unavailable refusal card exists on the roster, and an unknown wage has no "not published" label',
    );
    await expect(office.getByText(/wage not published/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The desk is keyboard-complete with Escape and focus return, axe-clean (no serious/critical), and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: the Farm office stays open on Escape (only its Close button closes it), and the hire drawer this criterion names does not exist',
    );
    await expect(office).toBeHidden({ timeout: 1_000 });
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
      'gap: no ramp state or cut planner exists, so a ramped cutter cannot be compared with a trained one.',
    );
    await expect(office.getByText(/reduced capacity until/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });
});
