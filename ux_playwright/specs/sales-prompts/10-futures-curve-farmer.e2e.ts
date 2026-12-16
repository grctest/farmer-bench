import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
  turnContext,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Futures curve - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Curve card in the Futures desk, a "near vs
 * deferred" suggestion chip, and the roll action in a position card.
 *
 * Analysis (Partially supported): the engine already quotes a real per-crop
 * term structure (get_futures_curve, and a curve in the Market desk), and the
 * dashboard names contango or backwardation in words with an implied-carry
 * table and a store-or-sell verdict, but the board is a bare crop-by-horizon
 * matrix with no expiry identity, no selection, no compare or roll flow, and
 * the order form still asks for a raw delivery day.
 *
 * Results (prompt_results/agent-sales-readiness-v2/futures-curve-farmer): overall
 * Functional; findings 1 medium, 2 low - position ids can duplicate after a
 * close (FC-1), CONTRACT_FEE_BANDS is not the futures fee authority (FC-2) and
 * curve rows do not name the contract year (FC-3).
 */
const prompt = loadPrompt('sales-prompts/10-futures-curve-farmer.md');

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The forward-curve table's heading, always rendered by the Market desk. */
function curveBoard(office: Locator): Locator {
  return office.getByRole('heading', { name: 'Futures curve' });
}

/** The per-crop carry table inside the Store-or-sell card. */
function carryTable(office: Locator): Locator {
  return office
    .getByRole('table')
    .filter({ has: office.getByRole('columnheader', { name: 'Horizon' }) })
    .first();
}

/** The payload one tool returned, as the dispatcher reports it. */
function detailsOf(result: TurnResultView, index = 0): Record<string, unknown> {
  return result.results[index]?.details ?? {};
}

/** Open a 100 bu corn hedge at a 90-day delivery through the API. */
async function buyCornFutures(
  page: Page,
  sessionId: string,
): Promise<Record<string, unknown>> {
  const bought = await submitTurn(page.request, sessionId, [
    { name: 'buy_futures', args: { crop: 'corn', deliveryDay: 90, qty: 100 } },
  ]);
  expect(bought.ok, `the futures order should open: ${bought.code}`).toBe(true);
  return detailsOf(bought);
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every futures order and position shows its expiry.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(curveBoard(office)).toBeVisible();
    // The board is a horizon matrix: one column per days-ahead bucket.
    await expect(
      office.getByRole('columnheader', { name: '+30d' }),
    ).toBeVisible();
    // Engine authority (stage 3): a position stores expiryDay/expiryYearIndex
    // and every mark and settlement path reads them.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const position = await buyCornFutures(page, sessionId);
      expect(
        position['expiryDay'],
        'the engine stores the order expiry',
      ).toBe(90);
      expect(
        position['expiryYearIndex'],
        'the engine stores the contract year',
      ).toBeDefined();
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the curve board columns are +30d/+60d/+90d/+180d horizons with no expiry date or days out - FuturesCurveView.deliveryDay is projected by the server and thrown away by the table - an open position prints a bare "Expires day N" with no contract month, and FC-3 leaves the contract year out of every curve row even though futuresQuoteCents rolls a past delivery day into next year',
    );
    await expect(
      office.getByRole('columnheader', { name: /expiry|delivery|month/i }),
    ).toBeVisible();
  });

  test('The curve board either shows a real term structure or states clearly that none exists.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(curveBoard(office)).toBeVisible();
    // A real term structure: spot plus deferred quotes, straight from the engine.
    await expect(
      office.getByRole('columnheader', { name: 'Spot', exact: true }),
    ).toBeVisible();
    await expect(
      office.getByRole('columnheader', { name: '+30d' }),
    ).toBeVisible();
    await expect(
      office.getByText(
        'Quotes are the engine\'s forward marks; carry and seasonality are not recomputed here.',
      ),
    ).toBeVisible();
    // The engine's curve is real: a spot reference and one quote per default
    // tenor, each carrying its own delivery day (stage 1, stage 4).
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const curve = await submitTurn(page.request, sessionId, [
        { name: 'get_futures_curve', args: { crop: 'corn' } },
      ]);
      expect(curve.ok, `the curve should read: ${curve.code}`).toBe(true);
      const board = detailsOf(curve);
      expect(
        board['spotCents'],
        'the curve publishes its spot reference',
      ).toBeGreaterThan(0);
      const quotes = board['quotes'] as readonly {
        deliveryDay: number;
        quoteCents: number;
      }[];
      expect(
        quotes.map((quote) => quote.deliveryDay),
        'the engine quotes the default tenors',
      ).toEqual([30, 60, 90, 120, 180, 270]);
      expect(
        quotes.every((quote) => quote.quoteCents > 0),
        'every quoted expiry has a price',
      ).toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
    // The shape is labelled in words, not only as a number.
    const shape = office
      .getByRole('region', { name: /^Store or sell / })
      .first();
    await expect(shape).toContainText(
      /contango|backwardation|flat|mixed curve|no deferred quotes/i,
    );
  });

  test('Carry is shown net of storage and fees with its assumptions.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    const carry = carryTable(office);
    await expect(
      carry.getByRole('columnheader', { name: 'Carry' }),
    ).toBeVisible();
    await expect(
      carry.getByRole('columnheader', { name: '% of spot' }),
    ).toBeVisible();
    await expect(
      carry.getByRole('columnheader', { name: 'Annualized' }),
    ).toBeVisible();
    // The card is honest that the carry is quote arithmetic only.
    await expect(
      office.getByText(
        /Not included: storage cost, basis, elevator fees, shrink, interest\./,
      ),
    ).toBeVisible();
    await expect(office.getByText(/not a promise/i).first()).toBeVisible();
    // The term structure the carry is read from is real: the default tenors
    // do not all quote the same number (stage 4).
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const curve = await submitTurn(page.request, sessionId, [
        { name: 'get_futures_curve', args: { crop: 'corn' } },
      ]);
      const quotes = detailsOf(curve)['quotes'] as readonly {
        quoteCents: number;
      }[];
      expect(
        new Set(quotes.map((quote) => quote.quoteCents)).size,
        'near and deferred contracts are distinct prices',
      ).toBeGreaterThan(1);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: carry is implied from the quotes alone - the card lists the excluded costs but never nets storage and fees out, and there is no break-even line, so the apparent gap is not honest carry',
    );
    await expect(office.getByText(/net carry/i)).toBeVisible();
    await expect(office.getByText(/break-even/i)).toBeVisible();
  });

  test('Rolling previews both legs and the net cost or credit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(curveBoard(office)).toBeVisible();
    // Engine authority (stage 6): roll_futures closes the near leg at its mark
    // and opens the deferred leg at the curve quote, reporting the spread.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const position = await buyCornFutures(page, sessionId);
      const rolled = await submitTurn(page.request, sessionId, [
        {
          name: 'roll_futures',
          args: { positionId: position['id'], deliveryDay: 180 },
        },
      ]);
      expect(rolled.ok, `the roll should complete: ${rolled.code}`).toBe(true);
      const roll = detailsOf(rolled);
      expect(
        typeof roll['spreadCents'],
        'the roll reports the captured term-structure spread',
      ).toBe('number');
      expect(
        typeof roll['marginCents'],
        'the deferred leg posts its own margin',
      ).toBe('number');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no roll tool exists in the markets registry, so neither leg nor a net cost or credit can be previewed - a position can only be closed or held',
    );
    await expect(office.getByRole('button', { name: /roll/i })).toBeVisible();
    await expect(office.getByText(/close leg|open leg/i).first()).toBeVisible();
  });

  test('The same seed produces the same curve and the same convergence.', async ({
    page,
  }) => {
    const fingerprint = async (sessionId: string): Promise<string> => {
      const detail = await sessionDetail(page.request, sessionId);
      const context = detail.context as unknown as Record<string, unknown>;
      return JSON.stringify({
        finance: context['finance'],
        desks: context['desks'],
        crops: context['crops'],
      });
    };
    const curvesOf = async (
      sessionId: string,
    ): Promise<readonly unknown[]> => {
      const detail = await sessionDetail(page.request, sessionId);
      const context = detail.context as unknown as Record<string, unknown>;
      const desks = context['desks'] as
        | { market?: { futuresCurve?: readonly unknown[] } }
        | undefined;
      return desks?.market?.futuresCurve ?? [];
    };
    const first = await createSession(page.request, {
      seed: 'ux-futures-curve',
    });
    const second = await createSession(page.request, {
      seed: 'ux-futures-curve',
    });
    try {
      expect(
        await fingerprint(second.sessionId),
        'the same seed rebuilds the same farm state, curve included',
      ).toBe(await fingerprint(first.sessionId));
      const firstCurves = await curvesOf(first.sessionId);
      expect(
        firstCurves.length,
        'the engine quotes at least one crop curve on a fresh farm',
      ).toBeGreaterThan(0);
      expect(
        await curvesOf(second.sessionId),
        'every expiry and quote of the curve is identical for the same seed',
      ).toEqual(firstCurves);
    } finally {
      await stopSession(page.request, first.sessionId);
      await stopSession(page.request, second.sessionId);
    }
  });

  test('No raw tool name, JSON or contract id appears on the curve board or order dialog; each expiry reads by commodity, month and date.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await plainLanguage(page);
    await expect(curveBoard(office)).toBeVisible();
    test.fail(
      true,
      'gap: the board rows are crop ids with no month or date, the order form has no expiry picker - buy_futures takes a numeric deliveryDay 1-365 - so an expiry never reads by commodity, month and date, and FC-3 means even the engine row cannot name its contract year',
    );
    await expect(
      office.getByRole('columnheader', { name: /month|date/i }),
    ).toBeVisible();
  });

  test('The expiry is repeated in the order title, summary and review, and margin, fees and days to convergence appear together before commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(curveBoard(office)).toBeVisible();
    // The engine does price the chosen delivery day, not spot (stage 2): the
    // order reports its quote source and the spot it diverged from.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const position = await buyCornFutures(page, sessionId);
      expect(
        position['quoteSource'],
        'the entry is an engine term-structure quote',
      ).toBe('engine-term-structure');
      expect(
        position['spotPriceCents'],
        'the order reports the spot it was priced against',
      ).toBeGreaterThan(0);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the futures order is a generic form titled "Open a futures position" with a raw delivery-day number - no expiry in the title, summary or review, and no margin, fees or days-to-convergence block',
    );
    await expect(office.getByText(/days to convergence/i)).toBeVisible();
    await expect(office.getByText(/margin/i).first()).toBeVisible();
    await expect(office.getByText(/fees/i).first()).toBeVisible();
  });

  test('Contract quantity is bounded and whole-number, and a thin or unquoted expiry is disabled with its reason or labelled "not quoted yet".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(curveBoard(office)).toBeVisible();
    // Engine authority (stage 2): a zero quantity and an out-of-range delivery
    // day are refused, so the order's bounds are real.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const zero = await submitTurn(page.request, sessionId, [
        { name: 'buy_futures', args: { crop: 'corn', deliveryDay: 90, qty: 0 } },
      ]);
      expect(zero.ok, 'a zero quantity is refused').toBe(false);
      expect(zero.code).toBe('INVALID_HEDGE');
      const badDay = await submitTurn(page.request, sessionId, [
        {
          name: 'buy_futures',
          args: { crop: 'corn', deliveryDay: 366, qty: 10 },
        },
      ]);
      expect(badDay.ok, 'a delivery day past 365 is refused').toBe(false);
      expect(badDay.code).toBe('VALIDATION_ERROR');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the board lists no selectable expiries at all - the only inputs live in a generic order form - so a thin market cannot be disabled with a reason and an unquoted expiry is not labelled "not quoted yet"',
    );
    await expect(office.getByText(/not quoted yet/i)).toBeVisible();
    await expect(
      office.getByText(/thin market/i).first(),
    ).toBeVisible();
  });

  test('A roll ends in an in-dialog receipt with both legs and the net cost or credit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(curveBoard(office)).toBeVisible();
    // The engine does expose the roll (stage 6), so the missing piece is the
    // in-dialog two-leg receipt, not the capability.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const context = await turnContext(page.request, sessionId);
      expect(
        (context.tools ?? []).some((tool) => tool.name === 'roll_futures'),
        'the engine publishes the roll tool',
      ).toBe(true);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: no roll action exists in the UI, so no in-dialog receipt can post a close leg, an open leg and a net cost or credit',
    );
    await expect(
      office.getByText(/net cost or credit/i),
    ).toBeVisible();
  });

  test('At 360 px the curve table has no horizontal overflow and axe is clean for serious/critical.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(curveBoard(office)).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });
});
