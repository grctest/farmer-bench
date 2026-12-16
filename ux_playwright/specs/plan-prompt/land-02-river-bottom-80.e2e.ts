import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * River bottom 80 - gameplay UX prompt
 *
 * Where it appears (Guided Farm): river-bottom parcel card with a `Flood risk`
 * chip; `Standing water` alert after storms; drainage panel; zone map; auction
 * board; sale quote.
 *
 * Analysis (Partially supported): the Water desk already reads real per-field
 * drainage facts (pore space, ponding, tile, effective mm/day, retention,
 * outlet, trafficability, blowout) and the engine raises alerts that name
 * `repair_tile` or `install_tile`, but neither tool is in the player action
 * catalog, the parcel's flood-risk identity never reaches the map or a brief,
 * and there is no storm-damage card, wet-year history flag or purchase/sale
 * quote for the wet-year trade-off.
 *
 * Results (prompt_results/entity-readiness/land/river-bottom-80): partially
 * ready; stages 1-12 audited, 8 functional, 3 partially functional (2, 5, 9)
 * and 1 not verifiable (12); findings 3 medium, 2 low - acquired fields drop
 * the `flood_risk` feature (RB-01), the rent lot publishes 28,000¢/ac while the
 * gate is the ~17,805¢/ac engine reserve (RB-02), and `flood_risk` itself is a
 * label plus setback, not a hydrology or yield mechanic (RB-03).
 */
const prompt = loadPrompt('plan-prompt/land-02-river-bottom-80.md');

/** Open the Water & Energy desk, where drainage is filed. */
async function waterDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Water & Energy');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Water desk' }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can explain why the river bottom is both the best and the riskiest ground.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Parcels' })).toBeVisible();
    // The parcel table publishes the soil class and the rent it commands.
    await expect(office.getByRole('columnheader', { name: 'Soil' })).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Rent / acre' }),
    ).toBeVisible();
    test.fail(
      true,
      "gap: the parcel's flood-risk identity is absent - the Land desk prints soil class and rent but no flood chip or wet-year note, and the map has no parcel layer (land-desk.tsx:368-450, farm-board.tsx:481-523)",
    );
    await expect(office.getByText(/flood risk/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Flood risk, drainage capacity and outlet condition are visible before planting.', async ({
    page,
  }) => {
    const office = await waterDesk(page);
    // The drainage table already publishes capacity, outlet and trafficability.
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Effective' }),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Outlet' }),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Traffic' }),
    ).toBeVisible();
    // Engine authority (stages 1 and 10): the auction row for this parcel
    // publishes its A soil class and its flood-risk feature.
    const { sessionId } = await createSession(page.request);
    try {
      const lots = await submitTurn(page.request, sessionId, [
        { name: 'get_land_auctions', args: {} },
      ]);
      expect(lots.ok, `get_land_auctions answers: ${lots.code}`).toBe(true);
      const published = JSON.stringify(lots);
      expect(published, 'the river bottom is listed').toMatch(/river.?bottom/i);
      expect(published, 'its flood risk is disclosed').toMatch(/flood/i);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no flood brief joins the pieces the engine already publishes - there is no flood-risk chip, last flood day or storm outlook beside the drainage capacity and outlet condition',
    );
    await expect(office.getByText(/flood risk/i).first()).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Storm damage produces an actionable repair, not a silent yield loss.', async ({
    page,
  }) => {
    const office = await waterDesk(page);
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: tile installation and repair are engine registry tools with no player action, so the drainage table can show a blowout and have nothing to press (water-desk.tsx:530-533, :1833-1848)',
    );
    await expect(
      office.getByRole('button', { name: /repair/i }).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test("Tile installation and repair visibly change the field's water state.", async ({
    page,
  }) => {
    const office = await waterDesk(page);
    // Effective drainage is published in mm/day per field.
    await expect(office.getByText(/mm\/day/).first()).toBeVisible();
    // Engine authority (stage 8): tile install and blowout repair exist as
    // registry tools with the 95,000¢/ac default system, even without a
    // catalog action.
    const { sessionId } = await createSession(page.request);
    try {
      const context = await turnContext(page.request, sessionId);
      const names = (context.tools ?? []).map((tool) => tool.name);
      expect(names, 'the tile install tool exists').toContain('install_tile');
      expect(names, 'the blowout repair tool exists').toContain('repair_tile');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: install_tile and repair_tile have no catalog action and no confirm preview, so no capacity before -> after is ever shown',
    );
    await expect(
      office.getByText(/capacity.*(->|→|before).*after/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Zones and crop history are visible and persist across seasons.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Crop desk' }),
    ).toBeVisible();
    await expect(
      office.getByRole('heading', { name: /Field conditions/ }),
    ).toBeVisible();
    // Engine authority (stage 6): field status publishes the bounded
    // four-season history the History tab would render.
    const { sessionId } = await createSession(page.request);
    try {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_field_status', args: {} },
      ]);
      expect(status.ok, `get_field_status answers: ${status.code}`).toBe(true);
      expect(
        JSON.stringify(status.results[0]?.details),
        'the last four seasons are on the field record',
      ).toMatch(/fieldHistory/);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: history has yields but no wet-year flag, there is no History tab in the field drawer, and the zone data lives on the Field desk away from the flood brief',
    );
    await expect(
      office.getByRole('tab', { name: /History|Zones/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Auction bids, purchase and sale show all costs and settle once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Land');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The auction table publishes the opening bid and the reserve.
    await expect(
      office.getByRole('heading', { name: 'Land auctions' }),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Reserve' }),
    ).toBeVisible();
    // Engine authority (stage 9): the lot publishes 28,000¢/ac catalog rent
    // while the bid gate for this priced parcel is the engine reserve.
    const { sessionId } = await createSession(page.request);
    try {
      const lots = await submitTurn(page.request, sessionId, [
        { name: 'get_land_auctions', args: {} },
      ]);
      expect(lots.ok, `get_land_auctions answers: ${lots.code}`).toBe(true);
      expect(
        JSON.stringify(lots),
        'the catalog rent is published on the lot',
      ).toMatch(/28[,.]?000|280\.00/);
    } finally {
      await stopSession(page.request, sessionId);
    }
    await page.keyboard.press('Escape');
    const buy = await openAction(page, 'Buy a parcel');
    await expect(buy.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no purchase or sale quote carries the premium price, closing costs, lien or capital gain, even though the settlement-preview labels exist (settlement-preview.ts:66-97)',
    );
    await expect(buy.getByText(/capital gain/i)).toBeVisible({
      timeout: 2_000,
    });
    // Ideal (RB-02): the lot states which reserve is authoritative instead of
    // publishing a rent the bid gate does not enforce.
    const remaining = await createSession(page.request);
    try {
      const lots = await submitTurn(page.request, remaining.sessionId, [
        { name: 'get_land_auctions', args: {} },
      ]);
      expect(JSON.stringify(lots)).toMatch(/authoritativeReserveCentsPerAcre/);
    } finally {
      await stopSession(page.request, remaining.sessionId);
    }
  });

  test('Rejections are specific and non-destructive.', async ({ page }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const result = await submitTurn(request, sessionId, [
        { name: 'end_phase', args: {} },
        { name: 'not_a_real_tool', args: {} },
      ]);
      expect(result.ok, 'a batch with one bad call is refused').toBe(false);
      const rejected = result.results.at(-1);
      expect(rejected?.ok).toBe(false);
      expect(rejected?.code, 'the refusal names a specific code').toBeTruthy();
      expect(
        result.results.some((entry) => entry.rolledBack === true),
        'the earlier call is rolled back, not applied',
      ).toBe(true);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused batch moves no cash',
      ).toBe(before.context?.finance?.cashCents ?? 0);
      expect(
        after.context?.session.phase,
        'the phase did not advance on a refused batch',
      ).toBe(before.context?.session.phase);
      // Engine authority (stage 11): a parcel that is not held cannot be sold
      // twice, and the refusal is specific.
      const sell = await submitTurn(request, sessionId, [
        { name: 'sell_land', args: { parcelId: 'river_bottom_80' } },
      ]);
      expect(sell.ok, 'selling a parcel that is not held is refused').toBe(false);
      expect(JSON.stringify(sell), 'the refusal names the unknown parcel').toMatch(
        /UNKNOWN_PARCEL/,
      );
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The drainage and parcel dialogs share one shell, and no outlet mode code, parcel id or tool name appears on a player surface.', async ({
    page,
  }) => {
    await startFarm(page);
    const buy = await openAction(page, 'Buy a parcel');
    await expect(buy.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(buy.getByText('How this works')).toBeVisible();
    test.fail(
      true,
      'gap: there is no drainage dialog to share the shell, the parcel is a free-text id input (action-fields.ts:904), and the outlet mode appears only as a raw record value',
    );
    await expect(buy.getByRole('combobox', { name: 'Parcel' })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The tile acres are bounded to the field and defaulted to the wettest zone, and the repair confirm shows acres and cost before posting.', async ({
    page,
  }) => {
    const office = await waterDesk(page);
    await expect(office.getByText('Drainage', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: neither tile nor repair is a catalog action, so there is no acres bound, no wettest-zone default and no repair confirm with acres and cost',
    );
    await expect(office.getByText(/wettest zone/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Each repair, lease, purchase and sale ends in a receipt, and the purchase quote pairs the price with the flood-risk explanation.', async ({
    page,
  }) => {
    await startFarm(page);
    const buy = await openAction(page, 'Buy a parcel');
    await buy.getByRole('button', { name: 'Review' }).click();
    // The review step does answer with a receipt or a refusal in words.
    await expect(
      buy.getByText(/That (is|did not go through)|Code: /).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the generic receipt has no flood-risk explanation and no repair receipt exists; no quote pairs the price with the wet-year history',
    );
    await expect(buy.getByText(/flood risk/i)).toBeVisible({ timeout: 2_000 });
  });

  test('The zone map has a keyboard table equivalent, 360 px has no horizontal overflow, axe is clean for serious/critical, and a test names "a blowout repair restores the tile and posts its cost once".', async ({
    page,
  }) => {
    const office = await waterDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no named zone map table (the Zone board renders only published zone rows), and the named blowout-repair scenario has no surface or test',
    );
    await expect(
      office.getByRole('table', { name: /zone map/i }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
