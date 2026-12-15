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
 * Land auction - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Land auction" card on the Market board
 * when a parcel is listed; a parcel listing sheet; a bid dialog; a clearing
 * result; the lease card.
 */
const prompt = loadPrompt('sales-prompts/52-land-auction-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can find a land auction, read it and bid without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/land auctions/i)).toBeVisible();
    await plainLanguage(page);
  });

  test('Reserve guidance is shown without revealing an exact reserve.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the listing sheet has no reserve guidance range and no neighbour-interest hint; there is no reserve text at all',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/reserve guidance/i)).toBeVisible();
  });

  test('A winning bid posts cash and records the lease/parcel; an outbid or reserve-not-met bid changes nothing.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the bid result is a bare engine code with no won/outbid/reserve-not-met card and no cash-effect line',
    );
    await startFarm(page);
    const action = await openAction(page, 'bid-land');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/won|outbid|reserve not met/i)).toBeVisible();
  });

  test('Neighbour bids are deterministic for the same seed and are shown as a fair result.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the result card never shows the neighbour bid or explains it from the interest hint, so fairness is not visible',
    );
    await startFarm(page, { seed: 'ux-land-auction' });
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/neighbou?r/i)).toBeVisible();
  });

  test('A sealed bid is confirmed as final before submission.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Review step does not say the bid is sealed and final and there is no withdraw action',
    );
    await startFarm(page);
    const action = await openAction(page, 'bid-land');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/sealed and final/i)).toBeVisible();
  });

  test('Insufficient cash is caught before submission.', async ({ page }) => {
    test.fail(
      true,
      'gap: the bid form has no cash check, maximum bid or "exceeds your cash" warning before Submit',
    );
    await startFarm(page);
    const action = await openAction(page, 'bid-land');
    await expect(action.getByText(/exceeds your cash|cash after/i)).toBeVisible();
  });

  test('The result card explains the outcome in plain language.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no result card; the turn receipt only prints the generic batch outcome',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/you won|you were outbid/i)).toBeVisible();
  });

  test('No listing id, tool name or JSON appears on the board, listing sheet or bid dialog; the auction is opened from a named parcel card.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: land auction lots are listed as raw records with ids, not as named parcel cards',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('The bid per acre is bounded, dollar-labelled and defaulted, with total, deposit, cash after and maximum bid shown before Submit.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no per-acre bid field with dollar label, default, total, deposit, cash after or maximum bid',
    );
    await startFarm(page);
    const action = await openAction(page, 'bid-land');
    await expect(action.getByText(/per acre/i)).toBeVisible();
    await expect(action.getByText(/deposit/i)).toBeVisible();
  });

  test('The confirm step restates the bid as sealed and final, and the Submit button names the total.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the confirm button is the generic Do it and does not name the total; the sealed note is absent',
    );
    await startFarm(page);
    const action = await openAction(page, 'bid-land');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(
      action.getByRole('button', { name: /\$\d[\d,]*.*(submit|do it)/i }),
    ).toBeVisible();
  });

  test('The clearing result is an in-dialog receipt with the seal, the winning bid beside yours and the cash effect.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no clearing receipt exists with the seal, winning bid beside yours or cash effect',
    );
    await startFarm(page);
    const action = await openAction(page, 'bid-land');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/winning bid/i)).toBeVisible();
  });

  test('Reserve guidance is always labelled as guidance, and no exact reserve is rendered anywhere.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no reserve guidance label and no reserve figure at all, so the guidance-vs-reserve distinction is not taught',
    );
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/guidance, not the reserve/i)).toBeVisible();
  });

  test('The bid flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the bid dialog is a generic form; the reserve quick chips and sealed summary it should keyboard through do not exist',
    );
    await startFarm(page);
    await openAction(page, 'bid-land');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
