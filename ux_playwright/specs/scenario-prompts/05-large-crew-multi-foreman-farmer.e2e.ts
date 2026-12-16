import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Large-crew farmer with multiple foremen - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the People desk with Org chart, Crew roster,
 * Delegation queue, Review inbox, Payroll and compliance, and Performance
 * tabs; team badges on the farm map; the daily "what needs you" card; journal
 * and inbox results.
 *
 * Analysis (Partially supported): the People desk already carries a seniority
 * hierarchy, worker readiness with span counters, a four-lane delegation board
 * with approve/reject, payroll accrual and withholding, labour penalties and a
 * review backlog, but there is no org chart with span per node, no approval
 * requirement stated before delegating, no per-task review thread, no hire-cap
 * or surge-pricing read, and no performance card that keeps quality,
 * reliability and review discipline apart.
 *
 * Results (prompt_results/agent-readiness-v6/large-crew-multi-foreman-farmer):
 * partially functional; findings 0 critical, 0 high, 2 medium, 1 low - the
 * management stack is real and deep, but F-CRE-01 lets a foreman delegate to
 * any hand, F-CRE-02 defaults a review's reviewer to the task's foreman and
 * F-CRE-03 treats any outcome other than "bad" as ok; CRE-04 is now invalidated
 * and crew economics stay unproven (CRE-01).
 */
const prompt = loadPrompt('scenario-prompts/05-large-crew-multi-foreman-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("The org chart shows each node's span and refuses a cycle or an unknown manager in plain language.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // A seniority hierarchy is real, but it is five flat lists, not a chart.
    await expect(office.getByText('Crew hierarchy', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no org chart - CrewHierarchyCard renders five flat seniority lists with no owner centre, report edges or per-node span counter, and a cycle refusal is only an engine error',
    );
    await expect(office.getByText(/org chart/i)).toBeVisible();
    await expect(office.getByText(/\d+ of \d+ reports/i)).toBeVisible();
  });

  test('Delegation states, before confirming, whether approval is required and why.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delegation board', { exact: true })).toBeVisible();
    await expect(office.getByRole('region', { name: /lane$/ }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the delegate preview never states whether approval is required or why - the spend limit and the policy card exist but the confirm step does not join them; F-CRE-01 lets a foreman delegate outside their own team',
    );
    await expect(office.getByText(/approval/i).first()).toBeVisible();
  });

  test('An exhausted worker has a visible rest path and the queued task survives it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: there is no exhausted-worker row with a rest path - coverage gaps name fatigue but no rest action keeps the queued task',
    );
    await expect(office.getByText(/exhausted/i)).toBeVisible();
    await expect(office.getByRole('button', { name: /rest/i })).toBeVisible();
  });

  test('Payroll shows the due date, withholding and premium before payment, and the receipt reconciles.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Payroll board', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the payroll button opens the generic action form and nothing reconciles the receipt to the board - withholding appears only after it is summed, and the premium is not shown before payment',
    );
    await expect(office.getByText(/withholding/i)).toBeVisible();
    await expect(office.getByText(/premium/i)).toBeVisible();
  });

  test('A failed review withholds pay and links back to the task.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delegation board', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: payrollHold sums withheld pay but no row opens the failed task - there is no per-task withholding link; F-CRE-02 defaults the reviewer to the task foreman and F-CRE-03 accepts almost any outcome as ok',
    );
    await expect(office.getByText(/withheld/i)).toBeVisible();
  });

  test('Each labour filing shows its due date, status and penalty exposure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Employer obligations', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: obligations exist as a card, but no per-filing row joins the due date, the status and the penalty exposure in one place',
    );
    await expect(office.getByText(/penalty/i).first()).toBeVisible();
  });

  test('The season summary reconciles wages, penalties and completed work to cash and NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('NAV', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the season summary has no crew section - no wages paid, penalties or completed/verified tasks reconcile to cash and NAV; crew economics remain unproven (CRE-01)',
    );
    await expect(office.getByText(/season summary/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the People desk; workers, managers and tasks are pickers labelled by name, role and task.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    test.fail(
      true,
      'gap: worker, manager and task choices are free-form ids, not pickers labelled by name, role and task',
    );
    await noEngineIds(page);
    await plainLanguage(page);
    await expect(office.getByText(/crew roster/i)).toBeVisible();
  });

  test('Every wage, spend limit, hours and span number is bounded, unit-labelled and defaulted where safe; withheld pay is never folded into a fee.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew roster', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the assign action is a free form with no bounds or units shown, and withholding has no separate line from fees on the payroll detail',
    );
    await expect(office.getByText(/spend limit/i)).toBeVisible();
  });

  test('The delegate and payroll dialogs show the deal - approval requirement, span slot, wage, withholding - before Confirm, and each ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Delegation board', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: delegation is a lane board with approve/reject buttons and payroll opens the generic form - neither dialog shows the deal before Confirm, and neither ends in an in-dialog receipt',
    );
    await expect(office.getByText(/span slot/i)).toBeVisible();
  });

  test('With the review thread open: axe is clean for serious/critical violations, the org chart and thread are keyboard-complete, and 360 px has no horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no review thread and no keyboard-complete org chart to open - Approve/Reject only open a prefilled verify action',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByRole('region', { name: /review/i })).toBeVisible();
  });

  test('A test names the cycle refusal and the approval rule: a loop in the org chart is refused in plain language, and an over-limit task cannot be queued without approval.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Crew hierarchy', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: span is printed but never enforced in the UI, and the approval rule is never stated - the cycle refusal and the over-limit gate exist only engine-side; the engine hierarchy validates cycles but F-CRE-01 leaves the team boundary unenforced',
    );
    await expect(office.getByText(/loop|cycle/i)).toBeVisible();
    await expect(office.getByText(/needs approval/i)).toBeVisible();
  });
});
