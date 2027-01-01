/** Persisted mineral inventory and newborn colostrum decisions. */

import { compareCodeUnits } from '../core/canonical.ts';
import { normalizeLivestockSpeciesId } from './calibrated-livestock.ts';
import type { SimClock } from './clock.ts';
import { winterRationForHousing } from './grazing.ts';
import { type LedgerState, postLedgerEntry } from './ledger.ts';
import { recordTreatment, type TreatmentRecord } from './livestock-health.ts';
import { evaluateRation, feedCompositionProfile } from './livestock-ration.ts';
import type {
  HerdColostrumState,
  HerdMineralState,
  HerdState,
  InventoryLotState,
} from './state/types.ts';

declare module './state/herd-care-state.ts' {
  interface HerdColostrumState {
    readonly newborns?: number;
  }
}

declare module './state/herd-state.ts' {
  interface HerdState {
    readonly copperAttributionCapped?: boolean;
  }
}

// @lat: [[livestock-systems#Livestock systems#Nutrition and growth]]
/** Shared mineral kg per head day constant used across livestock nutrition calculations. */
export const MINERAL_KG_PER_HEAD_DAY = 0.02;
/** Shared colostrum litres per calf constant used across livestock nutrition calculations. */
export const COLOSTRUM_LITRES_PER_CALF = 2;
/** Provisional colostrum-replacer feeding cost per litre (cents). */
export const COLOSTRUM_REPLACER_CENTS_PER_LITRE = 500;
/** Shared colostrum window days constant used across livestock nutrition calculations. */
export const COLOSTRUM_WINDOW_DAYS = 2;
/** Fallback forage allowance for ration-fed species with no hay/silage ration. */
const RATION_FED_FORAGE_KG_PER_HEAD_DAY = 0.1;
/** Representative mid-winter crop year day used for the forage allowance. */
const MID_WINTER_CROP_DAY = 350;

// @lat: [[crops#Crops and soil#Forage enterprise]]
/** Winter stored-forage ration for one head on the representative mid-winter day. */
export function dailyWinterStoredForageRationKgPerHead(speciesId: string): {
  readonly hayKgPerHeadDay: number;
  readonly silageKgPerHeadDay: number;
} {
  const winter = winterRationForHousing({
    speciesId,
    housing: 'range',
    cropYearDay: MID_WINTER_CROP_DAY,
    tMinC: -2,
  });
  return {
    hayKgPerHeadDay: winter.hayKgPerHeadDay,
    silageKgPerHeadDay: winter.silageKgPerHeadDay,
  };
}

/**
 * Daily home-grown forage allowance (kg/head) derived from the shipped winter
 * ration table. Ration-fed species retain a small display-only allowance so
 * the home-grown feed-cover view stays meaningful.
 */
export function dailyForageAllowanceKgPerHead(speciesId: string): number {
  const winter = dailyWinterStoredForageRationKgPerHead(speciesId);
  const forageKg = winter.hayKgPerHeadDay + winter.silageKgPerHeadDay;
  return forageKg > 0 ? forageKg : RATION_FED_FORAGE_KG_PER_HEAD_DAY;
}

/** Persisted herd fields the stored-forage demand reads. */
export interface StoredForageRationHerd {
  readonly speciesId: string;
  readonly head?: number;
  readonly ageDays?: number;
  readonly paddockId?: string;
  readonly feedReserveKg?: number;
  readonly feedLot?: {
    readonly components?: readonly string[];
    readonly rationId?: string;
  };
}

export interface StoredForageRationDemand {
  readonly hayKgPerHeadDay: number;
  readonly silageKgPerHeadDay: number;
  /** True when this herd draws stored hay/silage from the farm's own stock. */
  readonly usingStoredForage: boolean;
  /** Human-readable ration basis, surfaced on the forage budget closure. */
  readonly basis: string;
}

/**
 * Stored hay/silage demand per head derived from the herd's persisted ration
 * state instead of a species constant. Purpose: a herd on a complete TMR, a
 * pastured herd or a dry/non-ruminant herd makes no claim on stored forage, so
 * the winter budget closure stops raising a false cover alert for them and the
 * persisted ration's missing forage is reported instead of hidden. Owner:
 * nutrition; Sync: reads `feedLot.components`, `evaluateRation`, `paddockId`
 * and the species winter table; `forage.ts` consumes it for cover and closure.
 */
export function storedForageRationKgPerHead(
  herd: StoredForageRationHerd,
): StoredForageRationDemand {
  const zero = (basis: string): StoredForageRationDemand => ({
    hayKgPerHeadDay: 0,
    silageKgPerHeadDay: 0,
    usingStoredForage: false,
    basis,
  });
  const head = Math.max(0, herd.head ?? 0);
  if (head <= 0) return zero('no live head');
  if (herd.paddockId !== undefined && herd.paddockId.length > 0) {
    return zero('grazing pasture');
  }
  const species = dailyWinterStoredForageRationKgPerHead(herd.speciesId);
  const speciesTotal = species.hayKgPerHeadDay + species.silageKgPerHeadDay;
  const components = herd.feedLot?.components;
  if (components === undefined || components.length === 0) {
    return speciesTotal > 0
      ? {
          hayKgPerHeadDay: species.hayKgPerHeadDay,
          silageKgPerHeadDay: species.silageKgPerHeadDay,
          usingStoredForage: true,
          basis: 'species winter ration',
        }
      : zero('no stored forage ration');
  }
  if (components.includes('tmr-ration')) {
    return zero('complete TMR ration');
  }
  const ration = evaluateRation(herd.speciesId, components, herd.ageDays);
  const hayClaimed = components.includes('hay');
  const silageClaimed = components.includes('silage');
  const hayKg = hayClaimed ? species.hayKgPerHeadDay : 0;
  const silageKg = silageClaimed ? species.silageKgPerHeadDay : 0;
  if (hayKg + silageKg > 0) {
    return {
      hayKgPerHeadDay: hayKg,
      silageKgPerHeadDay: silageKg,
      usingStoredForage: true,
      basis: ration.complete
        ? 'persisted stored-forage ration'
        : `persisted incomplete stored-forage ration (${ration.missing.join(', ')})`,
    };
  }
  if (!ration.complete && speciesTotal > 0) {
    return {
      hayKgPerHeadDay: species.hayKgPerHeadDay,
      silageKgPerHeadDay: species.silageKgPerHeadDay,
      usingStoredForage: true,
      basis: `persisted ration missing stored forage (${ration.missing.join(', ')})`,
    };
  }
  return zero(
    ration.complete
      ? 'complete ration without stored forage'
      : 'ration without stored forage',
  );
}

/**
 * Copper-poisoning curve (PROVISIONAL, estimate/low): cattle mineral-mix copper
 * poisons sheep. Constants are placeholders pending veterinary calibration, pinned
 * by tests so any change is deliberate.
 */
export const COPPER_DISEASE_ID = 'copper_toxicity';
/** Outcome tag recorded on the dose (never a refusal code). */
export const COPPER_OUTCOME_TAG = 'COPPER_TOXICITY';
/** Provisional copper content of cattle mineral-mix (mg Cu per kg). */
// Kept a literal (pinned to FEED_COMPOSITION_CATALOG['mineral-mix'] by
// ration-copper-safety.test) so this module never reads the ration catalog at
// module-init time inside the ration <-> nutrition import cycle.
export const COPPER_MG_PER_KG_CATTLE_MINERAL = 160;
/** Live copper content of cattle mineral-mix: catalog override, literal fallback. */
export function cattleMineralCopperMgPerKg(): number {
  return (
    feedCompositionProfile('mineral-mix')?.copperMgPerKg ??
    COPPER_MG_PER_KG_CATTLE_MINERAL
  );
}
/** Dose (mg Cu per head) at which severity saturates to 1. */
export const COPPER_TOXIC_MG_PER_HEAD = 50;
/** Herd health penalty at zero dose (base) plus severity span. */
export const COPPER_POISONING_HEALTH_BASE = 6;
/** Shared copper poisoning health span constant used across livestock nutrition calculations. */
export const COPPER_POISONING_HEALTH_SPAN = 22;
/** Share of the herd dead at severity 1. */
export const COPPER_POISONING_MORTALITY_SHARE = 0.2;
/** Share of dosed per-head records seeded straight to infected. */
export const COPPER_POISONING_INFECTED_SHARE = 0.5;
/** Provisional sale-withdrawal window after a copper dose (days). */
export const COPPER_TOXICITY_WITHDRAWAL_DAYS = 28;
/** Provisional vet bill: visit base plus per-dosed-head treatment. */
export const COPPER_POISONING_VET_BASE_CENTS = 5_000;
/** Shared copper poisoning vet per head cents constant used across livestock nutrition calculations. */
export const COPPER_POISONING_VET_PER_HEAD_CENTS = 750;
// @lat: [[livestock-systems#Livestock systems#Welfare and husbandry#Disposal compounding and pen recovery actions]]
/**
 * Per-head dosing attribution cap mirroring the treatment-record caps: larger
 * flocks fall back to herd-level decay and the sale gate reports the mixed state.
 */
export const COPPER_DOSING_PER_HEAD_CAP = 100;
/** Bounded history of nightly copper dose stamps retained on a herd. */
export const MAX_COPPER_DOSE_STAMPS = 16;

/** Species copper tolerance as the engine models it. */
export interface CopperSpeciesTolerance {
  readonly speciesId: string;
  /** True when a copper-bearing mineral can poison this species. */
  readonly sensitive: boolean;
  /** Per-head copper dose at which severity saturates, when sensitive. */
  readonly toxicMgPerHead: number | null;
  readonly note: string;
}

/**
 * One species-tolerance authority: only sheep are copper-sensitive, so cattle
 * mineral is a poisoning dose for them and a clean feed for every other
 * species the engine models. Shared by the poisoning assessment and the herd
 * copper projection so a band and a dose cannot disagree.
 */
export function copperSpeciesTolerance(
  speciesId: string,
): CopperSpeciesTolerance {
  const species = normalizeLivestockSpeciesId(speciesId);
  return species === 'sheep'
    ? {
        speciesId: species,
        sensitive: true,
        toxicMgPerHead: COPPER_TOXIC_MG_PER_HEAD,
        note: 'sheep are copper-sensitive: cattle mineral carries copper they cannot excrete',
      }
    : {
        speciesId: species,
        sensitive: false,
        toxicMgPerHead: null,
        note: 'the engine models copper toxicity only for sheep',
      };
}

/** Clock ordinal. */
function clockOrdinal(clock: { yearIndex: number; day: number }): number {
  return clock.yearIndex * 365 + clock.day;
}

/** Structured mineral tick outcome exchanged between nutrition callers. */
export interface MineralTickOutcome {
  readonly inventoryKg: number;
  readonly deficiencyFlags: readonly string[];
  /** Oldest flag the overnight balancing dose cleared (null when none). */
  readonly clearedFlag: string | null;
}

/**
 * One tick of the mineral reserve: the herd eats its daily need, the
 * 'minerals low' flag follows cover, and at night a covered herd eats one
 * extra daily need to clear its oldest real deficiency flag. Herds without
 * mineral state never reach this helper, so untracked herds are untouched.
 */
export function applyMineralTick(input: {
  readonly minerals: HerdMineralState;
  readonly head: number;
  readonly night: boolean;
  /** Current body condition: lets the Night pass clear a recovered flag. */
  readonly conditionScore?: number;
  /** Current health: lets the Night pass clear a recovered flag. */
  readonly healthPct?: number;
}): MineralTickOutcome {
  const dailyNeedKg = (Math.max(0, input.head) * MINERAL_KG_PER_HEAD_DAY) / 4;
  const inventoryKg = Math.max(
    0,
    (input.minerals.inventoryKg ?? 0) - dailyNeedKg,
  );
  const low = inventoryKg < dailyNeedKg * 2;
  const rederiveDerived =
    input.conditionScore !== undefined || input.healthPct !== undefined;
  const staleDerived = new Set(['low condition', 'poor health']);
  const otherFlags = (input.minerals.deficiencyFlags ?? []).filter(
    (flag) =>
      flag !== 'minerals low' && !(rederiveDerived && staleDerived.has(flag)),
  );
  const rederivedFlags = rederiveDerived
    ? conditionHealthDeficiencyFlags(input.conditionScore, input.healthPct)
    : [];
  const baseFlags = [...new Set([...otherFlags, ...rederivedFlags])];
  const flags = (
    low ? [...new Set([...baseFlags, 'minerals low'])] : baseFlags
  ).slice(0, 16);
  if (!input.night || flags.length === 0) {
    return { inventoryKg, deficiencyFlags: flags, clearedFlag: null };
  }
  const dose = mineralBalancingDose({
    head: input.head,
    minerals: { ...input.minerals, inventoryKg },
  });
  if (dose.clearsFlag === null || dose.doseKg <= 0) {
    return { inventoryKg, deficiencyFlags: flags, clearedFlag: null };
  }
  return {
    inventoryKg: Math.max(0, inventoryKg - dose.doseKg),
    deficiencyFlags: flags.filter((flag) => flag !== dose.clearsFlag),
    clearedFlag: dose.clearsFlag,
  };
}
export function deficiencySeverity(
  flags: readonly string[] | undefined,
): number {
  const real = (flags ?? []).filter(
    (flag) => flag.length > 0 && flag !== 'minerals low',
  );
  return Math.round(Math.min(1, real.length / 3) * 1000) / 1000;
}

/** Structured mineral status exchanged between livestock nutrition callers. */
export interface MineralStatus {
  readonly inventoryKg: number;
  readonly daysSinceSupplemented: number | null;
  readonly deficiencyFlags: readonly string[];
  readonly deficient: boolean;
  readonly dailyNeedKg: number;
}

/** Mineral status. */
export function mineralStatus(
  herd: HerdState,
  clock: { yearIndex: number; day: number },
): MineralStatus {
  const minerals = herd.minerals;
  const daysSinceSupplemented =
    minerals?.lastSupplementedYearIndex === undefined ||
    minerals.lastSupplementedDay === undefined
      ? null
      : clockOrdinal(clock) -
        (minerals.lastSupplementedYearIndex * 365 +
          minerals.lastSupplementedDay);
  const flags = minerals?.deficiencyFlags ?? [];
  return {
    inventoryKg: minerals?.inventoryKg ?? 0,
    daysSinceSupplemented,
    deficiencyFlags: flags,
    deficient: flags.length > 0,
    dailyNeedKg: herd.head * MINERAL_KG_PER_HEAD_DAY,
  };
}

/** Supplement minerals. */
export function supplementMinerals(
  herd: HerdState,
  quantityKg: number,
  clock: { yearIndex: number; day: number },
  clearedFlags: readonly string[] = [],
  productId?: string,
): { readonly herd: HerdState; readonly minerals: HerdMineralState } {
  if (!Number.isFinite(quantityKg) || quantityKg <= 0) {
    throw new RangeError('mineral quantity must be positive');
  }
  const prior = herd.minerals ?? {};
  const cleared = new Set(clearedFlags);
  const remainingFlags = (prior.deficiencyFlags ?? []).filter(
    (flag) => !cleared.has(flag) && !cleared.has('all'),
  );
  const minerals: HerdMineralState = {
    ...prior,
    inventoryKg: (prior.inventoryKg ?? 0) + quantityKg,
    lastSupplementedYearIndex: clock.yearIndex,
    lastSupplementedDay: clock.day,
    ...(productId === undefined ? {} : { lastProductId: productId }),
    deficiencyFlags: remainingFlags,
  };
  return {
    herd: {
      ...herd,
      minerals,
      healthPct: Math.min(100, (herd.healthPct ?? 100) + 0.5),
    },
    minerals,
  };
}

/** Set mineral deficiencies. */
export function setMineralDeficiencies(
  herd: HerdState,
  flags: readonly string[],
): HerdState {
  const minerals: HerdMineralState = {
    ...(herd.minerals ?? {}),
    deficiencyFlags: [...new Set(flags)].slice(0, 16),
  };
  return { ...herd, minerals };
}

/**
 * Condition/health deficiency flags derived only from measured herd state.
 * Shared by the assessment readout and the Night balancing pass so a cleared
 * condition also clears its flag without a manual re-assess.
 */
function conditionHealthDeficiencyFlags(
  conditionScore: number | undefined,
  healthPct: number | undefined,
): readonly string[] {
  const flags: string[] = [];
  if (conditionScore !== undefined && conditionScore < 2.5) {
    flags.push('low condition');
  }
  if ((healthPct ?? 100) < 60) flags.push('poor health');
  return flags;
}

/**
 * State-derived deficiency flags from the mineral cover and body condition
 * the engine already keeps. Callers cannot assert an economic deficiency:
 * only a measured short cover, low condition or low health can raise a flag.
 */
export function deriveMineralDeficiencies(herd: HerdState): readonly string[] {
  const flags: string[] = [];
  const head = Math.max(0, herd.head);
  const inventoryKg = herd.minerals?.inventoryKg ?? 0;
  const dailyNeedKg = head * MINERAL_KG_PER_HEAD_DAY;
  if (head > 0 && inventoryKg < dailyNeedKg * 2) flags.push('minerals low');
  flags.push(
    ...conditionHealthDeficiencyFlags(herd.conditionScore, herd.healthPct),
  );
  return [...new Set(flags)].slice(0, 16);
}

/** Structured mineral balancing dose exchanged between nutrition callers. */
export interface MineralBalancingDose {
  /** Extra mineral kg consumed overnight to work down the flag backlog. */
  readonly doseKg: number;
  /** Oldest deficiency flag the dose clears (null when nothing to clear). */
  readonly clearsFlag: string | null;
  readonly note: string;
}

/**
 * Balancing consumption behind the mineral readout: when the reserve covers
 * at least twice the daily need and a real deficiency flag is set, the herd
 * eats one extra daily need overnight and clears the oldest flag. Well-fed
 * herds work their flags down by themselves; short herds keep the flags and
 * the existing 'minerals low' warning.
 */
export function mineralBalancingDose(input: {
  readonly head: number;
  readonly minerals?: HerdMineralState;
}): MineralBalancingDose {
  const inventoryKg = input.minerals?.inventoryKg ?? 0;
  const dailyNeedKg = Math.max(0, input.head) * MINERAL_KG_PER_HEAD_DAY;
  const flags = (input.minerals?.deficiencyFlags ?? []).filter(
    (flag) => flag !== 'minerals low',
  );
  if (flags.length === 0 || dailyNeedKg <= 0 || inventoryKg < dailyNeedKg * 2) {
    return { doseKg: 0, clearsFlag: null, note: 'no balancing dose due' };
  }
  return {
    doseKg: Math.round(dailyNeedKg * 1000) / 1000,
    clearsFlag: flags[0] ?? null,
    note: `balancing dose clears ${flags[0] ?? 'nothing'}`,
  };
}

/** Structured mineral balance chart row exchanged between nutrition callers. */
export interface MineralBalanceReport {
  readonly inventoryKg: number;
  readonly dailyNeedKg: number;
  /** Whole days of cover the reserve holds at the daily need. */
  readonly daysOfCover: number;
  readonly deficient: boolean;
  readonly deficiencyFlags: readonly string[];
  readonly daysSinceSupplemented: number | null;
  readonly note: string;
}

/** Balance readout for charts: cover, flags and days since supplementation. */
export function mineralBalanceReport(
  herd: HerdState,
  clock: { yearIndex: number; day: number },
): MineralBalanceReport {
  const status = mineralStatus(herd, clock);
  const daysOfCover =
    status.dailyNeedKg > 0
      ? Math.floor(status.inventoryKg / status.dailyNeedKg)
      : Number.POSITIVE_INFINITY;
  return {
    inventoryKg: status.inventoryKg,
    dailyNeedKg: status.dailyNeedKg,
    daysOfCover: Number.isFinite(daysOfCover) ? daysOfCover : 9_999,
    deficient: status.deficient,
    deficiencyFlags: status.deficiencyFlags,
    daysSinceSupplemented: status.daysSinceSupplemented,
    note:
      status.deficient || status.inventoryKg < status.dailyNeedKg
        ? 'mineral reserve short of the read-out need: supplement or balance down'
        : 'mineral reserve covers the read-out need',
  };
}

/** Species-neutral label for a newborn animal in colostrum readouts. */
export function colostrumYoungTerm(speciesId: string): string {
  if (speciesId === 'swine') return 'piglets';
  if (speciesId === 'sheep') return 'lambs';
  if (speciesId === 'beef_cow_calf' || speciesId === 'dairy_cow') {
    return 'calves';
  }
  return 'young';
}

/** Structured colostrum status exchanged between livestock nutrition callers. */
export interface ColostrumStatus {
  readonly windowOpen: boolean;
  readonly reserveL: number;
  /** Species-neutral fed count (alias of the legacy calvesFed field). */
  readonly youngFed: number;
  /** Species-neutral missed count (alias of the legacy calvesMissed field). */
  readonly youngMissed: number;
  /** Species term for the newborn stock, e.g. "piglets" for swine. */
  readonly youngTerm: string;
  readonly calvesFed: number;
  readonly calvesMissed: number;
  readonly newborns: number;
  readonly ageDays: number | null;
}

/** Colostrum status. */
export function colostrumStatus(
  herd: HerdState,
  clock: { yearIndex: number; day: number },
): ColostrumStatus {
  const colostrum = herd.colostrum;
  const ageDays =
    colostrum?.lastBirthYearIndex === undefined ||
    colostrum.lastBirthDay === undefined
      ? null
      : clockOrdinal(clock) -
        (colostrum.lastBirthYearIndex * 365 + colostrum.lastBirthDay);
  const newborns = Math.max(0, Math.floor(colostrum?.newborns ?? 0));
  const calvesFed = colostrum?.calvesFed ?? 0;
  const youngMissed = Math.max(
    colostrum?.calvesMissed ?? 0,
    Math.max(0, newborns - calvesFed),
  );
  return {
    // A birth stamped after the clock (rollback or a future year index) is
    // not a newborn window: negative ages stay closed. The window is the
    // published two days (birth day + day one), matching COLOSTRUM_WINDOW_DAYS.
    windowOpen:
      ageDays !== null && ageDays >= 0 && ageDays < COLOSTRUM_WINDOW_DAYS,
    reserveL: colostrum?.reserveL ?? 0,
    youngFed: calvesFed,
    youngMissed,
    youngTerm: colostrumYoungTerm(herd.speciesId),
    calvesFed,
    // A window that lapses unfed never writes a miss counter, so derive the
    // unfed newborns into the readout; explicit partial-feed misses still show.
    calvesMissed: youngMissed,
    newborns,
    ageDays,
  };
}

export function colostrumMortalityInputs(
  herd: HerdState,
  clock: { yearIndex: number; day: number },
): { readonly neonatalCover: number; readonly newbornShare: number } {
  const status = colostrumStatus(herd, clock);
  if (!status.windowOpen || status.newborns <= 0) {
    return { neonatalCover: 1, newbornShare: 0 };
  }
  return {
    neonatalCover: Math.max(0, Math.min(1, status.calvesFed / status.newborns)),
    newbornShare: Math.max(
      0,
      Math.min(1, status.newborns / Math.max(1, herd.head)),
    ),
  };
}

/** Clears stale newborn coverage when the herd's birth year rolls over. */
export function resetColostrumForYear(
  colostrum: HerdColostrumState | undefined,
  clock: { yearIndex: number; day: number },
): HerdColostrumState {
  const prior = colostrum ?? {};
  const birthYear = prior.lastBirthYearIndex;
  const rolledOver = birthYear !== undefined && birthYear < clock.yearIndex;
  if (!rolledOver) return { ...prior };
  return {
    ...prior,
    newborns: 0,
    calvesFed: 0,
    calvesMissed: 0,
  };
}

/** Record herd birth. */
export function recordHerdBirth(
  herd: HerdState,
  clock: SimClock,
  reserveL?: number,
): HerdState {
  const reset = resetColostrumForYear(herd.colostrum, clock);
  const prior = herd.colostrum ?? {};
  const litres = Math.max(0, reserveL ?? 0);
  const sameBirth =
    prior.lastBirthYearIndex === clock.yearIndex &&
    prior.lastBirthDay === clock.day;
  const colostrum: HerdColostrumState = {
    ...reset,
    reserveL: (reset.reserveL ?? 0) + litres,
    lastBirthYearIndex: clock.yearIndex,
    lastBirthDay: clock.day,
    newborns:
      (reset.newborns ?? 0) +
      (sameBirth ? 0 : Math.round(litres / COLOSTRUM_LITRES_PER_CALF)),
  };
  return { ...herd, colostrum };
}

/** Give colostrum. */
export function giveColostrum(
  herd: HerdState,
  input: {
    readonly litres?: number;
    readonly calves?: number;
    readonly litresPerCalf?: number;
  },
  clock: SimClock,
): {
  readonly herd: HerdState;
  readonly fedCalves: number;
  readonly missedCalves: number;
  readonly litresUsed: number;
  readonly allowed: boolean;
  readonly reason: string;
} {
  const status = colostrumStatus(herd, clock);
  if (!status.windowOpen) {
    return {
      herd,
      fedCalves: 0,
      missedCalves: 0,
      litresUsed: 0,
      allowed: false,
      reason: 'no birth inside the colostrum window',
    };
  }
  const requestedCalves = Math.max(1, Math.floor(input.calves ?? 1));
  const calves =
    status.newborns > 0
      ? Math.min(requestedCalves, status.newborns)
      : requestedCalves;
  const litresPerCalf = Math.max(
    0.1,
    input.litresPerCalf ?? COLOSTRUM_LITRES_PER_CALF,
  );
  const available = status.reserveL;
  const requested = input.litres;
  const capacityCalves =
    requested === undefined
      ? Math.floor(available / litresPerCalf)
      : Math.floor(Math.min(available, Math.max(0, requested)) / litresPerCalf);
  const fedCalves = Math.min(calves, Math.max(0, capacityCalves));
  const missedCalves = calves - fedCalves;
  const litresUsed = Math.min(available, fedCalves * litresPerCalf);
  const prior = herd.colostrum ?? {};
  const colostrum: HerdColostrumState = {
    ...prior,
    reserveL: Math.max(0, available - litresUsed),
    calvesFed: (prior.calvesFed ?? 0) + fedCalves,
    calvesMissed: (prior.calvesMissed ?? 0) + missedCalves,
    ...(fedCalves > 0
      ? { lastFedYearIndex: clock.yearIndex, lastFedDay: clock.day }
      : {}),
  };
  return {
    herd: { ...herd, colostrum },
    fedCalves,
    missedCalves,
    litresUsed: Math.round(litresUsed * 100) / 100,
    allowed: true,
    reason:
      fedCalves === calves
        ? 'colostrum fed within the newborn window'
        : fedCalves === 0
          ? 'no colostrum reserve available'
          : 'partial colostrum feeding; some calves missed',
  };
}

/** Structured copper poisoning assessment exchanged between livestock nutrition callers. */
export interface CopperPoisoningAssessment {
  /** True only for sheep dosed from the cattle (copper) mineral bag. */
  readonly poisoned: boolean;
  readonly doseMgPerHead: number;
  /** 0..1 dose severity (1 at or above COPPER_TOXIC_MG_PER_HEAD). */
  readonly severity: number;
  /** Immediate herd health-point hit (beats the old flat refusal dock). */
  readonly healthPenalty: number;
  readonly deathsHead: number;
  /** Dosed per-head records seeded straight to infected (rest exposed). */
  readonly infectedHead: number;
  readonly withdrawalDays: number;
  readonly withdrawalTicks: number;
  readonly vetCostCents: number;
  readonly outcomeTag: typeof COPPER_OUTCOME_TAG;
  readonly warning: string;
}

/**
 * Dose-dependent copper assessment for the minerals path (pure): only sheep on
 * cattle `mineral-mix` poisons; the feed-hazard path is untouched by design.
 */
export function assessCopperPoisoning(input: {
  readonly speciesId: string;
  readonly productId: string;
  readonly quantityKg: number;
  readonly head: number;
}): CopperPoisoningAssessment {
  const clean: CopperPoisoningAssessment = {
    poisoned: false,
    doseMgPerHead: 0,
    severity: 0,
    healthPenalty: 0,
    deathsHead: 0,
    infectedHead: 0,
    withdrawalDays: 0,
    withdrawalTicks: 0,
    vetCostCents: 0,
    outcomeTag: COPPER_OUTCOME_TAG,
    warning: '',
  };
  const tolerance = copperSpeciesTolerance(input.speciesId);
  if (!tolerance.sensitive) return clean;
  const species = tolerance.speciesId;
  const profile = feedCompositionProfile(input.productId);
  if (
    profile === undefined ||
    profile.hazard?.code !== 'COPPER_TOXICITY' ||
    !(profile.copperMgPerKg > 0) ||
    profile.speciesScope.includes(species)
  ) {
    return clean;
  }
  const head = Math.max(0, Math.floor(input.head));
  if (
    head <= 0 ||
    !Number.isFinite(input.quantityKg) ||
    input.quantityKg <= 0
  ) {
    return {
      ...clean,
      poisoned: true,
      warning:
        'cattle mineral fed to sheep: copper toxicity; use a copper-free sheep mineral',
    };
  }
  const doseMgPerHead =
    Math.round(((input.quantityKg * profile.copperMgPerKg) / head) * 100) / 100;
  const severity =
    Math.round(
      Math.min(1, Math.max(0, doseMgPerHead / COPPER_TOXIC_MG_PER_HEAD)) * 100,
    ) / 100;
  const deathsHead = Math.floor(
    head * severity * COPPER_POISONING_MORTALITY_SHARE,
  );
  return {
    poisoned: true,
    doseMgPerHead,
    severity,
    healthPenalty:
      Math.round(
        (COPPER_POISONING_HEALTH_BASE +
          COPPER_POISONING_HEALTH_SPAN * severity) *
          10,
      ) / 10,
    deathsHead,
    infectedHead: Math.round(
      Math.min(head, COPPER_DOSING_PER_HEAD_CAP) *
        severity *
        COPPER_POISONING_INFECTED_SHARE,
    ),
    withdrawalDays: COPPER_TOXICITY_WITHDRAWAL_DAYS,
    withdrawalTicks: COPPER_TOXICITY_WITHDRAWAL_DAYS * 4,
    vetCostCents:
      COPPER_POISONING_VET_BASE_CENTS +
      COPPER_POISONING_VET_PER_HEAD_CENTS * head,
    outcomeTag: COPPER_OUTCOME_TAG,
    warning:
      'cattle mineral fed to sheep: copper toxicity; use a copper-free sheep mineral',
  };
}

export const COPPER_RISK_BANDS = [
  'none',
  'low',
  'moderate',
  'high',
  'severe',
] as const;

export type CopperRiskBand = (typeof COPPER_RISK_BANDS)[number];

export const COPPER_RISK_BAND_THRESHOLDS = {
  low: 0.25,
  moderate: 0.5,
  high: 0.75,
} as const;

export interface CopperRiskAssessment {
  readonly band: CopperRiskBand;
  readonly severity: number;
  readonly doseMgPerHead: number;
  readonly poisoned: boolean;
  readonly recommendedProductId: string | null;
  readonly provisional: true;
  readonly note: string;
}

function copperRiskBandFor(
  assessment: CopperPoisoningAssessment,
): CopperRiskBand {
  if (!assessment.poisoned || assessment.doseMgPerHead <= 0) return 'none';
  if (assessment.severity < COPPER_RISK_BAND_THRESHOLDS.low) return 'low';
  if (assessment.severity < COPPER_RISK_BAND_THRESHOLDS.moderate) {
    return 'moderate';
  }
  if (assessment.severity < COPPER_RISK_BAND_THRESHOLDS.high) return 'high';
  return 'severe';
}

export function assessCopperRisk(input: {
  readonly speciesId: string;
  readonly productId: string;
  readonly quantityKg: number;
  readonly head: number;
}): CopperRiskAssessment {
  const poisoning = assessCopperPoisoning(input);
  const band = copperRiskBandFor(poisoning);
  // Same normalized species the poisoning assessment uses: a sheep alias
  // must receive the copper-free product recommendation, not a null.
  const sheepMismatch =
    normalizeLivestockSpeciesId(input.speciesId) === 'sheep' &&
    input.productId === 'mineral-mix';
  return {
    band,
    severity: poisoning.severity,
    doseMgPerHead: poisoning.doseMgPerHead,
    poisoned: poisoning.poisoned,
    recommendedProductId: sheepMismatch ? 'sheep-mineral' : null,
    provisional: true,
    note: poisoning.poisoned
      ? poisoning.warning
      : 'no copper risk for this species and product pair',
  };
}

/** Day-ordinal withdrawal horizon for per-head copper stamps. */
export function copperWithdrawalUntilDay(input: {
  readonly yearIndex: number;
  readonly day: number;
  readonly withdrawalDays?: number;
}): { readonly yearIndex: number; readonly day: number } {
  const days = Math.max(
    0,
    Math.floor(input.withdrawalDays ?? COPPER_TOXICITY_WITHDRAWAL_DAYS),
  );
  const ordinal = input.yearIndex * 365 + (input.day - 1) + days;
  return {
    yearIndex: Math.floor(ordinal / 365),
    day: (ordinal % 365) + 1,
  };
}

/**
 * Explicit disclosure for a copper dose whose flock exceeds the per-head
 * attribution cap. Individual copper state above the cap is not reconstructable
 * from retained stamps, so the whole dosed flock shares one bounded group
 * withdrawal and a caller must not read capped attribution as precise.
 */
export interface CopperAttributionDisclosure {
  /** Per-head stamp cap for one dose (`COPPER_DOSING_PER_HEAD_CAP`). */
  readonly capHead: number;
  /** Head above the cap whose individual copper state is unavailable. */
  readonly affectedHead: number;
  /** Total dosed flock head. */
  readonly flockHead: number;
  /** Bounded withdrawal applied at group level (days, clamped). */
  readonly groupWithdrawalDays: number;
}

/** Structured copper poisoning outcome exchanged between livestock nutrition callers. */
export interface CopperPoisoningOutcome {
  readonly herd: HerdState;
  /** Head stamped per-head (capped at COPPER_DOSING_PER_HEAD_CAP). */
  readonly dosedHead: number;
  /** True when the flock exceeded the per-head cap (group fallback). */
  readonly capped: boolean;
  /** Explicit state-derived attribution cap flag consumed by the sale gate. */
  readonly attributionCapped?: boolean;
  /**
   * Present when the flock exceeds the cap: discloses the bound, the affected
   * head count and the bounded group withdrawal so capped attribution cannot
   * be read as precise per-ewe state.
   */
  readonly attributionDisclosure?: CopperAttributionDisclosure;
  readonly deathsHead: number;
  /** Group treatment record; present only without individuals. */
  readonly treatment?: TreatmentRecord;
}

function copperAttributionDisclosure(
  flockHead: number,
  withdrawalDays: number,
): CopperAttributionDisclosure | undefined {
  const head = Math.max(0, Math.floor(flockHead));
  const capHead = COPPER_DOSING_PER_HEAD_CAP;
  const affectedHead = Math.max(0, head - Math.min(head, capHead));
  if (affectedHead <= 0) return undefined;
  const days = Number.isFinite(withdrawalDays)
    ? withdrawalDays
    : COPPER_TOXICITY_WITHDRAWAL_DAYS;
  return {
    capHead,
    affectedHead,
    flockHead: head,
    groupWithdrawalDays: Math.max(
      0,
      Math.min(COPPER_TOXICITY_WITHDRAWAL_DAYS, Math.floor(days)),
    ),
  };
}

/**
 * Applies a copper-poisoning assessment to a herd (minerals path only): per-head SEIR
 * records with withdrawal when individuals are named, herd-level decay otherwise.
 */
export function applyCopperPoisoning(
  herd: HerdState,
  assessment: CopperPoisoningAssessment,
  clock: { yearIndex: number; day: number },
  currentTick: number,
  quantityKg: number,
): CopperPoisoningOutcome {
  if (!assessment.poisoned)
    return { herd, dosedHead: 0, capped: false, deathsHead: 0 };
  const head = Math.max(0, Math.floor(herd.head));
  const attributionDisclosure = copperAttributionDisclosure(
    head,
    assessment.withdrawalDays,
  );
  const healthPct = Math.max(
    0,
    Math.round(((herd.healthPct ?? 100) - assessment.healthPenalty) * 10) / 10,
  );
  const individuals = herd.individuals ?? [];
  const priorTreatments = herd.treatments ?? [];
  const startedTick = Math.max(0, Math.floor(currentTick));
  const productId = `${COPPER_DISEASE_ID}:${assessment.severity}:${quantityKg}kg:sheep-mismatch`;
  // Two doses at the same tick and quantity must not collide on one id.
  const uniqueSuffix = (() => {
    const base = `copper-${quantityKg}kg`;
    const ids = new Set(priorTreatments.map((record) => record.id));
    let suffix = base;
    let attempt = 1;
    while (ids.has(`TRT-${herd.id}-${startedTick}-${suffix}`)) {
      attempt += 1;
      suffix = `${base}-${attempt}`;
    }
    return suffix;
  })();
  if (individuals.length === 0) {
    const deaths = Math.min(head, Math.max(0, assessment.deathsHead));
    const remainingHead = head - deaths;
    const valueCents =
      head <= 0
        ? herd.valueCents
        : Math.max(
            0,
            Math.round(((herd.valueCents ?? 0) * remainingHead) / head),
          );
    const treatment = recordTreatment(
      herd.id,
      productId,
      startedTick,
      assessment.withdrawalTicks,
      undefined,
      uniqueSuffix,
    );
    return {
      herd: {
        ...herd,
        head: remainingHead,
        healthPct,
        valueCents,
        treatments: [...priorTreatments, treatment],
        ...(head > COPPER_DOSING_PER_HEAD_CAP
          ? { copperAttributionCapped: true as const }
          : {}),
      },
      dosedHead: 0,
      capped: head > COPPER_DOSING_PER_HEAD_CAP,
      attributionCapped: head > COPPER_DOSING_PER_HEAD_CAP,
      ...(attributionDisclosure === undefined ? {} : { attributionDisclosure }),
      deathsHead: deaths,
      treatment,
    };
  }
  const sorted = [...individuals].sort((firstAnimal, secondAnimal) =>
    compareCodeUnits(firstAnimal.id, secondAnimal.id),
  );
  const markCount = Math.min(sorted.length, COPPER_DOSING_PER_HEAD_CAP);
  const until = copperWithdrawalUntilDay({
    yearIndex: clock.yearIndex,
    day: clock.day,
    withdrawalDays: assessment.withdrawalDays,
  });
  const infectedCount = Math.min(
    markCount,
    Math.max(0, assessment.infectedHead),
  );
  // Only marked animals can die: the aggregate head must reconcile with the
  // individual rows after a capped dose even when the flock-wide mortality
  // estimate exceeds the attribution cap.
  const deadCount = Math.min(markCount, Math.max(0, assessment.deathsHead));
  const marked = new Set(sorted.slice(0, markCount).map((animal) => animal.id));
  const infected = new Set(
    sorted.slice(0, infectedCount).map((animal) => animal.id),
  );
  const dead = new Set(
    sorted
      .filter((animal) => marked.has(animal.id))
      .filter(
        (animal) => animal.status === 'active' || animal.status === undefined,
      )
      .slice(0, deadCount)
      .map((animal) => animal.id),
  );
  const stamped = sorted.map((animal) => {
    if (!marked.has(animal.id)) return animal;
    // Dead animals stay unstamped: the head loss already books them, and
    // stamped corpses would skew the consumed sale gate's all-vs-mixed
    // withdrawal counts.
    if (dead.has(animal.id)) {
      return {
        ...animal,
        healthStatus: 'dead' as const,
        status: 'dead' as const,
      };
    }
    return {
      ...animal,
      diseaseId: COPPER_DISEASE_ID,
      withdrawalUntilYearIndex: until.yearIndex,
      withdrawalUntilDay: until.day,
      withdrawalUntilTick: currentTick + assessment.withdrawalTicks,
      healthStatus: (infected.has(animal.id) ? 'infected' : 'exposed') as
        | 'infected'
        | 'exposed',
    };
  });
  const deaths = dead.size;
  const remainingHead = Math.max(0, head - deaths);
  const valueCents =
    head <= 0
      ? herd.valueCents
      : Math.max(
          0,
          Math.round(((herd.valueCents ?? 0) * remainingHead) / head),
        );
  const capped = sorted.length > COPPER_DOSING_PER_HEAD_CAP;
  // Uncapped attribution shares one state-backed herd withdrawal so a caller
  // cannot select an uncapped animal and sell it during the bounded clock.
  const groupTreatment = capped
    ? recordTreatment(
        herd.id,
        productId,
        startedTick,
        assessment.withdrawalTicks,
        undefined,
        uniqueSuffix,
      )
    : undefined;
  return {
    herd: {
      ...herd,
      head: remainingHead,
      healthPct,
      valueCents,
      individuals: stamped,
      ...(groupTreatment === undefined
        ? {}
        : { treatments: [...priorTreatments, groupTreatment] }),
      ...(capped ? { copperAttributionCapped: true as const } : {}),
    },
    dosedHead: markCount,
    capped,
    attributionCapped: capped,
    ...(attributionDisclosure === undefined ? {} : { attributionDisclosure }),
    deathsHead: deaths,
    ...(groupTreatment === undefined ? {} : { treatment: groupTreatment }),
  };
}

/**
 * Stable dedupe key for a nightly copper dose: the inventory lot that supplied
 * the mineral and the crop-year day it was dosed. Purpose: the same persisted
 * dose must settle at most once even when a day is advanced in more than one
 * phase. Owner: nutrition; Sync: the key is derived only from persisted state.
 */
export function copperDoseStampKey(
  lotId: string,
  yearIndex: number,
  day: number,
): string {
  return `${lotId}:${yearIndex}-${day}`;
}

/**
 * Nightly copper-dose resolution from persisted state, shared by the minerals
 * handler and the livestock tick so feed-hazard and dose assessment agree. A
 * dose exists only for a sheep herd whose active feed lot names a `mineral-mix`
 * lot AND carries a persisted supplemented quantity on `herd.minerals`; no
 * caller argument can invent a dose, and it is stamped once per (lot id, year/day).
 */
export function applyNightlyCopperDose(input: {
  readonly herd: HerdState;
  readonly inventory: readonly InventoryLotState[];
  readonly clock: { readonly yearIndex: number; readonly day: number };
  readonly currentTick: number;
}): {
  readonly herd: HerdState;
  readonly applied: boolean;
  /** Veterinary bill owed by this dose; settled once per stamp key. */
  readonly vetCostCents: number;
  /** Stamp key of the dose that settled, for idempotent ledger posting. */
  readonly doseKey?: string;
} {
  const { herd, inventory, clock, currentTick } = input;
  const species = normalizeLivestockSpeciesId(herd.speciesId);
  if (species !== 'sheep') return { herd, applied: false };
  const lotId = herd.feedLot?.feedLotId ?? herd.feedQuality?.sourceId;
  if (lotId === undefined) return { herd, applied: false };
  const lot = inventory.find((candidate) => candidate.id === lotId);
  const profile =
    lot === undefined ? undefined : feedCompositionProfile(lot.productId);
  if (
    lot === undefined ||
    lot.unit !== 'kg' ||
    profile === undefined ||
    profile.hazard?.code !== 'COPPER_TOXICITY' ||
    !(profile.copperMgPerKg > 0) ||
    profile.speciesScope.includes(species)
  ) {
    return { herd, applied: false, vetCostCents: 0 };
  }
  const quantityKg = herd.minerals?.inventoryKg ?? 0;
  if (!(quantityKg > 0)) return { herd, applied: false };
  // A dose settles only for the persisted supplement event it came from: one
  // stamp per (lot, supplement year/day), never once per clock day while the
  // same stock sits in the shed.
  const supplementYearIndex = herd.minerals?.lastSupplementedYearIndex;
  const supplementDay = herd.minerals?.lastSupplementedDay;
  if (supplementYearIndex === undefined || supplementDay === undefined) {
    return { herd, applied: false, vetCostCents: 0 };
  }
  const key = copperDoseStampKey(lotId, supplementYearIndex, supplementDay);
  if ((herd.copperDoseStamps ?? []).includes(key)) {
    return { herd, applied: false, vetCostCents: 0 };
  }
  const assessment = assessCopperPoisoning({
    speciesId: herd.speciesId,
    productId: lot.productId,
    quantityKg,
    head: herd.head,
  });
  if (!assessment.poisoned) return { herd, applied: false };
  const dosed = applyCopperPoisoning(
    herd,
    assessment,
    clock,
    currentTick,
    quantityKg,
  );
  const nightlyDoseKg = Math.min(
    quantityKg,
    Math.max(0, herd.head) * MINERAL_KG_PER_HEAD_DAY,
  );
  const dosedMinerals =
    dosed.herd.minerals === undefined
      ? undefined
      : {
          ...dosed.herd.minerals,
          inventoryKg: Math.max(
            0,
            (dosed.herd.minerals.inventoryKg ?? 0) - nightlyDoseKg,
          ),
        };
  return {
    herd: {
      ...dosed.herd,
      ...(dosedMinerals === undefined ? {} : { minerals: dosedMinerals }),
      copperDoseStamps: [...(herd.copperDoseStamps ?? []), key].slice(
        -MAX_COPPER_DOSE_STAMPS,
      ),
    },
    applied: true,
    vetCostCents: assessment.vetCostCents,
    doseKey: key,
  };
}

/** Posts bedding consumption: inventory credit against the bedding expense debit. */
export function postBedding(
  ledger: LedgerState,
  clock: Parameters<typeof postLedgerEntry>[1],
  valueCents: number,
): LedgerState {
  return postLedgerEntry(ledger, clock, 'Coop bedding', [
    { accountId: 'bedding', direction: 'debit', amountCents: valueCents },
    { accountId: 'inventory', direction: 'credit', amountCents: valueCents },
  ]);
}

/** Consumes one stored-forage product (hay/silage) from inventory lots, FIFO. */
export function consumeStoredForage(
  inventory: readonly InventoryLotState[],
  productId: string,
  wantKg: number,
): {
  readonly inventory: readonly InventoryLotState[];
  readonly takenKg: number;
  readonly takenCents: number;
} {
  let remaining = Math.max(0, Math.ceil(wantKg - 1e-9));
  let takenKg = 0;
  let takenCents = 0;
  const next = inventory.map((lot) => {
    if (
      lot.productId !== productId ||
      lot.unit !== 'kg' ||
      remaining <= 1e-9 ||
      lot.quantity <= 1e-9
    ) {
      return lot;
    }
    const take = Math.min(lot.quantity, remaining);
    remaining -= take;
    takenKg += take;
    const valueTaken =
      lot.quantity <= take + 1e-9
        ? lot.valueCents
        : Math.round((lot.valueCents * take) / lot.quantity);
    takenCents += valueTaken;
    return {
      ...lot,
      quantity: lot.quantity - take,
      valueCents: lot.valueCents - valueTaken,
    };
  });
  return { inventory: takenKg > 0 ? next : inventory, takenKg, takenCents };
}

/**
 * Draft completeness notice from a winter top-up against the herd's persisted
 * feed-lot components. Owner: nutrition; the caller stamps id/clock on it.
 */
export interface WinterRationIncompleteNotice {
  readonly code: 'RATION_INCOMPLETE';
  readonly message: string;
  readonly missing: readonly string[];
}

/**
 * Winter reserve top-up: moves the hay/silage shortfall from stored forage into
 * the feed reserve (no ledger posting; feed expense books at consumption) and
 * reports any incomplete ration.
 */
export function topUpWinterReserve(
  inventory: readonly InventoryLotState[],
  shortfallKg: number,
  hayKgPerHead: number,
  silageKgPerHead: number,
  feedLotComponents?: readonly string[],
  speciesId = 'beef_cow_calf',
): {
  readonly inventory: readonly InventoryLotState[];
  readonly topUpKg: number;
  readonly topUpCents: number;
  readonly rationIncomplete?: WinterRationIncompleteNotice;
} {
  const totalPerHead = hayKgPerHead + silageKgPerHead;
  if (!(shortfallKg > 1e-9) || !(totalPerHead > 0)) {
    return { inventory, topUpKg: 0, topUpCents: 0 };
  }
  const hayWant = (shortfallKg * hayKgPerHead) / totalPerHead;
  const silageWant = shortfallKg - hayWant;
  const hay = consumeStoredForage(inventory, 'hay', hayWant);
  const silage = consumeStoredForage(hay.inventory, 'silage', silageWant);
  const topUpKg = hay.takenKg + silage.takenKg;
  const ration =
    topUpKg > 0 && feedLotComponents !== undefined
      ? evaluateRation(speciesId, feedLotComponents)
      : undefined;
  return {
    inventory: silage.inventory,
    topUpKg,
    topUpCents: hay.takenCents + silage.takenCents,
    ...(ration !== undefined && !ration.complete
      ? {
          rationIncomplete: {
            code: 'RATION_INCOMPLETE' as const,
            message: `winter ration missing ${ration.missing.join(', ')}`,
            missing: ration.missing,
          },
        }
      : {}),
  };
}
