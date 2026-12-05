/**
 * Market rhythm: scheduled report days, cash-bid cadence and live-weight
 * classes. Report steps are additive to the existing evening price close.
 */
// @lat: [[events-markets#Market report rhythm]]
import { uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { marketCrop, recordMarketClose } from './markets.ts';
import type { FarmState, SupplyShockRecordState } from './state/types.ts';
import {
  activeSupplyShocks,
  supplyShockPriceMultiplier,
  supplyShockRationingPct,
} from './supply-shocks.ts';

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
    day: 250,
    crops: ['corn', 'soybean', 'wheat'],
    bandBps: 180,
  },
  { id: 'livestock_on_feed', day: 210, crops: ['cattle', 'hog'], bandBps: 140 },
] as const;

/** One livestock marketing class. */
export const WEIGHT_CLASSES = {
  cattle: { lightKg: 450, targetKg: 620, heavyKg: 800 },
  hog: { lightKg: 90, targetKg: 120, heavyKg: 145 },
} as const;

/** Target-weight assessment. */
export interface WeightClassAssessment {
  readonly cls: 'light' | 'target' | 'heavy';
  readonly advice: 'wait' | 'sell' | 'finish';
  readonly targetKg: number;
}

/** Optional market-rhythm seam. */
export interface MarketRhythmState {
  readonly appliedReports: readonly string[];
}

/** Augmentation: market rhythm is optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly marketRhythm?: MarketRhythmState;
  }
}

/** Seeded report-day price step in basis points, within the band. */
export function reportStepBps(
  seed: string,
  reportId: string,
  day: number,
  bandBps = 200,
): number {
  const draw = uniform(seed, 'markets.report', day, `report:${reportId}`, 0);
  return Math.round((draw - 0.5) * 2 * Math.max(0, bandBps));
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
  for (const report of due) {
    const bps = reportStepBps(seed, report.id, clock.day, report.bandBps);
    for (const crop of report.crops) {
      bpsByCrop.set(crop, (bpsByCrop.get(crop) ?? 0) + bps);
    }
  }
  const prices = { ...state.market.pricesCents };
  for (const [crop, bps] of bpsByCrop) {
    const key = marketCrop(crop);
    const current = prices[key];
    if (current === undefined) continue;
    prices[key] = Math.max(1, Math.round(current * (1 + bps / 10_000)));
  }
  const market = recordMarketClose(
    { ...state.market, pricesCents: prices },
    { yearIndex: clock.yearIndex, day: clock.day },
  );
  return {
    ...state,
    market,
    extendedSystems: {
      ...state.extendedSystems,
      marketRhythm: {
        appliedReports: [
          ...applied,
          ...due.map((report) => `${report.id}@${clock.yearIndex}`),
        ],
      },
    },
    notices: [
      ...state.notices,
      ...due.map((report) => ({
        id: `NOTICE-MARKET-REPORT-${report.id}-${clock.yearIndex}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'MARKET_REPORT',
        message: `Scheduled ${report.id} moved prices`,
      })),
    ],
  };
}

/** Read-only noisy daily bid around the market close or an authoritative lot quote. */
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
    `bid:${marketCropId}`,
    0,
  );
  return Math.max(1, Math.round(current * (0.98 + cadence * 0.04)));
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
          rationingPct: supplyShockRationingPct(active, shippable),
          priceMultiplier: supplyShockPriceMultiplier(
            active,
            shippable,
            productId.length === 0 ? undefined : productId,
          ),
        }),
    severity: Math.max(0, ...active.map((record) => record.severity)),
  };
}
