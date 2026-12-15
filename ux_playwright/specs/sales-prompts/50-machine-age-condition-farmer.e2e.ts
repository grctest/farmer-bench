import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  unitsOnNumbers,
} from '../../support/probes.ts';

/**
 * Machine age and condition - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Machine health" card in the shed; a
 * repair suggestion ("This tractor is at 41% condition - repair or replace?");
 * the net-worth card's machinery line.
 */
const prompt = loadPrompt('sales-prompts/50-machine-age-condition-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can see why a machine is worth what it is worth (hours, age, condition).', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /^Select machine / })
      .first()
      .click();
    await expect(office.getByText('Engine hours')).toBeVisible();
    await expect(office.getByText(/condition/i).first()).toBeVisible();
    await expect(office.getByText('Book value')).toBeVisible();
  });

  test('Repair options show cost versus value gain before the player spends.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Repair & service panel shows parts, labour, total and downtime but never the condition or resale gain the repair buys',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/value gain|resale gain/i)).toBeVisible();
  });

  test('A repair changes condition and value in the machine card and in net worth.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the repair form has no before/after condition and value preview, and the net-worth machinery line is not reconciled to a repair',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/condition after|after repair/i)).toBeVisible();
    await expect(office.getByText(/machinery/i).first()).toBeVisible();
  });

  test('Depreciation appears as an explained line, not a mystery drop.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the valuation view shows no depreciation line or per-year explanation, only a current book value',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/depreciation/i)).toBeVisible();
  });

  test('Selling uses the condition-scaled quote and posts gain/loss.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Sell equipment dialog shows no condition-scaled quote and the receipt posts no gain/loss line',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-machine');
    await expect(action.getByText(/gain|loss/i)).toBeVisible();
  });

  test('A repair that is not worth it is marked as such.', async ({ page }) => {
    test.fail(
      true,
      'gap: the repair table has no net-gain column and no "not worth it" recommendation chip',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/not worth it/i)).toBeVisible();
  });

  test('A blocked repair leaves the machine unchanged and explains why.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a blocked repair is not explained in place with a reassign/wait choice and an unchanged-machine statement',
    );
    await startFarm(page);
    const action = await openAction(page, 'repair-machine');
    await expect(action.getByText(/nothing changed|no repair was made/i)).toBeVisible();
  });

  test('No machine id, tool name or JSON appears on the valuation tab, the repair dialog or net worth; the machine is picked from a named list.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the machine rows and dossier render raw record ids (and a dossier labelled by id), so an engine id is on screen',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    await noEngineIds(page);
  });

  test('Every money and percentage figure is unit-labelled, and an unappraised machine says so rather than showing zero.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no "not appraised yet" state; a machine without a valuation is simply omitted rather than labelled',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/not appraised yet/i)).toBeVisible();
  });

  test('The repair dialog shows cost, condition gain, book and resale gain and cash after before the player confirms.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the repair Review step lists cost and downtime only; there is no condition gain, book/resale gain or cash-after block',
    );
    await startFarm(page);
    const action = await openAction(page, 'repair-machine');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/cash after/i)).toBeVisible();
    await expect(action.getByText(/condition gain/i)).toBeVisible();
  });

  test('The repair ends in an in-dialog receipt with "Repair another", and the net-worth line reconciles to it.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the repair receipt is the generic "That is done" line with no Repair another action and no net-worth reconciliation',
    );
    await startFarm(page);
    const action = await openAction(page, 'repair-machine');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(
      action.getByRole('button', { name: /repair another/i }),
    ).toBeVisible();
  });

  test('The repair flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the repair flow is a generic form with no dedicated valuation/repair dialog to keyboard through',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /^Select machine / })
      .first()
      .click();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await unitsOnNumbers(page);
  });
});
