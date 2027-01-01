/**
 * Market rhythm: scheduled report days, cash-bid cadence and live-weight
 * classes. Report steps are additive to the existing evening price close.
 */
import { uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { COHORT_MARKET_WEIGHT_KG } from './livestock-health.ts';
import { marketCrop, recordMarketClose } from './markets.ts';
import type {
  FarmState,
  NoticeState,
  SupplyShockRecordState,
} from './state/types.ts';
import {
  activeSupplyShocks,
  supplyShockPriceMultiplier,
  supplyShockRationingPct,
} from './supply-shocks.ts';

// @lat: [[events-markets#Markets and risks#Market report rhythm]]
/** Published report days with provisional volatility bands. */
export const MARKET_REPORTS = [
  {
    id: 'planting_intentions',
    day: 90,
    crops: ['corn', 'soybean'],
    bandBps: 90,
  },
  { id: 'crop_progress', day: 190, crops: ['corn', 'soybean'], bandBps: 120 },
  {
    id: 'supply_demand',
    day: 300,
    crops: ['corn', 'soybean', 'wheat'],
    bandBps: 180,
  },
  {
    id: 'flower_holiday_demand',
    day: 126,
    crops: ['cut_flowers', 'sunflower_flowers'],
    bandBps: 140,
  },
  { id: 'livestock_on_feed', day: 210, crops: ['cattle', 'hog'], bandBps: 140 },
] as const;

/**
 * One livestock marketing class. The target is the engine's own market weight
 * for the representative cohort (feedlot cattle, swine), so advice and
 * settlement cannot disagree; the literal fallbacks are the documented
 * provisional values used only if a cohort entry is ever removed.
 */
export const WEIGHT_CLASSES = {
  cattle: {
    lightKg: 450,
    targetKg: COHORT_MARKET_WEIGHT_KG['feedlot'] ?? 650,
    heavyKg: 800,
  },
  hog: {
    lightKg: 90,
    targetKg: COHORT_MARKET_WEIGHT_KG['swine'] ?? 140,
    heavyKg: 145,
  },
} as const;

/** Target-weight assessment. */
export interface WeightClassAssessment {
  readonly cls: 'light' | 'target' | 'heavy';
  readonly advice: 'wait' | 'sell' | 'finish';
  readonly targetKg: number;
}

/** One persisted daily cash bid the sale rails can reference as evidence. */
export interface PersistedCashBid {
  readonly signalRef: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly crop: string;
  readonly bidCents: number;
  readonly spotQuoteCentsPerUnit: number;
  readonly bidBasis: 'market-close' | 'lot-quote';
  readonly unit: string;
  readonly lotId?: string;
}

/** Maximum retained cash-bid records (bounded JSON state, oldest evicted). */
export const MAX_PERSISTED_CASH_BIDS = 24;

/** Optional market-rhythm seam. */
export interface MarketRhythmState {
  readonly appliedReports: readonly string[];
  /** Applied step in basis points per `${reportId}@${yearIndex}`, for audit. */
  readonly appliedReportBps?: Readonly<Record<string, number>>;
  /**
   * Cumulative applied report step per `${crop}@${yearIndex}`. A positive
   * value means a scheduled report lifted that crop's year, which the spot
   * quote reads to decide whether the engine quote may exceed the lot's
   * harvested cost basis.
   */
  readonly appliedCropBps?: Readonly<Record<string, number>>;
  /** Bounded daily cash bids keyed by their stable signal reference. */
  readonly cashBids?: Readonly<Record<string, PersistedCashBid>>;
}

/** Augmentation: market rhythm is optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly marketRhythm?: MarketRhythmState;
  }
}

/**
 * Seeded report-day price step in basis points, within the band. The band
 * defaults to the published band of the named report so a caller that omits
 * it can never apply an out-of-contract magnitude; an unknown report with no
 * band is rejected instead of drawing an arbitrary one.
 *
 * The magnitude comes from the isolated `markets.report` stream, while the
 * direction alternates with the published schedule index (even reports lift,
 * odd reports fall). That keeps a full year from being all one sign so the
 * announcement-timing branch always has at least one favorable report, while
 * staying deterministic, bounded and symmetric across the schedule.
 */
export function reportStepBps(
  seed: string,
  reportId: string,
  day: number,
  bandBps?: number,
): number {
  const band =
    bandBps ?? MARKET_REPORTS.find((report) => report.id === reportId)?.bandBps;
  if (band === undefined) {
    throw new RangeError(
      `unknown market report ${reportId}; pass an explicit bandBps`,
    );
  }
  const draw = uniform(seed, 'markets.report', day, `report:${reportId}`, 0);
  const bounded = Math.max(0, band);
  const reportIndex = MARKET_REPORTS.findIndex(
    (report) => report.id === reportId,
  );
  if (reportIndex < 0) {
    // An unknown report with an explicit band keeps the raw symmetric draw.
    return Math.round((draw - 0.5) * 2 * bounded);
  }
  const magnitude = Math.round(Math.abs(draw - 0.5) * 2 * bounded);
  return reportIndex % 2 === 0 ? magnitude : -magnitude;
}

/** Cap on market lifecycle notices one crop day may add to the inbox. */
export const MARKET_NOTICE_DAILY_LIMIT = 24;

const MARKET_NOTICE_ID_PREFIXES = [
  'NOTICE-MARKET-',
  'NOTICE-PRICE-SPIKE-',
  'NOTICE-LIMIT-',
] as const;

function isBoundedMarketNotice(notice: { readonly id: string }): boolean {
  return MARKET_NOTICE_ID_PREFIXES.some((prefix) =>
    notice.id.startsWith(prefix),
  );
}

/**
 * Appends market lifecycle notices once each. A replay re-emits the same
 * stable id, so the inbox keeps exactly one copy, and the per-day cap bounds
 * how many market notices a single day can add.
 */
export function appendBoundedMarketNotices(
  state: FarmState,
  notices: readonly NoticeState[],
): FarmState {
  if (notices.length === 0) return state;
  const seen = new Set(state.notices.map((notice) => notice.id));
  const perDay = new Map<string, number>();
  for (const notice of state.notices) {
    if (!isBoundedMarketNotice(notice)) continue;
    const key = `${notice.yearIndex}:${notice.day}`;
    perDay.set(key, (perDay.get(key) ?? 0) + 1);
  }
  const accepted: NoticeState[] = [];
  for (const notice of notices) {
    if (seen.has(notice.id)) continue;
    const key = `${notice.yearIndex}:${notice.day}`;
    const count = perDay.get(key) ?? 0;
    if (count >= MARKET_NOTICE_DAILY_LIMIT) continue;
    seen.add(notice.id);
    perDay.set(key, count + 1);
    accepted.push(notice);
  }
  return accepted.length === 0
    ? state
    : { ...state, notices: [...state.notices, ...accepted] };
}

/** Readout of the persisted market-rhythm seam and the next report day. */
export interface MarketRhythmStatus {
  readonly enabled: boolean;
  readonly source: 'persisted-state';
  readonly appliedReports: readonly string[];
  /** Current clock position, so the calendar read is self-contained. */
  readonly asOf: {
    readonly yearIndex: number;
    readonly day: number;
    readonly phase: SimClock['phase'];
  };
  readonly nextReport?: {
    readonly id: string;
    readonly day: number;
    readonly daysUntil: number;
  };
}

/**
 * Reads whether report days are on from the persisted rhythm seam, never from
 * a default assumption. `enabled` is exactly the presence of the seam that
 * `enableMarketRhythm` stamps.
 */
export function marketRhythmStatus(state: FarmState): MarketRhythmStatus {
  const asOf = {
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    phase: state.clock.phase,
  };
  const rhythm = state.extendedSystems?.marketRhythm;
  if (rhythm === undefined) {
    return {
      enabled: false,
      source: 'persisted-state',
      appliedReports: [],
      asOf,
    };
  }
  const applied = rhythm.appliedReports;
  const next = MARKET_REPORTS.filter(
    (report) => !applied.includes(`${report.id}@${state.clock.yearIndex}`),
  )
    .map((report) => {
      const delta = report.day - state.clock.day;
      return {
        id: report.id,
        day: report.day,
        daysUntil: delta >= 0 ? delta : delta + 365,
      };
    })
    .sort(
      (left, right) =>
        left.daysUntil - right.daysUntil ||
        (left.id < right.id ? -1 : left.id > right.id ? 1 : 0),
    )[0];
  return {
    enabled: true,
    source: 'persisted-state',
    appliedReports: [...applied],
    asOf,
    ...(next === undefined ? {} : { nextReport: next }),
  };
}

/** Opts a run into market report days; absent, no steps are applied. */
export function enableMarketRhythm(state: FarmState): FarmState {
  if (state.extendedSystems?.marketRhythm !== undefined) return state;
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      marketRhythm: { appliedReports: [] },
    },
  };
}

/** Night pass: applies due report steps once to the existing market prices. */
export function advanceMarketRhythmNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  if (state.extendedSystems?.marketRhythm === undefined) return state;
  const applied = state.extendedSystems.marketRhythm.appliedReports;
  const due = MARKET_REPORTS.filter(
    (report) =>
      report.day === clock.day &&
      !applied.includes(`${report.id}@${clock.yearIndex}`),
  );
  if (due.length === 0 || state.market === undefined) return state;
  const bpsByCrop = new Map<string, number>();
  const bpsByReport: Record<string, number> = {};
  for (const report of due) {
    const bps = reportStepBps(seed, report.id, clock.day, report.bandBps);
    bpsByReport[`${report.id}@${clock.yearIndex}`] = bps;
    for (const crop of report.crops) {
      bpsByCrop.set(crop, (bpsByCrop.get(crop) ?? 0) + bps);
    }
  }
  const prices = { ...state.market.pricesCents };
  // The report is a persistent repricing, not a one-day overlay: the evening
  // stepper re-derives the close from `basePricesCents`, so the step must move
  // the unshocked base too or it is discarded by the next close.
  const basePrices = {
    ...(state.market.basePricesCents ?? state.market.pricesCents),
  };
  for (const [crop, bps] of bpsByCrop) {
    const key = marketCrop(crop);
    const current = prices[key];
    if (current === undefined) continue;
    prices[key] = Math.max(1, Math.round(current * (1 + bps / 10_000)));
    const base = basePrices[key];
    if (base !== undefined) {
      basePrices[key] = Math.max(1, Math.round(base * (1 + bps / 10_000)));
    }
  }
  const market = (() => {
    // The day's realized close is already in history: the market Night pass
    // runs before this report in the canonical system order. Rewriting that
    // row with post-report prices would make forecast calibration read the
    // report as the day's close. The repricing stays persistent through
    // pricesCents/basePricesCents, so history keeps the pre-report close; a
    // day with no row yet gets the pre-report prices recorded.
    const priorPrices = { ...state.market.pricesCents };
    const priorBasePrices = {
      ...(state.market.basePricesCents ?? state.market.pricesCents),
    };
    const alreadyClosed = (state.market.closeHistory ?? []).some(
      (record) =>
        record.yearIndex === clock.yearIndex && record.day === clock.day,
    );
    const closed = alreadyClosed
      ? state.market
      : recordMarketClose(
          {
            ...state.market,
            pricesCents: priorPrices,
            basePricesCents: priorBasePrices,
          },
          { yearIndex: clock.yearIndex, day: clock.day },
        );
    return {
      ...closed,
      pricesCents: prices,
      basePricesCents: basePrices,
    };
  })();
  const priorCropBps = state.extendedSystems.marketRhythm.appliedCropBps ?? {};
  const appliedCropBps: Record<string, number> = { ...priorCropBps };
  for (const [crop, bps] of bpsByCrop) {
    const key = `${marketCrop(crop)}@${clock.yearIndex}`;
    appliedCropBps[key] = (appliedCropBps[key] ?? 0) + bps;
  }
  return appendBoundedMarketNotices(
    {
      ...state,
      market,
      extendedSystems: {
        ...state.extendedSystems,
        marketRhythm: {
          ...state.extendedSystems.marketRhythm,
          appliedReports: [
            ...applied,
            ...due.map((report) => `${report.id}@${clock.yearIndex}`),
          ],
          appliedReportBps: {
            ...state.extendedSystems.marketRhythm.appliedReportBps,
            ...bpsByReport,
          },
          appliedCropBps,
        },
      },
    },
    due.map((report) => ({
      id: `NOTICE-MARKET-REPORT-${report.id}-${clock.yearIndex}`,
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code: 'MARKET_REPORT',
      message: `Scheduled ${report.id} moved prices ${bpsByReport[`${report.id}@${clock.yearIndex}`] ?? 0} bps`,
    })),
  );
}

/** Stable reference id for one persisted daily cash bid. */
export function cashBidSignalRef(
  yearIndex: number,
  day: number,
  subject: string,
): string {
  return `cashbid:${yearIndex}:${day}:${subject}`;
}

/**
 * Read-only noisy daily bid around the market close or an authoritative lot
 * quote. The draw is keyed to the crop-day (not the phase) so the morning read
 * is the same bid the evening sale sees, and it is clamped to the settleable
 * quote so a bid can never promise more than settlement pays.
 */
export function cashBidCents(
  state: FarmState,
  crop: string,
  seed: string,
  basePriceCentsPerUnit?: number,
): number | null {
  const marketCropId = marketCrop(crop);
  const current =
    basePriceCentsPerUnit ?? state.market?.pricesCents[marketCropId];
  if (
    current === undefined ||
    (basePriceCentsPerUnit !== undefined && current <= 0)
  ) {
    return null;
  }
  const cadence = uniform(
    seed,
    'markets.report',
    state.clock.day,
    // Year-scoped but phase-stable: the same crop-day in a different year is
    // a different bid, while morning and evening read one daily print.
    `bid:${marketCropId}:${state.clock.yearIndex}`,
    0,
  );
  const noisy = Math.round(current * (0.98 + cadence * 0.04));
  return Math.max(1, Math.min(current, noisy));
}

/**
 * Records one daily cash bid on the persisted rhythm seam, bounded to the most
 * recent `MAX_PERSISTED_CASH_BIDS` refs. The sale rails resolve the returned
 * `signalRef` through `adviceSaleDecision`, so the bid is traceable evidence
 * while the engine quote stays the settlement authority.
 */
export function recordCashBid(
  state: FarmState,
  bid: PersistedCashBid,
): FarmState {
  const rhythm = state.extendedSystems?.marketRhythm ?? {
    appliedReports: [],
  };
  const existing = rhythm.cashBids ?? {};
  const merged: Record<string, PersistedCashBid> = {
    ...existing,
    [bid.signalRef]: bid,
  };
  const refs = Object.keys(merged);
  if (refs.length > MAX_PERSISTED_CASH_BIDS) {
    for (const stale of refs.slice(0, refs.length - MAX_PERSISTED_CASH_BIDS)) {
      delete merged[stale];
    }
  }
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      marketRhythm: { ...rhythm, cashBids: merged },
    },
  };
}

/**
 * Maps a persisted species id to its marketing class. Shared so the
 * `manage_markets` weight route and the herd observation advise one class.
 */
export function weightAdviceSpecies(
  speciesId: string,
): 'cattle' | 'hog' | undefined {
  if (
    speciesId === 'cattle' ||
    speciesId === 'feedlot' ||
    speciesId === 'beef_cow_calf' ||
    speciesId === 'dairy_cow'
  ) {
    return 'cattle';
  }
  if (speciesId === 'hog' || speciesId === 'swine' || speciesId === 'pig') {
    return 'hog';
  }
  return undefined;
}

/** Live-weight marketing class advice. */
export function weightClassAdvice(
  weightKg: number,
  species: 'cattle' | 'hog',
): WeightClassAssessment {
  const cls = WEIGHT_CLASSES[species];
  if (weightKg < cls.lightKg) {
    return { cls: 'light', advice: 'wait', targetKg: cls.targetKg };
  }
  if (weightKg < cls.targetKg) {
    return { cls: 'target', advice: 'finish', targetKg: cls.targetKg };
  }
  if (weightKg > cls.heavyKg) {
    return { cls: 'heavy', advice: 'sell', targetKg: cls.targetKg };
  }
  return { cls: 'target', advice: 'sell', targetKg: cls.targetKg };
}

/** Upcoming report alerts; silent unless the domain is opted in. */
export function marketRhythmAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
}[] {
  if (state.extendedSystems?.marketRhythm === undefined) return [];
  const applied = state.extendedSystems.marketRhythm.appliedReports;
  const now = state.clock.yearIndex * 365 + state.clock.day;
  return MARKET_REPORTS.filter((report) => {
    const reportOrdinal = state.clock.yearIndex * 365 + report.day;
    return (
      reportOrdinal - now <= 7 &&
      reportOrdinal >= now &&
      !applied.includes(`${report.id}@${state.clock.yearIndex}`)
    );
  }).map((report) => ({
    id: `marketrhythm:${report.id}`,
    kind: 'event' as const,
    message: `${report.id} due in ${report.day - state.clock.day} day(s)`,
    severity: 'low' as const,
  }));
}

/** Projects active shocks as input-cost context for supply-shock reads. */
export function supplyShockReadContext(
  records: readonly SupplyShockRecordState[] | undefined,
  clock: { readonly yearIndex: number; readonly day: number },
  category = '',
  productId = '',
): {
  readonly active: readonly SupplyShockRecordState[];
  readonly context: 'input-cost';
  readonly salePriceEffect: 'none';
  readonly expired: readonly SupplyShockRecordState[];
  readonly rationingPct?: number;
  readonly priceMultiplier?: number;
  readonly severity: number;
} {
  const active = activeSupplyShocks(records, clock);
  const shippable =
    category.length === 0
      ? undefined
      : (category as Parameters<typeof supplyShockRationingPct>[1]);
  return {
    active,
    context: 'input-cost',
    salePriceEffect: 'none',
    expired: (records ?? []).filter((record) => record.status === 'expired'),
    ...(shippable === undefined
      ? {}
      : {
          rationingPct: supplyShockRationingPct(
            active,
            shippable,
            productId.length === 0 ? undefined : productId,
          ),
          priceMultiplier: supplyShockPriceMultiplier(
            active,
            shippable,
            productId.length === 0 ? undefined : productId,
          ),
        }),
    severity: Math.max(0, ...active.map((record) => record.severity)),
  };
}
