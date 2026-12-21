import { money } from '@/lib/format';
import type { NegotiationSessionView } from './desk-views';

// @lat: [[web-client#Web client#Game logic#Negotiation plan]]
/** Published accepted band around the engine mark, when the session carries one. */
export interface NegotiationBand {
  readonly markCents: number;
  readonly minCents: number;
  readonly maxCents: number;
}

/** Reads the accepted band the engine published; never reconstructs it. */
export function negotiationBand(
  session: NegotiationSessionView,
): NegotiationBand | undefined {
  const markCents = session.markCents;
  const minCents = session.bandMinCents;
  const maxCents = session.bandMaxCents;
  if (
    markCents === undefined ||
    minCents === undefined ||
    maxCents === undefined
  ) {
    return undefined;
  }
  return { markCents, minCents, maxCents };
}

/** Where one published amount sits relative to the accepted band. */
export function bandPosition(
  band: NegotiationBand,
  cents: number,
): 'below' | 'inside' | 'above' {
  if (cents < band.minCents) return 'below';
  if (cents > band.maxCents) return 'above';
  return 'inside';
}

/** Latest response of the table with its band reason, derived from public offers. */
export interface NegotiationResponse {
  readonly kind:
    | 'accepted'
    | 'countered'
    | 'refused'
    | 'expired'
    | 'withdrawn'
    | 'open';
  readonly priceCents?: number;
  readonly headline: string;
  readonly detail: string;
}

function bandRange(band: NegotiationBand | undefined): string {
  if (band === undefined) {
    return 'The engine has not published an accepted band for this session.';
  }
  return `Accepted band ${money(band.minCents)}-${money(band.maxCents)} around a mark of ${money(band.markCents)}.`;
}

function positionNote(
  band: NegotiationBand | undefined,
  cents: number,
  subject: string,
): string {
  if (band === undefined) return bandRange(band);
  const position = bandPosition(band, cents);
  if (position === 'inside') {
    return `The ${subject} sits inside the accepted band. ${bandRange(band)}`;
  }
  return `The ${subject} is ${position} the accepted band. Held as a finding about the published band, not a reading of the counterparty's minimum. ${bandRange(band)}`;
}

/** Response bubble: the latest table answer plus the band reason in plain words. */
export function negotiationResponse(
  session: NegotiationSessionView,
): NegotiationResponse {
  const band = negotiationBand(session);
  const latestCounter = [...session.offers]
    .reverse()
    .find((offer) => offer.by === 'counterparty');
  const latestFarmer = [...session.offers]
    .reverse()
    .find((offer) => offer.by === 'farmer');
  switch (session.status) {
    case 'accepted': {
      const priceCents = session.agreedPriceCents ?? latestFarmer?.priceCents;
      return {
        kind: 'accepted',
        ...(priceCents === undefined ? {} : { priceCents }),
        headline:
          priceCents === undefined
            ? 'Accepted'
            : `Accepted at ${money(priceCents)}`,
        detail:
          priceCents === undefined
            ? bandRange(band)
            : positionNote(band, priceCents, 'agreed price'),
      };
    }
    case 'refused':
      return {
        kind: 'refused',
        ...(latestFarmer === undefined
          ? {}
          : { priceCents: latestFarmer.priceCents }),
        headline: 'The table refused the session',
        detail:
          latestFarmer === undefined
            ? bandRange(band)
            : `Your last offer was ${money(latestFarmer.priceCents)}. ${bandRange(band)}`,
      };
    case 'expired':
      return {
        kind: 'expired',
        headline: 'Expired',
        detail: `The offer window closed. ${bandRange(band)}`,
      };
    case 'withdrawn':
      return {
        kind: 'withdrawn',
        headline: 'Withdrawn',
        detail: `You walked away; the session can be reopened. ${bandRange(band)}`,
      };
    default:
      if (latestCounter === undefined) {
        return {
          kind: 'open',
          headline: 'No response yet',
          detail: bandRange(band),
        };
      }
      return {
        kind: 'countered',
        priceCents: latestCounter.priceCents,
        headline: `Countered at ${money(latestCounter.priceCents)}`,
        detail: positionNote(band, latestCounter.priceCents, 'counter'),
      };
  }
}

/** One published offer in the probe ledger with its held or not-held reading. */
export interface NegotiationProbeRow {
  readonly key: string;
  readonly round: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly by: 'farmer' | 'counterparty';
  readonly priceCents: number;
  readonly held: boolean;
  readonly note: string;
}

/**
 * Probe ledger over the published offers. A row is held when a counterparty
 * counter or an agreed price lands outside the accepted band, because the
 * hidden walk-away price then sits outside the band too; nothing here
 * reconstructs that price.
 */
export function negotiationProbeLedger(
  session: NegotiationSessionView,
): NegotiationProbeRow[] {
  const band = negotiationBand(session);
  return session.offers.map((offer, index) => {
    const isLast = index === session.offers.length - 1;
    let held = false;
    let note = 'not held: no signal outside the accepted band';
    if (band === undefined) {
      note = 'not held: no accepted band is published';
    } else if (offer.by === 'counterparty') {
      const position = bandPosition(band, offer.priceCents);
      if (position !== 'inside') {
        held = true;
        note = `held: counter ${position} the accepted band ${money(band.minCents)}-${money(band.maxCents)}`;
      }
    } else if (
      isLast &&
      session.status === 'accepted' &&
      session.agreedPriceCents !== null
    ) {
      const position = bandPosition(band, session.agreedPriceCents);
      if (position !== 'inside') {
        held = true;
        note = `held: agreed price ${position} the accepted band ${money(band.minCents)}-${money(band.maxCents)}`;
      }
    }
    return {
      key: `${offer.round}-${offer.by}-${index}`,
      round: offer.round,
      yearIndex: offer.yearIndex,
      day: offer.day,
      by: offer.by,
      priceCents: offer.priceCents,
      held,
      note,
    };
  });
}
