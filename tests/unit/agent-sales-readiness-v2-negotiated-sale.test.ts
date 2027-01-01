/** Regression tests for the negotiated-sale audit fixes (prompt 44). */
import { describe, expect, test } from 'bun:test';
import { loadNegotiationCatalog } from '../../src/farmbench/catalog/negotiation.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { spotQuoteForLot } from '../../src/farmbench/engine/markets.ts';
import {
  counterQuoteForRound,
  openingCounterQuoteCents,
  seededReservationPriceCents,
} from '../../src/farmbench/engine/negotiation.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;

interface NegotiationSessionRow {
  id: string;
  markCents?: number;
  reservationPriceCents?: number;
  expiresYearIndex?: number;
  expiresDay?: number;
}

interface ActionState {
  inventory: Record<string, unknown>[];
  negotiation: { sessions: NegotiationSessionRow[] };
}

interface OpenedPayload {
  session: { id: string; markCents?: number };
}

interface SettledPayload {
  priceCents: number;
  revenueCents: number;
}

const stateOf = (session: Session): ActionState =>
  session.run.state as unknown as ActionState;

let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as unknown as { roundsUsed: number }).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `neg-v2-${seq}`);
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

async function sessionWithLot(lot: {
  id: string;
  productId: string;
  quantity: number;
  unit: string;
  valueCents: number;
  grade: string;
}): Promise<Session> {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const state = stateOf(session);
  session.run = {
    ...session.run,
    state: {
      ...(session.run.state as unknown as Record<string, unknown>),
      inventory: [...state.inventory, lot],
    },
  } as unknown as typeof session.run;
  return session;
}

function persistedSession(session: Session, sessionId: string) {
  return stateOf(session).negotiation.sessions.find(
    (row) => row.id === sessionId,
  );
}

describe('negotiated sale grade-adjusted mark (F-01)', () => {
  test('a downgraded lot opens and settles against its grade-adjusted spot quote', async () => {
    const lot = {
      id: 'LOT-NEG-GRADE3',
      productId: 'corn',
      quantity: 1000,
      unit: 'bu',
      valueCents: 437_000,
      grade: 'US No. 3',
    };
    const session = await sessionWithLot(lot);
    const quote = spotQuoteForLot(session.run.state, lot.id);
    const opened = await call(session, 'open_negotiation', {
      profileId: 'neg-buyer-standard',
      subjectKind: 'output',
      subjectId: lot.id,
    });
    expect(opened.code).toBe('OK');
    const publicSession = (opened.data as OpenedPayload).session;
    const band = asRecord(asRecord(opened.data).session)['acceptedBand'] as
      | { maxCents: number }
      | undefined;
    expect(publicSession.markCents).toBe(quote.priceCentsPerUnit);
    expect(band?.maxCents).toBe(Math.ceil(quote.priceCentsPerUnit * 2));
    const persisted = persistedSession(session, publicSession.id);
    expect(persisted?.markCents).toBe(quote.priceCentsPerUnit);
    const accepted = await call(session, 'make_negotiation_offer', {
      sessionId: publicSession.id,
      priceCents: persisted?.reservationPriceCents,
      quantity: 100,
      unit: 'bu',
    });
    expect(accepted.code).toBe('ACCEPTED');
    const settled = await call(session, 'settle_negotiated_sale', {
      sessionId: publicSession.id,
    });
    expect(settled.code).toBe('OK');
    const settledData = settled.data as SettledPayload;
    expect(settledData.priceCents).toBeLessThanOrEqual(
      quote.priceCentsPerUnit * 2,
    );
    expect(settledData.revenueCents).toBe(settledData.priceCents * 100);
  });

  test('a prime lot still settles at a negotiated premium inside the band', async () => {
    const lot = {
      id: 'LOT-NEG-GRADE1',
      productId: 'corn',
      quantity: 1000,
      unit: 'bu',
      valueCents: 460_000,
      grade: 'US No. 1',
    };
    const session = await sessionWithLot(lot);
    const quote = spotQuoteForLot(session.run.state, lot.id);
    const opened = await call(session, 'open_negotiation', {
      profileId: 'neg-buyer-standard',
      subjectKind: 'output',
      subjectId: lot.id,
    });
    expect(opened.code).toBe('OK');
    const publicSession = (opened.data as OpenedPayload).session;
    const persisted = persistedSession(session, publicSession.id);
    const accepted = await call(session, 'make_negotiation_offer', {
      sessionId: publicSession.id,
      priceCents: persisted?.reservationPriceCents,
      quantity: 100,
      unit: 'bu',
    });
    expect(accepted.code).toBe('ACCEPTED');
    const settled = await call(session, 'settle_negotiated_sale', {
      sessionId: publicSession.id,
    });
    expect(settled.code).toBe('OK');
    expect((settled.data as SettledPayload).priceCents).toBeGreaterThan(
      quote.priceCentsPerUnit,
    );
  });
});

describe('concession schedule converges (F-02, F-04)', () => {
  test('the final round counterquote is within 10% of the hidden reservation', async () => {
    const catalog = await loadNegotiationCatalog();
    for (const profile of catalog.profiles) {
      const base = {
        seed: 'negotiation-convergence',
        sessionId: `N-CONV-${profile.id}`,
        profile,
        subjectKind: 'output' as const,
        fairPriceCents: 50_000,
        relationshipScore: 50,
        openedDay: 20,
      };
      const opening = openingCounterQuoteCents(base);
      const reservation = seededReservationPriceCents(base);
      const finalQuote = counterQuoteForRound({
        ...base,
        round: profile.max_rounds,
      });
      expect(Math.abs(finalQuote - reservation)).toBeLessThanOrEqual(
        Math.max(1, Math.round(reservation * 0.1)),
      );
      expect(Math.abs(finalQuote - opening)).toBeGreaterThan(
        Math.abs(reservation - opening) * 0.5,
      );
    }
  });

  test('repeated identical asks advance the rounds instead of locking (F-04)', async () => {
    const lot = {
      id: 'LOT-NEG-ASK',
      productId: 'corn',
      quantity: 1000,
      unit: 'bu',
      valueCents: 460_000,
      grade: 'US No. 1',
    };
    const session = await sessionWithLot(lot);
    const opened = await call(session, 'open_negotiation', {
      profileId: 'neg-buyer-standard',
      subjectKind: 'output',
      subjectId: lot.id,
    });
    expect(opened.code).toBe('OK');
    const sessionId = (opened.data as OpenedPayload).session.id;
    const codes: string[] = [];
    for (let round = 0; round < 3; round += 1) {
      const result = await call(session, 'make_negotiation_offer', {
        sessionId,
        priceCents: 900,
        quantity: 100,
        unit: 'bu',
      });
      codes.push(result.code);
    }
    expect(codes).toEqual(['COUNTERED', 'COUNTERED', 'COUNTERED']);
  });

  test('an accepted offer carries the settle-before-expiry window', async () => {
    const lot = {
      id: 'LOT-NEG-ACCEPT-WINDOW',
      productId: 'corn',
      quantity: 1000,
      unit: 'bu',
      valueCents: 460_000,
      grade: 'US No. 1',
    };
    const session = await sessionWithLot(lot);
    const opened = await call(session, 'open_negotiation', {
      profileId: 'neg-buyer-standard',
      subjectKind: 'output',
      subjectId: lot.id,
    });
    const sessionId = (opened.data as OpenedPayload).session.id;
    const persisted = persistedSession(session, sessionId);
    const accepted = await call(session, 'make_negotiation_offer', {
      sessionId,
      priceCents: persisted?.reservationPriceCents,
      quantity: 100,
      unit: 'bu',
    });
    expect(accepted.code).toBe('ACCEPTED');
    const acceptedData = asRecord(accepted.data);
    expect(acceptedData['acceptExpiresYearIndex']).toBe(
      persisted?.expiresYearIndex,
    );
    expect(acceptedData['acceptExpiresDay']).toBe(persisted?.expiresDay);
  });
});

describe('observation surfaces the negotiated-sale route (F-03)', () => {
  test('observation names open_negotiation for a saleable lot and the session tools', async () => {
    const lot = {
      id: 'LOT-NEG-OBS',
      productId: 'corn',
      quantity: 1000,
      unit: 'bu',
      valueCents: 437_000,
      grade: 'US No. 3',
    };
    const session = await sessionWithLot(lot);
    const quote = spotQuoteForLot(session.run.state, lot.id);
    const obs = await call(session, 'get_observation', {});
    expect(obs.code).toBe('OK');
    const obsData = asRecord(obs.data);
    const opportunities = (obsData['opportunities'] ?? []) as {
      id: string;
      tool: string;
    }[];
    const opportunity = opportunities.find((row) => row.id === 'negotiation');
    expect(opportunity?.tool).toBe('open_negotiation');
    const sales = asRecord(obsData['sales']);
    const negotiation = asRecord(sales['negotiation']) as {
      lots?: {
        lotId: string;
        enablingTool: string;
        markCents: number | null;
        acceptedBand: { maxCents: number } | null;
      }[];
      sessions?: { sessionId: string; status: string; enablingTool: string }[];
      statusTool?: string;
      settlementTool?: string;
    };
    expect(negotiation.statusTool).toBe('get_negotiation_status');
    expect(negotiation.settlementTool).toBe('settle_negotiated_sale');
    const lotRow = negotiation.lots?.find((row) => row.lotId === lot.id);
    expect(lotRow?.enablingTool).toBe('open_negotiation');
    expect(lotRow?.markCents).toBe(quote.priceCentsPerUnit);
    expect(lotRow?.acceptedBand?.maxCents).toBe(
      Math.ceil(quote.priceCentsPerUnit * 2),
    );
    const opened = await call(session, 'open_negotiation', {
      profileId: 'neg-buyer-standard',
      subjectKind: 'output',
      subjectId: lot.id,
    });
    const sessionId = (opened.data as OpenedPayload).session.id;
    const persisted = persistedSession(session, sessionId);
    await call(session, 'make_negotiation_offer', {
      sessionId,
      priceCents: persisted?.reservationPriceCents,
      quantity: 100,
      unit: 'bu',
    });
    const acceptedObs = await call(session, 'get_observation', {});
    const acceptedSales = asRecord(asRecord(acceptedObs.data)['sales']);
    const acceptedNegotiation = asRecord(acceptedSales['negotiation']) as {
      sessions?: { sessionId: string; status: string; enablingTool: string }[];
    };
    const acceptedSession = acceptedNegotiation.sessions?.find(
      (row) => row.sessionId === sessionId,
    );
    expect(acceptedSession?.status).toBe('accepted');
    expect(acceptedSession?.enablingTool).toBe('settle_negotiated_sale');
  });
});
