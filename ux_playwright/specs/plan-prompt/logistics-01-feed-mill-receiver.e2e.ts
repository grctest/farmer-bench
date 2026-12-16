import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Feed-mill receiving destination - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a haul card when a truck is free and grain
 * is ready; a destination summary on the map or logistics panel; a settlement
 * card in the inbox.
 *
 * Analysis (Partially supported): the Settlement desk has a real destination
 * board, a haul-and-settle wizard and an estimate ticket, but the board shows
 * one elevator's shared day slots rather than per-buyer destinations with
 * receiving bands, the feed mill is never a pinned row, the ranked net matrix
 * lives only inside `get_elevator_matrix` and never returns to the board, and
 * there is no reroute flow or in-dialog receipt for a booking.
 *
 * Results (prompt_results/entity-readiness/logistics/feed-mill-receiver):
 * partially functional; seed 42, realism_v1, 365 days, runtime not re-probed;
 * findings 2 medium, 2 low - the feed mill has a band and distance but no
 * market channel, so the matrix can neither rank nor quote it (FM-01), and
 * remaining capacity omits competitor occupancy that the booking gate
 * enforces (FM-02).
 */
const prompt = loadPrompt('plan-prompt/logistics-01-feed-mill-receiver.md');

/** Open the Settlement desk, which hosts the destination board and tickets. */
async function settlementDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Settlement');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByText('Selected ticket / contract'),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can route a truck to a receiver with room without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await settlementDesk(page);
    await expect(office.getByRole('heading', { name: 'Destinations' })).toBeVisible();
    await expect(office.getByRole('button', { name: 'Rank buyers' })).toBeVisible();
    await expect(office.getByRole('heading', { name: 'Delivery queue' })).toBeVisible();
    test.fail(
      true,
      'gap: the board prints the tool name get_elevator_matrix in player copy (destination-board.tsx:132-149) and the ranked result never returns to the board',
    );
    await plainLanguage(page);
  });

  test("Each buyer's free capacity is visible and matches what the delivery enforces.", async ({
    page,
  }) => {
    const office = await settlementDesk(page);
    // One shared gauge is published, but only for the pooled elevator.
    await expect(office.getByRole('heading', { name: 'Destinations' })).toBeVisible();
    // Engine authority (stage 1): the matrix lists feed_mill among the
    // receiving destinations with its own band, yet cannot quote it directly.
    const { sessionId } = await createSession(page.request);
    try {
      const matrix = await submitTurn(page.request, sessionId, [
        { name: 'get_elevator_matrix', args: {} },
      ]);
      expect(matrix.ok, `get_elevator_matrix answers: ${matrix.code}`).toBe(true);
      expect(JSON.stringify(matrix), 'the feed mill is a receiving row').toMatch(
        /feed_mill|feed mill/i,
      );
      const direct = await submitTurn(page.request, sessionId, [
        { name: 'get_elevator_matrix', args: { dest: 'feed_mill' } },
      ]);
      test.fail(
        true,
        'gap: FM-01 - feed_mill has a receiving band (6,000 bu/day) and a 24 km distance but no market-channel row, so get_elevator_matrix dest=feed_mill is refused with VALIDATION_ERROR while schedule_delivery dest=feed_mill works',
      );
      expect(direct.ok, 'the feed mill is rankable and quotable').toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the board is one elevator\'s shared day slots, not one row per buyer - per-buyer receiving bands are declared not published (haul-plan.ts:136-139)',
    );
    await expect(office.getByRole('row', { name: /Feed mill/ })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A full receiver is skipped or rerouted, never silently rejected.', async ({
    page,
  }) => {
    const office = await settlementDesk(page);
    await expect(office.getByRole('heading', { name: 'Destinations' })).toBeVisible();
    test.fail(
      true,
      'gap: a full slot only carries a Full today badge - no reroute action names an alternative receiver, distance and net difference (language.ts:218-219); FM-02 also means the matrix can advertise room that the booking gate refuses once rival occupancy counts',
    );
    await expect(office.getByRole('button', { name: /reroute/i })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A stale booking cannot reserve the same capacity twice.', async ({
    page,
  }) => {
    const office = await settlementDesk(page);
    await expect(office.getByRole('heading', { name: 'Delivery queue' })).toBeVisible();
    test.fail(
      true,
      'gap: bookings show a status string only (haul-settle-wizard.tsx:219-249) with no expiry clock, release action or Reserved / Delivered / Expired face',
    );
    await expect(office.getByText(/expired/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The settlement ticket is readable and appears in the inbox and ledger.', async ({
    page,
  }) => {
    const office = await settlementDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Selected ticket / contract' }),
    ).toBeVisible();
    await expect(
      office.getByRole('heading', { name: 'Settlement recap' }),
    ).toBeVisible();
    // Engine authority (stage 5): the matrix previews the same pure
    // settlement ticket the haul settles, line by line.
    const { sessionId } = await createSession(page.request);
    try {
      const matrix = await submitTurn(page.request, sessionId, [
        { name: 'get_elevator_matrix', args: {} },
      ]);
      expect(matrix.ok, `get_elevator_matrix answers: ${matrix.code}`).toBe(true);
      const published = JSON.stringify(matrix);
      expect(published, 'the ticket carries the gross').toMatch(/gross/i);
      expect(published, 'the ticket carries the freight').toMatch(/freight/i);
      expect(published, 'the ticket carries the net').toMatch(/net/i);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the ticket panel exists, but a posted ticket is not linked from the inbox or reconciled against a ledger line - the estimate rows carry quantity, net quote, gross and handling only (haul-plan.ts:47-63)',
    );
    await expect(office.getByText(/posted to cash/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Freight and proceeds post once and NAV counts the lot once.', async ({
    page,
  }) => {
    await settlementDesk(page);
    test.fail(
      true,
      'gap: no settlement receipt totals freight and proceeds once, and no NAV line counts the lot once - the settled waterfall only exists after the fact (settlement-preview.ts:292-346)',
    );
    await expect(
      page.getByText(/freight.*(net|total)|posts? once/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('No raw destination key, booking id or lot id appears on the board, the booking sheet or the ticket; ids live only in a disclosure.', async ({
    page,
  }) => {
    const office = await settlementDesk(page);
    const board = office.getByRole('region', { name: 'Settlement destinations' });
    await expect(board).toBeVisible();
    test.fail(
      true,
      'gap: each receiving-day row prints its raw slot id in monospace on the board instead of a human label (destination-board.tsx:113-118)',
    );
    await expect(board.locator('.font-mono')).toHaveCount(0);
  });

  test("Every load field is bounded by free capacity, unit-labelled in bu and defaulted to the truck's load.", async ({
    page,
  }) => {
    await settlementDesk(page);
    test.fail(
      true,
      'gap: the delivery quantity input is min=0 with no maximum from free capacity or the lot (haul-settle-wizard.tsx:200-213), and no helper text states the bound or the truck-load default',
    );
    await expect(page.getByText(/up to .* bu free today/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The booking sheet shows free capacity before and after, the freight and the net estimate (labelled) before the player commits.', async ({
    page,
  }) => {
    const office = await settlementDesk(page);
    test.fail(
      true,
      'gap: the booking sheet has no before/after capacity strip, no freight line and no labelled net estimate before commitment',
    );
    await expect(office.getByText(/net estimate/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Sending a truck ends in an in-dialog receipt with gross, freight and net and a "Post another load" action.', async ({
    page,
  }) => {
    const office = await settlementDesk(page);
    // The haul-and-settle wizard is the real entry point.
    await expect(
      office.getByRole('button', { name: 'Guided haul & settle' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the send step closes the wizard into the generic action form - the receipt has no gross / freight / net summary and no Post another load action (haul-settle-wizard.tsx:80-94)',
    );
    await expect(
      office.getByRole('button', { name: /Post another load/i }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
