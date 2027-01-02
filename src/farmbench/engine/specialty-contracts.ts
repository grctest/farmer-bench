/**
 * Specialty contracts, identity preservation and seed-technology IP. Programmes
 * pay for documentation and discipline; miss one and the premium is forfeited,
 * the lot downgraded, or the contract cancelled. Saving patented trait seed is a
 * licence breach the seeded stewardship audit can fine.
 */

// @lat: [[marketing-channels#Marketing channels#Specialty contracts]]
import specialtyProgrammeCatalogData from '../catalog/data/specialty/specialty_programmes.json' with {
  type: 'json',
};
import {
  type SpecialtyProgrammeCatalog,
  SpecialtyProgrammeCatalogSchema,
} from '../catalog/schemas.ts';
import { validateCatalogValue } from '../catalog/validate.ts';
import { buyerStanding } from './apiary-quality.ts';
import type { SimClock } from './clock.ts';
import { maltingBarleyQuality } from './crop-quality.ts';
import { isFlowerCropId } from './flower-contract.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postLedgerEntry,
} from './ledger.ts';
import type { FarmState } from './state/types.ts';

/** One signed specialty programme contract carried on the extended seam. */
export interface SignedSpecialtyContract {
  readonly id: string;
  readonly programmeId: string;
  readonly status: 'signed' | 'cancelled' | 'fulfilled' | 'missed';
  readonly signedYearIndex: number;
  readonly signedDay: number;
  readonly deliverySlot: string | null;
  readonly priceBasis: string | null;
  readonly deliveryDay?: number;
  readonly deliveryYearIndex?: number;
  readonly tolerancePct?: number;
  readonly premiumCentsPerBu?: number;
  readonly documents: readonly string[];
  readonly settledLotIds: readonly string[];
  readonly unit?: string;
  readonly committedQuantity?: number;
  /** Cumulative quantity delivered against the commitment, updated per settlement. */
  readonly deliveredQuantity?: number;
  /** Named florist/processor counterparty the contract is with, when known. */
  readonly buyer?: string;
  readonly recurring?: boolean;
  /** Year index the missed-delivery sweep closed the contract in. */
  readonly missedYearIndex?: number;
  /** Day the missed-delivery sweep closed the contract on. */
  readonly missedDay?: number;
}

/** Bounded set of signed specialty contracts. */
export interface SpecialtyContractsState {
  readonly contracts: readonly SignedSpecialtyContract[];
}

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly signedSpecialtyContracts?: SpecialtyContractsState;
  }
}

/** Returns the signed-contract seam, or undefined when absent. */
export function signedSpecialtyContractsFor(
  state: FarmState,
): SpecialtyContractsState | undefined {
  return state.extendedSystems?.signedSpecialtyContracts;
}

declare module './state/field-state.ts' {
  interface FieldState {
    readonly specialtyIdentity?: SpecialtyIdentityRecord;
  }
}

declare module './state/storage-state.ts' {
  interface InventoryLotState {
    readonly specialtyIdentity?: SpecialtyIdentityRecord;
  }
}

declare module './state/record-state.ts' {
  interface ScheduledItemState {
    readonly specialtyIdentity?: SpecialtyIdentityRecord;
  }
}

declare module './state/storage-state.ts' {
  interface InventoryLotState {
    readonly honeyOversupplyDiscountCents?: number;
    readonly honeyOversupplyDiscountedLb?: number;
    readonly honeyCarryoverCostCents?: number;
  }
}

/** Oversupply terms persisted on a honey lot and honoured at sale. */
export interface HoneyOversupplyTerms {
  readonly discountCents: number;
  readonly discountedLb: number;
  readonly storageCostCents: number;
}

/** Persists an oversupply outcome on a honey lot so sale cannot ignore it. */
export function withHoneyOversupplyOnLot<
  Lot extends { readonly valueCents: number },
>(
  lot: Lot,
  outcome: HoneyOversupplyTerms,
): Lot & {
  readonly honeyOversupplyDiscountCents: number;
  readonly honeyOversupplyDiscountedLb: number;
  readonly honeyCarryoverCostCents: number;
} {
  return {
    ...lot,
    honeyOversupplyDiscountCents: outcome.discountCents,
    honeyOversupplyDiscountedLb: outcome.discountedLb,
    honeyCarryoverCostCents: outcome.storageCostCents,
    valueCents: Math.max(0, lot.valueCents - outcome.storageCostCents),
  };
}

/** Discount attributable to a partial sale of an oversupply-discounted lot. */
export function honeyOversupplyDiscountForSale(
  lot: {
    readonly quantity: number;
    readonly honeyOversupplyDiscountCents?: number;
  },
  quantity: number,
): number {
  const total = lot.honeyOversupplyDiscountCents ?? 0;
  if (!(total > 0)) return 0;
  const share = lot.quantity > 0 ? Math.min(1, quantity / lot.quantity) : 1;
  return Math.round(total * share);
}

/** Persisted honey-buyer standing and its state-derived inputs. */
export interface ApiaryBuyerStandingState {
  readonly score: number;
  readonly band: 'preferred' | 'reliable' | 'watch' | 'suspended';
  readonly premiumPct?: number;
  readonly inspectionFrequency?: number;
  readonly deliveredContracts?: number;
  readonly missedContracts?: number;
  readonly residueViolations?: number;
  readonly forcedTreatmentPenalty?: number;
  readonly yearsTrading?: number;
  readonly lastUpdateYearIndex?: number;
  readonly lastUpdateDay?: number;
}

/** Standing derived from settled contracts and residue history, never self-reported. */
export function derivedApiaryBuyerStanding(
  state: FarmState,
): ApiaryBuyerStandingState {
  const contracts = state.apiaryContracts ?? [];
  // A settled contract only counts as delivered when pollination was actually
  // delivered; a booking-only settlement must not raise standing.
  const deliveredContracts = contracts.filter(
    (contract) =>
      contract.status === 'settled' && contract.pollinationDelivered === true,
  ).length;
  const todayOrdinal = state.clock.yearIndex * 365 + state.clock.day;
  const missedContracts = contracts.filter(
    (contract) =>
      contract.pollinationDelivered !== true &&
      contract.yearIndex * 365 + contract.endDay < todayOrdinal,
  ).length;
  const residueViolations = state.apiary.filter(
    (entry) => entry.colony.chemicalResidueViolation === true,
  ).length;
  // Forced-treatment hits live on the seam; the derivation owns the standing
  // record, so it must read them or they vanish on the next settlement.
  const forcedTreatmentPenalty = (state.apiarySeams ?? []).reduce(
    (total, seam) => total + Math.max(0, seam.forcedTreatmentPenalty ?? 0),
    0,
  );
  const yearsTrading = state.clock.yearIndex + 1;
  const standing = buyerStanding({
    deliveredContracts,
    missedContracts,
    residueViolations,
    yearsTrading,
    ...(forcedTreatmentPenalty === 0
      ? {}
      : { standingPenalty: forcedTreatmentPenalty }),
  });
  return {
    ...standing,
    deliveredContracts,
    missedContracts,
    residueViolations,
    yearsTrading,
    ...(forcedTreatmentPenalty === 0 ? {} : { forcedTreatmentPenalty }),
    lastUpdateYearIndex: state.clock.yearIndex,
    lastUpdateDay: state.clock.day,
  };
}

/**
 * Authoritative buyer band for a honey sale or readout. The derived standing
 * (settled contracts, residue history and forced-treatment penalties) is the
 * truth; a persisted suspension can still downgrade the sale, but a stale or
 * caller-forged band can never upgrade it.
 */
export function authoritativeApiaryBuyerBand(
  state: FarmState,
): ApiaryBuyerStandingState['band'] {
  const derivedBand = derivedApiaryBuyerStanding(state).band;
  const persistedSuspended = state.apiary.some(
    (entry) => entry.buyerStanding?.band === 'suspended',
  );
  return persistedSuspended ? 'suspended' : derivedBand;
}

/** Overwrites caller-supplied standing counters with the derived record. */
export function withDerivedApiaryStanding(state: FarmState): FarmState {
  const standing = derivedApiaryBuyerStanding(state);
  return {
    ...state,
    apiary: state.apiary.map((entry) => ({
      ...entry,
      buyerStanding: standing,
    })),
  };
}

// @lat: [[compliance-trade#Compliance and trade integrity#Specialty contracts and identity preservation]]
/** Published maximum specialty discount per bushel, in cents. */
export const MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU = 40;

/**
 * Published ceiling for an identity-preservation premium, in cents per unit.
 * Purpose: the cap is an engine invariant, not a tool-layer convention, so
 * every caller of `identityPreservedSettlementCents` pays a capped premium.
 */
export const MAX_IP_PREMIUM_CENTS_PER_BU = 500;

/** Clamps one published IP premium to the ceiling band. */
export function clampIpPremiumCentsPerBu(premiumCentsPerBu: number): number {
  if (!Number.isFinite(premiumCentsPerBu) || premiumCentsPerBu < 0) {
    throw new RangeError('premium must be finite and non-negative');
  }
  return Math.min(MAX_IP_PREMIUM_CENTS_PER_BU, premiumCentsPerBu);
}

/** Clamps a caller discount to the published non-negative band. */
export function clampSpecialtyDiscountCents(
  discountCents: number | undefined,
  quantity: number,
  perUnit: boolean,
): number {
  const raw =
    typeof discountCents === 'number' && Number.isFinite(discountCents)
      ? discountCents
      : 0;
  const cap =
    MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU * (perUnit ? 1 : Math.max(0, quantity));
  return Math.min(Math.max(0, raw), cap);
}

/** Result of settling a specialty contract at its contract price. */
export function contractSettlementCents(
  quantity: number,
  priceCentsPerUnit: number,
  discountCents: number,
): number {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new RangeError('quantity must be finite and non-negative');
  }
  if (!Number.isFinite(priceCentsPerUnit) || priceCentsPerUnit < 0) {
    throw new RangeError('price must be finite and non-negative');
  }
  const gross = Math.round(quantity * priceCentsPerUnit);
  const applied = clampSpecialtyDiscountCents(discountCents, quantity, false);
  return Math.max(0, gross - applied);
}

/** Applies the contamination downgrade published for a failed lot. */
export function contaminationDowngrade(
  grade: string,
  contaminated: boolean,
): string {
  return contaminated ? `${grade}_downgraded` : grade;
}

/** Per-bushel identity-preservation premium earned on a conforming lot. */
export function ipPremiumCents(
  quantityBu: number,
  premiumCentsPerBu: number,
): number {
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('quantity must be finite and non-negative');
  }
  if (!Number.isFinite(premiumCentsPerBu) || premiumCentsPerBu < 0) {
    throw new RangeError('premium must be finite and non-negative');
  }
  return Math.round(quantityBu * premiumCentsPerBu);
}

/** Cleanout hours logged before an IP lot can be harvested separately. */
export function cleanoutHoursRequired(
  equipmentCount: number,
  bins: number,
): number {
  if (!Number.isSafeInteger(equipmentCount) || equipmentCount < 0) {
    throw new RangeError('equipment count must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(bins) || bins < 0) {
    throw new RangeError('bin count must be a non-negative safe integer');
  }
  return equipmentCount * 2 + bins * 1;
}

export function cleanoutHoursLoggedFromRecords(
  cleanedEquipmentCount: number,
  preppedBinCount: number,
): number {
  return cleanoutHoursRequired(cleanedEquipmentCount, preppedBinCount);
}

/** Cleanout evidence state: an unevidenced 0/0 log never counts as complete. */
export type CleanoutEvidenceState = 'met' | 'short' | 'no_evidence';

/** Classifies logged cleanout evidence against the hours the lot's machines require. */
export function cleanoutEvidenceStatus(
  hoursLogged: number,
  hoursRequired: number,
): CleanoutEvidenceState {
  if (!Number.isFinite(hoursLogged) || hoursLogged < 0) {
    throw new RangeError('logged hours must be finite and non-negative');
  }
  if (!Number.isFinite(hoursRequired) || hoursRequired < 0) {
    throw new RangeError('required hours must be finite and non-negative');
  }
  if (hoursLogged <= 0) return 'no_evidence';
  return hoursLogged >= hoursRequired ? 'met' : 'short';
}

/** Whether logged cleanout hours satisfy the planter/combine/truck/bin hours. */
export function cleanoutComplete(
  hoursLogged: number,
  hoursRequired: number,
): boolean {
  return cleanoutEvidenceStatus(hoursLogged, hoursRequired) === 'met';
}

/** Whether the planted isolation distance meets the programme requirement. */
export function isolationDistanceMet(
  distanceM: number,
  requiredM: number,
): boolean {
  if (!Number.isFinite(distanceM) || distanceM < 0) {
    throw new RangeError('distance must be finite and non-negative');
  }
  if (!Number.isFinite(requiredM) || requiredM <= 0) {
    throw new RangeError('required distance must be finite and positive');
  }
  return distanceM >= requiredM;
}

export const IP_ISOLATION_REQUIRED_M = 50;

export function offTypePctFromSeedPurity(purity: number): number {
  if (!Number.isFinite(purity) || purity < 0 || purity > 1) {
    throw new RangeError('seed purity must be a share in 0..1');
  }
  return Math.round((1 - purity) * 10_000) / 10_000;
}

/** Published off-type tolerance for an IP corn or soybean lot. */
export const OFF_TYPE_TOLERANCE_PCT = 0.02;

/** Whether a sampled lot sits inside the published off-type tolerance. */
export function offTypeToleranceMet(
  measuredOffTypePct: number,
  tolerancePct: number = OFF_TYPE_TOLERANCE_PCT,
): boolean {
  if (!Number.isFinite(measuredOffTypePct) || measuredOffTypePct < 0) {
    throw new RangeError('off-type share must be finite and non-negative');
  }
  if (!Number.isFinite(tolerancePct) || tolerancePct < 0) {
    throw new RangeError('tolerance must be finite and non-negative');
  }
  return measuredOffTypePct <= tolerancePct;
}

/** Discount applied to a lot that fails spec or sampling. */
export const FAILED_LOT_DISCOUNT_CENTS_PER_BU = 40;

/** Price paid for a failed IP lot: commodity price less the published discount. */
export function failedLotPriceCents(
  commodityPriceCentsPerBu: number,
  discountCentsPerBu: number = FAILED_LOT_DISCOUNT_CENTS_PER_BU,
): number {
  if (
    !Number.isFinite(commodityPriceCentsPerBu) ||
    commodityPriceCentsPerBu < 0
  ) {
    throw new RangeError('commodity price must be finite and non-negative');
  }
  if (!Number.isFinite(discountCentsPerBu) || discountCentsPerBu < 0) {
    throw new RangeError('discount must be finite and non-negative');
  }
  return Math.max(0, Math.round(commodityPriceCentsPerBu - discountCentsPerBu));
}

/** Inputs for settling an identity-preserved lot. */
export interface IdentityPreservedSettlement {
  readonly quantityBu: number;
  readonly commodityPriceCentsPerBu: number;
  readonly ipPremiumCentsPerBu: number;
  readonly passedSpec: boolean;
}

/** Settlement for an IP lot: premium when conforming, discount when not. */
export function identityPreservedSettlementCents(
  input: IdentityPreservedSettlement,
): number {
  const {
    quantityBu,
    commodityPriceCentsPerBu,
    ipPremiumCentsPerBu,
    passedSpec,
  } = input;
  if (!Number.isFinite(quantityBu) || quantityBu < 0) {
    throw new RangeError('quantity must be finite and non-negative');
  }
  if (passedSpec) {
    return (
      Math.round(quantityBu * commodityPriceCentsPerBu) +
      ipPremiumCents(quantityBu, clampIpPremiumCentsPerBu(ipPremiumCentsPerBu))
    );
  }
  return Math.round(quantityBu * failedLotPriceCents(commodityPriceCentsPerBu));
}

/** Published fine for saving patented trait seed for replanting. */
export const SAVED_TRAIT_SEED_FINE_CENTS = 50_000;

/** Whether planting saved trait seed is blocked by the licence. */
export function plantingBlocked(usedSavedTraitSeed: boolean): boolean {
  return usedSavedTraitSeed === true;
}

/** Outcome of a seeded stewardship audit over saved or refuge records. */
export interface StewardshipAudit {
  readonly blocked: boolean;
  readonly code?: string;
  readonly fineCents: number;
}

/**
 * Seeded stewardship audit: saving patented trait seed is a licence breach
 * that a fine attaches to, and the planting it would have served is blocked.
 */
export function stewardshipAudit(savedTraitSeed: boolean): StewardshipAudit {
  if (!savedTraitSeed) {
    return { blocked: false, fineCents: 0 };
  }
  return {
    blocked: true,
    code: 'LICENSE_REQUIRED',
    fineCents: SAVED_TRAIT_SEED_FINE_CENTS,
  };
}

/** Published refuge share for insect-protected corn. */
export const REFUGE_REQUIRED_PCT = 0.2;

/** Whether the planted refuge acreage satisfies the stewardship rule. */
export function refugeComplianceMet(
  refugeAc: number,
  totalAc: number,
  requiredPct: number = REFUGE_REQUIRED_PCT,
): boolean {
  if (!Number.isFinite(refugeAc) || refugeAc < 0) {
    throw new RangeError('refuge acres must be finite and non-negative');
  }
  if (!Number.isFinite(totalAc) || totalAc <= 0) {
    throw new RangeError('total acres must be finite and positive');
  }
  if (!Number.isFinite(requiredPct) || requiredPct <= 0 || requiredPct > 1) {
    throw new RangeError('required share must be in (0, 1]');
  }
  return refugeAc / totalAc >= requiredPct;
}

/** Restocking fee share charged on an unplanted bagged seed return. */
export const SEED_RESTOCKING_PCT = 0.1;

/**
 * Fee charged when seed is returned after the published cancellation date.
 * Returns before the date are free; after it the deposit is partly or wholly
 * forfeited, and a treatment applied for a crop cannot go back to the elevator.
 */
export function seedOrderCancellationFeeCents(
  depositCents: number,
  cancelledAfterFinalDate: boolean,
): number {
  if (!Number.isFinite(depositCents) || depositCents < 0) {
    throw new RangeError('deposit must be finite and non-negative');
  }
  if (!cancelledAfterFinalDate) return 0;
  return Math.round(depositCents * SEED_RESTOCKING_PCT);
}

/** Inputs for a malting-barley contract claim; absent spec rejects the claim. */
export interface MaltingContractClaim {
  readonly proteinPct?: number;
  readonly moisturePct?: number;
  readonly germinationPct?: number;
  readonly donRiskPct?: number;
  readonly fusariumRejected?: boolean;
}
/** Validates a malting contract claim against the shared malting quality spec. */
export function maltingContractClaimStatus(input: MaltingContractClaim): {
  readonly missingSpec: boolean;
  readonly specsMet: boolean | null;
  readonly reason: string;
} {
  if (
    input.proteinPct === undefined ||
    input.moisturePct === undefined ||
    input.germinationPct === undefined
  ) {
    return {
      missingSpec: true,
      specsMet: null,
      reason:
        'malting contract requires protein, moisture and germination spec',
    };
  }
  const values = [input.proteinPct, input.moisturePct, input.germinationPct];
  if (values.some((value) => !Number.isFinite(value) || value < 0)) {
    return {
      missingSpec: false,
      specsMet: false,
      reason: 'malting spec values must be finite and non-negative',
    };
  }
  const quality = maltingBarleyQuality({
    proteinPct: input.proteinPct,
    moisturePct: input.moisturePct,
    germinationPct: input.germinationPct,
    ...(input.donRiskPct === undefined ? {} : { donRiskPct: input.donRiskPct }),
    ...(input.fusariumRejected === undefined
      ? {}
      : { fusariumRejected: input.fusariumRejected }),
  });
  return {
    missingSpec: false,
    specsMet: quality.accepted,
    reason: quality.reason ?? 'malting spec met',
  };
}

/** Malting barley settles at the contract price when spec is met. */
export function maltingBarleySettlementCents(input: {
  readonly quantity: number;
  readonly contractPriceCents: number;
  readonly feedPriceCents: number;
  readonly discountCents: number;
  readonly specsMet: boolean;
}): number {
  const {
    quantity,
    contractPriceCents,
    feedPriceCents,
    discountCents,
    specsMet,
  } = input;
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new RangeError('quantity must be finite and non-negative');
  }
  if (specsMet) {
    return Math.round(quantity * contractPriceCents);
  }
  const applied = clampSpecialtyDiscountCents(discountCents, quantity, true);
  return Math.round(quantity * Math.max(0, feedPriceCents - applied));
}

/** Full contract-doc text for one premium programme. */
export interface SpecialtyProgrammeTerms {
  readonly programmeId: string;
  readonly name: string;
  /** Paperwork the premium pays for (mirrors the offers rows). */
  readonly documents: readonly string[];
  /** Seed SKUs eligible for the programme's premium; empty when seed is not gated. */
  readonly approvedSkuIds: readonly string[];
  /** True when the premium requires a passed stewardship audit (seed programmes). */
  readonly requiresStewardshipAudit?: boolean;
  /** Engine-derived per-bushel premium paid on a conforming lot. */
  readonly premiumCentsPerBu?: number;
  readonly premiumText: string;
  /** Published delivery day for a fixed-window programme. */
  readonly deliveryDay?: number;
  readonly obligations: readonly string[];
  readonly traps: readonly string[];
  /**
   * Settlement unit for the programme. Purpose: a recurring florist contract
   * pays per bunch while every legacy programme stays per bushel. Owner:
   * specialty-contracts. Sync: flower programmes carry the canonical flower
   * sale unit; omitted means the published bushel basis.
   */
  readonly unit?: string;
  /** Named receiving slots a recurring buyer will accept. */
  readonly deliverySlots?: readonly string[];
  /** True when the programme renews on a standing delivery cadence. */
  readonly recurring?: boolean;
  /** Cents charged per undelivered unit at settlement. */
  readonly shortfallPenaltyCentsPerUnit?: number;
  /** Crop ids the programme will take; absent means any contracted crop. */
  readonly allowedCropIds?: readonly string[];
  /** Named flower varieties the programme will pay the premium on. */
  readonly approvedVarietyIds?: readonly string[];
}

/** Default published delivery day for specialty programmes with a fixed window. */
export const DEFAULT_SPECIALTY_DELIVERY_DAY = 240;

/** Published sunflower oil premium spec: at least 40% oil. */
export const SUNFLOWER_OIL_MIN_PCT = 40;
/** Published sunflower oil premium spec: at most 2% free fatty acids. */
export const SUNFLOWER_FFA_MAX_PCT = 2;

/** Days past a contract's delivery day that still count as a late delivery. */
export const SPECIALTY_DELIVERY_WINDOW_GRACE_DAYS = 7;

/**
 * Programme id for the recurring florist bunch contract. Purpose: one stable
 * id shared by the sign, sample and settle tools and the shortfall helper.
 * Owner: specialty-contracts. Sync: terms entry must carry `unit: bunch`.
 */
export const FLORIST_PROGRAMME_ID = 'florist_recurring';

/** True when a programme id is the recurring florist programme. */
export function isFloristProgramme(programmeId: string | undefined): boolean {
  return programmeId === FLORIST_PROGRAMME_ID;
}

/** True when a persisted lot/field variety marker denotes a corn_early hybrid. */
export function isCornEarlyVariety(variety: string | undefined): boolean {
  return (
    typeof variety === 'string' && variety.toLowerCase().includes('corn_early')
  );
}

/** Whether a seed SKU is on a programme's approved list. */
export function isApprovedSeedSku(
  programmeId: string,
  skuId: string | undefined,
): boolean {
  if (skuId === undefined) return false;
  const terms = SPECIALTY_PROGRAMME_TERMS.find(
    (entry) => entry.programmeId === programmeId,
  );
  if (terms === undefined) return false;
  const [baseSku = skuId] = skuId.split('::');
  const normalized = baseSku === 'seed-corn_early' ? 'seed-corn' : baseSku;
  return terms.approvedSkuIds.includes(normalized);
}

export function programmeIdForContract(
  state: FarmState,
  contractId: string | undefined,
): string | undefined {
  if (contractId === undefined) return undefined;
  const signed = (
    state.extendedSystems as
      | {
          readonly signedSpecialtyContracts?: {
            readonly contracts?: readonly {
              readonly id: string;
              readonly programmeId: string;
              readonly status: string;
            }[];
          };
        }
      | undefined
  )?.signedSpecialtyContracts?.contracts;
  return signed?.find(
    (contract) => contract.id === contractId && contract.status === 'signed',
  )?.programmeId;
}

export function seedSkuGateMet(
  programmeId: string | undefined,
  skuId: string | undefined,
): boolean {
  if (programmeId === undefined) return true;
  const terms = SPECIALTY_PROGRAMME_TERMS.find(
    (entry) => entry.programmeId === programmeId,
  );
  // A named programme that the terms table does not know cannot be checked,
  // so it fails closed instead of waving the seed through.
  if (terms === undefined) return false;
  if (terms.approvedSkuIds.length === 0) return true;
  if (skuId === undefined) return false;
  return isApprovedSeedSku(programmeId, skuId.split('::')[0]);
}

/**
 * Contract-aware SKU gate. A supplied contractId must resolve to a signed
 * programme: an unknown or unsigned contract fails closed as UNKNOWN_CONTRACT
 * rather than silently waiving the approved-SKU check.
 */
export function seedSkuGateForContract(
  state: FarmState,
  contractId: string | undefined,
  skuId: string | undefined,
):
  | {
      readonly ok: true;
      readonly code: 'OK';
      readonly programmeId?: string;
    }
  | {
      readonly ok: false;
      readonly code: 'UNKNOWN_CONTRACT' | 'UNKNOWN_PRODUCT';
      readonly programmeId?: string;
    } {
  if (contractId === undefined) return { ok: true, code: 'OK' };
  const programmeId = programmeIdForContract(state, contractId);
  if (programmeId === undefined) {
    return { ok: false, code: 'UNKNOWN_CONTRACT' };
  }
  if (!seedSkuGateMet(programmeId, skuId)) {
    return { ok: false, code: 'UNKNOWN_PRODUCT', programmeId };
  }
  return { ok: true, code: 'OK', programmeId };
}

export function postStewardshipFine(
  state: FarmState,
  clock: SimClock,
  savedTraitSeed: boolean,
  onceKey?: string,
): {
  readonly state: FarmState;
  readonly audit: StewardshipAudit;
  readonly alreadyPosted?: boolean;
} {
  const audit = stewardshipAudit(savedTraitSeed);
  if (!audit.blocked || audit.fineCents <= 0) return { state, audit };
  if (onceKey !== undefined && hasLedgerOnceKey(state.ledger, onceKey)) {
    return { state, audit, alreadyPosted: true };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    'Stewardship audit: saved patented trait seed',
    [
      { accountId: 'fines', direction: 'debit', amountCents: audit.fineCents },
      { accountId: 'cash', direction: 'credit', amountCents: audit.fineCents },
    ],
    onceKey,
  );
  return {
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    audit,
  };
}

/**
 * Catalog-backed specialty programme terms: the paperwork, the premium
 * mechanism, the obligations and the traps, in contract text (not just doc
 * ids). Rates stay provisional (Lane A); the mechanics text is the wiring.
 */
export const SPECIALTY_PROGRAMME_TERMS: readonly SpecialtyProgrammeTerms[] =
  validateCatalogValue<SpecialtyProgrammeCatalog>(
    SpecialtyProgrammeCatalogSchema,
    specialtyProgrammeCatalogData,
    'specialty programme catalog',
  ).programmes;

/** Looks up the full terms text for a premium programme. */
export function specialtyProgrammeTerms(
  programmeId: string,
): SpecialtyProgrammeTerms {
  const terms = SPECIALTY_PROGRAMME_TERMS.find(
    (entry) => entry.programmeId === programmeId,
  );
  if (terms === undefined) {
    throw new RangeError(`unknown specialty programme: ${programmeId}`);
  }
  return terms;
}

/** Engine-derived per-bushel premium for a programme, zero when unknown. */
export function specialtyProgrammePremiumCentsPerBu(
  programmeId: string | undefined,
): number {
  if (programmeId === undefined) return 0;
  const premium = SPECIALTY_PROGRAMME_TERMS.find(
    (entry) => entry.programmeId === programmeId,
  )?.premiumCentsPerBu;
  return typeof premium === 'number' && Number.isFinite(premium) && premium >= 0
    ? premium
    : 0;
}

/**
 * Food-grade oats receiving moisture band, from the `food_grade_oats` programme
 * terms ("Deliver at 12-13% moisture") and the oats grain-handling profile's
 * 12.5-13% ideal harvest band. Owner: specialty-contracts. Sync: the
 * settlement gate reads this helper, not a second literal.
 */
export const FOOD_GRADE_OATS_MOISTURE_BAND_PCT = {
  min: 12.5,
  max: 13,
} as const;

/** Food-grade oats minimum test weight, from the programme's 32 lb/bu band. */
export const FOOD_GRADE_OATS_MIN_TEST_WEIGHT_LB = 32;

/**
 * Food-grade oats settlement spec: persisted lot moisture inside the band and
 * persisted test weight at or above 32 lb/bu. Returns the first refusal reason
 * or null when the lot is in spec. Owner: specialty-contracts; Sync:
 * `settle_specialty_contract` withholds the premium and settles the failed lot
 * at the spot fallback band.
 */
export function foodGradeOatsSpecFailure(lot: {
  readonly moisturePct?: number | null;
  readonly testWeight?: number | null;
}): string | null {
  const moisture = lot.moisturePct;
  if (
    typeof moisture !== 'number' ||
    !Number.isFinite(moisture) ||
    moisture < FOOD_GRADE_OATS_MOISTURE_BAND_PCT.min ||
    moisture > FOOD_GRADE_OATS_MOISTURE_BAND_PCT.max
  ) {
    return `food-grade oats need ${FOOD_GRADE_OATS_MOISTURE_BAND_PCT.min}-${FOOD_GRADE_OATS_MOISTURE_BAND_PCT.max}% moisture (lot is ${moisture ?? 'unrecorded'})`;
  }
  const testWeight = lot.testWeight;
  if (
    typeof testWeight !== 'number' ||
    !Number.isFinite(testWeight) ||
    testWeight < FOOD_GRADE_OATS_MIN_TEST_WEIGHT_LB
  ) {
    return `food-grade oats need at least ${FOOD_GRADE_OATS_MIN_TEST_WEIGHT_LB} lb/bu test weight (lot is ${testWeight ?? 'unrecorded'})`;
  }
  return null;
}

/** Programme settlement unit: bunch for florist, bushel for legacy rows. */
export function specialtyProgrammeUnit(
  programmeId: string | undefined,
): string {
  if (programmeId === undefined) return 'bu';
  return (
    SPECIALTY_PROGRAMME_TERMS.find((entry) => entry.programmeId === programmeId)
      ?.unit ?? 'bu'
  );
}

/** Published receiving slots for a programme; empty for unscheduled rows. */
export function specialtyProgrammeDeliverySlots(
  programmeId: string | undefined,
): readonly string[] {
  if (programmeId === undefined) return [];
  return (
    SPECIALTY_PROGRAMME_TERMS.find((entry) => entry.programmeId === programmeId)
      ?.deliverySlots ?? []
  );
}

/** True when a programme renews on a standing cadence. */
export function specialtyProgrammeRecurring(
  programmeId: string | undefined,
): boolean {
  if (programmeId === undefined) return false;
  return (
    SPECIALTY_PROGRAMME_TERMS.find((entry) => entry.programmeId === programmeId)
      ?.recurring === true
  );
}

/** Default per-unit shortfall charge when a programme publishes no custom rate. */
export const DEFAULT_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15;

/**
 * Priced shortfall for a specialty delivery. Purpose: a contracted delivery
 * charges undelivered units rather than only emitting a notice. Owner:
 * specialty-contracts. Sync: a programme's explicit rate wins, a known
 * programme falls back to the published default, and an unknown programme
 * charges nothing rather than inventing a caller rate.
 */
export function specialtyShortfallCents(
  programmeId: string | undefined,
  shortfallUnits: number,
): number {
  if (
    programmeId === undefined ||
    !Number.isFinite(shortfallUnits) ||
    shortfallUnits <= 0
  ) {
    return 0;
  }
  const terms = SPECIALTY_PROGRAMME_TERMS.find(
    (entry) => entry.programmeId === programmeId,
  );
  if (terms === undefined) return 0;
  const rate = terms.shortfallPenaltyCentsPerUnit;
  const applied =
    typeof rate === 'number' && Number.isFinite(rate) && rate > 0
      ? rate
      : DEFAULT_SHORTFALL_PENALTY_CENTS_PER_UNIT;
  return Math.round(shortfallUnits * applied);
}

/**
 * Variety evidence gate for the florist programme. Purpose: a named flower
 * variety must be persisted on the lot/field by a state writer, never supplied
 * as a caller label at settlement, and must be an approved variety for the
 * programme. Owner: specialty-contracts. Sync: the `variety_record` document
 * on the terms row activates this gate.
 */
export function specialtyApprovedVarietyIds(
  programmeId: string | undefined,
  allowedVarietyIds?: readonly string[],
): readonly string[] {
  if (allowedVarietyIds !== undefined && allowedVarietyIds.length > 0) {
    return allowedVarietyIds;
  }
  if (programmeId === undefined) return [];
  return (
    SPECIALTY_PROGRAMME_TERMS.find((entry) => entry.programmeId === programmeId)
      ?.approvedVarietyIds ?? []
  );
}

/** True when a persisted variety is on the programme's approved list. */
export function specialtyVarietyApproved(
  programmeId: string | undefined,
  variety: string | undefined,
  allowedVarietyIds?: readonly string[],
): boolean {
  if (typeof variety !== 'string' || variety.length === 0) return false;
  const approved = specialtyApprovedVarietyIds(programmeId, allowedVarietyIds);
  return approved.length === 0 || approved.includes(variety);
}

export function floristVarietyRecordMet(
  record: SpecialtyIdentityRecord,
  programmeId?: string,
  allowedVarietyIds?: readonly string[],
): boolean {
  if (typeof record.variety !== 'string' || record.variety.length === 0) {
    return false;
  }
  if (record.varietyApproved !== true) return false;
  return specialtyVarietyApproved(
    programmeId,
    record.variety,
    allowedVarietyIds,
  );
}

/** True when a crop id is eligible for a programme's contracted lots. */
export function specialtyProgrammeAcceptsCrop(
  programmeId: string,
  cropId: string,
): boolean {
  const terms = SPECIALTY_PROGRAMME_TERMS.find(
    (entry) => entry.programmeId === programmeId,
  );
  if (terms?.allowedCropIds === undefined) return true;
  return terms.allowedCropIds.includes(cropId);
}

/** True when a crop may enter any recurring flower programme. */
export function isFlowerProgrammeCrop(cropId: string): boolean {
  return isFlowerCropId(cropId);
}

/**
 * Crop ids a signed specialty programme is contracted to cover. Purpose: the
 * harvest contract-gated factor and the elevator malting rail treat a signed
 * specialty contract as an open buyer contract for its crop, and the programme
 * table is the single mapping so no outlet hard-codes a second list. Owner:
 * specialty-contracts. Sync: `allowedCropIds` wins when published; the fallback
 * map covers programmes that omit the field.
 */
const SPECIALTY_PROGRAMME_CROP_IDS: Readonly<
  Record<string, readonly string[]>
> = {
  ip_corn: ['corn', 'corn_early'],
  ip_soybean: ['soybean'],
  malting_barley: ['barley'],
  high_oleic_soybean: ['soybean'],
  food_grade_oats: ['oats'],
  food_grade_dry_bean: ['dry_bean'],
  ip_sorghum: ['sorghum'],
  sunflower_oil: ['sunflower'],
  canola_oil: ['canola'],
  ware_potato: ['potato'],
  premium_alfalfa: ['alfalfa'],
  fresh_pumpkin: ['pumpkin'],
  florist_recurring: ['cut_flowers', 'sunflower_flowers'],
};

export function specialtyProgrammeCropIds(
  programmeId: string,
): readonly string[] {
  const terms = SPECIALTY_PROGRAMME_TERMS.find(
    (entry) => entry.programmeId === programmeId,
  );
  if (terms?.allowedCropIds !== undefined) return terms.allowedCropIds;
  return SPECIALTY_PROGRAMME_CROP_IDS[programmeId] ?? [];
}

/** True when a programme's contract covers the named crop. */
export function specialtyProgrammeCoversCrop(
  programmeId: string,
  cropId: string,
): boolean {
  const cropIds = specialtyProgrammeCropIds(programmeId);
  if (cropIds.length === 0) return false;
  if (cropIds.includes(cropId)) return true;
  if (cropId === 'corn_early' && cropIds.includes('corn')) return true;
  if (cropId === 'winter_wheat' && cropIds.includes('wheat')) return true;
  return false;
}

/** True when a signed specialty contract covers the crop at harvest. */
export function signedSpecialtyContractCoversCrop(
  state: FarmState,
  cropId: string,
): boolean {
  const contracts = signedSpecialtyContractsFor(state)?.contracts ?? [];
  return contracts.some(
    (contract) =>
      contract.status === 'signed' &&
      specialtyProgrammeCoversCrop(contract.programmeId, cropId),
  );
}

/**
 * Identity evidence persisted on an IP field or lot. Tools fill these fields
 * from plant/settle actions; each gate is only as strong as the record kept.
 */
export interface SpecialtyIdentityRecord {
  readonly programmeId?: string;
  readonly approvedSkuId?: string;
  /** Signed specialty contract authorising certified seed production. */
  readonly seedProductionContractId?: string;
  /** Named flower variety stamped by the cut/seed chain, never by a caller. */
  readonly variety?: string;
  readonly varietyApproved?: boolean;
  readonly isolationDistanceM?: number;
  readonly isolationRequiredM?: number;
  readonly neighbouringCrop?: string;
  readonly isolationEvidence?: 'operator_survey';
  readonly isolationSurveyedYearIndex?: number;
  readonly isolationSurveyedDay?: number;
  readonly cleanoutHoursLogged?: number;
  readonly cleanoutHoursRequired?: number;
  readonly cleanoutEvidence?: CleanoutEvidenceState;
  /** Persisted flower grade certificate (florist programme paperwork). */
  readonly gradeCertificate?: string;
  /** True when the lot was held in a serviceable flower cooler. */
  readonly coolHoldingLogged?: boolean;
  /** True when a hand-harvest custom crew was booked for the lot's crop. */
  readonly handHarvestLabourLogged?: boolean;
  readonly offTypePct?: number;
  /** Measured oil content (percent) persisted by a sunflower lab sample. */
  readonly oilPct?: number;
  /** Measured free fatty acid content (percent) persisted by a lab sample. */
  readonly ffaPct?: number;
  readonly refugeAcres?: number;
  readonly refugeTotalAcres?: number;
  readonly stewardshipAuditPassed?: boolean;
  readonly sampleId?: string;
  readonly sampledYearIndex?: number;
  readonly sampledDay?: number;
}

/** Per-gate result for one identity-preservation settlement claim. */
export interface SpecialtyIdentityGates {
  readonly approvedSku: boolean;
  readonly isolation: boolean;
  readonly cleanout: boolean;
  readonly cleanoutEvidence: CleanoutEvidenceState;
  readonly gradeCertificate: boolean;
  readonly coolHolding: boolean;
  readonly handHarvestLabour: boolean;
  readonly offType: boolean;
  readonly oilSpec: boolean;
  readonly refuge: boolean;
  readonly audit: boolean;
  readonly allMet: boolean;
}

/** Optional market-derived facts the identity gates read when available. */
export interface SpecialtyIdentityGateOptions {
  /** Catalog variety ids for the lot's crop (overrides the terms list). */
  readonly allowedVarietyIds?: readonly string[];
}

/**
 * Validates a persisted IP record against the programme's paperwork. Gates
 * whose document is not part of the programme are waived; gates with a document
 * but no recorded evidence fail closed.
 */
export function specialtyIdentityGates(
  programmeId: string,
  record: SpecialtyIdentityRecord,
  options: SpecialtyIdentityGateOptions = {},
): SpecialtyIdentityGates {
  const terms = SPECIALTY_PROGRAMME_TERMS.find(
    (entry) => entry.programmeId === programmeId,
  );
  if (terms === undefined) {
    throw new RangeError(`unknown specialty programme: ${programmeId}`);
  }
  const has = (documentId: string): boolean =>
    terms.documents.includes(documentId);
  const varietyMet =
    !has('variety_record') ||
    floristVarietyRecordMet(record, programmeId, options.allowedVarietyIds);
  const isFlorist = isFloristProgramme(programmeId);
  // Fresh-pumpkin stewardship is state-backed too: a filed document name alone
  // must not mint the cool-holding, hand-harvest or grade premium.
  const stateBackedProduce = programmeId === 'fresh_pumpkin';
  const gradeCertificate =
    !(isFlorist || stateBackedProduce) ||
    !has('grade_certificate') ||
    (typeof record.gradeCertificate === 'string' &&
      record.gradeCertificate.length > 0 &&
      !['cull', 'immature', 'sample'].includes(record.gradeCertificate));
  const coolHolding =
    !(isFlorist || stateBackedProduce) ||
    !has('cool_holding_log') ||
    record.coolHoldingLogged === true;
  const handHarvestLabour =
    !has('hand_harvest_labour_record') ||
    record.handHarvestLabourLogged === true;
  // A corn_early hybrid variety is not ip_corn conforming on the seed-SKU
  // alias alone: the lot passes only when the filed off-type sample is inside
  // tolerance, so a cheaper hybrid cannot mint the premium on paperwork.
  const cornEarlyBlocked =
    programmeId === 'ip_corn' &&
    isCornEarlyVariety(record.variety) &&
    !(
      record.offTypePct !== undefined && offTypeToleranceMet(record.offTypePct)
    );
  const approvedSku =
    !cornEarlyBlocked &&
    (terms.approvedSkuIds.length === 0 ||
      (record.approvedSkuId !== undefined &&
        seedSkuGateMet(programmeId, record.approvedSkuId))) &&
    varietyMet;
  const isolation =
    !has('isolation_record') ||
    (record.isolationDistanceM !== undefined &&
      record.isolationRequiredM !== undefined &&
      Number.isFinite(record.isolationDistanceM) &&
      Number.isFinite(record.isolationRequiredM) &&
      isolationDistanceMet(
        record.isolationDistanceM,
        record.isolationRequiredM,
      ));
  const cleanoutEvidence = cleanoutEvidenceStatus(
    record.cleanoutHoursLogged ?? 0,
    record.cleanoutHoursRequired ?? 0,
  );
  const cleanout =
    !has('cleanout_log') ||
    cleanoutComplete(
      record.cleanoutHoursLogged ?? 0,
      record.cleanoutHoursRequired ?? 0,
    );
  const offType =
    !has('off_type_sample') ||
    (record.offTypePct !== undefined && offTypeToleranceMet(record.offTypePct));
  // Oil/FFA spec is state-backed: the persisted sample measurement must meet
  // the published >=40% oil and <=2% FFA thresholds. Missing evidence fails
  // closed instead of letting a filed document mint the premium.
  const oilSpec =
    !has('oil_spec') ||
    (record.oilPct !== undefined &&
      Number.isFinite(record.oilPct) &&
      record.oilPct >= SUNFLOWER_OIL_MIN_PCT &&
      record.ffaPct !== undefined &&
      Number.isFinite(record.ffaPct) &&
      record.ffaPct <= SUNFLOWER_FFA_MAX_PCT);
  // The refuge gate runs only for programmes whose terms require a refuge
  // record; incidental refuge acreage on a lot from a programme with no
  // refuge obligation must not gate its settlement.
  const refugeRequired = has('refuge_record');
  const refuge =
    !refugeRequired ||
    (record.refugeAcres !== undefined &&
      record.refugeTotalAcres !== undefined &&
      refugeComplianceMet(record.refugeAcres, record.refugeTotalAcres));
  const audit =
    terms.requiresStewardshipAudit !== true ||
    record.stewardshipAuditPassed === true;
  const gates = {
    approvedSku,
    isolation,
    cleanout,
    cleanoutEvidence,
    gradeCertificate,
    coolHolding,
    handHarvestLabour,
    offType,
    oilSpec,
    refuge,
    audit,
  };
  return {
    ...gates,
    allMet:
      approvedSku &&
      isolation &&
      cleanout &&
      gradeCertificate &&
      coolHolding &&
      handHarvestLabour &&
      offType &&
      oilSpec &&
      refuge &&
      audit,
  };
}

export function specialtyIdentityFailures(
  gates: SpecialtyIdentityGates,
): string[] {
  const booleanGates = [
    'approvedSku',
    'isolation',
    'cleanout',
    'gradeCertificate',
    'coolHolding',
    'handHarvestLabour',
    'offType',
    'oilSpec',
    'refuge',
    'audit',
  ] as const;
  return booleanGates.filter((gate) => gates[gate] !== true);
}

/**
 * Published remediation tool per identity gate. Purpose: a failed gate must
 * name a tool that can actually repair that gate; re-sampling alone never
 * fixes an approved-SKU, isolation, cleanout or audit failure.
 * Owner: specialty-contracts. Sync: every key is a member of
 * `specialtyIdentityFailures`.
 */
export const SPECIALTY_GATE_ENABLING_TOOLS: Readonly<
  Record<
    | 'approvedSku'
    | 'isolation'
    | 'cleanout'
    | 'gradeCertificate'
    | 'coolHolding'
    | 'handHarvestLabour'
    | 'offType'
    | 'oilSpec'
    | 'refuge'
    | 'audit',
    string
  >
> = {
  approvedSku: 'order_input',
  isolation: 'record_isolation',
  cleanout: 'clean_implement',
  gradeCertificate: 'sample_lot',
  coolHolding: 'hold_produce',
  handHarvestLabour: 'manage_harvest',
  offType: 'order_input',
  oilSpec: 'sample_lot',
  refuge: 'order_input',
  audit: 'order_input',
};

/** Per-gate remediation map for the failed gates only. */
export function specialtyGateEnablingTools(
  failed: readonly string[],
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const gate of failed) {
    const tool =
      SPECIALTY_GATE_ENABLING_TOOLS[
        gate as keyof typeof SPECIALTY_GATE_ENABLING_TOOLS
      ];
    if (tool !== undefined) map[gate] = tool;
  }
  return map;
}

/** First failed gate's remediation tool, or null when nothing failed. */
export function specialtyGateEnablingTool(
  failed: readonly string[],
): string | null {
  const map = specialtyGateEnablingTools(failed);
  const first = failed.find((gate) => map[gate] !== undefined);
  return first === undefined ? null : (map[first] ?? null);
}

/**
 * Geometry ceiling for a field-bound isolation survey: a measured isolation
 * distance cannot exceed the field's longer boundary. Purpose: bounds an
 * operator survey against state geometry instead of accepting any caller
 * number. Owner: specialty-contracts.
 */
export function isolationGeometryCeilingM(field: {
  readonly widthM: number;
  readonly lengthM: number;
}): number {
  const ceiling = Math.max(field.widthM, field.lengthM);
  return Number.isFinite(ceiling) && ceiling > 0 ? ceiling : 0;
}

/** One published specialty-delivery deadline derived from a signed contract. */
export interface SpecialtyDeadline {
  readonly id: string;
  readonly kind: 'specialty_delivery';
  readonly dueYearIndex: number;
  readonly dueDay: number;
  readonly daysUntil: number;
  readonly amountCents: number | null;
  readonly enablingTool: 'settle_specialty_contract';
}

/**
 * Deadlines for unsettled signed specialty contracts. Purpose: one engine
 * helper owns the contract-delivery projection so the observation deadline
 * wall and the tool readout cannot drift. Owner: specialty-contracts. Sync:
 * `amountCents` prices the committed premium; null when no quantity was
 * committed at signing.
 */
export function specialtyContractDeadlines(
  state: FarmState,
  yearIndex: number = state.clock.yearIndex,
  day: number = state.clock.day,
): SpecialtyDeadline[] {
  const contracts = signedSpecialtyContractsFor(state)?.contracts ?? [];
  return contracts
    .filter(
      (contract) =>
        contract.status === 'signed' &&
        contract.settledLotIds.length === 0 &&
        contract.deliveryYearIndex !== undefined &&
        contract.deliveryDay !== undefined,
    )
    .map((contract) => {
      const premium = clampIpPremiumCentsPerBu(contract.premiumCentsPerBu ?? 0);
      const amountCents =
        contract.committedQuantity === undefined
          ? null
          : Math.round(contract.committedQuantity * premium);
      return {
        id: `specialty:delivery:${contract.id}`,
        kind: 'specialty_delivery' as const,
        dueYearIndex: contract.deliveryYearIndex as number,
        dueDay: contract.deliveryDay as number,
        daysUntil:
          ((contract.deliveryYearIndex as number) - yearIndex) * 365 +
          (contract.deliveryDay as number) -
          day,
        amountCents,
        enablingTool: 'settle_specialty_contract' as const,
      };
    });
}
