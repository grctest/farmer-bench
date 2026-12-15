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
 * Machinery auction - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an "Equipment auction" card on the Market
 * board when a sale is scheduled; a consign action on a machine; the hammer
 * reveal; inbox settlement.
 */
const prompt = loadPrompt('sales-prompts/49-machinery-auction-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can consign a machine, set a reserve and read the outcome without JSON.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the List a machine auction dialog has no reserve control and no hammer outcome; it only submits the machine',
    );
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    await expect(action.getByText(/reserve/i)).toBeVisible();
    await expect(action.getByText(/hammer/i)).toBeVisible();
    await plainLanguage(page);
  });

  test('The hammer estimate explains its factors and shows uncertainty.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no hammer estimate range or factor breakdown (book, condition, hours, age, market noise) anywhere in the auction flow',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/estimated hammer/i)).toBeVisible();
    await expect(office.getByText(/market noise/i)).toBeVisible();
  });

  test('A reserve-met lot settles to cash and removes the machine from the shed.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the auction dialog shows no settlement stage, so a reserve-met sale cannot be observed and the shed removal is not stated',
    );
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    await expect(action.getByText(/settle/i)).toBeVisible();
    await expect(action.getByText(/removed from the shed/i)).toBeVisible();
  });

  test('A passed lot charges the relist fee only when the player relists, and keeps the machine.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no passed-lot card, relist fee or withdraw action; a passed lot cannot even be seen',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/passed/i)).toBeVisible();
    await expect(office.getByText(/relist/i)).toBeVisible();
  });

  test('The same seed and the same choices produce the same hammer on retry.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the UI never shows a hammer, so determinism between two runs cannot be compared by the player',
    );
    await startFarm(page, { seed: 'ux-auction-seed' });
    const action = await openAction(page, 'auction-machine');
    await expect(action.getByText(/same seed/i)).toBeVisible();
  });

  test('The settlement ticket reconciles to the hammer minus commission.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no settlement ticket exists with hammer, commission and net lines',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/commission/i)).toBeVisible();
    await expect(office.getByText(/net/i)).toBeVisible();
  });

  test('A bound machine is blocked or warned before consignment.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the machine picker does not mark work-order-bound machines "in use on a work order" before consigning',
    );
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    await expect(action.getByText(/in use on a work order/i)).toBeVisible();
  });

  test('No raw machine id, tool name or JSON appears on the auction board, consignment dialog or settlement ticket; the machine is named and chosen from a list.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the equipment desk machine rows print raw record ids, and the auction listing records reuse the same rows',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('The reserve is bounded, unit-labelled in dollars and defaulted to the estimate midpoint, with the guidance band visible while it is set.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no reserve field at all, so no bounds, dollar label, midpoint default or guidance band',
    );
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    await expect(action.getByLabel(/reserve/i)).toBeVisible();
    await expect(action.getByText(/midpoint/i)).toBeVisible();
  });

  test('The listing and relist fees are in the deal block before Consign, and the button names the fee it will charge.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Consign button is the generic Do it, with no listing or relist fee anywhere in the dialog',
    );
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    await expect(action.getByText(/listing fee/i)).toBeVisible();
    await expect(action.getByText(/relist fee/i)).toBeVisible();
  });

  test('The settlement is a receipt in the dialog - hammer, commission and net reconcile - with "Consign another".', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no settlement receipt and no Consign another action',
    );
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(
      action.getByRole('button', { name: /consign another/i }),
    ).toBeVisible();
  });

  test('The consignment dialog is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no consignment dialog with reserve controls; the generic auction form is the only surface',
    );
    await startFarm(page);
    await openAction(page, 'auction-machine');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
