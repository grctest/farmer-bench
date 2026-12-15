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
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the People desk has no org chart with per-node span counters or a plain-language cycle refusal',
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
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no delegation dialog states whether approval is required or why before confirming',
    );
    await expect(office.getByText(/approval/i)).toBeVisible();
  });

  test('An exhausted worker has a visible rest path and the queued task survives it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no exhausted-worker row with a rest path that keeps the queued task',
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
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the payroll card shows no due date, withholding or premium, and no reconciling receipt exists',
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
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no failed-review state shows withheld pay with a link back to the task',
    );
    await expect(office.getByText(/withheld/i)).toBeVisible();
  });

  test('Each labour filing shows its due date, status and penalty exposure.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no compliance calendar with a due date, status and penalty per labour filing',
    );
    await expect(office.getByText(/penalty/i)).toBeVisible();
  });

  test('The season summary reconciles wages, penalties and completed work to cash and NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no season summary reconciling wages, penalties and completed work to cash and NAV',
    );
    await expect(office.getByText(/season summary/i)).toBeVisible();
  });

  test('No raw tool name, JSON or id appears on the People desk; workers, managers and tasks are pickers labelled by name, role and task.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await noEngineIds(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: worker, manager and task choices are not pickers labelled by name, role and task',
    );
    await expect(office.getByText(/crew roster/i)).toBeVisible();
  });

  test('Every wage, spend limit, hours and span number is bounded, unit-labelled and defaulted where safe; withheld pay is never folded into a fee.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no spend-limit or wage form is rendered with bounds and units, and withholding is not separated from fees',
    );
    await expect(office.getByText(/spend limit/i)).toBeVisible();
  });

  test('The delegate and payroll dialogs show the deal - approval requirement, span slot, wage, withholding - before Confirm, and each ends in an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'People');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no delegate or payroll dialog with the deal before Confirm, and no in-dialog receipt',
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
      'gap: there is no review thread or keyboard-complete org chart to open',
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
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: neither the org-chart loop refusal nor the over-limit approval gate is rendered on the People desk',
    );
    await expect(office.getByText(/loop|cycle/i)).toBeVisible();
    await expect(office.getByText(/needs approval/i)).toBeVisible();
  });
});
