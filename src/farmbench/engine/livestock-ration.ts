/**
 * Species ration discipline: complete multi-input rations, broiler phase changes,
 * dairy TMR completeness, feed hazards, acidosis, species cross-use, water sizing
 * and thermal micro-environments. All helpers are pure and catalog-free, referencing
 * shipped feed SKUs only.
 */
import {
  baseLivestockSpeciesId,
  normalizeLivestockSpeciesId,
} from './calibrated-livestock.ts';
import {
  HEAT_BANDS,
  HEAT_REFERENCE_HUMIDITY_PCT,
  SHEAR_HEAT_RECOVERY_SHARE,
} from './livestock-constants.ts';
import { FEEDLOT_PLACEMENT_AGE_DAYS } from './livestock-growth.ts';
import {
  publishedCoverDays,
  reserveQualityReport,
} from './livestock-reserves.ts';
import type { FarmState } from './state/types.ts';

/** Product IDs every species ration is composed from (all shipped SKUs). */
export const RATION_PRODUCTS = [
  'layer-ration',
  'cattle-grain',
  'soy-meal',
  'fodder-roots',
  'mineral-mix',
  'sheep-mineral',
  'tmr-ration',
  'hay',
  'silage',
  'broiler-starter',
  'broiler-grower',
  'broiler-finisher',
] as const;

/** Named ration product variant used across livestock ration. */
export type RationProduct = (typeof RATION_PRODUCTS)[number];

/** One named ration: the components that must ALL be present each tick. */
export interface SpeciesRation {
  readonly speciesId: string;
  /** Components that together form a complete ration. */
  readonly required: readonly RationProduct[];
  /** Cheaper substitutes that keep animals alive at reduced output. */
  readonly substitutes?: readonly RationProduct[];
  /** SKUs that are never valid feed for this species. */
  readonly forbidden?: readonly RationProduct[];
}

// @lat: [[livestock-systems#Livestock systems#Nutrition and growth]]
/**
 * Documented complete rations per species. Swine need base grain + protein
 * + roots + mineral (the "forgot soy" trap); dairy needs a TMR (mixed
 * ration or all four components); ruminants need forage plus mineral;
 * layers need pellets; broilers need the phased starter/grower/finisher
 * programme (single-phase or layer-ration feeding is substitute-only).
 */
export const SPECIES_RATIONS: Readonly<Record<string, SpeciesRation>> = {
  layer: {
    speciesId: 'layer',
    required: ['layer-ration'],
    substitutes: ['cattle-grain'],
  },
  broiler: {
    speciesId: 'broiler',
    required: ['broiler-starter', 'broiler-grower', 'broiler-finisher'],
    substitutes: ['cattle-grain', 'soy-meal', 'layer-ration'],
  },
  beef_cow_calf: {
    speciesId: 'beef_cow_calf',
    required: ['hay', 'mineral-mix'],
    substitutes: ['silage', 'cattle-grain'],
  },
  feedlot: {
    speciesId: 'feedlot',
    required: ['cattle-grain', 'hay'],
    substitutes: ['silage'],
  },
  sheep: {
    speciesId: 'sheep',
    required: ['hay', 'sheep-mineral'],
    substitutes: ['silage', 'sheep-mineral'],
    forbidden: ['mineral-mix'],
  },
  swine: {
    speciesId: 'swine',
    required: ['cattle-grain', 'soy-meal', 'fodder-roots', 'mineral-mix'],
    substitutes: ['silage'],
  },
  dairy_cow: {
    speciesId: 'dairy_cow',
    required: ['tmr-ration'],
    substitutes: ['hay', 'silage', 'cattle-grain', 'mineral-mix'],
  },
};

/** Components that together count as a farm-mixed TMR for dairy. */
export const TMR_COMPONENTS: readonly RationProduct[] = [
  'hay',
  'silage',
  'cattle-grain',
  'mineral-mix',
];

/**
 * Broiler phase windows by age (days), the single operative boundary: the 21/42
 * day cut-offs are authoritative and older planning prose is stale.
 */
export const BROILER_PHASES = [
  { phase: 'starter' as const, untilDay: 21 },
  { phase: 'grower' as const, untilDay: 42 },
  { phase: 'finisher' as const, untilDay: 10_000 },
];

/** Expected broiler phase from age in days. */
export function broilerPhaseForAge(
  ageDays: number,
): 'starter' | 'grower' | 'finisher' {
  const safe = Number.isFinite(ageDays) ? Math.max(0, ageDays) : 0;
  for (const entry of BROILER_PHASES) {
    if (safe <= entry.untilDay) return entry.phase;
  }
  return 'finisher';
}

export function broilerPhaseReadout(ageDays: number): {
  readonly currentPhase: 'starter' | 'grower' | 'finisher';
  readonly daysToNextPhase: number | null;
} {
  const safe = Number.isFinite(ageDays) ? Math.max(0, ageDays) : 0;
  const current = BROILER_PHASES.find((entry) => safe <= entry.untilDay);
  if (current === undefined || current.phase === 'finisher') {
    return { currentPhase: 'finisher', daysToNextPhase: null };
  }
  return {
    currentPhase: current.phase,
    daysToNextPhase: Math.max(0, Math.round(current.untilDay - safe)),
  };
}

export function cattlePhaseForAgeDays(
  ageDays: number,
): 'starter' | 'grower' | 'finisher' {
  const safe = Number.isFinite(ageDays) ? Math.max(0, ageDays) : 0;
  if (safe <= 90) return 'starter';
  if (safe <= 365) return 'grower';
  return 'finisher';
}

/** Feedlot placement age (days from birth) shared with the buy handler. */
export { FEEDLOT_PLACEMENT_AGE_DAYS };

/**
 * Feedlot finishing phase windows measured in days on feed (post-placement),
 * so a 180-day finish traverses starter -> grower -> finisher. Age-from-birth
 * bands left a placed feeder (age 180) stuck in `grower` for the whole finish.
 */
export const FEEDLOT_PHASES = [
  { phase: 'starter' as const, untilDay: 60 },
  { phase: 'grower' as const, untilDay: 120 },
  { phase: 'finisher' as const, untilDay: 10_000 },
];

/** Expected feedlot phase from days on feed (post-placement). */
export function feedlotPhaseForDaysOnFeed(
  daysOnFeed: number,
): 'starter' | 'grower' | 'finisher' {
  const safe = Number.isFinite(daysOnFeed) ? Math.max(0, daysOnFeed) : 0;
  for (const entry of FEEDLOT_PHASES) {
    if (safe <= entry.untilDay) return entry.phase;
  }
  return 'finisher';
}

/**
 * Expected cattle feed phase from persisted age. Feedlot clocks from placement
 * (days on feed); other cattle use their age-from-birth bands.
 */
export function cattlePhaseForHerd(
  speciesId: string,
  daysSinceBirth: number | undefined,
): 'starter' | 'grower' | 'finisher' {
  const age = daysSinceBirth ?? 0;
  if (speciesId === 'feedlot') {
    return feedlotPhaseForDaysOnFeed(age - FEEDLOT_PLACEMENT_AGE_DAYS);
  }
  return cattlePhaseForAgeDays(age);
}

/**
 * Phase declaration actually credited for cattle: a feedlot pen with no
 * declared phase is still on the placement (starter) band, so omitting the
 * label cannot bypass the nightly phase discipline. Other cattle without a
 * declaration stay neutral.
 */
export function cattleDeclaredPhase(
  speciesId: string,
  declared: 'starter' | 'grower' | 'finisher' | undefined,
  expected: 'starter' | 'grower' | 'finisher',
): 'starter' | 'grower' | 'finisher' {
  if (declared !== undefined) return declared;
  return speciesId === 'feedlot' ? 'starter' : expected;
}

export function cattlePhaseGainFactor(
  phase: 'starter' | 'grower' | 'finisher' | undefined,
  expectedPhase: 'starter' | 'grower' | 'finisher',
): number {
  if (phase === undefined) return 1;
  const order = { starter: 0, grower: 1, finisher: 2 } as const;
  const gap = Math.abs(order[phase] - order[expectedPhase]);
  return gap === 0 ? 1 : gap === 1 ? 0.8 : 0.6;
}

export function homeGrownRationComponents(
  state: FarmState,
): readonly { readonly lotId: string; readonly productId: string }[] {
  return state.inventory
    .filter(
      (lot) =>
        lot.unit === 'kg' &&
        /^L-(FORAGE|PASTURE)-/.test(lot.id) &&
        isRationProduct(lot.productId),
    )
    .map((lot) => ({ lotId: lot.id, productId: lot.productId }));
}

/** True when a product SKU is part of any documented ration component set. */
export function isRationProduct(productId: string): productId is RationProduct {
  return (RATION_PRODUCTS as readonly string[]).includes(productId);
}

/** Structured ration completeness exchanged between livestock ration callers. */
export interface RationCompleteness {
  /** Share of required components present, 0..1. */
  readonly completeness: number;
  /** Required components with no fed evidence. */
  readonly missing: readonly string[];
  /** True when every required component (or a complete TMR) is present. */
  readonly complete: boolean;
  /** True when only cheap substitutes cover the ration. */
  readonly substituteOnly: boolean;
  /** Output multiplier applied through the existing FCR/TMR paths. */
  readonly outputMultiplier: number;
  /** Fed SKUs on this species' forbidden list (e.g. cattle mineral for sheep). */
  readonly forbidden?: readonly string[];
  /** Set when a forbidden component makes the ration non-complete. */
  readonly code?: string;
}

/**
 * Evaluates ration completeness from fed component ids: dairy is complete on TMR
 * alone or all four components, other species need each required line, and broilers
 * need only the phase-correct SKU. The persisted component list is authoritative.
 */
export function evaluateRation(
  speciesId: string,
  fedComponents: readonly string[],
  ageDays?: number,
  mixedComponents?: readonly string[],
): RationCompleteness {
  // Species aliases and role ids resolve to the published ration card through
  // the shared normaliser, so `dairy`/`swine_nursery` can never slip past the
  // card into the unknown-species branch and be handed a free complete ration.
  const canonicalSpeciesId = baseLivestockSpeciesId(speciesId);
  const ration = SPECIES_RATIONS[canonicalSpeciesId];
  if (ration === undefined) {
    return {
      completeness: 0,
      missing: [],
      complete: false,
      substituteOnly: false,
      outputMultiplier: 0.5,
      code: 'UNKNOWN_SPECIES',
    };
  }
  const fed = new Set(fedComponents.filter(isRationProduct));
  // Only the current phase is required for broilers; the other two SKUs are
  // deliberately absent from a phase-correct bin, not "missing" feed.
  const required: readonly RationProduct[] =
    canonicalSpeciesId === 'broiler' && ageDays !== undefined
      ? [`broiler-${broilerPhaseForAge(ageDays)}`]
      : ration.required;
  // A forbidden SKU is never a valid component even when every required line
  // is present: sheep fed cattle mineral-mix is not a complete ration. This
  // keeps the copper trap legible on the ration result itself, not only on the
  // separate feed-hazard helper.
  const forbidden = (ration.forbidden ?? []).filter((component) =>
    fed.has(component),
  );
  if (forbidden.length > 0) {
    const stillMissing = required.filter((component) => !fed.has(component));
    return {
      completeness:
        Math.round(
          ((required.length - stillMissing.length) / required.length) * 100,
        ) / 100,
      missing: stillMissing,
      complete: false,
      substituteOnly: false,
      outputMultiplier: 0.5,
      forbidden,
      code: 'FORBIDDEN_COMPONENT',
    };
  }
  if (canonicalSpeciesId === 'dairy_cow') {
    // A persisted mix composition is authoritative over the bare lot label:
    // a label-only TMR with no component evidence at all is a 0.75 substitute
    // until its components are recorded. A caller that declares the four TMR
    // components alongside the label is scored on that declared set instead.
    const hasDeclaredComponent = TMR_COMPONENTS.some((component) =>
      fed.has(component),
    );
    if (
      fed.has('tmr-ration') &&
      mixedComponents === undefined &&
      !hasDeclaredComponent
    ) {
      return {
        completeness: 0,
        missing: [...TMR_COMPONENTS],
        complete: false,
        substituteOnly: true,
        outputMultiplier: 0.75,
        code: 'RATION_INCOMPLETE',
      };
    }
    // The bare `tmr-ration` label never masks a declared component set: when
    // no persisted mix exists, completeness is scored on the declared lines.
    const effective =
      mixedComponents !== undefined
        ? new Set(mixedComponents.filter(isRationProduct))
        : new Set([...fed].filter((component) => component !== 'tmr-ration'));
    if (effective.has('tmr-ration')) {
      return {
        completeness: 1,
        missing: [],
        complete: true,
        substituteOnly: false,
        outputMultiplier: 1,
      };
    }
    const missing = TMR_COMPONENTS.filter(
      (component) => !effective.has(component),
    );
    const completeness =
      (TMR_COMPONENTS.length - missing.length) / TMR_COMPONENTS.length;
    const substituteOnly =
      missing.length > 0 &&
      TMR_COMPONENTS.some((component) => effective.has(component));
    return {
      completeness: Math.round(completeness * 100) / 100,
      missing,
      complete: missing.length === 0,
      substituteOnly,
      outputMultiplier: missing.length === 0 ? 1 : substituteOnly ? 0.75 : 0.5,
    };
  }
  const missing = required.filter((component) => !fed.has(component));
  const completeness = (required.length - missing.length) / required.length;
  const substituteOnly =
    missing.length > 0 &&
    (ration.substitutes ?? []).some((component) => fed.has(component));
  return {
    completeness: Math.round(completeness * 100) / 100,
    missing,
    complete: missing.length === 0,
    substituteOnly,
    outputMultiplier: missing.length === 0 ? 1 : substituteOnly ? 0.7 : 0.45,
  };
}

/**
 * The persisted ration output multiplier for a herd's last fill, read from the
 * `feedLot` seam through the same `evaluateRation` card the nightly pass uses.
 * Returns undefined when no ration has been recorded, so callers that have no
 * persisted state stay bit-identical to the legacy path.
 */
export function persistedRationOutputMultiplier(
  speciesId: string,
  feedLot:
    | {
        readonly components?: readonly string[];
        readonly rationOutputDebitPct?: number;
      }
    | undefined,
  daysSinceBirth?: number,
): number | undefined {
  if (feedLot?.components === undefined) return undefined;
  const completeness = evaluateRation(
    speciesId,
    feedLot.components,
    daysSinceBirth,
  );
  const debit = Math.min(1, Math.max(0, feedLot.rationOutputDebitPct ?? 0));
  return completeness.outputMultiplier * (1 - debit);
}

/**
 * True while the persisted 7-day TMR top-dress window is open (the same clock
 * comparison the milk-yield helper applies). Absent state is inactive.
 */
export function tmrTopDressActive(
  herd: {
    readonly fedTMRUntilYear?: number;
    readonly fedTMRUntilDay?: number;
  },
  clock: { readonly yearIndex: number; readonly day: number },
): boolean {
  return (
    herd.fedTMRUntilYear !== undefined &&
    (herd.fedTMRUntilYear > clock.yearIndex ||
      (herd.fedTMRUntilYear === clock.yearIndex &&
        (herd.fedTMRUntilDay ?? 0) >= clock.day))
  );
}

/** Feed-hazard codes raised on the feed path. */
export const FEED_HAZARD_CODES = [
  'MYCOTOXIN_RISK',
  'ACIDOSIS_RISK',
  'COPPER_TOXICITY',
  'SPECIES_CROSS_USE',
] as const;

/** Named feed hazard code variant used across livestock ration. */
export type FeedHazardCode = (typeof FEED_HAZARD_CODES)[number];

/** Structured feed hazard assessment exchanged between livestock ration callers. */
export interface FeedHazardAssessment {
  readonly code: FeedHazardCode | null;
  /** Health-point hit applied at feed time (0 when clean). */
  readonly healthPenalty: number;
  /** Share of this lot's value that counts toward condition (mouldy lots). */
  readonly valueFactor: number;
  readonly note: string;
}

/** Catalog-backed composition and species scope for a feed SKU. */
export interface FeedCompositionProfile {
  readonly productId: RationProduct;
  readonly copperMgPerKg: number;
  readonly speciesScope: readonly string[];
  readonly hazard?: {
    readonly code: FeedHazardCode;
    readonly healthPenalty: number;
    readonly valueFactor: number;
    readonly note: string;
  };
}

export const FEED_COMPOSITION_CATALOG: Readonly<
  Record<string, FeedCompositionProfile>
> = {
  'mineral-mix': {
    productId: 'mineral-mix',
    copperMgPerKg: 160,
    speciesScope: ['beef_cow_calf', 'feedlot', 'dairy_cow', 'swine'],
    hazard: {
      code: 'COPPER_TOXICITY',
      healthPenalty: 12,
      valueFactor: 0.5,
      note: 'cattle mineral fed to sheep: copper toxicity',
    },
  },
  'sheep-mineral': {
    productId: 'sheep-mineral',
    copperMgPerKg: 0,
    speciesScope: ['sheep'],
  },
  hay: {
    productId: 'hay',
    copperMgPerKg: 5,
    speciesScope: [
      'layer',
      'broiler',
      'beef_cow_calf',
      'feedlot',
      'sheep',
      'swine',
      'dairy_cow',
    ],
  },
  silage: {
    productId: 'silage',
    copperMgPerKg: 7,
    speciesScope: [
      'layer',
      'broiler',
      'beef_cow_calf',
      'feedlot',
      'sheep',
      'swine',
      'dairy_cow',
    ],
  },
  'cattle-grain': {
    productId: 'cattle-grain',
    copperMgPerKg: 8,
    speciesScope: [
      'layer',
      'broiler',
      'beef_cow_calf',
      'feedlot',
      'swine',
      'dairy_cow',
    ],
    hazard: {
      code: 'SPECIES_CROSS_USE',
      healthPenalty: 1,
      valueFactor: 0.8,
      note: 'cattle-grain is not on the sheep ration card',
    },
  },
  'soy-meal': {
    productId: 'soy-meal',
    copperMgPerKg: 15,
    speciesScope: ['broiler', 'swine'],
    hazard: {
      code: 'SPECIES_CROSS_USE',
      healthPenalty: 1,
      valueFactor: 0.8,
      note: 'soy-meal is not on this species ration card',
    },
  },
  'fodder-roots': {
    productId: 'fodder-roots',
    copperMgPerKg: 5,
    speciesScope: ['swine'],
    hazard: {
      code: 'SPECIES_CROSS_USE',
      healthPenalty: 1,
      valueFactor: 0.8,
      note: 'fodder-roots are not on this species ration card',
    },
  },
  'layer-ration': {
    productId: 'layer-ration',
    copperMgPerKg: 8,
    speciesScope: ['layer', 'broiler'],
    hazard: {
      code: 'SPECIES_CROSS_USE',
      healthPenalty: 1,
      valueFactor: 0.8,
      note: 'layer-ration is not on this species ration card',
    },
  },
  'tmr-ration': {
    productId: 'tmr-ration',
    copperMgPerKg: 25,
    speciesScope: ['dairy_cow'],
    hazard: {
      code: 'SPECIES_CROSS_USE',
      healthPenalty: 1,
      valueFactor: 0.8,
      note: 'tmr-ration is not on this species ration card',
    },
  },
  'broiler-starter': {
    productId: 'broiler-starter',
    copperMgPerKg: 8,
    speciesScope: ['broiler'],
    hazard: {
      code: 'SPECIES_CROSS_USE',
      healthPenalty: 1,
      valueFactor: 0.8,
      note: 'broiler-starter is not on this species ration card',
    },
  },
  'broiler-grower': {
    productId: 'broiler-grower',
    copperMgPerKg: 8,
    speciesScope: ['broiler'],
    hazard: {
      code: 'SPECIES_CROSS_USE',
      healthPenalty: 1,
      valueFactor: 0.8,
      note: 'broiler-grower is not on this species ration card',
    },
  },
  'broiler-finisher': {
    productId: 'broiler-finisher',
    copperMgPerKg: 8,
    speciesScope: ['broiler'],
    hazard: {
      code: 'SPECIES_CROSS_USE',
      healthPenalty: 1,
      valueFactor: 0.8,
      note: 'broiler-finisher is not on this species ration card',
    },
  },
};

/**
 * Composition overrides published by the loaded product catalog. The literal
 * `FEED_COMPOSITION_CATALOG` remains the fallback so engine unit tests and any
 * caller without a catalog keep the pinned provisional numbers.
 */
const catalogFeedComposition: Record<string, FeedCompositionProfile> = {};

/** Shape of the catalog fields that set feed copper content and species scope. */
export interface CatalogFeedCompositionProduct {
  readonly id: string;
  readonly category: string;
  readonly copper_mg_per_kg?: number;
  readonly species_scope?: readonly string[];
}

/**
 * Registers the feed composition published in the loaded product catalog so
 * a catalog operator editing `copper_mg_per_kg` / `species_scope` changes the
 * engine copper authority. Feed rows without either field keep the literal.
 */
export function registerFeedCompositionFromCatalog(
  products: readonly CatalogFeedCompositionProduct[],
): void {
  for (const key of Object.keys(catalogFeedComposition)) {
    delete catalogFeedComposition[key];
  }
  for (const product of products) {
    if (product.category !== 'feed') continue;
    if (
      product.copper_mg_per_kg === undefined &&
      product.species_scope === undefined
    ) {
      continue;
    }
    const base = FEED_COMPOSITION_CATALOG[product.id];
    catalogFeedComposition[product.id] = {
      productId: product.id as RationProduct,
      copperMgPerKg: product.copper_mg_per_kg ?? base?.copperMgPerKg ?? 0,
      speciesScope: product.species_scope ?? base?.speciesScope ?? [],
      ...(base?.hazard === undefined ? {} : { hazard: base.hazard }),
    };
  }
}

/** Composition profile for a feed SKU: catalog override first, literal fallback. */
export function feedCompositionProfile(
  productId: string,
): FeedCompositionProfile | undefined {
  return (
    catalogFeedComposition[productId] ?? FEED_COMPOSITION_CATALOG[productId]
  );
}

/** Band feed-quality factors for a hazardous active lot. */
export const FEED_HAZARD_QUALITY_FACTOR = {
  high: 0.5,
  medium: 0.75,
} as const;

export function feedHazardFromCatalog(
  productId: string,
  speciesId: string,
): FeedHazardAssessment | null {
  const profile = feedCompositionProfile(productId);
  if (profile === undefined || profile.hazard === undefined) return null;
  const species = normalizeLivestockSpeciesId(speciesId);
  if (profile.speciesScope.includes(species)) return null;
  // Copper toxicity is a sheep-specific sensitivity: only a copper-bearing
  // mineral profile poisons, never a low-copper grain or forage SKU.
  if (
    profile.hazard.code === 'COPPER_TOXICITY' &&
    (species !== 'sheep' || !(profile.copperMgPerKg > 0))
  ) {
    return null;
  }
  return { ...profile.hazard };
}

/**
 * Assesses one feed lot before it lands in the bin. Moldy/sweepings-grade
 * feed carries mycotoxins (dumped-milk/abortion risk via the health hit);
 * cattle mineral for sheep is copper toxicity; abrupt ration changes without
 * a transition plan trigger acidosis/bloat; feeding another species' core
 * ration is downgraded rather than silently accepted.
 */
export function assessFeedHazard(input: {
  readonly speciesId: string;
  readonly productId: string;
  readonly moldRisk?: 'none' | 'suspect' | 'moldy';
  readonly abruptSwitch?: boolean;
}): FeedHazardAssessment {
  const mold = input.moldRisk ?? 'none';
  if (mold === 'moldy') {
    return {
      code: 'MYCOTOXIN_RISK',
      healthPenalty: 8,
      valueFactor: 0.4,
      note: 'moldy feed fed: mycotoxin load, health down and dairy milk dumped',
    };
  }
  if (mold === 'suspect') {
    return {
      code: 'MYCOTOXIN_RISK',
      healthPenalty: 2,
      valueFactor: 0.7,
      note: 'suspect feed fed at a discount: heating or sweepings grade',
    };
  }
  const catalogHazard = feedHazardFromCatalog(input.productId, input.speciesId);
  if (catalogHazard !== null) return catalogHazard;
  const ration = SPECIES_RATIONS[input.speciesId];
  if (ration?.forbidden?.includes(input.productId as RationProduct) === true) {
    return {
      code: 'COPPER_TOXICITY',
      healthPenalty: 12,
      valueFactor: 0.5,
      note: 'cattle mineral fed to sheep: copper toxicity',
    };
  }
  if (input.abruptSwitch === true) {
    return {
      code: 'ACIDOSIS_RISK',
      healthPenalty: 4,
      valueFactor: 0.85,
      note: 'abrupt ration switch with no transition: acidosis/bloat risk',
    };
  }
  if (
    ration !== undefined &&
    !ration.required.includes(input.productId as RationProduct) &&
    !(ration.substitutes ?? []).includes(input.productId as RationProduct)
  ) {
    return {
      code: 'SPECIES_CROSS_USE',
      healthPenalty: 1,
      valueFactor: 0.8,
      note: `${input.productId} is not on the ${input.speciesId} ration card`,
    };
  }
  return {
    code: null,
    healthPenalty: 0,
    valueFactor: 1,
    note: 'ration-card feed',
  };
}

/** Days a transitioned ration needs before the rumen adapts. */
export const RATION_TRANSITION_DAYS = 7;

/**
 * True when a feed moves the herd onto a different ration component set (or a
 * new ration id), derived only from the persisted feedLot. This is the single
 * authority for the acidosis switch stamp: the manual feed handler and the
 * automatic feeder both call it, so no caller argument can suppress the clock.
 */
export function rationChangedFromPersisted(
  prior:
    | { readonly components?: readonly string[]; readonly rationId?: string }
    | undefined,
  nextComponents: readonly string[],
  requestedRationId?: string,
): boolean {
  if (prior === undefined || prior.components === undefined) return false;
  if (
    requestedRationId !== undefined &&
    requestedRationId !== '' &&
    requestedRationId !== (prior.rationId ?? '')
  ) {
    return true;
  }
  return (
    nextComponents.some(
      (component) => !(prior.components ?? []).includes(component),
    ) ||
    (prior.components ?? []).some(
      (component) => !nextComponents.includes(component),
    )
  );
}

/**
 * Whether a stored ration change is still inside the acidosis window.
 * Recency is measured from the feedLot seam dates against a clock ordinal.
 */
export function rationSwitchPenalty(input: {
  readonly lastChangeOrdinal: number | null;
  readonly clockOrdinal: number;
}): {
  readonly active: boolean;
  readonly healthPenaltyPerDay: number;
  readonly gainMultiplier: number;
} {
  if (input.lastChangeOrdinal === null) {
    return { active: false, healthPenaltyPerDay: 0, gainMultiplier: 1 };
  }
  const elapsed = input.clockOrdinal - input.lastChangeOrdinal;
  if (elapsed < 0 || elapsed >= RATION_TRANSITION_DAYS) {
    return { active: false, healthPenaltyPerDay: 0, gainMultiplier: 1 };
  }
  return { active: true, healthPenaltyPerDay: 0.6, gainMultiplier: 0.9 };
}

/** Structured water sizing exchanged between livestock ration callers. */
export interface WaterSizing {
  /** Minimum drinker spaces so shy drinkers drink. */
  readonly requiredSpaces: number;
  /** Minimum flow (L/min) at peak demand. */
  readonly requiredFlowLpm: number;
  readonly adequate: boolean;
  readonly code: 'WATER_OK' | 'WATER_UNDERSIZED';
  readonly note: string;
}

/**
 * Trough/flow adequacy from headcount and the documented daily need.
 * One space per 10 head (dairy/beef) or per 20 head (sheep/swine/poultry),
 * plus 0.5 L/min flow per 10 head at peak.
 */
export function sizeWater(
  speciesId: string,
  head: number,
  troughSpaces: number,
  flowLpm: number,
): WaterSizing {
  const safeHead = Math.max(1, Math.floor(head));
  const perSpace =
    speciesId === 'dairy_cow' || speciesId === 'beef_cow_calf' ? 10 : 20;
  const requiredSpaces = Math.max(1, Math.ceil(safeHead / perSpace));
  const requiredFlowLpm = Math.round((safeHead / 10) * 0.5 * 10) / 10;
  const adequate = troughSpaces >= requiredSpaces && flowLpm >= requiredFlowLpm;
  return {
    requiredSpaces,
    requiredFlowLpm,
    adequate,
    code: adequate ? 'WATER_OK' : 'WATER_UNDERSIZED',
    note: adequate
      ? `${troughSpaces} spaces at ${flowLpm} L/min waters ${safeHead} head`
      : `needs ${requiredSpaces} spaces at ${requiredFlowLpm} L/min for ${safeHead} head; subordinates dehydrate`,
  };
}

/** Semen tiers with baseline conception (60-75% for quality AI). */
export const SEMEN_SKUS = ['bargain', 'standard', 'premium'] as const;

/** Named semen sku variant used across livestock ration. */
export type SemenSku = (typeof SEMEN_SKUS)[number];

/** Shared semen conception constant used across livestock ration calculations. */
export const SEMEN_CONCEPTION: Readonly<Record<SemenSku, number>> = {
  bargain: 0.45,
  standard: 0.68,
  premium: 0.75,
};

/** Heat-detection quality factors. */
export const HEAT_DETECTION: Readonly<Record<string, number>> = {
  observed: 1,
  synchronized: 1.05,
  none: 0.6,
};

/** AI service fees (cents) by semen tier. */
export const SEMEN_FEES_CENTS: Readonly<Record<SemenSku, number>> = {
  bargain: 1500,
  standard: 3500,
  premium: 6000,
};

// @lat: [[livestock-systems#Livestock systems#Advanced reproduction]]
/**
 * Conception probability for one AI service: semen SKU baseline scaled by
 * heat-detection quality and nitrogen-tank state. Dead tanks (0%) kill
 * straws; neglected tanks (<50%) degrade them linearly. Heat stress on the
 * shared THI fertility curve cuts conception before it threatens lives
 * (tMaxC and rhPct optional so legacy callers keep the thermoneutral baseline).
 */
export function conceptionProbability(input: {
  readonly semenSku?: string;
  readonly heatDetection?: string;
  readonly nitrogenTankLevelPct?: number;
  readonly tMaxC?: number;
  readonly rhPct?: number;
}): { readonly probability: number; readonly semenSku: SemenSku } {
  const sku: SemenSku =
    input.semenSku === 'bargain' ||
    input.semenSku === 'standard' ||
    input.semenSku === 'premium'
      ? input.semenSku
      : 'standard';
  const detection =
    input.heatDetection === undefined
      ? 1
      : (HEAT_DETECTION[input.heatDetection] ?? 0.6);
  const tank =
    input.nitrogenTankLevelPct === undefined
      ? 100
      : Math.max(0, Math.min(100, input.nitrogenTankLevelPct));
  const tankFactor = tank <= 0 ? 0.1 : tank < 50 ? 0.4 + tank / 100 : 1;
  const heatFactor =
    input.tMaxC === undefined
      ? 1
      : heatFertilityFactor(input.tMaxC, input.rhPct);
  return {
    probability:
      Math.round(
        SEMEN_CONCEPTION[sku] * detection * tankFactor * heatFactor * 1000,
      ) / 1000,
    semenSku: sku,
  };
}

/** Nitrogen top-up service: fee and resulting tank level. */
export function nitrogenServiceFee(levelPct: number): {
  readonly feeCents: number;
  readonly restoredPct: number;
} {
  const safe = Math.max(0, Math.min(100, levelPct));
  return {
    feeCents: safe >= 80 ? 0 : 4500,
    restoredPct: 100,
  };
}

/** Daily nitrogen boil-off (percentage points per day). */
export const NITROGEN_DECAY_PER_DAY = 1.5;

/** Structured dystocia risk exchanged between livestock ration callers. */
export interface DystociaRisk {
  /** Assisted-delivery probability 0..1. */
  readonly assistedProbability: number;
  /** Calf/lamb loss probability when pulled hard with a jack. */
  readonly jackLossProbability: number;
  readonly severity: 'routine' | 'watch' | 'severe';
  readonly note: string;
}

/**
 * Dystocia risk from sire birth weight against dam size. Giant calves on
 * heifers/light dams is the classic wrong-sire failure; the calving-jack
 * snaps what the vet phone call saves.
 */
export function dystociaRisk(input: {
  readonly speciesId: string;
  readonly sireBirthWeightKg?: number;
  readonly damWeightKg?: number;
}): DystociaRisk {
  const sire = input.sireBirthWeightKg;
  const dam = input.damWeightKg;
  if (sire === undefined || dam === undefined || dam <= 0 || sire <= 0) {
    return {
      assistedProbability: 0.08,
      jackLossProbability: 0.02,
      severity: 'routine',
      note: 'no sire/dam weights recorded: routine delivery assumed',
    };
  }
  const ratio = sire / dam;
  if (ratio >= 0.09) {
    return {
      assistedProbability: 0.65,
      jackLossProbability: 0.3,
      severity: 'severe',
      note: 'oversize sire on a light dam: call the vet, not the jack',
    };
  }
  if (ratio >= 0.07) {
    return {
      assistedProbability: 0.3,
      jackLossProbability: 0.1,
      severity: 'watch',
      note: 'heavy sire: attend the delivery, jack on standby',
    };
  }
  return {
    assistedProbability: 0.08,
    jackLossProbability: 0.02,
    severity: 'routine',
    note: 'sire matches dam: routine delivery expected',
  };
}

/** Structured brooder assessment exchanged between livestock ration callers. */
export interface BrooderAssessment {
  readonly code: 'BROODER_OK' | 'BROODER_COLD' | 'BROODER_HOT';
  readonly mortalityRate: number;
  readonly healthPenalty: number;
  readonly note: string;
}

/**
 * Brooder micro-environment: cold chicks pile and smother; hot chicks pant
 * and stall for the whole 9-week turn. Correct at 32-35 C week one,
 * easing ~3 C per week.
 */
export function assessBrooder(
  brooderTempC: number,
  ageDays: number,
): BrooderAssessment {
  const safeAge = Math.max(0, ageDays);
  const targetC = Math.max(24, 33 - Math.floor(safeAge / 7) * 3);
  if (brooderTempC < targetC - 3) {
    return {
      code: 'BROODER_COLD',
      mortalityRate: 0.02,
      healthPenalty: 3,
      note: `brooder ${brooderTempC} C vs ${targetC} C target: piling/smothering`,
    };
  }
  if (brooderTempC > targetC + 4) {
    return {
      code: 'BROODER_HOT',
      mortalityRate: 0.008,
      healthPenalty: 2,
      note: `brooder ${brooderTempC} C vs ${targetC} C target: panting, poor start`,
    };
  }
  return {
    code: 'BROODER_OK',
    mortalityRate: 0,
    healthPenalty: 0,
    note: `brooder ${brooderTempC} C on target for day ${Math.round(safeAge)}`,
  };
}

/** Structured creep assessment exchanged between livestock ration callers. */
export interface CreepAssessment {
  readonly code: 'CREEP_OK' | 'CREEP_CHILLED';
  readonly pigletLossHead: number;
  readonly note: string;
}

/** Farrowing creep-zone warmth: chilled piglets pile, starve and get laid on. */
export function assessCreepZone(
  creepZoneWarmed: boolean,
  pigletsBorn: number,
): CreepAssessment {
  if (creepZoneWarmed) {
    return {
      code: 'CREEP_OK',
      pigletLossHead: 0,
      note: 'creep zone warm: piglets dry and suckling',
    };
  }
  return {
    code: 'CREEP_CHILLED',
    pigletLossHead: Math.max(1, Math.ceil(pigletsBorn * 0.25)),
    note: 'no creep warmth: chilled piglets crushed and starved',
  };
}

/** Bunk space (cm/head) by species: shy feeders quit before bullies do. */
export const BUNK_CM_PER_HEAD: Readonly<Record<string, number>> = {
  dairy_cow: 60,
  beef_cow_calf: 60,
  feedlot: 45,
  sheep: 30,
  swine: 30,
  layer: 8,
  broiler: 5,
};

/** Structured bunk assessment exchanged between livestock ration callers. */
export interface BunkAssessment {
  readonly requiredCmPerHead: number;
  readonly adequate: boolean;
  readonly code: 'BUNK_OK' | 'BUNK_CROWDED';
  /** Intake share lost to displacement at the bunk, 0..1 (curve, not cliff). */
  readonly intakeDiscount: number;
  readonly note: string;
}

/**
 * Bunk-space discipline: crowded bunks discount intake on a curve (bullies
 * eat, subordinates wait, the mob average slides) instead of a hard refusal.
 */
export function assessBunkSpace(
  speciesId: string,
  head: number,
  bunkCmPerHead: number,
): BunkAssessment {
  const required = BUNK_CM_PER_HEAD[speciesId] ?? 30;
  const safe = Number.isFinite(bunkCmPerHead) ? bunkCmPerHead : 0;
  const ratio = required > 0 ? safe / required : 1;
  if (ratio >= 1 || !Number.isFinite(head) || head <= 0) {
    return {
      requiredCmPerHead: required,
      adequate: true,
      code: 'BUNK_OK',
      intakeDiscount: 0,
      note: `${safe} cm/head meets the ${required} cm ${speciesId} bunk rule`,
    };
  }
  const shortfall = Math.max(0, Math.min(1, 1 - ratio));
  return {
    requiredCmPerHead: required,
    adequate: false,
    code: 'BUNK_CROWDED',
    intakeDiscount: Math.round(shortfall * 0.35 * 1000) / 1000,
    note: `${safe} cm/head vs ${required} cm needed: subordinates pushed off the bunk`,
  };
}

/**
 * Sorting and waste at high grain inclusion: cattle sort long fibre out of
 * grain-heavy mixes and tread the fines. Waste rises past 60% grain on a
 * curve; acidosis risk rides along (see the abrupt-switch hazard).
 */
export function sortingWastePct(grainInclusionPct: number): number {
  const safe = Number.isFinite(grainInclusionPct)
    ? Math.max(0, Math.min(100, grainInclusionPct))
    : 0;
  if (safe <= 60) return 0;
  return Math.round(Math.min(0.25, ((safe - 60) / 40) * 0.25) * 1000) / 1000;
}

/** By-product feeds priced against the ration solver (all provisional). */
export const BYPRODUCT_FEEDS = ['whey', 'brewers-grain', 'straw'] as const;

/** Named byproduct feed variant used across livestock ration. */
export type ByproductFeed = (typeof BYPRODUCT_FEEDS)[number];

/** Energy value of each by-product relative to the grain it displaces. */
export const BYPRODUCT_FEED_VALUE: Readonly<Record<ByproductFeed, number>> = {
  whey: 0.55,
  'brewers-grain': 0.8,
  straw: 0.35,
};

/**
 * Prices a by-product lot against the ration solver: feed value net of a
 * variability discount (whey sours, brewers grain heats, straw varies by
 * bale). Cheap on paper, discounted for what the variability costs.
 */
export function priceByproductAgainstRation(input: {
  readonly byproductId: string;
  readonly basePriceCentsPerKg: number;
  readonly variabilityPct?: number;
}): {
  readonly recognised: boolean;
  readonly feedValue: number;
  readonly variabilityDiscount: number;
  readonly netValueCentsPerKg: number;
  readonly note: string;
} {
  const value =
    BYPRODUCT_FEED_VALUE[input.byproductId as ByproductFeed] ?? null;
  if (value === null) {
    return {
      recognised: false,
      feedValue: 0,
      variabilityDiscount: 0,
      netValueCentsPerKg: 0,
      note: `${input.byproductId} is not a priced by-product`,
    };
  }
  const variability =
    input.variabilityPct === undefined
      ? 15
      : Math.max(0, Math.min(60, input.variabilityPct));
  const discount = Math.round(value * (variability / 100) * 1000) / 1000;
  const net = Math.max(
    0,
    Math.round(
      (input.basePriceCentsPerKg * Math.max(0, value - discount) * 10) / 10,
    ),
  );
  return {
    recognised: true,
    feedValue: value,
    variabilityDiscount: discount,
    netValueCentsPerKg: net,
    note: `${input.byproductId} displaces grain at ${value} energy, less ${variability}% variability`,
  };
}

/** Canonical ambient heat thresholds; sourced from the dependency-free constants. */
export { HEAT_BANDS, HEAT_REFERENCE_HUMIDITY_PCT };

/** Per-species thermal bands; species absent from the map use `HEAT_BANDS`. */
export type SpeciesHeatBands = {
  readonly intakeOnsetC: number;
  readonly intakeFloorC: number;
  readonly healthOnsetC: number;
  readonly mortalityOnsetC: number;
  readonly humidityOnsetPct: number;
  readonly fertilityOnsetC: number;
  readonly fertilityFloorC: number;
  readonly heatDangerThi: number;
};

// @lat: [[livestock-systems#Livestock systems#Thermal indices]]
/**
 * Broilers are more heat-sensitive than cattle: intake starts falling around
 * 28 C and mortality begins from 31 C, while the shared cattle bands keep the
 * published 32/35 C thresholds.
 */
export const BROILER_HEAT_BANDS: SpeciesHeatBands = {
  ...HEAT_BANDS,
  intakeOnsetC: 28,
  intakeFloorC: 34,
  healthOnsetC: 28,
  mortalityOnsetC: 31,
};

const SPECIES_HEAT_BANDS: Readonly<Record<string, SpeciesHeatBands>> = {
  broiler: BROILER_HEAT_BANDS,
};

/** Returns the thermal band set for a species (shared bands by default). */
export function heatBandsForSpecies(speciesId?: string): SpeciesHeatBands {
  if (speciesId === undefined) return HEAT_BANDS;
  return SPECIES_HEAT_BANDS[speciesId] ?? HEAT_BANDS;
}

export const HEAT_INTAKE_FLOOR = 0.7;

export const HEAT_FERTILITY_FLOOR = 0.5;

export const HEAT_HUMIDITY_ONSET_PCT = HEAT_BANDS.humidityOnsetPct;

export const HEAT_HUMIDITY_ELEVATED_PCT = 70;

export const HEAT_HUMIDITY_SEVERE_PCT = 80;

export const DEFAULT_HEAT_RECOVERY_SHARE = 0.4;

/** Full barn shade sets the intake-relief grade ceiling (barn = 1.0 share). */
export const SHELTER_BARN_HEAT_FACTOR = 0.5;

export const THERMAL_MITIGATION_FACTOR = 0.75;

export const CERTIFIED_ERGONOMIC_MITIGATION = THERMAL_MITIGATION_FACTOR;

export const THERMAL_LOAD_MULTIPLIER_MAX = 1.25;

export function heatRecoveryShareFor(speciesId: string): number {
  return SPECIES_HEAT_RECOVERY_SHARE[speciesId] ?? DEFAULT_HEAT_RECOVERY_SHARE;
}

export function thermalLoadMultiplier(thermalFactor: number): number {
  const safe =
    Number.isFinite(thermalFactor) && thermalFactor > 0 ? thermalFactor : 1;
  return Math.max(
    THERMAL_MITIGATION_FACTOR,
    Math.min(THERMAL_LOAD_MULTIPLIER_MAX, 1 / safe),
  );
}

export function certifiedMitigationFactor(certified: boolean): number {
  return certified ? CERTIFIED_ERGONOMIC_MITIGATION : 1;
}

// @lat: [[api-barrels#API barrels#Engine facets]]
/**
 * Heat-fertility factor on the shared THI curve: the published onset and
 * floor temperatures are read at reference humidity, so humidity moves the
 * same index instead of starting a second heat rule.
 */
export function heatFertilityFactor(
  tMaxC: number,
  rhPct = HEAT_REFERENCE_HUMIDITY_PCT,
): number {
  if (!Number.isFinite(tMaxC)) return 1;
  const humidity = Number.isFinite(rhPct) ? rhPct : HEAT_REFERENCE_HUMIDITY_PCT;
  const thi = temperatureHumidityIndex(tMaxC, humidity);
  const onsetThi = temperatureHumidityIndex(
    HEAT_BANDS.fertilityOnsetC,
    HEAT_REFERENCE_HUMIDITY_PCT,
  );
  const floorThi = temperatureHumidityIndex(
    HEAT_BANDS.fertilityFloorC,
    HEAT_REFERENCE_HUMIDITY_PCT,
  );
  if (thi <= onsetThi) return 1;
  if (thi >= floorThi) return HEAT_FERTILITY_FLOOR;
  const span = floorThi - onsetThi;
  return (
    Math.round(
      (1 - ((thi - onsetThi) / span) * (1 - HEAT_FERTILITY_FLOOR)) * 1000,
    ) / 1000
  );
}

/** NWS temperature-humidity index, the same scale as the published danger band. */
function temperatureHumidityIndex(tempC: number, rhPct: number): number {
  const humidity = Math.max(0, Math.min(100, rhPct));
  const tempF = (9 / 5) * tempC + 32;
  const thi = tempF - 0.55 * (1 - humidity / 100) * (tempF - 58.34);
  return Math.round(thi);
}

/** Persisted thermal-lever inputs that modify heat-driven feed intake. */
export interface HeatIntakeInput {
  readonly tMaxC: number;
  /** Species whose thermal bands apply; omitted keeps the shared bands. */
  readonly speciesId?: string;
  readonly relativeHumidityPct?: number;
  /** Hours of mechanical airflow from the persisted ventilation seam. */
  readonly airflowHours?: number;
  /** Head / housing cap; crowding deepens the heat penalty. */
  readonly densityRatio?: number;
  /** False when a persisted water outage leaves the herd without water. */
  readonly waterAvailable?: boolean;
}

/**
 * Heat intake factor sliding from 32 C (0.95) to 38 C (0.7) before mortality bands
 * bite; humidity, ventilation, density and water come from persisted state, never
 * bare tool arguments.
 */
export function heatIntakeFactor(input: HeatIntakeInput): number;
export function heatIntakeFactor(
  tMaxC: number,
  relativeHumidityPct?: number,
): number;
export function heatIntakeFactor(
  inputOrTMaxC: HeatIntakeInput | number,
  relativeHumidityPct?: number,
): number {
  const input: HeatIntakeInput =
    typeof inputOrTMaxC === 'number'
      ? {
          tMaxC: inputOrTMaxC,
          ...(relativeHumidityPct === undefined ? {} : { relativeHumidityPct }),
        }
      : inputOrTMaxC;
  const tMaxC = input.tMaxC;
  const bands = heatBandsForSpecies(input.speciesId);
  if (!Number.isFinite(tMaxC) || tMaxC < bands.intakeOnsetC) return 1;
  const intakeSpan = bands.intakeFloorC - bands.intakeOnsetC;
  let factor =
    tMaxC >= bands.intakeFloorC
      ? HEAT_INTAKE_FLOOR
      : Math.round(
          (1 -
            ((tMaxC - bands.intakeOnsetC) / intakeSpan) *
              (1 - HEAT_INTAKE_FLOOR)) *
            1000,
        ) / 1000;
  const humidity = input.relativeHumidityPct;
  // Published provisional humidity bands: humid heat compounds the appetite
  // loss, dry heat does not. Floor keeps a usable intake floor at the extreme.
  const uplift =
    humidity === undefined || !Number.isFinite(humidity)
      ? 0
      : humidity >= HEAT_HUMIDITY_SEVERE_PCT
        ? 0.25
        : humidity >= HEAT_HUMIDITY_ELEVATED_PCT
          ? 0.15
          : humidity >= HEAT_HUMIDITY_ONSET_PCT
            ? 0.05
            : 0;
  if (uplift > 0) {
    factor = 1 - (1 - factor) * (1 + uplift);
  }
  if (factor < 1) {
    const airflow = input.airflowHours;
    if (Number.isFinite(airflow) && (airflow as number) > 0) {
      factor += 0.12 * Math.min(1, (airflow as number) / 16);
    }
    const density = input.densityRatio;
    if (Number.isFinite(density) && (density as number) > 1) {
      factor -= Math.min(0.15, ((density as number) - 1) * 0.15);
    }
    if (input.waterAvailable === false) factor -= 0.1;
  }
  return Math.round(Math.max(0.35, Math.min(1, factor)) * 1000) / 1000;
}

export const SPECIES_HEAT_RECOVERY_SHARE: Readonly<Record<string, number>> = {
  sheep: SHEAR_HEAT_RECOVERY_SHARE,
  dairy_cow: 0.5,
  beef_cow_calf: 0.4,
  feedlot: 0.4,
  layer: 0.35,
  broiler: 0.35,
  swine: 0.3,
  guardian_dog: 0.4,
};

export interface HerdHeatInput {
  readonly speciesId: string;
  readonly tMaxC: number;
  readonly relativeHumidityPct?: number;
  readonly airflowHours?: number;
  readonly densityRatio?: number;
  readonly waterAvailable?: boolean;
  readonly shelterKind?: string;
  readonly shorn?: boolean;
}

export interface HerdHeatFactor {
  readonly baseline: number;
  readonly levered: number;
  readonly factor: number;
  readonly reliefNote: string | null;
}

export function heatFactorForHerd(input: HerdHeatInput): HerdHeatFactor {
  const weather: HeatIntakeInput = {
    tMaxC: input.tMaxC,
    speciesId: input.speciesId,
    ...(input.relativeHumidityPct === undefined
      ? {}
      : { relativeHumidityPct: input.relativeHumidityPct }),
  };
  const baseline = heatIntakeFactor(weather);
  const leveredFactor: HeatIntakeInput = {
    ...weather,
    ...(Number.isFinite(input.airflowHours)
      ? { airflowHours: input.airflowHours as number }
      : {}),
    ...(Number.isFinite(input.densityRatio)
      ? { densityRatio: input.densityRatio as number }
      : {}),
    ...(input.waterAvailable === undefined
      ? {}
      : { waterAvailable: input.waterAvailable }),
  };
  const levered = heatIntakeFactor(leveredFactor);
  if (baseline >= 1) {
    return { baseline, levered, factor: levered, reliefNote: null };
  }
  const relief = shelterThermalRelief(input.shelterKind);
  const shorn = input.shorn === true;
  if (!relief.applied && !shorn) {
    return { baseline, levered, factor: levered, reliefNote: null };
  }
  const speciesShare = heatRecoveryShareFor(input.speciesId);
  // Grade intake relief by the structure's own thermal cut: a barn (0.5) gives
  // the full species share, a field shelter (0.6) 80%, a windbreak (0.8) 40%.
  const structureShare = Math.max(
    0,
    Math.min(1, (1 - relief.heatFactor) / (1 - SHELTER_BARN_HEAT_FACTOR)),
  );
  const share = Math.max(
    speciesShare * structureShare,
    shorn ? speciesShare : 0,
  );
  const factor = Math.round((1 - (1 - levered) * (1 - share)) * 1000) / 1000;
  return {
    baseline,
    levered,
    factor,
    reliefNote: shorn ? 'shorn fleece off: heat intake recovered' : relief.note,
  };
}

/** Structured mitigated thermal load exchanged between ration callers. */
export interface MitigatedThermalLoad {
  readonly thermalMortality: number;
  readonly thermalHealthPenalty: number;
  /** True when standing shelter measurably cut the load this tick. */
  readonly relieved: boolean;
  readonly note: string | null;
}

/**
 * Applies standing-shelter relief to the tick's raw thermal load: the heat
 * and cold legs scale separately (barn shades and walls, windbreaks mostly
 * cut wind chill) and open ground passes the load through untouched, so
 * unmanaged herds keep the legacy bands bit-for-bit.
 */
export function mitigateThermalLoad(input: {
  readonly thermalMortality: number;
  readonly thermalHealthPenalty: number;
  readonly tMaxC: number;
  readonly shelterKind: string | undefined;
  readonly speciesId?: string;
}): MitigatedThermalLoad {
  const relief = shelterThermalRelief(input.shelterKind);
  if (!relief.applied || input.thermalHealthPenalty <= 0) {
    return {
      thermalMortality: input.thermalMortality,
      thermalHealthPenalty: input.thermalHealthPenalty,
      relieved: false,
      note: null,
    };
  }
  const heatLeg =
    input.tMaxC >= heatBandsForSpecies(input.speciesId).healthOnsetC
      ? input.thermalHealthPenalty
      : 0;
  const coldLeg = input.thermalHealthPenalty - heatLeg;
  const thermalHealthPenalty =
    Math.round(
      (heatLeg * relief.heatFactor + coldLeg * relief.coldFactor) * 1000,
    ) / 1000;
  return {
    thermalMortality:
      input.thermalMortality * Math.min(relief.heatFactor, relief.coldFactor),
    thermalHealthPenalty,
    relieved: true,
    note: `sheltered (${input.shelterKind}): thermal stress cut to ${thermalHealthPenalty}`,
  };
}

/** Structured daily thermal bands exchanged between ration callers. */
export interface ThermalBands {
  readonly tMaxC: number;
  readonly tMinC: number;
  readonly thermalMortality: number;
  readonly thermalHealthPenalty: number;
}

/**
 * Heat/cold stress bands from the day's weather path (provisional bands,
 * moved verbatim from the livestock tick so shelter relief and the tick
 * share one implementation). Falls back to mild air when the weather path
 * is unavailable, matching the legacy tick behavior in seedless tests.
 */
export function thermalBandsForDay(
  dailyWx: () => {
    tMaxC: number;
    tMinC: number;
    relativeHumidityPct?: number;
  },
  speciesId?: string,
): ThermalBands {
  // Weather is required input: unit tests without a seed fail loudly instead
  // of silently skipping thermal stress under mild defaults.
  const wx = dailyWx();
  const bands = heatBandsForSpecies(speciesId);
  let thermalMortality = 0;
  let thermalHealthPenalty = 0;
  if (wx.tMaxC >= bands.mortalityOnsetC) {
    thermalMortality += 0.02 / 365;
    thermalHealthPenalty += 1;
  } else if (wx.tMaxC >= bands.healthOnsetC) {
    thermalHealthPenalty += 0.5;
  }
  // Humid heat adds a bounded health load on the same day band as the intake
  // loss; a dry or humidity-free day keeps the published dry-bulb bands.
  if (
    wx.tMaxC >= bands.healthOnsetC &&
    wx.relativeHumidityPct !== undefined &&
    Number.isFinite(wx.relativeHumidityPct) &&
    wx.relativeHumidityPct >= bands.humidityOnsetPct
  ) {
    const rh = wx.relativeHumidityPct;
    thermalHealthPenalty +=
      rh >= HEAT_HUMIDITY_SEVERE_PCT
        ? 1
        : rh >= HEAT_HUMIDITY_ELEVATED_PCT
          ? 0.6
          : 0.2;
  }
  if (wx.tMinC <= -20) {
    thermalMortality += 0.03 / 365;
    thermalHealthPenalty += 1.5;
  } else if (wx.tMinC <= -15) {
    thermalHealthPenalty += 0.5;
  }
  return {
    tMaxC: wx.tMaxC,
    tMinC: wx.tMinC,
    thermalMortality,
    thermalHealthPenalty,
  };
}
/** Structured shelter relief exchanged between livestock ration callers. */
export interface ShelterRelief {
  /** Multiplier on the tick heat penalty (barn shades, open bakes). */
  readonly heatFactor: number;
  /** Multiplier on the tick cold penalty (barn breaks wind/wet/cold). */
  readonly coldFactor: number;
  readonly applied: boolean;
  readonly note: string;
}

/**
 * The shelter seam the thermal tick should honour for a herd. A guardian-dog
 * yard carries `yardSiting.sheltered` rather than `shelterKind`, so an explicit
 * `shelterKind` always wins and a sheltered yard otherwise resolves to the
 * `shelter` profile (GD-05). Without this, `repair_yard` and the confined-yard
 * purchase contract never reached heat/cold relief.
 */
export function effectiveShelterKind(herd: {
  readonly shelterKind?: string;
  readonly yardSiting?: { readonly sheltered?: boolean };
}): string | undefined {
  if (herd.shelterKind !== undefined) return herd.shelterKind;
  return herd.yardSiting?.sheltered === true ? 'shelter' : undefined;
}

/**
 * Thermal mitigation from standing shelter: the shelter seam the tool sets
 * (open/windbreak/shelter/barn) measurably cuts the tick's heat and cold
 * penalties. Open ground applies no relief, so unmanaged herds keep the
 * legacy dynamics exactly; every reduction here is gated on a built asset.
 */
export function shelterThermalRelief(
  shelterKind: string | undefined,
): ShelterRelief {
  if (shelterKind === undefined || shelterKind === 'open') {
    return {
      heatFactor: 1,
      coldFactor: 1,
      applied: false,
      note: 'open ground: no shelter relief',
    };
  }
  if (shelterKind === 'barn') {
    return {
      heatFactor: 0.5,
      coldFactor: 0.1,
      applied: true,
      note: 'barn: shade halves heat, walls break cold',
    };
  }
  if (shelterKind === 'shelter') {
    return {
      heatFactor: 0.6,
      coldFactor: 0.35,
      applied: true,
      note: 'field shelter: shade and a dry lee cut both legs',
    };
  }
  if (shelterKind === 'windbreak') {
    return {
      heatFactor: 0.8,
      coldFactor: 0.6,
      applied: true,
      note: 'windbreak: wind chill cut, limited shade',
    };
  }
  return {
    heatFactor: 1,
    coldFactor: 1,
    applied: false,
    note: 'unrecognised shelter: no relief applied',
  };
}

/**
 * Layer feed cost index by crop-year day: layer rations cost more in the
 * cold months (demand + milling) and ease in summer. A smooth cosine around
 * 1.0 (winter peak 1.06, summer trough 0.94); provisional estimate shape.
 */
export function layerFeedIndex(cropDay: number): number {
  if (!Number.isSafeInteger(cropDay) || cropDay < 1 || cropDay > 365) {
    throw new RangeError('crop-year day must be an integer from 1 to 365');
  }
  return (
    Math.round(
      (1 + 0.06 * Math.cos(((cropDay - 15) / 365) * 2 * Math.PI)) * 1000,
    ) / 1000
  );
}

/**
 * Silage need adjustment from a 0–100 quality score: poor fermentation
 * (low score) forces more kilograms through the bunk for the same energy.
 * Absent quality keeps the legacy ration exactly (factor 1).
 */
export function silageNeedAdjustment(
  silageQuality: number | undefined,
): number {
  if (silageQuality === undefined) return 1;
  if (!Number.isFinite(silageQuality)) {
    throw new RangeError('silage quality must be finite');
  }
  const clamped = Math.max(0, Math.min(100, silageQuality));
  return (
    Math.round(Math.min(1.3, Math.max(0.8, 1 + (70 - clamped) / 100)) * 1000) /
    1000
  );
}

/** Named shelter kind variant used across livestock ration. */
export type ShelterKind = 'open' | 'windbreak' | 'shelter' | 'barn';

/** Structured cold wet assessment exchanged between livestock ration callers. */
export interface ColdWetAssessment {
  readonly code: 'SHELTER_OK' | 'COLD_WET_RISK';
  /** Nightly health penalty per head-equivalent (curve over cold + wet). */
  readonly healthPenalty: number;
  /** Newborn loss share 0..1 when newborns are exposed. */
  readonly newbornLossShare: number;
  /** Gain/yield multiplier while exposed. */
  readonly outputMultiplier: number;
  readonly note: string;
}

/**
 * Cold-wet newborn risk from shelter state, bedding, temperature and rain.
 * Shelter + dry bedding beats open + wet at the same thermometer reading:
 * exposure is wind x wet x cold, and only shelter breaks all three legs.
 * Newborns (calves/lambs/chicks in week one) carry the loss share; older
 * stock pays condition instead of lives.
 */
export function assessColdWetNewborn(input: {
  readonly shelterKind?: string;
  readonly beddingDry?: boolean;
  readonly tMinC?: number;
  readonly precipMm?: number;
  /** Wind speed (m/s): windchill tightens the cold leg when supplied. */
  readonly windMs?: number;
  readonly newborn?: boolean;
}): ColdWetAssessment {
  const shelter: ShelterKind =
    input.shelterKind === 'barn' ||
    input.shelterKind === 'shelter' ||
    input.shelterKind === 'windbreak' ||
    input.shelterKind === 'open'
      ? input.shelterKind
      : 'open';
  const tMin = Number.isFinite(input.tMinC ?? Number.NaN)
    ? (input.tMinC as number)
    : 10;
  const precip = Number.isFinite(input.precipMm ?? Number.NaN)
    ? Math.max(0, input.precipMm as number)
    : 0;
  // Windchill proxy: only bites when the caller supplies a wind speed, so the
  // 4-leg product is bit-identical when wind is omitted.
  const wind = Number.isFinite(input.windMs ?? Number.NaN)
    ? Math.max(0, input.windMs as number)
    : 0;
  const tMinEffective = Math.round((tMin - Math.min(12, wind * 1.5)) * 10) / 10;
  const dryBedding = input.beddingDry === true;
  const shelterFactor =
    shelter === 'barn'
      ? 0
      : shelter === 'shelter'
        ? 0.25
        : shelter === 'windbreak'
          ? 0.55
          : 1;
  const wetFactor = dryBedding ? 0.4 : 1;
  const coldFactor =
    tMinEffective >= 10
      ? 0
      : tMinEffective >= 0
        ? 0.4
        : tMinEffective >= -10
          ? 0.7
          : 1;
  const rainFactor = precip <= 0 ? 0.3 : precip < 5 ? 0.6 : 1;
  const exposure =
    Math.round(shelterFactor * wetFactor * coldFactor * rainFactor * 1000) /
    1000;
  if (exposure < 0.1) {
    return {
      code: 'SHELTER_OK',
      healthPenalty: 0,
      newbornLossShare: 0,
      outputMultiplier: 1,
      note: `${shelter} with ${dryBedding ? 'dry' : 'damp'} bedding holds ${tMin} C and ${precip} mm`,
    };
  }
  const newborn = input.newborn === true;
  return {
    code: 'COLD_WET_RISK',
    healthPenalty: Math.round(exposure * 2 * 100) / 100,
    newbornLossShare: newborn
      ? Math.round(Math.min(0.3, exposure * 0.3) * 1000) / 1000
      : 0,
    outputMultiplier:
      Math.round((1 - Math.min(0.3, exposure * 0.25)) * 1000) / 1000,
    note: `${shelter}, ${dryBedding ? 'dry' : 'wet'} bedding at ${tMin} C in ${precip} mm rain${wind > 0 ? `, wind ${wind} m/s (windchill ${tMinEffective} C)` : ''}: exposure ${exposure}`,
  };
}

/** Assisted-delivery cost ladder (cents): jack < vet < section. */
export const ASSIST_FEES_CENTS = {
  jack: 3000,
  vet: 12000,
  section: 35000,
} as const;

/** Named assist method variant used across livestock ration. */
export type AssistMethod = keyof typeof ASSIST_FEES_CENTS;

/**
 * Lambing complication rate: kit inputs (lambing pens + iodine stocked)
 * move the odds on a curve. No kit is a gamble; a full kit is husbandry.
 * Night checks (lambing-watch rota) halve whatever remains.
 */
export function lambingComplicationRate(input: {
  readonly kitReady?: boolean;
  readonly nightWatched?: boolean;
  readonly litterSize?: number;
}): {
  readonly complicationRate: number;
  readonly orphanShare: number;
  readonly note: string;
} {
  const litter =
    Number.isFinite(input.litterSize ?? Number.NaN) &&
    (input.litterSize as number) > 0
      ? Math.min(4, input.litterSize as number)
      : 1.8;
  const base = 0.08 + (litter - 1) * 0.06;
  const kitFactor = input.kitReady === true ? 0.45 : 1;
  const watchFactor = input.nightWatched === true ? 0.5 : 1;
  const rate = Math.round(base * kitFactor * watchFactor * 1000) / 1000;
  return {
    complicationRate: rate,
    orphanShare: Math.round(rate * 0.4 * 1000) / 1000,
    note:
      input.kitReady === true
        ? 'pens and iodine ready: complications halved before the watch rota'
        : 'no lambing kit: iodine and a dry pen are bought hurriedly or not at all',
  };
}

/** Named orphan option variant used across livestock ration. */
export type OrphanOption = 'graft' | 'rear' | 'cull';

/**
 * Orphan-lamb budget per head (cents): grafting onto a ewe that lost one is
 * cheapest when it takes; artificial rearing burns milk powder and hours;
 * culling early caps the loss. Returns the expected net cost so the three
 * options price against each other instead of all looking free.
 */
export function orphanBudget(
  option: string,
  count: number,
): {
  readonly option: OrphanOption;
  readonly costCentsPerHead: number;
  readonly survivalShare: number;
  readonly totalCents: number;
  readonly note: string;
} {
  const safe = Math.max(0, Math.floor(count));
  const resolved: OrphanOption =
    option === 'rear' || option === 'cull' ? option : 'graft';
  const table: Record<
    OrphanOption,
    { cost: number; survival: number; note: string }
  > = {
    graft: {
      cost: 800,
      survival: 0.7,
      note: 'graft onto a bereaved ewe: cheap when she takes it, a loss when she does not',
    },
    rear: {
      cost: 4500,
      survival: 0.85,
      note: 'artificial rearing: milk powder and night feeds price the survival',
    },
    cull: {
      cost: 300,
      survival: 0,
      note: 'cull early: caps the loss, banks nothing',
    },
  };
  const row = table[resolved];
  return {
    option: resolved,
    costCentsPerHead: row.cost,
    survivalShare: row.survival,
    totalCents: row.cost * safe,
    note: row.note,
  };
}

/** Named cull class variant used across livestock ration. */
export type CullClass =
  | 'aged_sow'
  | 'aged_cow'
  | 'dairy_cow'
  | 'open_cow'
  | 'spent_hen'
  | 'lame_ewe'
  | 'not_ready'
  | 'prime';

/**
 * One cull-class discount table shared by the price curve and caller-class
 * validation. `ready` is an explicit full-schedule alias for a market-ready
 * meat batch (never a silent fall-through), and `not_ready` docks an
 * underweight or low-health batch even at zero lateness.
 */
export const CULL_CLASS_MULTIPLIER: Readonly<Record<string, number>> = {
  prime: 1,
  ready: 1,
  aged_sow: 0.4,
  aged_cow: 0.55,
  dairy_cow: 0.6,
  open_cow: 0.72,
  lame_ewe: 0.55,
  spent_hen: 0.25,
  not_ready: 0.85,
};

// @lat: [[livestock-systems#Livestock systems#Movement, processing, and reportables#Herd-state settlement: grades, slots and tank temperature]]
/**
 * Cull price curve: open (barren) cows, spent hens and lame ewes discount
 * against prime on a condition/age curve. Culling on time beats culling
 * late; every month held past the signal slides the price, not off a cliff.
 */
export function cullPriceCurve(input: {
  readonly cullClass?: string;
  readonly basePriceCentsPerHead: number;
  readonly monthsLate?: number;
}): {
  readonly cullClass: CullClass;
  readonly multiplier: number;
  readonly priceCentsPerHead: number;
  readonly note: string;
} {
  const requested = input.cullClass ?? 'prime';
  const cls: CullClass =
    requested === 'aged_sow' ||
    requested === 'aged_cow' ||
    requested === 'dairy_cow' ||
    requested === 'open_cow' ||
    requested === 'spent_hen' ||
    requested === 'lame_ewe' ||
    requested === 'not_ready'
      ? requested
      : 'prime';
  // `ready` is priced at the prime schedule on purpose (explicitly, not via the
  // unknown-class default) so market-ready meat never silently reads as prime.
  const baseMultiplier = CULL_CLASS_MULTIPLIER[cls] ?? 1;
  const late = Math.max(0, Math.floor(input.monthsLate ?? 0));
  const multiplier =
    Math.round(baseMultiplier * (1 - Math.min(0.5, late * 0.05)) * 1000) / 1000;
  return {
    cullClass: cls,
    multiplier,
    priceCentsPerHead: Math.round(input.basePriceCentsPerHead * multiplier),
    note:
      cls === 'prime'
        ? 'prime cull: full schedule price'
        : `${cls} cull at ${multiplier}x prime${late > 0 ? `, ${late} months late` : ''}: timing is the margin`,
  };
}

/**
 * Poison-plant / forage-quality risk on the pasture record (fields
 * pasture acres + forage, not a parallel record): overstocked, unscouted
 * pasture in weed season carries ragwort/hemlock pressure. Returns a daily
 * health penalty curve; scouting transects zero it.
 */
export function pasturePoisonRisk(input: {
  readonly overstocked?: boolean;
  readonly scouted?: boolean;
  readonly weedSeason?: boolean;
}): {
  readonly code: 'PASTURE_OK' | 'POISON_PLANT_RISK';
  readonly healthPenaltyPerDay: number;
  readonly note: string;
} {
  if (
    input.overstocked === true &&
    input.scouted !== true &&
    input.weedSeason === true
  ) {
    return {
      code: 'POISON_PLANT_RISK',
      healthPenaltyPerDay: 0.4,
      note: 'overgrazed weedy pasture, no transect walked: hungry stock eat what they should not',
    };
  }
  return {
    code: 'PASTURE_OK',
    healthPenaltyPerDay: 0,
    note: 'pasture record clean: rotation and scouting hold the weeds',
  };
}

export interface HerdRationStatus {
  readonly herdId: string;
  readonly speciesId: string;
  readonly rationComplete: boolean;
  readonly completeness: number;
  readonly feedDaysRemaining: number;
  readonly waterDaysRemaining: number;
  readonly gainPerKgFeed: number;
  /** Species-and-structure heat intake factor applied to the cover read. */
  readonly heatIntakeFactor: number;
  /** Heat-adjusted daily feed need (kg, whole herd). */
  readonly heatAdjustedFeedKg: number;
  /** Heat-adjusted daily water need (L, whole herd). */
  readonly heatAdjustedWaterL: number;
  /** Species daily feed need basis used for the cover arithmetic (kg/head). */
  readonly dailyFeedKgPerHead: number;
  /** Species daily water need basis used for the cover arithmetic (L/head). */
  readonly dailyWaterLPerHead: number;
  /** Next feeding/watering tool when the herd is uncovered or frozen. */
  readonly enablingTool?: string;
  /** Next action for `enablingTool`, omitted when reserves are adequate. */
  readonly enablingAction?: string;
}

export function gainPerKgFeed(gainKg: number, feedKg: number): number {
  if (
    !Number.isFinite(gainKg) ||
    !Number.isFinite(feedKg) ||
    gainKg < 0 ||
    feedKg <= 0
  ) {
    return 0;
  }
  return Math.round((gainKg / feedKg) * 1000) / 1000;
}

export function herdRationStatus(input: {
  readonly herdId: string;
  readonly speciesId: string;
  readonly fedComponents: readonly string[];
  readonly feedReserveKg: number;
  readonly feedReserveValueCents: number;
  readonly waterReserveL: number;
  readonly tMinC: number;
  readonly heatedWater?: boolean;
  readonly dailyFeedKg: number;
  readonly dailyWaterL: number;
  readonly head: number;
  readonly cumulativeGainKg?: number;
  readonly cumulativeFeedKg?: number;
  readonly tMaxC?: number;
  readonly relativeHumidityPct?: number;
  readonly airflowHours?: number;
  readonly shelterKind?: string;
  readonly densityRatio?: number;
  readonly waterAvailable?: boolean;
  readonly heatIntakeFactorOverride?: number;
}): HerdRationStatus {
  const ration = evaluateRation(input.speciesId, input.fedComponents);
  const reserves = reserveQualityReport(input);
  const heatFactor =
    input.heatIntakeFactorOverride !== undefined
      ? input.heatIntakeFactorOverride
      : input.tMaxC === undefined
        ? 1
        : heatFactorForHerd({
            speciesId: input.speciesId,
            tMaxC: input.tMaxC,
            ...(input.relativeHumidityPct === undefined
              ? {}
              : { relativeHumidityPct: input.relativeHumidityPct }),
            ...(input.airflowHours === undefined
              ? {}
              : { airflowHours: input.airflowHours }),
            ...(input.densityRatio === undefined
              ? {}
              : { densityRatio: input.densityRatio }),
            ...(input.waterAvailable === undefined
              ? {}
              : { waterAvailable: input.waterAvailable }),
            ...(input.shelterKind === undefined
              ? {}
              : { shelterKind: input.shelterKind }),
          }).factor;
  const waterHeatMultiplier =
    Math.round((1 + (1 - heatFactor) * 1.5) * 1000) / 1000;
  const baseFeedNeed = input.dailyFeedKg * Math.max(0, input.head);
  const baseWaterNeed = input.dailyWaterL * Math.max(0, input.head);
  const feedNeed = baseFeedNeed * heatFactor;
  const waterNeed = baseWaterNeed * waterHeatMultiplier;
  const feedDaysRemaining = publishedCoverDays(reserves.usableFeedKg, feedNeed);
  const waterDaysRemaining = publishedCoverDays(
    reserves.usableWaterL,
    waterNeed,
  );
  const enabling =
    feedDaysRemaining < 1
      ? { enablingTool: 'manage_livestock', enablingAction: 'feed' }
      : reserves.frozenWaterFraction > 0
        ? { enablingTool: 'manage_water', enablingAction: 'thaw' }
        : {};
  return {
    herdId: input.herdId,
    speciesId: input.speciesId,
    rationComplete: ration.complete,
    completeness: ration.completeness,
    feedDaysRemaining,
    waterDaysRemaining,
    gainPerKgFeed: gainPerKgFeed(
      input.cumulativeGainKg ?? 0,
      input.cumulativeFeedKg ?? 0,
    ),
    heatIntakeFactor: heatFactor,
    heatAdjustedFeedKg: Math.round(feedNeed * 10) / 10,
    heatAdjustedWaterL: Math.round(waterNeed * 10) / 10,
    dailyFeedKgPerHead: input.dailyFeedKg,
    dailyWaterLPerHead: input.dailyWaterL,
    ...enabling,
  };
}
