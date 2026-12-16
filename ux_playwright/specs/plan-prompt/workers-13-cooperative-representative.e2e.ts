import type { Page } from '@playwright/test';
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
 * Cooperative representative (Prairie Growers Co-op) - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Co-op card in Neighbours, the Membership
 * panel, the Delivery contract tracker, the Capital call banner and the
 * Patronage statement.
 *
 * Analysis (Partially supported): the co-op exists as a counterparty with a
 * standing band, and patronage, retained equity, capital call and due day are
 * already read into the Money desk while patronage also appears as a Market
 * slice, and join/deliver/pay-call/leave are reachable as generic forms; but
 * there is no co-op card, membership panel, capital-call banner, delivery
 * tracker, premium preview or patronage statement, and the competing farm is
 * never labelled.
 *
 * Results (prompt_results/entity-readiness/workers/cooperative-representative):
 * partially functional; findings 1 high, 6 medium, 3 low; COOP-H1 splits the
 * co-op standing across three stores, COOP-M4 leaves a missed delivery outside
 * the premium gate and COOP-M5 strands defaulted-call debt across the year
 * boundary.
 */
const prompt = loadPrompt('plan-prompt/workers-13-cooperative-representative.md');

/** Open the Farm office on one desk and return the dialog. */
async function desk(page: Page, tab: string) {
  await openOffice(page, tab);
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** One read-only tool result's details from a submitted turn. */
async function toolDetails(
  request: Page['request'],
  sessionId: string,
  name: string,
): Promise<Record<string, unknown>> {
  const result = await submitTurn(request, sessionId, [{ name, args: {} }]);
  expect(result.ok, `${name} should answer: ${result.code}`).toBe(true);
  return result.results[0]?.details ?? {};
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can join the co-op, deliver grain and see a premium without reading JSON.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    // The co-op is already a first-class record family in the directory.
    await expect(office.getByText('Co-op records')).toBeVisible();
    await expect(
      office.getByPlaceholder('Search neighbours, competitors, co-ops…'),
    ).toBeVisible();
    // Engine authority (stage 1, stage 6): one membership share costs the
    // published COOP_MEMBERSHIP_SHARE_CENTS and the equity readout is the
    // member's haircut-valued equity, not spendable cash.
    const { sessionId } = await createSession(page.request);
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const joined = await submitTurn(page.request, sessionId, [
        { name: 'join_coop', args: {} },
      ]);
      expect(joined.ok, `joining the co-op should succeed: ${joined.code}`).toBe(
        true,
      );
      const after = await sessionDetail(page.request, sessionId);
      expect(
        cashBefore - (after.context?.finance?.cashCents ?? 0),
        'one share costs COOP_MEMBERSHIP_SHARE_CENTS (100,000 c)',
      ).toBe(100_000);
      const equity = await toolDetails(page.request, sessionId, 'get_coop_equity');
      expect(equity['haircutPct'], 'equity enters NAV at 15%').toBe(0.15);
      expect(equity['valueCents']).toBe(
        Math.round(Number(equity['equityCents'] ?? 0) * 0.85),
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no co-op card or membership panel - the co-op is a chip count and a record row, with no Join action, delivery tracker or premium preview; the premium (2% of the graded quote, only at neighbour standing >= 65) is computed at delivery and shown only in the result (COOP-H1, COOP-L2)',
    );
    await expect(
      office.getByRole('button', { name: /join the co-?op/i }),
    ).toBeVisible();
    await expect(office.getByText(/premium/i).first()).toBeVisible();
    await expect(office.getByText(/above spot/i).first()).toBeVisible();
  });

  test('A capital call shows amount, due date and consequence before the player acts.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    // The obligation itself is already on the Money desk, as two labelled rows.
    await expect(office.getByText('Co-op capital')).toBeVisible();
    await expect(office.getByText('Capital call')).toBeVisible();
    await expect(office.getByText('Due day')).toBeVisible();
    test.fail(
      true,
      'gap: the capital call is four cells in a Finance panel - no banner, no days-left countdown and no consequence of missing it; the engine issues 10% of equity on day 30 with 14 days notice, defers 7 days up to 3 times, then writes down 5% of equity and 10 standing (COOP-L3 also points the cap notice at coop_capital_call after the same Night\'s default)',
    );
    await expect(office.getByText(/days left/i).first()).toBeVisible();
    await expect(
      office.getByText(/if missed|written down|standing/i).first(),
    ).toBeVisible();
    await expect(office.getByText(/10% of equity|10 %/i).first()).toBeVisible();
  });

  test('The co-op and the competing NPC farm are never conflated in any screen.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    // Both are counted separately in the directory chips...
    await expect(office.getByText('Co-op records')).toBeVisible();
    await expect(office.getByText('Competitor records')).toBeVisible();
    // ...but the standings table mixes every kind in one list.
    await expect(
      office.getByRole('columnheader', { name: 'Kind' }),
    ).toBeVisible();
    // Engine authority (stage 1, fully functional): the two are different
    // catalog entities with different ids, kinds and names.
    const { sessionId } = await createSession(page.request);
    try {
      const community = await toolDetails(
        page.request,
        sessionId,
        'get_community',
      );
      const text = JSON.stringify(community);
      expect(text).toContain('Prairie Growers Co-op');
      expect(text, 'the co-op is reported with its own kind').toMatch(
        /"kind":"coop"/,
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the co-op and the competing farm share the same record tables (competitorRows matches neighbour|competitor) - there is no Co-op card and no "Competing farm" label, so the separation exists in the catalog but not on screen',
    );
    await expect(
      office.getByRole('heading', { name: /co-?op card/i }),
    ).toBeVisible();
    await expect(office.getByText(/competing farm/i).first()).toBeVisible();
  });

  test('Missing a call or a delivery has a visible penalty and a recovery path.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    await expect(office.getByText('Capital call')).toBeVisible();
    test.fail(
      true,
      'gap: no missed-call or missed-delivery penalty, equity write-down or repair card is rendered anywhere; a missed co-op delivery is only the generic 8 c/bu buyer-window penalty and never touches equity or the premium gate (COOP-M4), and a call defaulted in one year cannot be paid in the next (COOP-M5)',
    );
    await expect(
      office.getByRole('button', { name: /pay late|rebuild standing/i }).first(),
    ).toBeVisible();
    await expect(office.getByText(/written down|5%|10 standing/i).first()).toBeVisible();
  });

  test("Equity is visible in the membership panel and reflected in the farm's value.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    // Equity is published today, as one conditional row.
    await expect(office.getByText('Retained equity')).toBeVisible();
    // Engine authority (stage 6): equity is in the NAV fold at its 15%
    // haircut, so its face value and its farm-value contribution differ.
    const { sessionId } = await createSession(page.request);
    try {
      await submitTurn(page.request, sessionId, [{ name: 'join_coop', args: {} }]);
      const equity = await toolDetails(page.request, sessionId, 'get_coop_equity');
      const face = Number(equity['equityCents'] ?? 0);
      expect(face, 'a joined member holds equity').toBeGreaterThan(0);
      expect(
        Number(equity['valueCents'] ?? 0),
        'NAV carries equity net of the 15% illiquidity haircut',
      ).toBe(Math.round(face * 0.85));
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no Membership panel - retained equity is one conditional Finance row with no haircut, calls or "not spendable" note tying it to farm value (the haircut exists only in tool copy)',
    );
    await expect(
      office.getByRole('heading', { name: /membership/i }),
    ).toBeVisible();
  });

  test('A non-conforming lot cannot collect the premium.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    // Patronage is the only premium-shaped number the dashboard publishes.
    await expect(office.getByText('Patronage')).toBeVisible();
    test.fail(
      true,
      'gap: no delivery contract grade requirement, no premium preview and no premium refusal for a non-conforming lot; the engine pays the premium only on conforming (post-shrink) bushels, but the reported premium is computed from delivered bushels, not conforming ones (COOP-L2)',
    );
    await expect(
      office.getByText(/doesn.t meet the contract grade|premium won.t be paid/i).first(),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or co-op id appears on the membership panel; equity rows say what they are and whether they are spendable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    await plainLanguage(page);
    // The row says what it is...
    await expect(office.getByText('Retained equity')).toBeVisible();
    test.fail(
      true,
      'gap: no Membership panel exists, and the equity row carries no "not spendable" note beside the published 15% haircut',
    );
    await expect(
      office.getByRole('heading', { name: /membership/i }),
    ).toBeVisible();
    await expect(office.getByText(/not spendable/i).first()).toBeVisible();
    await expect(office.getByText(/haircut/i).first()).toBeVisible();
  });

  test('Capital call amount, due date, funding source and consequence are all visible before Pay, and the cash after paying is previewed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    await expect(office.getByText('Capital call')).toBeVisible();
    await expect(office.getByText('Due day')).toBeVisible();
    // Engine authority (COOP-M5 negative regression): with no default there is
    // nothing for pay_coop_call to settle, and it refuses by name.
    const { sessionId } = await createSession(page.request);
    try {
      await submitTurn(page.request, sessionId, [{ name: 'join_coop', args: {} }]);
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const paid = await submitTurn(page.request, sessionId, [
        { name: 'pay_coop_call', args: {} },
      ]);
      expect(paid.ok, 'with no default marker there is nothing to pay').toBe(false);
      expect(paid.code).toBe('NO_DEFAULT');
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused call payment posts nothing',
      ).toBe(cashBefore);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no Pay action, no funding-source picker (cash versus reserve) and no cash-after preview for a capital call; the defer option and its 7-day bound are engine-only',
    );
    await expect(
      office.getByRole('button', { name: /^pay/i }).first(),
    ).toBeVisible();
    await expect(office.getByText(/cash after/i).first()).toBeVisible();
  });

  test('Every delivery, call payment or patronage read ends in an in-dialog receipt with the settled lines and a "Do another" action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Market');
    // Patronage is published as an engine slice, with no statement behind it.
    await expect(office.getByText('Co-op patronage')).toBeVisible();
    test.fail(
      true,
      'gap: the co-op exposes no delivery, call-payment or patronage-read action, so the in-dialog receipt with settled lines and "Do another" is unreachable; the delivery receipt id (SETTLE-COOP-...) is generated but never persisted, so a replay cannot be recognised (COOP-M2)',
    );
    await expect(
      office.getByRole('heading', { name: /patronage statement/i }),
    ).toBeVisible();
    await expect(office.getByText(/cash share/i).first()).toBeVisible();
    await expect(office.getByText(/retained share/i).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /do another/i }).first(),
    ).toBeVisible();
  });

  test('Missing values (unposted patronage, pending equity) read "not published yet", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Money');
    await expect(office.getByText('Co-op capital')).toBeVisible();
    // Missing cells already say they are missing, just with other words.
    await expect(
      office.getByText(/not reported|No co-op capital reported/).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: missing co-op values render "not reported" or "No co-op capital reported.", never "not published yet"',
    );
    await expect(office.getByText(/not published yet/i).first()).toBeVisible();
  });

  test('At 360 px the panel and tracker do not overflow horizontally, axe is clean of serious/critical violations, and a test names the premium-only-on-conforming-grade behaviour.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await desk(page, 'Neighbours');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no delivery contract tracker or premium grade gate to exercise the premium-only-on-conforming-grade behaviour; the 2% premium reads neighbour standing while buyer tools report a blended score, and a missed delivery never lowers the premium gate (COOP-H1, COOP-M4)',
    );
    await expect(
      office.getByRole('heading', { name: /delivery contract tracker/i }),
    ).toBeVisible();
    await expect(office.getByText(/premium/i).first()).toBeVisible();
    await expect(
      office.getByText(/doesn.t meet the contract grade|premium won.t be paid/i).first(),
    ).toBeVisible();
  });
});
