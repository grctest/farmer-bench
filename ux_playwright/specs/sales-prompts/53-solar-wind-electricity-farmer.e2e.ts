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
 * Solar and wind electricity - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an "Energy" card under Diversify; a field
 * action "Convert to energy"; a project card with payback; an annual payment
 * in the inbox; a decommission reserve line.
 */
const prompt = loadPrompt('sales-prompts/53-solar-wind-electricity-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can compare crop income and energy income before converting a field.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Convert a field to energy dialog has no crop-income versus energy-income comparison row',
    );
    await startFarm(page);
    const action = await openAction(page, 'energy');
    await expect(action.getByText(/cropping this field earned/i)).toBeVisible();
  });

  test('Conversion shows capital, annual payment, payback and decommission liability before confirmation.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the conversion Review does not show capital, annual payment, payback or decommission liability together',
    );
    await startFarm(page);
    const action = await openAction(page, 'energy');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/decommission/i)).toBeVisible();
    await expect(action.getByText(/payback/i)).toBeVisible();
  });

  test('Annual payments land in cash on the stated dates.', async ({ page }) => {
    test.fail(
      true,
      'gap: there is no energy project card or payment schedule to observe; the inbox has no energy payment ticket',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/annual payment/i)).toBeVisible();
  });

  test('The decommission liability is visible in net worth and is settled at end of life.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no decommission reserve card or net-worth liability line exists, and there is no end-of-life settlement action',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/decommission/i)).toBeVisible();
  });

  test('The UI does not imply weather changes revenue when the contract is flat.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no weather note on the energy surface at all, so the flat-contract labelling is missing rather than wrong',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/weather is shown for planning/i),
    ).toBeVisible();
  });

  test('The project card tracks cumulative revenue against capital.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no energy project card with cumulative revenue, capital or payback meter',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/cumulative revenue/i)).toBeVisible();
  });

  test('A failed build leaves the farm unchanged.', async ({ page }) => {
    test.fail(
      true,
      'gap: a failed conversion returns an engine code without a plain-language reason or an unchanged-farm statement',
    );
    await startFarm(page);
    const action = await openAction(page, 'energy');
    await expect(action.getByText(/nothing changed|no project was built/i)).toBeVisible();
  });

  test('No field id, contract id, tool name or JSON appears on the energy hub, the conversion dialog or the payment ticket.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: field records on the Water & Energy desk print raw ids, and there is no energy hub or payment ticket to scan',
    );
    await startFarm(page);
    await openOffice(page, 'Water & Energy');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('Capital, annual payment, payback and decommission are dollar/kW-labelled, bounded by the catalog, and marked as estimates until settled.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the conversion form carries no kW capacity, no decommission figure and no estimate tag on payback',
    );
    await startFarm(page);
    const action = await openAction(page, 'energy');
    await expect(action.getByText(/kW/)).toBeVisible();
    await expect(action.getByText(/estimate/i)).toBeVisible();
  });

  test('The conversion Review shows cash after and the lost crop income beside the energy income.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Review step shows neither cash after nor lost crop income beside the energy income',
    );
    await startFarm(page);
    const action = await openAction(page, 'energy');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/cash after/i)).toBeVisible();
    await expect(action.getByText(/lost crop income/i)).toBeVisible();
  });

  test('The build ends in an in-dialog receipt that reconciles capital, contract and liability, with "View project".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the build receipt is the generic "That is done" line with no capital/contract/liability lines and no View project action',
    );
    await startFarm(page);
    const action = await openAction(page, 'energy');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(
      action.getByRole('button', { name: /view project/i }),
    ).toBeVisible();
  });

  test('The conversion flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no dedicated conversion dialog with a field picker and project options to keyboard through',
    );
    await startFarm(page);
    await openAction(page, 'energy');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
