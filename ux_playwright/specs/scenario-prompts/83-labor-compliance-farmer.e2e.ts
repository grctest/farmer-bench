import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Labour-compliance farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Employer desk with the obligations list,
 * payroll card, PPE store and penalty ledger; the crew row's hazard and
 * coverage chips; suggestion cards ("Minimum-wage report due in 3 days");
 * journal and inbox results.
 *
 * Analysis (Partially supported): the People desk has an Employer obligations
 * card and a payroll board with the deadline, wages due, withholding and
 * overdue days, but there are no per-form filing cards, no PPE store, no
 * sourced penalty ledger and no injury notice; the filing tool itself is not
 * in the dashboard action catalog.
 */
const prompt = loadPrompt('scenario-prompts/83-labor-compliance-farmer.md');

/** The farm office with the People desk open. */
async function peopleDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'People');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each annual filing is unique per year and shows its due date and penalty.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    // The obligations card exists, with unfiled markers and a penalty total.
    await expect(office.getByText('Employer obligations').first()).toBeVisible();
    await expect(office.getByText('Unfiled markers').first()).toBeVisible();
    await expect(office.getByText(/Penalties \$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no per-form filing card - filings are an aggregate "unfiled markers" line, so no form shows its year, due date or late penalty',
    );
    await expect(
      office.getByRole('region', { name: /obligations/i }),
    ).toBeVisible();
  });

  test('A late filing posts a capped penalty immediately, and the follow-up is charged once.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Employer obligations').first()).toBeVisible();
    test.fail(
      true,
      'gap: file_labour_compliance has no catalog entry, so no filing can be made late - no capped penalty posts and no follow-up charge can be shown to happen once',
    );
    await expect(office.getByText(/capped/i).first()).toBeVisible();
  });

  test("PPE stock is visible and changes the crew's hazard factor.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no PPE store with respirators, gloves, goggles or hearing protection, and ppeHazardFactor never reaches the crew chips - buy_ppe is only a generic form',
    );
    await expect(office.getByText(/PPE/).first()).toBeVisible();
  });

  test('Payroll shows the seven-day deadline, withholding and comp premium before payment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Payroll board shows a due badge and per-worker accrued/withheld columns, but no seven-day deadline rule and no workers-comp premium line - the premium is only computed at settlement',
    );
    await expect(
      office.getByText(/comp premium|workers. comp/i).first(),
    ).toBeVisible();
  });

  test('If a penalty is charged by two passes, both lines are visible with their sources.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Employer obligations').first()).toBeVisible();
    test.fail(
      true,
      'gap: the penalty ledger is one aggregate number, a count and the last night - no per-line source, date and amount rows, so a double charge cannot be shown as two linked lines',
    );
    await expect(office.getByText(/compliance pass/i).first()).toBeVisible();
  });

  test('The season summary reconciles penalties, injuries and compliance costs to cash and NAV.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Employer season summary reconciling penalties, injuries and compliance costs to cash and NAV - the recap has labour rows without a NAV tie-out',
    );
    await expect(
      office.getByRole('region', { name: /season summary/i }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or worker id appears on the Employer desk; forms read by their name and year and workers by name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Crew roster').first()).toBeVisible();
    test.fail(
      true,
      'gap: the payroll and roster tables print raw worker ids under each name, and no form card reads by name and year',
    );
    await expect(office.getByText(/minimum-wage report/i).first()).toBeVisible();
  });

  test('Filing year, payroll amount and PPE quantity are bounded, unit-labelled and defaulted (full balance, current year, one item).', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no payroll amount field, filing year select or PPE quantity input on the desk, so none can be bounded, unit-labelled or defaulted',
    );
    await expect(
      office.getByRole('spinbutton', { name: /amount/i }),
    ).toBeVisible();
  });

  test('The payroll preview shows owed, cash on hand, deadline countdown and the late penalty beside the amount field, and wages, withholding and premium as separate lines.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no payroll preview - cash on hand, the deadline countdown and the late penalty never sit beside an amount field, and premium is not a line before payment',
    );
    await expect(office.getByText(/cash on hand/i).first()).toBeVisible();
  });

  test('Every filing, purchase and payment ends in an in-dialog receipt with `Do another`, and the penalty ledger gains the row on the same screen.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    test.fail(
      true,
      'gap: the shared receipt exists for a generic action, but no `Do another` and no penalty ledger row beside it; a filing or PPE purchase has no desk entry at all',
    );
    await expect(office.getByText(/Do another/).first()).toBeVisible();
  });

  test('A partial payment leaves a visible remainder with its due date; nothing is charged twice without both lines shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no partial-payment control, so the remainder and its due date are never kept on the card',
    );
    await expect(office.getByText(/remainder/i).first()).toBeVisible();
  });

  test('The desk and payroll dialog render at 360 px without horizontal overflow and pass axe with no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no payroll dialog to render at 360 px or axe-scan; only the People desk exists inside the office dialog',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(
      office.getByRole('region', { name: /payroll dialog/i }),
    ).toBeVisible();
  });

  test('A test names the behaviour: a late filing posts one capped penalty, and a payroll paid in two parts posts two receipts summing to the balance.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await peopleDesk(page);
    await expect(office.getByText('Payroll board').first()).toBeVisible();
    test.fail(
      true,
      'gap: no filing and no part-payment can be made from the desk, so neither one capped penalty nor two receipts summing to the balance can be observed',
    );
    await expect(office.getByText(/two receipts/i).first()).toBeVisible();
  });
});
