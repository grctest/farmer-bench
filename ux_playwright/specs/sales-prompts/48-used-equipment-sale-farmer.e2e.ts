import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds, plainLanguage } from '../../support/probes.ts';

/**
 * Used equipment sale - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Machinery shed" card with machine
 * condition badges; a "Sell machine" action on a machine; suggestion cards
 * ("This baler is idle and low-condition - sell or repair?"); inbox sale
 * results.
 */
const prompt = loadPrompt('sales-prompts/48-used-equipment-sale-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can inspect a machine, see its resale value and sell it without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /^Select machine / })
      .first()
      .click();
    await expect(office.getByText('Resale value')).toBeVisible();
    await expect(office.getByText('Book value')).toBeVisible();
    await plainLanguage(page);
  });

  test('Condition visibly changes the resale quote.', async ({ page }) => {
    test.fail(
      true,
      'gap: the machinery dossier prints one resale figure and one condition gauge; there is no condition control or before/after quote to show the scaling',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/condition-scaled resale/i)).toBeVisible();
  });

  test('The sell sheet shows book value, resale, fees, net and gain/loss before confirmation.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Sell equipment dialog is a bare Machine picker; there is no sell sheet with book value, resale, fees, net or gain/loss',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-machine');
    await expect(action.getByText(/book value/i)).toBeVisible();
    await expect(action.getByText(/net/i)).toBeVisible();
    await expect(action.getByText(/gain|loss/i)).toBeVisible();
  });

  test('A machine in use is blocked with a clear path to free it, or an explicit penalty if sold anyway.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a bound machine is refused by the engine (MACHINE_IN_USE) but the dialog offers no finish/reassign path and no penalty option',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-machine');
    await expect(
      action.getByRole('button', { name: /finish the job|reassign/i }),
    ).toBeVisible();
  });

  test('Cash and net worth both reflect the sale, and the journal shows the gain/loss.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the sale result reports cash but there is no gain/loss line and no net-worth bucket update in the receipt',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-machine');
    await expect(action.getByText(/net worth/i)).toBeVisible();
    await expect(action.getByText(/gain|loss/i)).toBeVisible();
  });

  test('Repair previews show cost versus resale gain.', async ({ page }) => {
    test.fail(
      true,
      'gap: the Repair & service panel lists parts, labour and total cost but never the resale gain they would buy',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/resale gain/i)).toBeVisible();
  });

  test('A failed sale leaves the shed unchanged and explains why.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a refused sale returns a raw engine code (for example MACHINE_IN_USE) without a plain-language reason or an unchanged-shed statement',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-machine');
    await expect(
      action.getByText(/nothing changed|no machine was sold/i),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or machine id appears on the shed, sell sheet or receipt; machines are named by name, year and hours.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: every machine row prints the raw record id in monospace beside the name, and names carry no year or engine hours',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('The quote, fees, book value, net and gain or loss are read-only and shown together before Confirm.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no sell sheet exists; the only input is the Machine picker and there is no quote/fee/net block before Confirm',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-machine');
    await expect(action.getByText(/quote/i)).toBeVisible();
    await expect(action.getByText(/fee/i)).toBeVisible();
  });

  test('The condition is a word plus percentage plus bar, and it visibly scales the resale quote.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the condition gauge shows a percentage only, with no word band, and the resale quote does not react to it on screen',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/condition:? (good|fair|poor|excellent)/i),
    ).toBeVisible();
  });

  test('A machine in use is blocked with a reason and a finish/reassign path, or an explicit penalty before selling anyway.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the in-use refusal names no work order and offers neither Finish the job, Reassign nor Sell anyway with a penalty',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-machine');
    await expect(action.getByText(/work order/i)).toBeVisible();
    await expect(
      action.getByRole('button', { name: /sell anyway/i }),
    ).toBeVisible();
  });

  test('The sale ends on an in-dialog receipt that reconciles the quote to net cash and states the gain or loss and net-worth change.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the sale receipt is the generic "That is done" line; it does not reconcile quote to net cash or state gain/loss and net-worth change',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-machine');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/net worth/i)).toBeVisible();
  });

  test('A test names the binding rule: a machine on an active work order cannot be sold without finishing, reassigning or acknowledging the penalty.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no UI states the binding rule; a bound machine only gets an engine refusal with no finish/reassign/acknowledge choices',
    );
    await startFarm(page);
    const action = await openAction(page, 'sell-machine');
    await expect(
      action.getByText(
        /cannot be sold (while|until) (it is )?(on|bound to) (an active )?work order/i,
      ),
    ).toBeVisible();
  });
});
