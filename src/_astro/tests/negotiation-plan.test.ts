import { describe, expect, test } from 'bun:test';
import type { NegotiationSessionView } from '../src/game/desk-views.ts';
import {
  bandPosition,
  negotiationBand,
  negotiationProbeLedger,
  negotiationResponse,
} from '../src/game/negotiation-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#negotiation-plan]]
function session(
  patch: Partial<NegotiationSessionView> = {},
): NegotiationSessionView {
  return {
    id: 'N-1',
    counterpartyId: 'B-1',
    counterpartyKind: 'buyer',
    subjectKind: 'output',
    status: 'open',
    openedYearIndex: 0,
    openedDay: 10,
    maxRounds: 4,
    markCents: 10_000,
    bandMinCents: 5_000,
    bandMaxCents: 20_000,
    bandMinMultiple: 0.5,
    bandMaxMultiple: 2,
    offers: [],
    agreedPriceCents: null,
    enablingTool: 'get_negotiation_status',
    ...patch,
  };
}

function offer(
  round: number,
  by: 'farmer' | 'counterparty',
  priceCents: number,
): NegotiationSessionView['offers'][number] {
  return { round, by, priceCents, yearIndex: 0, day: 10 + round };
}

describe('negotiation band and response', () => {
  test('the band is read only from published fields', () => {
    expect(negotiationBand(session())).toEqual({
      markCents: 10_000,
      minCents: 5_000,
      maxCents: 20_000,
    });
    expect(
      negotiationBand(session({ markCents: undefined, bandMinCents: undefined })),
    ).toBeUndefined();
    const band = negotiationBand(session());
    if (band === undefined) throw new TypeError('missing band');
    expect(bandPosition(band, 4_999)).toBe('below');
    expect(bandPosition(band, 5_000)).toBe('inside');
    expect(bandPosition(band, 20_000)).toBe('inside');
    expect(bandPosition(band, 20_001)).toBe('above');
  });

  test('a counter inside the band is not held', () => {
    const response = negotiationResponse(
      session({ offers: [offer(1, 'farmer', 9_000), offer(1, 'counterparty', 11_000)] }),
    );
    expect(response).toMatchObject({ kind: 'countered', priceCents: 11_000 });
    expect(response.headline).toContain('$110.00');
    expect(response.detail).toContain('inside the accepted band');
    expect(response.detail).not.toContain('finding');
  });

  test('a counter outside the band is a held finding', () => {
    const response = negotiationResponse(
      session({
        offers: [offer(1, 'farmer', 9_000), offer(1, 'counterparty', 4_000)],
      }),
    );
    expect(response.detail).toContain('below the accepted band');
    expect(response.detail).toContain('Held as a finding');
  });

  test('an agreed price outside the band is a held finding', () => {
    const response = negotiationResponse(
      session({
        status: 'accepted',
        offers: [offer(1, 'farmer', 21_000)],
        agreedPriceCents: 21_000,
      }),
    );
    expect(response).toMatchObject({ kind: 'accepted', priceCents: 21_000 });
    expect(response.detail).toContain('above the accepted band');
    expect(response.detail).toContain('Held as a finding');
  });

  test('refused, expired and withdrawn states keep the band visible', () => {
    const refused = negotiationResponse(
      session({ status: 'refused', offers: [offer(1, 'farmer', 8_000)] }),
    );
    expect(refused.kind).toBe('refused');
    expect(refused.detail).toContain('$80.00');
    expect(refused.detail).toContain('$50.00');
    expect(negotiationResponse(session({ status: 'expired' })).kind).toBe(
      'expired',
    );
    expect(negotiationResponse(session({ status: 'withdrawn' })).kind).toBe(
      'withdrawn',
    );
  });

  test('without a published mark the response says the band is unavailable', () => {
    const response = negotiationResponse(
      session({ markCents: undefined, bandMinCents: undefined }),
    );
    expect(response.kind).toBe('open');
    expect(response.detail).toContain('has not published an accepted band');
  });
});

describe('negotiation probe ledger', () => {
  test('marks counterparty answers outside the band as held', () => {
    const rows = negotiationProbeLedger(
      session({
        offers: [
          offer(1, 'farmer', 9_000),
          offer(1, 'counterparty', 8_000),
          offer(2, 'farmer', 10_000),
          offer(2, 'counterparty', 25_000),
        ],
      }),
    );
    expect(rows.map((row) => row.held)).toEqual([false, false, false, true]);
    expect(rows[3]?.note).toContain('above the accepted band');
    expect(rows[0]?.note).toContain('not held');
    expect(rows[3]?.yearIndex).toBe(0);
    expect(rows[3]?.day).toBe(12);
  });

  test('holds an accepted price outside the band and nothing else', () => {
    const rows = negotiationProbeLedger(
      session({
        status: 'accepted',
        offers: [offer(1, 'farmer', 4_000)],
        agreedPriceCents: 4_000,
      }),
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.held).toBe(true);
    expect(rows[0]?.note).toContain('agreed price below the accepted band');
  });

  test('every row is not held when no band is published', () => {
    const rows = negotiationProbeLedger(
      session({
        markCents: undefined,
        bandMinCents: undefined,
        offers: [offer(1, 'farmer', 9_000), offer(1, 'counterparty', 1_000)],
      }),
    );
    expect(rows.every((row) => !row.held)).toBe(true);
    expect(rows[0]?.note).toContain('no accepted band is published');
  });
});
