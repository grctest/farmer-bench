import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Machinery auction - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an "Equipment auction" card on the Market
 * board when a sale is scheduled; a consign action on a machine; the hammer
 * reveal; inbox settlement.
 *
 * Analysis (Partially supported): the machinery auction exists end to end in
 * the engine (`list_machine_auction`, `settle_machine_auction`,
 * `relist_machine_auction`) and the Auctions slice already publishes a hammer
 * estimate beside the reserve, but the player-facing flow is a generic tool
 * form plus a generic readout: no estimate range or factor rows, no reserve
 * guidance or fee preview, settle and relist with no auction surface, a passed
 * lot that disappears, and a receipt that truncates before proceeds and gain.
 */
const prompt = loadPrompt('sales-prompts/49-machinery-auction-farmer.md');

/** The Market desk in the Farm office. */
async function marketDesk(page: Page) {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can consign a machine, set a reserve and read the outcome without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    // The consign form is real, with a machine picker and a reserve field.
    await expect(action.getByLabel('Machine')).toBeVisible();
    await expect(action.getByLabel(/reserve/i)).toBeVisible();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    // But there is no hammer reveal or outcome surface in the dialog.
    await expect(action.getByText(/hammer/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the consign form has a reserve field but no hammer reveal or outcome readout - the auction result only appears as a generic receipt line',
    );
    await expect(action.getByText(/hammer/i)).toBeVisible();
    await plainLanguage(page);
  });

  test('The hammer estimate explains its factors and shows uncertainty.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // The Auctions slice prints one gross estimate beside reserve and book.
    await expect(office.getByRole('heading', { name: 'Auctions' })).toBeVisible();
    await expect(office.getByText(/grossEstimateCents/)).toBeVisible();
    await expect(office.getByText(/reserveCents/)).toBeVisible();
    test.fail(
      true,
      'gap: the hammer factors (condition, hours/4000 h, 4%/year age, ±10% market noise) are engine-only and the board prints one number with no band and no "why"',
    );
    await expect(office.getByText(/estimated hammer/i)).toBeVisible();
    await expect(office.getByText(/market noise/i)).toBeVisible();
  });

  test('A reserve-met lot settles to cash and removes the machine from the shed.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    // A receipt comes back, but it is the generic outcome and keeps four
    // cents lines - the hammer, commission and removal are not stated.
    await expect(action.getByText(/That is done/)).toBeVisible();
    test.fail(
      true,
      'gap: the auction receipt is the generic "That is done" line - no hammer, no settlement ticket and no statement that the machine left the shed',
    );
    await expect(action.getByText(/sold/i)).toBeVisible();
    await expect(action.getByText(/removed from the shed/i)).toBeVisible();
  });

  test('A passed lot charges the relist fee only when the player relists, and keeps the machine.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // The board filters to open lots only - a passed lot is invisible.
    await expect(office.getByRole('heading', { name: 'Auctions' })).toBeVisible();
    await expect(office.getByText(/passed/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the board filters status === "open", so a not_sold listing vanishes from the board, with no passed-lot card, no relist fee shown, and no Relist or Withdraw action',
    );
    await expect(office.getByText(/passed/i)).toBeVisible();
    await expect(office.getByText(/relist/i)).toBeVisible();
  });

  test('The same seed and the same choices produce the same hammer on retry.', async ({
    page,
  }) => {
    await startFarm(page, { seed: 'ux-auction-seed' });
    const action = await openAction(page, 'auction-machine');
    // Nothing in the form explains that the hammer is seeded and repeatable.
    await expect(action.getByLabel('Machine')).toBeVisible();
    await expect(action.getByText(/same seed/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the seeded hammer is engine truth and no UI copy says a retry with the same seed and choices repeats the result',
    );
    await expect(action.getByText(/same seed/i)).toBeVisible();
  });

  test('The settlement ticket reconciles to the hammer minus commission.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByRole('heading', { name: 'Auctions' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no settlement ticket with hammer, commission and net lines - commission and transport are engine values cut by the four-line receipt cap',
    );
    await expect(office.getByText(/commission/i)).toBeVisible();
    await expect(office.getByText(/net/i)).toBeVisible();
  });

  test('A bound machine is blocked or warned before consignment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office
      .getByRole('button', { name: /^Select machine / })
      .first()
      .click();
    // The Equipment desk's Auction check already explains dependencies.
    const auction = office.getByRole('region', { name: 'Auction check' });
    await expect(auction).toBeVisible();
    await expect(
      auction.getByText(/Dependent orders|Nothing open depends on this machine/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the warning lives only on the Equipment desk auction check - the consign form itself does not warn, and the machine options carry no bound status',
    );
    const action = await openAction(page, 'auction-machine');
    await expect(action.getByText(/in use on a work order/i)).toBeVisible();
  });

  test('No raw machine id, tool name or JSON appears on the auction board, consignment dialog or settlement ticket; the machine is named and chosen from a list.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    // The board readout prints machineId, and listings are not titled by name.
    await expect(office.getByRole('heading', { name: 'Auctions' })).toBeVisible();
    test.fail(
      true,
      'gap: the Auctions slice prints machineId and the machine picker appends the raw id; options carry no hours or condition, and the board has no machine name',
    );
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('The reserve is bounded, unit-labelled in dollars and defaulted to the estimate midpoint, with the guidance band visible while it is set.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    // A reserve field exists, but as raw cents with only a minimum of zero.
    const reserve = action.getByLabel(/reserve/i);
    await expect(reserve).toBeVisible();
    await expect(reserve).toHaveValue('');
    test.fail(
      true,
      'gap: reservePriceCents is a raw cents field with min 0 - no dollar unit, no maximum, no midpoint default and no guidance band',
    );
    await expect(action.getByText(/midpoint/i)).toBeVisible();
    await expect(action.getByText(/guidance/i)).toBeVisible();
  });

  test('The listing and relist fees are in the deal block before Consign, and the button names the fee it will charge.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    // The primary button is the generic Do it, with no fee in its name.
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(
      action.getByRole('button', { name: /^(Do it|Run check)$/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no listing or relist fee is shown before Consign - the listing posts no fee, the 7,500c relist fee is only echoed after a call, and the button is the generic Do it',
    );
    await expect(action.getByText(/listing fee/i)).toBeVisible();
    await expect(action.getByText(/relist fee/i)).toBeVisible();
  });

  test('The settlement is a receipt in the dialog - hammer, commission and net reconcile - with "Consign another".', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/Receipt/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt keeps four cents lines and offers a generic "Do another", not "Consign another" - the hammer, commission and net are not reconciled',
    );
    await expect(
      action.getByRole('button', { name: /consign another/i }),
    ).toBeVisible();
  });

  test('The consignment dialog is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'auction-machine');
    // The generic form is keyboard-reachable.
    await action.getByLabel('Machine').focus();
    await expect(action.getByLabel('Machine')).toBeFocused();
    test.fail(
      true,
      'gap: there is no consignment dialog with a reserve control, guidance band or fee block to keyboard through - the generic auction form is the only surface',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await page.keyboard.press('Escape');
    await expect(action).toBeHidden();
  });
});
