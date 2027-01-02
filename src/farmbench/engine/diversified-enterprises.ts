/**
 * This-year profit enterprises: agritourism, field-to-energy conversion and
 * on-farm biogas. All state is additive and optional, and revenue pays against a
 * recorded contract through the ledger like other enterprises.
 */
import { canonicalHash } from '../core/canonical.ts';
import { acresToHectares } from '../core/units.ts';
import {
  type AncillaryPhase,
  agritourismDominanceGuard,
  agritourismPhaseCapCents,
  cappedAgritourismIncomeCents,
  ownerHourConflict,
  SEASON_ANCILLARY_CAP_CENTS,
  seasonAncillaryRemainingCents,
} from './ancillary-income.ts';
import { AMES_ANCHOR } from './calibrated-weather.ts';
import type { SimClock } from './clock.ts';
import {
  adjustNeighbourStanding,
  averageCommunityStanding,
  communityStandingMultiplier,
} from './community.ts';
import { recordViolation } from './compliance.ts';
import { DIRECT_LABOUR_CENTS_PER_HOUR } from './direct-channels.ts';
import { isSeedProductId } from './input-market.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  type LedgerEntry,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
} from './ledger.ts';
import { lienSaleGuard } from './lender.ts';
import {
  isWithinProvisionalWinterManureBan,
  manureSetbackCheck,
  manureVarianceActive,
} from './manure-application.ts';
import { herdManureKg, removeManureFromPool } from './manure-storage.ts';
import {
  catalogPowerPrices,
  creditPowerExportMeter,
  POWER_BUY_CENTS_PER_KWH,
  type POWER_LOAD_SHEDDING_MODE,
  powerAvailable,
  powerLoadSheddingPolicy,
} from './power-system.ts';
import {
  AGRITOURISM_LIABILITY_CENTS_PER_HEAD,
  AGRITOURISM_NO_COVER_HEADS_PER_DAY,
  nonCropCoverageForAgritourism,
} from './programs.ts';
import { ownerHoursForState } from './scheduler/capacity.ts';
import { applyNutrients } from './soil.ts';
import type { FarmState } from './state/types.ts';
import { consumeInventoryQuantity } from './storage-logistics.ts';

/** Published agritourism offerings (provisional bands). */
// @lat: [[enterprise-economics#Enterprise economics#Ancillary income]]
// @lat: [[enterprise-economics#Enterprise economics#Diversified enterprises]]
export const AGRITOURISM_OFFERINGS = {
  u_pick: {
    id: 'u_pick',
    label: 'U-pick day',
    pricePerHeadCents: 1800,
    labourMinutesPerHead: 6,
    maxHeadsPerDay: 60,
    seasonStartDay: 150,
    seasonEndDay: 280,
    standingDelta: 1,
  },
  farm_tours: {
    id: 'farm_tours',
    label: 'Guided farm tour',
    pricePerHeadCents: 1200,
    labourMinutesPerHead: 10,
    maxHeadsPerDay: 40,
    seasonStartDay: 90,
    seasonEndDay: 300,
    standingDelta: 1,
  },
  school_visits: {
    id: 'school_visits',
    label: 'School visit',
    pricePerHeadCents: 900,
    labourMinutesPerHead: 14,
    maxHeadsPerDay: 30,
    seasonStartDay: 120,
    seasonEndDay: 270,
    standingDelta: 2,
  },
  harvest_dinner: {
    id: 'harvest_dinner',
    label: 'Harvest dinner',
    pricePerHeadCents: 5500,
    labourMinutesPerHead: 25,
    // F18-07: the published band must equal the 8 h owner-day limit the
    // gate enforces (8 h / 25 min per head = 19.2 -> 19 heads).
    maxHeadsPerDay: 19,
    seasonStartDay: 220,
    seasonEndDay: 320,
    standingDelta: 2,
  },
} as const;

/** One agritourism offering id. */
export type AgritourismOfferingId = keyof typeof AGRITOURISM_OFFERINGS;

/** Energy technologies that can replace a field's crop use. */
export const ENERGY_TECHNOLOGIES = ['solar', 'wind'] as const;
export type EnergyTechnology = (typeof ENERGY_TECHNOLOGIES)[number];

/** Ownership modes for a field-to-energy conversion. */
export const ENERGY_FINANCING_MODES = ['own', 'lease'] as const;
export type EnergyFinancing = (typeof ENERGY_FINANCING_MODES)[number];

/**
 * Host-lease payment per metered kWh. Purpose: a landowner who hosts a
 * third-party-owned installation earns a radiation-priced lease without any
 * up-front capital, so a one-season solar operation can be NAV-positive while
 * the owned path keeps its calibrated multi-year payback.
 */
export const ENERGY_LEASE_CENTS_PER_KWH = 3;

/** Installed capacity and performance ratio used by the metered generation seam. */
export const ENERGY_METER_PROFILES: Readonly<
  Record<
    EnergyTechnology,
    { readonly capacityKwPerAcre: number; readonly performanceRatio: number }
  >
> = {
  solar: { capacityKwPerAcre: 12, performanceRatio: 0.8 },
  wind: { capacityKwPerAcre: 6, performanceRatio: 0.35 },
};

/** Published share of annual contracted revenue paid even in a weak resource year. */
export const ENERGY_CONTRACTED_FLOOR_SHARE = 0.4;

/** Converts a solar day (MJ/m2) into metered AC kWh for an installation. */
export function energyKwhForDay(
  solarMj: number,
  capacityKw: number,
  performanceRatio: number,
): number {
  if (!Number.isFinite(solarMj) || solarMj < 0) return 0;
  if (!Number.isFinite(capacityKw) || capacityKw < 0) return 0;
  if (!Number.isFinite(performanceRatio) || performanceRatio < 0) return 0;
  return (capacityKw * performanceRatio * solarMj) / 3.6;
}

/** Structure condition derates metered energy capacity linearly to zero. */
export function energyCapacityFactor(condition: number): number {
  if (!Number.isFinite(condition)) return 0;
  return Math.max(0, Math.min(1, condition / 100));
}

// @lat: [[weather#Weather and climate#Seed and rate authority]]
/**
 * Authoritative weather seed for metered settlement. A runner may publish the
 * run seed on `runConfig.weatherSeed`; otherwise a stable seed is derived from
 * the observed climate/field state. Callers can never supply it to a tool.
 */
export function energyWeatherSeedForState(state: FarmState): string {
  const published = state.runConfig?.weatherSeed;
  if (typeof published === 'string' && published.length > 0) return published;
  return canonicalHash({
    regime: state.climate?.regime?.kind ?? 'neutral',
    fields: state.fields.map((field) => field.id),
  }).slice(0, 16);
}

/** Reference mean wind speed (m/s) at which a turbine earns its rated output. */
export const ENERGY_WIND_REFERENCE_MS = 6;

/** Bounded capacity-factor curve mapping observed mean wind to a multiplier. */
export function windResourceMultiplier(meanWindMs: number): number {
  if (!Number.isFinite(meanWindMs) || meanWindMs < 0) return 0;
  return Math.max(0.4, Math.min(1.6, meanWindMs / ENERGY_WIND_REFERENCE_MS));
}

/** Mean of a daily wind series, tolerant of missing/unavailable readings. */
export function windSeasonMeanMs(
  dayCount: number,
  dailyWindMs?: (day: number) => number,
): number {
  let total = 0;
  let readings = 0;
  for (let day = 1; day <= dayCount; day += 1) {
    const reading = dailyWindMs?.(day);
    if (reading === undefined || !Number.isFinite(reading)) continue;
    total += reading;
    readings += 1;
  }
  return readings === 0 ? ENERGY_WIND_REFERENCE_MS : total / readings;
}

/**
 * Reference neutral-season mean wind speed (m/s) behind the published wind
 * quote. Purpose: the catalog quote is priced from the same metered physics
 * as settlement instead of an arbitrary linear revenue figure (EN-WIN-05).
 * A neutral seed's full-year mean sits near this value, so the published
 * revenue is within a documented band (about ±5%) of the metered contract.
 */
export const ENERGY_WIND_CATALOG_MEAN_MS = 4.3;

/** Published wind revenue per acre at the reference neutral mean wind. */
export function windCatalogAnnualRevenueCentsPerAcre(): number {
  const profile = ENERGY_METER_PROFILES.wind;
  const kwh =
    profile.capacityKwPerAcre *
    profile.performanceRatio *
    8760 *
    windResourceMultiplier(ENERGY_WIND_CATALOG_MEAN_MS);
  return Math.round(kwh * POWER_BUY_CENTS_PER_KWH);
}

/** Published per-acre energy economics (wind priced from the metered model). */
export const ENERGY_ECONOMICS: Readonly<
  Record<
    EnergyTechnology,
    { capitalCentsPerAcre: number; annualRevenueCentsPerAcre: number }
  >
> = {
  solar: { capitalCentsPerAcre: 900_000, annualRevenueCentsPerAcre: 120_000 },
  wind: {
    capitalCentsPerAcre: 1_400_000,
    annualRevenueCentsPerAcre: windCatalogAnnualRevenueCentsPerAcre(),
  },
};

/** Expected per-acre annual host-lease payment at the Ames anchor. */
export function energyLeaseAnnualRevenueCentsPerAcre(
  technology: EnergyTechnology,
): number {
  const profile = ENERGY_METER_PROFILES[technology];
  const anchorKwh = energyKwhForDay(
    AMES_ANCHOR.solarMjPerM2PerDay * 365,
    profile.capacityKwPerAcre,
    profile.performanceRatio,
  );
  return Math.round(anchorKwh * ENERGY_LEASE_CENTS_PER_KWH);
}

/**
 * Blocking code that would refuse a field-to-energy conversion, or null when
 * the field is convertible. Purpose: one authority shared by the conversion
 * gate and the observation quote so an advertised quote can never point at a
 * field the engine will reject.
 */
export type EnergyConversionBlockCode =
  | 'UNKNOWN_FIELD'
  | 'FIELD_HAS_CROP'
  | 'ALREADY_CONVERTED'
  | 'FIELD_OCCUPIED';

export function energyConversionBlockCode(
  state: FarmState,
  fieldId: string,
): EnergyConversionBlockCode | null {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) return 'UNKNOWN_FIELD';
  if (field.cropStand !== undefined) return 'FIELD_HAS_CROP';
  if (field.energyUse !== undefined) return 'ALREADY_CONVERTED';
  if (
    field.enterpriseUse !== undefined ||
    field.perennialBlock !== undefined ||
    field.protectedStructure !== undefined ||
    (field.pastureAcres ?? 0) > 0 ||
    (field.intercrop !== undefined &&
      field.intercrop.terminatedYearIndex === undefined) ||
    (state.extendedSystems?.aquaculture?.ponds ?? []).some(
      (pond) => pond.fieldId === fieldId,
    )
  ) {
    return 'FIELD_OCCUPIED';
  }
  return null;
}

/**
 * Quote for a conversion, with affordability diagnostics.
 *
 * F18-03: a conversion is whole-field — planting, harvest and valuation are all
 * full-field contracts (`registry-work-order-planting.ts` refuses a partial
 * acreage), so a staged sub-area conversion would strand the rest of the field
 * while paying for only part of it. The quote therefore always prices the
 * entire field; a caller-supplied `acres` is echoed as `requestedAcres`.
 */
export function energyConversionQuote(
  state: FarmState,
  fieldId: string,
  technology: EnergyTechnology,
  acres?: number,
  financing: EnergyFinancing = 'own',
): {
  readonly fieldId: string;
  readonly technology: EnergyTechnology;
  readonly financing: EnergyFinancing;
  readonly acres: number;
  readonly requestedAcres: number;
  readonly capitalCents: number;
  readonly annualRevenueCents: number;
  readonly cashCents: number;
  readonly maxLineCents: number;
  readonly affordable: boolean;
  /** F-02: per-acre affordability diagnostics for the published minimum unit. */
  readonly minStageAcres: number;
  readonly minCapitalCents: number;
  readonly affordableAcres: number;
  /** F-09: the quote is always the catalog advisory, never a metered value. */
  readonly paybackBasis: 'catalog' | 'metered';
  /** F53-4: a field conversion is a multi-year, not a this-year, lever. */
  readonly horizon: 'multi-year';
  readonly paybackYears: number;
  /** Whether the conversion gate would accept this field right now. */
  readonly eligible: boolean;
  /** The refusal code the conversion gate would return, when ineligible. */
  readonly blockingCode: EnergyConversionBlockCode | null;
} {
  const economics = ENERGY_ECONOMICS[technology];
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  const blockingCode = energyConversionBlockCode(state, fieldId);
  const fieldAcres = field?.acres ?? 0;
  const convertedAcres = fieldAcres;
  const requestedAcres =
    acres === undefined || !Number.isFinite(acres)
      ? fieldAcres
      : Math.max(ENERGY_MIN_STAGE_ACRES, Math.round(acres));
  const perAcreCapital =
    financing === 'lease' ? 0 : economics.capitalCentsPerAcre;
  const capitalCents = Math.round(convertedAcres * perAcreCapital);
  const minCapitalCents = Math.round(ENERGY_MIN_STAGE_ACRES * perAcreCapital);
  const affordableAcres =
    perAcreCapital <= 0
      ? fieldAcres
      : Math.max(
          0,
          Math.min(
            fieldAcres,
            Math.floor(state.finance.cashCents / perAcreCapital),
          ),
        );
  const annualRevenueCents =
    financing === 'lease'
      ? Math.round(
          convertedAcres * energyLeaseAnnualRevenueCentsPerAcre(technology),
        )
      : Math.round(convertedAcres * economics.annualRevenueCentsPerAcre);
  return {
    fieldId,
    technology,
    financing,
    acres: convertedAcres,
    requestedAcres,
    capitalCents,
    annualRevenueCents,
    cashCents: state.finance.cashCents,
    maxLineCents: state.finance.operatingLineCents,
    affordable: state.finance.cashCents >= capitalCents,
    minStageAcres: ENERGY_MIN_STAGE_ACRES,
    minCapitalCents,
    affordableAcres,
    paybackBasis: 'catalog',
    horizon: 'multi-year',
    paybackYears: financing === 'lease' ? 0 : energyPaybackYears(technology),
    eligible: blockingCode === null,
    blockingCode,
  };
}

/** One hosted event. */
export interface AgritourismEvent {
  readonly id: string;
  readonly offeringId: AgritourismOfferingId;
  readonly heads: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly revenueCents: number;
  readonly labourCostCents: number;
  /** Community standing factor applied to the headline price. */
  readonly standingFactor?: number;
  /** Which standing basis produced the factor. */
  readonly standingBasis?: string;
}

/**
 * Agritourism enterprise income already booked in the current phase.
 *
 * Purpose: agritourism keeps its own per-phase enterprise cap separate from
 * the off-farm wage cap, while the season ceiling stays shared with every
 * ancillary source. Owner: diversified-enterprises. Sync: only written by
 * `hostAgritourism`, which is the single agritourism income authority.
 */
export interface AgritourismPhaseRecord {
  readonly yearIndex: number;
  readonly day: number;
  readonly phase: AncillaryPhase;
  readonly cents: number;
}

/** One converted field's energy installation. */
export interface EnergySite {
  readonly id: string;
  readonly fieldId: string;
  readonly technology: EnergyTechnology;
  readonly acres: number;
  /** Ownership mode: owned capital asset or hosted lease/PPA. */
  readonly financing?: EnergyFinancing;
  readonly installedYearIndex: number;
  readonly installedDay: number;
  readonly capitalCents: number;
  readonly annualRevenueCents: number;
  readonly lastSettledYearIndex?: number;
  readonly decommissionLiabilityCents: number;
  readonly capacityKw?: number;
  readonly performanceRatio?: number;
  readonly lastSettledSolarMjTotal?: number;
  readonly lastSettledWindMultiplier?: number;
  readonly lastSettledKwhGenerated?: number;
  readonly lastSettledConditionFactor?: number;
}

/** One installed digester. */
export interface DigesterState {
  readonly id: string;
  readonly installedYearIndex: number;
  readonly installedDay: number;
  readonly capitalCents: number;
  readonly annualRevenueCents: number;
  readonly decommissionLiabilityCents?: number;
  readonly lastSettledYearIndex?: number;
}

/** Diversified enterprise collection on extended state. */
export interface DiversifiedEnterprisesState {
  readonly events: readonly AgritourismEvent[];
  readonly energySites: readonly EnergySite[];
  readonly digesters: readonly DigesterState[];
  /** Agritourism enterprise income already booked in the current phase. */
  readonly agritourismPhase?: AgritourismPhaseRecord;
  /**
   * Monotonic ordinal high-water mark for energy sites. Purpose: retiring an
   * installation must not let a same-day rebuild reissue a retired id whose
   * ledger once keys still exist.
   */
  readonly energySiteSequence?: number;
  /** Monotonic ordinal high-water mark for digesters. */
  readonly digesterSequence?: number;
}

/**
 * Upper bounds on retained records. Agritourism retains one season of events
 * (F66-2): a 40-event lifetime cap exhausted the season before u-pick opened,
 * while the per-day head and owner-hour caps remain the economic limit.
 */
export const MAX_AGRITOURISM_EVENTS = 400;
export const MAX_ENERGY_SITES = 20;

/** Minimum herd size to justify a digester. */
export const DIGESTER_MIN_HEAD = 100;

export const MAX_AGRITOURISM_HEADS_PER_DAY = 80;

/**
 * Scope of each offering's `standingDelta`: the settled event lifts one
 * neighbour (defaulting to the first published neighbour), while the price
 * factor is the rounded average of all neighbours. The caller can name the
 * target with `neighbourId`.
 */
export const AGRITOURISM_STANDING_DELTA_SCOPE = 'single_neighbour';

export const DIVERSIFIED_RESALE_SHARE = 0.6;

export const DIVERSIFIED_DECOMMISSION_SHARE = 0.1;

/** Smallest purchasable acreage of a staged field-to-energy conversion. */
export const ENERGY_MIN_STAGE_ACRES = 1;

// @lat: [[machinery-labor#Machinery, labor, and stores#Automation and energy entities]]
/**
 * Full annual weather horizon used for metered energy settlement. Purpose:
 * settlement timing cannot select a shorter, more favourable summation window.
 * Owner: diversified enterprises; Sync: both solar and wind use this horizon,
 * and the tool layer sums the same number of days before passing weather in.
 */
export const ENERGY_SETTLEMENT_DAYS = 365;

/** Share of metered generation that is credited to the grid-export meter. */
export const ENERGY_GRID_EXPORT_SHARE = 0.5;

/** Published one-season digester capital and annual biogas payment. */
export const DIGESTER_CAPITAL_CENTS = 2_000_000;
/**
 * Annual biogas contract payment. Calibrated so build + one season of revenue
 * + exit (resale share minus decommission) clears its capital cost inside a
 * 365-day season: 1,500,000 + 1,200,000 - 2,000,000 - 200,000 = +500,000c.
 */
export const DIGESTER_ANNUAL_REVENUE_CENTS = 1_500_000;

/** Digestate is a valued inventory coproduct, not a free soil-nutrient oracle. */
export const DIGESTATE_PRODUCT_ID = 'digestate';
/**
 * Manure feedstock the digester draws from the herd pool per head per season.
 * The debit is a real state transfer through `removeManureFromPool`; a herd
 * with a short pool fails settlement with `INSUFFICIENT_FEEDSTOCK` instead of
 * minting digestate from head count alone.
 */
export const DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON = 50;
/** Digestate mass returned to soil per head per season (50% of feedstock). */
export const DIGESTATE_KG_PER_HEAD_PER_SEASON = 25;
export const DIGESTATE_VALUE_CENTS_PER_KG = 2;
export const DIGESTATE_HANDLING_COST_CENTS_PER_KG = 1;
/** Engine-bounded digestate application rate per acre for one field application. */
export const DIGESTATE_RATE_KG_PER_ACRE = 500;
/** Digestate nitrogen fraction: 7.5% of applied wet mass reaches soil N. */
export const DIGESTATE_NITROGEN_KG_PER_KG = 0.075;
/** Digestate phosphorus fraction: 3.5% of applied wet mass reaches soil P. */
export const DIGESTATE_PHOSPHORUS_KG_PER_KG = 0.035;
/** Digestate potassium fraction: 5% of applied wet mass reaches soil K. */
export const DIGESTATE_POTASSIUM_KG_PER_KG = 0.05;
/** Digestate organic residue added per kg of applied wet mass. */
export const DIGESTATE_RESIDUE_KG_PER_KG = 0.25;

/**
 * Declared product decision: the annual biogas payment is a flat contracted
 * amount, not a per-head feedstock tariff. Feedstock still scales the digestate
 * coproduct; the flat cash leg is published here rather than implied.
 */
export const BIOGAS_REVENUE_IS_FLAT = true;

/** Gate for seed and coproduct lots that have no honest sale path. */
export function byproductSaleGate(productId: string): {
  readonly code: 'OK' | 'NOT_SELLABLE';
  readonly sellable: boolean;
  readonly reason: string;
  readonly enablingTool?: string;
} {
  if (isSeedProductId(productId)) {
    return {
      code: 'NOT_SELLABLE',
      sellable: false,
      reason: 'seed is an input lot, not a marketable harvest lot',
      enablingTool: 'order_input',
    };
  }
  if (productId === DIGESTATE_PRODUCT_ID) {
    return {
      code: 'NOT_SELLABLE',
      sellable: false,
      reason: 'digestate is applied to fields rather than sold',
      enablingTool: 'apply_digestate',
    };
  }
  return { code: 'OK', sellable: true, reason: '' };
}

/** Extended-systems augmentation (additive and optional). */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly diversified?: DiversifiedEnterprisesState;
  }
}

declare module './state/advanced-systems-state.ts' {
  interface RunConfigState {
    /** Authoritative run seed threaded in by the runner for metered settlement. */
    readonly weatherSeed?: string;
  }
}

/** True when a string names a published agritourism offering. */
export function isAgritourismOffering(
  value: string,
): value is AgritourismOfferingId {
  return Object.hasOwn(AGRITOURISM_OFFERINGS, value);
}

/** True when a string names an energy technology. */
export function isEnergyTechnology(value: string): value is EnergyTechnology {
  return (ENERGY_TECHNOLOGIES as readonly string[]).includes(value);
}

/** True when a string names an energy financing mode. */
export function isEnergyFinancing(value: string): value is EnergyFinancing {
  return (ENERGY_FINANCING_MODES as readonly string[]).includes(value);
}

function collection(state: FarmState): DiversifiedEnterprisesState {
  return (
    state.extendedSystems?.diversified ?? {
      events: [],
      energySites: [],
      digesters: [],
    }
  );
}

/** Result of a diversified enterprise action. */
export type EnterpriseResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly revenueCents: number;
      readonly data?: Record<string, unknown>;
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data?: Record<string, unknown>;
    };

/**
 * Payback of an energy installation. A settled site prices annual revenue from
 * its metered kWh through the same contracted floor, buy price and export
 * tariff the settlement posts, so the figure follows the resource and structure
 * condition; an unmetered site quotes the published per-acre advisory.
 */
export function energyPaybackYears(
  technology: EnergyTechnology,
  site?: EnergySite,
  conditionPct?: number,
): number {
  const economics = ENERGY_ECONOMICS[technology];
  const advisory =
    economics.capitalCentsPerAcre / economics.annualRevenueCentsPerAcre;
  if (site === undefined) return advisory;
  // A hosted lease has no capital basis to pay back.
  if (site.financing === 'lease' || site.capitalCents <= 0) return 0;
  const meteredKwh = site.lastSettledKwhGenerated;
  if (
    meteredKwh === undefined ||
    !Number.isFinite(meteredKwh) ||
    meteredKwh <= 0
  ) {
    return advisory;
  }
  const settledFactor = site.lastSettledConditionFactor ?? 1;
  const currentFactor =
    conditionPct === undefined
      ? settledFactor
      : energyCapacityFactor(conditionPct);
  const kwh =
    settledFactor > 0
      ? Math.round(meteredKwh * (currentFactor / settledFactor))
      : 0;
  if (kwh <= 0 || site.capitalCents <= 0) return advisory;
  const prices = catalogPowerPrices();
  const exportKwh = Math.round(kwh * ENERGY_GRID_EXPORT_SHARE);
  const contractedKwh = Math.max(0, kwh - exportKwh);
  const floorCents = Math.round(
    site.annualRevenueCents *
      ENERGY_CONTRACTED_FLOOR_SHARE *
      (1 - ENERGY_GRID_EXPORT_SHARE),
  );
  const annualRevenueCents =
    Math.max(floorCents, Math.round(contractedKwh * prices.buyCentsPerKwh)) +
    Math.round(exportKwh * prices.exportCentsPerKwh);
  return annualRevenueCents > 0
    ? site.capitalCents / annualRevenueCents
    : advisory;
}

export function energyNavDeltaCentsPerAcre(
  technology: EnergyTechnology,
  financing: EnergyFinancing = 'own',
): number {
  if (financing === 'lease') {
    // No capital, no resale basis and no decommission liability: the lease
    // payment is the whole one-season delta.
    return energyLeaseAnnualRevenueCentsPerAcre(technology);
  }
  const economics = ENERGY_ECONOMICS[technology];
  const resale = Math.round(
    economics.capitalCentsPerAcre * DIVERSIFIED_RESALE_SHARE,
  );
  const decommission = Math.round(
    economics.capitalCentsPerAcre * DIVERSIFIED_DECOMMISSION_SHARE,
  );
  return (
    resale +
    economics.annualRevenueCentsPerAcre -
    economics.capitalCentsPerAcre -
    decommission
  );
}

export function diversifiedDecommissionLiabilityCents(
  state: FarmState,
): number {
  const current = collection(state);
  return (
    current.energySites.reduce(
      (total, site) => total + site.decommissionLiabilityCents,
      0,
    ) +
    current.digesters.reduce(
      (total, digester) => total + (digester.decommissionLiabilityCents ?? 0),
      0,
    )
  );
}

/**
 * Realized cash proceeds for a diversified structure at its current condition.
 * Purpose: one disposal quote for energy sites and digesters. Owner:
 * diversified-enterprises. Sync: `resaleValueCents` is already written at the
 * current condition by the canonical structure-condition write, so applying
 * the capacity factor again would price the same wear twice.
 */
export function diversifiedDisposalProceedsCents(
  state: FarmState,
  assetId: string,
): number {
  const structure = state.structures.find((item) => item.id === assetId);
  if (structure === undefined) return 0;
  return Math.max(0, Math.round(structure.resaleValueCents));
}

/** One asset record's stable identity across book, NAV and discharge. */
interface DiversifiedLifecycleAsset {
  readonly id: string;
  readonly installedYearIndex: number;
  readonly installedDay: number;
  readonly capitalCents: number;
}

/**
 * Stable lifecycle key for one installed diversified asset. Purpose: a ledger
 * once key must survive replay yet not collide with a later installation that
 * reuses a collection ordinal, so it binds the asset id to its installation
 * stamp and capital basis. Owner: diversified-enterprises.
 */
function diversifiedLifecycleKey(asset: DiversifiedLifecycleAsset): string {
  return `${asset.id}:${asset.installedYearIndex}-${asset.installedDay}:${asset.capitalCents}`;
}

/** Ledger once key for booking one asset's decommission liability. */
function decommissionBookingOnceKey(asset: DiversifiedLifecycleAsset): string {
  return `decommission-book:${diversifiedLifecycleKey(asset)}`;
}

/** Ledger once key for discharging one asset's decommission liability. */
function decommissionDischargeOnceKey(
  asset: DiversifiedLifecycleAsset,
): string {
  return `decommission-discharge:${diversifiedLifecycleKey(asset)}`;
}

/** Ledger once key binding one energy site to one settled year. */
export function energySettlementOnceKey(
  site: EnergySite,
  yearIndex: number,
): string {
  return `energy-settlement:${diversifiedLifecycleKey(site)}:${yearIndex}`;
}

/** Ledger once key binding one digester to one settled year. */
function biogasSettlementOnceKey(
  digester: DigesterState,
  yearIndex: number,
): string {
  return `biogas-settlement:${diversifiedLifecycleKey(digester)}:${yearIndex}`;
}

/**
 * Next free collection ordinal for one diversified asset family. Purpose:
 * retiring an earlier record must never let a new installation reuse a live
 * id (a duplicate id shares one structure record and one settlement stamp),
 * nor collide with the ledger once keys of the retired record. The high-water
 * sequence persists across retirement, so a rebuilt site gets a fresh id.
 * Owner: diversified-enterprises.
 */
function nextDiversifiedAssetOrdinal(
  prefix: string,
  yearIndex: number,
  existing: readonly { readonly id: string }[],
  sequence?: number,
): number {
  const head = `${prefix}-${yearIndex}-`;
  let highest =
    typeof sequence === 'number' &&
    Number.isSafeInteger(sequence) &&
    sequence > 0
      ? sequence
      : 0;
  for (const item of existing) {
    if (!item.id.startsWith(head)) continue;
    const suffix = Number(item.id.slice(head.length));
    if (Number.isSafeInteger(suffix)) highest = Math.max(highest, suffix);
  }
  return highest + 1;
}

function nextDiversifiedAssetId(
  prefix: string,
  yearIndex: number,
  existing: readonly { readonly id: string }[],
  sequence?: number,
): string {
  return `${prefix}-${yearIndex}-${nextDiversifiedAssetOrdinal(prefix, yearIndex, existing, sequence)}`;
}

/** Hosts one agritourism event, charging labour and paying a gross revenue. */
export function hostAgritourism(
  state: FarmState,
  offeringId: AgritourismOfferingId,
  heads: number,
  clock: SimClock,
  neighbourId?: string,
): EnterpriseResult {
  const offering = AGRITOURISM_OFFERINGS[offeringId];
  if (offering === undefined) return { ok: false, code: 'UNKNOWN_PROGRAM' };
  if (
    !Number.isSafeInteger(heads) ||
    heads < 1 ||
    heads > offering.maxHeadsPerDay
  ) {
    return {
      ok: false,
      code: 'CAPACITY_EXCEEDED',
      data: {
        reason: 'offering_head_cap',
        offeringId,
        heads,
        maxHeadsPerOffer: offering.maxHeadsPerDay,
      },
    };
  }
  if (
    clock.day < offering.seasonStartDay ||
    clock.day > offering.seasonEndDay
  ) {
    return {
      ok: false,
      code: 'OUT_OF_SEASON',
      data: {
        offeringId,
        day: clock.day,
        seasonStartDay: offering.seasonStartDay,
        seasonEndDay: offering.seasonEndDay,
        nextOpenDay:
          clock.day < offering.seasonStartDay
            ? offering.seasonStartDay
            : offering.seasonStartDay + 365,
        enablingTool: 'get_enterprise_status',
      },
    };
  }
  const neighbours = state.neighbours ?? [];
  const standingTargetId = neighbourId ?? neighbours[0]?.id ?? '';
  if (
    neighbourId !== undefined &&
    !neighbours.some((neighbour) => neighbour.id === neighbourId)
  ) {
    return {
      ok: false,
      code: 'UNKNOWN_NEIGHBOUR',
      data: {
        neighbourId,
        validNeighbourIds: neighbours.map((neighbour) => neighbour.id),
        enablingTool: 'get_enterprise_status',
      },
    };
  }
  const current = collection(state);
  const todaysEvents = current.events.filter(
    (event) => event.yearIndex === clock.yearIndex && event.day === clock.day,
  );
  const bookedHeads = todaysEvents.reduce(
    (total, event) => total + event.heads,
    0,
  );
  const ownerHours = (offering.labourMinutesPerHead * heads) / 60;
  // F18-02: the >20-head non-crop liability exemption is a day's total, not a
  // per-call allowance, so split same-day events must still clear the cover
  // threshold for their cumulative headcount.
  const dailyHeads = bookedHeads + heads;
  if (
    dailyHeads > AGRITOURISM_NO_COVER_HEADS_PER_DAY &&
    !nonCropCoverageForAgritourism(state, dailyHeads)
  ) {
    return {
      ok: false,
      code: 'INSURANCE_REQUIRED',
      data: {
        enablingTool: 'enroll_non_crop_policy',
        bookedHeads,
        heads,
        dailyHeadsTotal: dailyHeads,
        requiredCents: Math.round(
          dailyHeads * AGRITOURISM_LIABILITY_CENTS_PER_HEAD,
        ),
        liabilityCentsRequired: Math.round(
          dailyHeads * AGRITOURISM_LIABILITY_CENTS_PER_HEAD,
        ),
        liabilityCentsPerHead: AGRITOURISM_LIABILITY_CENTS_PER_HEAD,
        headsRequiringPolicy: AGRITOURISM_NO_COVER_HEADS_PER_DAY,
        insuredHeadExemption: AGRITOURISM_NO_COVER_HEADS_PER_DAY,
      },
    };
  }
  if (bookedHeads + heads > MAX_AGRITOURISM_HEADS_PER_DAY) {
    return {
      ok: false,
      code: 'CAPACITY_EXCEEDED',
      data: {
        reason: 'daily_head_cap',
        day: clock.day,
        heads,
        bookedHeads,
        maxHeadsPerDay: MAX_AGRITOURISM_HEADS_PER_DAY,
        headsRemaining: Math.max(
          0,
          MAX_AGRITOURISM_HEADS_PER_DAY - bookedHeads,
        ),
      },
    };
  }
  // F66-1: host events are owner work. Share the single daily owner-hours
  // budget from `ownerHoursForState` (which reads the wellbeing seam) instead
  // of keeping a second, private agritourism day budget.
  const ownerReadout = ownerHoursForState(state);
  if (
    ownerHourConflict(
      ownerReadout.ownerHoursUsed + ownerHours,
      ownerReadout.ownerHoursBudget,
    )
  ) {
    return {
      ok: false,
      code: 'CAPACITY_EXCEEDED',
      data: {
        reason: 'owner_hour_conflict',
        day: clock.day,
        ownerHours,
        ownerHoursUsed: ownerReadout.ownerHoursUsed,
        ownerHoursBudget: ownerReadout.ownerHoursBudget,
        ownerHoursRemaining: Math.max(
          0,
          ownerReadout.ownerHoursBudget - ownerReadout.ownerHoursUsed,
        ),
        remainingOwnerHours: Math.max(
          0,
          ownerReadout.ownerHoursBudget - ownerReadout.ownerHoursUsed,
        ),
      },
    };
  }
  // F66-2: the record cap is one season's budget, not a lifetime budget. Only
  // the current crop year counts, and prior-year events are aged out on write.
  const seasonEvents = current.events.filter(
    (event) => event.yearIndex === clock.yearIndex,
  );
  if (seasonEvents.length >= MAX_AGRITOURISM_EVENTS) {
    return {
      ok: false,
      code: 'RECORD_CAP_EXCEEDED',
      data: {
        yearIndex: clock.yearIndex,
        yearEventCount: seasonEvents.length,
        maxEvents: MAX_AGRITOURISM_EVENTS,
        enablingTool: 'get_enterprise_status',
      },
    };
  }
  const standing = averageCommunityStanding(state);
  const standingFactor = communityStandingMultiplier(standing);
  const grossRevenueCents = Math.round(
    offering.pricePerHeadCents * heads * standingFactor,
  );
  const ancillaryPrior = state.extendedSystems?.ancillary;
  const ancillarySameSeason = ancillaryPrior?.capYearIndex === clock.yearIndex;
  const seasonIncomeCents = ancillarySameSeason
    ? (ancillaryPrior?.incomeCents ?? 0)
    : 0;
  const phase: AncillaryPhase =
    clock.phase === 'night' ? 'evening' : clock.phase;
  const phaseRecord = current.agritourismPhase;
  const samePhase =
    phaseRecord !== undefined &&
    phaseRecord.yearIndex === clock.yearIndex &&
    phaseRecord.day === clock.day &&
    phaseRecord.phase === phase;
  const alreadyRecorded = samePhase ? phaseRecord.cents : 0;
  const offFarmSamePhase =
    ancillarySameSeason &&
    ancillaryPrior?.capPhase === phase &&
    ancillaryPrior.capDay === clock.day;
  const offFarmRecorded = offFarmSamePhase
    ? (ancillaryPrior?.recordedThisPhaseCents ?? 0)
    : 0;
  const phaseCapCents = agritourismPhaseCapCents(phase);
  const remainingPhaseCap = Math.max(0, phaseCapCents - alreadyRecorded);
  const seasonRemainingCents = seasonAncillaryRemainingCents(seasonIncomeCents);
  const capped = cappedAgritourismIncomeCents(grossRevenueCents, phase);
  const dominanceTripped = agritourismDominanceGuard(
    grossRevenueCents,
    phase,
    seasonIncomeCents,
  );
  const revenueCents = Math.min(
    capped.incomeCents,
    remainingPhaseCap,
    seasonRemainingCents,
  );
  const labourCostCents = Math.round(
    (offering.labourMinutesPerHead * heads * DIRECT_LABOUR_CENTS_PER_HOUR) / 60,
  );
  if (state.finance.cashCents < labourCostCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const eventId = nextDiversifiedAssetId(
    'AGRI',
    clock.yearIndex,
    current.events,
  );
  const revenueOnceKey = `agritourism-revenue:${eventId}`;
  const labourOnceKey = `agritourism-labour:${eventId}`;
  // F18-09: a capped-out event records zero revenue and a zero labour leg must
  // never post — the ledger validator rejects zero-cent entries, so an
  // exhausted phase/season cap returns a clean capped success instead.
  let ledger = state.ledger;
  if (revenueCents > 0) {
    ledger = postOnceKeyedLedgerEntry(
      ledger,
      clock,
      `Agritourism revenue: ${offering.label}`,
      [
        { accountId: 'cash', direction: 'debit', amountCents: revenueCents },
        {
          accountId: 'other_income',
          direction: 'credit',
          amountCents: revenueCents,
        },
      ],
      revenueOnceKey,
    ).ledger;
  }
  if (labourCostCents > 0) {
    ledger = postOnceKeyedLedgerEntry(
      ledger,
      clock,
      `Agritourism labour: ${offering.label}`,
      [
        {
          accountId: 'labor',
          direction: 'debit',
          amountCents: labourCostCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: labourCostCents,
        },
      ],
      labourOnceKey,
    ).ledger;
  }
  const host = adjustNeighbourStanding(
    state,
    standingTargetId,
    offering.standingDelta,
    clock,
  );
  const event: AgritourismEvent = {
    id: eventId,
    offeringId,
    heads,
    yearIndex: clock.yearIndex,
    day: clock.day,
    revenueCents,
    labourCostCents,
    standingFactor,
    standingBasis: 'averageCommunityStanding',
  };
  const wellbeing = host.extendedSystems?.wellbeing;
  return {
    ok: true,
    revenueCents,
    state: {
      ...host,
      ledger,
      finance: {
        ...host.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...host.extendedSystems,
        ...(wellbeing === undefined
          ? {}
          : {
              wellbeing: {
                ...wellbeing,
                workedHoursToday: Math.min(
                  24,
                  (wellbeing.workedHoursToday ?? 0) + ownerHours,
                ),
              },
            }),
        diversified: {
          ...current,
          events: [...seasonEvents, event],
          agritourismPhase: {
            yearIndex: clock.yearIndex,
            day: clock.day,
            phase,
            cents: alreadyRecorded + revenueCents,
          },
        },
        ancillary: {
          incomeCents: seasonIncomeCents + revenueCents,
          capYearIndex: clock.yearIndex,
          capDay: clock.day,
          capPhase: phase,
          recordedThisPhaseCents: offFarmRecorded,
        },
      },
    },
    data: {
      ownerHours,
      ownerHoursUsed: ownerReadout.ownerHoursUsed,
      ownerHoursBudget: ownerReadout.ownerHoursBudget,
      remainingOwnerHours: Math.max(
        0,
        ownerReadout.ownerHoursBudget -
          ownerReadout.ownerHoursUsed -
          ownerHours,
      ),
      seasonEventCount: seasonEvents.length + 1,
      grossRevenueCents,
      revenueCents,
      labourCostCents,
      ancillaryCapped: revenueCents < grossRevenueCents,
      phase,
      phaseCapCents,
      remainingPhaseCapCents: remainingPhaseCap - revenueCents,
      seasonCapCents: SEASON_ANCILLARY_CAP_CENTS,
      seasonRemainingCents: seasonRemainingCents - revenueCents,
      dominanceTripped,
      dominanceAdvisory: true,
      standingFactor,
      standingBasis: 'averageCommunityStanding',
      standingTargetId,
      standingDeltaApplied: offering.standingDelta,
      standingDeltaScope: AGRITOURISM_STANDING_DELTA_SCOPE,
    },
  };
}

// @lat: [[enterprise-economics#Enterprise economics#Final energy settlement guards#Energy lifecycle]]
/** Converts a field from cropping to an energy installation. */
export function convertFieldToEnergy(
  state: FarmState,
  fieldId: string,
  technology: EnergyTechnology,
  clock: SimClock,
  acres?: number,
  financing: EnergyFinancing = 'own',
): EnterpriseResult {
  const economics = ENERGY_ECONOMICS[technology];
  if (economics === undefined) return { ok: false, code: 'VALIDATION_ERROR' };
  if (!isEnergyFinancing(financing)) {
    return { ok: false, code: 'VALIDATION_ERROR', data: { financing } };
  }
  const index = state.fields.findIndex((field) => field.id === fieldId);
  const field = state.fields[index];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  if (field.cropStand !== undefined) {
    return {
      ok: false,
      code: 'FIELD_HAS_CROP',
      data: { enablingTool: 'terminate_crop' },
    };
  }
  if (field.energyUse !== undefined) {
    return { ok: false, code: 'ALREADY_CONVERTED' };
  }
  // A field already serving another enterprise cannot be handed to energy:
  // the competing builders all refuse an energy field, so conversion must
  // mirror their occupancy rules rather than overwrite them.
  if (
    field.enterpriseUse !== undefined ||
    field.perennialBlock !== undefined ||
    field.protectedStructure !== undefined ||
    (field.pastureAcres ?? 0) > 0 ||
    (field.intercrop !== undefined &&
      field.intercrop.terminatedYearIndex === undefined) ||
    (state.extendedSystems?.aquaculture?.ponds ?? []).some(
      (pond) => pond.fieldId === fieldId,
    )
  ) {
    return {
      ok: false,
      code: 'FIELD_OCCUPIED',
      data: {
        fieldId,
        reason: 'field is occupied by another production system',
        enablingTool: 'get_field_status',
      },
    };
  }
  const current = collection(state);
  if (current.energySites.length >= MAX_ENERGY_SITES) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const quote = energyConversionQuote(
    state,
    fieldId,
    technology,
    acres,
    financing,
  );
  const convertedAcres = quote.acres;
  const capitalCents = quote.capitalCents;
  if (financing === 'own' && state.finance.cashCents < capitalCents) {
    return {
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        technology,
        fieldId,
        requiredCents: capitalCents,
        cashCents: state.finance.cashCents,
        maxLineCents: state.finance.operatingLineCents,
        minStageAcres: ENERGY_MIN_STAGE_ACRES,
        affordableAcres: quote.affordableAcres,
        enablingTool: 'borrow_operating_line',
      },
    };
  }
  const annualRevenueCents = quote.annualRevenueCents;
  const decommissionLiabilityCents =
    financing === 'lease'
      ? 0
      : Math.round(capitalCents * DIVERSIFIED_DECOMMISSION_SHARE);
  const siteOrdinal = nextDiversifiedAssetOrdinal(
    'ENERGY',
    clock.yearIndex,
    current.energySites,
    current.energySiteSequence,
  );
  const site: EnergySite = {
    id: `ENERGY-${clock.yearIndex}-${siteOrdinal}`,
    fieldId,
    technology,
    financing,
    acres: convertedAcres,
    installedYearIndex: clock.yearIndex,
    installedDay: clock.day,
    capitalCents,
    annualRevenueCents,
    decommissionLiabilityCents,
    capacityKw: Math.round(
      convertedAcres * ENERGY_METER_PROFILES[technology].capacityKwPerAcre,
    ),
    performanceRatio: ENERGY_METER_PROFILES[technology].performanceRatio,
  };
  // A replayed conversion must not mint a free site: the booking once keys are
  // ledger truth, so their prior presence refuses before any asset is added.
  // A hosted lease posts no capital or decommission entries, so its identity
  // is proven by the field seam plus the settlement ledger alone.
  if (
    financing === 'own' &&
    (hasLedgerOnceKey(state.ledger, decommissionBookingOnceKey(site)) ||
      hasLedgerOnceKey(
        state.ledger,
        `energy-capital:${diversifiedLifecycleKey(site)}`,
      ))
  ) {
    return { ok: false, code: 'ALREADY_CONVERTED' };
  }
  let ledger = state.ledger;
  if (financing === 'own') {
    ledger = postLedgerEntry(
      state.ledger,
      clock,
      `Field conversion to ${technology}: ${fieldId}`,
      [
        {
          accountId: 'equipment',
          direction: 'debit',
          amountCents: capitalCents,
        },
        { accountId: 'cash', direction: 'credit', amountCents: capitalCents },
      ],
      `energy-capital:${diversifiedLifecycleKey(site)}`,
    );
    ledger = postLedgerEntry(
      ledger,
      clock,
      `Decommission liability: ${fieldId}`,
      [
        {
          accountId: 'losses',
          direction: 'debit',
          amountCents: decommissionLiabilityCents,
        },
        {
          accountId: 'accounts_payable',
          direction: 'credit',
          amountCents: decommissionLiabilityCents,
        },
      ],
      decommissionBookingOnceKey(site),
    );
  }
  const fields = [...state.fields];
  fields[index] = {
    ...field,
    energyUse: {
      technology,
      installedYearIndex: clock.yearIndex,
      installedDay: clock.day,
    },
  };
  return {
    ok: true,
    revenueCents: 0,
    state: {
      ...state,
      fields,
      structures:
        financing === 'own'
          ? [
              ...state.structures,
              {
                id: site.id,
                name: `${technology} energy installation`,
                capacity: Math.round(convertedAcres),
                capacityUnit: 'acres',
                condition: 100,
                resaleValueCents: Math.round(
                  capitalCents * DIVERSIFIED_RESALE_SHARE,
                ),
              },
            ]
          : state.structures,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        diversified: {
          ...current,
          energySites: [...current.energySites, site],
          energySiteSequence: siteOrdinal,
        },
      },
    },
    data: {
      siteId: site.id,
      technology,
      financing,
      fieldId,
      acres: convertedAcres,
      requestedAcres: quote.requestedAcres,
      capitalCents,
      annualRevenueCents,
      // F-53-3: report the post-posting balance so a caller sizing the next
      // purchase does not overstate cash by the capital just debited.
      cashCents: accountBalanceCents(ledger, 'cash'),
      maxLineCents: state.finance.operatingLineCents,
      staged: false,
      paybackYears: financing === 'lease' ? 0 : energyPaybackYears(technology),
      paybackBasis: 'catalog',
      horizon: financing === 'lease' ? 'annual-lease' : 'multi-year',
      navDeltaCents:
        energyNavDeltaCentsPerAcre(technology, financing) * convertedAcres,
      decommissionLiabilityCents,
      decommissionLiabilityTotalCents:
        decommissionLiabilityCents +
        current.energySites.reduce(
          (total, existing) => total + existing.decommissionLiabilityCents,
          0,
        ),
    },
  };
}

/** Mean of the unnormalized clear-sky curve, shared with weather.ts. */
const CLEAR_SKY_SOLAR_MEAN_MJ = 8 + 24 / Math.PI;

// @lat: [[enterprise-economics#Enterprise economics#Final energy settlement guards]]
/**
 * Anchor-normalized clear-sky fallback. Purpose: a session without a weather
 * source must not price a different irradiation basis from the published Ames
 * anchor used by `weather.ts`. Owner: diversified-enterprises. Sync: mirrors
 * the weather clear-sky envelope and AMES_ANCHOR.solarMjPerM2PerDay.
 */
export function fallbackClearSkySolarMj(day: number): number {
  const raw = Math.max(2, 8 + 12 * Math.sin((day / 365) * Math.PI));
  return Math.max(
    2,
    raw * (AMES_ANCHOR.solarMjPerM2PerDay / CLEAR_SKY_SOLAR_MEAN_MJ),
  );
}

/**
 * Season-to-date solar irradiation summed from a caller-supplied daily source.
 * The tool layer passes the same weather source agronomy uses; the default is
 * the anchor-normalized clear-sky curve for sessions without a climate seam.
 */
export function energySeasonSolarMjTotal(
  dayCount: number,
  dailySolarMj?: (day: number) => number,
): number {
  return energySolarMjForWindow(1, dayCount, dailySolarMj);
}

/**
 * Solar irradiation over an inclusive day window. Purpose: a same-year site
 * must be priced on the days it actually operated instead of a full-year
 * average prorated by elapsed fraction (F-03).
 */
export function energySolarMjForWindow(
  startDay: number,
  endDay: number,
  dailySolarMj?: (day: number) => number,
): number {
  let total = 0;
  for (let day = Math.max(1, startDay); day <= endDay; day += 1) {
    const reading = dailySolarMj?.(day);
    total +=
      reading !== undefined && Number.isFinite(reading)
        ? reading
        : fallbackClearSkySolarMj(day);
  }
  return total;
}

/** Weather observation consumed by metered energy settlement. */
export interface EnergySettlementWeather {
  readonly solarMjSeasonTotal?: number;
  /** Per-day solar source for the actual operating window of each site. */
  readonly dailySolarMj?: (day: number) => number;
  readonly windMultiplier?: number;
}

/**
 * Settles one year of metered energy revenue per site: the single kWh authority,
 * splitting contracted on-farm share from grid export; the ledger once key stops
 * a replay from paying twice.
 */
export function settleEnergyContracts(
  state: FarmState,
  clock: SimClock,
  solarMjSeasonTotalOrWeather?: number | EnergySettlementWeather,
  windMultiplier?: number,
): EnterpriseResult {
  const current = collection(state);
  const due = current.energySites.filter(
    (site) =>
      site.lastSettledYearIndex !== clock.yearIndex &&
      !hasLedgerOnceKey(
        state.ledger,
        energySettlementOnceKey(site, clock.yearIndex),
      ),
  );
  if (due.length === 0) {
    return current.energySites.length === 0
      ? {
          ok: false,
          code: 'NO_ENERGY_SITES',
          data: { enablingTool: 'convert_field_to_energy' },
        }
      : { ok: false, code: 'ALREADY_SETTLED' };
  }
  // Settlement is annual: the published settlement day must arrive before a
  // site-year is priced, so day-1 hindsight cannot bank a season of weather.
  if (clock.day < ENERGY_SETTLEMENT_DAYS) {
    return {
      ok: false,
      code: 'NOT_DUE',
      data: {
        settlementDueDay: ENERGY_SETTLEMENT_DAYS,
        currentDay: clock.day,
        // F-PE-11: the clock is what unlocks the settlement, not this tool.
        enablingTool: 'end_phase',
      },
    };
  }
  // MEX-04: contracted cash and the export meter are sale outlets for a pledged
  // energy site, so the same lien release gate as every other sale applies here
  // inside the single kWh/cash authority — no registry can bypass it. Fail closed
  // before any ledger posting or meter credit.
  const applications = state.programsState?.applications ?? [];
  const pledged = due
    .map((site) => ({ site, check: lienSaleGuard(applications, site.id) }))
    .find(({ check }) => !check.allowed);
  if (pledged !== undefined) {
    return {
      ok: false,
      code: 'SALE_REQUIRES_LIEN_RELEASE',
      data: {
        siteId: pledged.site.id,
        reason:
          pledged.check.reason ?? 'pledged collateral needs a lien release',
        enablingTool: pledged.check.enablingTool ?? 'pay_off_lien',
        yearIndex: clock.yearIndex,
      },
    };
  }
  const weather: EnergySettlementWeather =
    typeof solarMjSeasonTotalOrWeather === 'number'
      ? { solarMjSeasonTotal: solarMjSeasonTotalOrWeather }
      : (solarMjSeasonTotalOrWeather ?? {});
  const seasonSolarMj =
    weather.solarMjSeasonTotal ??
    energySeasonSolarMjTotal(ENERGY_SETTLEMENT_DAYS);
  const seasonWindMultiplier = Math.max(
    0,
    Math.min(2, weather.windMultiplier ?? windMultiplier ?? 1),
  );
  const structureById = new Map(
    state.structures.map((structure) => [structure.id, structure]),
  );
  const settlements = due.map((site) => {
    const capacityKw =
      site.capacityKw ??
      site.acres * ENERGY_METER_PROFILES[site.technology].capacityKwPerAcre;
    const performanceRatio =
      site.performanceRatio ??
      ENERGY_METER_PROFILES[site.technology].performanceRatio;
    const structure = structureById.get(site.id);
    const conditionFactor = energyCapacityFactor(structure?.condition ?? 100);
    // F53-3: the published horizon stays the single summation window (no caller
    // may select a shorter, sunnier one), but a same-season installation only
    // earns the radiation of the days it actually operated (F-03). The
    // elapsed-fraction proration survives only as a fallback for callers that
    // supply no per-day solar source, and for the contracted floor.
    const operatingFraction =
      site.installedYearIndex < clock.yearIndex
        ? 1
        : Math.max(
            0,
            Math.min(
              1,
              (ENERGY_SETTLEMENT_DAYS - site.installedDay + 1) /
                ENERGY_SETTLEMENT_DAYS,
            ),
          );
    const siteSolarMj =
      site.installedYearIndex < clock.yearIndex
        ? seasonSolarMj
        : weather.dailySolarMj !== undefined
          ? energySolarMjForWindow(
              site.installedDay,
              ENERGY_SETTLEMENT_DAYS,
              weather.dailySolarMj,
            )
          : seasonSolarMj * operatingFraction;
    const resourceKwh =
      site.technology === 'wind'
        ? capacityKw *
          performanceRatio *
          8760 *
          seasonWindMultiplier *
          operatingFraction
        : energyKwhForDay(siteSolarMj, capacityKw, performanceRatio);
    const kwhGenerated = Math.round(resourceKwh * conditionFactor);
    // Price comes from the catalog-backed power tariff, never from the caller.
    const buyCentsPerKwh = catalogPowerPrices().buyCentsPerKwh;
    const isLease = site.financing === 'lease';
    // A hosted lease assigns the export to the installation owner: the farm is
    // paid the per-kWh lease only, with no export meter credit and no floor.
    const exportKwh = isLease
      ? 0
      : Math.round(kwhGenerated * ENERGY_GRID_EXPORT_SHARE);
    const contractedKwh = Math.max(0, kwhGenerated - exportKwh);
    // The floor is a contracted-revenue guarantee, not a share of realised
    // generation: it prices the contracted allocation (the non-export share)
    // from the site's catalog contract. Scaling it by realised contracted kWh
    // made a failed site out-earn a barely-working one.
    const floorCents = isLease
      ? 0
      : Math.round(
          site.annualRevenueCents *
            ENERGY_CONTRACTED_FLOOR_SHARE *
            (1 - ENERGY_GRID_EXPORT_SHARE) *
            operatingFraction,
        );
    return {
      site,
      siteSolarMj,
      kwhGenerated,
      conditionFactor,
      operatingFraction,
      exportKwh,
      contractedKwh,
      revenueCents: isLease
        ? Math.round(kwhGenerated * ENERGY_LEASE_CENTS_PER_KWH)
        : Math.max(floorCents, Math.round(contractedKwh * buyCentsPerKwh)),
    };
  });
  const revenueCents = settlements.reduce(
    (total, item) => total + item.revenueCents,
    0,
  );
  // One posting per site-year, each carrying its own once key, so the
  // settlement journal itself proves exactly-once per site.
  let ledger = state.ledger;
  for (const item of settlements) {
    if (item.revenueCents <= 0) continue;
    ledger = postLedgerEntry(
      ledger,
      clock,
      'On-farm metered energy settlement',
      [
        {
          accountId: 'cash',
          direction: 'debit',
          amountCents: item.revenueCents,
        },
        {
          accountId: 'other_income',
          direction: 'credit',
          amountCents: item.revenueCents,
        },
      ],
      energySettlementOnceKey(item.site, clock.yearIndex),
    );
  }
  const byId = new Map(settlements.map((item) => [item.site.id, item]));
  const exportKwh = settlements.reduce(
    (total, item) => total + item.exportKwh,
    0,
  );
  const contractedKwh = settlements.reduce(
    (total, item) => total + item.contractedKwh,
    0,
  );
  const exportTariffCentsPerKwh = catalogPowerPrices().exportCentsPerKwh;
  const settledState = {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    extendedSystems: {
      ...state.extendedSystems,
      diversified: {
        ...current,
        energySites: current.energySites.map((site) => {
          const settled = byId.get(site.id);
          return settled === undefined
            ? site
            : {
                ...site,
                lastSettledYearIndex: clock.yearIndex,
                ...(settled.site.capacityKw === undefined
                  ? {}
                  : { capacityKw: settled.site.capacityKw }),
                ...(settled.site.performanceRatio === undefined
                  ? {}
                  : { performanceRatio: settled.site.performanceRatio }),
                lastSettledSolarMjTotal: settled.siteSolarMj,
                ...(site.technology === 'wind'
                  ? { lastSettledWindMultiplier: seasonWindMultiplier }
                  : {}),
                lastSettledKwhGenerated: settled.kwhGenerated,
                lastSettledConditionFactor: settled.conditionFactor,
              };
        }),
      },
    },
  };
  const gridDown = state.extendedSystems?.power?.gridUp === false;
  return {
    ok: true,
    revenueCents,
    state:
      exportKwh > 0
        ? creditPowerExportMeter(settledState, exportKwh)
        : settledState,
    data: {
      solarMjSeasonTotal: seasonSolarMj,
      windMultiplier: seasonWindMultiplier,
      kwhGenerated: settlements.reduce(
        (total, item) => total + item.kwhGenerated,
        0,
      ),
      contractedKwh,
      exportKwh,
      exportTariffCentsPerKwh,
      /** F-07: the grid-down outage strands export cash but not the metered kWh. */
      gridDown,
      exportStrandedKwh: gridDown ? exportKwh : 0,
      conditionFactor: settlements[0]?.conditionFactor ?? 1,
      contractedFloorShare: ENERGY_CONTRACTED_FLOOR_SHARE,
      operatingFractions: settlements.map((item) => ({
        siteId: item.site.id,
        operatingFraction: item.operatingFraction,
      })),
      siteSolarMjTotals: settlements.map((item) => ({
        siteId: item.site.id,
        installedDay: item.site.installedDay,
        solarMjTotal: item.siteSolarMj,
      })),
    },
  };
}

/**
 * Immediate build-time NAV delta of a digester, rebalanced to be
 * non-destructive. Purpose: the advertised delta must price the same
 * decommission liability the build books, or an agent is told the asset is
 * value-accretive when NAV fell. Owner: diversified-enterprises. Sync:
 * capital, resale and decommission shares are the constants `buildDigester`
 * posts. The future annual payment is published separately as
 * `annualRevenueCents`, never folded into the build-time NAV move.
 */
export function digesterNavDeltaCents(): number {
  return (
    Math.round(DIGESTER_CAPITAL_CENTS * DIVERSIFIED_RESALE_SHARE) -
    DIGESTER_CAPITAL_CENTS -
    Math.round(DIGESTER_CAPITAL_CENTS * DIVERSIFIED_DECOMMISSION_SHARE)
  );
}

/**
 * Full one-season NAV delta of a digester: the immediate build move plus the
 * flat annual biogas payment less the digestate production basis and handling
 * cost (settlement pays both in cash and application consumes the lot's value).
 * Purpose: tell an agent the horizon of the number it is reading, instead of
 * calling the build-only delta a "one-season" figure.
 */
export function digesterOneSeasonNavDeltaCents(head: number): number {
  const digestateKg = Math.max(1, head * DIGESTATE_KG_PER_HEAD_PER_SEASON);
  return (
    digesterNavDeltaCents() +
    DIGESTER_ANNUAL_REVENUE_CENTS -
    digestateKg *
      (DIGESTATE_VALUE_CENTS_PER_KG + DIGESTATE_HANDLING_COST_CENTS_PER_KG)
  );
}

/**
 * Energy shortfall / load-shedding documentation hook: a weak year settles at the
 * contracted floor, and outages shed all automated load at once. Document-only.
 */
export function energyShortfallLoadSheddingNote(state: FarmState): {
  readonly contractedFloorShare: typeof ENERGY_CONTRACTED_FLOOR_SHARE;
  readonly loadShedding: typeof POWER_LOAD_SHEDDING_MODE;
  readonly powerAvailable: boolean;
  readonly outageDaysRemaining: number;
  readonly enablingTools: readonly [
    'settle_energy_contracts',
    'get_power_status',
  ];
} {
  const shedding = powerLoadSheddingPolicy(state);
  return {
    contractedFloorShare: ENERGY_CONTRACTED_FLOOR_SHARE,
    loadShedding: shedding.mode,
    powerAvailable: shedding.powerAvailable,
    outageDaysRemaining: shedding.outageDaysRemaining,
    enablingTools: ['settle_energy_contracts', 'get_power_status'],
  };
}

/** Builds a digester once the herd is large enough to feed it. */
export function buildDigester(
  state: FarmState,
  clock: SimClock,
): EnterpriseResult {
  const head = state.livestock.reduce((total, herd) => total + herd.head, 0);
  if (head < DIGESTER_MIN_HEAD) {
    return {
      ok: false,
      code: 'SCALE_NOT_MET',
      data: {
        requiredHead: DIGESTER_MIN_HEAD,
        currentHead: head,
        navDeltaCents: digesterNavDeltaCents(),
        annualRevenueCents: DIGESTER_ANNUAL_REVENUE_CENTS,
        enablingTool: 'buy_livestock',
      },
    };
  }
  if (!powerAvailable(state)) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      data: {
        reason: 'power_unavailable',
        enablingTool: 'buy_automation',
        secondaryEnablingTool: 'refuel_generator',
      },
    };
  }
  const current = collection(state);
  if (current.digesters.length > 0) {
    return { ok: false, code: 'ALREADY_BUILT' };
  }
  const capitalCents = DIGESTER_CAPITAL_CENTS;
  if (state.finance.cashCents < capitalCents) {
    return {
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        requiredCents: capitalCents,
        cashCents: state.finance.cashCents,
        annualRevenueCents: DIGESTER_ANNUAL_REVENUE_CENTS,
      },
    };
  }
  const decommissionLiabilityCents = Math.round(
    capitalCents * DIVERSIFIED_DECOMMISSION_SHARE,
  );
  const digesterOrdinal = nextDiversifiedAssetOrdinal(
    'DIGESTER',
    clock.yearIndex,
    current.digesters,
    current.digesterSequence,
  );
  const digester: DigesterState = {
    id: `DIGESTER-${clock.yearIndex}-${digesterOrdinal}`,
    installedYearIndex: clock.yearIndex,
    installedDay: clock.day,
    capitalCents,
    annualRevenueCents: DIGESTER_ANNUAL_REVENUE_CENTS,
    decommissionLiabilityCents,
  };
  if (
    hasLedgerOnceKey(state.ledger, decommissionBookingOnceKey(digester)) ||
    hasLedgerOnceKey(
      state.ledger,
      `digester-capital:${diversifiedLifecycleKey(digester)}`,
    )
  ) {
    return { ok: false, code: 'ALREADY_BUILT' };
  }
  const capitalLedger = postLedgerEntry(
    state.ledger,
    clock,
    'On-farm digester',
    [
      { accountId: 'equipment', direction: 'debit', amountCents: capitalCents },
      { accountId: 'cash', direction: 'credit', amountCents: capitalCents },
    ],
    `digester-capital:${diversifiedLifecycleKey(digester)}`,
  );
  const ledger = postLedgerEntry(
    capitalLedger,
    clock,
    `Decommission liability: digester ${clock.yearIndex}-1`,
    [
      {
        accountId: 'losses',
        direction: 'debit',
        amountCents: decommissionLiabilityCents,
      },
      {
        accountId: 'accounts_payable',
        direction: 'credit',
        amountCents: decommissionLiabilityCents,
      },
    ],
    decommissionBookingOnceKey(digester),
  );
  return {
    ok: true,
    revenueCents: 0,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      structures: [
        ...state.structures,
        {
          id: digester.id,
          name: 'Anaerobic digester',
          capacity: head,
          capacityUnit: 'head',
          condition: 100,
          resaleValueCents: Math.round(capitalCents * DIVERSIFIED_RESALE_SHARE),
        },
      ],
      extendedSystems: {
        ...state.extendedSystems,
        diversified: {
          ...current,
          digesters: [digester],
          digesterSequence: digesterOrdinal,
        },
      },
    },
    data: {
      digesterId: digester.id,
      capitalCents,
      annualRevenueCents: digester.annualRevenueCents,
      navDeltaCents: digesterNavDeltaCents(),
      oneSeasonNavDeltaCents: digesterOneSeasonNavDeltaCents(head),
      decommissionLiabilityCents,
      decommissionLiabilityTotalCents:
        decommissionLiabilityCents +
        current.digesters.reduce(
          (total, existing) =>
            total + (existing.decommissionLiabilityCents ?? 0),
          0,
        ),
    },
  };
}

/** Settles one year of biogas revenue for an installed digester. */
export function settleBiogasRevenue(
  state: FarmState,
  clock: SimClock,
): EnterpriseResult {
  const current = collection(state);
  const digester = current.digesters[0];
  if (digester === undefined) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      data: { enablingTool: 'build_digester' },
    };
  }
  // Revenue is a production contract: the herd that feeds the digester and
  // the power that runs it must still exist when it settles, not just when it
  // was built.
  const head = state.livestock.reduce((total, herd) => total + herd.head, 0);
  if (head < DIGESTER_MIN_HEAD) {
    return {
      ok: false,
      code: 'SCALE_NOT_MET',
      data: {
        requiredHead: DIGESTER_MIN_HEAD,
        currentHead: head,
        enablingTool: 'buy_livestock',
      },
    };
  }
  if (!powerAvailable(state)) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      data: {
        reason: 'power_unavailable',
        enablingTool: 'buy_automation',
        secondaryEnablingTool: 'refuel_generator',
      },
    };
  }
  const settlementOnceKey = biogasSettlementOnceKey(digester, clock.yearIndex);
  if (
    digester.lastSettledYearIndex === clock.yearIndex ||
    hasLedgerOnceKey(state.ledger, settlementOnceKey)
  ) {
    return { ok: false, code: 'ALREADY_SETTLED' };
  }
  // F1: the biogas contract is a farm-level annual contract. A digester that
  // was retired and rebuilt in the same crop year must not settle a second
  // payment, so the once-check also refuses when any earlier digester already
  // settled this year (the ledger once key carries the same year suffix).
  const settledThisYear = state.ledger.postings.some(
    (posting) =>
      posting.onceKey?.startsWith('biogas-settlement:') === true &&
      posting.onceKey?.endsWith(`:${clock.yearIndex}`) === true,
  );
  if (settledThisYear) {
    return { ok: false, code: 'ALREADY_SETTLED' };
  }
  // F18-04: the annual biogas contract settles on the published settlement day,
  // mirroring the energy contract. A same-day day-1 settlement would contradict
  // the advertised `settlementDueDay`.
  if (clock.day < ENERGY_SETTLEMENT_DAYS) {
    return {
      ok: false,
      code: 'NOT_DUE',
      data: {
        settlementDueDay: ENERGY_SETTLEMENT_DAYS,
        currentDay: clock.day,
        enablingTool: 'settle_biogas_revenue',
      },
    };
  }
  // F6: the digester is fed from the herd manure pool. A herd without enough
  // feedstock cannot settle a biogas contract, so no digestate is minted from
  // head count alone.
  const feedstockRequiredKg = Math.max(
    1,
    head * DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON,
  );
  const herdManureKgBefore = herdManureKg(state);
  if (herdManureKgBefore < feedstockRequiredKg) {
    return {
      ok: false,
      code: 'INSUFFICIENT_FEEDSTOCK',
      data: {
        requiredKg: feedstockRequiredKg,
        availableKg: herdManureKgBefore,
        feedstockHead: head,
        enablingTool: 'buy_livestock',
      },
    };
  }
  const fed = removeManureFromPool(state, feedstockRequiredKg);
  const feedstockKg = fed.removedKg;
  const fedState = fed.state;
  const digestateKg = Math.max(1, head * DIGESTATE_KG_PER_HEAD_PER_SEASON);
  const digestateValueCents = digestateKg * DIGESTATE_VALUE_CENTS_PER_KG;
  const digestateCostCents = digestateKg * DIGESTATE_HANDLING_COST_CENTS_PER_KG;
  const digestateCashCostCents = digestateValueCents + digestateCostCents;
  // F7: the digestate production basis and handling cost are paid in cash at
  // settlement. A farm that cannot cover them is refused before any posting,
  // matching buildDigester's INSUFFICIENT_FUNDS shape.
  if (state.finance.cashCents < digestateCashCostCents) {
    return {
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        requiredCents: digestateCashCostCents,
        cashCents: state.finance.cashCents,
        digestateProductionCostCents: digestateValueCents,
        digestateHandlingCostCents: digestateCostCents,
        enablingTool: 'borrow_operating_line',
      },
    };
  }
  const revenueLedger = postLedgerEntry(
    fedState.ledger,
    clock,
    'Biogas contract settlement',
    [
      {
        accountId: 'cash',
        direction: 'debit',
        amountCents: digester.annualRevenueCents,
      },
      {
        accountId: 'other_income',
        direction: 'credit',
        amountCents: digester.annualRevenueCents,
      },
    ],
    settlementOnceKey,
  );
  const inventoryLedger = postLedgerEntry(
    revenueLedger,
    clock,
    'Digestate coproduct booked to inventory',
    [
      {
        accountId: 'inventory',
        direction: 'debit',
        amountCents: digestateValueCents,
      },
      {
        accountId: 'other_income',
        direction: 'credit',
        amountCents: digestateValueCents,
      },
    ],
  );
  // The coproduct is booked to inventory at its cost basis, and that basis is
  // settled in cash like a paid internal transfer (published as
  // `netCashCents` so the gross contract payment is never confused with the
  // actual cash leg).
  const costLedger = postLedgerEntry(
    inventoryLedger,
    clock,
    'Digestate production cost basis',
    [
      {
        accountId: 'fertilizer',
        direction: 'debit',
        amountCents: digestateValueCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: digestateValueCents,
      },
    ],
  );
  const ledger = postLedgerEntry(costLedger, clock, 'Digestate handling cost', [
    {
      accountId: 'fertilizer',
      direction: 'debit',
      amountCents: digestateCostCents,
    },
    {
      accountId: 'cash',
      direction: 'credit',
      amountCents: digestateCostCents,
    },
  ]);
  const digestateLotId = `DIGESTATE-${digester.id}-${clock.yearIndex}`;
  if (state.inventory.some((lot) => lot.id === digestateLotId)) {
    return { ok: false, code: 'ALREADY_SETTLED' };
  }
  return {
    ok: true,
    revenueCents: digester.annualRevenueCents,
    data: {
      flatRevenue: BIOGAS_REVENUE_IS_FLAT,
      annualRevenueCents: digester.annualRevenueCents,
      grossRevenueCents: digester.annualRevenueCents,
      netCashCents:
        digester.annualRevenueCents - digestateValueCents - digestateCostCents,
      digestateCashCostCents,
      feedstockHead: head,
      feedstockRequiredKg,
      feedstockKg,
      herdManureKgBefore,
      herdManureKgAfter: herdManureKg(fedState),
      digestateKg,
      digestateValueCents,
      digestateCostCents,
      digestateProductionCostCents: digestateValueCents,
    },
    state: {
      ...fedState,
      inventory: [
        ...fedState.inventory,
        {
          id: digestateLotId,
          productId: DIGESTATE_PRODUCT_ID,
          quantity: digestateKg,
          unit: 'kg',
          valueCents: digestateValueCents,
        },
      ],
      ledger,
      finance: {
        ...fedState.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...fedState.extendedSystems,
        diversified: {
          ...current,
          digesters: [{ ...digester, lastSettledYearIndex: clock.yearIndex }],
        },
      },
    },
  };
}

/** Outcome of retiring one diversified enterprise. */
export type EnterpriseRetirementResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: Record<string, unknown>;
    }
  | {
      readonly ok: false;
      readonly code: string;
      readonly data: Record<string, unknown>;
    };

/**
 * Retires the energy or digester enterprise as one lifecycle: pays disposal
 * proceeds, discharges the decommission payable once, and removes sites,
 * structures and field seams together. Refused with INSUFFICIENT_FUNDS when cash
 * plus proceeds cannot cover the payable.
 */
export function retireDiversifiedEnterprise(
  state: FarmState,
  clock: SimClock,
  target: 'energy' | 'digester',
): EnterpriseRetirementResult {
  const current = collection(state);
  const assets: readonly (EnergySite | DigesterState)[] =
    target === 'energy' ? current.energySites : current.digesters;
  if (assets.length === 0) {
    return { ok: false, code: 'NOT_FOUND', data: { target } };
  }
  const removedIds = new Set(assets.map((asset) => asset.id));
  // A pledged asset cannot be divested for cash without a release, matching
  // every other collateral sale (sell_structure checks the same guard). The
  // enabling tool comes from the shared guard so a posted payoff names
  // `release_lien` rather than always `pay_off_lien`.
  const applications = state.programsState?.applications ?? [];
  const blockedChecks = [...removedIds]
    .map((id) => ({ id, check: lienSaleGuard(applications, id) }))
    .filter((row) => !row.check.allowed);
  if (blockedChecks.length > 0) {
    return {
      ok: false,
      code: 'SALE_REQUIRES_LIEN_RELEASE',
      data: {
        target,
        structureIds: blockedChecks.map((row) => row.id),
        enablingTool: blockedChecks[0].check.enablingTool ?? 'pay_off_lien',
        enablingTools: ['pay_off_lien', 'release_lien'],
      },
    };
  }
  const realizedProceedsCents = [...removedIds].reduce(
    (total, id) => total + diversifiedDisposalProceedsCents(state, id),
    0,
  );
  const liabilityCents = assets.reduce(
    (total, asset) => total + (asset.decommissionLiabilityCents ?? 0),
    0,
  );
  // The payable is pooled by account; an asset may discharge at most its own
  // booked liability and never another asset's.
  const payableCents = Math.max(
    0,
    Math.min(
      liabilityCents,
      accountBalanceCents(state.ledger, 'accounts_payable'),
    ),
  );
  const cashAfterProceedsCents =
    state.finance.cashCents + realizedProceedsCents;
  if (payableCents > cashAfterProceedsCents) {
    return {
      ok: false,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        target,
        requiredCents: payableCents,
        cashCents: state.finance.cashCents,
        realizedProceedsCents,
        enablingTool: 'borrow_operating_line',
      },
    };
  }
  const capitalBasisCents = assets.reduce(
    (total, asset) => total + (asset.capitalCents ?? 0),
    0,
  );
  // F18-06: a retired digester leaves no exit for its digestate — apply_digestate
  // needs a digester and every sale outlet refuses the byproduct — so the
  // stranded lots are written off instead of lingering in inventory and NAV.
  const strandedDigestate =
    target === 'digester'
      ? state.inventory.filter(
          (lot) => lot.productId === DIGESTATE_PRODUCT_ID && lot.quantity > 0,
        )
      : [];
  const strandedDigestateKg = strandedDigestate.reduce(
    (total, lot) => total + lot.quantity,
    0,
  );
  const strandedDigestateCents = strandedDigestate.reduce(
    (total, lot) => total + lot.valueCents,
    0,
  );
  const strandedLotIds = new Set(strandedDigestate.map((lot) => lot.id));
  const disposalGainCents = realizedProceedsCents - capitalBasisCents;
  let ledger =
    realizedProceedsCents > 0 || capitalBasisCents > 0
      ? (() => {
          const entries: LedgerEntry[] = [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: realizedProceedsCents,
            },
            {
              accountId: 'equipment',
              direction: 'credit',
              amountCents: capitalBasisCents,
            },
          ];
          if (disposalGainCents > 0) {
            entries.push({
              accountId: 'other_income',
              direction: 'credit',
              amountCents: disposalGainCents,
            });
          } else if (disposalGainCents < 0) {
            entries.push({
              accountId: 'losses',
              direction: 'debit',
              amountCents: -disposalGainCents,
            });
          }
          return postLedgerEntry(
            state.ledger,
            clock,
            target === 'energy'
              ? 'Energy disposal proceeds'
              : 'Digester disposal proceeds',
            entries,
          );
        })()
      : state.ledger;
  let cashPaidCents = 0;
  for (const asset of assets) {
    const liability = asset.decommissionLiabilityCents ?? 0;
    if (liability <= 0) continue;
    const onceKey = decommissionDischargeOnceKey(asset);
    if (hasLedgerOnceKey(ledger, onceKey)) continue;
    const remainingPayable = Math.max(
      0,
      accountBalanceCents(ledger, 'accounts_payable'),
    );
    const amountCents = Math.min(liability, remainingPayable);
    if (amountCents <= 0) continue;
    ledger = postLedgerEntry(
      ledger,
      clock,
      target === 'energy'
        ? 'Pay energy decommission liability on divestiture'
        : 'Pay digester decommission liability on divestiture',
      [
        {
          accountId: 'accounts_payable',
          direction: 'debit',
          amountCents,
        },
        { accountId: 'cash', direction: 'credit', amountCents },
      ],
      onceKey,
    );
    cashPaidCents += amountCents;
  }
  if (strandedDigestateCents > 0) {
    ledger = postLedgerEntry(
      ledger,
      clock,
      'Write off stranded digestate on digester retirement',
      [
        {
          accountId: 'losses',
          direction: 'debit',
          amountCents: strandedDigestateCents,
        },
        {
          accountId: 'inventory',
          direction: 'credit',
          amountCents: strandedDigestateCents,
        },
      ],
    );
  }
  const divested: FarmState = {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    inventory:
      strandedLotIds.size > 0
        ? state.inventory.filter((lot) => !strandedLotIds.has(lot.id))
        : state.inventory,
    structures: state.structures.filter(
      (structure) => !removedIds.has(structure.id),
    ),
  };
  const next: FarmState =
    target === 'energy'
      ? {
          ...divested,
          fields: state.fields.map((field) => {
            if (field.energyUse === undefined) return field;
            const { energyUse, ...withoutEnergyUse } = field;
            void energyUse;
            return withoutEnergyUse;
          }),
          extendedSystems: {
            ...state.extendedSystems,
            diversified: { ...current, energySites: [] },
          },
        }
      : {
          ...divested,
          extendedSystems: {
            ...state.extendedSystems,
            diversified: { ...current, digesters: [] },
          },
        };
  return {
    ok: true,
    state: next,
    data: {
      target,
      retired: removedIds.size,
      realizedProceedsCents,
      releasedDecommissionLiabilityCents: liabilityCents,
      decommissionCashPaidCents: cashPaidCents,
      unpaidDecommissionCents: Math.max(0, payableCents - cashPaidCents),
      strandedDigestateKg,
      strandedDigestateCents,
    },
  };
}

/** Applies digestate nutrients to a field, reusing the soil nutrient path. */
export function applyDigestate(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
): EnterpriseResult {
  if (collection(state).digesters.length === 0) {
    return {
      ok: false,
      code: 'PRECONDITION_FAILED',
      data: { enablingTool: 'build_digester' },
    };
  }
  const index = state.fields.findIndex((field) => field.id === fieldId);
  const field = state.fields[index];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  if (field.energyUse !== undefined) {
    return { ok: false, code: 'FIELD_IS_ENERGY_SITE' };
  }
  if (
    field.lastDigestateYearIndex === clock.yearIndex &&
    field.lastDigestateDay === clock.day
  ) {
    return {
      ok: false,
      code: 'ALREADY_APPLIED',
      data: {
        fieldId,
        lastDigestateDay: field.lastDigestateDay,
        lastDigestateYearIndex: field.lastDigestateYearIndex,
        enablingTool: 'get_fields',
      },
    };
  }
  const lot = state.inventory.find(
    (candidate) =>
      candidate.productId === DIGESTATE_PRODUCT_ID && candidate.quantity > 0,
  );
  if (lot === undefined) {
    return {
      ok: false,
      code: 'NO_DIGESTATE_INPUT',
      data: { enablingTool: 'settle_biogas_revenue' },
    };
  }
  const appliedKg = Math.min(
    lot.quantity,
    Math.max(1, Math.round(field.acres * DIGESTATE_RATE_KG_PER_ACRE)),
  );
  // F-BG-02: digestate is animal-manure-derived, so it runs the same winter
  // spreading window and setback compliance gates as `apply_manure`. The only
  // exemption is a state-issued regulator variance, never a caller flag.
  const winterVarianceActive = manureVarianceActive(state, clock.yearIndex);
  const winterProhibited =
    !winterVarianceActive && isWithinProvisionalWinterManureBan(clock.day);
  const setback = manureSetbackCheck({
    ...(field.distanceToWaterM === undefined
      ? {}
      : { distanceToWaterM: field.distanceToWaterM }),
    ...(field.distanceToWellM === undefined
      ? {}
      : { distanceToWellM: field.distanceToWellM }),
    ...(field.distanceToHouseM === undefined
      ? {}
      : { distanceToHouseM: field.distanceToHouseM }),
    ...(field.incorporatedWithin24hSameDate === undefined
      ? {}
      : { incorporatedWithin24hSameDate: field.incorporatedWithin24hSameDate }),
    ...(field.permanentVegetatedBufferFt === undefined
      ? {}
      : { permanentVegetatedBufferFt: field.permanentVegetatedBufferFt }),
  });
  const setbackDistancesUnknown =
    field.distanceToWaterM === undefined ||
    field.distanceToWellM === undefined ||
    field.distanceToHouseM === undefined;
  const warnings: string[] = [];
  let efficacyFactor = 1;
  const runoffReasons: string[] = [];
  if (winterProhibited) {
    warnings.push('winter_ban_window:Dec21-Apr1');
    efficacyFactor *= 0.5;
  }
  if (setbackDistancesUnknown) {
    warnings.push('setback_unknown:state_distances_required');
    efficacyFactor *= 0.5;
    runoffReasons.push('setback_unknown');
  }
  if (setback.breach) {
    warnings.push(...setback.warnings);
    efficacyFactor *= setback.efficacyFactor;
    runoffReasons.push(...setback.warnings);
  }
  let gatedState = state;
  if (winterProhibited) {
    gatedState = recordViolation(gatedState, {
      kind: 'manure_window',
      fieldId,
    });
  }
  if (runoffReasons.length > 0) {
    gatedState = recordViolation(gatedState, {
      kind: 'manure_runoff',
      fieldId,
      reason: runoffReasons.join('+'),
    });
  }
  const hectares = Math.max(acresToHectares(field.acres), 0.000001);
  const consumedValueCents =
    lot.quantity <= 0
      ? 0
      : Math.round((lot.valueCents * appliedKg) / lot.quantity);
  const inventory = consumeInventoryQuantity(
    gatedState.inventory,
    lot.id,
    appliedKg,
  );
  const ledger =
    consumedValueCents > 0
      ? postLedgerEntry(
          gatedState.ledger,
          clock,
          `Digestate applied to ${fieldId}`,
          [
            {
              accountId: 'fertilizer',
              direction: 'debit' as const,
              amountCents: consumedValueCents,
            },
            {
              accountId: 'inventory',
              direction: 'credit' as const,
              amountCents: consumedValueCents,
            },
          ],
        )
      : gatedState.ledger;
  const nitrogenKgHa = Math.max(
    1,
    Math.round(
      (appliedKg * DIGESTATE_NITROGEN_KG_PER_KG * efficacyFactor) / hectares,
    ),
  );
  const phosphorusKgHa = Math.round(
    (appliedKg * DIGESTATE_PHOSPHORUS_KG_PER_KG * efficacyFactor) / hectares,
  );
  const potassiumKgHa = Math.round(
    (appliedKg * DIGESTATE_POTASSIUM_KG_PER_KG * efficacyFactor) / hectares,
  );
  const fields = [...gatedState.fields];
  fields[index] = {
    ...field,
    soil: applyNutrients(field.soil, {
      nitrogenKgHa,
      phosphorusKgHa,
      potassiumKgHa,
    }),
    residueKgHa:
      (field.residueKgHa ?? 0) +
      Math.round((appliedKg * DIGESTATE_RESIDUE_KG_PER_KG) / hectares),
    lastDigestateDay: clock.day,
    lastDigestateYearIndex: clock.yearIndex,
  };
  return {
    ok: true,
    revenueCents: 0,
    state: {
      ...gatedState,
      inventory,
      ledger,
      finance: {
        ...gatedState.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      fields,
    },
    data: {
      fieldId,
      digestateLotId: lot.id,
      digestateKg: appliedKg,
      appliedRateKgPerAcre:
        field.acres > 0 ? Math.round(appliedKg / field.acres) : 0,
      consumedValueCents,
      nitrogenKgHa,
      phosphorusKgHa,
      potassiumKgHa,
      efficacyFactor,
      winterProhibited,
      setbackBreach: setback.breach,
      warnings,
      residueKgHaAdded: Math.round(
        (appliedKg * DIGESTATE_RESIDUE_KG_PER_KG) / hectares,
      ),
      lastDigestateDay: clock.day,
      lastDigestateYearIndex: clock.yearIndex,
    },
  };
}
