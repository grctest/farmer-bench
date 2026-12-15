import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  noEngineIds,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Biogas digester - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Biogas" card under Diversify; a
 * requirements checklist when locked; a digester card with feedstock and
 * revenue; a digestate planner; inbox settlement.
 */
const prompt = loadPrompt('sales-prompts/55-biogas-revenue-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see why the digester is locked and what unlocks it.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Build a digester dialog shows no requirements checklist with current/target herd, power, manure or capital',
    );
    await startFarm(page);
    const action = await openAction(page, 'digester');
    await expect(action.getByText(/of \d+ cows/i)).toBeVisible();
    await expect(action.getByText(/power/i).first()).toBeVisible();
  });

  test('Building requires the gates and shows capital, revenue and payback before confirmation.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the digester Review does not show capital, annual revenue estimate or payback',
    );
    await startFarm(page);
    const action = await openAction(page, 'digester');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/payback/i)).toBeVisible();
    await expect(action.getByText(/annual revenue/i)).toBeVisible();
  });

  test('Annual revenue lands in cash with a ticket tied to the digester.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no digester revenue ticket with period, revenue, cash delta and cumulative total',
    );
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/cumulative/i)).toBeVisible();
  });

  test('Digestate application changes field nutrients and is visible afterward.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Manure desk has no digestate planner with field, rate, nutrient preview or capacity, and no post-application result',
    );
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/digestate/i)).toBeVisible();
  });

  test('The project card tracks cumulative revenue against capital.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no digester project card showing cumulative revenue against capital',
    );
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/cumulative revenue/i)).toBeVisible();
  });

  test('A locked or failed build leaves the farm unchanged and names the blocker.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a failed digester build returns an engine code without a named requirement or an unchanged-farm statement',
    );
    await startFarm(page);
    const action = await openAction(page, 'digester');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/nothing changed|no digester was built/i)).toBeVisible();
  });

  test('The herd-size dependency is visible, not hidden.', async ({ page }) => {
    test.fail(
      true,
      'gap: the digester dialog does not state the herd gate with current and target numbers',
    );
    await startFarm(page);
    const action = await openAction(page, 'digester');
    await expect(action.getByText(/cows/i).first()).toBeVisible();
    await expect(action.getByText(/herd/i).first()).toBeVisible();
  });

  test('No site, field or tool id appears on the biogas card or planner; sites and fields are picked from named lists.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the manure and processing desks print raw record ids, and there is no biogas card or digestate planner',
    );
    await startFarm(page);
    await openOffice(page, 'Manure');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('Manure amount and digestate rate are bounded, unit-labelled and show the available capacity beside them.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no manure routing form or digestate rate field with tonnes/lb-per-acre units and capacity beside it',
    );
    await startFarm(page);
    const action = await openAction(page, 'digester');
    await expect(action.getByText(/tonnes/i)).toBeVisible();
  });

  test('The build Review shows capital, revenue estimate, payback, feedstock assumption and cash after before confirmation.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the digester Review shows none of capital, revenue estimate, payback, feedstock assumption or cash after',
    );
    await startFarm(page);
    const action = await openAction(page, 'digester');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/feedstock/i)).toBeVisible();
    await expect(action.getByText(/cash after/i)).toBeVisible();
  });

  test('The build and each annual settlement end in an in-dialog receipt that reconciles to the project card.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the build receipt is the generic "That is done" line; there is no settlement receipt and no project card to reconcile to',
    );
    await startFarm(page);
    const action = await openAction(page, 'digester');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/project card/i)).toBeVisible();
  });

  test('The planner is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no digestate planner to keyboard through; the digester dialog is a generic form',
    );
    await startFarm(page);
    await openAction(page, 'digester');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
