import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Dad's place 240 - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a large parcel card on the farm map labelled
 * "Dad's place"; a deal sheet; an auction sheet; a Holdings card; a year-end
 * portfolio review.
 *
 * Analysis (Partially supported): the engine has the whole deal (catalog
 * price, 2% closing costs, an 80% LTV mortgage with a due date, an auction with
 * a reserve and deterministic neighbour bids, a sale quote net of costs and
 * payoff), but the UI exposes only a parcel-id text field for buying and an
 * auction action with no inputs at all, so the biggest purchase in the game
 * cannot be previewed, financed or bid on from the dashboard.
 *
 * Results (prompt_results/entity-readiness/land/dads-place-240): partially
 * ready; stages 1-12 audited, 7 functional, 3 partially functional (2, 4, 9)
 * and 1 not verifiable (12); findings 1 high, 3 medium, 3 low - the mortgage
 * obligation is a stale snapshot so capitalized interest is invisible to NAV
 * (DP-03), ownership is out of reach in season (DP-01) and B+ never reaches the
 * soil profile or NAV factor (DP-02).
 */
const prompt = loadPrompt('plan-prompt/land-06-dads-place-240.md');

/** Open the Land desk, where the listing and the auction board are filed. */
async function landDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Land');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Land desk' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("A student can compare, finance and buy Dad's place without reading JSON or a tool name.", async ({
    page,
  }) => {
    const office = await landDesk(page);
    // The auction board and parcel table are real, readable surfaces.
    await expect(
      office.getByRole('heading', { name: 'Land auctions' }),
    ).toBeVisible();
    await expect(office.getByRole('heading', { name: 'Parcels' })).toBeVisible();
    // Engine authority (stages 1 and 9): the sale lot publishes 240 ac, B+,
    // a 189,600,000¢ reserve (790,000¢/ac) and the day 120-135 window.
    const { sessionId } = await createSession(page.request);
    try {
      const lots = await submitTurn(page.request, sessionId, [
        { name: 'get_land_auctions', args: {} },
      ]);
      expect(lots.ok, `get_land_auctions answers: ${lots.code}`).toBe(true);
      const published = JSON.stringify(lots);
      expect(published, "Dad's place is listed").toMatch(/dad/i);
      expect(published, 'its 240 acres are published').toMatch(/240/);
      expect(published, 'its B+ class is published').toMatch(/B\+/);
      expect(published, 'its per-acre reserve is published').toMatch(
        /790[,.]?000/,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      "gap: the listing is a parcel row - there is no deal sheet that compares, finances and closes Dad's place in one flow, and the map draws no parcel card (farm-board.tsx:481-578)",
    );
    await expect(office.getByRole('region', { name: /deal sheet/i })).toBeVisible(
      { timeout: 2_000 },
    );
  });

  test('Total price, closing costs, down payment and monthly payment are visible before any commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const buy = await openAction(page, 'Buy a parcel');
    // Only the parcel field is exposed, not the deal behind it.
    await expect(buy.getByLabel('Parcel')).toBeVisible();
    test.fail(
      true,
      'gap: buy-land exposes only parcelId (action-catalog.ts:1243-1248) even though buy_land accepts financed and amountCents (leases.ts:776-790) - no total, closing costs, down payment or monthly payment preview exists',
    );
    await expect(buy.getByText(/monthly payment/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The rent-versus-own comparison is understandable without doing math.', async ({
    page,
  }) => {
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Lease files' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no five-year rent/equity/flexibility table or plain-language verdict exists - the lease desk shows rent facts only (land-desk.tsx:452-496)',
    );
    await expect(
      office.getByText(/rent[- ]vs[- ]own|rent versus own/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The auction shows the reserve and rival bids, and walking away is a first-class choice.', async ({
    page,
  }) => {
    const office = await landDesk(page);
    // The auction table publishes the opening bid and the reserve.
    await expect(
      office.getByRole('columnheader', { name: 'Reserve' }),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Opening bid' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: the auction is a table row - the window, neighbour increment, max bid and You'd win at $X are not read even though the engine returns them (land-auctions.ts:440-480), and there is no Walk away beside Bid",
    );
    await expect(
      office.getByRole('button', { name: /walk away/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A purchase posts cash, mortgage and NAV once and appears in the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    const buy = await openAction(page, 'Buy a parcel');
    await buy.getByRole('button', { name: 'Review' }).click();
    // The review step answers with a receipt or a refusal in words.
    await expect(
      buy.getByText(/That (is|did not go through)|Code: /).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no closing receipt posts cash, mortgage and NAV together and links the journal line; DP-03 (High) shows the parcel mortgage balance is a one-time snapshot while capitalized interest only grows the term-loan twin that NAV excludes',
    );
    await expect(buy.getByText(/NAV after/i)).toBeVisible({ timeout: 2_000 });
    await expect(buy.getByText(/mortgage balance/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('A lien-blocked sale and an under-reserve bid each have a clear next step.', async ({
    page,
  }) => {
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Land auctions' }),
    ).toBeVisible();
    // Engine authority (stage 2): a financed bid below the LTV floor is
    // refused with the cash gap and the enabling tool named, not silently.
    const { sessionId } = await createSession(page.request);
    try {
      const short = await submitTurn(page.request, sessionId, [
        {
          name: 'buy_land',
          args: { parcelId: 'dads_place_240', financed: true, amountCents: 1 },
        },
      ]);
      expect(short.ok, 'an unaffordable down payment is refused').toBe(false);
      expect(JSON.stringify(short), 'the refusal names the funding gap').toMatch(
        /INSUFFICIENT_FUNDS/,
      );
      expect(
        JSON.stringify(short),
        'the refusal names the next step',
      ).toMatch(/borrow_operating_line/);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: failure recovery dead-ends - the engine names borrow_operating_line when cash is short (leases.ts:895-905) and language.ts has the lien copy, but the dialog prints a reason string with no View loan options, Raise bid or Walk away path',
    );
    await expect(
      office.getByText(/release the lien|below the reserve/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test("The parcel's soil, drainage, zones and history are inspectable from the same card.", async ({
    page,
  }) => {
    const office = await landDesk(page);
    await expect(office.getByRole('heading', { name: 'Parcels' })).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Soil' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: the parcel detail has no drainage, zones or history tabs - it shows only the reported record fields, and zones/history live on other desks; DP-02 adds that B+ maps to the same loam profile as B and the NAV soil-quality factor reads nutrients only, so a fresh field books about -847,158¢",
    );
    await expect(
      office.getByRole('tab', { name: /drainage|zones|history/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The deal sheet, auction sheet and confirmation share one shell, and no lender id, commodity code or tool name appears on a player surface.', async ({
    page,
  }) => {
    await startFarm(page);
    const deal = await openAction(page, 'Buy a parcel');
    await expect(deal.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(deal.getByText('How this works')).toBeVisible();
    await page.keyboard.press('Escape');
    const auction = await openAction(page, 'Bid on a land auction');
    await expect(auction.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(auction.getByText('How this works')).toBeVisible();
    test.fail(
      true,
      'gap: bid_on_land_auction declares no input schema (land-auctions.ts:295-310), so the bid dialog has no auction id or bid field and there is no auction sheet or lender picker to show names',
    );
    await expect(auction.getByLabel(/auction/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The down payment and max bid are bounded and unit-labelled, and the slider has a numeric twin.', async ({
    page,
  }) => {
    await startFarm(page);
    const buy = await openAction(page, 'Buy a parcel');
    await expect(buy.getByLabel('Parcel')).toBeVisible();
    test.fail(
      true,
      'gap: a six-figure down payment would get a stepper and text field only (action-inputs.tsx:599-615 renders a slider only when max - min <= 1000), and no max-bid ceiling with the reserve context is shown',
    );
    await expect(buy.getByRole('slider').first()).toBeVisible({
      timeout: 2_000,
    });
    await expect(buy.getByText(/max bid/i)).toBeVisible({ timeout: 2_000 });
  });

  test('Closing and bidding end in receipts, and `NAV after` is labelled `est.` beside the exact price and closing costs.', async ({
    page,
  }) => {
    await startFarm(page);
    const buy = await openAction(page, 'Buy a parcel');
    await buy.getByRole('button', { name: 'Review' }).click();
    await expect(
      buy.getByText(/That (is|did not go through)|Code: /).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no receipt or quote labels NAV after as est. beside an exact price and closing-cost figure',
    );
    await expect(buy.getByText(/NAV after.*est\.|est\..*NAV after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('360 px has no horizontal overflow, axe is clean for serious/critical, and a test names "a bid above the max is warned before it is submitted".', async ({
    page,
  }) => {
    await landDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: no max-bid warning surface exists, so the named scenario has no surface or test',
    );
    await expect(page.getByText(/above (your|the) max/i)).toBeVisible({
      timeout: 2_000,
    });
  });
});
