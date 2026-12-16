import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Feedlot finishing farmer (bought-in feeders only) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Cattle card and a Feedlot screen with
 * Pens, Feed, Health, Sell and History tabs; a pen card with head, average
 * weight, days on feed and gain; suggestion cards ("Pen 3 is ready to sell -
 * 612 kg average"); journal lines and inbox results.
 *
 * Analysis (Partially supported): a feedlot herd already opens a herd page
 * with feed, batch, health and sell tabs carrying ration completeness, a
 * ration-switch clock, withdrawal and an ordered sale gate, but there is no
 * Feedlot screen with pens, no pen passport or close-out, no target-weight
 * gauge, and the batch panel says the finish curve is not published.
 *
 * Results (prompt_results/agent-readiness-v6/feedlot-finishing-farmer): overall
 * Partially functional; findings 0 critical, 0 high, 2 medium, 2 low
 * (FL-01..FL-04); feeder identity, the sale gate and the no-calving guard are
 * fully functional, while the phase clock mismatches the finishing contract
 * (FL-01) and the ration-switch penalty is caller-suppressible (FL-02).
 */
const prompt = loadPrompt('scenario-prompts/103-feedlot-finishing-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** Open the first herd's page; it renders inside the office dialog. */
async function herdPage(page: Page): Promise<Locator> {
  const office = await animalsDesk(page);
  await office
    .getByRole('button', { name: /Open herd page for/ })
    .first()
    .click();
  return office;
}

/** Open a tab on the herd page. */
async function herdTab(page: Page, tab: string): Promise<Locator> {
  const office = await herdPage(page);
  await office.getByRole('tab', { name: tab, exact: true }).click();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A purchased feeder shows its age, opening weight and pen before the truck arrives.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // Housing is a desk gauge today: assigned head against capacity, in words.
    await expect(
      office.getByText('Housing capacity', { exact: true }).first(),
    ).toBeVisible();
    await expect(
      office.getByText(/No housing capacity reported|\d+\/[\d,]+ head/).first(),
    ).toBeVisible();
    // Engine authority (stage 1, fully functional): a feeder lands from the
    // purchase contract at the 380 kg placement weight, and the 60-head cap
    // refuses before any cash moves.
    type PenRow = {
      id: string;
      speciesId: string;
      head: number;
      avgWeightKg?: number;
    };
    const pensOf = (detail: Awaited<ReturnType<typeof sessionDetail>>) =>
      (
        detail.context as unknown as { herds?: readonly PenRow[] }
      ).herds ?? [];
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const penBefore = pensOf(
        await sessionDetail(page.request, sessionId),
      ).find((herd) => herd.speciesId === 'feedlot');
      const bought = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'feedlot', head: 6 } },
      ]);
      expect(
        bought.ok,
        `the 6-head feedlot purchase should succeed: ${bought.code}`,
      ).toBe(true);
      const pen = pensOf(
        await sessionDetail(page.request, sessionId),
      ).find((herd) => herd.speciesId === 'feedlot');
      expect(pen, 'the purchase creates a feedlot herd').toBeDefined();
      expect(
        (pen?.head ?? 0) - (penBefore?.head ?? 0),
        'the truck adds exactly the bought head',
      ).toBe(6);
      expect(
        pen?.avgWeightKg,
        penBefore === undefined
          ? 'a fresh feeder lands at the 380 kg purchase weight, not a caller flag'
          : 'a second purchase never resets an existing pen to placement weight',
      ).toBe(penBefore === undefined ? 380 : penBefore.avgWeightKg);
      const tooMany = await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'feedlot', head: 61 } },
      ]);
      expect(tooMany.ok, 'buying past the 60-head cap is refused').toBe(false);
      expect(tooMany.code).toBe('HOUSING_CAP_EXCEEDED');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the buy form is the generic livestock dialog (species, head, housing) - there is no pen picker and no age or opening-weight preview before the truck arrives',
    );
    await expect(office.getByText(/opening weight/i)).toBeVisible();
    await expect(office.getByText(/before the truck arrives/i)).toBeVisible();
  });

  test('An incomplete ration is rejected with the missing component named.', async ({
    page,
  }) => {
    const office = await herdTab(page, 'Feed');
    const ration = office.getByRole('region', { name: 'Ration', exact: true });
    await expect(ration).toBeVisible();
    // The card either names what is missing or says the mix is complete.
    await expect(
      ration.getByText(/Missing:|Every required component is present|No ration recorded yet/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the desk only reads an existing ration - there is no ration builder dialog that refuses an incomplete mix before Review and names the missing component there',
    );
    await expect(
      office.getByRole('button', { name: /Mix (a )?ration|Set ration/i }),
    ).toBeVisible();
    await expect(ration.getByText(/cannot reach Review/i)).toBeVisible();
  });

  test('A ration switch shows the transition days and expected gain dip before confirmation.', async ({
    page,
  }) => {
    const office = await herdTab(page, 'Feed');
    await expect(
      office.getByRole('region', { name: 'Ration', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a ration switch is only a post-hoc notice ("production dips for N more day(s)") - the transition days and expected gain dip are never shown before the feed action is confirmed',
    );
    await expect(office.getByText(/transition days/i)).toBeVisible();
    await expect(office.getByText(/expected gain dip/i)).toBeVisible();
  });

  test('The sale gate checks withdrawal, movement certificate and standstill, and names each hold.', async ({
    page,
  }) => {
    const office = await herdTab(page, 'Sell');
    const gate = office.getByRole('region', { name: 'Sale gate' }).first();
    await expect(gate).toBeVisible();
    // Every check is listed in engine order, by name.
    for (const hold of [
      'Movement standstill',
      'Quarantine',
      'Treatment withdrawal',
      'Movement certificate',
      'Traceability',
      'Buyer test',
    ]) {
      await expect(gate.getByText(hold, { exact: true })).toBeVisible();
    }
    // A check the observation cannot prove is "Not checked", never a pass.
    await expect(gate.getByText('Not checked').first()).toBeVisible();
    // Engine authority (stage 4, fully functional): a freshly bought feeder is
    // under the 6-day arrival standstill and the auction outlet refuses with
    // STANDSTILL_BLOCK and the days remaining, before any settlement.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'feedlot', head: 6 } },
      ]);
      const detail = await sessionDetail(page.request, sessionId);
      const pen = (
        detail.context as unknown as {
          herds?: readonly {
            id: string;
            speciesId: string;
            detail?: { standstill?: { daysRemaining: number } };
          }[];
        }
      ).herds?.find((herd) => herd.speciesId === 'feedlot');
      expect(pen, 'the bought pen is on the farm').toBeDefined();
      expect(
        pen?.detail?.standstill?.daysRemaining ?? 0,
        'a fresh purchase carries the 6-day arrival standstill',
      ).toBeGreaterThan(0);
      const refused = await submitTurn(page.request, sessionId, [
        {
          name: 'manage_livestock',
          args: { action: 'auction', herdId: pen?.id, head: 1 },
        },
      ]);
      expect(refused.ok, 'the standstill blocks the auction').toBe(false);
      expect(
        JSON.stringify(refused),
        'the refusal names STANDSTILL_BLOCK and the days remaining',
      ).toMatch(/STANDSTILL_BLOCK/);
      expect(JSON.stringify(refused)).toMatch(/daysRemaining/);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the gate sits on the Sell tab only, is not repeated in the sale confirm step, and a not-checked hold (movement certificate) names no release path',
    );
    await expect(
      gate.getByRole('button', { name: /certificate/i }),
    ).toBeVisible();
  });

  test('Liveweight, dressing percentage and carcass weight are separate on the ticket.', async ({
    page,
  }) => {
    const office = await herdTab(page, 'Sell');
    await expect(
      office.getByRole('region', { name: 'Cull quote' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no sale ticket separates liveweight, dressing percentage and carcass weight; the cull quote is the only priced block and it prints none of the three',
    );
    await expect(office.getByText(/liveweight/i).first()).toBeVisible();
    await expect(office.getByText(/dressing percentage/i)).toBeVisible();
    await expect(office.getByText(/carcass weight/i)).toBeVisible();
  });

  test('A calving event in a finishing pen is surfaced as an anomaly, never hidden.', async ({
    page,
  }) => {
    const office = await herdPage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    // Engine authority (stage 5, fully functional): a finishing pen refuses
    // every breeding path with FEEDLOT_NOT_BREEDABLE and mints no calf, so a
    // calving event could only arrive as legacy state - which no card shows.
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'feedlot', head: 6 } },
      ]);
      const before = await sessionDetail(page.request, sessionId);
      const pen = (
        before.context as unknown as {
          herds?: readonly { id: string; speciesId: string; head: number }[];
        }
      ).herds?.find((herd) => herd.speciesId === 'feedlot');
      expect(pen, 'the bought pen is on the farm').toBeDefined();
      const refused = await submitTurn(page.request, sessionId, [
        {
          name: 'manage_livestock',
          args: { action: 'breed', herdId: pen?.id },
        },
      ]);
      expect(refused.ok, 'a feedlot pen cannot be bred').toBe(false);
      expect(JSON.stringify(refused)).toMatch(/FEEDLOT_NOT_BREEDABLE/);
      const after = await sessionDetail(page.request, sessionId);
      const samePen = (
        after.context as unknown as {
          herds?: readonly { id: string; head: number }[];
        }
      ).herds?.find((herd) => herd.id === pen?.id);
      expect(samePen?.head, 'no calf is minted').toBe(pen?.head);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: breeding is refused for feedlot species engine-side, but if a calving event were recorded no anomaly card, pen recap or journal line surfaces it',
    );
    await expect(office.getByText(/anomaly/i)).toBeVisible();
    await expect(office.getByText(/calving event/i)).toBeVisible();
  });

  test('A second batch can be started and its invariants and NAV hold.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // NAV is published as one total with its buckets, once.
    await expect(
      office.getByRole('region', { name: 'NAV breakdown' }),
    ).toBeVisible();
    await expect(office.getByText('NAV total')).toBeVisible();
    // Engine authority (stage 5): a second purchase adds head to the same pen
    // without resetting its weight, and book value stays apportioned.
    const penOf = async (sessionId: string) =>
      (
        (await sessionDetail(page.request, sessionId)).context as unknown as {
          herds?: readonly {
            speciesId: string;
            head: number;
            avgWeightKg?: number;
          }[];
        }
      ).herds?.find((herd) => herd.speciesId === 'feedlot');
    const { sessionId } = await createSession(page.request, { seed: '42' });
    try {
      const before = await penOf(sessionId);
      await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'feedlot', head: 6 } },
      ]);
      const first = await penOf(sessionId);
      await submitTurn(page.request, sessionId, [
        { name: 'buy_livestock', args: { species: 'feedlot', head: 4 } },
      ]);
      const second = await penOf(sessionId);
      expect(
        (first?.head ?? 0) - (before?.head ?? 0),
        'the first batch is placed',
      ).toBe(6);
      expect(
        (second?.head ?? 0) - (first?.head ?? 0),
        'the second batch joins the same pen',
      ).toBe(4);
      expect(
        second?.avgWeightKg,
        'a second purchase never resets a finished pen to placement weight',
      ).toBe(first?.avgWeightKg);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no pen close-out or batch cycle, so a second batch cannot be started and its invariants cannot be checked against NAV',
    );
    await expect(
      office.getByRole('button', { name: /Start the next batch/i }),
    ).toBeVisible();
  });

  test('No tool name, JSON or raw animal id on the pen card, the ration builder or the sale dialog; a treated animal reads "Ear tag 4121 - lame" from a picker.', async ({
    page,
  }) => {
    const office = await herdPage(page);
    // The herd page in plain language: no JSON, no advertised tool name.
    await plainLanguage(page);
    await expect(office.getByText('Herd page').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no pen card, ration builder or sale dialog, and no ear-tag picker that reads "Ear tag 4121 - lame" - the herd is addressed as a herd id, not an animal',
    );
    await expect(office.getByText(/Ear tag 4121 - lame/)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: head within pen capacity, kg/head/day within the ration band, kg, $/cwt and days, with the current phase defaulted.', async ({
    page,
  }) => {
    const office = await herdPage(page);
    // The production card already labels average weight per head in kg.
    await expect(office.getByText(/kg\/head/).first()).toBeVisible();
    await expect(office.getByText(/head$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: there are no pen, ration or sale controls to bound head to pen capacity, kg/head/day to the ration band or $/cwt, and no phase default in a ration form',
    );
    await expect(office.getByText(/kg\/head\/day/i)).toBeVisible();
    await expect(office.getByText(/\/cwt/).first()).toBeVisible();
  });

  test('The deal is visible before commitment: ration cost and expected gain dip, or head, grade, fees, gate and net, before confirming.', async ({
    page,
  }) => {
    const office = await herdTab(page, 'Feed');
    await expect(
      office.getByRole('button', { name: 'Feed herd' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the feed and sale dialogs show neither ration cost with the expected gain dip nor head, grade, fees, gate and net before confirming',
    );
    await expect(office.getByText(/expected gain/i)).toBeVisible();
    await expect(office.getByText(/net/i).first()).toBeVisible();
  });

  test('The sale ends in an in-dialog receipt and the pen close-out, and every tool uses one shell.', async ({
    page,
  }) => {
    const office = await herdTab(page, 'Sell');
    await expect(office.getByRole('region', { name: 'Sale gate' }).first()).toBeVisible();
    test.fail(
      true,
      'gap: the sale ends in the generic action receipt (up to four money lines), with no pen close-out block of head, kg, grade, gross, fees, net and margin per head',
    );
    await expect(office.getByText(/pen close-out/i)).toBeVisible();
    await expect(office.getByText(/margin per head/i)).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is serious/critical clean on the Feedlot tabs and their dialogs; a test names that an incomplete ration cannot reach Review.', async ({
    page,
  }) => {
    const office = await herdTab(page, 'Feed');
    await expect(office.getByRole('tabpanel')).toBeVisible();
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'axe reports color-contrast violations on the herd page, there is no Feedlot tabs screen and no ration dialog whose Review is blocked while the mix is incomplete',
    );
    await axeClean(page, { dialog: true });
    await expect(office.getByText(/cannot reach Review/i)).toBeVisible();
  });
});
