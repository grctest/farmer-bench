import { money } from '@/lib/format';

// @lat: [[operator-dashboard#Web client#Game logic#Market teaching]]
/** One realized market close, newest last, as the engine publishes it. */
export interface MarketClose {
  readonly yearIndex: number;
  readonly day: number;
  readonly pricesCents: Readonly<Record<string, number>>;
}

/** One deferred futures quote on a crop's curve. */
export interface FuturesPoint {
  readonly deliveryDay: number;
  readonly daysAhead: number;
  readonly quoteCents: number;
}

/** Spot plus deferred quotes for one crop, straight from the engine. */
export interface FuturesCurve {
  readonly cropId: string;
  readonly spotCents: number;
  readonly points: readonly FuturesPoint[];
}

export type PriceDirection = 'up' | 'down' | 'flat' | 'unknown';

export interface PricePosition {
  readonly direction: PriceDirection;
  readonly label: string;
  readonly deltaPct?: number;
}

export interface ClosePoint {
  readonly yearIndex: number;
  readonly day: number;
  readonly priceCents: number;
}

export interface CloseTrend {
  readonly latestCents: number;
  readonly firstCents: number;
  readonly changeCents: number;
  readonly minCents: number;
  readonly maxCents: number;
  readonly points: readonly ClosePoint[];
}

export interface SeasonalBaseline {
  readonly averageCents: number;
  readonly samples: number;
  readonly deltaPct?: number;
}

export type CurveShapeKind = 'contango' | 'backwardation' | 'flat' | 'unknown';

export interface CurveShape {
  readonly shape: CurveShapeKind;
  readonly explanation: string;
}

export interface ImpliedCarryPoint {
  readonly daysAhead: number;
  readonly carryCents: number;
  readonly carryPctOfSpot: number;
  readonly annualizedPct: number;
}

export type StoreOrSellRecommendation = 'store' | 'sell' | 'unclear';

export interface StoreOrSellAdvice {
  readonly recommendation: StoreOrSellRecommendation;
  readonly reason: string;
}

/** Newest closes kept for one product's trend. */
const MAX_CLOSE_POINTS = 40;

/**
 * Costs a storage decision must weigh that the futures quotes do not contain.
 * Always stated with the advisory so implied carry is never read as profit.
 */
const NOT_INCLUDED =
  'Not included: storage cost, basis, elevator fees, shrink, interest.';

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Where the current price sits against the engine's own base. The base comes
 * from the projection when it publishes one; older callers without it fall
 * back to price - change. Undefined change means the engine published no
 * comparison, so the direction is unknown rather than assumed flat.
 */
export function pricePosition(
  priceCents: number,
  changeCents: number | undefined,
  basePriceCents?: number,
): PricePosition {
  if (
    changeCents === undefined ||
    !Number.isFinite(changeCents) ||
    !Number.isFinite(priceCents)
  ) {
    return { direction: 'unknown', label: 'No base comparison' };
  }
  if (changeCents === 0) {
    return { direction: 'flat', label: 'At base', deltaPct: 0 };
  }
  const baseCents = basePriceCents ?? priceCents - changeCents;
  const deltaPct =
    baseCents === 0 ? undefined : round2((changeCents / baseCents) * 100);
  const direction: PriceDirection = changeCents > 0 ? 'up' : 'down';
  const pctText = deltaPct === undefined ? '' : ` (${Math.abs(deltaPct)}%)`;
  return {
    direction,
    label: `${direction === 'up' ? 'Up' : 'Down'} ${money(Math.abs(changeCents))}${pctText} vs base`,
    ...(deltaPct === undefined ? {} : { deltaPct }),
  };
}

/**
 * Close history for one product, bounded to its last 40 appearances. Returns
 * undefined only when the product never appears in the published closes.
 */
export function closeTrend(
  closes: readonly MarketClose[],
  productId: string,
): CloseTrend | undefined {
  const points: ClosePoint[] = [];
  for (const close of closes) {
    const priceCents = close.pricesCents[productId];
    if (priceCents === undefined || !Number.isFinite(priceCents)) continue;
    points.push({
      yearIndex: close.yearIndex,
      day: close.day,
      priceCents,
    });
  }
  const bounded = points.slice(-MAX_CLOSE_POINTS);
  const firstCents = bounded[0]?.priceCents;
  const latestCents = bounded.at(-1)?.priceCents;
  if (firstCents === undefined || latestCents === undefined) return undefined;
  let minCents = latestCents;
  let maxCents = latestCents;
  for (const point of bounded) {
    minCents = Math.min(minCents, point.priceCents);
    maxCents = Math.max(maxCents, point.priceCents);
  }
  return {
    latestCents,
    firstCents,
    changeCents: latestCents - firstCents,
    minCents,
    maxCents,
    points: bounded,
  };
}

/** Same-calendar-day prices from earlier years, current year excluded. */
function seasonalSamples(
  closes: readonly MarketClose[],
  productId: string,
  day: number,
  currentYearIndex?: number,
): number[] {
  const samples: number[] = [];
  for (const close of closes) {
    if (close.day !== day) continue;
    if (
      currentYearIndex !== undefined &&
      close.yearIndex >= currentYearIndex
    ) {
      continue;
    }
    const priceCents = close.pricesCents[productId];
    if (priceCents === undefined || !Number.isFinite(priceCents)) continue;
    samples.push(priceCents);
  }
  return samples;
}

/**
 * Same-calendar-day average from earlier years' realized closes. The current
 * year is excluded when its index is known so today is never compared with
 * itself. Undefined when no earlier close covers that day for the product -
 * the caller then says the seasonal comparison is not published.
 */
export function seasonalBaseline(
  closes: readonly MarketClose[],
  productId: string,
  day: number,
  currentYearIndex?: number,
  currentPriceCents?: number,
): SeasonalBaseline | undefined {
  const samples = seasonalSamples(closes, productId, day, currentYearIndex);
  if (samples.length === 0) return undefined;
  const averageCents = Math.round(
    samples.reduce((total, price) => total + price, 0) / samples.length,
  );
  const deltaPct =
    currentPriceCents === undefined ||
    !Number.isFinite(currentPriceCents) ||
    averageCents === 0
      ? undefined
      : round2(((currentPriceCents - averageCents) / averageCents) * 100);
  return {
    averageCents,
    samples: samples.length,
    ...(deltaPct === undefined ? {} : { deltaPct }),
  };
}

export interface SeasonalBand {
  readonly p10Cents: number;
  readonly medianCents: number;
  readonly p90Cents: number;
  readonly samples: number;
}

/**
 * Same-calendar-day spread across earlier years: the 10th percentile, median
 * and 90th percentile of the published closes. Descriptive statistics over
 * engine closes, never a forecast. Undefined when there is no earlier close.
 */
export function seasonalBand(
  closes: readonly MarketClose[],
  productId: string,
  day: number,
  currentYearIndex?: number,
): SeasonalBand | undefined {
  const samples = seasonalSamples(closes, productId, day, currentYearIndex);
  if (samples.length === 0) return undefined;
  const sorted = [...samples].sort((left, right) => left - right);
  const at = (quantile: number): number => {
    const index = Math.min(
      sorted.length - 1,
      Math.max(0, Math.round((sorted.length - 1) * quantile)),
    );
    return sorted[index] ?? sorted[0] ?? 0;
  };
  return {
    p10Cents: at(0.1),
    medianCents: at(0.5),
    p90Cents: at(0.9),
    samples: sorted.length,
  };
}

/**
 * Names the curve from the engine quotes alone: deferred above spot is
 * contango (waiting earns carry), deferred below spot is backwardation
 * (selling now is worth more), and a curve that crosses spot has no single
 * shape.
 */
export function curveShape(curve: FuturesCurve): CurveShape {
  if (!Number.isFinite(curve.spotCents)) {
    return { shape: 'unknown', explanation: 'No spot quote published.' };
  }
  const quotes = curve.points
    .filter((point) => Number.isFinite(point.quoteCents))
    .map((point) => point.quoteCents);
  if (quotes.length === 0) {
    return { shape: 'unknown', explanation: 'No deferred quotes published.' };
  }
  const deltas = quotes.map((quote) => quote - curve.spotCents);
  const lowest = Math.min(...deltas);
  const highest = Math.max(...deltas);
  if (lowest === 0 && highest === 0) {
    return {
      shape: 'flat',
      explanation:
        'Flat: deferred quotes match spot, so waiting earns no carry.',
    };
  }
  if (lowest >= 0) {
    return {
      shape: 'contango',
      explanation:
        'Contango: deferred quotes are above spot, so the market pays carry to wait.',
    };
  }
  if (highest <= 0) {
    return {
      shape: 'backwardation',
      explanation:
        'Backwardation: deferred quotes are below spot, so the market pays you to sell now.',
    };
  }
  return {
    shape: 'unknown',
    explanation:
      'Mixed curve: some deferred quotes are above spot and some below, so there is no single shape.',
  };
}

/**
 * Carry implied by each deferred quote over spot, as cents, percent of spot
 * and annualized percent. These are arithmetic on engine quotes, not a
 * promise of return.
 */
export function impliedCarry(
  curve: FuturesCurve,
): readonly ImpliedCarryPoint[] {
  if (!Number.isFinite(curve.spotCents) || curve.spotCents <= 0) return [];
  return [...curve.points]
    .filter(
      (point) =>
        Number.isFinite(point.quoteCents) && Number.isFinite(point.daysAhead),
    )
    .sort((left, right) => left.daysAhead - right.daysAhead)
    .map((point) => {
      const carryCents = point.quoteCents - curve.spotCents;
      const carryPct = (carryCents / curve.spotCents) * 100;
      return {
        daysAhead: point.daysAhead,
        carryCents,
        carryPctOfSpot: round2(carryPct),
        annualizedPct:
          point.daysAhead > 0 ? round2((carryPct * 365) / point.daysAhead) : 0,
      };
    });
}

/**
 * Short advisory from the furthest deferred quote: positive implied carry
 * favors storing, negative favors selling now, zero or no quote is unclear.
 * The reason always lists the costs the quotes do not include.
 */
export function storeOrSell(curve: FuturesCurve): StoreOrSellAdvice {
  const furthest = impliedCarry(curve).at(-1);
  if (furthest === undefined) {
    return {
      recommendation: 'unclear',
      reason: `No deferred quote to compare with spot. ${NOT_INCLUDED}`,
    };
  }
  const horizon = `${furthest.daysAhead}d`;
  if (furthest.carryCents > 0) {
    return {
      recommendation: 'store',
      reason: `The ${horizon} quote implies +${money(furthest.carryCents)} carry (${furthest.annualizedPct}% annualized), so the quotes favor storing. ${NOT_INCLUDED}`,
    };
  }
  if (furthest.carryCents < 0) {
    return {
      recommendation: 'sell',
      reason: `The ${horizon} quote implies ${money(furthest.carryCents)} carry (${furthest.annualizedPct}% annualized), so the quotes favor selling now. ${NOT_INCLUDED}`,
    };
  }
  return {
    recommendation: 'unclear',
    reason: `The ${horizon} quote implies zero carry, so the quotes alone favor neither storing nor selling. ${NOT_INCLUDED}`,
  };
}
