import type { Locator, Page } from '@playwright/test';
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
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Home place 40 - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the home parcel card on the farm map;
 * `Lease` card in the Holdings panel; field drawer tabs for Soil, Water,
 * History and Zones; Inbox lease notices; the auction board; a sale quote
 * panel.
 *
 * Analysis (Partially supported): the Land desk renders parcels with tenure,
 * rent and expiry, lease files with notice-days badges, an auction table, land
 * obligations and a three-step renewal wizard with a negotiation room, and the
 * catalog exposes buy, sell, bid and renegotiate tools; but the home parcel
 * never reaches the farm map, there is no lease calendar or notice-day
 * countdown, the renegotiation request and its deadline are invisible, and the
 * engine's purchase and sale quotes are unread.
 *
 * Results (prompt_results/entity-readiness/land/home-place-40): partially
 * ready; stages 1-12 audited, 7 functional, 3 partially functional (2, 9, 11)
 * and 1 not verifiable (12); findings 2 medium, 3 low - the starting-lease
 * buyout is priced from another parcel's catalog minimum (HP-01) and a rent
 * lot can publish a rent that is not the bid gate (HP-02).
 */
const prompt = loadPrompt('plan-prompt/land-01-home-place-40.md');

/** Open the Land desk, where parcels, leases and auctions are filed. */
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
  test('A student can explain the difference between leased and owned ground and where each appears in net worth.', async ({
    page,
  }) => {
    const office = await landDesk(page);
    await expect(office.getByRole('heading', { name: 'Parcels' })).toBeVisible();
    // Tenure is published as a stat and as a table column.
    await expect(office.getByText('Leased / owned')).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: 'Tenure' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the office Land KPIs count pasture acres, grazing leases and easements only (office-dialog.tsx:405-439) - no net-worth split separates leased ground from owned equity',
    );
    await expect(office.getByText(/net worth/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The lease calendar shows notice day and installments before they arrive.', async ({
    page,
  }) => {
    const office = await landDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Lease files' }),
    ).toBeVisible();
    // A lease file does publish its notice-days badge and term end.
    await expect(office.getByText(/Notice \d+d/).first()).toBeVisible();
    // Engine authority (stage 3): notice day 185 and installments [1, 215]
    // are live in get_lease_status, not just constants.
    const { sessionId } = await createSession(page.request);
    try {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_lease_status', args: {} },
      ]);
      expect(status.ok, `get_lease_status answers: ${status.code}`).toBe(true);
      const published = JSON.stringify(status);
      expect(published, 'the notice day is published').toMatch(/185/);
      expect(published, 'both installment days are published').toMatch(/215/);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no lease calendar - notice day (185) and the two installments are engine constants (lease-shared.ts:14, lease-engine.ts:40-45) shown nowhere as dates, only a term-end badge and a notice-days number',
    );
    await expect(
      office.getByRole('region', { name: /lease calendar/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Missing the notice day has a visible consequence and a next step.', async ({
    page,
  }) => {
    const office = await landDesk(page);
    // Deadlines are listed, but a missed notice has no consequence path.
    await expect(
      office.getByRole('heading', { name: 'Lease obligations' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no rollover consequence or next-step message exists - a missed notice day is a plain deadline row with no explained next chance, even though the engine really charges it (stage 3: MISSED_NOTICE_RENT_UPLIFT_PCT = 5 and missedNoticeRecurrenceDay)',
    );
    await expect(
      office.getByText(/rolled over|next chance to give notice/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('A renegotiation request shows its deadline and outcome.', async ({
    page,
  }) => {
    const office = await landDesk(page);
    // The verb exists as a quick action, but nothing renders its request.
    await expect(
      office.getByRole('button', { name: 'Renegotiate rent' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the renegotiation loop is dead-ended - the request, proposed rent and decision deadline are persisted but no card shows them, and the decision tool has no player entry point (stage 3: RENT_RENEGOTIATION_EXPIRY_DAYS = 14 and expireRentRenegotiations are live)',
    );
    await expect(
      office.getByText(/renegotiation.*(deadline|expires)|decision due/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Soil, history, zones and drainage are visible and change after field work.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('heading', { name: 'Field desk' }),
    ).toBeVisible();
    // The field environment board and the zone board are published.
    await expect(
      office.getByRole('heading', { name: 'Field environment' }),
    ).toBeVisible();
    await expect(office.getByRole('heading', { name: 'Zone board' })).toBeVisible();
    // Engine authority (stage 6): field status publishes the bounded
    // last-four-season history that the History tab would read.
    const { sessionId } = await createSession(page.request);
    try {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_field_status', args: {} },
      ]);
      expect(status.ok, `get_field_status answers: ${status.code}`).toBe(true);
      const fields = ((status.results[0]?.details ?? {}) as Record<string, unknown>)[
        'fields'
      ] as readonly Record<string, unknown>[] | undefined;
      expect(fields?.length ?? 0, 'the farm has fields').toBeGreaterThan(0);
      expect(
        JSON.stringify(fields?.[0]),
        'the last four seasons are on the field record',
      ).toMatch(/fieldHistory/);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no single field drawer with Soil / Water / History / Zones tabs - zones render only when the observation publishes zone rows, history lives in the crop desk and drainage is on the Water desk',
    );
    await expect(
      office.getByRole('tab', { name: /^(Soil|History)$/ }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Buy and sell quotes show all costs and post exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    const buy = await openAction(page, 'Buy a parcel');
    await expect(buy.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(buy.getByText('How this works')).toBeVisible();
    test.fail(
      true,
      'gap: the buy and sell forms are schema-driven tool forms - no quote panel itemizes price, closing costs, mortgage payment or lien payoff, and the engine figures (land-auctions.ts:575-597) never reach a card',
    );
    await expect(buy.getByText(/closing costs/i)).toBeVisible({
      timeout: 2_000,
    });
    await expect(buy.getByText(/net cash|capital gain/i)).toBeVisible({
      timeout: 2_000,
    });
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
      // Engine authority (stage 11): a leased parcel is not sellable, and the
      // refusal is specific and moves no cash.
      const sell = await submitTurn(request, sessionId, [
        { name: 'sell_land', args: { parcelId: 'home_place_40' } },
      ]);
      expect(sell.ok, 'a leased parcel cannot be sold').toBe(false);
      expect(
        JSON.stringify(sell),
        'the refusal says only owned parcels can be sold',
      ).toMatch(/only owned parcels can be sold/i);
      const afterSell = await sessionDetail(request, sessionId);
      expect(
        afterSell.context?.finance?.cashCents ?? 0,
        'a refused sale moves no cash',
      ).toBe(before.context?.finance?.cashCents ?? 0);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('The lease, purchase and sale dialogs share one shell, and no parcel id, tool name or JSON appears where a parcel name works.', async ({
    page,
  }) => {
    await startFarm(page);
    const buy = await openAction(page, 'Buy a parcel');
    await expect(buy.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(buy.getByText('How this works')).toBeVisible();
    await page.keyboard.press('Escape');
    const sell = await openAction(page, 'Sell land');
    await expect(sell.getByRole('button', { name: 'Review' })).toBeVisible();
    await expect(sell.getByText('How this works')).toBeVisible();
    test.fail(
      true,
      'gap: the parcel field is a free-text id input (action-fields.ts:904) and the Land desk prints record ids in mono (land-desk.tsx:294, :321) - no parcel picker shows names',
    );
    await expect(buy.getByRole('combobox', { name: 'Parcel' })).toBeVisible({
      timeout: 2_000,
    });
  });

  test('The down payment is bounded and unit-labelled, the bid field shows the reserve beside it, and `Buy`/`Bid` are disabled only with the reason and gap written out.', async ({
    page,
  }) => {
    await startFarm(page);
    const buy = await openAction(page, 'Buy a parcel');
    // The form publishes the parcel field, but nothing else from the deal.
    await expect(buy.getByLabel('Parcel')).toBeVisible();
    test.fail(
      true,
      'gap: the buy form exposes only parcelId - there is no live down-payment bound, no stepper and no mortgage/NAV update, and the auction bid form does not print the reserve beside the bid field',
    );
    await expect(buy.getByLabel(/down payment/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('Every lease, buy and sell action ends in a receipt with the cash effect and the tenure badge, and the quote labels projected NAV as `est.`.', async ({
    page,
  }) => {
    await startFarm(page);
    const buy = await openAction(page, 'Buy a parcel');
    await buy.getByRole('button', { name: 'Review' }).click();
    // The review step does answer, with a receipt or a refusal in words.
    await expect(
      buy.getByText(/That (is|did not go through)|Code: /).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the generic receipt lists tool result rows without a tenure badge, and no quote labels a projected NAV as est.',
    );
    await expect(buy.getByText(/NAV after/i)).toBeVisible({ timeout: 2_000 });
    await expect(buy.getByText(/\best\.\b/)).toBeVisible({ timeout: 2_000 });
  });

  test('The lease calendar is keyboard-navigable, 360 px has no horizontal overflow, axe is clean for serious/critical, and a test names "missing notice day rolls the lease over with an explained next step".', async ({
    page,
  }) => {
    await landDesk(page);
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no lease calendar to navigate with arrow keys, and the named rollover scenario has no surface or next-step message',
    );
    await expect(
      page
        .getByRole('dialog', { name: 'Farm office' })
        .getByRole('region', { name: /lease calendar/i }),
    ).toBeVisible({ timeout: 2_000 });
  });
});
