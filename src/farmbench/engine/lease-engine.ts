/** Defines lease agreements and calculates their active terms and obligations. */
import { compareCodeUnits } from '../core/canonical.ts';
import { errorMessage, ToolInputError } from '../core/errors.ts';
import { uniqueId, uniqueNoticeId } from '../core/ids.ts';
import { STORY_COUNTY_LAND } from './calibrated-finance.ts';
import type { SimClock } from './clock.ts';
import {
  COVENANT_COLLATERAL_SALE_MARKER,
  withCovenantMarker,
} from './covenant-markers.ts';
import { applyEffects } from './effects.ts';
import {
  AU_PER_HEAD_BY_SPECIES,
  sustainableAuPerHaForSpecies,
} from './housing-grazing.ts';
import {
  CROP_SHARE_SETTLEMENT_KIND,
  LEASE_NOTICE_DAY,
  landlordStandingDelta,
  leaseInstallments,
  leaseNoticeRequiredDay,
  missedNoticeRecurrenceDay,
} from './lease-shared.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
} from './ledger.ts';
import { lienSaleStatusForLot } from './lender.ts';
import {
  cropShareReservedQuantity,
  hasOpenBuyerContract,
  lotQualityPricingInputs,
  settledLotPriceCents,
} from './market-sale-paths.ts';
import {
  createMarketState,
  type MarketState,
  marketCrop,
  marketPrice,
  sellSpotLot,
} from './markets.ts';
import {
  CROP_SHARE_FIFTY_FIFTY_PCT,
  cropShareFiftyFiftyCents,
  flexLeaseRentWithTriggerCents,
} from './parcel-transfers.ts';
import { adjustReputation, landlordReputationKey } from './reputation.ts';
import type { FarmState } from './state/types.ts';

export { LEASE_NOTICE_DAY };

/** The two canonical lease-rent installment days. */
export const LEASE_INSTALLMENT_DAYS: readonly [number, number] = [1, 215];

/**
 * Lease payment structures. Fixed (and per-AUM grazing) leases post cash
 * installments; flex and crop-share leases settle through the scheduled
 * crop-share path instead of the base installment.
 */
export type LeaseStructure = 'fixed' | 'flex' | 'crop_share' | 'grazing';

/** Conservation duty that a leased field must honour. */
export interface LeaseConservationRestriction {
  readonly code: string;
  readonly noticeDay: number;
  readonly clawbackCents: number;
}

/** Structured lease agreement exchanged between lease engine callers. */
export interface LeaseAgreement {
  readonly leaseId: string;
  readonly acres: number;
  readonly annualRentCents: number;
  readonly installments: readonly [number, number];
  readonly noticeDay: number;
  readonly renewalDay: number;
  readonly terminated: boolean;
  /** Payment structure; legacy agreements without it settle as fixed rent. */
  readonly structure?: LeaseStructure;
  /** Catalog parcel this agreement covers, when it came from an auction. */
  readonly parcelId?: string;
  /** Named catalog lessor whose standing prices this lease. */
  readonly landlordId?: string;
  /** Negotiation session that produced the agreed rent, when there was one. */
  readonly sessionId?: string;
  /** Conservation duty that blocks planting and posts a breach clawback. */
  readonly conservationRestriction?: LeaseConservationRestriction;
  /** How the agreement was created; legacy catalog leases omit it. */
  readonly source?: 'catalog' | 'negotiated' | 'auction';
  /** Commodity-cycle index used to price an auction or renegotiation. */
  readonly commodityCycleIndex?: number;
  /**
   * Rent agreed when the lease was signed. Renegotiation prices the fair
   * rent from this anchor, never from an already-renegotiated rent, so
   * repeated requests cannot compound downward.
   */
  readonly baseAnnualRentCents?: number;
  readonly lastRenegotiatedYearIndex?: number;
  readonly lastRenegotiatedDay?: number;
  /** Rent basis of a grazing lease. */
  readonly basis?: 'per_acre' | 'per_aum';
  readonly animalUnitMonths?: number;
  readonly rateCentsPerAum?: number;
  /** Species whose sustainable stocking drives the AUM→acre conversion. */
  readonly aumSpeciesId?: string;
  /** Grazing acres carried by one animal-unit-month on this lease. */
  readonly acresPerAnimalUnitMonth?: number;
  /** Field materialised or bound to carry the leased grazing acres. */
  readonly pastureFieldId?: string;
  /** Crop year in which the next notice/renewal falls. */
  readonly noticeYearIndex?: number;
  readonly renewalYearIndex?: number;
  /** Crop year in which this lease term starts (auctions start next year). */
  readonly termStartYearIndex?: number;
  /** Day within `termStartYearIndex` on which the tenant took possession. */
  readonly createdDay?: number;
  /** Year in which a timely notice refused renewal; the current term still runs. */
  readonly renewalRefusedYearIndex?: number;
  /**
   * Rent agreed at the day-185 renewal, held until the renewed term starts.
   * The expiring term keeps its signed installments so its day-215 payment
   * still bills the agreed rent.
   */
  readonly pendingRenewalAnnualRentCents?: number;
}

/** Default species used when a per-AUM lease does not name one. */
export const DEFAULT_AUM_SPECIES = 'beef_cow_calf';

const ACRES_PER_HECTARE = 1 / 0.404686;

/**
 * Grazing acres carried by one animal-unit-month at sustainable stocking for
 * the species: one animal unit over the species' sustainable AU/ha footprint.
 */
export function acresPerAnimalUnitMonth(
  speciesId: string = DEFAULT_AUM_SPECIES,
): number {
  const sustainableAuHa = sustainableAuPerHaForSpecies(speciesId);
  return (
    Math.round((1 / sustainableAuHa) * ACRES_PER_HECTARE * 10_000) / 10_000
  );
}

/** Species-aware validation for a per-AUM lease's grazing species. */
export function isKnownAumSpecies(speciesId: string): boolean {
  return Object.hasOwn(AU_PER_HEAD_BY_SPECIES, speciesId);
}

/** Grazing acres carried by one animal-unit-month (beef default). */
export const GRAZING_ACRES_PER_AUM =
  acresPerAnimalUnitMonth(DEFAULT_AUM_SPECIES);

/** Published Story County cash-rent band that bounds negotiated lease rates. */
export const LEASE_RENT_PER_ACRE_BAND_CENTS = {
  min: STORY_COUNTY_LAND.cashRentCentsPerAcre.low,
  max: STORY_COUNTY_LAND.cashRentCentsPerAcre.highCsr2Over85,
} as const;

/** Published sustainable per-AUM rate band at one acre per animal-unit-month. */
export const GRAZING_RATE_PER_AUM_BAND_CENTS = {
  min: Math.round(LEASE_RENT_PER_ACRE_BAND_CENTS.min * GRAZING_ACRES_PER_AUM),
  max: Math.round(LEASE_RENT_PER_ACRE_BAND_CENTS.max * GRAZING_ACRES_PER_AUM),
} as const;

/** Bounds a negotiated per-acre rent to the published Story County band. */
export function clampLeaseRentPerAcreCents(centsPerAcre: number): number {
  if (!Number.isFinite(centsPerAcre) || centsPerAcre <= 0) {
    throw new RangeError('lease rent per acre must be positive');
  }
  return Math.max(
    LEASE_RENT_PER_ACRE_BAND_CENTS.min,
    Math.min(LEASE_RENT_PER_ACRE_BAND_CENTS.max, Math.round(centsPerAcre)),
  );
}

/** Bounds a per-AUM grazing rate to the published sustainable band. */
export function clampGrazingRatePerAumCents(rateCentsPerAum: number): number {
  if (!Number.isFinite(rateCentsPerAum) || rateCentsPerAum <= 0) {
    throw new RangeError('grazing rate per AUM must be positive');
  }
  return Math.max(
    GRAZING_RATE_PER_AUM_BAND_CENTS.min,
    Math.min(GRAZING_RATE_PER_AUM_BAND_CENTS.max, Math.round(rateCentsPerAum)),
  );
}

/** Bounds animal-unit-months to the acres available at sustainable stocking. */
export function clampAnimalUnitMonths(
  animalUnitMonths: number,
  acres: number,
  speciesId: string = DEFAULT_AUM_SPECIES,
): number {
  if (!Number.isFinite(animalUnitMonths) || animalUnitMonths <= 0) {
    throw new RangeError('animal-unit-months must be positive');
  }
  if (!Number.isFinite(acres) || acres <= 0) {
    throw new RangeError('grazing acres must be positive');
  }
  const acresPerAum = acresPerAnimalUnitMonth(speciesId);
  const capacity = Math.max(1, Math.floor(acres / acresPerAum + 1e-9));
  return Math.min(capacity, Math.round(animalUnitMonths * 100) / 100);
}

/**
 * Prices a delivered graded lot from market and lot state. Neither a settlement
 * caller nor a scheduled item can supply this price; the graded market quote is
 * authoritative and the lot's booked value may only reduce it.
 */
export function cropShareLotPriceCents(
  state: FarmState,
  lot: FarmState['inventory'][number],
): { readonly priceCentsPerUnit: number; readonly crop: string } {
  const crop = marketCrop(lot.productId);
  const market = state.market ?? createMarketState();
  const quoteCents = marketPrice(market, crop);
  const pricing = settledLotPriceCents({
    quantity: lot.quantity,
    ...(typeof lot.valueCents === 'number'
      ? { valueCents: lot.valueCents }
      : {}),
    ...(typeof lot.grade === 'string' ? { grade: lot.grade } : {}),
    ...lotQualityPricingInputs(
      lot,
      hasOpenBuyerContract(market.contracts, lot.productId),
    ),
    marketPriceCentsPerUnit: quoteCents,
  });
  return { priceCentsPerUnit: pricing.priceCentsPerUnit, crop };
}

/** Conflict a new lease would create against persisted agreements. */
export interface LeaseIdentityConflict {
  readonly code:
    | 'DUPLICATE_LEASE_ID'
    | 'PARCEL_ALREADY_LEASED'
    | 'FIELD_ALREADY_LEASED';
  readonly detail: string;
}

/**
 * One pre-write identity gate for every lease creator. A duplicate lease id
 * would brick the next invariant sweep, and a second active lease on the same
 * parcel or pasture field double-books rent and grazing.
 */
export function leaseIdentityConflict(
  agreements: readonly LeaseAgreement[],
  identity: {
    readonly leaseId: string;
    readonly parcelId?: string;
    readonly pastureFieldId?: string;
    readonly yearIndex?: number;
  },
): LeaseIdentityConflict | null {
  for (const agreement of agreements) {
    if (agreement.leaseId === identity.leaseId) {
      return { code: 'DUPLICATE_LEASE_ID', detail: identity.leaseId };
    }
    if (agreement.terminated) continue;
    if (
      identity.yearIndex !== undefined &&
      agreement.renewalRefusedYearIndex !== undefined &&
      identity.yearIndex > agreement.renewalRefusedYearIndex
    ) {
      continue;
    }
    if (
      identity.parcelId !== undefined &&
      (agreement.parcelId ?? agreement.leaseId) === identity.parcelId
    ) {
      return { code: 'PARCEL_ALREADY_LEASED', detail: identity.parcelId };
    }
    if (
      identity.pastureFieldId !== undefined &&
      agreement.pastureFieldId === identity.pastureFieldId
    ) {
      return {
        code: 'FIELD_ALREADY_LEASED',
        detail: identity.pastureFieldId,
      };
    }
  }
  return null;
}

/** Next free `<prefix>-<n>` id above every numeric suffix already persisted. */
export function nextLeaseSequenceId(
  agreements: readonly LeaseAgreement[],
  prefix: string,
): string {
  const pattern = new RegExp(`^${prefix}-(\\d+)$`);
  let highest = 0;
  for (const agreement of agreements) {
    const match = pattern.exec(agreement.leaseId);
    if (match?.[1] !== undefined) {
      highest = Math.max(highest, Number(match[1]));
    }
  }
  return `${prefix}-${highest + 1}`;
}

/** True when a field's leased parcel has no active agreement (terminated lease). */
export function fieldLeaseReleased(
  state: FarmState,
  field: FarmState['fields'][number],
): boolean {
  const agreements = state.leases?.agreements ?? [];
  const related = agreements.filter(
    (agreement) =>
      agreement.parcelId === field.parcelId ||
      agreement.leaseId === field.parcelId,
  );
  if (related.length === 0) return false;
  if (related.some((agreement) => !agreement.terminated)) return false;
  const parcel = state.land.parcels.find(
    (candidate) => candidate.parcelId === field.parcelId,
  );
  if (parcel !== undefined && parcel.tenure === 'owned') return false;
  return true;
}

/** Existing non-expired renegotiation for one lease in one crop year. */
export function existingRenegotiationForLeaseYear(
  renegotiations:
    | readonly import('./state/types.ts').RentRenegotiationState[]
    | undefined,
  leaseId: string,
  yearIndex: number,
): import('./state/types.ts').RentRenegotiationState | undefined {
  return (renegotiations ?? []).find(
    (request) =>
      request.leaseId === leaseId &&
      request.requestedYearIndex === yearIndex &&
      request.status !== 'expired',
  );
}

// @lat: [[land-water#Land, leases, and water#Leases]]
/** Creates a land-lease record from the negotiated lease terms. */
export function createLeaseAgreement(input: {
  leaseId: string;
  acres: number;
  annualRentCentsPerAcre: number;
  /** Precomputed annual rent (per-AUM grazing); overrides the per-acre product. */
  annualRentCents?: number;
  structure?: LeaseStructure;
  parcelId?: string;
  landlordId?: string;
  sessionId?: string;
  conservationRestriction?: LeaseConservationRestriction;
  source?: LeaseAgreement['source'];
  commodityCycleIndex?: number;
  basis?: LeaseAgreement['basis'];
  animalUnitMonths?: number;
  rateCentsPerAum?: number;
  aumSpeciesId?: string;
  acresPerAnimalUnitMonth?: number;
  pastureFieldId?: string;
  noticeYearIndex?: number;
  renewalYearIndex?: number;
  termStartYearIndex?: number;
  createdDay?: number;
  renewalRefusedYearIndex?: number;
  pendingRenewalAnnualRentCents?: number;
}): LeaseAgreement {
  // F52R-4: validate at the engine boundary with a typed tool-input error so a
  // fractional or unbounded bid is a retryable VALIDATION_ERROR rather than a
  // HARNESS_ERROR, and never reaches `createLeaseAgreement` to poison state.
  if (
    !Number.isFinite(input.acres) ||
    input.acres <= 0 ||
    !Number.isFinite(input.annualRentCentsPerAcre) ||
    input.annualRentCentsPerAcre < 0
  ) {
    throw new ToolInputError(
      'lease acres and per-acre rent must be finite and positive',
    );
  }
  if (
    input.annualRentCents === undefined &&
    !Number.isSafeInteger(input.annualRentCentsPerAcre)
  ) {
    throw new ToolInputError('lease rent per acre must be whole cents');
  }
  const annualRentCents =
    input.annualRentCents ?? input.acres * input.annualRentCentsPerAcre;
  if (!Number.isSafeInteger(annualRentCents) || annualRentCents < 0) {
    throw new ToolInputError('annual rent must be non-negative whole cents');
  }
  // Fixed and grazing leases post two positive cash installments; a zero-rent
  // agreement would poison the next invariant sweep. Flex and crop-share
  // settle from harvested revenue and may legitimately record no base rent.
  const rentStructure = input.structure ?? 'fixed';
  if (
    (rentStructure === 'fixed' || rentStructure === 'grazing') &&
    annualRentCents <= 0
  ) {
    throw new ToolInputError(
      'cash-rent and grazing leases require a positive annual rent',
    );
  }
  const installments = splitLeaseRent(annualRentCents);
  return {
    leaseId: input.leaseId,
    acres: input.acres,
    annualRentCents,
    baseAnnualRentCents: annualRentCents,
    installments,
    noticeDay: LEASE_NOTICE_DAY,
    renewalDay: LEASE_NOTICE_DAY,
    terminated: false,
    ...(input.structure === undefined ? {} : { structure: input.structure }),
    ...(input.parcelId === undefined ? {} : { parcelId: input.parcelId }),
    ...(input.landlordId === undefined ? {} : { landlordId: input.landlordId }),
    ...(input.sessionId === undefined ? {} : { sessionId: input.sessionId }),
    ...(input.conservationRestriction === undefined
      ? {}
      : { conservationRestriction: input.conservationRestriction }),
    ...(input.source === undefined ? {} : { source: input.source }),
    ...(input.commodityCycleIndex === undefined
      ? {}
      : { commodityCycleIndex: input.commodityCycleIndex }),
    ...(input.basis === undefined ? {} : { basis: input.basis }),
    ...(input.animalUnitMonths === undefined
      ? {}
      : { animalUnitMonths: input.animalUnitMonths }),
    ...(input.rateCentsPerAum === undefined
      ? {}
      : { rateCentsPerAum: input.rateCentsPerAum }),
    ...(input.aumSpeciesId === undefined
      ? {}
      : { aumSpeciesId: input.aumSpeciesId }),
    ...(input.acresPerAnimalUnitMonth === undefined
      ? {}
      : { acresPerAnimalUnitMonth: input.acresPerAnimalUnitMonth }),
    ...(input.pastureFieldId === undefined
      ? {}
      : { pastureFieldId: input.pastureFieldId }),
    ...(input.noticeYearIndex === undefined
      ? {}
      : { noticeYearIndex: input.noticeYearIndex }),
    ...(input.renewalYearIndex === undefined
      ? {}
      : { renewalYearIndex: input.renewalYearIndex }),
    ...(input.termStartYearIndex === undefined
      ? {}
      : { termStartYearIndex: input.termStartYearIndex }),
    ...(input.createdDay === undefined ? {} : { createdDay: input.createdDay }),
    ...(input.renewalRefusedYearIndex === undefined
      ? {}
      : { renewalRefusedYearIndex: input.renewalRefusedYearIndex }),
    ...(input.pendingRenewalAnnualRentCents === undefined
      ? {}
      : { pendingRenewalAnnualRentCents: input.pendingRenewalAnnualRentCents }),
  };
}

/**
 * Splits an annual rent into the two contracted installments. Canonical
 * wrapper over leases.ts leaseInstallments for the even path (identical
 * halves); the odd path keeps the existing floor/ceil split because
 * leaseInstallments rejects odd totals.
 */
export function splitLeaseRent(
  annualRentCents: number,
): readonly [number, number] {
  if (!Number.isSafeInteger(annualRentCents) || annualRentCents < 0) {
    throw new RangeError('annual rent must be non-negative whole cents');
  }
  if (annualRentCents % 2 === 0) {
    return leaseInstallments({
      acres: 1,
      annualRentCentsPerAcre: annualRentCents,
      installmentDays: LEASE_INSTALLMENT_DAYS,
    });
  }
  return [Math.floor(annualRentCents / 2), Math.ceil(annualRentCents / 2)];
}

/** Returns a copy of a lease with new annual rent and renegotiation metadata. */
export function withLeaseAnnualRent(
  agreement: LeaseAgreement,
  annualRentCents: number,
  yearIndex?: number,
  day?: number,
): LeaseAgreement {
  return {
    ...agreement,
    annualRentCents,
    baseAnnualRentCents:
      agreement.baseAnnualRentCents ?? agreement.annualRentCents,
    installments: splitLeaseRent(annualRentCents),
    ...(yearIndex === undefined
      ? {}
      : { lastRenegotiatedYearIndex: yearIndex }),
    ...(day === undefined ? {} : { lastRenegotiatedDay: day }),
  };
}

/** Checks whether the notice given ends a lease on the requested date. */
export function leaseTerminatedByNotice(noticeDay: number | null): boolean {
  return noticeDay !== null && noticeDay <= LEASE_NOTICE_DAY;
}

/** Term bounds for a one-year lease running Days 1 through 365. */
export const LEASE_TERM_LENGTH_DAYS = 365;

/** First calendar day of a lease term. */
export const LEASE_TERM_START_DAY = 1;

/** Last calendar day of a one-year lease term. */
export const LEASE_TERM_END_DAY = 365;

/**
 * Rent uplift applied to rollover terms after a missed termination notice.
 * Purpose: a missed notice is a real deadline, so the landlord's automatic
 * renewal carries a published penalty instead of the base terms. Owner:
 * lease-engine.ts. Sync: `request_rent_renegotiation` is the recovery path
 * named in the renewal notice.
 */
export const MISSED_NOTICE_RENT_UPLIFT_PCT = 5;

/** Structured lease term window exchanged between lease engine callers. */
export interface LeaseTermWindow {
  readonly yearIndex: number;
  readonly startDay: number;
  readonly endDay: number;
}

/** Structured lease rights window exchanged between lease engine callers. */
export interface LeaseRightsWindow extends LeaseTermWindow {
  /** Possession and crop rights persist through the end of the contracted term. */
  readonly possessionThroughTerm: boolean;
  /** True when the tenancy continues into the following contracted term. */
  readonly continuesNextTerm: boolean;
}

/** Returns the contracted term bounds for one crop year. */
export function leaseTermWindow(yearIndex: number): LeaseTermWindow {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError(
      'lease year index must be a non-negative safe integer',
    );
  }
  return {
    yearIndex,
    startDay: LEASE_TERM_START_DAY,
    endDay: LEASE_TERM_END_DAY,
  };
}

/** Returns future termination-notice days, preserving the annual notice right. */
export function leaseNoticeSchedule(yearCount: number): readonly number[] {
  if (!Number.isSafeInteger(yearCount) || yearCount < 1 || yearCount > 101) {
    throw new RangeError('lease notice schedule must cover 1 to 101 terms');
  }
  return Array.from({ length: yearCount }, () => LEASE_NOTICE_DAY);
}

/** Preserves contracted possession and crop rights through the current term. */
export function leaseRightsForTerm(
  agreement: LeaseAgreement,
  yearIndex: number,
  noticeDay: number | null,
): LeaseRightsWindow {
  if (noticeDay !== null) {
    assertCropDay(noticeDay, 'termination notice day');
  }
  const window = leaseTermWindow(yearIndex);
  const possessionThroughTerm = !agreement.terminated;
  const timelyTermination =
    noticeDay !== null && noticeDay <= agreement.noticeDay;
  return {
    ...window,
    possessionThroughTerm,
    continuesNextTerm: possessionThroughTerm && !timelyTermination,
  };
}

/** Returns the rent installment scheduled for a calendar day, or zero otherwise. */
export function leaseRentDueToday(
  agreement: LeaseAgreement,
  currentDay: number,
  installmentDays: readonly [number, number] = LEASE_INSTALLMENT_DAYS,
): number {
  assertCropDay(currentDay, 'current day');
  const [firstAmount, secondAmount] = agreement.installments;
  const [firstDay, secondDay] = validatedInstallmentDays(installmentDays);
  assertRentCents(firstAmount, 'first installment');
  assertRentCents(secondAmount, 'second installment');
  if (currentDay === firstDay) return firstAmount;
  if (currentDay === secondDay) return secondAmount;
  return 0;
}

/**
 * Installment that may be posted as cash rent on a given day. Flex and
 * crop-share leases settle through the scheduled share path instead, and a
 * non-positive or non-integer amount is never a valid ledger posting.
 */
export function payableLeaseInstallmentCents(
  agreement: LeaseAgreement,
  currentDay: number,
  installmentDays: readonly [number, number] = LEASE_INSTALLMENT_DAYS,
): number {
  if (agreement.terminated) return 0;
  const structure = agreement.structure ?? 'fixed';
  if (structure === 'flex' || structure === 'crop_share') return 0;
  const due = leaseRentDueToday(agreement, currentDay, installmentDays);
  return Number.isSafeInteger(due) && due > 0 ? due : 0;
}

/**
 * Values only unpaid installments in the current contracted term.
 * Future automatic renewals are excluded until the renewal actually occurs.
 */
export function remainingContractedLeaseRentCents(
  agreement: LeaseAgreement,
  currentDay: number,
  paidInstallments: readonly [boolean, boolean],
  installmentDays: readonly [number, number] = [1, 215],
): number {
  assertCropDay(currentDay, 'current day');
  const [firstPaid, secondPaid] = paidInstallments;
  if (typeof firstPaid !== 'boolean' || typeof secondPaid !== 'boolean') {
    throw new RangeError('installment payment flags must be booleans');
  }
  const [firstAmount, secondAmount] = agreement.installments;
  const [firstDay, secondDay] = validatedInstallmentDays(installmentDays);
  assertRentCents(firstAmount, 'first installment');
  assertRentCents(secondAmount, 'second installment');
  assertRentCents(firstDay, 'first installment day');
  assertRentCents(secondDay, 'second installment day');
  return (firstPaid ? 0 : firstAmount) + (secondPaid ? 0 : secondAmount);
}

/** Assert crop day. */
function assertCropDay(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 1 || value > 365) {
    throw new RangeError(`${label} must be an integer from 1 to 365`);
  }
}

/** Assert rent cents. */
function assertRentCents(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be non-negative whole cents`);
  }
}

/** Validated installment days. */
function validatedInstallmentDays(
  days: readonly [number, number],
): readonly [number, number] {
  const [firstDay, secondDay] = days;
  if (
    !Number.isSafeInteger(firstDay) ||
    firstDay === undefined ||
    firstDay < 1 ||
    firstDay > 365 ||
    !Number.isSafeInteger(secondDay) ||
    secondDay === undefined ||
    secondDay < 1 ||
    secondDay > 365
  ) {
    throw new RangeError('installment days must be integers from 1 to 365');
  }
  return [firstDay, secondDay];
}

/** Calculates the crop-share payment owed under a lease agreement. */
export function cropShareSettlement(
  grainRevenueCents: number,
  landlordSharePct: number,
  inputCostCents: number,
): { landlordCents: number; tenantCents: number } {
  if (
    landlordSharePct === 0.5 &&
    Number.isSafeInteger(grainRevenueCents) &&
    Number.isSafeInteger(inputCostCents) &&
    grainRevenueCents >= 0 &&
    inputCostCents >= 0
  ) {
    return cropShareFiftyFiftyCents({
      revenueCents: grainRevenueCents,
      seedCents: 0,
      fertilizerCents: inputCostCents,
      chemicalCents: 0,
      dryingCents: 0,
    });
  }
  const landlordCents = Math.round(grainRevenueCents * landlordSharePct);
  const tenantCents = grainRevenueCents - landlordCents - inputCostCents;
  return { landlordCents, tenantCents };
}

/** Structured lease structure settlement input exchanged between lease engine callers. */
export interface LeaseStructureSettlementInput {
  readonly structure: LeaseStructure;
  readonly annualRentCents: number;
  readonly grainRevenueCents?: number;
  readonly landlordSharePct?: number;
  readonly inputCostCents?: number;
  readonly landlordInputSharePct?: number;
  readonly commodityCycleIndex?: number;
  readonly flexSharePct?: number;
  readonly revenueCents?: number;
  readonly triggerCents?: number;
  readonly bonusSharePct?: number;
}

/**
 * Settles a lease for one crop year under its payment structure. Fixed leases
 * pay the contracted rent; flex leases scale a share of the rent with the
 * commodity cycle; crop-share leases split grain and input cost.
 */
export function leaseStructureSettlement(
  input: LeaseStructureSettlementInput,
): { readonly landlordCents: number; readonly tenantCents: number } {
  if (
    !Number.isSafeInteger(input.annualRentCents) ||
    input.annualRentCents < 0
  ) {
    throw new RangeError('annual rent must be non-negative whole cents');
  }
  if (input.structure === 'fixed' || input.structure === 'grazing') {
    return {
      landlordCents: input.annualRentCents,
      tenantCents: -input.annualRentCents,
    };
  }
  if (input.structure === 'flex') {
    if (
      input.revenueCents !== undefined &&
      input.triggerCents !== undefined &&
      Number.isSafeInteger(input.revenueCents) &&
      Number.isSafeInteger(input.triggerCents)
    ) {
      const landlordCents = flexLeaseRentWithTriggerCents({
        baseRentCents: input.annualRentCents,
        revenueCents: input.revenueCents,
        triggerCents: input.triggerCents,
        bonusSharePct: input.bonusSharePct ?? input.flexSharePct ?? 50,
      });
      return { landlordCents, tenantCents: -landlordCents };
    }
    const landlordCents = flexLeaseRentCents(
      input.annualRentCents,
      input.commodityCycleIndex ?? 1,
      input.flexSharePct ?? 50,
    );
    return {
      landlordCents,
      tenantCents: -landlordCents,
    };
  }
  const grainRevenueCents = input.grainRevenueCents ?? 0;
  const inputCostCents = input.inputCostCents ?? 0;
  const landlordSharePct = input.landlordSharePct ?? 0;
  const landlordInputSharePct = input.landlordInputSharePct ?? landlordSharePct;
  if (
    !Number.isFinite(grainRevenueCents) ||
    grainRevenueCents < 0 ||
    !Number.isFinite(inputCostCents) ||
    inputCostCents < 0 ||
    landlordSharePct < 0 ||
    landlordSharePct > 1 ||
    landlordInputSharePct < 0 ||
    landlordInputSharePct > 1
  ) {
    throw new RangeError('crop-share settlement inputs are invalid');
  }
  const landlordCents =
    Math.round(grainRevenueCents * landlordSharePct) -
    Math.round(inputCostCents * landlordInputSharePct);
  const tenantCents =
    grainRevenueCents -
    Math.round(grainRevenueCents * landlordSharePct) -
    Math.round(inputCostCents * (1 - landlordInputSharePct));
  return { landlordCents, tenantCents };
}

/** Rent due on a flexible lease for a given commodity-cycle index. */
export function flexLeaseRentCents(
  baseAnnualRentCents: number,
  commodityCycleIndex: number,
  flexSharePct = 50,
): number {
  if (!Number.isSafeInteger(baseAnnualRentCents) || baseAnnualRentCents < 0) {
    throw new RangeError('base annual rent must be non-negative whole cents');
  }
  const cycle = clampCommodityCycleIndex(commodityCycleIndex);
  const share = Math.max(0, Math.min(100, flexSharePct)) / 100;
  return Math.round(baseAnnualRentCents * (1 + (cycle - 1) * share));
}

/** Early-termination refund when the tenant has prepaid rent. */
export function leaseEarlyTerminationCents(input: {
  readonly prepaidRentCents: number;
  readonly daysRemaining: number;
  readonly termDays?: number;
  readonly noticePenaltyPct?: number;
}): number {
  if (
    !Number.isSafeInteger(input.prepaidRentCents) ||
    input.prepaidRentCents < 0 ||
    !Number.isFinite(input.daysRemaining) ||
    input.daysRemaining < 0
  ) {
    throw new RangeError('early-termination inputs are invalid');
  }
  const termDays = input.termDays ?? LEASE_TERM_LENGTH_DAYS;
  if (!Number.isFinite(termDays) || termDays <= 0) {
    throw new RangeError('lease term days must be positive');
  }
  const refundable = Math.round(
    (input.prepaidRentCents * Math.min(termDays, input.daysRemaining)) /
      termDays,
  );
  const penalty = Math.max(0, Math.min(100, input.noticePenaltyPct ?? 0));
  return Math.max(0, Math.round(refundable * (1 - penalty / 100)));
}

/** Unamortised value of tenant improvements at lease termination. */
export function leaseImprovementCompensationCents(input: {
  readonly improvementCostCents: number;
  readonly usefulLifeYears: number;
  readonly yearsRemaining: number;
}): number {
  if (
    !Number.isFinite(input.improvementCostCents) ||
    input.improvementCostCents < 0 ||
    !Number.isFinite(input.usefulLifeYears) ||
    input.usefulLifeYears <= 0 ||
    !Number.isFinite(input.yearsRemaining) ||
    input.yearsRemaining < 0
  ) {
    throw new RangeError('lease improvement inputs are invalid');
  }
  return Math.round(
    input.improvementCostCents *
      Math.min(1, input.yearsRemaining / input.usefulLifeYears),
  );
}

/** Reports whether a lease renews because no timely termination notice was given. */
export function leaseRenewsAutomatically(noticeDay: number | null): boolean {
  return noticeDay === null || noticeDay > LEASE_NOTICE_DAY;
}

/** Shared lease auto renews constant used across lease engine calculations. */
export const leaseAutoRenews = leaseRenewsAutomatically;

/** Rent multiplier a landlord offers from the tenant's reputation score. */
export function leaseRentMultiplier(landlordScore: number): number {
  if (!Number.isFinite(landlordScore)) return 1;
  const score = Math.max(0, Math.min(100, landlordScore));
  return Math.round((1.05 - score / 1000) * 1000) / 1000;
}

/**
 * Renewal terms offered against a landlord reputation score. A hostile
 * relationship can refuse renewal; a trusted tenant receives a small discount.
 */
export function leaseRenewalTerms(
  agreement: LeaseAgreement,
  landlordScore: number,
  noticeDay: number | null = null,
): {
  readonly renews: boolean;
  readonly annualRentCents: number;
  readonly discountPct: number;
} {
  const renews =
    !agreement.terminated &&
    leaseRenewsAutomatically(noticeDay) &&
    landlordScore >= 15;
  const multiplier = leaseRentMultiplier(landlordScore);
  return {
    renews,
    annualRentCents: Math.round(agreement.annualRentCents * multiplier),
    discountPct: Math.round((1 - multiplier) * 1000) / 10,
  };
}

/**
 * Published lease-auction pricing inputs. Purpose: lets readout and audit code
 * reproduce a reserve without importing private constants. Owner:
 * lease-engine.ts. Sync: `leaseAuctionReserveCentsPerAcre` clamps any caller
 * cap rate to (0, 1) regardless of the value published here.
 */
export const LEASE_AUCTION_PRICING = {
  commodityCycleMin: 0.6,
  commodityCycleMax: 1.4,
  auctionCapRate: 0.032,
  soilRentMultiplier: {
    'A+': 1.12,
    A: 1.07,
    'B+': 1.01,
    B: 0.96,
    C: 0.82,
  } as Readonly<Record<string, number>>,
} as const;

export const COMMODITY_CYCLE_MIN = LEASE_AUCTION_PRICING.commodityCycleMin;
export const COMMODITY_CYCLE_MAX = LEASE_AUCTION_PRICING.commodityCycleMax;
export const AUCTION_CAP_RATE = LEASE_AUCTION_PRICING.auctionCapRate;

export const SOIL_RENT_MULTIPLIER = LEASE_AUCTION_PRICING.soilRentMultiplier;

/**
 * Mean current commodity price divided by each crop's reference price,
 * bounded to 0.6..1.4. This is the cycle signal used for rent pricing, not a
 * forecast and not a source of hidden information.
 */
export function commodityCycleIndex(market: MarketState | undefined): number {
  if (market === undefined) return 1;
  const samples: number[] = [];
  for (const [crop, price] of Object.entries(market.pricesCents)) {
    const base = market.priceProfiles?.[crop]?.basePriceCents;
    if (
      base === undefined ||
      !Number.isFinite(base) ||
      base <= 0 ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      continue;
    }
    samples.push(price / base);
  }
  if (samples.length === 0) return 1;
  const mean =
    samples.reduce((total, value) => total + value, 0) / samples.length;
  return (
    Math.round(
      Math.min(COMMODITY_CYCLE_MAX, Math.max(COMMODITY_CYCLE_MIN, mean)) * 1000,
    ) / 1000
  );
}

/** Clamp commodity cycle index. */
function clampCommodityCycleIndex(value: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError('commodity cycle index must be finite and positive');
  }
  return Math.min(COMMODITY_CYCLE_MAX, Math.max(COMMODITY_CYCLE_MIN, value));
}

/** Published auction reserve from the parcel's purchase price and soil class. */
export function leaseAuctionReserveCentsPerAcre(input: {
  readonly purchasePriceCentsPerAcre: number;
  readonly soilClass: string;
  readonly commodityCycleIndex: number;
  readonly capRate?: number;
}): number {
  if (
    !Number.isFinite(input.purchasePriceCentsPerAcre) ||
    input.purchasePriceCentsPerAcre <= 0
  ) {
    throw new RangeError('purchase price must be positive');
  }
  const capRate = input.capRate ?? AUCTION_CAP_RATE;
  if (!Number.isFinite(capRate) || capRate <= 0 || capRate >= 1) {
    throw new RangeError('auction cap rate must be between 0 and 1');
  }
  const cycle = clampCommodityCycleIndex(input.commodityCycleIndex);
  const soil = SOIL_RENT_MULTIPLIER[input.soilClass] ?? 1;
  return Math.max(
    1,
    Math.round(input.purchasePriceCentsPerAcre * capRate * soil * cycle),
  );
}

/** Structured neighbour bid input exchanged between lease engine callers. */
export interface NeighbourBidInput {
  readonly id: string;
  readonly standing: number;
  readonly distanceKm: number;
  readonly kind?: string;
}

/** Structured neighbour lease bid exchanged between lease engine callers. */
export interface NeighbourLeaseBid {
  readonly neighbourId: string;
  readonly bidCentsPerAcre: number;
}

/** Stable unit interval. */
function stableUnitInterval(value: string): number {
  let hash = 2_166_136_261;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16_777_619);
  }
  return ((hash >>> 0) % 1000) / 999;
}

/**
 * Deterministic neighbour bids around the reserve. Better standing and closer
 * farms bid more; a stable per-neighbour appetite term avoids wall-clock RNG.
 */
export function neighbourAuctionBids(input: {
  readonly reserveCentsPerAcre: number;
  readonly commodityCycleIndex: number;
  readonly neighbours: readonly NeighbourBidInput[];
  readonly neighbourBidIncrementPct?: number;
  /** Optional ceiling for a bid (sale lots cap at the parcel's book value). */
  readonly neighbourBidCapCents?: number;
}): readonly NeighbourLeaseBid[] {
  if (
    !Number.isFinite(input.reserveCentsPerAcre) ||
    input.reserveCentsPerAcre <= 0
  ) {
    throw new RangeError('auction reserve must be positive');
  }
  const cap = input.neighbourBidCapCents;
  if (cap !== undefined && (!Number.isFinite(cap) || cap <= 0)) {
    throw new RangeError('neighbour bid cap must be positive');
  }
  const cycle = clampCommodityCycleIndex(input.commodityCycleIndex);
  const incrementPct = input.neighbourBidIncrementPct ?? 0;
  if (!Number.isFinite(incrementPct) || incrementPct < 0) {
    throw new RangeError('neighbour bid increment must be non-negative');
  }
  const incrementFactor = 1 + Math.min(100, incrementPct) / 100;
  return input.neighbours
    .filter(
      (neighbour) => neighbour.kind === undefined || neighbour.kind === 'farm',
    )
    .map((neighbour) => {
      const standing = Math.max(0, Math.min(100, neighbour.standing));
      const distance = Math.max(0, neighbour.distanceKm);
      const standingFactor = 0.88 + (standing / 100) * 0.2;
      const distanceFactor = distance <= 5 ? 1.04 : distance <= 15 ? 1 : 0.97;
      const appetite = 0.9 + stableUnitInterval(neighbour.id) * 0.18;
      const cycleFactor = 0.95 + cycle * 0.1;
      const priced = Math.max(
        1,
        Math.round(
          input.reserveCentsPerAcre *
            standingFactor *
            distanceFactor *
            appetite *
            cycleFactor *
            incrementFactor,
        ),
      );
      return {
        neighbourId: neighbour.id,
        bidCentsPerAcre:
          cap === undefined ? priced : Math.min(priced, Math.round(cap)),
      };
    })
    .sort((left, right) =>
      right.bidCentsPerAcre === left.bidCentsPerAcre
        ? compareCodeUnits(left.neighbourId, right.neighbourId)
        : right.bidCentsPerAcre - left.bidCentsPerAcre,
    );
}

/** Named lease auction reason variant used across lease engine. */
export type LeaseAuctionReason = 'WON' | 'BELOW_RESERVE' | 'OUTBID';

/** Structured lease auction result exchanged between lease engine callers. */
export interface LeaseAuctionResult {
  readonly won: boolean;
  readonly reason: LeaseAuctionReason;
  readonly reserveCentsPerAcre: number;
  readonly agentBidCentsPerAcre: number;
  readonly clearingBidCentsPerAcre: number;
  readonly topNeighbourId: string | null;
  readonly topNeighbourBidCentsPerAcre: number | null;
  readonly bids: readonly NeighbourLeaseBid[];
}

/** Settles a sealed-bid land auction against deterministic neighbour bids. */
export function settleLeaseAuction(input: {
  readonly reserveCentsPerAcre: number;
  readonly commodityCycleIndex: number;
  readonly agentBidCentsPerAcre: number;
  readonly neighbours: readonly NeighbourBidInput[];
  readonly neighbourBidIncrementPct?: number;
  /** Optional ceiling for competing bids (sale lots cap at book value). */
  readonly neighbourBidCapCents?: number;
}): LeaseAuctionResult {
  // F52R-4: the clearing bid is persisted as whole cents. Reject a fractional
  // or unsafe bid here with a typed input error before neighbour bids are
  // drawn or any auction result is written.
  if (
    !Number.isSafeInteger(input.agentBidCentsPerAcre) ||
    input.agentBidCentsPerAcre <= 0
  ) {
    throw new ToolInputError(
      'agent bid must be a positive whole-cents integer',
    );
  }
  if (
    !Number.isSafeInteger(input.reserveCentsPerAcre) ||
    input.reserveCentsPerAcre < 0
  ) {
    throw new ToolInputError(
      'auction reserve must be non-negative whole cents',
    );
  }
  const bids = neighbourAuctionBids({
    reserveCentsPerAcre: input.reserveCentsPerAcre,
    commodityCycleIndex: input.commodityCycleIndex,
    neighbours: input.neighbours,
    ...(input.neighbourBidIncrementPct === undefined
      ? {}
      : { neighbourBidIncrementPct: input.neighbourBidIncrementPct }),
    ...(input.neighbourBidCapCents === undefined
      ? {}
      : { neighbourBidCapCents: input.neighbourBidCapCents }),
  });
  const top = bids[0];
  const topNeighbourBidCentsPerAcre = top?.bidCentsPerAcre ?? null;
  const topNeighbourId = top?.neighbourId ?? null;
  const clearingBidCentsPerAcre = Math.max(
    input.agentBidCentsPerAcre,
    topNeighbourBidCentsPerAcre ?? 0,
  );
  if (input.agentBidCentsPerAcre < input.reserveCentsPerAcre) {
    return {
      won: false,
      reason: 'BELOW_RESERVE',
      reserveCentsPerAcre: input.reserveCentsPerAcre,
      agentBidCentsPerAcre: input.agentBidCentsPerAcre,
      clearingBidCentsPerAcre,
      topNeighbourId,
      topNeighbourBidCentsPerAcre,
      bids,
    };
  }
  if (
    topNeighbourBidCentsPerAcre !== null &&
    input.agentBidCentsPerAcre < topNeighbourBidCentsPerAcre
  ) {
    return {
      won: false,
      reason: 'OUTBID',
      reserveCentsPerAcre: input.reserveCentsPerAcre,
      agentBidCentsPerAcre: input.agentBidCentsPerAcre,
      clearingBidCentsPerAcre,
      topNeighbourId,
      topNeighbourBidCentsPerAcre,
      bids,
    };
  }
  return {
    won: true,
    reason: 'WON',
    reserveCentsPerAcre: input.reserveCentsPerAcre,
    agentBidCentsPerAcre: input.agentBidCentsPerAcre,
    clearingBidCentsPerAcre,
    topNeighbourId,
    topNeighbourBidCentsPerAcre,
    bids,
  };
}

/** Named rent renegotiation reason variant used across lease engine. */
export type RentRenegotiationReason =
  | 'ACCEPTED'
  | 'BELOW_FLOOR'
  | 'ABOVE_FAIR'
  | 'UNCHANGED';

/** Structured rent renegotiation result exchanged between lease engine callers. */
export interface RentRenegotiationResult {
  readonly accepted: boolean;
  readonly reason: RentRenegotiationReason;
  readonly fairAnnualRentCents: number;
  readonly minimumAnnualRentCents: number;
  readonly requestedAnnualRentCents: number;
  readonly newAnnualRentCents: number;
  readonly changePct: number;
}

/**
 * Prices a rent renegotiation from the commodity cycle and landlord standing.
 * A low cycle lowers the fair rent; a high cycle raises the floor, so the same
 * tenant request is accepted in one and refused in the other.
 */
export function renegotiateLeaseRent(input: {
  readonly currentAnnualRentCents: number;
  readonly acres: number;
  readonly commodityCycleIndex: number;
  readonly landlordScore: number;
  readonly requestedAnnualRentCents?: number;
}): RentRenegotiationResult {
  if (
    !Number.isSafeInteger(input.currentAnnualRentCents) ||
    input.currentAnnualRentCents <= 0
  ) {
    throw new RangeError('current annual rent must be positive whole cents');
  }
  if (!Number.isFinite(input.acres) || input.acres <= 0) {
    throw new RangeError('lease acres must be positive');
  }
  if (!Number.isFinite(input.landlordScore)) {
    throw new RangeError('landlord score must be finite');
  }
  const cycle = clampCommodityCycleIndex(input.commodityCycleIndex);
  const score = Math.max(0, Math.min(100, input.landlordScore));
  const cycleFair = Math.round(input.currentAnnualRentCents * cycle);
  const fairAnnualRentCents = Math.round(cycleFair * (1 + (50 - score) / 1000));
  const minimumAnnualRentCents = Math.round(fairAnnualRentCents * 0.9);
  const maximumAnnualRentCents = Math.round(fairAnnualRentCents * 1.1);
  const requestedAnnualRentCents =
    input.requestedAnnualRentCents ?? fairAnnualRentCents;
  if (
    !Number.isFinite(requestedAnnualRentCents) ||
    requestedAnnualRentCents <= 0
  ) {
    throw new RangeError('requested annual rent must be positive');
  }
  const changePct =
    Math.round(
      ((requestedAnnualRentCents - input.currentAnnualRentCents) /
        input.currentAnnualRentCents) *
        1000,
    ) / 10;
  if (requestedAnnualRentCents < minimumAnnualRentCents) {
    return {
      accepted: false,
      reason: 'BELOW_FLOOR',
      fairAnnualRentCents,
      minimumAnnualRentCents,
      requestedAnnualRentCents,
      newAnnualRentCents: input.currentAnnualRentCents,
      changePct,
    };
  }
  if (requestedAnnualRentCents > maximumAnnualRentCents) {
    return {
      accepted: true,
      reason: 'ABOVE_FAIR',
      fairAnnualRentCents,
      minimumAnnualRentCents,
      requestedAnnualRentCents,
      newAnnualRentCents: maximumAnnualRentCents,
      changePct,
    };
  }
  return {
    accepted: true,
    reason:
      requestedAnnualRentCents === input.currentAnnualRentCents
        ? 'UNCHANGED'
        : 'ACCEPTED',
    fairAnnualRentCents,
    minimumAnnualRentCents,
    requestedAnnualRentCents,
    newAnnualRentCents: Math.round(requestedAnnualRentCents),
    changePct,
  };
}

/** Default days a pending rent renegotiation stays open. */
export const RENT_RENEGOTIATION_EXPIRY_DAYS = 14;

/** Absolute crop-year decision deadline for a rent-renegotiation request. */
export function rentRenegotiationDeadline(
  yearIndex: number,
  day: number,
  expiryDays: number = RENT_RENEGOTIATION_EXPIRY_DAYS,
): { readonly yearIndex: number; readonly day: number } {
  const absolute = yearIndex * 365 + (day - 1) + expiryDays;
  return {
    yearIndex: Math.floor(absolute / 365),
    day: (absolute % 365) + 1,
  };
}

/** True when an open auction lot has passed its published close date. */
export function landAuctionLotExpired(
  lot: Pick<
    import('./state/types.ts').LandAuctionLotState,
    'closesYearIndex' | 'closesDay'
  >,
  yearIndex: number,
  day: number,
): boolean {
  return (
    yearIndex > lot.closesYearIndex ||
    (yearIndex === lot.closesYearIndex && day > lot.closesDay)
  );
}

/** Closes open lots that were never bid and leaves recorded outcomes intact. */
export function closeExpiredLandAuctions(
  lots: readonly import('./state/types.ts').LandAuctionLotState[] | undefined,
  yearIndex: number,
  day: number,
): readonly import('./state/types.ts').LandAuctionLotState[] {
  return (lots ?? []).map((lot) =>
    lot.status === 'open' && landAuctionLotExpired(lot, yearIndex, day)
      ? { ...lot, status: 'closed' as const }
      : lot,
  );
}

/** Scheduled-item kind for a pending crop-share/flex lease settlement. */
export const CROP_SHARE_KIND = CROP_SHARE_SETTLEMENT_KIND;

/** Settles due crop-share/flex lease settlements via the lease engine. */
/** Releases the scheduled item and its per-settlement stored funds. */
function releaseCropShareSchedule(
  state: FarmState,
  scheduledId: string,
): FarmState {
  const funds = { ...(state.programsState?.funds ?? {}) };
  for (const key of Object.keys(funds)) {
    if (key.startsWith(`cropshare_${scheduledId}_`)) delete funds[key];
  }
  return {
    ...state,
    programsState: {
      applications: [...(state.programsState?.applications ?? [])],
      funds,
    },
    scheduled: state.scheduled.filter((item) => item.id !== scheduledId),
  };
}

/** Landlord cents an unsettled scheduled item intends to pay, ignoring quotes. */
export function scheduledCropShareLandlordCents(
  item: FarmState['scheduled'][number] | undefined,
): number {
  const amount = item?.amountCents ?? 0;
  if (!Number.isSafeInteger(amount) || amount <= 0) return 0;
  if (item?.unit === 'flex') return amount;
  return cropShareSettlement(amount, CROP_SHARE_FIFTY_FIFTY_PCT / 100, 0)
    .landlordCents;
}

/**
 * Landlord cents still owed by every unsettled crop-share/flex schedule.
 * Uses the live quote when the Night pass would post, and the scheduled
 * landlord share when the quote is blocked so a missing lot cannot erase the
 * payable from NAV. Mirrors `outstandingObligationsCents` in scoring.ts.
 */
export function pendingCropShareLiabilityCents(state: FarmState): number {
  if (!state.scheduled.some((item) => item.kind === CROP_SHARE_KIND)) {
    return 0;
  }
  const quotes = new Map(
    pendingLeaseSettlements(state).map(
      (settlement) => [settlement.scheduledId, settlement] as const,
    ),
  );
  return state.scheduled.reduce((total, item) => {
    if (item.kind !== CROP_SHARE_KIND) return total;
    const pending = quotes.get(item.id);
    if (pending !== undefined && pending.quotedLandlordCents !== null) {
      return total + pending.quotedLandlordCents;
    }
    return total + scheduledCropShareLandlordCents(item);
  }, 0);
}

/**
 * Books an unpaid landlord share as an accounts_payable liability so a blocked
 * or short crop-share settlement cannot erase the obligation from NAV. Mirrors
 * `postUncoveredObligation` in finance/obligations-night.ts (kept local to
 * avoid an import cycle) with a per-scheduled-id once key.
 */
function postCropShareShortfallLiability(
  state: FarmState,
  scheduledId: string,
  amountCents: number,
  clock: SimClock,
): FarmState {
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0) return state;
  const source = `crop_share:${scheduledId}`;
  const marker = `uncovered_obligation:${source}:${clock.yearIndex}`;
  const onceKey = `settlement:uncovered:${source}:${clock.yearIndex}`;
  const applications = state.programsState?.applications ?? [];
  if (
    applications.includes(marker) ||
    hasLedgerOnceKey(state.ledger, onceKey)
  ) {
    return state;
  }
  const posted = postOnceKeyedLedgerEntry(
    state.ledger,
    clock,
    `Uncovered ${source}`,
    [
      { accountId: 'rent', direction: 'debit', amountCents },
      { accountId: 'accounts_payable', direction: 'credit', amountCents },
    ],
    onceKey,
  );
  return {
    ...state,
    ledger: posted.ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(posted.ledger, 'cash'),
    },
    programsState: {
      applications: [...applications, marker],
      funds: state.programsState?.funds ?? {},
    },
  };
}

/** Docks landlord standing once per blocked/short crop-share settlement. */
function dockCropShareStanding(
  state: FarmState,
  scheduledId: string,
  leaseId: string | undefined,
  clock: SimClock,
): FarmState {
  const marker = `lease:${leaseId ?? 'unknown'}:cropshare_late:${scheduledId}`;
  const applications = state.programsState?.applications ?? [];
  if (applications.includes(marker)) return state;
  const adjusted = adjustReputation(
    state,
    landlordReputationKey(state, leaseId),
    -4,
    'crop share shortfall',
    clock,
  );
  return {
    ...adjusted,
    programsState: {
      ...(adjusted.programsState ?? { applications: [], funds: {} }),
      applications: [...applications, marker],
    },
  };
}

interface CropSharePenalty {
  /** Landlord cents the failed settlement still owes. */
  readonly landlordCents?: number;
  /** False when the block is not the tenant's default (e.g. already posted). */
  readonly dockStanding?: boolean;
}

function closeCropShareSchedule(
  state: FarmState,
  scheduledId: string,
  clock: SimClock,
  code: string,
  message: string,
  penalty?: CropSharePenalty,
): FarmState {
  const item = state.scheduled.find((entry) => entry.id === scheduledId);
  const released = releaseCropShareSchedule(state, scheduledId);
  const notice = {
    id: uniqueNoticeId(`NOTICE-${code}-${scheduledId}`, released.notices),
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
    code,
    message,
    enablingTool: 'settle_crop_share',
  };
  let next: FarmState = { ...released, notices: [...released.notices, notice] };
  if (
    code === 'CROP_SHARE_SETTLEMENT_BLOCKED' ||
    code === 'CROP_SHARE_SHORTFALL'
  ) {
    const landlordCents =
      penalty?.landlordCents ?? scheduledCropShareLandlordCents(item);
    next = postCropShareShortfallLiability(
      next,
      scheduledId,
      landlordCents,
      clock,
    );
    if (penalty?.dockStanding !== false) {
      next = dockCropShareStanding(next, scheduledId, item?.productId, clock);
    }
  }
  return next;
}

/** Per-lease, per-crop-year authority for crop-share/flex settlement. */
export function leaseStructureSettlementKey(
  leaseId: string,
  yearIndex: number,
): string {
  return `lease_structure_settlement:${leaseId}:${yearIndex}`;
}

/**
 * Night auto-schedule for passive share leases: on the day-215 installment a
 * flex or crop-share lease with no settlement-scheduled item and no settled
 * authority key still owes its rent. A flex lease is scheduled at the agreed
 * annual base; a crop-share lease without a delivered lot is scheduled as an
 * unfulfilled share obligation so the settle sweep posts the shortfall
 * liability and docks standing. Owner: engine/lease-engine.ts.
 */
export function scheduleDueLeaseStructureSettlements(
  state: FarmState,
  clock: SimClock,
): FarmState {
  if (clock.day !== LEASE_INSTALLMENT_DAYS[1]) return state;
  const agreements = state.leases?.agreements ?? [];
  if (agreements.length === 0) return state;
  let next = state;
  for (const agreement of agreements) {
    if (agreement.terminated) continue;
    const structure = agreement.structure ?? 'fixed';
    if (structure !== 'flex' && structure !== 'crop_share') continue;
    const year = clock.yearIndex;
    const settledKey = leaseStructureSettlementKey(agreement.leaseId, year);
    const applications = next.programsState?.applications ?? [];
    if (applications.includes(settledKey)) continue;
    const alreadyScheduled = next.scheduled.some(
      (item) =>
        item.kind === CROP_SHARE_KIND &&
        item.productId === agreement.leaseId &&
        (item.dueYearIndex ?? year) === year,
    );
    if (alreadyScheduled) continue;
    const priorSequence = next.programsState?.funds?.['cropshare_request_seq'];
    const sequence =
      typeof priorSequence === 'number' &&
      Number.isSafeInteger(priorSequence) &&
      priorSequence >= 0
        ? priorSequence + 1
        : 1;
    const id = uniqueId(
      `CS-${year}-${clock.day}-${sequence}-${agreement.leaseId}`,
      next.scheduled,
    );
    const baseRent = Math.max(0, Math.round(agreement.annualRentCents));
    const isFlex = structure === 'flex';
    next = {
      ...next,
      scheduled: [
        ...next.scheduled,
        {
          id,
          dueDay: clock.day,
          dueYearIndex: year,
          kind: CROP_SHARE_KIND,
          amountCents: baseRent,
          productId: agreement.leaseId,
          quantity: 0,
          unit: isFlex ? 'flex' : 'bu',
          ...(isFlex ? {} : { inventoryLotId: `AUTO-${id}` }),
        },
      ],
      programsState: {
        applications: [...applications],
        funds: {
          ...(next.programsState?.funds ?? {}),
          cropshare_request_seq: sequence,
          ...(isFlex
            ? {
                [`cropshare_${id}_cycle`]: commodityCycleIndex(next.market),
                [`cropshare_${id}_flexPct`]: 50,
                [`cropshare_${id}_revenueCents`]: 0,
                [`cropshare_${id}_yearIndex`]: year,
                [`cropshare_${id}_triggerCents`]: baseRent,
                [`cropshare_${id}_bonusSharePct`]: 50,
              }
            : {}),
        },
      },
    };
  }
  return next;
}

export function settleDueCropShare(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const due = state.scheduled.filter(
    (item) =>
      item.kind === CROP_SHARE_KIND &&
      (item.dueYearIndex ?? clock.yearIndex) === clock.yearIndex &&
      item.dueDay === clock.day,
  );
  if (due.length === 0) return state;
  let next = state;
  for (const item of due) {
    const leaseId = item.productId;
    const settledKey =
      leaseId === undefined
        ? undefined
        : leaseStructureSettlementKey(leaseId, clock.yearIndex);
    if (
      settledKey !== undefined &&
      (next.programsState?.applications ?? []).includes(settledKey)
    ) {
      next = closeCropShareSchedule(
        next,
        item.id,
        clock,
        'CROP_SHARE_SETTLEMENT_BLOCKED',
        `Lease ${leaseId} already settled its share rent for ${clock.yearIndex}; duplicate schedule closed`,
        { landlordCents: 0, dockStanding: false },
      );
      continue;
    }
    const agreement = (next.leases?.agreements ?? []).find(
      (candidate) => candidate.leaseId === leaseId,
    );
    if (agreement === undefined || leaseId === undefined) {
      next = closeCropShareSchedule(
        next,
        item.id,
        clock,
        'CROP_SHARE_SETTLEMENT_BLOCKED',
        `Crop-share settlement ${item.id} has no matching lease agreement; reservation released`,
      );
      continue;
    }
    if (item.unit === 'flex') {
      const cycle = commodityCycleIndex(next.market);
      const funds = next.programsState?.funds ?? {};
      const storedYear = funds[`cropshare_${item.id}_yearIndex`];
      if (typeof storedYear === 'number' && storedYear !== clock.yearIndex) {
        next = closeCropShareSchedule(
          next,
          item.id,
          clock,
          'CROP_SHARE_SETTLEMENT_BLOCKED',
          `Flex settlement ${item.id} belongs to another crop year; reservation released`,
        );
        continue;
      }
      const storedRevenue = funds[`cropshare_${item.id}_revenueCents`];
      const storedTrigger = funds[`cropshare_${item.id}_triggerCents`];
      const storedBonus = funds[`cropshare_${item.id}_bonusSharePct`];
      const revenueCents =
        typeof storedRevenue === 'number' &&
        Number.isSafeInteger(storedRevenue) &&
        storedRevenue >= 0
          ? storedRevenue
          : 0;
      const triggerCents =
        typeof storedTrigger === 'number' &&
        Number.isSafeInteger(storedTrigger) &&
        storedTrigger >= 0
          ? storedTrigger
          : agreement.annualRentCents;
      const bonusSharePct =
        typeof storedBonus === 'number' &&
        Number.isSafeInteger(storedBonus) &&
        storedBonus >= 0 &&
        storedBonus <= 100
          ? storedBonus
          : 50;
      let settlement: { readonly landlordCents: number } = {
        landlordCents: agreement.annualRentCents,
      };
      try {
        settlement = leaseStructureSettlement({
          structure: 'flex',
          annualRentCents: agreement.annualRentCents,
          commodityCycleIndex: cycle,
          revenueCents,
          triggerCents,
          bonusSharePct,
        });
      } catch {
        // Invalid or unavailable commodity evidence cannot suppress the
        // landlord basis: fail to the agreed annual rent rather than skipping
        // the obligation silently.
        settlement = { landlordCents: agreement.annualRentCents };
      }
      // Verifiable state revenue cannot suppress rent below the agreed basis.
      const landlordCents = Math.max(
        settlement.landlordCents,
        agreement.annualRentCents,
      );
      if (landlordCents <= 0) {
        next = closeCropShareSchedule(
          next,
          item.id,
          clock,
          'CROP_SHARE_SETTLEMENT_BLOCKED',
          `Flex settlement ${item.id} resolved to no payable rent; reservation released`,
        );
        continue;
      }
      const flexOnceKey = `settlement:flex-lease:${leaseId}:${clock.yearIndex}`;
      if (hasLedgerOnceKey(next.ledger, flexOnceKey)) {
        next = closeCropShareSchedule(
          next,
          item.id,
          clock,
          'CROP_SHARE_SETTLEMENT_BLOCKED',
          `Flex settlement ${item.id} duplicates an already-posted ${clock.yearIndex} settlement for lease ${leaseId}`,
          { landlordCents: 0, dockStanding: false },
        );
        continue;
      }
      const posted = postOnceKeyedLedgerEntry(
        next.ledger,
        clock,
        `Flex lease settlement ${leaseId}`,
        [
          {
            accountId: 'rent',
            direction: 'debit',
            amountCents: landlordCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: landlordCents,
          },
        ],
        flexOnceKey,
      );
      next = {
        ...next,
        ledger: posted.ledger,
        finance: {
          ...next.finance,
          cashCents: accountBalanceCents(posted.ledger, 'cash'),
        },
      };
    } else {
      const lotId = item.inventoryLotId;
      const lot =
        lotId === undefined
          ? undefined
          : next.inventory.find(
              (candidate) => candidate.id === lotId && candidate.unit === 'bu',
            );
      const requested = item.quantity ?? 0;
      const sharePct = CROP_SHARE_FIFTY_FIFTY_PCT / 100;
      if (
        lot === undefined ||
        !Number.isSafeInteger(requested) ||
        requested <= 0
      ) {
        next = closeCropShareSchedule(
          next,
          item.id,
          clock,
          'CROP_SHARE_SETTLEMENT_BLOCKED',
          `Crop-share settlement ${item.id} has no valid deliverable grain lot; reservation released`,
        );
        continue;
      }
      const reservedByOthers = cropShareReservedQuantity(next, lot.id, item.id);
      const availableForThisSettlement = Math.max(
        0,
        Math.floor(lot.quantity - reservedByOthers + 1e-9),
      );
      const delivered = Math.min(requested, availableForThisSettlement);
      if (delivered <= 0 || !(sharePct > 0 && sharePct < 1)) {
        next = closeCropShareSchedule(
          next,
          item.id,
          clock,
          'CROP_SHARE_SETTLEMENT_BLOCKED',
          `Crop-share settlement ${item.id} has no unreserved bushels to deliver; reservation released`,
        );
        continue;
      }
      const priced = cropShareLotPriceCents(next, lot);
      if (!(priced.priceCentsPerUnit > 0)) {
        next = closeCropShareSchedule(
          next,
          item.id,
          clock,
          'CROP_SHARE_SETTLEMENT_BLOCKED',
          `Crop-share settlement ${item.id} has no current market quote; reservation released`,
        );
        continue;
      }
      let sold: ReturnType<typeof sellSpotLot>;
      try {
        // The canonical sale path consumes the delivered lot once and credits
        // crop_sales only for the bushels actually delivered.
        sold = sellSpotLot(
          releaseCropShareSchedule(next, item.id),
          lot.id,
          priced.crop,
          delivered,
          priced.priceCentsPerUnit,
          clock,
          0,
          delivered,
          `Crop-share delivery ${leaseId}: ${delivered}bu`,
          'cash',
          false,
          // cropShareLotPriceCents already settled the lot through the
          // canonical reader; do not let the sale path re-derive the base.
          true,
        );
      } catch (error) {
        if (!(error instanceof RangeError || error instanceof ToolInputError)) {
          throw error;
        }
        next = closeCropShareSchedule(
          next,
          item.id,
          clock,
          'CROP_SHARE_SETTLEMENT_BLOCKED',
          `Crop-share settlement ${item.id} could not sell its reserved lot: ${errorMessage(error)}; reservation released`,
        );
        continue;
      }
      next = sold.state;
      // A crop-share delivery is an automatic settlement: when the delivered
      // lot is pledged without a released lien, the grain still leaves under
      // the lease obligation, the ledger memo records the pledge, and the
      // no_collateral_sale_without_consent covenant is marked so the breach is
      // priced at the next lender check instead of disappearing.
      if (lienSaleStatusForLot(sold.state, lot.id).saleBlocked) {
        next = withCovenantMarker(next, COVENANT_COLLATERAL_SALE_MARKER);
      }
      const { landlordCents } = cropShareSettlement(
        sold.grossRevenueCents,
        sharePct,
        0,
      );
      if (landlordCents > 0) {
        next = applyEffects(
          next,
          [
            {
              type: 'post',
              memo: `Crop-share landlord ${leaseId}`,
              entries: [
                {
                  accountId: 'rent',
                  direction: 'debit',
                  amountCents: landlordCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: landlordCents,
                },
              ],
            },
          ],
          clock,
        );
      }
      if (delivered < requested) {
        const unpaidLandlordCents = cropShareSettlement(
          (requested - delivered) * priced.priceCentsPerUnit,
          sharePct,
          0,
        ).landlordCents;
        next = closeCropShareSchedule(
          next,
          item.id,
          clock,
          'CROP_SHARE_SHORTFALL',
          `Lease ${leaseId} settlement delivered ${delivered} of ${requested} reserved bushels after inventory loss`,
          { landlordCents: unpaidLandlordCents },
        );
        continue;
      }
    }
    if (settledKey !== undefined) {
      const applications = next.programsState?.applications ?? [];
      if (!applications.includes(settledKey)) {
        next = {
          ...next,
          programsState: {
            ...(next.programsState ?? { applications: [], funds: {} }),
            applications: [...applications, settledKey],
          },
        };
      }
    }
    next = closeCropShareSchedule(
      next,
      item.id,
      clock,
      'CROP_SHARE_SETTLED',
      `Lease ${leaseId} settlement posted (${item.unit === 'flex' ? 'flex' : 'crop-share'})`,
    );
  }
  return next;
}

/** One pending crop-share/flex settlement exposed by the lease status readout. */
export interface PendingLeaseSettlement {
  readonly scheduledId: string;
  readonly leaseId: string;
  readonly structure: 'flex' | 'crop_share';
  readonly dueDay: number;
  readonly dueYearIndex: number;
  readonly quantity: number;
  readonly inventoryLotId?: string;
  /**
   * Landlord cents the Night settlement would post at the current quote and
   * reservation state, or null when it would block. It is a quote, not a
   * promise: price moves, storage loss and other reservations can change the
   * posted amount.
   */
  readonly quotedLandlordCents: number | null;
}

function storedFundsInteger(value: number | undefined): number | undefined {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : undefined;
}

/**
 * Pending crop-share/flex settlement line items for one lease or the whole
 * farm. Purpose: the status readout shows the amount the Night pass will post
 * instead of hiding it in scheduled-item bookkeeping. Owner: lease engine.
 * Sync: mirrors the flex and crop-share branches of `settleDueCropShare`; a
 * change to their stored inputs must change this projection.
 */
export function pendingLeaseSettlements(
  state: FarmState,
  leaseId?: string,
): readonly PendingLeaseSettlement[] {
  const funds = state.programsState?.funds ?? {};
  const agreements = state.leases?.agreements ?? [];
  return state.scheduled
    .filter(
      (item) =>
        item.kind === CROP_SHARE_KIND &&
        (leaseId === undefined || item.productId === leaseId),
    )
    .map((item): PendingLeaseSettlement => {
      const agreement = agreements.find(
        (candidate) => candidate.leaseId === item.productId,
      );
      const structure = item.unit === 'flex' ? 'flex' : 'crop_share';
      const dueYearIndex = item.dueYearIndex ?? state.clock.yearIndex;
      let quotedLandlordCents: number | null = null;
      if (agreement !== undefined && !agreement.terminated) {
        if (structure === 'flex') {
          const storedYear = funds[`cropshare_${item.id}_yearIndex`];
          const sameYear =
            typeof storedYear !== 'number' ||
            storedYear === state.clock.yearIndex;
          if (sameYear) {
            const revenueCents =
              storedFundsInteger(funds[`cropshare_${item.id}_revenueCents`]) ??
              0;
            const triggerCents =
              storedFundsInteger(funds[`cropshare_${item.id}_triggerCents`]) ??
              agreement.annualRentCents;
            const storedBonus = storedFundsInteger(
              funds[`cropshare_${item.id}_bonusSharePct`],
            );
            const bonusSharePct =
              storedBonus !== undefined && storedBonus <= 100
                ? storedBonus
                : 50;
            let landlordCents = agreement.annualRentCents;
            try {
              landlordCents = Math.max(
                leaseStructureSettlement({
                  structure: 'flex',
                  annualRentCents: agreement.annualRentCents,
                  commodityCycleIndex: commodityCycleIndex(state.market),
                  revenueCents,
                  triggerCents,
                  bonusSharePct,
                }).landlordCents,
                agreement.annualRentCents,
              );
            } catch {
              landlordCents = agreement.annualRentCents;
            }
            quotedLandlordCents = landlordCents > 0 ? landlordCents : null;
          }
        } else {
          const lot =
            item.inventoryLotId === undefined
              ? undefined
              : state.inventory.find(
                  (candidate) =>
                    candidate.id === item.inventoryLotId &&
                    candidate.unit === 'bu',
                );
          const requested = item.quantity ?? 0;
          if (
            lot !== undefined &&
            Number.isSafeInteger(requested) &&
            requested > 0
          ) {
            const priced = cropShareLotPriceCents(state, lot);
            if (priced.priceCentsPerUnit > 0) {
              const reservedByOthers = cropShareReservedQuantity(
                state,
                lot.id,
                item.id,
              );
              const available = Math.max(
                0,
                Math.floor(lot.quantity - reservedByOthers + 1e-9),
              );
              const delivered = Math.min(requested, available);
              if (delivered > 0) {
                quotedLandlordCents = cropShareSettlement(
                  delivered * priced.priceCentsPerUnit,
                  CROP_SHARE_FIFTY_FIFTY_PCT / 100,
                  0,
                ).landlordCents;
              }
            }
          }
        }
      }
      return {
        scheduledId: item.id,
        leaseId: item.productId ?? '',
        structure,
        dueDay: item.dueDay,
        dueYearIndex,
        quantity: item.quantity ?? 0,
        ...(item.inventoryLotId === undefined
          ? {}
          : { inventoryLotId: item.inventoryLotId }),
        quotedLandlordCents,
      };
    });
}

/**
 * True when no rent shortfall marker exists for the lease in the term being
 * renewed (current or prior crop year). The Night rent pass writes
 * `lease:<id>:late:<year>:<day>` on a late installment and
 * `uncovered_obligation:lease_rent:<id>:<day>:<year>` for the unpaid remainder.
 */
function leaseRentPaidInFull(
  applications: readonly string[],
  leaseId: string,
  yearIndex: number,
): boolean {
  const latePrefix = `lease:${leaseId}:late:`;
  const uncoveredPrefix = `uncovered_obligation:lease_rent:${leaseId}:`;
  const inTerm = (year: number): boolean =>
    year === yearIndex || year === yearIndex - 1;
  for (const entry of applications) {
    if (entry.startsWith(latePrefix)) {
      const year = Number(entry.slice(latePrefix.length).split(':')[0]);
      if (inTerm(year)) return false;
    } else if (entry.startsWith(uncoveredPrefix)) {
      const year = Number(entry.slice(uncoveredPrefix.length).split(':')[1]);
      if (inTerm(year)) return false;
    }
  }
  return true;
}

/** Day-185 renewal: terms via leaseRenewalTerms, auto-renew +1yr on miss. */
export function renewLeasesOnNoticeDay(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const noticeDeadline = leaseNoticeRequiredDay();
  if (clock.day !== noticeDeadline) return state;
  const agreements = state.leases?.agreements ?? [];
  if (agreements.length === 0) return state;
  let applications = [...(state.programsState?.applications ?? [])];
  let next = state;
  let updated = [...agreements];
  const parcels = [...(next.land.parcels ?? [])];
  let changed = false;
  for (const agreement of agreements) {
    if (agreement.terminated) continue;
    const noticePrefix = `lease_notice:${agreement.leaseId}:`;
    const noticeEntry =
      applications.find(
        (entry) =>
          entry.startsWith(noticePrefix) && entry.split(':')[3] !== undefined,
      ) ?? applications.find((entry) => entry.startsWith(noticePrefix));
    const noticeParts = noticeEntry === undefined ? [] : noticeEntry.split(':');
    const noticeDay =
      noticeParts[2] === undefined ? null : Number(noticeParts[2]);
    const noticeYear =
      noticeParts[3] === undefined ? undefined : Number(noticeParts[3]);
    // A notice left over from an earlier term must not block (or excuse) this
    // one: the year-stamped key is only authoritative for its own year, and a
    // legacy 3-segment key belongs to the current term.
    const staleNotice =
      noticeYear !== undefined &&
      Number.isSafeInteger(noticeYear) &&
      noticeYear !== clock.yearIndex;
    const timely =
      staleNotice || noticeDay === null || !Number.isSafeInteger(noticeDay)
        ? null
        : noticeDay;
    const standingKey = landlordReputationKey(next, agreement.leaseId);
    const landlordScore =
      next.reputation?.counterparties?.[standingKey]?.score ?? 50;
    const terms = leaseRenewalTerms(agreement, landlordScore, timely);
    const noticeMissed = timely === null || timely > leaseNoticeRequiredDay();
    const renewalRentCents =
      terms.renews && noticeMissed
        ? Math.round(
            terms.annualRentCents * (1 + MISSED_NOTICE_RENT_UPLIFT_PCT / 100),
          )
        : terms.annualRentCents;
    const delta = landlordStandingDelta(
      leaseRentPaidInFull(applications, agreement.leaseId, clock.yearIndex),
      !agreement.terminated,
    );
    if (delta !== 0) {
      next = adjustReputation(next, standingKey, delta, 'lease standing');
    }
    // The notice belongs to the term that just closed; a stale entry must
    // not terminate (or excuse) the next term.
    applications = applications.filter(
      (entry) => !entry.startsWith(`lease_notice:${agreement.leaseId}:`),
    );
    if (terms.renews) {
      // The renewal term starts next crop year. The expiring term keeps its
      // signed annual rent and installments so the day-215 installment still
      // bills what was agreed; the renewed rent is carried into the new term
      // by `applyPendingLeaseRenewals` on its first day.
      const { renewalRefusedYearIndex: _previousRefusal, ...renewedBase } =
        agreement;
      updated = updated.map((candidate) =>
        candidate.leaseId === agreement.leaseId
          ? {
              ...renewedBase,
              pendingRenewalAnnualRentCents: renewalRentCents,
              noticeDay: noticeDeadline,
              renewalDay: missedNoticeRecurrenceDay(LEASE_TERM_END_DAY),
              noticeYearIndex: clock.yearIndex + 1,
              renewalYearIndex: clock.yearIndex + 1,
              createdDay: LEASE_TERM_START_DAY,
            }
          : candidate,
      );
      changed = true;
    } else {
      // A refused renewal (either a timely termination notice, or a landlord
      // whose standing is below the minimum) ends possession when the current
      // term closes. The day-215 installment for the current term is still
      // payable; next year's rent is not.
      updated = updated.map((candidate) =>
        candidate.leaseId === agreement.leaseId
          ? { ...candidate, renewalRefusedYearIndex: clock.yearIndex }
          : candidate,
      );
      changed = true;
    }
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-LEASE-RENEWAL-${agreement.leaseId}-${clock.yearIndex}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'LEASE_RENEWAL',
          message: `Lease ${agreement.leaseId} renewal: ${
            terms.renews
              ? `renews at ${renewalRentCents}c`
              : 'refused; improve standing or renegotiate via request_rent_renegotiation'
          } (discount ${terms.discountPct}%)${
            terms.renews && noticeMissed
              ? ` - missed notice rollover (+${MISSED_NOTICE_RENT_UPLIFT_PCT}%); renegotiate via request_rent_renegotiation`
              : ''
          }`,
        },
      ],
    };
  }
  return changed
    ? {
        ...next,
        leases: { agreements: updated },
        land: { ...next.land, parcels },
        programsState: {
          applications,
          funds: next.programsState?.funds ?? {},
        },
      }
    : next;
}

/**
 * Rolls a day-185 renewal into the new term's rent once the term begins.
 * Purpose: the expiring term bills its signed installments through day 215, so
 * the renewed rent only replaces `annualRentCents`/`installments` and the
 * parcel rent when the next crop year opens. Owner: engine/lease-engine.ts.
 * Sync: called at the start of `leaseRentNight`.
 */
export function applyPendingLeaseRenewals(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const agreements = state.leases?.agreements ?? [];
  if (agreements.length === 0) return state;
  let changed = false;
  let parcels = state.land.parcels;
  const updated = agreements.map((agreement) => {
    const pending = agreement.pendingRenewalAnnualRentCents;
    if (
      agreement.terminated ||
      pending === undefined ||
      !Number.isSafeInteger(pending) ||
      pending <= 0
    ) {
      return agreement;
    }
    if (clock.yearIndex < (agreement.renewalYearIndex ?? 0)) return agreement;
    changed = true;
    const renewed = withLeaseAnnualRent(
      agreement,
      pending,
      clock.yearIndex,
      clock.day,
    );
    const { pendingRenewalAnnualRentCents: _consumed, ...clean } = renewed;
    parcels = parcels.map((parcel) =>
      parcel.parcelId === (agreement.parcelId ?? agreement.leaseId)
        ? { ...parcel, annualRentCents: pending }
        : parcel,
    );
    return clean;
  });
  return changed
    ? {
        ...state,
        leases: { agreements: updated },
        land: { ...state.land, parcels },
      }
    : state;
}

/**
 * Releases the ground a lease held once its term is over: retires the
 * agreement, drops the leased parcel, its field(s) and every field-bound
 * record, so no work order, pond, structure, enrollment or asset is stranded
 * on acre nobody rents any more.
 */
function releaseLeaseGround(
  state: FarmState,
  leaseId: string,
  clock: SimClock,
): FarmState {
  const agreements = state.leases?.agreements ?? [];
  const agreement = agreements.find(
    (candidate) => candidate.leaseId === leaseId,
  );
  if (agreement === undefined || agreement.terminated) return state;
  const terminatedAgreements = agreements.map((candidate) =>
    candidate.leaseId === leaseId
      ? { ...candidate, terminated: true }
      : candidate,
  );
  const releasedParcelId = agreement.parcelId ?? agreement.leaseId;
  const parcels = state.land.parcels.filter(
    (parcel) =>
      parcel.parcelId !== releasedParcelId ||
      parcel.tenure !== 'leased' ||
      terminatedAgreements.some(
        (candidate) =>
          !candidate.terminated &&
          (candidate.parcelId ?? candidate.leaseId) === parcel.parcelId,
      ),
  );
  const releasedFieldIds = new Set(
    state.fields
      .filter(
        (field) =>
          field.parcelId === releasedParcelId ||
          field.id === agreement.pastureFieldId,
      )
      .map((field) => field.id),
  );
  const remainingFields = state.fields.filter(
    (field) => !releasedFieldIds.has(field.id),
  );
  const remainingWorkOrders = state.workOrders.filter(
    (order) => !releasedFieldIds.has(order.fieldId),
  );
  const ponds = state.extendedSystems?.aquaculture?.ponds ?? [];
  const remainingPonds = ponds.filter(
    (pond) => !releasedFieldIds.has(pond.fieldId),
  );
  const protectedStructures = state.extendedSystems?.protectedStructures ?? [];
  const remainingProtected = protectedStructures.filter(
    (structure) => !releasedFieldIds.has(structure.fieldId),
  );
  const landEnterprises = state.extendedSystems?.landEnterprises;
  const remainingEnrollments = (landEnterprises?.enrollments ?? []).filter(
    (entry) => !releasedFieldIds.has(entry.fieldId),
  );
  const remainingCycles = (landEnterprises?.cycles ?? []).filter(
    (cycle) => !releasedFieldIds.has(cycle.fieldId),
  );
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  const remainingAssets = assets.filter(
    (asset) =>
      asset.fieldId === undefined || !releasedFieldIds.has(asset.fieldId),
  );
  const clearedScheduled = state.scheduled.filter(
    (item) =>
      item.productId !== leaseId &&
      !(
        item.contractorSpec !== undefined &&
        releasedFieldIds.has(item.contractorSpec.fieldId)
      ),
  );
  const applications = (state.programsState?.applications ?? []).filter(
    (entry) => !entry.startsWith(`lease_notice:${leaseId}:`),
  );
  return {
    ...state,
    leases: { agreements: terminatedAgreements },
    land: { ...state.land, parcels },
    fields: remainingFields,
    workOrders: remainingWorkOrders,
    ...(ponds.length === remainingPonds.length &&
    protectedStructures.length === remainingProtected.length &&
    (landEnterprises?.enrollments?.length ?? 0) ===
      remainingEnrollments.length &&
    (landEnterprises?.cycles?.length ?? 0) === remainingCycles.length &&
    assets.length === remainingAssets.length
      ? {}
      : {
          extendedSystems: {
            ...state.extendedSystems,
            ...(ponds.length === remainingPonds.length
              ? {}
              : {
                  aquaculture: {
                    ...state.extendedSystems?.aquaculture,
                    ponds: remainingPonds,
                  },
                }),
            ...(protectedStructures.length === remainingProtected.length
              ? {}
              : { protectedStructures: remainingProtected }),
            ...((landEnterprises?.enrollments?.length ?? 0) ===
              remainingEnrollments.length &&
            (landEnterprises?.cycles?.length ?? 0) === remainingCycles.length
              ? {}
              : {
                  landEnterprises: {
                    ...landEnterprises,
                    enrollments: remainingEnrollments,
                    ...(landEnterprises?.cycles === undefined
                      ? {}
                      : { cycles: remainingCycles }),
                  },
                }),
            ...(assets.length === remainingAssets.length
              ? {}
              : {
                  infrastructure: {
                    ...state.extendedSystems?.infrastructure,
                    assets: remainingAssets,
                  },
                }),
          },
        }),
    programsState: {
      applications,
      funds: state.programsState?.funds ?? {},
    },
    scheduled: clearedScheduled,
    notices: [
      ...state.notices,
      {
        id: uniqueNoticeId(
          `LEASE_TERMINATED-${leaseId}-${clock.yearIndex}`,
          state.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'LEASE_TERMINATED',
        message: `Lease ${leaseId} ended after refused renewal; parcel and field released`,
      },
    ],
  };
}

/**
 * Releases the ground of every lease whose renewal was refused once the
 * refused term has closed, so a timely day-185 notice keeps possession
 * through the term (the day-215 installment still bills) and then gives the
 * parcel back instead of leaving it locked and rent-free.
 */
export function releaseRefusedLeaseGrounds(
  state: FarmState,
  clock: SimClock,
): FarmState {
  let next = state;
  for (const agreement of state.leases?.agreements ?? []) {
    if (agreement.terminated) continue;
    const refusedYear = agreement.renewalRefusedYearIndex;
    if (refusedYear === undefined || clock.yearIndex <= refusedYear) continue;
    next = releaseLeaseGround(next, agreement.leaseId, clock);
  }
  return next;
}

/**
 * Posts a conservation-breach clawback against a lease's persisted
 * restriction. Bounded by the lease's `clawbackCents`: cash pays what it can and
 * the unpaid remainder is credited to `accounts_payable` once per lease and
 * year; the notice id is deduplicated through `uniqueNoticeId`.
 */
export function applyLeaseClawback(
  state: FarmState,
  leaseId: string,
  clock: SimClock,
): FarmState {
  const agreement = state.leases?.agreements.find(
    (candidate) => candidate.leaseId === leaseId,
  );
  const restriction = agreement?.conservationRestriction;
  if (
    agreement === undefined ||
    restriction === undefined ||
    agreement.terminated ||
    !Number.isSafeInteger(restriction.clawbackCents) ||
    restriction.clawbackCents < 0
  ) {
    return state;
  }
  const applications = state.programsState?.applications ?? [];
  const clawbackKey = `lease_clawback:${leaseId}:${clock.yearIndex}`;
  if (applications.includes(clawbackKey)) return state;
  const clawbackCents = restriction.clawbackCents;
  if (clawbackCents === 0) return state;
  const paidCents = Math.min(
    Math.max(0, state.finance.cashCents),
    clawbackCents,
  );
  const unpaidCents = clawbackCents - paidCents;
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Lease conservation breach: ${restriction.code}`,
    [
      {
        accountId: 'fines',
        direction: 'debit',
        amountCents: clawbackCents,
      },
      ...(paidCents > 0
        ? [
            {
              accountId: 'cash',
              direction: 'credit' as const,
              amountCents: paidCents,
            },
          ]
        : []),
      ...(unpaidCents > 0
        ? [
            {
              accountId: 'accounts_payable',
              direction: 'credit' as const,
              amountCents: unpaidCents,
            },
          ]
        : []),
    ],
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    programsState: {
      applications: [...applications, clawbackKey],
      funds: state.programsState?.funds ?? {},
    },
    notices: [
      ...state.notices,
      {
        id: uniqueNoticeId(
          `NOTICE-LEASE-BREACH-${leaseId}-${clock.yearIndex}`,
          state.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'LEASE_CONSERVATION_BREACH',
        message: `Lease ${leaseId} breached ${restriction.code}; ${clawbackCents}c clawed back${unpaidCents > 0 ? ` (${unpaidCents}c payable)` : ''}`,
      },
    ],
  };
}

/** Expires pending rent renegotiations after the published decision window. */
export function expireRentRenegotiations(
  renegotiations:
    | readonly import('./state/types.ts').RentRenegotiationState[]
    | undefined,
  yearIndex: number,
  day: number,
  expiryDays: number = RENT_RENEGOTIATION_EXPIRY_DAYS,
): readonly import('./state/types.ts').RentRenegotiationState[] {
  if (!Number.isSafeInteger(expiryDays) || expiryDays < 1) {
    throw new RangeError(
      'renegotiation expiry days must be a positive integer',
    );
  }
  const nowAbsolute = yearIndex * 365 + (day - 1);
  return (renegotiations ?? []).map((request) => {
    if (request.status !== 'pending') return request;
    // Persisted decision deadline wins; legacy records without one keep the
    // published window measured from the request day.
    const dueAbsolute =
      request.decisionDueYearIndex !== undefined &&
      request.decisionDueDay !== undefined
        ? request.decisionDueYearIndex * 365 + (request.decisionDueDay - 1)
        : request.requestedYearIndex * 365 +
          (request.requestedDay - 1) +
          expiryDays;
    return nowAbsolute >= dueAbsolute
      ? { ...request, status: 'expired' as const }
      : request;
  });
}

/**
 * Single entry point for a lease's annual settlement. Derives the structure
 * and annual rent from the agreement so flex quotes and crop-share splits are
 * not reimplemented by callers.
 */
export function leaseSettlementForAgreement(
  agreement: LeaseAgreement,
  input: Omit<
    LeaseStructureSettlementInput,
    'structure' | 'annualRentCents'
  > = {},
): { readonly landlordCents: number; readonly tenantCents: number } {
  return leaseStructureSettlement({
    structure: agreement.structure ?? 'fixed',
    annualRentCents: agreement.annualRentCents,
    ...input,
  });
}

/** State-level form of the published rent-renegotiation expiry helper. */
export function expireRentRenegotiationsForState(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const current = state.landAuctions?.renegotiations ?? [];
  if (!current.some((request) => request.status === 'pending')) return state;
  const updated = expireRentRenegotiations(current, clock.yearIndex, clock.day);
  if (updated.every((request, index) => request === current[index])) {
    return state;
  }
  return {
    ...state,
    landAuctions: { ...state.landAuctions, renegotiations: updated },
  };
}

/** Outcome of a decided rent renegotiation request. */
export type RentRenegotiationDecisionCode =
  | 'OK'
  | 'UNKNOWN_REQUEST'
  | 'ALREADY_DECIDED'
  | 'EXPIRED'
  | 'LEASE_UNAVAILABLE'
  | 'NOT_ACCEPTABLE'
  | 'ALREADY_RENEGOTIATED_THIS_YEAR';

/** Structured decision result exchanged between lease decision callers. */
export interface RentRenegotiationDecisionResult {
  readonly state: FarmState;
  readonly code: RentRenegotiationDecisionCode;
  readonly request?: import('./state/types.ts').RentRenegotiationState;
  readonly offer?: RentRenegotiationResult;
  readonly status?: 'accepted' | 'refused';
}

/**
 * Decides one pending rent-renegotiation request from catalog pricing and
 * persisted standing. Purpose: both request tools leave a pending record with
 * a deadline; this is the single transition that prices acceptance, applies
 * the new rent and moves landlord standing once. Owner: lease-engine.ts.
 * Sync: an expired or decided request never mutates rent or standing.
 */
export function decideRentRenegotiationForState(input: {
  readonly state: FarmState;
  readonly requestId: string;
  readonly decision: 'accept' | 'refuse';
}): RentRenegotiationDecisionResult {
  const { state, requestId, decision } = input;
  const current = state.landAuctions?.renegotiations ?? [];
  const index = current.findIndex((entry) => entry.id === requestId);
  const request = index < 0 ? undefined : current[index];
  if (request === undefined) {
    return { state, code: 'UNKNOWN_REQUEST' };
  }
  if (request.status === 'expired') {
    return { state, code: 'EXPIRED', request };
  }
  if (request.status !== 'pending') {
    return { state, code: 'ALREADY_DECIDED', request };
  }
  // The published decision window is enforced here as well as by the Night
  // sweep, so a request past its deadline can never move rent.
  const expiredRequest = expireRentRenegotiations(
    [request],
    state.clock.yearIndex,
    state.clock.day,
  )[0];
  if (expiredRequest !== undefined && expiredRequest.status === 'expired') {
    return {
      state: {
        ...state,
        landAuctions: {
          ...state.landAuctions,
          renegotiations: current.map((entry, entryIndex) =>
            entryIndex === index ? expiredRequest : entry,
          ),
        },
      },
      code: 'EXPIRED',
      request: expiredRequest,
    };
  }
  const agreement = (state.leases?.agreements ?? []).find(
    (entry) => entry.leaseId === request.leaseId,
  );
  if (agreement === undefined || agreement.terminated) {
    return { state, code: 'LEASE_UNAVAILABLE', request };
  }
  // One renegotiated rent per lease and crop year: stacked accepts would
  // re-price the same season without limit.
  if (agreement.lastRenegotiatedYearIndex === state.clock.yearIndex) {
    return {
      state,
      code: 'ALREADY_RENEGOTIATED_THIS_YEAR',
      request,
    };
  }
  const standingKey = landlordReputationKey(state, request.leaseId);
  const landlordScore =
    state.reputation?.counterparties?.[standingKey]?.score ?? 50;
  // Anchor the fair rent to the lease's original base rent so a chain of
  // renegotiations cannot compound downward; the request's proposed rent is
  // engine-priced and never a caller-chosen number.
  const offer = renegotiateLeaseRent({
    currentAnnualRentCents:
      agreement.baseAnnualRentCents ?? agreement.annualRentCents,
    acres: agreement.acres,
    commodityCycleIndex: commodityCycleIndex(state.market),
    landlordScore,
  });
  if (decision === 'accept' && !offer.accepted) {
    return { state, code: 'NOT_ACCEPTABLE', request, offer };
  }
  const newRentCents = decision === 'accept' ? offer.fairAnnualRentCents : 0;
  const decidedStatus = decision === 'accept' ? 'accepted' : 'refused';
  const decided: import('./state/types.ts').RentRenegotiationState = {
    ...request,
    status: decidedStatus,
    decidedYearIndex: state.clock.yearIndex,
    decidedDay: state.clock.day,
  };
  const renegotiations = current.map((entry, position) =>
    position === index ? decided : entry,
  );
  // Accepting the tenant's own request is a concession, not proof the tenant
  // earned the lessor's trust, so it must not move standing; a refusal still
  // carries the published penalty.
  const standingAdjusted =
    decision === 'accept'
      ? state
      : adjustReputation(
          state,
          standingKey,
          -2,
          'rent renegotiation refused',
          state.clock,
        );
  if (decision === 'refuse') {
    return {
      state: {
        ...standingAdjusted,
        landAuctions: { ...state.landAuctions, renegotiations },
      },
      code: 'OK',
      request: decided,
      offer,
      status: decidedStatus,
    };
  }
  const updated = withLeaseAnnualRent(
    agreement,
    newRentCents,
    state.clock.yearIndex,
    state.clock.day,
  );
  const agreements = (state.leases?.agreements ?? []).map((entry) =>
    entry.leaseId === request.leaseId ? updated : entry,
  );
  const rentParcelId = agreement.parcelId ?? agreement.leaseId;
  const parcels = state.land.parcels.map((parcel) =>
    parcel.parcelId === rentParcelId
      ? { ...parcel, annualRentCents: updated.annualRentCents }
      : parcel,
  );
  return {
    state: {
      ...standingAdjusted,
      leases: { ...state.leases, agreements },
      land: { ...state.land, parcels },
      landAuctions: { ...state.landAuctions, renegotiations },
    },
    code: 'OK',
    request: decided,
    offer,
    status: decidedStatus,
  };
}
