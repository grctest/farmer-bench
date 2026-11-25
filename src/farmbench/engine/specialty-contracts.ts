/**
 * Specialty contracts, identity preservation and seed-technology IP.
 *
 * These programmes pay for documentation and discipline: an approved seed SKU,
 * isolation, cleanout hours, sampling inside an off-type tolerance, refuge
 * acreage and a signed contract. Miss one and the premium is forfeited, the lot
 * is downgraded, or the contract is cancelled. Saving patented trait seed is a
 * licence breach that a seeded stewardship audit can fine.
 */

// @lat: [[marketing-channels#Marketing channels#Specialty contracts]]
import { buyerStanding } from './apiary-quality.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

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
  readonly yearsTrading?: number;
  readonly lastUpdateYearIndex?: number;
  readonly lastUpdateDay?: number;
}

/** Standing derived from settled contracts and residue history, never self-reported. */
export function derivedApiaryBuyerStanding(
  state: FarmState,
): ApiaryBuyerStandingState {
  const contracts = state.apiaryContracts ?? [];
  const deliveredContracts = contracts.filter(
    (contract) => contract.status === 'settled',
  ).length;
  const missedContracts = contracts.filter(
    (contract) =>
      contract.status === 'accepted' &&
      contract.yearIndex === state.clock.yearIndex &&
      contract.endDay < state.clock.day,
  ).length;
  const residueViolations = state.apiary.filter(
    (entry) => entry.colony.chemicalResidueViolation === true,
  ).length;
  const yearsTrading = state.clock.yearIndex + 1;
  const standing = buyerStanding({
    deliveredContracts,
    missedContracts,
    residueViolations,
    yearsTrading,
  });
  return {
    ...standing,
    deliveredContracts,
    missedContracts,
    residueViolations,
    yearsTrading,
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
}
/** Validates a malting contract claim against the published spec. */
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
  if (input.proteinPct < 9 || input.proteinPct > 12.5) {
    return {
      missingSpec: false,
      specsMet: false,
      reason: 'protein outside malting band (9-12.5%)',
    };
  }
  if (input.moisturePct > 13.5) {
    return {
      missingSpec: false,
      specsMet: false,
      reason: 'moisture above malting storage limit',
    };
  }
  if (input.germinationPct < 95) {
    return {
      missingSpec: false,
      specsMet: false,
      reason: 'germination energy below malting standard',
    };
  }
  return { missingSpec: false, specsMet: true, reason: 'malting spec met' };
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
  /** Engine-derived per-bushel premium paid on a conforming lot. */
  readonly premiumCentsPerBu?: number;
  readonly premiumText: string;
  /** Published delivery day for a fixed-window programme. */
  readonly deliveryDay?: number;
  readonly obligations: readonly string[];
  readonly traps: readonly string[];
}

/** Default published delivery day for specialty programmes with a fixed window. */
export const DEFAULT_SPECIALTY_DELIVERY_DAY = 240;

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
  return terms.approvedSkuIds.includes(skuId);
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
  if (programmeId === undefined || skuId === undefined) return true;
  const terms = SPECIALTY_PROGRAMME_TERMS.find(
    (entry) => entry.programmeId === programmeId,
  );
  if (terms === undefined || terms.approvedSkuIds.length === 0) return true;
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
    premiumCentsPerBu: 150,
    deliveryDay: DEFAULT_SPECIALTY_DELIVERY_DAY,
    premiumText:
      'Contract price on in-spec grain; failed spec falls back to feed price less discount.',
    obligations: [
      'Meet the protein band (9–12.5%), moisture at or under 13.5%, and germination at or above 95%.',
      'File protein, moisture and germination spec with the claim; a claim without spec is rejected, never paid as malting.',
    ],
    traps: [
      'Residue (chemical) limits and sprout damage reject the lot to feed.',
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

/**
 * Identity evidence persisted on an IP field or lot. Tools fill these fields
 * from plant/settle actions; each gate is only as strong as the record kept.
 */
export interface SpecialtyIdentityRecord {
  readonly programmeId?: string;
  readonly approvedSkuId?: string;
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
  const approvedSku =
    terms.approvedSkuIds.length === 0 ||
    (record.approvedSkuId !== undefined &&
      isApprovedSeedSku(programmeId, record.approvedSkuId));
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
  const cleanout = !has('cleanout_log') || cleanoutEvidence === 'met';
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
    terms.approvedSkuIds.length === 0 || record.stewardshipAuditPassed === true;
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
