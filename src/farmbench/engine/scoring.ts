/**
 * Computes benchmark outcomes and farm viability measures from settled state:
 * one source of truth for NAV (holding and forced-liquidation bases), farm scores
 * and terminal settlement payouts.
 */

import { sumBy, uniqueBy } from 'remeda';
import ecosystemProgramsCatalog from '../catalog/data/ecosystem-markets/programs.json' with {
  type: 'json',
};
import type { EcosystemProgram } from '../catalog/schemas.ts';
import { canonicalHash } from '../core/canonical.ts';
import { AUTOMATION_ASSET_PROFILES } from './automation-assets.ts';
import { certificationStatusFromState } from './certifications.ts';
import { npcCapacityNavAdjustmentForArena } from './competitor-arena.ts';
import { coopEquityValueCents } from './coop.ts';
import {
  growingCropValueCents,
  PROVISIONAL_GROWING_CROP_HAIRCUT,
  perennialStandValueCents,
} from './crop-valuation.ts';
import { energyCapacityFactor } from './diversified-enterprises.ts';
import { ecosystemCreditsNavCents } from './ecosystem-markets.ts';
import { lotGradeHoldQuarantineBlock } from './food-safety.ts';
import { type InsolvencyRecovery, insolvencyRecovery } from './fsa.ts';
import { SENSOR_CATALOG, sensorResidualCents } from './info-sensors.ts';
import { addInfoDays, compareInfoDates } from './info-state.ts';
import { landEnterpriseNavBucket } from './land-enterprises.ts';
import { effectiveDrainageCoefficientMmPerDay } from './tile-drainage.ts';
import {
  LEASE_INSTALLMENT_DAYS,
  remainingContractedLeaseRentCents,
} from './lease-engine.ts';
import {
  accountBalanceCents,
  type LedgerState,
  SOIL_SERVICE_CREDIT_MEMO,
} from './ledger.ts';
import { isLandMortgageLoanId } from './lender.ts';
import { totalWeanedHeadPremiumCents } from './livestock-value.ts';
import {
  futuresMarginAssetCents,
  openPositionMarkToMarketCents,
} from './market-system.ts';
import { powerAvailable, powerExportQuoteCents } from './power-system.ts';
import { zoneCropValues } from './realism/zone-nav.ts';
import {
  DEFAULT_REPUTATION_SCORE,
  getReputationScore,
  landlordReputationKey,
} from './reputation.ts';
import {
  bounded,
  complianceLiabilityNavValueCents,
  infrastructureAssetNavValueCents,
  manureFacilityNavValueCents,
} from './scoring-nav-helpers.ts';
import type { FarmState } from './state/types.ts';
import {
  cleanAuditCreditCents,
  verificationFieldsFor,
} from './verification.ts';
import {
  livestockNavLines,
  livestockNavValueCents,
  lotNavLines,
  zoneGrowingLines,
} from './zone-observability.ts';

/** Structured nav breakdown exchanged between scoring callers. */
export interface NavBreakdown {
  readonly cash: number;
  readonly inventory: number;
  readonly machinery: number;
  readonly structures: number;
  readonly livestock: number;
  readonly apiary: number;
  readonly growingCrops: number;
  readonly perennialStands: number;
  readonly land: number;
  readonly receivables: number;
  readonly prepaidExpenses: number;
  readonly coopEquity: number;
  /** Resale value of installed automation hardware. */
  readonly automationAssets?: number;
  /** Residual value of purchased sensors, probes and stations. */
  readonly sensors?: number;
  /** Residual value of held water allocations. */
  readonly waterRights?: number;
  /** Futures margin collateral held on the ledger; an asset at par. */
  readonly margin?: number;
  /** Verified, unsettled ecosystem-credit value before its forced-sale haircut. */
  readonly ecosystemCredits?: number;
  /** Helper-named alias of ecosystemCredits for credit readouts. */
  readonly ecosystemCreditsNavCents?: number;
  /** Signed book adjustment for environmental quality (condition, soil, standing, grade). */
  readonly environmentalQuality?: number;
  /** Certified-application value minus pending reinstatement liability; neutral when absent. */
  readonly certificationNavCents?: number;
  /** Condition-priced value of registered infrastructure assets; neutral when absent. */
  readonly infrastructureAssetNavCents?: number;
  /** Condition-priced residual of registered manure storage facilities; already inside `structures`. */
  readonly manureFacilityNavCents?: number;
  /** Condition- and effective-coefficient-priced tile drainage; already inside `structures`. */
  readonly fieldTileNavCents?: number;
  /** Signed occupancy adjustment from the shared NPC elevator window. */
  readonly npcCapacityAdjustmentCents?: number;
  /** Filing-fee exposure retained while a compliance record is inside its retention window; already inside `obligations`. */
  readonly complianceLiabilityNavCents?: number;
  /** Weaned-head premium published by the livestock growth authority; priced at the livestock haircut. */
  readonly weanedHeadPremium?: number;
  /** Contracted annual land-enterprise payment. Audited at its haircut basis but already realised in cash: excluded from assets to prevent a double count. */
  readonly landEnterpriseReceivable?: number;
  /** Remaining contracted lease rent. Audited at its haircut basis but already inside obligations: excluded from liabilities to prevent a double count. */
  readonly leaseRentLiability?: number;
  readonly termLoanDebt: number;
  readonly debt: number;
  /** Scheduled payables plus unpaid `labour.wagesPayableCents`; no ledger cash movement until `pay_payroll`. */
  readonly obligations: number;
  readonly total: number;
}

/**
 * How one published NAV bucket is valued: `basis` is a recorded valuation an outlet
 * quote may discount, `resale` is realisable cash, `par` settles at face value.
 */
export type NavBucketBasis = 'basis' | 'resale' | 'par';

// @lat: [[scoring#Scoring and benchmark#NAV and outcomes#Optional NAV buckets and settlement posting#Bucket producers and basis labels]]
/**
 * Valuation basis for every NAV bucket, so a NAV number is never a guess. The
 * `satisfies` clause makes a new bucket a type error until labelled.
 */
export const NAV_BUCKET_BASES = {
  cash: 'par',
  inventory: 'basis',
  machinery: 'basis',
  structures: 'basis',
  livestock: 'basis',
  apiary: 'basis',
  weanedHeadPremium: 'basis',
  growingCrops: 'basis',
  perennialStands: 'basis',
  land: 'resale',
  receivables: 'par',
  prepaidExpenses: 'par',
  // Co-op equity is already valued at the published illiquidity haircut by
  // `coopEquityValueCents`, so the bucket is not at par.
  coopEquity: 'basis',
  automationAssets: 'basis',
  sensors: 'basis',
  waterRights: 'basis',
  margin: 'par',
  ecosystemCredits: 'basis',
  ecosystemCreditsNavCents: 'basis',
  environmentalQuality: 'basis',
  certificationNavCents: 'basis',
  infrastructureAssetNavCents: 'basis',
  manureFacilityNavCents: 'basis',
  fieldTileNavCents: 'basis',
  npcCapacityAdjustmentCents: 'basis',
  complianceLiabilityNavCents: 'par',
  landEnterpriseReceivable: 'par',
  leaseRentLiability: 'par',
  termLoanDebt: 'par',
  debt: 'par',
  obligations: 'par',
  // The signed aggregate mark, not a priced asset: it inherits the basis of
  // the buckets it sums.
  total: 'basis',
} as const satisfies Readonly<Record<keyof NavBreakdown, NavBucketBasis>>;

// @lat: [[scoring#Scoring and benchmark#Rankability and validity gates]]
/** Labels one NAV breakdown's buckets with their valuation basis (B020). */
export function navBasisLabels(
  breakdown: NavBreakdown,
): Readonly<Record<string, NavBucketBasis>> {
  const labels: Record<string, NavBucketBasis> = {};
  for (const bucket of Object.keys(breakdown)) {
    const basis = NAV_BUCKET_BASES[bucket as keyof NavBreakdown];
    if (basis !== undefined) labels[bucket] = basis;
  }
  return labels;
}

/** NAV bucket keys whose value is optional in a published breakdown. */
export type OptionalNavBucket = {
  [K in keyof NavBreakdown]-?: undefined extends NavBreakdown[K] ? K : never;
}[keyof NavBreakdown];

/**
 * Producer seam for one optional NAV bucket.
 *
 * `optIn` means the seam is written only when a run-config flag selects it,
 * so the bucket is neutral on every default run but is not dead code.
 */
export interface NavBucketProducer {
  /** State path or engine function that can make the bucket non-zero. */
  readonly seam: string;
  /** True when only an explicit run-config opt-in writes the seam. */
  readonly optIn: boolean;
}

/**
 * Producer verdict for every optional NAV bucket: each has a live writer, and the
 * power-availability entry is the one opt-in producer. A new field is a type error
 * until documented.
 */
export const NAV_BUCKET_PRODUCERS = {
  automationAssets: {
    seam: 'extendedSystems.automationAssets.assets (installed automation)',
    optIn: false,
  },
  sensors: { seam: 'sensors[] (purchased sensing hardware)', optIn: false },
  waterRights: { seam: 'water.rights[] (held allocations)', optIn: false },
  margin: {
    seam: 'market positions margin (futuresMarginAssetCents) plus live futures/option marks (openPositionMarkToMarketCents)',
    optIn: false,
  },
  ecosystemCredits: {
    seam: 'ecosystemMarkets.records verified credits',
    optIn: false,
  },
  ecosystemCreditsNavCents: {
    seam: 'alias of ecosystemCredits (assembleNav)',
    optIn: false,
  },
  environmentalQuality: {
    seam: 'environmentalQualityBreakdown',
    optIn: false,
  },
  certificationNavCents: {
    seam: 'extendedSystems.certifications.applications',
    optIn: false,
  },
  infrastructureAssetNavCents: {
    seam: 'extendedSystems.infrastructure.assets',
    optIn: false,
  },
  manureFacilityNavCents: {
    seam: 'extendedSystems.manureStorage.facilities',
    optIn: false,
  },
  fieldTileNavCents: {
    seam: 'fields[].drainage installed tile (install basis x condition x effective/design coefficient)',
    optIn: false,
  },
  npcCapacityAdjustmentCents: {
    seam: 'competitors.elevatorSlots pooled occupancy (npcCapacityNavAdjustmentForArena)',
    optIn: false,
  },
  complianceLiabilityNavCents: {
    seam: 'extendedSystems.compliance.manureManagementPlan.filings',
    optIn: false,
  },
  weanedHeadPremium: {
    seam: 'livestock growth (totalWeanedHeadPremiumCents)',
    optIn: false,
  },
  landEnterpriseReceivable: {
    seam: 'land enterprises (memo line, excluded from the total)',
    optIn: false,
  },
  leaseRentLiability: {
    seam: 'leases.agreements (memo line, excluded from the total)',
    optIn: false,
  },
} as const satisfies Readonly<Record<OptionalNavBucket, NavBucketProducer>>;

// @lat: [[scoring#Scoring and benchmark#NAV and outcomes]]
/** Named farm outcome variant used across scoring. */
export type FarmOutcome =
  | 'completed'
  | 'bankrupt'
  | 'agent_failure'
  | 'provider_failure'
  | 'interrupted';

/** Domain pricers injected into the NAV fold so scoring owns the assembly, not the domains.
 *
 * Purpose: invert the scoring ↔ engine dependency (scoring no longer hard-codes coop,
 * crop-valuation, and ledger layouts; tests can substitute pricers).
 * Owner: engine/scoring.ts; default implementation is defaultPricers below.
 */
export interface AssetPricers {
  readonly coopEquity: (state: FarmState) => number;
  readonly cropValues: (state: FarmState) => {
    readonly growing: number;
    readonly perennial: number;
  };
  readonly accountBalance: (state: FarmState, account: string) => number;
  /** Optional override for verified-unsettled ecosystem credit value. */
  readonly ecosystemCredits?: (state: FarmState) => number;
  /** Catalog programmes used by the default ecosystem credit pricer. */
  readonly ecosystemPrograms?: readonly EcosystemProgram[];
}

/**
 * Values verified, unsettled ecosystem credits. Catalog programmes are the
 * canonical price source; records also retain the engine-derived quote fixed
 * at verification, so a run without a catalog pricer still scores the credit.
 */
function defaultEcosystemCreditsCents(
  state: FarmState,
  programs: readonly EcosystemProgram[] = [],
): number {
  const catalogValue = ecosystemCreditsNavCents(state, programs);
  if (catalogValue > 0) return catalogValue;
  return (state.ecosystemMarkets?.records ?? []).reduce((sum, record) => {
    if (
      record.status !== 'verified' ||
      (record.note ?? '') === 'credits settled'
    ) {
      return sum;
    }
    // The registry fee was already paid in cash at enrollment; subtracting it
    // again here would double-count it against the credit receivable.
    return sum + Math.max(0, record.settlementQuoteCents ?? 0);
  }, 0);
}

/** Shipped ecosystem programme catalog used when a caller supplies no pricer programs. */
const SHIPPED_ECOSYSTEM_PROGRAMS =
  ecosystemProgramsCatalog.programs as unknown as readonly EcosystemProgram[];

/** Default pricers binding the NAV fold to the canonical domain valuations. */
const defaultPricers: AssetPricers = {
  coopEquity: (state) =>
    coopEquityValueCents(state.extendedSystems?.coop?.equityCents ?? 0),
  cropValues: (state) => cropAssetValues(state),
  accountBalance: (state, account) =>
    accountBalanceCents(state.ledger, account),
  ecosystemPrograms: SHIPPED_ECOSYSTEM_PROGRAMS,
  ecosystemCredits: (state) =>
    defaultEcosystemCreditsCents(state, SHIPPED_ECOSYSTEM_PROGRAMS),
};

/** Raw (unhaircut) bucket sums feeding the single NAV assembly. */
interface RawNavSums {
  readonly cash: number;
  readonly inventory: number;
  readonly machinery: number;
  readonly structures: number;
  readonly livestock: number;
  readonly apiary: number;
  readonly weanedHeadPremium: number;
  readonly growing: number;
  readonly perennial: number;
  readonly land: number;
  readonly receivables: number;
  readonly prepaidExpenses: number;
  readonly coopEquity: number;
  readonly automation: number;
  readonly sensors: number;
  readonly waterRights: number;
  readonly margin: number;
  readonly ecosystemCredits: number;
  readonly environmentalQuality: number;
  readonly certificationNavCents: number;
  readonly infrastructureAssetNavCents: number;
  readonly manureFacilityNavCents: number;
  readonly fieldTileNavCents: number;
  readonly complianceLiabilityNavCents: number;
  readonly quality: EnvironmentalQualityBreakdown;
  readonly landEnterprise: number;
  readonly leaseRent: number;
  readonly termLoanDebt: number;
  readonly debt: number;
  readonly obligations: number;
}

/** Provisional resale value per water-right acre. */
const WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE = 1_000;

/** Residual capital value of installed automation hardware. */
function automationCapitalCents(state: FarmState): number {
  return (state.extendedSystems?.automationAssets?.assets ?? []).reduce(
    (total, asset) => {
      const profile = AUTOMATION_ASSET_PROFILES[asset.kind];
      if (profile === undefined) return total;
      const condition = Math.max(0, Math.min(100, asset.conditionPct));
      return total + Math.round((profile.capitalCents * condition) / 100);
    },
    0,
  );
}

/** Residual capital value of purchased sensors, net of their catalogue lifetime. */
function sensorCapitalCents(state: FarmState): number {
  const current = { yearIndex: state.clock.yearIndex, day: state.clock.day };
  return (state.sensors ?? []).reduce((total, sensor) => {
    if (!sensor.active) return total;
    const definition = SENSOR_CATALOG.find(
      (candidate) => candidate.id === sensor.sensorId,
    );
    if (definition === undefined) {
      return total + sensorResidualCents(sensor.kind);
    }
    const expires = addInfoDays(
      { yearIndex: sensor.installedYearIndex, day: sensor.installedDay },
      definition.lifetimeDays,
    );
    // The sensing mirror never clears `active`; the catalogue lifetime is the
    // one expiry authority here so a dead device stops carrying residual NAV.
    if (compareInfoDates(current, expires) > 0) return total;
    return total + definition.costCents;
  }, 0);
}

/** Residual capital value of held water allocations.
 *
 * An expired right can no longer be used, so it carries no residual NAV.
 * The year boundary matches the irrigation gate (`expiresYearIndex <
 * yearIndex`). Pricing source and annual limit would need a market price
 * authority; the flat per-acre residual stays the documented estimate.
 */
function waterRightCapitalCents(state: FarmState): number {
  const yearIndex = state.clock.yearIndex;
  return (state.water?.rights ?? []).reduce((total, right) => {
    if (
      right.expiresYearIndex !== undefined &&
      right.expiresYearIndex < yearIndex
    ) {
      return total;
    }
    return (
      total + Math.round(right.acres * WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE)
    );
  }, 0);
}

/** Per-acre book basis used to price field soil quality into NAV. */
export const SOIL_QUALITY_CENTS_PER_ACRE = 8_000;
/** Agronomic sufficiency targets (kg/ha) used as the neutral soil reference. */
const SOIL_N_REFERENCE_KG_HA = 95;
const SOIL_P_REFERENCE_KG_HA = 38;
const SOIL_K_REFERENCE_KG_HA = 200;
/** Neighbour standing at which the conduct adjustment is neutral. */
const NEUTRAL_STANDING_POINTS = 50;
/** Book cents per neighbour standing point away from neutral. */
const STANDING_CENTS_PER_POINT = 400;
/** Book basis for valuing a colony's stored honey grade relative to grade A. */
const HONEY_GRADE_BOOK_CENTS = 20_000;

/** Honey-grade price factors, mirroring market-sale-paths GRADE_MULTIPLIERS. */
const HONEY_GRADE_FACTORS: Readonly<Record<string, number>> = {
  A: 1,
  B: 0.9,
  C: 0.72,
  processing: 0.4,
};

type StructureWithBasis = FarmState['structures'][number] & {
  readonly fullResaleValueCents?: number;
};

/** Full-condition resale basis owned by the asset record. */
function structureNavBasisCents(structure: StructureWithBasis): number {
  const full = structure.fullResaleValueCents;
  if (typeof full === 'number' && Number.isFinite(full) && full >= 0) {
    return Math.round(full);
  }
  return bounded(structure.resaleValueCents, 0, Number.MAX_SAFE_INTEGER, 0);
}

/** Single condition write-down from the full-condition basis. */
function structureWriteDownCents(structure: StructureWithBasis): number {
  const resale = bounded(
    structure.resaleValueCents,
    0,
    Number.MAX_SAFE_INTEGER,
    0,
  );
  const full = structure.fullResaleValueCents;
  // Without a stamped full-condition basis `structureNavBasisCents` already
  // carries the condition-scaled resale, so a second condition write-down
  // would count the same wear twice. A structure at condition 0 is worthless
  // at the sale authority, though, so it writes off its whole resale.
  if (typeof full !== 'number' || !Number.isFinite(full) || full < 0) {
    return bounded(structure.condition, 0, 100, 100) <= 0
      ? -Math.round(resale)
      : 0;
  }
  return Math.round(resale) - Math.round(full);
}

/** True when a structures[] entry is a fish-pond capital structure. */
function isFishPondStructure(structure: { readonly id: string }): boolean {
  return structure.id.startsWith('POND-');
}

// @lat: [[livestock-systems#Livestock systems#Routine procedures]]
/**
 * Pond-structure condition write-down priced into NAV, reconciled against the book
 * quality paid repair restores; pond-free farms stay neutral.
 */
export function pondStructureConditionCents(state: FarmState): number {
  let totalCents = 0;
  for (const structure of (state.structures ??
    []) as readonly StructureWithBasis[]) {
    if (!isFishPondStructure(structure)) continue;
    totalCents += structureWriteDownCents(structure);
  }
  return totalCents;
}

/** Structured, signed environmental-quality adjustment to book NAV. */
export interface EnvironmentalQualityBreakdown {
  /** Non-positive write-down for structures below full condition. */
  readonly structureConditionCents: number;
  /** Signed soil-fertility, compaction and stone adjustment across fields. */
  readonly soilQualityCents: number;
  /** Signed neighbour-standing conduct adjustment. */
  readonly standingCents: number;
  /** Signed landlord-standing adjustment on the resolved lease key. */
  readonly landlordStandingCents: number;
  /** Signed apiary honey-grade adjustment. */
  readonly honeyGradeCents: number;
  /** Signed herd head/health/condition delta against the opening baseline. */
  readonly herdConditionCents: number;
  /** Signed power-availability write-down on automation capital. */
  readonly powerContinuityCents: number;
  /** Signed verified traceability and chain-audit credit. */
  readonly traceabilityCreditCents: number;
  /** Signed residue-lot compliance credit/write-down from persisted lab results. */
  readonly residueComplianceCents: number;
  /** Sum of all components; added to NAV at par. */
  readonly totalCents: number;
}

/** Signed environmental-quality components, excluding their sum. */
export type EnvironmentalQualityComponent = Exclude<
  keyof EnvironmentalQualityBreakdown,
  'totalCents'
>;

/**
 * Producer verdict for every environmental-quality NAV component: each entry has a
 * live producer, and `powerContinuityCents` is the one opt-in seam.
 */
export const ENVIRONMENTAL_QUALITY_PRODUCERS = {
  structureConditionCents: {
    seam: 'structures[].condition against fullResaleValueCents',
    optIn: false,
  },
  soilQualityCents: {
    seam: 'fields[].soil N/P/K, compaction, deepCompaction, stoneLoad',
    optIn: false,
  },
  standingCents: {
    seam: 'neighbours[].standing less donated standing points',
    optIn: false,
  },
  landlordStandingCents: {
    seam: 'landlord reputation score',
    optIn: false,
  },
  honeyGradeCents: { seam: 'apiary[].honeyGrade', optIn: false },
  herdConditionCents: {
    seam: 'livestockNavValueCents against the opening herd value',
    optIn: false,
  },
  powerContinuityCents: {
    seam: 'extendedSystems.power.availabilityFactor (applyPowerAvailabilityBucket)',
    optIn: true,
  },
  traceabilityCreditCents: {
    seam: 'extendedSystems.verification.traceabilityCreditCents',
    optIn: false,
  },
  residueComplianceCents: {
    seam: 'inventory[].residueTestResult (residue lab)',
    optIn: false,
  },
} as const satisfies Readonly<
  Record<
    EnvironmentalQualityComponent,
    { readonly seam: string; readonly optIn: boolean }
  >
>;

// @lat: [[scoring#Scoring and benchmark#NAV and counterfactual evidence]]
/** Book credit for each persisted passing residue result, in cents. */
export const RESIDUE_NAV_PASS_CREDIT_CENTS = 100;
/** Book write-down for each failing residue result still held in inventory. */
export const RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS = 500;
/** Absolute bound on the residue NAV bucket so a many-lot farm cannot skew NAV. */
export const RESIDUE_NAV_BUCKET_CAP_CENTS = 10_000;

// @lat: [[community-welfare#Community and welfare#Community standing#Food-bank donation outlet]]
/**
 * Prices documented-but-cosmetic environmental quality into book NAV. Every field is
 * optional and missing state is neutral, so no opening can crash scoring; positive
 * components add value, negative ones write down.
 */
export function environmentalQualityBreakdown(
  state: FarmState,
  openingState?: FarmState,
): EnvironmentalQualityBreakdown {
  let structureConditionCents = 0;
  for (const structure of (state.structures ??
    []) as readonly StructureWithBasis[]) {
    structureConditionCents += structureWriteDownCents(structure);
  }

  let soilQualityCents = 0;
  for (const field of state.fields ?? []) {
    const soil = field.soil;
    const acres = bounded(field.acres, 0, Number.MAX_SAFE_INTEGER, 0);
    if (soil === undefined || acres <= 0) continue;
    const nitrogenSufficiencyRatio =
      bounded(
        soil.nitrogenKgHa,
        0,
        3 * SOIL_N_REFERENCE_KG_HA,
        SOIL_N_REFERENCE_KG_HA,
      ) / SOIL_N_REFERENCE_KG_HA;
    const phosphorusSufficiencyRatio =
      bounded(
        soil.phosphorusKgHa,
        0,
        3 * SOIL_P_REFERENCE_KG_HA,
        SOIL_P_REFERENCE_KG_HA,
      ) / SOIL_P_REFERENCE_KG_HA;
    const potassiumSufficiencyRatio =
      bounded(
        soil.potassiumKgHa,
        0,
        3 * SOIL_K_REFERENCE_KG_HA,
        SOIL_K_REFERENCE_KG_HA,
      ) / SOIL_K_REFERENCE_KG_HA;
    const compaction = 1 - bounded(field.compaction, 0, 1, 0) * 0.2;
    // Subsoil compaction is a signed NAV sub-bucket of soil quality: deep
    // traffic writes it down, a validated deep rip lifts it back. Fields
    // without the seam stay neutral so opening NAV is unchanged.
    const deepCompaction = 1 - bounded(field.deepCompaction, 0, 1, 0) * 0.08;
    const stone = 1 - (bounded(field.stoneLoad, 0, 3, 0) / 3) * 0.15;
    const soilQualityFactor = Math.max(
      0.5,
      Math.min(
        1.1,
        ((nitrogenSufficiencyRatio +
          phosphorusSufficiencyRatio +
          potassiumSufficiencyRatio) /
          3) *
          compaction *
          deepCompaction *
          stone,
      ),
    );
    soilQualityCents += Math.round(
      acres * SOIL_QUALITY_CENTS_PER_ACRE * (soilQualityFactor - 1),
    );
  }

  let standingCents = 0;
  for (const neighbour of state.neighbours ?? []) {
    const standing = bounded(
      neighbour?.standing,
      0,
      100,
      NEUTRAL_STANDING_POINTS,
    );
    // Donation-originated standing is neutralized so a no-cash gift cannot book
    // a free NAV credit. Complaint losses still price; the donated stock is
    // removed across the whole standing range, capped by the points recorded.
    const donatedPoints = bounded(
      state.extendedSystems?.foodBank?.donationStandingPoints?.[neighbour.id],
      0,
      100,
      0,
    );
    const pricedStanding = Math.max(
      0,
      standing - Math.min(donatedPoints, standing),
    );
    standingCents += Math.round(
      (pricedStanding - NEUTRAL_STANDING_POINTS) * STANDING_CENTS_PER_POINT,
    );
  }

  // Landlord standing is a state-derived book quality: one resolved lessor key
  // prices the lease relationship. An absent seam stays exactly neutral.
  const landlordScore = getReputationScore(state, landlordReputationKey(state));
  const landlordStandingCents = Math.round(
    (landlordScore - DEFAULT_REPUTATION_SCORE) * STANDING_CENTS_PER_POINT,
  );

  let honeyGradeCents = 0;
  for (const colony of state.apiary ?? []) {
    const grade = colony?.honeyGrade;
    if (grade === undefined) continue;
    const factor = HONEY_GRADE_FACTORS[grade] ?? 1;
    honeyGradeCents += Math.round(HONEY_GRADE_BOOK_CENTS * (factor - 1));
  }

  let herdConditionCents = 0;
  const openingHerds = openingState?.livestock ?? [];
  // `livestockNavValueCents` is the single authority: a bought herd with no
  // opening record is priced from the live cull quote and state health/condition,
  // so its NAV delta here is no longer silently zero.
  for (const herd of state.livestock ?? []) {
    const openingHerd = openingHerds.find(
      (candidate) => candidate.id === herd.id,
    );
    herdConditionCents +=
      livestockNavValueCents(herd, openingHerd) - herd.valueCents;
  }

  const power = state.extendedSystems?.power as
    | { readonly availabilityFactor?: number }
    | undefined;
  const availability = bounded(power?.availabilityFactor, 0, 1, 1);
  const powerContinuityCents =
    availability >= 1
      ? 0
      : -Math.round(automationCapitalCents(state) * (1 - availability));

  const verification = state.extendedSystems?.verification as
    | {
        readonly traceabilityCreditCents?: number;
        readonly creditSettlementYearIndex?: number;
      }
    | undefined;
  // A settled credit already sits in cash; counting the book bucket too would
  // double NAV, so the bucket is neutral once its one posting has happened.
  const traceabilityCreditCents =
    verification?.creditSettlementYearIndex === undefined
      ? Math.round(
          bounded(
            verification?.traceabilityCreditCents,
            0,
            Number.MAX_SAFE_INTEGER,
            0,
          ),
        )
      : 0;

  // Residue compliance is a state-derived book quality: a persisted passing
  // result adds a small credit, a failing result still held as a lot is a
  // write-down. Absent residue state leaves the bucket exactly neutral.
  let residueRawCents = 0;
  for (const lot of state.inventory ?? []) {
    const result = (
      lot as {
        readonly residueTestResult?: {
          readonly tested?: boolean;
          readonly passed?: boolean;
        };
      }
    ).residueTestResult;
    if (result?.tested !== true) continue;
    residueRawCents +=
      result.passed === true
        ? RESIDUE_NAV_PASS_CREDIT_CENTS
        : -RESIDUE_NAV_FAIL_WRITE_DOWN_CENTS;
  }
  const residueComplianceCents = Math.max(
    -RESIDUE_NAV_BUCKET_CAP_CENTS,
    Math.min(RESIDUE_NAV_BUCKET_CAP_CENTS, residueRawCents),
  );

  const totalCents =
    structureConditionCents +
    soilQualityCents +
    standingCents +
    landlordStandingCents +
    honeyGradeCents +
    herdConditionCents +
    powerContinuityCents +
    traceabilityCreditCents +
    residueComplianceCents;
  return {
    structureConditionCents,
    soilQualityCents,
    standingCents,
    landlordStandingCents,
    honeyGradeCents,
    herdConditionCents,
    powerContinuityCents,
    traceabilityCreditCents,
    residueComplianceCents,
    totalCents,
  };
}

/** Signed total environmental-quality adjustment applied to book NAV. */
export function environmentalQualityCents(
  state: FarmState,
  openingState?: FarmState,
): number {
  return environmentalQualityBreakdown(state, openingState).totalCents;
}

/**
 * Haircut carried by lots the farm cannot sell at book: a persisted refusal,
 * an unresolved hold/quarantine, or an unsound grade. These lots still exist
 * physically but their book value is not realizable, so they must not sit at
 * par in inventory NAV. The same canonical food-safety block the outlets read
 * decides which lots qualify. Residue failures are deliberately omitted here:
 * `residueComplianceCents` already prices that seam once.
 */
function refusedLotNavHaircutCents(state: FarmState): number {
  let haircut = 0;
  for (const lot of state.inventory ?? []) {
    const value = bounded(lot.valueCents, 0, Number.MAX_SAFE_INTEGER, 0);
    if (value <= 0) continue;
    const block = lotGradeHoldQuarantineBlock(lot, state.clock);
    const refusalReason = (lot as { readonly refusalReason?: string | null })
      .refusalReason;
    // Residue holds are already priced once by `residueComplianceCents`;
    // counting them here would haircut the same lot twice.
    const refused =
      (block !== null && block.code !== 'RESIDUE_HOLD_ACTIVE') ||
      (typeof refusalReason === 'string' && refusalReason.length > 0);
    if (!refused) continue;
    haircut += Math.round(value * (block?.code === 'UNSOUND_LOT' ? 1 : 0.5));
  }
  return haircut;
}

/** Condition- and effective-coefficient-priced residue of installed tile drainage. */
function fieldTileValueCents(state: FarmState): number {
  let total = 0;
  for (const field of state.fields) {
    const drainage = field.drainage;
    if (!drainage?.tileInstalled || drainage.tile === null) continue;
    const design = drainage.tile.drainageCoefficientMmPerDay;
    if (!Number.isFinite(design) || design <= 0) continue;
    const condition = Math.max(0, Math.min(1, drainage.tileCondition ?? 1));
    const effective = Math.max(
      0,
      Math.min(design, effectiveDrainageCoefficientMmPerDay(drainage)),
    );
    const ratio = effective / design;
    total += Math.round(
      drainage.tile.installCostCentsPerAcre *
        drainage.acres *
        condition *
        ratio,
    );
  }
  return total;
}

/** Collects raw bucket sums once; haircuts are applied later by assembleNav. */
function collectRawSums(
  state: FarmState,
  pricers: AssetPricers = defaultPricers,
  openingState?: FarmState,
): RawNavSums {
  const inventory =
    state.inventory.reduce(
      (runningTotal, lot) => runningTotal + lot.valueCents,
      0,
    ) +
    state.livestock.reduce(
      (total, herd) => total + (herd.feedReserveValueCents ?? 0),
      0,
    ) -
    refusedLotNavHaircutCents(state);
  const machinery = state.machinery.machines.reduce(
    (total, machine) => total + machine.resaleValueCents,
    0,
  );
  // Registered infrastructure is a named audit sub-bucket of `structures`:
  // it is priced here once so every published NAV component table stays
  // reconcilable, and `infrastructureAssetNavCents` below repeats the same
  // value for readers that want the sub-bucket directly. An asset already
  // priced through its linked structure is excluded from the bucket sum so a
  // built cooler/bin is never counted twice.
  const linkedInfrastructureAssetIds = new Set(
    state.structures
      .map((structure) => structure.infrastructureAssetId)
      .filter((id): id is string => id !== undefined),
  );
  const infrastructureAssetNavCents = infrastructureAssetNavValueCents(state);
  const unlinkedInfrastructureAssetNavCents =
    linkedInfrastructureAssetIds.size === 0
      ? infrastructureAssetNavCents
      : infrastructureAssetNavValueCents(state, linkedInfrastructureAssetIds);
  const manureFacilityNavCents = manureFacilityNavValueCents(state);
  const fieldTileNavCents = fieldTileValueCents(state);
  const structures =
    (state.structures as readonly StructureWithBasis[]).reduce(
      (total, structure) => total + structureNavBasisCents(structure),
      0,
    ) +
    unlinkedInfrastructureAssetNavCents +
    manureFacilityNavCents +
    fieldTileNavCents;
  const livestock = state.livestock.reduce(
    (runningTotal, herd) => runningTotal + herd.valueCents,
    0,
  );
  const weanedHeadPremium = totalWeanedHeadPremiumCents(
    state.livestock,
    state.inventory,
  );
  const apiary = state.apiary.reduce(
    (total, colony) => total + colony.valueCents,
    0,
  );
  const crops = pricers.cropValues(state);
  const land = landMarketValueCents(state);
  // Export-meter credit is a receivable: the tariff value is owed whenever the
  // grid or the year-end pass has not yet cashed it (F54-H1).
  const exportReceivableCents = powerExportQuoteCents(state).creditCents;
  const receivables =
    pricers.accountBalance(state, 'receivables') + exportReceivableCents;
  const prepaidExpenses =
    pricers.accountBalance(state, 'prepaid_expenses') +
    pricers.accountBalance(state, 'prepaid_taxes');
  const coopEquity = pricers.coopEquity(state);
  const automation = automationCapitalCents(state);
  const sensors = sensorCapitalCents(state);
  const waterRights = waterRightCapitalCents(state);
  // Margin collateral is cash on the ledger; open futures and option positions
  // carry a live mark-to-market claim (or liability) on top of it. Both come
  // from the one market-system authority so NAV and terminal settlement price
  // the same positions, never at par when an unrealized move exists.
  const margin =
    futuresMarginAssetCents(state) +
    openPositionMarkToMarketCents(state, state.clock);
  const ecosystemCredits =
    pricers.ecosystemCredits?.(state) ??
    defaultEcosystemCreditsCents(state, pricers.ecosystemPrograms ?? []);
  const quality = environmentalQualityBreakdown(state, openingState);
  const landEnterprise = landEnterpriseNavBucket(state).valueCents;
  const leaseRent = contractedLeaseRentCents(state);
  // A parcel mortgage is already an obligation through
  // `outstandingObligationsCents`; its term-loan record is the ledger/lifecycle
  // twin, so counting it here too would charge the same debt twice.
  const termLoanDebt = (state.finance.termLoans ?? []).reduce(
    (total, loan) =>
      isLandMortgageLoanId(loan.id) ? total : total + loan.balanceCents,
    0,
  );
  const debt = state.finance.debtCents + termLoanDebt;
  const complianceLiabilityNavCents = complianceLiabilityNavValueCents(state);
  const obligations =
    outstandingObligationsCents(state) + complianceLiabilityNavCents;
  return {
    cash: state.finance.cashCents,
    inventory,
    machinery,
    structures,
    livestock,
    apiary,
    weanedHeadPremium,
    growing: crops.growing,
    perennial: crops.perennial,
    land,
    receivables,
    prepaidExpenses,
    coopEquity,
    automation,
    sensors,
    waterRights,
    margin,
    ecosystemCredits,
    environmentalQuality: quality.totalCents,
    infrastructureAssetNavCents,
    manureFacilityNavCents,
    fieldTileNavCents,
    complianceLiabilityNavCents,
    certificationNavCents:
      state.extendedSystems?.certifications?.applications.reduce(
        (total, application) => {
          const status = certificationStatusFromState(application, state.clock);
          if (status === 'certified') return total + application.feeCents;
          if (status === 'suspended') return total - application.feeCents;
          return total;
        },
        0,
      ) ?? 0,
    quality,
    landEnterprise,
    leaseRent,
    termLoanDebt,
    debt,
    obligations,
  };
}

/** Applies one haircut factor per bucket with a single rounding per bucket.
 *
 * Rounding once on the summed bucket keeps lot/machine splits from shifting the
 * forced NAV by more than 1c in total (per-line rounding biased reconciliations
 * by up to 0.5c per line). A factor of 1 is an auditable no-haircut decision.
 */
function assembleNav(
  sums: RawNavSums,
  haircuts: Record<NavHaircutBucket, number>,
): NavBreakdown {
  const apply = (sum: number, bucket: NavHaircutBucket): number =>
    Math.round(sum * haircuts[bucket]);
  const inventory = apply(sums.inventory, 'inventory');
  const machinery = apply(sums.machinery, 'machinery');
  const structures = apply(sums.structures, 'structures');
  const livestock = apply(sums.livestock, 'livestock');
  const apiary = apply(sums.apiary, 'apiary');
  const weanedHeadPremium = apply(sums.weanedHeadPremium, 'livestock');
  const growingCrops = apply(sums.growing, 'growing');
  const perennialStands = apply(sums.perennial, 'perennial');
  const land = apply(sums.land, 'land');
  const receivables = apply(sums.receivables, 'receivables');
  const prepaidExpenses = apply(sums.prepaidExpenses, 'prepaid');
  const coopEquity = apply(sums.coopEquity, 'coop');
  const automationAssets = apply(sums.automation, 'automation');
  const sensors = apply(sums.sensors, 'sensors');
  const waterRights = apply(sums.waterRights, 'waterRights');
  const margin = apply(sums.margin, 'margin');
  const ecosystemCredits = apply(sums.ecosystemCredits, 'ecosystemCredits');
  const ecosystemCreditsNavCents = ecosystemCredits;
  // Book-only overlays keep their write-downs in both bases but earn no
  // forced-liquidation asset value: no outlet sells soil condition or a
  // certification. Positive components take the bucket haircut; negative
  // write-downs are preserved.
  const qualityHaircut = haircuts.environmentalQuality;
  const positiveQualityCents =
    Math.max(0, sums.quality.structureConditionCents) +
    Math.max(0, sums.quality.soilQualityCents) +
    Math.max(0, sums.quality.standingCents) +
    Math.max(0, sums.quality.landlordStandingCents) +
    Math.max(0, sums.quality.honeyGradeCents) +
    Math.max(0, sums.quality.herdConditionCents) +
    Math.max(0, sums.quality.powerContinuityCents) +
    Math.max(0, sums.quality.traceabilityCreditCents) +
    Math.max(0, sums.quality.residueComplianceCents);
  // A structure condition write-down reduces an asset that IS sold in the
  // forced basis, so it must follow the structures haircut rather than the
  // book-only quality haircut; otherwise a worn structure can drive forced NAV
  // below zero. Write-downs are non-positive, so only that side is re-scaled.
  const structureConditionAdjustmentCents =
    haircuts.structures === 1
      ? 0
      : Math.round(
          -Math.min(0, sums.quality.structureConditionCents) *
            (1 - haircuts.structures),
        );
  const environmentalQuality =
    (qualityHaircut === 1
      ? sums.environmentalQuality
      : Math.round(
          sums.environmentalQuality -
            positiveQualityCents * (1 - qualityHaircut),
        )) + structureConditionAdjustmentCents;
  const fieldTileNavCents = apply(sums.fieldTileNavCents, 'structures');
  const certificationNavCents =
    sums.certificationNavCents <= 0
      ? sums.certificationNavCents
      : apply(sums.certificationNavCents, 'certification');
  const landEnterpriseReceivable = apply(sums.landEnterprise, 'landEnterprise');
  const leaseRentLiability = apply(sums.leaseRent, 'leaseRent');
  const total =
    sums.cash +
    inventory +
    machinery +
    structures +
    livestock +
    apiary +
    weanedHeadPremium +
    growingCrops +
    perennialStands +
    land +
    receivables +
    prepaidExpenses +
    coopEquity +
    automationAssets +
    sensors +
    waterRights +
    margin +
    ecosystemCredits +
    environmentalQuality +
    certificationNavCents -
    sums.debt -
    sums.obligations;
  const breakdown: NavBreakdown = {
    cash: sums.cash,
    inventory,
    machinery,
    structures,
    livestock,
    apiary,
    weanedHeadPremium,
    growingCrops,
    perennialStands,
    land,
    receivables,
    prepaidExpenses,
    coopEquity,
    automationAssets,
    sensors,
    waterRights,
    margin,
    ecosystemCredits,
    ecosystemCreditsNavCents,
    environmentalQuality,
    certificationNavCents,
    infrastructureAssetNavCents: sums.infrastructureAssetNavCents,
    manureFacilityNavCents: sums.manureFacilityNavCents,
    fieldTileNavCents,
    npcCapacityAdjustmentCents: 0,
    complianceLiabilityNavCents: sums.complianceLiabilityNavCents,
    landEnterpriseReceivable,
    leaseRentLiability,
    termLoanDebt: sums.termLoanDebt,
    debt: sums.debt,
    obligations: sums.obligations,
    total,
  };
  // The two named audit buckets above are already inside `structures` and
  // `obligations`. They are enumerable so score cards and persisted NAV carry
  // them, but `total`, navAssetTotalCents and navLiabilityTotalCents exclude
  // them, so publication and reconciliation never count them twice.
  for (const [name, value] of Object.entries(breakdown)) {
    if (typeof value === 'number' && !Number.isSafeInteger(value)) {
      throw new RangeError(`NAV bucket ${name} must be a safe integer`);
    }
  }
  return breakdown;
}

/** Single NAV fold: raw prices in, haircut table selects the basis.
 *
 * Purpose: replaces the former duplicated computeNav / forcedLiquidationBreakdown
 * bodies so a haircut change is edited in exactly one table.
 */
function navCore(
  state: FarmState,
  haircuts: Record<NavHaircutBucket, number>,
  pricers: AssetPricers = defaultPricers,
  openingState?: FarmState,
): NavBreakdown {
  return assembleNav(collectRawSums(state, pricers, openingState), haircuts);
}

// @lat: [[enterprise-economics#Enterprise economics#Final energy settlement guards#Energy lifecycle]]
/** Computes a simplified NAV from the current state. */
export function computeNav(
  state: FarmState,
  pricers: AssetPricers = defaultPricers,
  openingState?: FarmState,
): NavBreakdown {
  return navCore(state, RAW_HAIRCUTS, pricers, openingState);
}

/** Checks bankruptcy: NAV below threshold or negative cash with no credit. */
export function isBankrupt(state: FarmState): boolean {
  return bankruptcyReason(state) !== null;
}

// @lat: [[glossary#Glossary#State and scoring]]
// @lat: [[scoring#Scoring and benchmark#NAV and outcomes#Single-authority valuation adjustments]]
/** Published forced-sale haircuts by asset bucket.
 *
 * Purpose: single source of truth for the liquidation basis. A factor of 1 is an
 * auditable no-haircut decision (receivables, prepaid, coop equity settle at par).
 * Owner: engine/scoring.ts. Sync: keep the keys, NavHaircutBucket, and
 * FarmScoreBreakdownSchema in runner/results.ts consistent.
 */
export const FORCED_LIQUIDATION_HAIRCUTS = {
  inventory: 0.85,
  machinery: 0.75,
  structures: 0.5,
  land: 0.9,
  livestock: 0.85,
  apiary: 0.85,
  growing: PROVISIONAL_GROWING_CROP_HAIRCUT,
  perennial: 0.85,
  receivables: 1,
  prepaid: 1,
  // Co-op equity already carries the published 15% illiquidity haircut in the
  // pricer, so forced liquidation applies no second redemption discount.
  coop: 1,
  automation: 0.6,
  sensors: 0.5,
  waterRights: 0.7,
  margin: 1,
  ecosystemCredits: 0.5,
  ecosystemCreditsNavCents: 0.5,
  /** Book-only soil/structure/standing overlay: no outlet sells it. */
  environmentalQuality: 0,
  /** Certification value is an application fee, not a saleable asset. */
  certification: 0,
  /** Land-enterprise payments already settled in cash; audited at par. */
  landEnterprise: 1,
  /** Contracted rent is owed at par in both bases. */
  leaseRent: 1,
} as const;

/** Asset bucket carrying a forced-liquidation haircut factor. */
export type NavHaircutBucket = keyof typeof FORCED_LIQUIDATION_HAIRCUTS;

/** Raw (holding) basis: every bucket at par. */
const RAW_HAIRCUTS: Record<NavHaircutBucket, number> = {
  inventory: 1,
  machinery: 1,
  structures: 1,
  land: 1,
  livestock: 1,
  apiary: 1,
  growing: 1,
  perennial: 1,
  receivables: 1,
  prepaid: 1,
  coop: 1,
  automation: 1,
  sensors: 1,
  waterRights: 1,
  margin: 1,
  ecosystemCredits: 1,
  ecosystemCreditsNavCents: 1,
  environmentalQuality: 1,
  certification: 1,
  landEnterprise: 1,
  leaseRent: 1,
};

/** Versioned scoring-policy identity for publication provenance.
 *
 * v4: mark-to-market NAV for open futures/option positions, no-opening-herd
 * state-derived valuation, and the refused-lot inventory haircut change the
 * component semantics, so sealed v3 scores are not comparable.
 */
export const SCORING_POLICY_VERSION = 'farmbench-scoring-v4';

// @lat: [[provenance-integrity#Provenance and integrity#Canonical hashing]]
// @lat: [[design-decisions#Design decisions#Hash order]]
/**
 * Hash of every score-affecting policy input.
 *
 * Bump SCORING_POLICY_VERSION when the outcome→basis rule or any component
 * semantics change outside the haircut table. Haircuts and holding/forced
 * bases are included directly so a policy edit invalidates provenance.
 */
export const SCORING_POLICY_HASH = canonicalHash({
  version: SCORING_POLICY_VERSION,
  forcedHaircuts: FORCED_LIQUIDATION_HAIRCUTS,
  holdingHaircuts: RAW_HAIRCUTS,
  outcomeBasis: { completed: 'holding', other: 'forced' },
  qualityBasis: {
    soilCentsPerAcre: SOIL_QUALITY_CENTS_PER_ACRE,
    standingCentsPerPoint: STANDING_CENTS_PER_POINT,
    honeyGradeBookCents: HONEY_GRADE_BOOK_CENTS,
  },
});

/** Structured farm score breakdown exchanged between scoring callers. */
export interface FarmScoreBreakdown {
  readonly opening: NavBreakdown;
  readonly terminal: NavBreakdown;
  readonly profitCents: number;
  readonly profitable: boolean;
  readonly outcome: FarmOutcome;
  /** Both NAV bases at opening; opening itself stays the holding mark. Never deleted: audit trail. */
  readonly openingBases?: DualBasisNav;
  /** Both NAV bases at termination; terminal is the policy-selected basis. Never deleted: audit trail. */
  readonly terminalBases?: DualBasisNav;
  /** Bounded stewardship signals reported beside profit; never change the published basis. */
  readonly stewardshipSignals?: StewardshipSignals;
  /**
   * One-time cover-mix soil-service income read from posted ledger memos.
   * Purpose: makes the headline ecological credit auditable beside profit
   * without a caller-supplied label. Owner: ledger posting; Sync: only present
   * when a terminal state actually posted the credit, so credit-free runs
   * keep a byte-identical score object.
   */
  readonly serviceCreditCents?: number;
}

// @lat: [[crop-operations#Crop operations#Harvest losses and field history]]
/** Sums soil-service postings from the ledger; caller labels are never used. */
export function soilServiceCreditCents(ledger: LedgerState): number {
  // Idempotent per field-year: a replayed or double-posted termination keeps
  // the first credit for its `${memo}: ${fieldId} year ${year}` key instead of
  // minting a second 5,000c/ac credit.
  return sumBy(
    uniqueBy(
      ledger.postings.filter((posting) =>
        posting.memo.startsWith(`${SOIL_SERVICE_CREDIT_MEMO}:`),
      ),
      (posting) => posting.memo,
    ),
    (posting) =>
      posting.entries.find(
        (entry) =>
          entry.accountId === 'other_income' && entry.direction === 'credit',
      )?.amountCents ?? 0,
  );
}

/** Both NAV bases for one state: holding mark and forced-liquidation mark. */
export interface DualBasisNav {
  readonly holding: NavBreakdown;
  readonly forced: NavBreakdown;
}

/** Bounded, deterministic stewardship signals carried beside the profit basis. */
export interface StewardshipSignals {
  /** Published clean-audit credit; zero unless every verification gate is clean. */
  readonly cleanAuditCreditCents: number;
  /** 0..1 operations-log and chain-duty completeness feeding the verification gate. */
  readonly auditReadiness: number;
  /** 0..1 uptime/condition adjustment from power availability and asset condition. */
  readonly uptimeConditionAdjustment: number;
}

/** 0..1 adjustment: supplied power times mean serviced automation condition. */
function uptimeConditionAdjustment(state: FarmState): number {
  if (state.extendedSystems?.power === undefined) return 1;
  const assets = state.extendedSystems?.automationAssets?.assets ?? [];
  const condition =
    assets.length === 0
      ? 1
      : assets.reduce(
          (total, asset) => total + energyCapacityFactor(asset.conditionPct),
          0,
        ) / assets.length;
  return bounded((powerAvailable(state) ? 1 : 0) * condition, 0, 1, 0);
}

// @lat: [[validity-evidence#Validity evidence#Counterfactual lens harness]]
/** Derives the bounded signals from the verification seam and power/assets state. */
export function stewardshipSignals(state: FarmState): StewardshipSignals {
  // Counterfactual lens buckets price a credit without persisting an outcome
  // ledger; hand the audit reader an empty-ledger view so it stays neutral.
  const verification = state.extendedSystems?.verification;
  const audited =
    verification !== undefined && !Array.isArray(verification.outcomes)
      ? {
          ...state,
          extendedSystems: {
            ...state.extendedSystems,
            verification: { ...verification, outcomes: [] },
          },
        }
      : state;
  const fields = verificationFieldsFor(audited);
  const chainRatio =
    fields.chainDutiesTotal === 0
      ? 1
      : fields.chainDutiesComplete / fields.chainDutiesTotal;
  return {
    cleanAuditCreditCents: cleanAuditCreditCents(audited),
    auditReadiness: bounded(
      (fields.operationsLogCoveragePct / 100) * chainRatio,
      0,
      1,
      0,
    ),
    uptimeConditionAdjustment: uptimeConditionAdjustment(state),
  };
}

/** Computes forced-liquidation NAV using the bankruptcy haircuts in FORCED_LIQUIDATION_HAIRCUTS. */
export function forcedLiquidationNav(
  state: FarmState,
  pricers: AssetPricers = defaultPricers,
  openingState?: FarmState,
): number {
  return forcedLiquidationBreakdown(state, pricers, openingState).total;
}

/** Signed pooled-occupancy NAV adjustment for one state. */
export function npcCapacityNavAdjustmentCents(
  state: FarmState,
  navTotalCents: number,
): number {
  return npcCapacityNavAdjustmentForArena(state.competitors, navTotalCents);
}

function withNpcCapacityAdjustment(
  nav: NavBreakdown,
  adjustmentCents: number,
): NavBreakdown {
  if (adjustmentCents === 0) return nav;
  return {
    ...nav,
    npcCapacityAdjustmentCents: adjustmentCents,
    total: nav.total + adjustmentCents,
  };
}

/** Applies the state's pooled-occupancy adjustment and names the bucket. */
export function withNpcCapacityAdjustmentForState(
  nav: NavBreakdown,
  state: FarmState,
): NavBreakdown {
  return withNpcCapacityAdjustment(
    nav,
    npcCapacityNavAdjustmentCents(state, nav.total),
  );
}

// @lat: [[architecture#Architecture#Run lifecycle#Run scoring]]
// @lat: [[design-decisions#Design decisions#Gameability resistance]]
// @lat: [[land-water#Land, leases, and water#Parcels and ownership]]
// @lat: [[architecture#Architecture#Run lifecycle]]
/** Scores a run using the same NAV components at opening and termination.
 *
 * Both bases are always carried (openingBases/terminalBases) so snapshots, drivers,
 * and leaderboards cannot silently select different bases for the same terminal state.
 * Opening stays the holding mark (start-of-run is never liquidated); terminal follows
 * the resolved outcome (completed → holding, anything else → forced).
 */
export function scoreFarmRun(
  openingState: FarmState,
  terminalState: FarmState,
  outcome?: FarmOutcome,
  pricers: AssetPricers = defaultPricers,
): FarmScoreBreakdown {
  // Bankruptcy is authoritative: a caller-supplied 'completed' must never
  // select the holding basis for a bankrupt terminal state.
  const bankrupt = bankruptcyReason(terminalState) !== null;
  const resolvedOutcome = bankrupt ? 'bankrupt' : (outcome ?? 'completed');
  // Same-state scoring (snapshots, terminal NAV) shares one fold per basis:
  // identical input states produce identical breakdowns, so computing twice
  // would only burn CPU, never change the score.
  const shared = openingState === terminalState;
  const openingHolding = computeNav(openingState, pricers, openingState);
  const openingForced = forcedLiquidationBreakdown(
    openingState,
    pricers,
    openingState,
  );
  const terminalHolding = shared
    ? openingHolding
    : computeNav(terminalState, pricers, openingState);
  const terminalForced = shared
    ? openingForced
    : forcedLiquidationBreakdown(terminalState, pricers, openingState);
  // The occupancy cost is charged once, at settlement: the opening mark is
  // the start-of-run holding value and must not carry a terminal occupancy fee.
  const openingAdjustment = 0;
  const terminalBasis =
    resolvedOutcome === 'completed' ? terminalHolding : terminalForced;
  const terminalAdjustment = npcCapacityNavAdjustmentCents(
    terminalState,
    terminalBasis.total,
  );
  const adjustedOpeningHolding = withNpcCapacityAdjustment(
    openingHolding,
    openingAdjustment,
  );
  const adjustedOpeningForced = withNpcCapacityAdjustment(
    openingForced,
    openingAdjustment,
  );
  const adjustedTerminalHolding = withNpcCapacityAdjustment(
    terminalHolding,
    terminalAdjustment,
  );
  const adjustedTerminalForced = withNpcCapacityAdjustment(
    terminalForced,
    terminalAdjustment,
  );
  const opening = adjustedOpeningHolding;
  const terminal =
    resolvedOutcome === 'completed'
      ? adjustedTerminalHolding
      : adjustedTerminalForced;
  const profitCents = terminal.total - opening.total;
  const serviceCreditCents = soilServiceCreditCents(terminalState.ledger);
  return {
    opening,
    terminal,
    profitCents,
    profitable: profitCents > 0,
    outcome: resolvedOutcome,
    openingBases: {
      holding: adjustedOpeningHolding,
      forced: adjustedOpeningForced,
    },
    terminalBases: {
      holding: adjustedTerminalHolding,
      forced: adjustedTerminalForced,
    },
    stewardshipSignals: stewardshipSignals(terminalState),
    ...(serviceCreditCents > 0 ? { serviceCreditCents } : {}),
  };
}

/** Breaks down farm assets and obligations under a forced liquidation. */
export function forcedLiquidationBreakdown(
  state: FarmState,
  pricers: AssetPricers = defaultPricers,
  openingState?: FarmState,
): NavBreakdown {
  return navCore(state, FORCED_LIQUIDATION_HAIRCUTS, pricers, openingState);
}

/** Adds the positive asset components of a NAV breakdown. */
export function navAssetTotalCents(breakdown: NavBreakdown): number {
  return (
    breakdown.cash +
    breakdown.inventory +
    breakdown.machinery +
    breakdown.structures +
    breakdown.livestock +
    breakdown.apiary +
    (breakdown.weanedHeadPremium ?? 0) +
    breakdown.growingCrops +
    breakdown.perennialStands +
    breakdown.land +
    breakdown.receivables +
    breakdown.prepaidExpenses +
    breakdown.coopEquity +
    (breakdown.automationAssets ?? 0) +
    (breakdown.sensors ?? 0) +
    (breakdown.waterRights ?? 0) +
    (breakdown.margin ?? 0) +
    (breakdown.ecosystemCredits ?? breakdown.ecosystemCreditsNavCents ?? 0) +
    (breakdown.environmentalQuality ?? 0) +
    (breakdown.npcCapacityAdjustmentCents ?? 0) +
    (breakdown.certificationNavCents ?? 0)
  );
}

/** Adds the liability components of a NAV breakdown. */
export function navLiabilityTotalCents(breakdown: NavBreakdown): number {
  return breakdown.debt + breakdown.obligations;
}

/** Result of reconciling a NAV breakdown against its published identity. */
export interface NavReconciliation {
  readonly balanced: boolean;
  readonly assetsCents: number;
  readonly liabilitiesCents: number;
  readonly expectedTotalCents: number;
  readonly differenceCents: number;
  /** Per-bucket valuation basis of the reconciled breakdown (B020). */
  readonly basisLabels: Readonly<Record<string, NavBucketBasis>>;
}

/**
 * Reconciling component totals catches a score card whose headline NAV was
 * edited without updating the auditable breakdown.
 */
export function reconcileNavBreakdown(
  breakdown: NavBreakdown,
): NavReconciliation {
  const assets = navAssetTotalCents(breakdown);
  const liabilities = navLiabilityTotalCents(breakdown);
  const expected = assets - liabilities;
  if (!Number.isSafeInteger(expected)) {
    throw new RangeError('NAV reconciliation exceeds safe integer cents');
  }
  // `ecosystemCreditsNavCents` is a helper alias of `ecosystemCredits`; a
  // divergent pair would let a future consumer double-count the same bucket.
  const aliasDiverges =
    breakdown.ecosystemCredits !== undefined &&
    breakdown.ecosystemCreditsNavCents !== undefined &&
    breakdown.ecosystemCredits !== breakdown.ecosystemCreditsNavCents;
  return {
    balanced: !aliasDiverges && breakdown.total === expected,
    assetsCents: assets,
    liabilitiesCents: liabilities,
    expectedTotalCents: expected,
    differenceCents: breakdown.total - expected,
    basisLabels: navBasisLabels(breakdown),
  };
}

/** Throws unless every component reconciles with the published NAV total. */
export function assertNavBreakdownReconciles(
  breakdown: NavBreakdown,
  label = 'NAV breakdown',
): void {
  const reconciliation = reconcileNavBreakdown(breakdown);
  if (!reconciliation.balanced) {
    throw new TypeError(
      `${label} does not reconcile: total ${breakdown.total}c vs components ${reconciliation.expectedTotalCents}c`,
    );
  }
}

/** Values standing and harvested crops for farm balance calculations. */
function cropAssetValues(state: FarmState): {
  growing: number;
  perennial: number;
} {
  return state.fields.reduce(
    (total, field) => {
      const zoned = zoneCropValues(state, field);
      if (zoned !== null) {
        total.growing += zoned.growing;
        total.perennial += zoned.perennial;
        return total;
      }
      const stand = field.cropStand;
      if (stand === undefined) {
        return total;
      }
      // A stand without valuation terms (hand-built or legacy state) is
      // refused at zero instead of throwing mid-snapshot; createCropStand
      // callers in the planting paths always attach terms. A malformed stand
      // whose terms cannot produce a finite, non-negative mark is refused the
      // same way rather than poisoning the growing bucket.
      if (stand.valuation === undefined) {
        return total;
      }
      const value =
        stand.valuation.kind === 'perennial'
          ? perennialStandValueCents(stand, field.acres, state.clock.yearIndex)
          : growingCropValueCents(stand, field.acres);
      if (!Number.isSafeInteger(value) || value <= 0) {
        return total;
      }
      if (stand.valuation.kind === 'perennial') {
        total.perennial += value;
      } else {
        total.growing += value;
      }
      return total;
    },
    { growing: 0, perennial: 0 },
  );
}

/** Estimates land value using its current market characteristics. */
function landMarketValueCents(state: FarmState): number {
  return state.land.parcels.reduce((total, parcel) => {
    if (parcel.tenure !== 'owned') return total;
    if (parcel.marketValueCents === undefined) {
      throw new TypeError(
        `owned parcel ${parcel.parcelId} is missing its market value`,
      );
    }
    return total + parcel.marketValueCents;
  }, 0);
}

/**
 * Remaining fixed/crop-share lease rent for the current contracted term.
 * Shared by the obligations total and the audited lease-rent liability line so
 * the two can never price the same rent differently.
 */
function contractedLeaseRentCents(state: FarmState): number {
  return (state.leases?.agreements ?? []).reduce((total, agreement) => {
    const structure = agreement.structure ?? 'fixed';
    if (
      agreement.terminated ||
      structure === 'flex' ||
      structure === 'crop_share'
    ) {
      return total;
    }
    const paid = LEASE_INSTALLMENT_DAYS.map((day) => day < state.clock.day) as [
      boolean,
      boolean,
    ];
    return (
      total +
      remainingContractedLeaseRentCents(
        agreement,
        state.clock.day,
        paid,
        LEASE_INSTALLMENT_DAYS,
      )
    );
  }, 0);
}

/**
 * Totals unpaid financial obligations for both liquidation and the NAV obligations
 * bucket. Includes settled-but-unpaid wages from `labour.wagesPayableCents`, which
 * must not also be counted through accounts_payable.
 */
function outstandingObligationsCents(state: FarmState): number {
  const scheduled = state.obligations.reduce(
    (total, obligation) => total + obligation.amountCents,
    0,
  );
  const payables = accountBalanceCents(state.ledger, 'accounts_payable');
  const taxes = accountBalanceCents(state.ledger, 'taxes_payable');
  const mortgages = state.land.parcels.reduce(
    (total, parcel) => total + (parcel.mortgageBalanceCents ?? 0),
    0,
  );
  // A locked contractor booking is a payable liability from hire time until
  // Night removes it; leaving it off-balance-sheet would overstate NAV.
  const bookedContractorCents = state.scheduled.reduce(
    (total, item) =>
      item.kind === 'contractor_booking' &&
      item.settled !== true &&
      (item.amountCents ?? 0) > 0
        ? total + (item.amountCents ?? 0)
        : total,
    0,
  );
  return (
    scheduled +
    bookedContractorCents +
    payables +
    taxes +
    mortgages +
    contractedLeaseRentCents(state) +
    (state.labour?.wagesPayableCents ?? 0) +
    // Wages held in escrow for a bad-review ticket remain an obligation until
    // `verifyTask` releases them; omitting them overstates NAV.
    (state.labour?.workers ?? []).reduce(
      (total, worker) => total + (worker.withheldPayCents ?? 0),
      0,
    )
  );
}

/** Window, in days, over which a terminal liquidation is flagged. */
export const LIQUIDATION_WINDOW_DAYS = 14;

/** Deferred-sale settlement risk used to price contingent clawbacks. */
export const DEFERRED_SALE_SETTLEMENT_RISK_PCT = 0.2;

/**
 * Contingent clawback on deferred-sale settlement exposure: the settlement
 * that did not yet occur is treated as at risk and written down.
 */
export function deferredSaleClawbackCents(
  deferredCents: number,
  settlementRiskPct: number,
): number {
  if (!Number.isFinite(deferredCents) || deferredCents < 0) {
    throw new RangeError('deferred sale must be finite and non-negative');
  }
  if (!Number.isFinite(settlementRiskPct) || settlementRiskPct < 0) {
    throw new RangeError('settlement risk must be finite and non-negative');
  }
  return Math.round(deferredCents * settlementRiskPct);
}

/**
 * Accrued liabilities: interest accrued on term loans. Stock obligations,
 * including property tax in taxes_payable, already sit in liquidation.total.
 */
export function accruedLiabilitiesCents(state: FarmState): number {
  return (state.finance.termLoans ?? []).reduce(
    (total, loan) =>
      total + Math.round((loan.balanceCents * loan.annualInterestBps) / 10_000),
    0,
  );
}

/**
 * Whether a liquidation dated at or before the terminal day falls inside the
 * last `windowDays` of the horizon and is therefore flagged terminal.
 */
export function liquidationWindowOpen(
  liquidationDay: number,
  terminalDay: number,
  windowDays: number = LIQUIDATION_WINDOW_DAYS,
): boolean {
  if (
    !Number.isSafeInteger(liquidationDay) ||
    !Number.isSafeInteger(terminalDay)
  ) {
    throw new RangeError('liquidation days must be safe integers');
  }
  if (!Number.isSafeInteger(windowDays) || windowDays < 0) {
    throw new RangeError(
      'liquidation window must be a non-negative safe integer',
    );
  }
  if (liquidationDay > terminalDay) {
    return false;
  }
  return terminalDay - liquidationDay <= windowDays;
}

/** Terminal-period assessment including accrued liabilities, clawback and window. */
export interface TerminalNavAssessment {
  readonly liquidation: NavBreakdown;
  readonly accruedLiabilitiesCents: number;
  readonly deferredSaleClawbackCents: number;
  readonly liquidationWindowOpen: boolean;
}

/** Terminal nav assessment. */
export function terminalNavAssessment(
  state: FarmState,
  liquidationDay: number | undefined,
  terminalDay: number,
  deferredSaleExposureCents: number,
): TerminalNavAssessment {
  const liquidation = forcedLiquidationBreakdown(state);
  const clawback = deferredSaleClawbackCents(
    deferredSaleExposureCents,
    DEFERRED_SALE_SETTLEMENT_RISK_PCT,
  );
  const accrued = accruedLiabilitiesCents(state);
  const windowOpen =
    liquidationDay === undefined
      ? false
      : liquidationWindowOpen(liquidationDay, terminalDay);
  return {
    liquidation,
    accruedLiabilitiesCents: accrued,
    deferredSaleClawbackCents: clawback,
    liquidationWindowOpen: windowOpen,
  };
}

/** Terminal settlement: the live payout path built on the analytic assessment. */
export interface TerminalSettlement {
  readonly payoutCents: number;
  readonly settled: boolean;
  readonly reason: 'SETTLED' | 'LIQUIDATION_WINDOW_CLOSED';
  readonly liquidationTotalCents: number;
  readonly deferredSaleClawbackCents: number;
  readonly accruedLiabilitiesCents: number;
  readonly liquidationWindowOpen: boolean;
  /** Documented insolvency priority/discharge outcome for this liquidation. */
  readonly insolvency: InsolvencyRecovery;
}

// @lat: [[scoring#Scoring and benchmark#NAV and outcomes#Optional NAV buckets and settlement posting]]
/**
 * Settles the terminal payout: forced liquidation less the deferred-sale
 * clawback and accrued liabilities, gated by the liquidation window. A
 * liquidation dated outside the final LIQUIDATION_WINDOW_DAYS is not a
 * terminal liquidation, so it settles nothing (payout 0, settled false).
 * An undefined liquidation day means settle-in-place at the terminal day.
 */
export function terminalSettlementPayout(
  state: FarmState,
  liquidationDay: number | undefined,
  terminalDay: number,
  deferredSaleExposureCents = 0,
): TerminalSettlement {
  const assessment = terminalNavAssessment(
    state,
    liquidationDay,
    terminalDay,
    deferredSaleExposureCents,
  );
  const settled =
    liquidationDay === undefined || assessment.liquidationWindowOpen;
  const liquidation = assessment.liquidation;
  const assetsCents = navAssetTotalCents(liquidation);
  const debtCents = navLiabilityTotalCents(liquidation);
  const insolvency = insolvencyRecovery({
    debtCents,
    assetsCents,
    recoveriesCents: {
      cash: liquidation.cash + (liquidation.margin ?? 0),
      equipment:
        liquidation.machinery +
        (liquidation.automationAssets ?? 0) +
        (liquidation.sensors ?? 0),
      land: liquidation.land + (liquidation.waterRights ?? 0),
      livestock: liquidation.livestock,
      inventory:
        liquidation.inventory +
        liquidation.growingCrops +
        liquidation.perennialStands +
        liquidation.receivables +
        liquidation.prepaidExpenses +
        liquidation.coopEquity +
        (liquidation.ecosystemCredits ?? 0),
    },
  });
  const creditorSettledCents = insolvency.recoveredCents;
  const residualAssetsCents = Math.max(0, assetsCents - creditorSettledCents);
  const grossPayoutCents =
    liquidation.total -
    assessment.deferredSaleClawbackCents -
    assessment.accruedLiabilitiesCents;
  const payoutCents = settled
    ? Math.max(0, Math.min(grossPayoutCents, residualAssetsCents))
    : 0;
  return {
    payoutCents,
    settled,
    reason: settled ? 'SETTLED' : 'LIQUIDATION_WINDOW_CLOSED',
    liquidationTotalCents: liquidation.total,
    deferredSaleClawbackCents: assessment.deferredSaleClawbackCents,
    accruedLiabilitiesCents: assessment.accruedLiabilitiesCents,
    liquidationWindowOpen: assessment.liquidationWindowOpen,
    insolvency,
  };
}

/**
 * Terminal-gaming proof: forced liquidation applies haircuts and the flow-only
 * accrued liabilities (term-loan interest + accrued property tax; stock
 * obligations are already in the liquidation total exactly once), so liquidating
 * in the final window cannot beat an ordinary holding mark with the same assets
 * and obligations.
 */
export function terminalLiquidationBeatsHolding(
  state: FarmState,
  deferredSaleExposureCents = 0,
): boolean {
  const holding = computeNav(state).total;
  const assessment = terminalNavAssessment(
    state,
    state.clock.day,
    state.clock.day,
    deferredSaleExposureCents,
  );
  const liquidation =
    assessment.liquidation.total -
    assessment.deferredSaleClawbackCents -
    assessment.accruedLiabilitiesCents;
  return liquidation > holding;
}

// @lat: [[finance#Finance and capital#Obligations, tax, and bankruptcy]]
/** Returns the first applicable bankruptcy reason, or null when solvent. */
export function bankruptcyReason(state: FarmState): string | null {
  if (state.finance.defaultedLoanId !== undefined) {
    return 'loan_default';
  }
  if (state.finance.mandatoryPaymentFailure !== undefined) {
    return 'payment_failure_cascade';
  }
  if ((state.finance.insolventDays ?? 0) >= 3) {
    return 'insolvent';
  }
  if (
    state.finance.cashCents < -200000 &&
    state.finance.debtCents >= state.finance.operatingLineCents &&
    (state.finance.negativeCashDays ?? 0) >= 5
  ) {
    return 'persistent_negative_cash';
  }
  return null;
}

// @lat: [[finance#Finance and capital#Final finance parity pass#Idempotent settlement and observation parity#Observation parity and insurance calendar]]
/** Named forced-liquidation window deadline published beside `namedDeadlines`. */
export interface ForcedWindowDeadline {
  readonly id: string;
  readonly kind: string;
  readonly dueYearIndex: number;
  readonly dueDay: number;
  readonly daysUntil: number;
  /** Integer-cent holding-minus-forced gap; non-negative and clamped. */
  readonly amountCents: number;
  readonly severity: 'medium' | 'high';
  readonly affectedIds: readonly string[];
  readonly enablingTool: string;
}

const MAX_FORCED_WINDOW_IDS = 8;

/**
 * Emits the last lawful sale window when bankruptcy has been reached or is one
 * day away (F-07-05). The named deadline is observability only: it does not
 * post a haircut or change NAV, and the tool reference is validated by the
 * observation reader before publication.
 */
export function forcedWindowDeadline(
  state: FarmState,
): ForcedWindowDeadline | undefined {
  const reason = bankruptcyReason(state);
  const insolventDays = state.finance.insolventDays ?? 0;
  const negativeCashDays = state.finance.negativeCashDays ?? 0;
  const creditExhausted =
    state.finance.debtCents >= state.finance.operatingLineCents;
  const imminent =
    insolventDays >= 2 ||
    (creditExhausted &&
      negativeCashDays >= 4 &&
      state.finance.cashCents < -200000);
  if (reason === null && !imminent) return undefined;

  const affectedIds: string[] = [];
  if (state.finance.defaultedLoanId !== undefined) {
    affectedIds.push(`loan:${state.finance.defaultedLoanId}`);
  }
  const failure = state.finance.mandatoryPaymentFailure;
  if (failure !== undefined) {
    affectedIds.push(
      `payment:${failure.kind}:${failure.yearIndex}:${failure.day}`,
    );
  }
  if (insolventDays > 0) affectedIds.push(`nav:insolvent:${insolventDays}`);
  if (negativeCashDays > 0) {
    affectedIds.push(`cash:negative:${negativeCashDays}`);
  }
  if (affectedIds.length === 0) {
    affectedIds.push(`forced:${reason ?? 'imminent'}`);
  }
  const haircutCents = Math.max(
    0,
    Math.round(computeNav(state).total - forcedLiquidationNav(state)),
  );
  return {
    id: `forced_window:${state.clock.yearIndex}:${state.clock.day}`,
    kind: 'forced_liquidation_window',
    dueYearIndex: state.clock.yearIndex,
    dueDay: state.clock.day,
    daysUntil: 0,
    amountCents: haircutCents,
    severity: reason === null ? 'medium' : 'high',
    affectedIds: affectedIds.slice(0, MAX_FORCED_WINDOW_IDS),
    enablingTool: 'sell_spot',
  };
}

/** Structured detailed nav breakdown exchanged between scoring callers.
 *
 * Per-zone/lot/head audit report; computeNav totals unchanged. The zone, lot,
 * and head readers live in zone-observability.ts.
 */
export interface DetailedNavBreakdown extends NavBreakdown {
  readonly zoneLines: readonly {
    readonly fieldId: string;
    readonly zoneId: string;
    readonly acres: number;
    readonly cropId: string | null;
    readonly progressFraction: number;
    readonly valueCents: number;
    readonly cause: string;
  }[];
  readonly lotLines: readonly {
    readonly lotId: string;
    readonly productId: string;
    readonly fieldId: string | null;
    readonly zoneId: string | null;
    readonly quantity: number;
    readonly unit: string;
    readonly grade: string | null;
    readonly moisturePct: number | null;
    readonly valueCents: number;
  }[];
  readonly headLines: readonly {
    readonly herdId: string;
    readonly cohortId: string | null;
    readonly animalId: string | null;
    readonly head: number;
    readonly valueCents: number;
    readonly basis: string;
  }[];
}

/** NAV with per-zone/per-lot/per-head lines for audit reports.
 *
 * Totals reconcile exactly to computeNav: zone lines sum to growingCrops,
 * lot lines are informational slices of inventory lots, head lines sum to
 * livestock. Standard shapes unchanged (computeNav untouched).
 */
export function computeDetailedNav(
  state: FarmState,
  openingState?: FarmState,
): DetailedNavBreakdown {
  const base = computeNav(state, defaultPricers, openingState);
  const zones = zoneGrowingLines(state);
  const lots = lotNavLines(state);
  const heads = livestockNavLines(state, openingState);
  const detailed: DetailedNavBreakdown = {
    ...base,
    zoneLines: zones.lines,
    lotLines: lots.lines,
    headLines: heads.lines,
  };
  return detailed;
}
