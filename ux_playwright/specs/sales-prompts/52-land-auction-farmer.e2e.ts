import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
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
 *
 * Analysis (Partially supported): `bid_on_land_auction` clears deterministic
 * neighbour bids and the Land desk already lists lots with opening bid and
 * reserve, but the board is an id-first table, reserve guidance and neighbour
 * hints are never surfaced, the exact reserve is shown instead, the auction is
 * picked by typing an id, and a bid has no sealed-bid summary or lasting
 * result card.
 *
 * Results (prompt_results/agent-sales-readiness-v2/52-land-auction-farmer):
 * PASS WITH FINDINGS; findings 0 high, 2 medium, 2 low - sale-lot clearing
 * gates on the catalog reserve while the soil/cycle engine reserve is advisory
 * (FB-52-01), sealed bids are retriable and neighbour bids are returned so the
 * auction is effectively open ascending (FB-52-02), per-acre field names carry
 * total cents for sale lots (FB-52-03) and caller price keys are ignored
 * (FB-52-04).
 */
const prompt = loadPrompt('sales-prompts/52-land-auction-farmer.md');

/** The Land desk in the Farm office. */
async function landDesk(page: import('@playwright/test').Page) {
  await openOffice(page, 'Land');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can find a land auction, read it and bid without JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    // The board is readable: opening bid and reserve per lot.
    await expect(
      office.getByRole('heading', { name: 'Land auctions' }),
    ).toBeVisible();
    const board = office.getByRole('table').filter({ hasText: 'Opening bid' });
    await expect(
      board.getByRole('columnheader', { name: 'Opening bid' }),
    ).toBeVisible();
    await expect(
      board.getByRole('columnheader', { name: 'Reserve' }),
    ).toBeVisible();
    // And the bid is a real catalog action with a form.
    const action = await openAction(page, 'bid-land');
    await expect(action.locator('input').first()).toBeVisible();
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    await plainLanguage(page);
  });

  test('Reserve guidance is shown without revealing an exact reserve.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    // The opposite of the criterion: the exact reserve is a column, with no
    // guidance range and no neighbour-interest hint anywhere.
    const board = office.getByRole('table').filter({ hasText: 'Opening bid' });
    await expect(
      board.getByRole('columnheader', { name: 'Reserve' }),
    ).toBeVisible();
    await expect(office.getByText(/guidance/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: FB-52-01 (Medium) - the board prints the exact reserve per lot while get_land_auctions already computes a soil/cycle guidance quote and neighbour hints that nothing renders; for sale lots only the catalog reserve gates',
    );
    await expect(office.getByText(/guidance, not the reserve/i)).toBeVisible();
  });

  test('A winning bid posts cash and records the lease/parcel; an outbid or reserve-not-met bid changes nothing.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'bid-land');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    // The outcome arrives as a receipt, not as a won/outbid/no-sale card.
    await expect(action.getByText(/Receipt|That is done|That did not go through/)).toBeVisible();
    // Engine authority (results stage 7): a bid that cannot settle leaves the
    // farm unchanged and is refused by name.
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const cashBefore =
        (await sessionDetail(request, sessionId)).context?.finance?.cashCents ??
        0;
      const refused = await submitTurn(request, sessionId, [
        {
          name: 'bid_on_land_auction',
          args: { auctionId: 'ux-no-such-auction', bidCents: 1 },
        },
      ]);
      expect(refused.ok, 'an unknown auction is refused').toBe(false);
      expect(refused.code).toBe('UNKNOWN_AUCTION');
      expect(
        (await sessionDetail(request, sessionId)).context?.finance
          ?.cashCents ?? 0,
        'a refused bid moves no cash',
      ).toBe(cashBefore);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: the result is a generic receipt of the engine code - there is no won/outbid/reserve-not-met card with the cash effect and no "nothing was charged" line',
    );
    await expect(action.getByText(/won|outbid|reserve not met/i)).toBeVisible();
  });

  test('Neighbour bids are deterministic for the same seed and are shown as a fair result.', async ({
    page,
  }) => {
    await startFarm(page, { seed: 'ux-land-auction' });
    const office = await landDesk(page);
    // Neighbour interest is not rendered at all.
    await expect(office.getByText(/neighbour bid|neighbour interest/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: neighbour bids settle deterministically in the engine but the UI shows no neighbour hint, no winning bid and no replay explanation, so fairness is not visible',
    );
    await expect(office.getByText(/neighbour bid|neighbour interest/i).first()).toBeVisible();
  });

  test('A sealed bid is confirmed as final before submission.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'bid-land');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/sealed and final/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: FB-52-02 (Medium) - the Review step is generic, nothing says the bid is sealed and final, no withdraw action exists, and a losing bid can be retried while neighbour bids are returned',
    );
    await expect(action.getByText(/sealed and final/i)).toBeVisible();
  });

  test('Insufficient cash is caught before submission.', async ({ page }) => {
    await startFarm(page);
    const action = await openAction(page, 'bid-land');
    // No cash check, maximum bid or cash-after line on the form.
    await expect(action.getByText(/exceeds your cash|cash after|maximum bid/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the engine only refuses at the win with required and available cash; the form shows no maximum bid, no cash-after and no pre-submit check',
    );
    await expect(action.getByText(/exceeds your cash|cash after/i)).toBeVisible();
  });

  test('The result card explains the outcome in plain language.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    // No result card exists; only the generic turn receipt.
    await expect(office.getByText(/you won|you were outbid/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: there is no result card - outbid and reserve-not-met are engine codes in a generic receipt, and the winning bid beside the player bid is cut by the four-line cap',
    );
    await expect(office.getByText(/you won|you were outbid/i)).toBeVisible();
  });

  test('No listing id, tool name or JSON appears on the board, listing sheet or bid dialog; the auction is opened from a named parcel card.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    // Lots are table rows led by the raw lot id in mono.
    const board = office.getByRole('table').filter({ hasText: 'Opening bid' });
    await expect(board.getByRole('rowheader').first()).toBeVisible();
    test.fail(
      true,
      'gap: land auction lots are raw id-first table rows, not named parcel cards - the auctionId is typed by hand with no entity option',
    );
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('The bid per acre is bounded, dollar-labelled and defaulted, with total, deposit, cash after and maximum bid shown before Submit.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'bid-land');
    // A bare cents field, generated from the schema, with no summary lines.
    await expect(action.locator('input').first()).toBeVisible();
    await expect(action.getByText(/per acre/i)).toHaveCount(0);
    await expect(action.getByText(/deposit/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the bid is a raw bidCents field with no dollar unit, no per-acre default, no chips, and no total, deposit, cash-after or maximum-bid summary before Submit',
    );
    await expect(action.getByText(/per acre/i)).toBeVisible();
    await expect(action.getByText(/deposit/i)).toBeVisible();
  });

  test('The confirm step restates the bid as sealed and final, and the Submit button names the total.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'bid-land');
    await action.getByRole('button', { name: 'Review' }).click();
    // The confirm is the generic Do it, with no total in its name.
    await expect(
      action.getByRole('button', { name: /^(Do it|Run check)$/ }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the confirm button is the generic Do it and does not name the total; the sealed-and-final restatement is absent',
    );
    await expect(
      action.getByRole('button', { name: /\$\d[\d,]*.*(submit|do it)/i }),
    ).toBeVisible();
  });

  test('The clearing result is an in-dialog receipt with the seal, the winning bid beside yours and the cash effect.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'bid-land');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/Receipt|That is done|That did not go through/)).toBeVisible();
    test.fail(
      true,
      'gap: no clearing receipt exists with the seal, the winning bid beside yours or the cash effect - only the generic receipt line',
    );
    await expect(action.getByText(/winning bid/i)).toBeVisible();
  });

  test('Reserve guidance is always labelled as guidance, and no exact reserve is rendered anywhere.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await landDesk(page);
    // The exact reserve is rendered, and nothing calls it guidance.
    const board = office.getByRole('table').filter({ hasText: 'Opening bid' });
    await expect(
      board.getByRole('columnheader', { name: 'Reserve' }),
    ).toBeVisible();
    await expect(office.getByText(/guidance, not the reserve/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the exact reserve is a visible column and a slice field, while the guidance label the prompt requires is nowhere - one or the other must be rendered, never both',
    );
    await expect(office.getByText(/guidance, not the reserve/i)).toBeVisible();
  });

  test('The bid flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'bid-land');
    // The generic form is focusable.
    await action.locator('input').first().focus();
    await expect(action.locator('input').first()).toBeFocused();
    test.fail(
      true,
      'gap: the bid dialog is a generic schema form - the per-acre stepper, quick chips and sealed summary it should keyboard through do not exist',
    );
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
