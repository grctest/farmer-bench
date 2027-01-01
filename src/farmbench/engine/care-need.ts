/** Shared daily feed/water need for one herd, so care credit, care status and
 * the Night tick agree on how much a herd actually consumes in a day. */
import { droughtActiveForState } from './events.ts';
import type { HousingKind } from './housing.ts';
import { HOUSING_FEED_MULTIPLIER } from './housing-grazing.ts';
import {
  DAILY_FEED_KG_PER_HEAD,
  DAILY_WATER_L_PER_HEAD,
  MONOGASTRIC_COLD_UPLIFT,
  RUMINANT_COLD_UPLIFT,
} from './livestock-constants.ts';
import {
  DEFAULT_ALERT_DAILY_FEED_KG_PER_HEAD,
  DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD,
  LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER,
} from './livestock-reserves.ts';
import type { FarmState, HerdState } from './state/types.ts';

/** Full-day feed and water requirement for one herd on the current run day. */
export interface HerdCareNeed {
  readonly feedKg: number;
  readonly waterL: number;
}

const RUMINANT_COLD_SPECIES: ReadonlySet<string> = new Set([
  'beef_cow_calf',
  'dairy_cow',
  'sheep',
  'feedlot',
]);

/** Housing kind for a herd, matching `housingKindForHerd` without the cycle. */
function housingKindForNeed(state: FarmState, herd: HerdState): HousingKind {
  const facility =
    herd.housingId === undefined
      ? undefined
      : (state.housings ?? []).find((housing) => housing.id === herd.housingId);
  if (facility !== undefined) return facility.kind;
  return (herd.housing ?? 'confined') === 'range' ? 'freerange' : 'confinement';
}

/**
 * One shared daily feed/water need across `creditCareReserves`, `careStatus`
 * and the readiness row: baseline per-head intake scaled by the frozen-day cold
 * uplift and housing feed multiplier and the drought water multiplier, matching
 * what the Night tick consumes over the day's four ticks.
 */
export function herdCareNeed(
  state: FarmState,
  herd: HerdState,
  options: {
    readonly tMinC?: number;
    readonly feedKgPerHead?: number;
    readonly waterLPerHead?: number;
  } = {},
): HerdCareNeed {
  const head = Math.max(0, herd.head);
  const feedPerHead =
    options.feedKgPerHead ??
    DAILY_FEED_KG_PER_HEAD[herd.speciesId] ??
    DEFAULT_ALERT_DAILY_FEED_KG_PER_HEAD;
  const waterPerHead =
    options.waterLPerHead ??
    DAILY_WATER_L_PER_HEAD[herd.speciesId] ??
    DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD;
  const tMinC = options.tMinC ?? 0;
  const coldUplift =
    tMinC < 0
      ? RUMINANT_COLD_SPECIES.has(herd.speciesId)
        ? RUMINANT_COLD_UPLIFT
        : MONOGASTRIC_COLD_UPLIFT
      : 0;
  const feedMultiplier =
    HOUSING_FEED_MULTIPLIER[housingKindForNeed(state, herd)] ?? 1;
  const feedKg =
    Math.round(head * feedPerHead * (1 + coldUplift) * feedMultiplier * 100) /
    100;
  const waterL =
    Math.round(
      head *
        waterPerHead *
        (droughtActiveForState(state, state.clock)
          ? LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER
          : 1) *
        100,
    ) / 100;
  return { feedKg, waterL };
}
