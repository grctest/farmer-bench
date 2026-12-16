import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Elevator buyer ranking - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market > Elevators board; a "rank
 * buyers" action; the destination confirmation; the receipt.
 *
 * Analysis (Partially supported): the engine computes a full net-revenue
 * ranking with headline, basis, premium, drying, freight and queue, and the
 * Market desk exposes it through a "Rank buyers" button plus a standing-only
 * net estimate; but no screen shows the ranked table or a why-this-rank
 * waterfall, competitor activity is never announced, and the
 * quoted-versus-realized comparison exists only as unformatted key/value rows.
 *
 * Results (prompt_results/agent-sales-readiness-v2/33-elevator-buyer-ranking-farmer):
 * functional with material defects; findings 0 high, 4 medium, 3 low - the
 * ranked net revenue is not the settlement amount (N33-01), competitor
 * occupancy is a static catalog share (N33-02), capacity readouts disagree so
 * the ranking can name an unbookable buyer (N33-03) and caller basis is only
 * softly ignored (N33-04).
 */
const prompt = loadPrompt('sales-prompts/33-elevator-buyer-ranking-farmer.md');

/** The farm office with the Settlement desk open. */
async function settlementDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Settlement');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The receiving board shared by the desk and the haul wizard's first step. */
function destinationBoard(office: Locator): Locator {
  return office.getByRole('region', { name: 'Settlement destinations' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Buyers are ranked by net revenue with headline, basis, freight and queue visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    const board = destinationBoard(office);
    await expect(board.getByRole('button', { name: 'Rank buyers' })).toBeVisible();
    // The board is honest that the ranking is computed by the engine tool.
    await expect(
      board.getByText(/The ranking is computed by get_elevator_matrix/),
    ).toBeVisible();
    // Engine authority (stage 2): the ranking sorts by net and the engine
    // chooses the top buyer by default, pricing it into a ticket net.
    const { sessionId } = await createSession(page.request);
    try {
      const matrix = await submitTurn(page.request, sessionId, [
        { name: 'get_elevator_matrix', args: { crop: 'corn', bushels: 100 } },
      ]);
      expect(matrix.ok, `the matrix answers: ${matrix.code}`).toBe(true);
      const details = matrix.results[0]?.details ?? {};
      expect(details['rankedBuyerId']).toEqual(expect.any(String));
      expect(
        details['dest'],
        'the engine defaults to the top-ranked net buyer',
      ).toBe(details['rankedBuyerId']);
      expect(details['rankingBypassed']).toBe(false);
      expect(details['settlementCents']).toEqual(expect.any(Number));
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the board lists unranked shared slots with capacity and queue days - the net-ranked matrix is deliberately not projected (MATRIX_NOT_PUBLISHED names destination net estimates and per-buyer capacity), and the tool result renders as flattened dotted keys',
    );
    await expect(
      office.getByRole('table', { name: 'Ranked buyers' }),
    ).toBeVisible();
  });

  test('The "why this rank" breakdown adds up from headline to net.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: there is no why-this-rank waterfall or table view - the matrix returns every component but nothing lays them out from headline to net',
    );
    await expect(
      office.getByRole('region', { name: 'Why this rank' }),
    ).toBeVisible();
  });

  test('The player cannot enter a basis or price; the reason is explained.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByText(/Pick the lot to sell/)).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /basis/i }),
    ).toHaveCount(0);
    await expect(
      office.getByRole('spinbutton', { name: /price/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: the basis field is absent rather than shown read-only, and no visible text explains that the market sets it (a basis contract still accepts a caller basis, so the rule needs the distinction spelled out)',
    );
    await expect(
      office.getByText('Basis can only be set by the market'),
    ).toBeVisible();
  });

  test('Competitor activity that changes queue or price is announced where the player will see it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: no competitor ticker or change mark exists - rival bookings lengthen the queue used in ranking, but the desk only shows a rotating owner id per slot',
    );
    await expect(
      office.getByRole('region', { name: 'Competitor ticker' }),
    ).toBeVisible();
  });

  test('The top-ranked buyer chosen by the player is the one that receives the grain and pays.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: there is no destination chooser recording which rank was picked - haul_load books the top rank in the engine, but no confirmation repeats the quoted net and the receipt shows posted net only',
    );
    await expect(
      office.getByRole('button', { name: /^Choose/ }),
    ).toBeVisible();
  });

  test('The receipt compares quoted and realized net with any difference explained.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await expect(office.getByText('Delivery queue')).toBeVisible();
    test.fail(
      true,
      'gap: the persisted receipt has no quoted figure, and the realized fields returned by the tool are never given a quoted-versus-realized comparison treatment',
    );
    await expect(office.getByText('Realized net')).toBeVisible();
  });

  test('A full or rejecting buyer offers a re-rank path without losing the load.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    const board = destinationBoard(office);
    await expect(board).toBeVisible();
    // Full days are already labelled with words, not tints.
    await expect(
      board.getByText(/Open|Nearly full|Full today|No elevator receiving slots are published/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a full destination is labelled "Full today" but offers no "Rank again" path and no statement that the load is kept - SLOT_FULL returns before the lot moves, invisibly to the player',
    );
    await expect(office.getByRole('button', { name: 'Rank again' })).toBeVisible();
  });

  test('The result appears in the journal and inbox and links to the ticket.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /^Journal/ }).click();
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no journal or inbox entry links a buyer-ranking sale result to its ticket',
    );
    await expect(turns.getByRole('link', { name: /^Ticket/ })).toBeVisible();
  });

  test('No raw buyer id, basis value as an id or JSON appears on the board; each buyer is shown by name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Market records' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no named buyer alternatives table - counterparty pickers use the id as the label and the outcome banner prints raw detail keys',
    );
    await expect(
      office.getByRole('table', { name: 'Buyer alternatives' }),
    ).toBeVisible();
  });

  test('Every net component is unit-labelled and the quoted net is marked as quoted until the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: flat details print String(value) without money formatting or "/bu", so netRevenueCents reads as a bare number, and nothing marks the figure "(quoted)"',
    );
    await expect(office.getByText('(quoted)')).toBeVisible();
  });

  test('The destination confirmation shows the quoted net and queue beside the Choose button before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: there is no destination confirmation - Rank opens the generic action form, so no Choose button has the quoted net and queue beside it',
    );
    await expect(
      office.getByRole('region', { name: 'Destination confirmation' }),
    ).toBeVisible();
  });

  test('Choosing ends on a confirmation receipt, and a test names the ranking invariant: the chosen buyer receives the grain and pays the quoted net (or the difference is explained).', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: the generic receipt names no rank and no quoted net, so neither the confirmation receipt nor the ranking invariant is stated on screen',
    );
    await expect(office.getByText(/receives the grain/i)).toBeVisible();
  });

  test('The board is axe-clean, has no horizontal overflow at 360 px in its stacked form, and the waterfall drawer returns focus on Escape.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await settlementDesk(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(destinationBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: there is no waterfall drawer to close with Escape or return focus from, and the six-column buyer table has no stacked 360 px form',
    );
    await expect(
      office.getByRole('region', { name: 'Why this rank' }),
    ).toBeVisible();
  });
});
