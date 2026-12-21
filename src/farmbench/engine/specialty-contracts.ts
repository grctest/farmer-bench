/**
 * Specialty contracts, identity preservation and seed-technology IP. Programmes
 * pay for documentation and discipline; miss one and the premium is forfeited,
 * the lot downgraded, or the contract cancelled. Saving patented trait seed is a
 * licence breach the seeded stewardship audit can fine.
 */

// @lat: [[marketing-channels#Marketing channels#Specialty contracts]]
import { buyerStanding } from './apiary-quality.ts';
import type { SimClock } from './clock.ts';
import { maltingBarleyQuality } from './crop-quality.ts';
import { FLOWER_SALE_UNIT, isFlowerCropId } from './flower-contract.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

/** One signed specialty programme contract carried on the extended seam. */
export interface SignedSpecialtyContract {
  readonly id: string;
  readonly programmeId: string;
  readonly status: 'signed' | 'cancelled';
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
  readonly recurring?: boolean;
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
      ipPremiumCents(quantityBu, ipPremiumCentsPerBu)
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
}

/** Default published delivery day for specialty programmes with a fixed window. */
export const DEFAULT_SPECIALTY_DELIVERY_DAY = 240;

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

export function postStewardshipFine(
  state: FarmState,
  clock: SimClock,
  savedTraitSeed: boolean,
): { readonly state: FarmState; readonly audit: StewardshipAudit } {
  const audit = stewardshipAudit(savedTraitSeed);
  if (!audit.blocked || audit.fineCents <= 0) return { state, audit };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    'Stewardship audit: saved patented trait seed',
    [
      { accountId: 'fines', direction: 'debit', amountCents: audit.fineCents },
      { accountId: 'cash', direction: 'credit', amountCents: audit.fineCents },
    ],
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
 * Catalogue documents per premium programme: the paperwork, the premium
 * mechanism, the obligations and the traps, in contract text (not just doc
 * ids). Rates stay provisional (Lane A); the mechanics text is the wiring.
 */
export const SPECIALTY_PROGRAMME_TERMS: readonly SpecialtyProgrammeTerms[] = [
  {
    programmeId: 'ip_corn',
    name: 'Identity-preserved non-GMO corn',
    documents: [
      'approved_seed_sku',
      'isolation_record',
      'cleanout_log',
      'off_type_sample',
    ],
    approvedSkuIds: ['seed-corn'],
    requiresStewardshipAudit: true,
    premiumCentsPerBu: 50,
    deliveryDay: DEFAULT_SPECIALTY_DELIVERY_DAY,
    premiumText:
      'Per-bushel premium over the local bid, paid on lots that sample inside the 2% off-type tolerance.',
    obligations: [
      'Plant an approved non-trait seed SKU; saved trait seed is licence-blocked.',
      'Hold the published isolation distance from trait fields.',
      'Log planter, combine, truck and bin cleanout hours before the IP harvest.',
      'Deliver a lot sample inside the off-type tolerance at delivery.',
    ],
    traps: [
      'Failed lots are paid commodity price less the published discount and the contract can be cancelled.',
      'Trait herbicides are unavailable on IP acres (04 §2); weed control is harder.',
    ],
  },
  {
    programmeId: 'ip_soybean',
    name: 'Identity-preserved non-GMO soybean',
    documents: [
      'approved_seed_sku',
      'isolation_record',
      'cleanout_log',
      'off_type_sample',
    ],
    approvedSkuIds: ['seed-soybean'],
    requiresStewardshipAudit: true,
    premiumCentsPerBu: 50,
    deliveryDay: DEFAULT_SPECIALTY_DELIVERY_DAY,
    premiumText:
      'Per-bushel premium over the local bid, paid on lots that sample inside the 2% off-type tolerance.',
    obligations: [
      'Plant an approved non-trait seed SKU; saved trait seed is licence-blocked.',
      'Hold the published isolation distance from trait fields.',
      'Log planter, combine, truck and bin cleanout hours before the IP harvest.',
      'Deliver a lot sample inside the off-type tolerance at delivery.',
    ],
    traps: [
      'Failed lots are paid commodity price less the published discount and the contract can be cancelled.',
    ],
  },
  {
    programmeId: 'malting_barley',
    name: 'Malting barley contract',
    documents: [
      'approved_seed_sku',
      'isolation_record',
      'cleanout_log',
      'off_type_sample',
      'malting_spec',
    ],
    approvedSkuIds: ['seed-barley'],
    requiresStewardshipAudit: true,
    premiumCentsPerBu: 150,
    deliveryDay: DEFAULT_SPECIALTY_DELIVERY_DAY,
    premiumText:
      'Contract price on in-spec grain; failed spec falls back to feed price less discount.',
    obligations: [
      'Meet the protein band (9–12.5%), moisture at or under 13.5%, and germination at or above 95%.',
      'File protein, moisture and germination spec with the claim; a claim without spec is rejected, never paid as malting.',
    ],
    traps: [
      'Residue (chemical) limits, sprout damage and high Fusarium/DON risk reject the lot to feed.',
      'Missing spec rejects the claim outright (MALTING_SPEC_REQUIRED).',
    ],
  },
  {
    programmeId: 'high_oleic_soybean',
    name: 'High-oleic / food-grade soybean programme',
    documents: [
      'approved_seed_sku',
      'isolation_record',
      'cleanout_log',
      'off_type_sample',
    ],
    approvedSkuIds: ['seed-soybean'],
    requiresStewardshipAudit: true,
    premiumCentsPerBu: 75,
    deliveryDay: DEFAULT_SPECIALTY_DELIVERY_DAY,
    premiumText:
      'Premium per bushel, sometimes with a fixed delivery window; segregated storage required.',
    obligations: [
      'Plant the programme seed SKU on segregated acres.',
      'Store segregated from commodity beans; quality test at delivery.',
    ],
    traps: ['Commingled storage forfeits the premium to the commodity price.'],
  },
  {
    programmeId: 'food_grade_oats',
    name: 'Food-grade oats contract',
    documents: [
      'approved_seed_sku',
      'moisture_record',
      'test_weight_record',
      'cleanout_log',
    ],
    approvedSkuIds: ['seed-oats'],
    requiresStewardshipAudit: true,
    premiumCentsPerBu: 75,
    deliveryDay: DEFAULT_SPECIALTY_DELIVERY_DAY,
    premiumText:
      'Contract premium on in-spec food-grade oats; an uncontracted or off-spec lot falls back to the feed/spot band.',
    obligations: [
      'Plant the approved seed-oats SKU and keep the lot segregated from feed grain.',
      'Deliver at 12–13% moisture and at or above the 32 lb/bu test-weight band.',
      'Log planter, combine and bin cleanout before the food-grade harvest.',
    ],
    traps: [
      'A lot above the 16% severe-moisture gate or below the TW band is rejected to feed.',
      'Without an open food-grade contract the harvest settles at the 0.8x fallback factor.',
    ],
  },
  {
    programmeId: 'food_grade_dry_bean',
    name: 'Food-grade dry bean contract',
    documents: [
      'approved_seed_sku',
      'isolation_record',
      'cleanout_log',
      'moisture_record',
      'grade_certificate',
    ],
    approvedSkuIds: ['seed-dry_bean'],
    requiresStewardshipAudit: true,
    premiumCentsPerBu: 90,
    deliveryDay: DEFAULT_SPECIALTY_DELIVERY_DAY,
    premiumText:
      'Per-bushel premium over the local dry-bean bid on a segregated, in-spec food-grade lot with filed identity, moisture and grade evidence; an off-spec or uncontracted lot settles at the 0.8x fallback factor.',
    obligations: [
      'Plant the approved seed-dry_bean SKU on segregated acres and hold the published isolation distance.',
      'Log planter, combine and bin cleanout before the food-grade harvest and file the lot moisture record.',
      'File a grade certificate showing US No. 1 or better before delivery.',
    ],
    traps: [
      'A commingled, off-type, high-moisture or ungraded lot loses the premium and pays the failed-lot price.',
      'An unsigned or cancelled contract never pays the premium even if the lot carries a caller programme label.',
    ],
    allowedCropIds: ['dry_bean'],
  },
  {
    programmeId: 'ip_sorghum',
    name: 'Identity-preserved / co-op sorghum programme',
    documents: [
      'approved_seed_sku',
      'isolation_record',
      'cleanout_log',
      'off_type_sample',
      'moisture_record',
    ],
    approvedSkuIds: ['seed-sorghum'],
    requiresStewardshipAudit: true,
    premiumCentsPerBu: 40,
    deliveryDay: DEFAULT_SPECIALTY_DELIVERY_DAY,
    premiumText:
      'Co-op premium per bushel over the local sorghum bid on a segregated in-spec lot sampled inside the off-type tolerance and dried into the safe band.',
    obligations: [
      'Plant the approved sorghum seed SKU on segregated acres and hold the published isolation distance.',
      'Log planter, combine and bin cleanout before the IP harvest.',
      'Deliver at or below 13.5% moisture with an off-type sample inside the 2% tolerance.',
    ],
    traps: [
      'A lot above the 18% severe-moisture gate is rejected and must be dried before it can settle.',
      'A commingled or off-type lot falls back to the commodity bid without the premium.',
    ],
  },
  {
    // Provisional oilseed programme (estimate/low): premium and delivery window
    // are placeholders; the paperwork gates are the same persisted IP seams the
    // other programmes use, so no premium can be claimed from caller text.
    programmeId: 'sunflower_oil',
    name: 'Identity-preserved high-oil sunflower programme',
    documents: [
      'approved_seed_sku',
      'isolation_record',
      'cleanout_log',
      'off_type_sample',
      'oil_spec',
    ],
    approvedSkuIds: ['seed-sunflower'],
    requiresStewardshipAudit: true,
    premiumCentsPerBu: 120,
    deliveryDay: DEFAULT_SPECIALTY_DELIVERY_DAY,
    premiumText:
      'Provisional per-bushel premium over the local oilseed bid for an isolated, cleaned, in-spec high-oil lot; settled on the catalog 30 lb/bu basis for pounds-denominated lots.',
    obligations: [
      'Plant the approved seed-sunflower SKU on segregated acres and hold the published isolation distance from confectionery sunflower.',
      'Log planter, combine and bin cleanout before the IP harvest.',
      'Deliver a sample inside the off-type tolerance with the oil/FFA lab spec attached; oil below 40% or FFA above 2% forfeits the premium.',
    ],
    traps: [
      'A commingled or off-type lot falls back to the commodity bid without the premium.',
      'An unsigned programme leaves the harvest at the published 0.8x contract fallback.',
    ],
  },
  {
    programmeId: 'ethanol_processor',
    name: 'Ethanol-plant and processor delivery programme',
    documents: ['delivery_slot', 'moisture_record', 'test_weight_record'],
    approvedSkuIds: [],
    premiumCentsPerBu: 25,
    deliveryDay: DEFAULT_SPECIALTY_DELIVERY_DAY,
    premiumText:
      'Basis premium for delivery inside the contracted period or slot.',
    obligations: [
      'Deliver inside the fixed window; observe gate hours and queue.',
      'Meet moisture and test-weight limits at receiving.',
    ],
    traps: ['Missed windows lose the basis and cost counterparty standing.'],
  },
  {
    programmeId: 'fresh_pumpkin',
    name: 'Fresh-market pumpkin cool-holding programme',
    documents: [
      'cool_holding_log',
      'hand_harvest_labour_record',
      'grade_certificate',
    ],
    approvedSkuIds: [],
    // Fresh-market programme for pumpkins only; the unit is the pound the
    // premium is quoted in (1 cent/lb on a 4 cent/lb catalog lot).
    allowedCropIds: ['pumpkin'],
    unit: 'lb',
    // Applied per lot unit at settlement: 1 cent/lb on a 4 cent/lb catalog
    // lot, not a bushel premium. Provisional (estimate/low); the mechanics are
    // the identity gates and document requirements, not a calibrated price.
    premiumCentsPerBu: 1,
    deliveryDay: DEFAULT_SPECIALTY_DELIVERY_DAY,
    premiumText:
      'Per-pound premium over the local fresh-market bid on a hand-harvested lot with a filed cool-holding log, hand-harvest labour record and grade certificate.',
    obligations: [
      'Hand-harvest and record crew hours; no combine-only harvest claim.',
      'Hold the lot inside the catalog 10–13 C / 70–75% RH window and log the actual conditions.',
      'File a grade certificate showing the lot was graded before delivery.',
    ],
    traps: [
      'A chilled, rotted or immature lot loses the premium to the fresh-market spot price.',
      'Corn/barley programme documents do not satisfy this programme; missing pumpkin documents are rejected with MISSING_DOCUMENT.',
    ],
  },
  {
    programmeId: 'canola_oil',
    name: 'Specialty oil canola programme',
    documents: [
      'approved_seed_sku',
      'isolation_record',
      'cleanout_log',
      'off_type_sample',
      'oil_quality_spec',
    ],
    approvedSkuIds: ['seed-canola'],
    requiresStewardshipAudit: true,
    // Provisional (estimate/low): the premium mechanics and identity gates are
    // the contract, while the 120 cents/bu spread awaits a buyer quote.
    premiumCentsPerBu: 120,
    deliveryDay: DEFAULT_SPECIALTY_DELIVERY_DAY,
    premiumText:
      'Per-bushel premium over the local oilseed bid on an identity-preserved canola lot with filed oil-quality evidence, cleanout hours and an off-type sample inside tolerance; failed identity pays the failed-lot price.',
    obligations: [
      'Plant the approved seed-canola SKU on segregated acres and hold the published isolation distance from other canola and oilseed fields.',
      'File oil/free-fatty-acid results inside the buyer band with the lot sample.',
      'Log planter, combine, truck and bin cleanout before the specialty oil harvest.',
      'Deliver an off-type sample inside the 2% tolerance with the oil-quality spec.',
    ],
    traps: [
      'Off-type, commingled or unclean lots lose the premium and settle at the commodity quote or failed-lot price.',
      'A forged caller programme label cannot substitute for persisted identity evidence.',
    ],
  },
  {
    programmeId: 'ware_potato',
    name: 'Ware-potato cure and grade programme',
    documents: [
      'cleanout_log',
      'off_type_sample',
      'cure_holding_log',
      'grade_certificate',
    ],
    approvedSkuIds: [],
    // Applied per lot unit at settlement: cents per cwt on the catalog 1,200
    // cents/cwt base, not a bushel premium. Provisional (estimate/low); the
    // contract mechanics and identity gates are the authority, not a quote.
    unit: 'cwt',
    premiumCentsPerBu: 25,
    deliveryDay: DEFAULT_SPECIALTY_DELIVERY_DAY,
    premiumText:
      'Per-hundredweight premium over the graded potato quote on a conforming US No. 1 lot with logged planter/bunker cleanout, an off-type sample inside tolerance, a filed cure/holding log and a grade certificate.',
    obligations: [
      'Log cleanout of the potato planter and lifter before harvest and file the off-type sample inside tolerance.',
      'Hold the lot inside the catalog 4-10 C / 90-95% RH root-storage band and record the cure/holding conditions.',
      'File a grade certificate showing the lot was graded US No. 1 before delivery; US No. 2/sample forfeits the premium.',
    ],
    traps: [
      'A cleanout/off-type identity failure rejects the specialty outlet and pays only the graded spot or 0.8x fallback price.',
      'Missing programme documents are refused with MISSING_DOCUMENT; corn/canola programme paperwork does not satisfy this programme.',
      'A cancelled or unsigned contract never pays the premium, even if the lot carries a caller programme label.',
    ],
  },
  {
    programmeId: 'premium_alfalfa',
    name: 'Identity-preserved alfalfa hay programme',
    documents: [
      'cleanout_log',
      'off_type_sample',
      'moisture_certificate',
      'grade_certificate',
    ],
    approvedSkuIds: [],
    // Provisional (estimate/low): the premium mechanics and identity gates are
    // the contract; the cents-per-tonne spread awaits a buyer quote.
    premiumCentsPerBu: 800,
    deliveryDay: 152,
    premiumText:
      'Per-tonne premium over the graded hay quote on a conforming US No. 1 alfalfa lot with logged mower/baler cleanout, an off-type sample inside tolerance, a filed moisture certificate and a grade certificate.',
    obligations: [
      'Log mower, rake and baler cleanout before the cutting window and file the off-type sample inside tolerance.',
      'File a moisture certificate inside the catalog 14-16% ideal band with the lot sample.',
      'File a grade certificate showing US No. 1 before delivery; US No. 2/sample forfeits the premium.',
    ],
    traps: [
      'High-moisture, commingled or unclean lots lose the premium and settle at the graded spot or 0.8x feed-bid fallback.',
      'A cancelled or unsigned contract never pays the premium, even if the lot carries a caller programme label.',
    ],
  },
  {
    // Recurring florist programme: premium, grade gate, variety evidence and
    // shortfall all settle in bunches. Unit mirrors FLOWER_SALE_UNIT, the grade gate
    // mirrors grade-discounts' florist ladder, and legacy programmes are untouched.
    programmeId: FLORIST_PROGRAMME_ID,
    name: 'Recurring florist bunch contract',
    documents: [
      'grade_certificate',
      'variety_record',
      'delivery_slot',
      'cool_holding_log',
    ],
    approvedSkuIds: [],
    // Per-bunch premium over the graded flower quote, not a bushel premium.
    premiumCentsPerBu: 18,
    deliveryDay: 160,
    premiumText:
      'Per-bunch premium over the graded florist quote on a hand-graded, named-variety bunch delivered into a booked morning or afternoon slot; cull and off-grade bunches are refused and short deliveries pay a per-bunch shortfall charge.',
    obligations: [
      'Deliver graded florist_a/florist_b/florist_c bunches with a filed grade certificate and a persisted variety record.',
      'Book a morning or afternoon receiving slot and hold the bunches inside the catalog flower cooler window before delivery.',
      'Renew the standing order each cadence; a missed slot forfeits the premium and books the shortfall.',
    ],
    traps: [
      'A cull bunch, a caller-supplied grade/variety label, or a missing grade certificate forfeits the premium and fails the identity gates.',
      'An unsigned or cancelled contract never pays the florist premium; shortfalls reduce payable cash at settlement.',
    ],
    unit: FLOWER_SALE_UNIT,
    deliverySlots: ['morning', 'afternoon'],
    recurring: true,
    shortfallPenaltyCentsPerUnit: 15,
    allowedCropIds: ['cut_flowers', 'sunflower_flowers'],
  },
];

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

/**
 * Priced shortfall for a specialty delivery. Purpose: a recurring florist
 * contract charges undelivered bunches rather than only emitting a notice.
 * Owner: specialty-contracts. Sync: rate comes from programme terms; unknown
 * programmes charge nothing rather than inventing a caller rate.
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
  const rate = SPECIALTY_PROGRAMME_TERMS.find(
    (entry) => entry.programmeId === programmeId,
  )?.shortfallPenaltyCentsPerUnit;
  return typeof rate === 'number' && Number.isFinite(rate) && rate > 0
    ? Math.round(shortfallUnits * rate)
    : 0;
}

/**
 * Variety evidence gate for the florist programme. Purpose: a named flower
 * variety must be persisted on the lot/field by a state writer, never supplied
 * as a caller label at settlement. Owner: specialty-contracts. Sync: the
 * `variety_record` document on the terms row activates this gate.
 */
export function floristVarietyRecordMet(
  record: SpecialtyIdentityRecord,
): boolean {
  return (
    typeof record.variety === 'string' &&
    record.variety.length > 0 &&
    record.varietyApproved !== false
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
 * Identity evidence persisted on an IP field or lot. Tools fill these fields
 * from plant/settle actions; each gate is only as strong as the record kept.
 */
export interface SpecialtyIdentityRecord {
  readonly programmeId?: string;
  readonly approvedSkuId?: string;
  /** Named flower variety stamped by the cut/seed chain, never by a caller. */
  readonly variety?: string;
  readonly varietyApproved?: boolean;
  readonly isolationDistanceM?: number;
  readonly isolationRequiredM?: number;
  readonly neighbouringCrop?: string;
  readonly cleanoutHoursLogged?: number;
  readonly cleanoutHoursRequired?: number;
  readonly cleanoutEvidence?: CleanoutEvidenceState;
  readonly offTypePct?: number;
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
  readonly offType: boolean;
  readonly refuge: boolean;
  readonly audit: boolean;
  readonly allMet: boolean;
}

/**
 * Validates a persisted IP record against the programme's paperwork. Gates
 * whose document is not part of the programme are waived; gates with a document
 * but no recorded evidence fail closed.
 */
export function specialtyIdentityGates(
  programmeId: string,
  record: SpecialtyIdentityRecord,
): SpecialtyIdentityGates {
  const terms = SPECIALTY_PROGRAMME_TERMS.find(
    (entry) => entry.programmeId === programmeId,
  );
  if (terms === undefined) {
    throw new RangeError(`unknown specialty programme: ${programmeId}`);
  }
  const has = (documentId: string): boolean =>
    terms.documents.includes(documentId);
  const varietyMet = !has('variety_record') || floristVarietyRecordMet(record);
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
  const refugeRequired =
    has('refuge_record') ||
    record.refugeAcres !== undefined ||
    record.refugeTotalAcres !== undefined;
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
    offType,
    refuge,
    audit,
  };
  return { ...gates, allMet: Object.values(gates).every(Boolean) };
}

export function specialtyIdentityFailures(
  gates: SpecialtyIdentityGates,
): string[] {
  return (Object.keys(gates) as (keyof SpecialtyIdentityGates)[]).filter(
    (gate) => gate !== 'allMet' && !gates[gate],
  );
}
