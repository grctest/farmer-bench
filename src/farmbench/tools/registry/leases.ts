/** Defines agent tools for leasing and managing farm land agreements. */

import coverMixCatalog from '../../catalog/data/crops/cover_mix.json' with {
  type: 'json',
};
import { errorMessage } from '../../core/errors.ts';
import { nextFieldId, uniqueId, uniqueNoticeId } from '../../core/ids.ts';
import { uniform } from '../../core/rng.ts';
import {
  CALIBRATED_LENDERS,
  CALIBRATED_PROGRAMS,
  crpAnnualPaymentCents,
  crpPaymentDay,
  FSA_CALIBRATED_RULES,
  fsaSignupOpen,
  STORY_COUNTY_LAND,
} from '../../engine/calibrated-finance.ts';
import { clockAtTick } from '../../engine/clock.ts';
import { complianceFiledKey } from '../../engine/compliance.ts';
import { CREDIT_PRODUCT_TERM_DAYS } from '../../engine/credit.ts';
import { uncoveredObligationOnceKey } from '../../engine/finance/obligations-night.ts';
import { validatePastureAssignment } from '../../engine/housing.ts';
import {
  AU_PER_HEAD_BY_SPECIES,
  PASTURE_FORAGE_CEILING_KG_HA,
} from '../../engine/housing-grazing.ts';
import {
  landAcquisitionPriceCents,
  parcelOutstandingRentCents,
  parcelProfitReconciliation,
  parcelSaleEstimate,
  recordLandAcquisitionPrice,
} from '../../engine/land-sale.ts';
import {
  acresPerAnimalUnitMonth,
  applyLeaseClawback,
  CROP_SHARE_KIND,
  clampAnimalUnitMonths,
  clampGrazingRatePerAumCents,
  clampLeaseRentPerAcreCents,
  commodityCycleIndex,
  createLeaseAgreement,
  cropShareLotPriceCents,
  DEFAULT_AUM_SPECIES,
  isKnownAumSpecies,
  LEASE_INSTALLMENT_DAYS,
  LEASE_NOTICE_DAY,
  LEASE_TERM_LENGTH_DAYS,
  type LeaseAgreement,
  type LeaseStructure,
  leaseAuctionReserveCentsPerAcre,
  leaseEarlyTerminationCents,
  leaseIdentityConflict,
  leaseImprovementCompensationCents,
  leaseRentMultiplier,
  leaseStructureSettlement,
  leaseStructureSettlementKey,
  neighbourAuctionBids,
  nextLeaseSequenceId,
  pendingLeaseSettlements,
} from '../../engine/lease-engine.ts';
import {
  landlordStandingDelta,
  NAMED_LANDLORD_ID,
} from '../../engine/lease-shared.ts';
import {
  cropShareSettlementCents,
  leaseNoticeRequiredDay,
  leaseNoticeTermYearIndex,
  missedNoticeRecurrenceDay,
} from '../../engine/leases.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  payOrAccrue,
  postLedgerEntry,
} from '../../engine/ledger.ts';
import {
  landMortgageLoanId,
  landMortgageLoans,
  lienSaleGuard,
} from '../../engine/lender.ts';
import { cropShareReservedQuantity } from '../../engine/market-sale-paths.ts';
import {
  expireNegotiationSession,
  negotiationAcceptedOffer,
  negotiationAgreedPriceCents,
  reopenNegotiationSession,
} from '../../engine/negotiation.ts';
import {
  grazingLeaseCents,
  PARCEL_MAX_LTV_PCT,
  parcelClosingCostsCents,
  parcelMinimumDownPaymentCents,
  revaluedLandQuoteCents,
  startingLeaseBuyoutPricePerAcreCents,
} from '../../engine/parcel-transfers.ts';
import {
  acreageSpotCheck,
  crpCatalogParcelEligible,
  crpContractFor,
  crpContractKey,
  crpEcosystemConflict,
  crpEnrollmentEffects,
  FSA_ACREAGE_REPORT_DEADLINE_DAY,
  FSA_ACREAGE_SPOT_TOLERANCE_PCT,
  FSA_ENROLMENT_DEADLINE_DAY,
  parseAcreageReportKey,
  programStackingAllowed,
  programStackingConflict,
} from '../../engine/programs.ts';
import {
  adjustReputation,
  getReputationScore,
  landlordReputationKey,
  reputationBand,
} from '../../engine/reputation.ts';
import { attachRealismZonesForAcquiredField } from '../../engine/scenario.ts';
import { createSoil, type SoilTexture } from '../../engine/soil.ts';
import { initialStoneLoadForTexture } from '../../engine/soil-grading.ts';
import { buildFieldGridRef } from '../../engine/spatial/field-grid-ref.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { landBasisKey, recordPurchaseBasis } from '../../engine/tax.ts';
import {
  fieldSetbackDistancesFromFeatures,
  withFieldSetbacks,
} from '../../engine/water-rights.ts';
import { microclimateForIdentity } from '../../engine/weather.ts';
import {
  asRecord,
  hasLeaseBindingAuthority,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
  type ToolInvocationContext,
} from '../registry-types.ts';

/** Provisional annual rate on a financed land purchase, basis points. */
const LAND_MORTGAGE_ANNUAL_INTEREST_BPS = Math.round(
  CALIBRATED_LENDERS.fsaDirectOwnership.ratePct * 100,
);

/** Provisional land-mortgage term, matching the ownership credit product. */
const LAND_MORTGAGE_TERM_DAYS =
  CREDIT_PRODUCT_TERM_DAYS.government_direct_ownership;

/**
 * Maturity of a land mortgage opened today, split into the crop-year/day shape
 * every term loan uses. Purpose: keeps the loan record valid and due in the
 * future without a second clock convention. Owner: this tool domain. Sync:
 * `TermLoanState.dueYearIndex`/`dueDay` and the machinery loan arithmetic in
 * tools/registry/machinery.ts.
 */
function landMortgageDue(
  yearIndex: number,
  day: number,
): { readonly dueYearIndex: number; readonly dueDay: number } {
  const maturityTick = yearIndex * 365 + day + LAND_MORTGAGE_TERM_DAYS;
  return {
    dueYearIndex: Math.floor((maturityTick - 1) / 365),
    dueDay: ((maturityTick - 1) % 365) + 1,
  };
}

/** Notice code emitted when a termination notice is filed. */
const LEASE_NOTICE_GIVEN_CODE = 'LEASE_NOTICE_GIVEN';

/** Bookkeeping keys that are not programme elections for stacking checks. */
const NON_PROGRAM_APPLICATION_PREFIXES = [
  'acreage_report:',
  'filed:',
  'applied:',
  'compliance_penalized:',
  'compliance_audited:',
  'certification_audited:',
  'fsa_paid:',
  'fsa_election_day:',
  'fsa_acreage_day:',
  'lease_notice:',
  'lease_clawback:',
  'arc_base:',
  'program_doc:',
  'program_docs_closed:',
  'missing:',
  'crp_contract:',
] as const;

/** Crop id of the CRP cover mix whose acreage report gates enrollment. */
const CRP_COVER_CROP_ID = coverMixCatalog.id;

/** Lease structures accepted by the creation tools. */
const LEASE_STRUCTURES: ReadonlySet<string> = new Set([
  'fixed',
  'flex',
  'crop_share',
  'grazing',
]);

/** Provisional soil texture proxy for a catalog soil class. */
function soilTextureForClass(soilClass: string): SoilTexture {
  if (soilClass.startsWith('A')) return 'silt_loam';
  if (soilClass.startsWith('C')) return 'clay_loam';
  return 'loam';
}

/** Explicit parcel texture wins so soil class and texture vary independently. */
function soilTextureForParcel(parcel: {
  readonly soil_class: string;
  readonly soil_texture?: SoilTexture;
}): SoilTexture {
  return parcel.soil_texture ?? soilTextureForClass(parcel.soil_class);
}

/**
 * Opening stone load for an acquired field, seeded from the same parcel/field
 * key `land-auctions` uses so a bought or leased field is exactly as stony as
 * an auction-won one.
 */
function acquiredFieldStoneLoad(
  parcelId: string,
  fieldId: string,
  texture: SoilTexture,
): number {
  return initialStoneLoadForTexture(
    texture,
    uniform(
      parcelId.length > 0 ? parcelId : fieldId,
      'land',
      0,
      `stone-load:${fieldId}`,
      0,
    ),
  );
}

/** Drops a satisfied conservation duty from a lease without changing other terms. */
function withoutConservationRestriction(lease: LeaseAgreement): LeaseAgreement {
  const { conservationRestriction, ...rest } = lease;
  void conservationRestriction;
  return rest;
}

/**
 * Derives per-acre cash rent from the catalog parcel and market state.
 * Purpose: keeps caller-supplied rent out of lease economics while preserving
 * the published Story County band. Owner: tools/registry/leases.ts.
 * Sync: uses the parcel's catalog rent or auction reserve and the canonical
 * band from engine/lease-engine.ts.
 */
export function catalogLeaseRentPerAcreCents(
  state: FarmState,
  parcel: {
    readonly soil_class: string;
    readonly annual_rent_cents_per_acre: number | null;
    readonly purchase_price_cents_per_acre: number | null;
  },
): number {
  const stated = parcel.annual_rent_cents_per_acre;
  if (typeof stated === 'number' && Number.isFinite(stated) && stated > 0) {
    return clampLeaseRentPerAcreCents(stated);
  }
  const purchasePrice = parcel.purchase_price_cents_per_acre;
  if (
    typeof purchasePrice === 'number' &&
    Number.isFinite(purchasePrice) &&
    purchasePrice > 0
  ) {
    return clampLeaseRentPerAcreCents(
      leaseAuctionReserveCentsPerAcre({
        purchasePriceCentsPerAcre: purchasePrice,
        soilClass: parcel.soil_class,
        commodityCycleIndex: commodityCycleIndex(state.market),
      }),
    );
  }
  return clampLeaseRentPerAcreCents(
    STORY_COUNTY_LAND.cashRentCentsPerAcre.overall,
  );
}

/**
 * Per-acre rent a direct `create_lease` binds for a catalog parcel. It is the
 * same soil/cycle reserve the rent auction gates on, so a direct lease cannot
 * undercut the auction and the soil-class discount stays visible instead of
 * collapsing to the cash-rent band floor. A parcel with no purchase price
 * (only a stated catalog rent) keeps the band-bounded catalog figure.
 */
function catalogLeaseReservePerAcreCents(
  state: FarmState,
  parcel: {
    readonly soil_class: string;
    readonly annual_rent_cents_per_acre: number | null;
    readonly purchase_price_cents_per_acre: number | null;
  },
): number {
  const purchasePrice = parcel.purchase_price_cents_per_acre;
  if (
    typeof purchasePrice === 'number' &&
    Number.isFinite(purchasePrice) &&
    purchasePrice > 0
  ) {
    return leaseAuctionReserveCentsPerAcre({
      purchasePriceCentsPerAcre: purchasePrice,
      soilClass: parcel.soil_class,
      commodityCycleIndex: commodityCycleIndex(state.market),
    });
  }
  return catalogLeaseRentPerAcreCents(state, parcel);
}

/**
 * Per-acre rent a direct `create_lease` binds for a parcel that also has a
 * rent-auction listing: the same clearing price the sealed auction would
 * produce for this round (the soil/cycle reserve beaten by the strongest
 * neighbour bid), so the direct path cannot undercut the auction it bypasses.
 * A parcel with no rent-auction listing keeps the plain reserve.
 */
function directLeaseRentPerAcreCents(
  state: FarmState,
  parcel: {
    readonly id: string;
    readonly soil_class: string;
    readonly annual_rent_cents_per_acre: number | null;
    readonly purchase_price_cents_per_acre: number | null;
  },
  auctions:
    | readonly {
        readonly parcel_id: string;
        readonly kind: string;
        readonly neighbour_bid_increment_pct: number;
      }[]
    | undefined,
): number {
  const reserve = catalogLeaseReservePerAcreCents(state, parcel);
  const listing = (auctions ?? []).find(
    (auction) =>
      auction.parcel_id === parcel.id &&
      (auction.kind === 'rent' || auction.kind === 'renewal'),
  );
  if (listing === undefined) return reserve;
  const bids = neighbourAuctionBids({
    reserveCentsPerAcre: reserve,
    commodityCycleIndex: commodityCycleIndex(state.market),
    neighbours: (state.neighbours ?? []).map((neighbour) => ({
      id: neighbour.id,
      standing: neighbour.standing,
      distanceKm: neighbour.distanceKm,
      kind: neighbour.kind,
    })),
    neighbourBidIncrementPct: listing.neighbour_bid_increment_pct,
  });
  const clearing = bids[0]?.bidCentsPerAcre ?? 0;
  return Math.max(reserve, clearing);
}

/**
 * Resolves the named lessor a lease negotiation prices and binds.
 * Purpose: keeps the standing priced at open identical to the lessor bound at
 * settlement. Owner: leases registry; sync with `open_negotiation` and
 * `settle_negotiated_lease`. Order: an existing agreement's landlord for the
 * subject, then a caller-named catalog landlord, then the first catalog lessor.
 */
export function resolveLeaseNegotiationLandlordId(input: {
  readonly state: FarmState;
  readonly namedLandlords: readonly { readonly id: string }[];
  readonly subjectId: string;
  readonly requestedLandlordId?: string;
}): { readonly landlordId: string } | { readonly unknownLandlordId: string } {
  const agreements = input.state.leases?.agreements ?? [];
  const existing = agreements.find(
    (agreement) =>
      agreement.leaseId === input.subjectId ||
      agreement.parcelId === input.subjectId,
  );
  if (existing !== undefined) {
    return { landlordId: existing.landlordId };
  }
  const requested = input.requestedLandlordId ?? '';
  if (requested.length > 0) {
    return input.namedLandlords.some((candidate) => candidate.id === requested)
      ? { landlordId: requested }
      : { unknownLandlordId: requested };
  }
  return {
    landlordId: input.namedLandlords[0]?.id ?? NAMED_LANDLORD_ID,
  };
}

/**
 * Notice-deadline status for a lease. Purpose: makes a missed termination
 * notice observable without changing the auto-renewal rule. Owner: this tool
 * domain; sync with the engine notice and recurrence day helpers.
 */
function leaseNoticeStatus(
  agreement: {
    readonly noticeDay?: number;
    readonly noticeYearIndex?: number;
    readonly renewalDay?: number;
    readonly renewalYearIndex?: number;
    readonly noticeFiledDay?: number | null;
    readonly noticeFiledYearIndex?: number;
  },
  currentYearIndex: number,
  currentDay: number,
): {
  readonly noticeRequiredDay: number;
  readonly noticeRecurrenceDay: number;
  readonly noticeRecurrenceYearIndex: number;
  readonly noticeMissed: boolean;
} {
  const noticeRequiredDay = leaseNoticeRequiredDay();
  const termYearIndex = agreement.noticeYearIndex ?? currentYearIndex;
  // The recurrence deadline belongs to the term that follows: report the
  // persisted renewal day/year so a renewed lease does not look overdue now.
  const noticeRecurrenceDay =
    agreement.renewalDay ??
    missedNoticeRecurrenceDay(agreement.noticeDay ?? noticeRequiredDay);
  const noticeRecurrenceYearIndex = agreement.renewalYearIndex ?? termYearIndex;
  const noticeForCurrentTerm =
    agreement.noticeFiledYearIndex === undefined ||
    agreement.noticeFiledYearIndex === termYearIndex;
  const filed = agreement.noticeFiledDay;
  const timelyNoticeFiled =
    noticeForCurrentTerm &&
    filed !== null &&
    filed !== undefined &&
    filed <= noticeRequiredDay;
  const lateNoticeFiled =
    noticeForCurrentTerm &&
    filed !== null &&
    filed !== undefined &&
    filed > noticeRequiredDay;
  // A notice deadline is only "missed" once it has actually passed without a
  // timely notice: a lease taken after day 185 rolls its first deadline into
  // the next crop year, so it must not report as already overdue.
  const deadlinePassed =
    currentYearIndex > termYearIndex ||
    (currentYearIndex === termYearIndex && currentDay > noticeRequiredDay);
  return {
    noticeRequiredDay,
    noticeRecurrenceDay,
    noticeRecurrenceYearIndex,
    noticeMissed: lateNoticeFiled || (!timelyNoticeFiled && deadlinePassed),
  };
}

function leasedFieldIdsForParcel(
  state: FarmState,
  parcelId: string,
): ReadonlySet<string> {
  return new Set(
    state.fields
      .filter((field) => field.parcelId === parcelId)
      .map((field) => field.id),
  );
}

/** Everything field-bound that a parcel sale must settle, clear or refuse. */
interface ParcelEncumbrances {
  readonly fieldIds: ReadonlySet<string>;
  readonly leaseIds: readonly string[];
  readonly activeLeaseIds: readonly string[];
  readonly outstandingRentCents: number;
  readonly scheduledIds: readonly string[];
  readonly pondIds: readonly string[];
  readonly protectedStructureIds: readonly string[];
  readonly landEnterpriseIds: readonly string[];
  readonly infrastructureAssetIds: readonly string[];
  readonly workOrderIds: readonly string[];
  readonly installedMachineIds: readonly string[];
}

/**
 * Derives all parcel-bound encumbrances from state so `sell_land` cannot leave
 * a lease, rent obligation, pond, protected structure, land enrollment or
 * field-bound asset behind on a parcel that no longer exists.
 */
function parcelEncumbrances(
  state: FarmState,
  parcelId: string,
): ParcelEncumbrances {
  const fieldIds = leasedFieldIdsForParcel(state, parcelId);
  const leases = state.leases?.agreements ?? [];
  const boundLeases = leases.filter(
    (lease) => (lease.parcelId ?? lease.leaseId) === parcelId,
  );
  const leaseIds = boundLeases.map((lease) => lease.leaseId);
  const activeLeases = boundLeases.filter((lease) => !lease.terminated);
  const outstandingRentCents = parcelOutstandingRentCents(state, parcelId);
  const scheduledIds = state.scheduled
    .filter(
      (item) =>
        leaseIds.includes(item.productId ?? '') ||
        (item.contractorSpec !== undefined &&
          fieldIds.has(item.contractorSpec.fieldId)),
    )
    .map((item) => item.id);
  const ponds = state.extendedSystems?.aquaculture?.ponds ?? [];
  const protectedStructures = state.extendedSystems?.protectedStructures ?? [];
  const landEnterprises = state.extendedSystems?.landEnterprises;
  const enrollments = landEnterprises?.enrollments ?? [];
  const assets = state.extendedSystems?.infrastructure?.assets ?? [];
  return {
    fieldIds,
    leaseIds,
    activeLeaseIds: activeLeases.map((lease) => lease.leaseId),
    outstandingRentCents,
    scheduledIds,
    pondIds: ponds
      .filter((pond) => fieldIds.has(pond.fieldId))
      .map((pond) => pond.id),
    protectedStructureIds: protectedStructures
      .filter((structure) => fieldIds.has(structure.fieldId))
      .map((structure) => structure.id),
    landEnterpriseIds: enrollments
      .filter((entry) => fieldIds.has(entry.fieldId))
      .map((entry) => entry.id),
    infrastructureAssetIds: assets
      .filter(
        (asset) => asset.fieldId !== undefined && fieldIds.has(asset.fieldId),
      )
      .map((asset) => asset.id),
    workOrderIds: state.workOrders
      .filter((order) => fieldIds.has(order.fieldId))
      .map((order) => order.id),
    installedMachineIds: state.machinery.machines
      .filter(
        (machine) =>
          machine.installedFieldId !== undefined &&
          fieldIds.has(machine.installedFieldId),
      )
      .map((machine) => machine.machineId),
  };
}

function workOrderForLotId(
  state: FarmState,
  lotId: string,
):
  | {
      readonly fieldId: string;
      readonly createdTick: number;
      readonly lastProgressTick: number | null;
    }
  | undefined {
  if (!lotId.startsWith('L-')) return undefined;
  const orderId = lotId.slice(2);
  return state.workOrders.find((order) => order.id === orderId);
}

function attributableLotIdsForLease(
  state: FarmState,
  parcelId: string,
): ReadonlySet<string> {
  const fieldIds = leasedFieldIdsForParcel(state, parcelId);
  const lotIds = new Set<string>();
  for (const lot of state.inventory) {
    const stampedFieldId = (lot as typeof lot & { fieldId?: string }).fieldId;
    if (stampedFieldId !== undefined && fieldIds.has(stampedFieldId)) {
      lotIds.add(lot.id);
      continue;
    }
    const order = workOrderForLotId(state, lot.id);
    if (order !== undefined && fieldIds.has(order.fieldId)) {
      lotIds.add(lot.id);
      continue;
    }
    if (!lot.id.startsWith('L-')) continue;
    const suffix = lot.id.slice(2);
    if ([...fieldIds].some((fieldId) => suffix.startsWith(`${fieldId}-`))) {
      lotIds.add(lot.id);
    }
  }
  return lotIds;
}

function memoReferencesId(memo: string, id: string): boolean {
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^A-Za-z0-9])${escaped}([^A-Za-z0-9]|$)`).test(memo);
}

function lotHasCurrentYearProvenance(
  state: FarmState,
  lot: FarmState['inventory'][number],
): boolean {
  const yearIndex = state.clock.yearIndex;
  if (lot.storageQuality?.storedYearIndex === yearIndex) return true;
  const stamped = lot as typeof lot & { harvestYearIndex?: number };
  if (stamped.harvestYearIndex === yearIndex) return true;
  if (lot.origin?.yearIndex === yearIndex) return true;
  const order = workOrderForLotId(state, lot.id);
  if (order === undefined) return false;
  return (
    clockAtTick(order.lastProgressTick ?? order.createdTick).yearIndex ===
    yearIndex
  );
}

function leasedFieldRevenueCents(state: FarmState, parcelId: string): number {
  const fieldIds = leasedFieldIdsForParcel(state, parcelId);
  const lotIds = attributableLotIdsForLease(state, parcelId);
  const references = new Set([parcelId, ...fieldIds, ...lotIds]);
  if (references.size === 0) return 0;
  const postedCents = state.ledger.postings
    .filter(
      (posting) =>
        clockAtTick(posting.tick).yearIndex === state.clock.yearIndex,
    )
    .filter((posting) =>
      posting.entries.some(
        (entry) =>
          entry.accountId === 'crop_sales' && entry.direction === 'credit',
      ),
    )
    .filter((posting) =>
      [...references].some((id) => memoReferencesId(posting.memo, id)),
    )
    .flatMap((posting) => posting.entries)
    .filter(
      (entry) =>
        entry.accountId === 'crop_sales' && entry.direction === 'credit',
    )
    .reduce((total, entry) => total + entry.amountCents, 0);
  if (postedCents > 0) return postedCents;
  return state.inventory
    .filter(
      (lot) => lotIds.has(lot.id) && lotHasCurrentYearProvenance(state, lot),
    )
    .reduce((total, lot) => total + Math.max(0, lot.valueCents), 0);
}

// @lat: [[tool-catalog#Tool catalog#Money and risk#Insurance, leases, and programs]]
// @lat: [[land-water#Land, leases, and water#Parcels and ownership]]
/** Shared leases tool entries constant used across leases calculations. */
export const leasesToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 28,
    tool: {
      name: 'create_lease',
      domain: 'leases',
      action: 'create',
      phase: 'M/A/E',
      description:
        'Lease a catalog parcel for cash rent, flex, 50/50 crop-share, or grazing terms. Requires parcelId; materializes a leased parcel and a plantable field. Pass structure (fixed|flex|crop_share|grazing) and optional landlordId; rent defaults to the parcel soil/cycle auction reserve, cleared at the same neighbour-competition price as the rent auction when the parcel has one (or the Story County cash-rent band where no reserve exists).',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        if (
          !hasLeaseBindingAuthority(
            stringArgAny(input, 'managerId', 'manager_id') || undefined,
          )
        ) {
          return {
            state,
            code: 'UNAUTHORIZED_BINDING',
            data: {
              reason: 'lease binding is owner-only',
              enablingTool: 'assign_report',
            },
          };
        }
        const parcelId = stringArgAny(input, 'parcelId', 'parcel_id');
        if (parcelId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'parcelId', reason: 'a catalog parcel is required' },
          };
        }
        const parcel = context?.catalog?.parcels.parcels.find(
          (candidate) => candidate.id === parcelId,
        );
        if (parcel === undefined) {
          return { state, code: 'UNKNOWN_PARCEL', data: { parcelId } };
        }
        const heldParcel = state.land.parcels.find(
          (held) => held.parcelId === parcel.id,
        );
        const existingAgreements = state.leases?.agreements ?? [];
        const activeLease = existingAgreements.some(
          (agreement) =>
            !agreement.terminated &&
            (agreement.parcelId === parcel.id ||
              agreement.leaseId === parcel.id),
        );
        // An owned parcel or one with a live agreement stays unavailable;
        // a parcel whose only agreement was terminated can be re-leased.
        if (activeLease || heldParcel?.tenure === 'owned') {
          return { state, code: 'ALREADY_HELD', data: { parcelId } };
        }
        const acres = numberArg(input, 'acres', parcel.acres);
        if (!Number.isFinite(acres) || acres <= 0 || acres > parcel.acres) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'acres', acres, parcelAcres: parcel.acres },
          };
        }
        const baseRentCentsPerAcre = directLeaseRentPerAcreCents(
          state,
          parcel,
          context?.catalog?.landAuctions?.auctions,
        );
        const namedLandlords = context?.catalog?.community.landlords ?? [];
        const requestedLandlordId = stringArgAny(
          input,
          'landlordId',
          'landlord_id',
        );
        const landlordId =
          requestedLandlordId.length > 0
            ? requestedLandlordId
            : (namedLandlords[0]?.id ?? NAMED_LANDLORD_ID);
        if (
          namedLandlords.length > 0 &&
          !namedLandlords.some((candidate) => candidate.id === landlordId)
        ) {
          return { state, code: 'UNKNOWN_LANDLORD', data: { landlordId } };
        }
        // Landlord standing prices the direct lease like it prices renewal and
        // renegotiation: a hostile lessor refuses the tenancy outright, and a
        // trusted tenant pays a small discount off the auction reserve.
        const landlordScore = getReputationScore(state, landlordId);
        if (landlordScore < 15) {
          return {
            state,
            code: 'LANDLORD_REFUSED',
            data: {
              landlordId,
              landlordScore,
              minimumScore: 15,
              reason: 'landlord standing is too low to offer a new lease',
            },
          };
        }
        const annualRentCentsPerAcre = Math.max(
          1,
          Math.round(baseRentCentsPerAcre * leaseRentMultiplier(landlordScore)),
        );
        const structureRaw = stringArg(input, 'structure') || 'fixed';
        if (!LEASE_STRUCTURES.has(structureRaw)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'structure', structure: structureRaw },
          };
        }
        const structure = structureRaw as LeaseStructure;
        const agreements = state.leases?.agreements ?? [];
        const leaseId =
          stringArg(input, 'leaseId') ||
          nextLeaseSequenceId(agreements, 'LEASE');
        const conflict = leaseIdentityConflict(agreements, {
          leaseId,
          parcelId: parcel.id,
          yearIndex: state.clock.yearIndex,
        });
        if (conflict !== null) {
          return {
            state,
            code: conflict.code,
            data: { leaseId, parcelId: parcel.id, detail: conflict.detail },
          };
        }
        const lease = createLeaseAgreement({
          leaseId,
          acres,
          annualRentCentsPerAcre,
          structure,
          parcelId: parcel.id,
          landlordId,
          source: 'negotiated',
          termStartYearIndex: state.clock.yearIndex,
          noticeYearIndex: leaseNoticeTermYearIndex(
            state.clock.yearIndex,
            state.clock.day,
          ),
          renewalYearIndex: leaseNoticeTermYearIndex(
            state.clock.yearIndex,
            state.clock.day,
          ),
          createdDay: state.clock.day,
        });
        const existingField = state.fields.find(
          (field) => field.parcelId === parcel.id,
        );
        const fieldId = existingField?.id ?? nextFieldId(state);
        const sideM = Math.max(10, Math.round(Math.sqrt(acres * 4046.8564224)));
        // Catalog parcel features belong to the acreage, not to the opening
        // field alone: irrigation, flood-risk and program readers resolve them
        // from the field, so a leased field must carry the same feature list
        // and the setbacks those features imply.
        const parcelFeatures = [...parcel.features];
        const materializedField = attachRealismZonesForAcquiredField(
          withFieldSetbacks(
            {
              id: fieldId,
              parcelId: parcel.id,
              acres,
              widthM: sideM,
              lengthM: sideM,
              soilClass: parcel.soil_class,
              ...(parcelFeatures.length === 0 ? {} : { parcelFeatures }),
              trafficable: true,
              gddAccrued: 0,
              soil: createSoil(soilTextureForParcel(parcel)),
              stoneLoad: acquiredFieldStoneLoad(
                parcel.id,
                fieldId,
                soilTextureForParcel(parcel),
              ),
              microclimate: microclimateForIdentity(fieldId, parcel.id),
              gridRef: buildFieldGridRef({
                fieldId,
                widthM: sideM,
                lengthM: sideM,
              }),
            },
            fieldSetbackDistancesFromFeatures(parcelFeatures),
          ),
        );
        const fields =
          existingField === undefined
            ? [...state.fields, materializedField]
            : state.fields.map((field) => {
                if (field.id !== fieldId) return field;
                const { cropStand: _releasedCropStand, ...rest } = field;
                void _releasedCropStand;
                return { ...rest, ...materializedField };
              });
        const parcels =
          heldParcel === undefined
            ? [
                ...state.land.parcels,
                {
                  parcelId: parcel.id,
                  acres,
                  soilClass: parcel.soil_class,
                  tenure: 'leased' as const,
                  annualRentCents: lease.annualRentCents,
                },
              ]
            : state.land.parcels.map((parcelState) =>
                parcelState.parcelId === parcel.id
                  ? {
                      ...parcelState,
                      acres,
                      soilClass: parcel.soil_class,
                      tenure: 'leased' as const,
                      annualRentCents: lease.annualRentCents,
                    }
                  : parcelState,
              );
        return {
          state: {
            ...state,
            leases: {
              agreements: [...(state.leases?.agreements ?? []), lease],
            },
            land: { parcels },
            fields,
          },
          code: 'OK',
          data: {
            ...lease,
            fieldId,
            annualRentCentsPerAcre,
            ignoredArgs:
              input['annualRentCentsPerAcre'] === undefined
                ? []
                : ['annualRentCentsPerAcre'],
          },
        };
      },
    },
  },
  {
    order: 28.5,
    tool: {
      name: 'settle_negotiated_lease',
      domain: 'leases',
      action: 'settle_negotiated',
      phase: 'M/A/E',
      description:
        'Bind an accepted lease negotiation to a real catalog parcel: creates a lease whose per-acre rent is the session agreed price bounded by the published band, records the session id and named lessor, and marks the session settled. A caller parcelId cannot override the session subject.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        if (
          !hasLeaseBindingAuthority(
            stringArgAny(input, 'managerId', 'manager_id') || undefined,
          )
        ) {
          return {
            state,
            code: 'UNAUTHORIZED_BINDING',
            data: {
              reason: 'lease binding is owner-only',
              enablingTool: 'assign_report',
            },
          };
        }
        const sessionId = stringArg(input, 'sessionId');
        const sessions = state.negotiation?.sessions ?? [];
        const session = sessions.find(
          (candidate) => candidate.id === sessionId,
        );
        if (session === undefined) {
          return { state, code: 'UNKNOWN_SESSION', data: { sessionId } };
        }
        // An accepted session is a settlement deadline, not a permanent right:
        // a lease bound after the window closes would lock in a stale quote.
        // Persist the expiration exactly like `settle_negotiated_sale`.
        const liveSession = expireNegotiationSession(
          session,
          state.clock.yearIndex,
          state.clock.day,
        );
        if (liveSession.status !== session.status) {
          return {
            state: {
              ...state,
              negotiation: {
                ...state.negotiation,
                sessions: sessions.map((candidate) =>
                  candidate.id === session.id ? liveSession : candidate,
                ),
              },
            },
            code: 'EXPIRED',
            data: {
              sessionId,
              expiresYearIndex: session.expiresYearIndex,
              expiresDay: session.expiresDay,
              enablingTool: 'reopen_negotiation',
            },
          };
        }
        if (session.subjectKind !== 'lease') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              sessionId,
              reason: 'only lease negotiations settle as leases',
            },
          };
        }
        const acceptedOffer = negotiationAcceptedOffer(session);
        const agreedPriceCents = negotiationAgreedPriceCents(session);
        if (acceptedOffer === null || agreedPriceCents === null) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: { sessionId, status: session.status },
          };
        }
        if (session.note === 'settled') {
          return { state, code: 'ALREADY_SETTLED', data: { sessionId } };
        }
        const parcelId = session.subjectId ?? '';
        const parcel = context?.catalog?.parcels.parcels.find(
          (candidate) => candidate.id === parcelId,
        );
        if (parcelId.length === 0 || parcel === undefined) {
          return { state, code: 'UNKNOWN_PARCEL', data: { parcelId } };
        }
        if (state.land.parcels.some((held) => held.parcelId === parcel.id)) {
          return { state, code: 'ALREADY_HELD', data: { parcelId } };
        }
        const namedLandlords = context?.catalog?.community.landlords ?? [];
        const landlordResolution = resolveLeaseNegotiationLandlordId({
          state,
          namedLandlords,
          subjectId: parcel.id,
          requestedLandlordId: session.counterpartyId,
        });
        const landlordId =
          'landlordId' in landlordResolution
            ? landlordResolution.landlordId
            : (namedLandlords[0]?.id ?? NAMED_LANDLORD_ID);
        // The agreed session price is a per-acre rate (the same unit
        // `catalogSubjectMarkCents` quotes for a lease), so the clamp and the
        // `acres * per-acre` product in `createLeaseAgreement` each scale the
        // rent exactly once.
        const annualRentCentsPerAcre = clampLeaseRentPerAcreCents(
          Math.round(agreedPriceCents),
        );
        const structureRaw = stringArg(input, 'structure') || 'fixed';
        if (!LEASE_STRUCTURES.has(structureRaw)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'structure', structure: structureRaw },
          };
        }
        const structure = structureRaw as LeaseStructure;
        const agreements = state.leases?.agreements ?? [];
        const leaseId =
          stringArg(input, 'leaseId') ||
          nextLeaseSequenceId(agreements, 'LEASE');
        const conflict = leaseIdentityConflict(agreements, {
          leaseId,
          parcelId: parcel.id,
          yearIndex: state.clock.yearIndex,
        });
        if (conflict !== null) {
          return {
            state,
            code: conflict.code,
            data: { leaseId, parcelId: parcel.id, detail: conflict.detail },
          };
        }
        const lease = createLeaseAgreement({
          leaseId,
          acres: parcel.acres,
          annualRentCentsPerAcre,
          structure,
          parcelId: parcel.id,
          landlordId,
          sessionId,
          source: 'negotiated',
          termStartYearIndex: state.clock.yearIndex,
          noticeYearIndex: leaseNoticeTermYearIndex(
            state.clock.yearIndex,
            state.clock.day,
          ),
          renewalYearIndex: leaseNoticeTermYearIndex(
            state.clock.yearIndex,
            state.clock.day,
          ),
          createdDay: state.clock.day,
        });
        const fieldId = nextFieldId(state);
        const sideM = Math.max(
          10,
          Math.round(Math.sqrt(parcel.acres * 4046.8564224)),
        );
        return {
          state: {
            ...state,
            leases: {
              agreements: [...(state.leases?.agreements ?? []), lease],
            },
            land: {
              parcels: [
                ...state.land.parcels,
                {
                  parcelId: parcel.id,
                  acres: parcel.acres,
                  soilClass: parcel.soil_class,
                  tenure: 'leased' as const,
                  annualRentCents: lease.annualRentCents,
                },
              ],
            },
            fields: [
              ...state.fields,
              attachRealismZonesForAcquiredField(
                withFieldSetbacks(
                  {
                    id: fieldId,
                    parcelId: parcel.id,
                    acres: parcel.acres,
                    widthM: sideM,
                    lengthM: sideM,
                    soilClass: parcel.soil_class,
                    ...(parcel.features.length === 0
                      ? {}
                      : { parcelFeatures: [...parcel.features] }),
                    trafficable: true,
                    gddAccrued: 0,
                    soil: createSoil(soilTextureForParcel(parcel)),
                    stoneLoad: acquiredFieldStoneLoad(
                      parcel.id,
                      fieldId,
                      soilTextureForParcel(parcel),
                    ),
                    microclimate: microclimateForIdentity(fieldId, parcel.id),
                    gridRef: buildFieldGridRef({
                      fieldId,
                      widthM: sideM,
                      lengthM: sideM,
                    }),
                  },
                  fieldSetbackDistancesFromFeatures(parcel.features),
                ),
              ),
            ],
            negotiation: {
              ...state.negotiation,
              sessions: sessions.map((candidate) =>
                candidate.id === session.id
                  ? { ...candidate, note: 'settled' }
                  : candidate,
              ),
            },
          },
          code: 'OK',
          data: {
            ...lease,
            fieldId,
            sessionId,
            // The agreed negotiated price was per acre; report the actual
            // annual obligation bound by the lease alongside that rate.
            agreedPriceCents: lease.annualRentCents,
            agreedPriceCentsPerAcre: annualRentCentsPerAcre,
          },
        };
      },
    },
  },
  {
    order: 28.6,
    tool: {
      name: 'reopen_negotiation',
      domain: 'negotiation',
      action: 'reopen',
      phase: 'M/A/E',
      description:
        'Reopen an expired, refused or withdrawn negotiation under the same session id. The engine re-anchors the offer window and clears prior offers; a settled session cannot be reopened.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          sessionId: { type: 'string' },
          session_id: { type: 'string' },
        },
        allOf: [
          {
            anyOf: [
              {
                required: ['sessionId'],
                properties: { sessionId: { type: 'string' } },
              },
              {
                required: ['session_id'],
                properties: { session_id: { type: 'string' } },
              },
            ],
          },
        ],
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const sessionId =
          stringArg(input, 'sessionId') || stringArg(input, 'session_id');
        const sessions = state.negotiation?.sessions ?? [];
        const session = sessions.find(
          (candidate) => candidate.id === sessionId,
        );
        if (session === undefined) {
          return { state, code: 'UNKNOWN_SESSION', data: { sessionId } };
        }
        const profiles = context?.catalog?.negotiation?.profiles ?? [];
        const profile = profiles.find(
          (candidate) =>
            candidate.counterparty_kind === session.counterpartyKind,
        );
        if (profile === undefined) {
          return { state, code: 'UNKNOWN_PROFILE', data: { sessionId } };
        }
        const reopened = reopenNegotiationSession(
          session,
          profile,
          state.clock.yearIndex,
          state.clock.day,
        );
        if (reopened === null) {
          return {
            state,
            code: 'SESSION_NOT_LAPSED',
            data: { sessionId, status: session.status },
          };
        }
        return {
          state: {
            ...state,
            negotiation: {
              ...state.negotiation,
              sessions: sessions.map((candidate) =>
                candidate.id === sessionId ? reopened : candidate,
              ),
              lastNegotiationYearIndex: state.clock.yearIndex,
              lastNegotiationDay: state.clock.day,
            },
          },
          code: 'OK',
          data: {
            sessionId,
            status: reopened.status,
            openedYearIndex: reopened.openedYearIndex,
            openedDay: reopened.openedDay,
            expiresYearIndex: reopened.expiresYearIndex,
            expiresDay: reopened.expiresDay,
          },
        };
      },
    },
  },
  {
    order: 29,
    tool: {
      name: 'buy_land',
      domain: 'leases',
      action: 'buy_land',
      phase: 'M/A/E',
      description:
        'Buy a catalog parcel at the engine-quoted market price plus closing costs. A starting-lease parcel can be bought out once: tenure flips to owned, the lease is retired and contracted rent stops. Pass financed=true with amountCents as the down payment to record a land mortgage.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          parcelId: { type: 'string' },
          parcel_id: { type: 'string' },
          financed: { type: 'boolean' },
          amountCents: { type: 'number' },
          dry_run: { type: 'boolean' },
        },
        allOf: [
          {
            anyOf: [
              {
                required: ['parcelId'],
                properties: { parcelId: { type: 'string' } },
              },
              {
                required: ['parcel_id'],
                properties: { parcel_id: { type: 'string' } },
              },
            ],
          },
        ],
      },
      invoke: (state, args, context: ToolInvocationContext | undefined) => {
        const input = asRecord(args);
        const parcelId = stringArgAny(input, 'parcelId', 'parcel_id');
        const parcel = context?.catalog?.parcels.parcels.find(
          (candidate) => candidate.id === parcelId,
        );
        if (parcel === undefined) {
          return { state, code: 'UNKNOWN_PARCEL', data: { parcelId } };
        }
        const held = state.land.parcels.find(
          (candidate) => candidate.parcelId === parcel.id,
        );
        const isBuyout =
          held !== undefined &&
          held.tenure === 'leased' &&
          parcel.starting_lease === true;
        if (held !== undefined && !isBuyout) {
          return {
            state,
            code: 'ALREADY_HELD',
            data: { parcelId, reason: 'parcel is already leased or owned' },
          };
        }
        const pricePerAcre =
          parcel.purchase_price_cents_per_acre ??
          (isBuyout ? startingLeaseBuyoutPricePerAcreCents(parcel) : null);
        if (pricePerAcre === null) {
          return {
            state,
            code: 'NOT_FOR_SALE',
            data: {
              parcelId,
              reason: isBuyout
                ? 'no published buyout quote in the parcel catalog'
                : 'parcel has no listed purchase price',
            },
          };
        }
        const acres = held?.acres ?? parcel.acres;
        const priceCents = Math.round(pricePerAcre * acres);
        if (!Number.isSafeInteger(priceCents) || priceCents <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { priceCents } };
        }
        const closingCostsCents = parcelClosingCostsCents(priceCents);
        const totalCents = priceCents + closingCostsCents;
        const financed = input['financed'] === true;
        const minimumDownPaymentCents = parcelMinimumDownPaymentCents({
          marketValueCents: totalCents,
          totalCents,
        });
        const suppliedAmountCents = numberArg(input, 'amountCents', 0);
        const downPaymentOverridden =
          financed &&
          input['amountCents'] !== undefined &&
          Math.round(suppliedAmountCents) < minimumDownPaymentCents;
        const downPaymentCents = financed
          ? Math.max(Math.round(suppliedAmountCents), minimumDownPaymentCents)
          : totalCents;
        if (
          !Number.isSafeInteger(downPaymentCents) ||
          downPaymentCents <= 0 ||
          downPaymentCents > totalCents
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'amountCents',
              downPaymentCents,
              totalCents,
              minimumDownPaymentCents,
              maxLtvPct: PARCEL_MAX_LTV_PCT,
              reason: `financed down payment must meet the ${PARCEL_MAX_LTV_PCT}% LTV floor`,
            },
          };
        }
        const mortgageCents = totalCents - downPaymentCents;
        if (state.finance.cashCents < downPaymentCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: downPaymentCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Buy land ${parcel.id}${isBuyout ? ' (lease buyout)' : ''}`,
          [
            {
              accountId: 'land',
              direction: 'debit',
              amountCents: totalCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: downPaymentCents,
            },
            ...(mortgageCents > 0
              ? [
                  {
                    accountId: 'term_loan',
                    direction: 'credit' as const,
                    amountCents: mortgageCents,
                  },
                ]
              : []),
          ],
        );
        const sideM = Math.max(10, Math.round(Math.sqrt(acres * 4046.8564224)));
        const fieldId = nextFieldId(state);
        const withBasis = recordLandAcquisitionPrice(
          recordPurchaseBasis(state, landBasisKey(parcel.id), totalCents),
          parcel.id,
          priceCents,
        );
        const mortgageLoan =
          mortgageCents > 0
            ? {
                id: landMortgageLoanId(parcel.id),
                balanceCents: mortgageCents,
                annualInterestBps: LAND_MORTGAGE_ANNUAL_INTEREST_BPS,
                ...landMortgageDue(state.clock.yearIndex, state.clock.day),
              }
            : undefined;
        const ownedParcel = {
          parcelId: parcel.id,
          acres,
          soilClass: parcel.soil_class,
          tenure: 'owned' as const,
          annualRentCents: null,
          marketValueCents: revaluedLandQuoteCents({
            bookMarketValueCents: totalCents,
            acres,
            yearIndex: state.clock.yearIndex,
          }),
          ...(mortgageCents > 0 ? { mortgageBalanceCents: mortgageCents } : {}),
        };
        const retiredLeaseIds = isBuyout
          ? (state.leases?.agreements ?? [])
              .filter(
                (agreement) =>
                  (agreement.parcelId ?? agreement.leaseId) === parcel.id &&
                  !agreement.terminated,
              )
              .map((agreement) => agreement.leaseId)
          : [];
        return {
          state: {
            ...withBasis,
            ledger,
            finance: {
              ...withBasis.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
              ...(mortgageLoan === undefined
                ? {}
                : {
                    termLoans: [
                      ...(withBasis.finance.termLoans ?? []),
                      mortgageLoan,
                    ],
                  }),
            },
            land: {
              parcels: isBuyout
                ? state.land.parcels.map((candidate) =>
                    candidate.parcelId === parcel.id ? ownedParcel : candidate,
                  )
                : [...state.land.parcels, ownedParcel],
            },
            fields: isBuyout
              ? state.fields
              : [
                  ...state.fields,
                  attachRealismZonesForAcquiredField(
                    withFieldSetbacks(
                      {
                        id: fieldId,
                        parcelId: parcel.id,
                        acres,
                        widthM: sideM,
                        lengthM: sideM,
                        soilClass: parcel.soil_class,
                        ...(parcel.features.length === 0
                          ? {}
                          : { parcelFeatures: [...parcel.features] }),
                        trafficable: true,
                        gddAccrued: 0,
                        soil: createSoil(soilTextureForParcel(parcel)),
                        stoneLoad: acquiredFieldStoneLoad(
                          parcel.id,
                          fieldId,
                          soilTextureForParcel(parcel),
                        ),
                        microclimate: microclimateForIdentity(
                          fieldId,
                          parcel.id,
                        ),
                        gridRef: buildFieldGridRef({
                          fieldId,
                          widthM: sideM,
                          lengthM: sideM,
                        }),
                      },
                      fieldSetbackDistancesFromFeatures(parcel.features),
                    ),
                  ),
                ],
            ...(isBuyout
              ? {
                  leases: {
                    agreements: (state.leases?.agreements ?? []).map(
                      (agreement) =>
                        (agreement.parcelId ?? agreement.leaseId) === parcel.id
                          ? { ...agreement, terminated: true }
                          : agreement,
                    ),
                  },
                  scheduled: state.scheduled.filter(
                    (item) => !retiredLeaseIds.includes(item.productId ?? ''),
                  ),
                }
              : {}),
          },
          code: 'OK',
          data: {
            parcelId: parcel.id,
            acres,
            priceCents,
            closingCostsCents,
            totalCents,
            fieldId: isBuyout
              ? (state.fields.find((field) => field.parcelId === parcel.id)
                  ?.id ?? fieldId)
              : fieldId,
            buyout: isBuyout,
            retiredLeaseIds,
            financed,
            downPaymentCents,
            mortgageCents,
            minimumDownPaymentCents,
            maxLtvPct: PARCEL_MAX_LTV_PCT,
            downPaymentOverridden,
            ignoredArgs: downPaymentOverridden ? ['amountCents'] : [],
            mortgageLoanId: mortgageLoan?.id ?? null,
            acquisitionReconciliation: {
              parcelId: parcel.id,
              acquisitionPriceCents: priceCents,
              acquisitionClosingCents: closingCostsCents,
              costBasisCents: totalCents,
            },
            quoteSource: isBuyout
              ? 'catalog_parcel_buyout_quote'
              : 'catalog_list_price',
          },
        };
      },
    },
  },
  {
    order: 29.2,
    tool: {
      name: 'sell_land',
      domain: 'leases',
      action: 'sell_land',
      phase: 'M/A/E',
      description:
        'Sell an owned parcel at the engine-quoted market price net of sale closing costs; installed tile drainage on its fields is priced into the sale and the basis credited back to structures. The capital gain against the recorded basis is posted to other_income. Caller-supplied salePriceCents/costBasisCents are ignored. Blocked while a whole-field or zoned growing crop stand occupies the parcel, and while a work order or installed machine is bound to it. Outstanding lease rent is settled in the sale posting; leases, scheduled rent, ponds, protected structures, land enrollments and field-bound infrastructure assets are retired with the fields.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const parcelId = stringArgAny(input, 'parcelId', 'parcel_id');
        const held = state.land.parcels.find(
          (parcel) => parcel.parcelId === parcelId,
        );
        if (held === undefined) {
          return { state, code: 'UNKNOWN_PARCEL', data: { parcelId } };
        }
        const lien = lienSaleGuard(
          state.programsState?.applications ?? [],
          parcelId,
        );
        if (!lien.allowed) {
          return {
            state,
            code: 'SALE_REQUIRES_LIEN_RELEASE',
            data: {
              parcelId,
              reason: lien.reason,
              enablingTool: lien.enablingTool ?? 'release_lien',
            },
          };
        }
        if (held.tenure !== 'owned') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { parcelId, reason: 'only owned parcels can be sold' },
          };
        }
        const clearingKeys = [
          'salePriceCents',
          'sale_price_cents',
          'costBasisCents',
          'cost_basis_cents',
        ];
        const ignoredArgs = clearingKeys.filter(
          (key) => input[key] !== undefined,
        );
        const catalogParcel = context?.catalog?.parcels.parcels.find(
          (candidate) => candidate.id === parcelId,
        );
        const estimate = parcelSaleEstimate(
          state,
          held,
          catalogParcel?.purchase_price_cents_per_acre,
        );
        if (estimate.standBlock !== undefined) {
          const blocked = estimate.standBlock;
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              parcelId,
              fieldId: blocked.fieldId,
              ...(blocked.zoneId === undefined
                ? {}
                : { zoneId: blocked.zoneId }),
              blockingZoneIds: blocked.zoneIds,
              reason: 'a growing crop stand occupies the parcel',
              rejectionCode: 'CROP_STAND_BLOCKS_SALE',
              standStage: blocked.stage,
              enablingTool: 'terminate_crop',
              enablingArgs: {
                fieldId: blocked.fieldId,
                ...(blocked.cropId === undefined
                  ? {}
                  : { cropId: blocked.cropId }),
                ...(blocked.zoneId === undefined
                  ? {}
                  : { zoneId: blocked.zoneId }),
              },
              alternativeEnablingTool: 'harvest_field',
            },
          };
        }
        // A permitted sale only reaches here with stands that did not block:
        // failed annuals or perennial valuations. Those are the stands the
        // sale actually clears, so the payload is not structurally empty.
        const clearedStands = state.fields
          .filter(
            (field) =>
              field.parcelId === parcelId &&
              field.cropStand !== undefined &&
              (field.cropStand.stage === 'failed' ||
                field.cropStand.valuation?.kind === 'perennial'),
          )
          .map((field) => ({
            fieldId: field.id,
            stage: field.cropStand?.stage,
            kind: field.cropStand?.valuation?.kind,
          }));
        const salePriceCents = estimate.salePriceCents;
        if (!Number.isSafeInteger(salePriceCents) || salePriceCents <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'parcelId',
              reason: 'no engine sale quote is available for the parcel',
              parcelId,
            },
          };
        }
        const costBasisCents = estimate.basisCents;
        if (!Number.isSafeInteger(costBasisCents) || costBasisCents < 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'parcelId',
              reason: 'no engine cost basis is available for the parcel',
              parcelId,
            },
          };
        }
        const bookQuoteCents = estimate.bookQuoteCents;
        const landQuoteCents = estimate.landQuoteCents;
        const tileValueCents = estimate.tileValueCents;
        const capitalGainCents = estimate.capitalGainCents;
        const capitalLossCents = estimate.capitalLossCents;
        const saleGainLossCents = estimate.saleGainLossCents;
        const closingCostsCents = estimate.closingCostsCents;
        const netCashCents = estimate.netCashCents;
        const bookBasisCents = costBasisCents;
        const mortgageLoans = landMortgageLoans(state, parcelId);
        const mortgagePayoffCents = estimate.mortgagePayoffCents;
        const paidLoanIds = new Set(mortgageLoans.map((loan) => loan.id));
        const cashProceedsCents = estimate.cashProceedsCents;
        const encumbrances = parcelEncumbrances(state, parcelId);
        // Work orders and installed machines are not auto-cancelled: a silent
        // cancel would destroy a booked job. Refuse with named enabling tools
        // instead of letting the dispatcher's invariant check fail opaquely.
        if (
          encumbrances.workOrderIds.length > 0 ||
          encumbrances.installedMachineIds.length > 0
        ) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              parcelId,
              reason:
                'work orders or installed machines are bound to the parcel',
              workOrderIds: encumbrances.workOrderIds,
              installedMachineIds: encumbrances.installedMachineIds,
              enablingTool:
                encumbrances.workOrderIds.length > 0
                  ? 'cancel_work_order'
                  : 'configure_machine',
              enablingTools: ['cancel_work_order', 'configure_machine'],
            },
          };
        }
        // Outstanding rent/installments travel with the lease: settle them in
        // the same posting so the transfer cannot strand an obligation or
        // leave a field free while a landlord is still owed.
        const outstandingRentCents = encumbrances.outstandingRentCents;
        if (
          outstandingRentCents > 0 &&
          state.finance.cashCents + cashProceedsCents < outstandingRentCents
        ) {
          return {
            state,
            code: 'INSUFFICIENT_CASH',
            data: {
              parcelId,
              enablingTool: 'borrow_operating_line',
              outstandingRentCents,
              cashCents: state.finance.cashCents,
              proceedsCents: cashProceedsCents,
            },
          };
        }
        // The parcel is gone, so its CRP election and any CRP cover duty must
        // go with it; otherwise a later re-purchase would collect rental from
        // a stale key and a fresh enroll_crp would be refused.
        const crpKey = `crp:${parcelId}`;
        const crpApplications = state.programsState?.applications ?? [];
        const crpEnrolled = crpApplications.includes(crpKey);
        const agreementsBeforeSale = state.leases?.agreements ?? [];
        const saleAgreements = agreementsBeforeSale.map((lease) => {
          const bound = (lease.parcelId ?? lease.leaseId) === parcelId;
          const withoutCrp =
            bound && lease.conservationRestriction?.code === 'CRP_COVER'
              ? withoutConservationRestriction(lease)
              : lease;
          return bound ? { ...withoutCrp, terminated: true } : withoutCrp;
        });
        const agreementsCleared = saleAgreements.some(
          (lease, index) => lease !== agreementsBeforeSale[index],
        );
        // One cash leg: the landlord's outstanding rent is netted against the
        // sale proceeds in the same posting instead of crediting cash twice
        // (which the ledger rejects) or leaving the rent obligation stranded.
        const cashAfterRentCents = cashProceedsCents - outstandingRentCents;
        // Installed tile lives in the `structures` NAV bucket and was debited
        // to that ledger account at install. The sale pays it out in the same
        // quote, so credit `structures` back; any residual above the live
        // balance is income rather than a negative asset account.
        const structuresBalanceCents = Math.max(
          0,
          accountBalanceCents(state.ledger, 'structures'),
        );
        const structuresCreditCents = Math.min(
          tileValueCents,
          structuresBalanceCents,
        );
        const tileGainCents = Math.max(
          0,
          tileValueCents - structuresCreditCents,
        );
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Sell land ${parcelId} (gain ${capitalGainCents}c)`,
          [
            ...(cashAfterRentCents === 0
              ? []
              : [
                  {
                    accountId: 'cash',
                    direction:
                      cashAfterRentCents > 0
                        ? ('debit' as const)
                        : ('credit' as const),
                    amountCents: Math.abs(cashAfterRentCents),
                  },
                ]),
            {
              accountId: 'professional_fees',
              direction: 'debit',
              amountCents: closingCostsCents,
            },
            ...(structuresCreditCents > 0
              ? [
                  {
                    accountId: 'structures',
                    direction: 'credit' as const,
                    amountCents: structuresCreditCents,
                  },
                ]
              : []),
            ...(tileGainCents > 0
              ? [
                  {
                    accountId: 'other_income',
                    direction: 'credit' as const,
                    amountCents: tileGainCents,
                  },
                ]
              : []),
            ...(outstandingRentCents > 0
              ? [
                  {
                    accountId: 'rent',
                    direction: 'debit' as const,
                    amountCents: outstandingRentCents,
                  },
                ]
              : []),
            ...(mortgagePayoffCents > 0
              ? [
                  {
                    accountId: 'term_loan',
                    direction: 'debit' as const,
                    amountCents: mortgagePayoffCents,
                  },
                ]
              : []),
            {
              accountId: 'land',
              direction: 'credit',
              amountCents: bookBasisCents,
            },
            ...(capitalGainCents > 0
              ? [
                  {
                    accountId: 'other_income',
                    direction: 'credit' as const,
                    amountCents: capitalGainCents,
                  },
                ]
              : []),
            ...(capitalLossCents > 0
              ? [
                  {
                    accountId: 'losses',
                    direction: 'debit' as const,
                    amountCents: capitalLossCents,
                  },
                ]
              : []),
          ],
        );
        const { defaultedLoanId, ...financeBase } = state.finance;
        const remainingTermLoans = (financeBase.termLoans ?? []).filter(
          (loan) => !paidLoanIds.has(loan.id),
        );
        // Clear every field-bound encumbrance in the same mutation that deletes
        // the fields. Anything not cleared here would violate a state invariant
        // or leave a stranded obligation on a parcel that no longer exists.
        const removedFieldIds = encumbrances.fieldIds;
        const ponds = state.extendedSystems?.aquaculture?.ponds ?? [];
        const remainingPonds = ponds.filter(
          (pond) => !removedFieldIds.has(pond.fieldId),
        );
        const clearedPonds = ponds.length - remainingPonds.length;
        const protectedStructures =
          state.extendedSystems?.protectedStructures ?? [];
        const remainingProtected = protectedStructures.filter(
          (structure) => !removedFieldIds.has(structure.fieldId),
        );
        const clearedProtected =
          protectedStructures.length - remainingProtected.length;
        const landEnterprises = state.extendedSystems?.landEnterprises;
        const remainingEnrollments = (
          landEnterprises?.enrollments ?? []
        ).filter((entry) => !removedFieldIds.has(entry.fieldId));
        const remainingCycles = (landEnterprises?.cycles ?? []).filter(
          (cycle) => !removedFieldIds.has(cycle.fieldId),
        );
        const clearedLandEnterprises =
          (landEnterprises?.enrollments?.length ?? 0) -
          remainingEnrollments.length +
          (landEnterprises?.cycles?.length ?? 0) -
          remainingCycles.length;
        const assets = state.extendedSystems?.infrastructure?.assets ?? [];
        const remainingAssets = assets.filter(
          (asset) =>
            asset.fieldId === undefined || !removedFieldIds.has(asset.fieldId),
        );
        const clearedAssets = assets.length - remainingAssets.length;
        const clearedScheduledIds = new Set(encumbrances.scheduledIds);
        const remainingScheduled = state.scheduled.filter(
          (item) => !clearedScheduledIds.has(item.id),
        );
        const clearedScheduled =
          state.scheduled.length - remainingScheduled.length;
        const clearedExtendedSystems = {
          ...state.extendedSystems,
          ...(clearedPonds > 0
            ? {
                aquaculture: {
                  ...state.extendedSystems?.aquaculture,
                  ponds: remainingPonds,
                },
              }
            : {}),
          ...(clearedProtected > 0
            ? { protectedStructures: remainingProtected }
            : {}),
          ...(clearedLandEnterprises > 0
            ? {
                landEnterprises: {
                  ...landEnterprises,
                  enrollments: remainingEnrollments,
                  ...(landEnterprises?.cycles === undefined
                    ? {}
                    : { cycles: remainingCycles }),
                },
              }
            : {}),
          ...(clearedAssets > 0
            ? {
                infrastructure: {
                  ...state.extendedSystems?.infrastructure,
                  assets: remainingAssets,
                },
              }
            : {}),
        };
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...financeBase,
              cashCents: accountBalanceCents(ledger, 'cash'),
              ...(mortgageLoans.length === 0
                ? {}
                : { termLoans: remainingTermLoans }),
              ...(defaultedLoanId !== undefined &&
              !paidLoanIds.has(defaultedLoanId)
                ? { defaultedLoanId }
                : {}),
            },
            land: {
              parcels: state.land.parcels.filter(
                (parcel) => parcel.parcelId !== parcelId,
              ),
            },
            fields: state.fields.filter((field) => field.parcelId !== parcelId),
            ...(crpEnrolled
              ? {
                  programsState: {
                    applications: crpApplications.filter(
                      (entry) => entry !== crpKey,
                    ),
                    funds: state.programsState?.funds ?? {},
                  },
                }
              : {}),
            ...(agreementsCleared
              ? { leases: { agreements: saleAgreements } }
              : {}),
            ...(clearedScheduled > 0 ? { scheduled: remainingScheduled } : {}),
            ...(clearedPonds > 0 ||
            clearedProtected > 0 ||
            clearedLandEnterprises > 0 ||
            clearedAssets > 0
              ? { extendedSystems: clearedExtendedSystems }
              : {}),
          },
          code: 'OK',
          data: {
            parcelId,
            acres: held.acres,
            salePriceCents,
            landQuoteCents,
            tileValueCents,
            costBasisCents,
            capitalGainCents,
            capitalLossCents,
            saleGainLossCents,
            closingCostsCents,
            netCashCents,
            // Per-parcel P&L: purchase price + closing = basis; sale quote −
            // closing = net proceeds; gain/loss matches the ledger posting.
            parcelProfitReconciliation: parcelProfitReconciliation({
              parcelId,
              acquisitionPriceCents: landAcquisitionPriceCents(state, parcelId),
              costBasisCents: bookBasisCents,
              saleQuoteCents: landQuoteCents,
            }),
            mortgagePayoffCents,
            cashProceedsCents,
            termLoanIds: mortgageLoans.map((loan) => loan.id),
            bookQuoteCents,
            revaluationApplied: landQuoteCents > bookQuoteCents,
            priceSource: 'engine_quote',
            basisSource: 'parcel_state',
            ignoredArgs,
            callerPricing: {
              status: ignoredArgs.length > 0 ? 'ignored' : 'not_supplied',
              reason:
                'caller pricing not accepted; engine quote and recorded basis used',
            },
            clearedStands,
            settledLeaseIds: encumbrances.activeLeaseIds,
            retiredLeaseIds: encumbrances.leaseIds,
            outstandingRentCents,
            clearedScheduledIds: encumbrances.scheduledIds,
            clearedPondIds: encumbrances.pondIds,
            clearedProtectedStructureIds: encumbrances.protectedStructureIds,
            clearedLandEnterpriseIds: encumbrances.landEnterpriseIds,
            clearedInfrastructureAssetIds: encumbrances.infrastructureAssetIds,
          },
        };
      },
    },
  },
  {
    order: 29.3,
    tool: {
      name: 'lease_pasture',
      domain: 'leases',
      action: 'lease_pasture',
      phase: 'M/A/E',
      description:
        'Take a pasture or grazing lease priced per acre or per AUM; records a lease agreement for the grazing term.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: { type: 'string' },
          acres: { type: 'number' },
          animalUnitMonths: { type: 'number' },
          animal_unit_months: { type: 'number' },
          rateCentsPerAcre: { type: 'number' },
          rate_cents_per_acre: { type: 'number' },
          rateCentsPerAum: { type: 'number' },
          rate_cents_per_aum: { type: 'number' },
          fieldId: { type: 'string' },
          field_id: { type: 'string' },
          leaseId: { type: 'string' },
          lease_id: { type: 'string' },
          parcelId: { type: 'string' },
          parcel_id: { type: 'string' },
          speciesId: { type: 'string' },
          species_id: { type: 'string' },
          species: { type: 'string' },
          landlordId: { type: 'string' },
          landlord_id: { type: 'string' },
          managerId: { type: 'string' },
          manager_id: { type: 'string' },
        },
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        if (
          !hasLeaseBindingAuthority(
            stringArgAny(input, 'managerId', 'manager_id') || undefined,
          )
        ) {
          return {
            state,
            code: 'UNAUTHORIZED_BINDING',
            data: {
              reason: 'grazing lease binding is owner-only',
              enablingTool: 'assign_report',
            },
          };
        }
        const rawAcres = input['acres'];
        const rawRateAcre =
          input['rateCentsPerAcre'] ?? input['rate_cents_per_acre'];
        const rawAum = input['animalUnitMonths'] ?? input['animal_unit_months'];
        const rawRateAum =
          input['rateCentsPerAum'] ?? input['rate_cents_per_aum'];
        const ignoredArgs: string[] = [];
        let ratePerAcre: number | undefined;
        let ratePerAum: number | undefined;
        try {
          ratePerAcre =
            typeof rawRateAcre === 'number' && rawRateAcre > 0
              ? clampLeaseRentPerAcreCents(rawRateAcre)
              : undefined;
          ratePerAum =
            typeof rawRateAum === 'number' && rawRateAum > 0
              ? clampGrazingRatePerAumCents(rawRateAum)
              : undefined;
        } catch {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'grazing rate is outside the published band' },
          };
        }
        const requestedFieldId = stringArgAny(input, 'fieldId', 'field_id');
        const boundField = state.fields.find(
          (field) => field.id === requestedFieldId,
        );
        if (requestedFieldId.length > 0 && boundField === undefined) {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: {
              fieldId: requestedFieldId,
              availableFieldIds: state.fields.map((field) => field.id),
              reason: 'no field with this id; omit fieldId to lease new ground',
            },
          };
        }
        // A bound field is the capacity authority: pricing caller acres above
        // it would charge rent for land the lease does not cover.
        if (
          boundField !== undefined &&
          typeof rawAcres === 'number' &&
          rawAcres > boundField.acres
        ) {
          return {
            state,
            code: 'CAPACITY_EXCEEDED',
            data: {
              fieldId: boundField.id,
              acres: rawAcres,
              fieldAcres: boundField.acres,
              reason: 'requested grazing acres exceed the bound field',
            },
          };
        }
        const perAum =
          typeof rawAum === 'number' &&
          rawAum > 0 &&
          typeof rawRateAum === 'number' &&
          rawRateAum > 0;
        const requestedSpecies = stringArgAny(
          input,
          'speciesId',
          'species_id',
          'species',
        );
        const aumSpeciesId =
          requestedSpecies.length > 0 ? requestedSpecies : DEFAULT_AUM_SPECIES;
        if (perAum && !isKnownAumSpecies(aumSpeciesId)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: 'unknown AUM species',
              speciesId: aumSpeciesId,
              knownSpeciesIds: Object.keys(AU_PER_HEAD_BY_SPECIES),
            },
          };
        }
        const acresPerAum = acresPerAnimalUnitMonth(aumSpeciesId);
        let quotedAcres =
          typeof rawAcres === 'number' && rawAcres > 0
            ? rawAcres
            : (boundField?.acres ??
              (perAum && typeof rawAum === 'number'
                ? Math.ceil(Math.round(rawAum * acresPerAum * 1000) / 1000)
                : 0));
        let boundedAum: number | undefined;
        if (perAum && typeof rawAum === 'number') {
          try {
            boundedAum = clampAnimalUnitMonths(
              rawAum,
              boundField?.acres ?? quotedAcres,
              aumSpeciesId,
            );
          } catch {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                reason: 'grazing AUM must be positive with positive acres',
              },
            };
          }
          quotedAcres = Math.max(
            quotedAcres,
            Math.ceil(Math.round(boundedAum * acresPerAum * 1000) / 1000),
          );
        }
        const acres = boundField === undefined ? quotedAcres : boundField.acres;
        if (!Number.isFinite(acres) || acres <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'grazing lease needs positive acres or AUM' },
          };
        }
        if (
          boundField !== undefined &&
          typeof rawAcres === 'number' &&
          rawAcres !== boundField.acres
        ) {
          ignoredArgs.push('acres');
        }
        if (
          typeof rawAum === 'number' &&
          boundedAum !== undefined &&
          boundedAum !== rawAum
        ) {
          ignoredArgs.push('animalUnitMonths');
        }
        if (
          typeof rawRateAcre === 'number' &&
          ratePerAcre !== undefined &&
          ratePerAcre !== rawRateAcre
        ) {
          ignoredArgs.push('rateCentsPerAcre');
        }
        if (
          typeof rawRateAum === 'number' &&
          ratePerAum !== undefined &&
          ratePerAum !== rawRateAum
        ) {
          ignoredArgs.push('rateCentsPerAum');
        }
        // Price the acres the lease actually records, never a larger caller
        // figure that the bound field cannot carry.
        const pricedAcres =
          boundField !== undefined
            ? perAum
              ? typeof rawAcres === 'number'
                ? rawAcres
                : undefined
              : boundField.acres
            : typeof rawAcres === 'number'
              ? rawAcres
              : undefined;
        let annualRentCents: number;
        try {
          annualRentCents = grazingLeaseCents({
            ...(pricedAcres === undefined ? {} : { acres: pricedAcres }),
            ...(ratePerAcre === undefined
              ? {}
              : { rateCentsPerAcre: ratePerAcre }),
            ...(boundedAum === undefined
              ? {}
              : { animalUnitMonths: boundedAum }),
            ...(ratePerAum === undefined
              ? {}
              : { rateCentsPerAum: ratePerAum }),
          });
        } catch {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: 'grazing leases price by acres or by AUM, not both',
            },
          };
        }
        if (annualRentCents <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'grazing lease rent must be positive' },
          };
        }
        const agreements = state.leases?.agreements ?? [];
        if (boundField !== undefined) {
          const assignment = validatePastureAssignment(
            state,
            boundField.id,
            Math.min(boundField.acres, acres),
          );
          if (!assignment.ok) {
            return {
              state,
              code: assignment.code,
              data: {
                fieldId: boundField.id,
                acres,
                fieldAcres: boundField.acres,
                ...(assignment.enablingTool === undefined
                  ? {}
                  : { enablingTool: assignment.enablingTool }),
                ...(assignment.failedAssetIds === undefined
                  ? {}
                  : { failedAssetIds: assignment.failedAssetIds }),
                ...(assignment.failedKinds === undefined
                  ? {}
                  : { failedKinds: assignment.failedKinds }),
              },
            };
          }
        }
        const leaseId =
          stringArg(input, 'leaseId') ||
          nextLeaseSequenceId(agreements, 'PASTURE');
        const namedLandlords = context?.catalog?.community.landlords ?? [];
        const requestedLandlordId = stringArgAny(
          input,
          'landlordId',
          'landlord_id',
        );
        const landlordId =
          requestedLandlordId.length > 0
            ? requestedLandlordId
            : (namedLandlords[0]?.id ?? NAMED_LANDLORD_ID);
        if (
          namedLandlords.length > 0 &&
          !namedLandlords.some((candidate) => candidate.id === landlordId)
        ) {
          return { state, code: 'UNKNOWN_LANDLORD', data: { landlordId } };
        }
        const parcelId =
          boundField?.parcelId ??
          stringArgAny(input, 'parcelId', 'parcel_id') ??
          `GRAZING-${leaseId}`;
        const fieldId = boundField?.id ?? nextFieldId(state);
        const conflict = leaseIdentityConflict(agreements, {
          leaseId,
          parcelId,
          pastureFieldId: fieldId,
          yearIndex: state.clock.yearIndex,
        });
        if (conflict !== null) {
          return {
            state,
            code: conflict.code,
            data: {
              leaseId,
              parcelId,
              fieldId,
              detail: conflict.detail,
            },
          };
        }
        const lease = createLeaseAgreement({
          leaseId,
          acres,
          annualRentCentsPerAcre: clampLeaseRentPerAcreCents(
            Math.max(1, Math.round(annualRentCents / acres)),
          ),
          annualRentCents,
          structure: 'grazing',
          parcelId,
          basis: perAum ? 'per_aum' : 'per_acre',
          ...(perAum && boundedAum !== undefined && ratePerAum !== undefined
            ? {
                animalUnitMonths: boundedAum,
                rateCentsPerAum: ratePerAum,
                aumSpeciesId,
                acresPerAnimalUnitMonth: acresPerAum,
              }
            : {}),
          pastureFieldId: fieldId,
          landlordId,
          source: 'negotiated',
          termStartYearIndex: state.clock.yearIndex,
          noticeYearIndex: leaseNoticeTermYearIndex(
            state.clock.yearIndex,
            state.clock.day,
          ),
          renewalYearIndex: leaseNoticeTermYearIndex(
            state.clock.yearIndex,
            state.clock.day,
          ),
          createdDay: state.clock.day,
        });
        const fields = state.fields.map((field) =>
          field.id === fieldId
            ? {
                ...field,
                pastureAcres: Math.min(field.acres, acres),
                forageKgHa: Math.min(
                  PASTURE_FORAGE_CEILING_KG_HA,
                  field.forageKgHa ?? 1500,
                ),
              }
            : field,
        );
        const sideM = Math.max(10, Math.round(Math.sqrt(acres * 4046.8564224)));
        const catalogParcel = context?.catalog?.parcels.parcels.find(
          (candidate) => candidate.id === parcelId,
        );
        const pastureFeatures =
          boundField?.parcelFeatures ?? catalogParcel?.features ?? [];
        const materialized: readonly FarmState['fields'][number][] =
          boundField === undefined
            ? [
                ...fields,
                attachRealismZonesForAcquiredField(
                  withFieldSetbacks(
                    {
                      id: fieldId,
                      parcelId,
                      acres,
                      widthM: sideM,
                      lengthM: sideM,
                      soilClass: 'loam',
                      ...(pastureFeatures.length === 0
                        ? {}
                        : { parcelFeatures: [...pastureFeatures] }),
                      trafficable: true,
                      gddAccrued: 0,
                      soil: createSoil('loam' as SoilTexture),
                      stoneLoad: acquiredFieldStoneLoad(
                        parcelId,
                        fieldId,
                        'loam',
                      ),
                      microclimate: microclimateForIdentity(fieldId, parcelId),
                      pastureAcres: acres,
                      forageKgHa: Math.min(PASTURE_FORAGE_CEILING_KG_HA, 1500),
                      gridRef: buildFieldGridRef({
                        fieldId,
                        widthM: sideM,
                        lengthM: sideM,
                      }),
                    },
                    fieldSetbackDistancesFromFeatures(pastureFeatures),
                  ),
                ),
              ]
            : fields;
        const parcels = state.land.parcels.some(
          (parcel) => parcel.parcelId === parcelId,
        )
          ? state.land.parcels
          : [
              ...state.land.parcels,
              {
                parcelId,
                acres,
                soilClass: 'loam',
                tenure: 'leased' as const,
                annualRentCents: lease.annualRentCents,
              },
            ];
        return {
          state: {
            ...state,
            leases: {
              agreements: [...(state.leases?.agreements ?? []), lease],
            },
            fields: materialized,
            land: { ...state.land, parcels },
          },
          code: 'OK',
          data: {
            ...lease,
            fieldId,
            pastureAcres: acres,
            ...(boundedAum === undefined
              ? {}
              : {
                  animalUnitMonths: boundedAum,
                  aumSpeciesId,
                  acresPerAnimalUnitMonth: acresPerAum,
                }),
            ignoredArgs,
          },
        };
      },
    },
  },
  {
    order: 29.5,
    tool: {
      name: 'settle_crop_share',
      domain: 'leases',
      action: 'settle_crop_share',
      phase: 'M/A/E',
      description:
        'Schedule a crop-share or flex lease settlement; the Night pass delivers bushels x share as a crop_sales split (crop-share) or posts flex rent. Crop-share bushels are reserved until settlement, so do not sell, haul, or process them first. The lease structure is derived from the agreement, so fixed leases cannot be double-charged.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          leaseId: { type: 'string' },
          lease_id: { type: 'string' },
          structure: { type: 'string' },
          commodityCycleIndex: { type: 'number' },
          flexSharePct: { type: 'number' },
          revenueCents: { type: 'number' },
          triggerCents: { type: 'number' },
          bonusSharePct: { type: 'number' },
          lotId: { type: 'string' },
          inventoryLotId: { type: 'string' },
          bushels: { type: 'number' },
          quantity: { type: 'number' },
          quantityKg: { type: 'number' },
          quantityBu: { type: 'number' },
          priceCentsPerUnit: { type: 'number' },
          price: { type: 'number' },
          landlordSharePct: { type: 'number' },
          inputCostCents: { type: 'number' },
        },
        allOf: [
          {
            anyOf: [
              {
                required: ['leaseId'],
                properties: { leaseId: { type: 'string' } },
              },
              {
                required: ['lease_id'],
                properties: { lease_id: { type: 'string' } },
              },
            ],
          },
        ],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const leaseId =
          stringArg(input, 'leaseId') || stringArg(input, 'lease_id');
        const agreement = (state.leases?.agreements ?? []).find(
          (candidate) => candidate.leaseId === leaseId,
        );
        if (agreement === undefined) {
          return {
            state,
            code: 'UNKNOWN_LEASE',
            data: { leaseId },
          };
        }
        const structure = agreement.structure ?? 'fixed';
        if (structure !== 'crop_share' && structure !== 'flex') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              leaseId,
              structure,
              reason: 'only crop_share and flex leases settle through shares',
            },
          };
        }
        const ignoredArgs = [
          'structure',
          'commodityCycleIndex',
          'flexSharePct',
          'revenueCents',
          'triggerCents',
          'bonusSharePct',
          'priceCentsPerUnit',
          'price',
          'landlordSharePct',
          'inputCostCents',
        ].filter((name) => Object.hasOwn(input, name));
        // One share settlement per lease and crop year: the authority key is
        // set when the schedule settles, and any pending schedule for the
        // same lease-year also blocks a duplicate request.
        const settlementKey = leaseStructureSettlementKey(
          leaseId,
          state.clock.yearIndex,
        );
        const alreadySettled =
          (state.programsState?.applications ?? []).includes(settlementKey) ||
          state.scheduled.some(
            (item) =>
              item.kind === CROP_SHARE_KIND &&
              item.productId === leaseId &&
              (item.dueYearIndex ?? state.clock.yearIndex) ===
                state.clock.yearIndex,
          );
        if (alreadySettled) {
          return {
            state,
            code: 'ALREADY_SETTLED',
            data: {
              leaseId,
              yearIndex: state.clock.yearIndex,
              reason:
                'a share settlement is already scheduled or settled for this lease and crop year',
              enablingTool: 'get_lease_status',
            },
          };
        }
        const priorSequence =
          state.programsState?.funds?.['cropshare_request_seq'];
        const sequence =
          typeof priorSequence === 'number' &&
          Number.isSafeInteger(priorSequence) &&
          priorSequence >= 0
            ? priorSequence + 1
            : 1;
        const id = uniqueId(
          `CS-${state.clock.yearIndex}-${state.clock.day}-${sequence}-${leaseId}`,
          state.scheduled,
        );
        if (structure === 'flex') {
          const flexMarker = `flex_settlement:${leaseId}:${state.clock.yearIndex}`;
          const cycle = commodityCycleIndex(state.market);
          const flexPct = 50;
          const leaseParcelId = agreement.parcelId ?? agreement.leaseId;
          const revenueCents = leasedFieldRevenueCents(state, leaseParcelId);
          const triggerCents = agreement.annualRentCents;
          const bonusSharePct = 50;
          let landlordCents: number;
          try {
            landlordCents = Math.max(
              leaseStructureSettlement({
                structure: 'flex',
                annualRentCents: agreement.annualRentCents,
                commodityCycleIndex: cycle,
                flexSharePct: flexPct,
                revenueCents,
                triggerCents,
                bonusSharePct,
              }).landlordCents,
              agreement.annualRentCents,
            );
          } catch (error) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { message: errorMessage(error) },
            };
          }
          if (landlordCents <= 0) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { reason: 'flex settlement is empty' },
            };
          }
          return {
            state: {
              ...state,
              scheduled: [
                ...state.scheduled,
                {
                  id,
                  dueDay: state.clock.day,
                  dueYearIndex: state.clock.yearIndex,
                  kind: CROP_SHARE_KIND,
                  amountCents: agreement.annualRentCents,
                  productId: leaseId,
                  quantity: 0,
                  unit: 'flex',
                },
              ],
              programsState: {
                applications: [
                  ...(state.programsState?.applications ?? []),
                  flexMarker,
                ],
                funds: {
                  ...(state.programsState?.funds ?? {}),
                  cropshare_request_seq: sequence,
                  [`cropshare_${id}_cycle`]: cycle,
                  [`cropshare_${id}_flexPct`]: flexPct,
                  [`cropshare_${id}_revenueCents`]: revenueCents,
                  [`cropshare_${id}_yearIndex`]: state.clock.yearIndex,
                  [`cropshare_${id}_triggerCents`]: triggerCents,
                  [`cropshare_${id}_bonusSharePct`]: bonusSharePct,
                },
              },
            },
            code: 'OK',
            data: {
              scheduledId: id,
              leaseId,
              structure,
              landlordCents,
              cycle,
              revenueCents,
              triggerCents,
              ignoredArgs,
            },
          };
        }
        const lotId = stringArgAny(input, 'lotId', 'inventoryLotId');
        const lot =
          lotId.length === 0
            ? undefined
            : state.inventory.find(
                (candidate) =>
                  candidate.id === lotId &&
                  candidate.unit === 'bu' &&
                  candidate.quantity > 0,
              );
        if (lot === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'lotId',
              lotId,
              reason: 'a delivered graded grain inventory lot is required',
              ignoredArgs,
            },
          };
        }
        const leaseParcelId = agreement.parcelId ?? agreement.leaseId;
        const attributableLotIds = attributableLotIdsForLease(
          state,
          leaseParcelId,
        );
        if (!attributableLotIds.has(lot.id)) {
          return {
            state,
            code: 'LOT_NOT_FROM_LEASE',
            data: {
              leaseId,
              parcelId: leaseParcelId,
              lotId: lot.id,
              reason:
                'crop-share settlement requires grain from the leased parcel',
              enablingTool: 'settle_crop_share',
              ignoredArgs,
            },
          };
        }
        const pendingHaul = state.workOrders.find(
          (order) =>
            order.effectData?.kind === 'haul_grain' &&
            order.effectData.lotId === lot.id &&
            order.status !== 'complete' &&
            order.status !== 'cancelled' &&
            order.status !== 'failed',
        );
        if (pendingHaul !== undefined) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              leaseId,
              lotId: lot.id,
              workOrderId: pendingHaul.id,
              reason: 'lot is already committed to a haul work order',
              enablingTool: 'cancel_work_order',
            },
          };
        }
        const reservedQuantity = cropShareReservedQuantity(state, lot.id);
        const availableQuantity = Math.max(
          0,
          Math.floor(lot.quantity - reservedQuantity + 1e-9),
        );
        const delivered = numberArg(
          input,
          'quantity',
          numberArg(
            input,
            'bushels',
            numberArg(input, 'quantityBu', numberArg(input, 'quantityKg', 0)),
          ),
        );
        if (
          !Number.isSafeInteger(delivered) ||
          delivered <= 0 ||
          delivered > availableQuantity
        ) {
          return {
            state,
            code:
              Number.isSafeInteger(delivered) && delivered > availableQuantity
                ? 'INSUFFICIENT_INVENTORY'
                : 'VALIDATION_ERROR',
            data: {
              lotId: lot.id,
              quantity: delivered,
              availableQuantity,
              reservedQuantity,
              ignoredArgs,
            },
          };
        }
        const priced = cropShareLotPriceCents(state, lot);
        if (!(priced.priceCentsPerUnit > 0)) {
          return {
            state,
            code: 'NO_MARKET_QUOTE',
            data: { lotId: lot.id, crop: priced.crop, ignoredArgs },
          };
        }
        const revenueCents = delivered * priced.priceCentsPerUnit;
        if (!Number.isSafeInteger(revenueCents) || revenueCents <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { lotId: lot.id, delivered, revenueCents },
          };
        }
        const landlordSharePct = 0.5;
        const settlement = cropShareSettlementCents(
          revenueCents,
          landlordSharePct * 100,
        );
        return {
          state: {
            ...state,
            scheduled: [
              ...state.scheduled,
              {
                id,
                dueDay: state.clock.day,
                dueYearIndex: state.clock.yearIndex,
                kind: CROP_SHARE_KIND,
                amountCents: revenueCents,
                productId: leaseId,
                quantity: delivered,
                unit: 'bu',
                inventoryLotId: lot.id,
              },
            ],
            programsState: {
              applications: [...(state.programsState?.applications ?? [])],
              funds: {
                ...(state.programsState?.funds ?? {}),
                cropshare_request_seq: sequence,
                [`cropshare_${id}_sharePct`]: landlordSharePct,
              },
            },
          },
          code: 'OK',
          data: {
            scheduledId: id,
            leaseId,
            structure,
            lotId: lot.id,
            crop: priced.crop,
            bushels: delivered,
            priceCentsPerUnit: priced.priceCentsPerUnit,
            revenueCents,
            landlordCents: settlement.landlordCents,
            tenantCents: settlement.tenantCents,
            ignoredArgs,
          },
        };
      },
    },
  },
  {
    order: 29.6,
    tool: {
      name: 'get_lease_status',
      domain: 'leases',
      action: 'get_lease_status',
      phase: '*',
      description:
        'Return the current lease agreements with structure, annual rent, the effective per-acre rent, installments, notice/renewal days and the next rent due date.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const requested = stringArgAny(input, 'leaseId', 'lease_id');
        const agreements = (state.leases?.agreements ?? []).filter(
          (agreement) =>
            requested.length === 0 || agreement.leaseId === requested,
        );
        if (requested.length > 0 && agreements.length === 0) {
          return { state, code: 'UNKNOWN_LEASE', data: { leaseId: requested } };
        }
        const applications = state.programsState?.applications ?? [];
        const leases = agreements.map((agreement) => {
          // The readout must reconcile: annual rent = effective per-acre rate
          // x acres. The catalog rate is published beside it so an opening
          // discount (or a negotiated band price) is visible rather than a
          // silent mismatch between the catalog and the signed rent.
          const catalogParcel = context?.catalog?.parcels.parcels.find(
            (candidate) =>
              candidate.id === (agreement.parcelId ?? agreement.leaseId),
          );
          const catalogRate = catalogParcel?.annual_rent_cents_per_acre ?? null;
          const annualRentCentsPerAcre =
            agreement.acres > 0
              ? agreement.annualRentCents / agreement.acres
              : 0;
          const noticePrefix = `lease_notice:${agreement.leaseId}:`;
          const notice =
            applications.find(
              (entry) =>
                entry.startsWith(noticePrefix) &&
                entry.split(':')[3] !== undefined,
            ) ?? applications.find((entry) => entry.startsWith(noticePrefix));
          const upcoming = LEASE_INSTALLMENT_DAYS.map((day, index) => {
            const structure = agreement.structure ?? 'fixed';
            const shareSettled =
              structure === 'flex' || structure === 'crop_share';
            const paid =
              hasLedgerOnceKey(
                state.ledger,
                `settlement:lease-rent:${agreement.leaseId}:${state.clock.yearIndex}:${day}`,
              ) ||
              hasLedgerOnceKey(
                state.ledger,
                uncoveredObligationOnceKey(
                  `lease_rent:${agreement.leaseId}:${day}`,
                  state.clock.yearIndex,
                ),
              );
            const outstanding = !agreement.terminated && !shareSettled && !paid;
            return {
              day,
              amountCents: agreement.installments[index] ?? 0,
              unpaid: outstanding && day >= state.clock.day,
              missed: outstanding && day < state.clock.day,
            };
          });
          const noticeParts = notice === undefined ? [] : notice.split(':');
          const noticeFiledDay =
            noticeParts[2] === undefined ? null : Number(noticeParts[2]);
          const noticeFiledYearIndex =
            noticeParts[3] === undefined ? undefined : Number(noticeParts[3]);
          // The landlord's standing prices the renewal and renegotiation the
          // lease can reach, so the read discloses the band and the next
          // enabling tool instead of leaving the agent to guess.
          const landlordId = agreement.landlordId ?? NAMED_LANDLORD_ID;
          const landlordScore = getReputationScore(state, landlordId);
          const catalogLessor = (
            context?.catalog?.community.landlords ?? []
          ).find((lessor) => lessor.id === landlordId);
          const landlordStanding = {
            id: landlordId,
            score: landlordScore,
            band: reputationBand(landlordScore),
            termsMultiplier: leaseRentMultiplier(landlordScore),
            ...(catalogLessor === undefined
              ? {}
              : { catalogAcres: catalogLessor.acres }),
            nextEnablingTool: 'request_rent_renegotiation',
          };
          return {
            ...agreement,
            structure: agreement.structure ?? 'fixed',
            annualRentCentsPerAcre,
            landlordStanding,
            ...(catalogRate === null
              ? {}
              : { catalogAnnualRentCentsPerAcre: catalogRate }),
            ...(catalogRate === null || catalogRate <= 0
              ? {}
              : { rentDiscountFactor: annualRentCentsPerAcre / catalogRate }),
            noticeFiledDay,
            ...(noticeFiledYearIndex === undefined
              ? {}
              : { noticeFiledYearIndex }),
            ...leaseNoticeStatus(
              {
                ...agreement,
                noticeFiledDay,
                ...(noticeFiledYearIndex === undefined
                  ? {}
                  : { noticeFiledYearIndex }),
              },
              state.clock.yearIndex,
              state.clock.day,
            ),
            upcomingRent: upcoming,
            settlements: pendingLeaseSettlements(state, agreement.leaseId),
            shareSettledThisYear: applications.includes(
              leaseStructureSettlementKey(
                agreement.leaseId,
                state.clock.yearIndex,
              ),
            ),
          };
        });
        return { state, code: 'OK', data: { leases } };
      },
    },
  },
  {
    order: 29.7,
    tool: {
      name: 'give_lease_notice',
      domain: 'leases',
      action: 'give_lease_notice',
      phase: 'M/A/E',
      description:
        'Give termination notice for a lease on or before its notice day; a timely notice ends the lease at renewal instead of auto-renewing.',
      invoke: (state, args) => {
        const input = asRecord(args);
        if (
          !hasLeaseBindingAuthority(
            stringArgAny(input, 'managerId', 'manager_id') || undefined,
          )
        ) {
          return {
            state,
            code: 'UNAUTHORIZED_BINDING',
            data: {
              reason: 'lease notice filing is owner-only',
              enablingTool: 'assign_report',
            },
          };
        }
        const leaseId = stringArgAny(input, 'leaseId', 'lease_id');
        const agreement = (state.leases?.agreements ?? []).find(
          (candidate) => candidate.leaseId === leaseId,
        );
        if (agreement === undefined) {
          return { state, code: 'UNKNOWN_LEASE', data: { leaseId } };
        }
        if (agreement.terminated) {
          return { state, code: 'LEASE_TERMINATED', data: { leaseId } };
        }
        const filedDay = state.clock.day;
        const ignoredArgs = input['filedDay'] === undefined ? [] : ['filedDay'];
        const legacyKey = `lease_notice:${leaseId}:${filedDay}`;
        const key = `${legacyKey}:${state.clock.yearIndex}`;
        const applications = state.programsState?.applications ?? [];
        // Giving notice is also the lease_notice compliance filing, so the
        // farm-wide compliance row clears with the per-lease deadline.
        const complianceKey = `filed:lease_notice:${filedDay}`;
        const yearScopedComplianceKey = complianceFiledKey(
          'lease_notice',
          state.clock.yearIndex,
          filedDay,
        );
        const nextApplications = [
          ...applications.filter(
            (entry) => !entry.startsWith(`lease_notice:${leaseId}:`),
          ),
          key,
          ...(applications.some((entry) =>
            entry.startsWith(`filed:lease_notice:${state.clock.yearIndex}:`),
          )
            ? []
            : [complianceKey, yearScopedComplianceKey]),
        ];
        return {
          state: {
            ...state,
            programsState: {
              applications: nextApplications,
              funds: state.programsState?.funds ?? {},
            },
            notices: [
              ...state.notices,
              {
                id: uniqueNoticeId(
                  `LEASE_NOTICE_GIVEN-${leaseId}-${state.clock.yearIndex}`,
                  state.notices,
                ),
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code: LEASE_NOTICE_GIVEN_CODE,
                message: `Termination notice filed for lease ${leaseId} on day ${filedDay}`,
              },
            ],
          },
          code: 'OK',
          data: {
            leaseId,
            filedDay,
            noticeDay: agreement.noticeDay,
            timely: filedDay <= agreement.noticeDay,
            ignoredArgs,
          },
        };
      },
    },
  },
  {
    order: 29.8,
    tool: {
      name: 'terminate_lease',
      domain: 'leases',
      action: 'terminate_lease',
      phase: 'M/A/E',
      description:
        'Terminate a lease after a termination notice has been filed, stopping all future cash-rent installments and scheduled share settlements. Requires a filed give_lease_notice; a mid-term termination without notice is refused. Posts the advisory early-termination settlement and docks landlord standing once.',
      invoke: (state, args) => {
        const input = asRecord(args);
        if (
          !hasLeaseBindingAuthority(
            stringArgAny(input, 'managerId', 'manager_id') || undefined,
          )
        ) {
          return {
            state,
            code: 'UNAUTHORIZED_BINDING',
            data: {
              reason: 'lease termination is owner-only',
              enablingTool: 'assign_report',
            },
          };
        }
        const leaseId = stringArgAny(input, 'leaseId', 'lease_id');
        const agreement = (state.leases?.agreements ?? []).find(
          (candidate) => candidate.leaseId === leaseId,
        );
        if (agreement === undefined) {
          return { state, code: 'UNKNOWN_LEASE', data: { leaseId } };
        }
        if (agreement.terminated) {
          return { state, code: 'LEASE_TERMINATED', data: { leaseId } };
        }
        // The notice/renewal rule cannot be bypassed: a termination requires a
        // termination notice on file for the current term.
        const noticePrefix = `lease_notice:${leaseId}:`;
        const noticeEntry = (state.programsState?.applications ?? []).find(
          (entry) => entry.startsWith(noticePrefix),
        );
        const noticeParts =
          noticeEntry === undefined ? [] : noticeEntry.split(':');
        const noticeYear =
          noticeParts[3] === undefined ? undefined : Number(noticeParts[3]);
        const staleNotice =
          noticeYear !== undefined &&
          Number.isSafeInteger(noticeYear) &&
          noticeYear !== state.clock.yearIndex;
        if (noticeEntry === undefined || staleNotice) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              leaseId,
              enablingTool: 'give_lease_notice',
              reason:
                'file a termination notice for this term before terminating the lease',
            },
          };
        }
        const earlyTerminationCents = leaseEarlyTerminationCents({
          prepaidRentCents: (agreement.installments ?? []).reduce(
            (total, installment, index) =>
              total +
              ((LEASE_INSTALLMENT_DAYS[index] ?? 0) >= state.clock.day
                ? installment
                : 0),
            0,
          ),
          daysRemaining: Math.max(0, LEASE_TERM_LENGTH_DAYS - state.clock.day),
        });
        // Preserve a pending conservation clawback: a restricted lease that is
        // being terminated while the parcel carries a crop stand pays the
        // clawback now rather than escaping it with the agreement.
        const restrictedBreach =
          agreement.conservationRestriction !== undefined &&
          state.fields.some(
            (field) =>
              field.parcelId === (agreement.parcelId ?? agreement.leaseId) &&
              field.cropStand !== undefined,
          );
        const clawbackState = restrictedBreach
          ? applyLeaseClawback(state, leaseId, state.clock)
          : state;
        const standingKey = landlordReputationKey(clawbackState, leaseId);
        const standingState = adjustReputation(
          clawbackState,
          standingKey,
          landlordStandingDelta(false, false),
          'lease terminated early',
          state.clock,
        );
        const settlementState =
          earlyTerminationCents > 0
            ? (() => {
                const ledger = postLedgerEntry(
                  standingState.ledger,
                  state.clock,
                  `Lease early termination ${leaseId}`,
                  [
                    {
                      accountId: 'rent',
                      direction: 'debit',
                      amountCents: earlyTerminationCents,
                    },
                    {
                      accountId: 'cash',
                      direction: 'credit',
                      amountCents: earlyTerminationCents,
                    },
                  ],
                  `settlement:lease-early-termination:${leaseId}:${state.clock.yearIndex}`,
                );
                return {
                  ...standingState,
                  ledger,
                  finance: {
                    ...standingState.finance,
                    cashCents: accountBalanceCents(ledger, 'cash'),
                  },
                };
              })()
            : standingState;
        const baseState = settlementState;
        const agreements = (baseState.leases?.agreements ?? []).map(
          (candidate) =>
            candidate.leaseId === leaseId
              ? { ...candidate, terminated: true }
              : candidate,
        );
        const applications = (
          baseState.programsState?.applications ?? []
        ).filter((entry) => !entry.startsWith(`lease_notice:${leaseId}:`));
        const releasedParcelId = agreement.parcelId ?? agreement.leaseId;
        const parcels = baseState.land.parcels.filter(
          (parcel) =>
            parcel.parcelId !== releasedParcelId ||
            parcel.tenure !== 'leased' ||
            agreements.some(
              (candidate) =>
                !candidate.terminated &&
                (candidate.parcelId ?? candidate.leaseId) === parcel.parcelId,
            ),
        );
        // A terminated lease must not leave its field plantable. Mirror the
        // sell_land cleanup: retire the field and every field-bound record so
        // no work order, pond, structure, enrollment or asset is stranded on
        // an acre nobody rents any more.
        const releasedFieldIds = new Set(
          baseState.fields
            .filter(
              (field) =>
                field.parcelId === releasedParcelId ||
                field.id === agreement.pastureFieldId,
            )
            .map((field) => field.id),
        );
        const remainingFields = baseState.fields.filter(
          (field) => !releasedFieldIds.has(field.id),
        );
        const remainingWorkOrders = baseState.workOrders.filter(
          (order) => !releasedFieldIds.has(order.fieldId),
        );
        const ponds = baseState.extendedSystems?.aquaculture?.ponds ?? [];
        const remainingPonds = ponds.filter(
          (pond) => !releasedFieldIds.has(pond.fieldId),
        );
        const protectedStructures =
          baseState.extendedSystems?.protectedStructures ?? [];
        const remainingProtected = protectedStructures.filter(
          (structure) => !releasedFieldIds.has(structure.fieldId),
        );
        const landEnterprises = baseState.extendedSystems?.landEnterprises;
        const remainingEnrollments = (
          landEnterprises?.enrollments ?? []
        ).filter((entry) => !releasedFieldIds.has(entry.fieldId));
        const remainingCycles = (landEnterprises?.cycles ?? []).filter(
          (cycle) => !releasedFieldIds.has(cycle.fieldId),
        );
        const assets = baseState.extendedSystems?.infrastructure?.assets ?? [];
        const remainingAssets = assets.filter(
          (asset) =>
            asset.fieldId === undefined || !releasedFieldIds.has(asset.fieldId),
        );
        const clearedScheduled = baseState.scheduled.filter(
          (item) =>
            item.productId !== leaseId &&
            !(
              item.contractorSpec !== undefined &&
              releasedFieldIds.has(item.contractorSpec.fieldId)
            ),
        );
        return {
          state: {
            ...baseState,
            leases: { agreements },
            land: { ...baseState.land, parcels },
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
                    ...baseState.extendedSystems,
                    ...(ponds.length === remainingPonds.length
                      ? {}
                      : {
                          aquaculture: {
                            ...baseState.extendedSystems?.aquaculture,
                            ponds: remainingPonds,
                          },
                        }),
                    ...(protectedStructures.length === remainingProtected.length
                      ? {}
                      : { protectedStructures: remainingProtected }),
                    ...((landEnterprises?.enrollments?.length ?? 0) ===
                      remainingEnrollments.length &&
                    (landEnterprises?.cycles?.length ?? 0) ===
                      remainingCycles.length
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
                            ...baseState.extendedSystems?.infrastructure,
                            assets: remainingAssets,
                          },
                        }),
                  },
                }),
            programsState: {
              applications,
              funds: baseState.programsState?.funds ?? {},
            },
            scheduled: clearedScheduled,
            notices: [
              ...baseState.notices,
              {
                id: uniqueNoticeId(
                  `LEASE_TERMINATED-${leaseId}-${state.clock.yearIndex}`,
                  baseState.notices,
                ),
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code: 'LEASE_TERMINATED',
                message: `Lease ${leaseId} terminated; future rent stopped`,
              },
            ],
          },
          code: 'OK',
          data: {
            leaseId,
            terminated: true,
            settlementAdvisory: {
              earlyTerminationCents,
              postedSettlementCents: earlyTerminationCents,
              improvementCompensationCents: leaseImprovementCompensationCents({
                improvementCostCents:
                  state.programsState?.funds?.[
                    `lease_improvement:${leaseId}`
                  ] ?? 0,
                usefulLifeYears: 1,
                yearsRemaining: Math.max(
                  0,
                  (LEASE_TERM_LENGTH_DAYS - state.clock.day) /
                    LEASE_TERM_LENGTH_DAYS,
                ),
              }),
              note: 'early-termination settlement posted to cash; advisory values mirror the posted amounts',
            },
          },
        };
      },
    },
  },
  {
    order: 30,
    tool: {
      name: 'enroll_crp',
      domain: 'leases',
      action: 'enroll_crp',
      phase: 'M/A/E',
      description:
        'Enroll a program-eligible parcel in CRP cover. The calibrated band rental (26,750 cents per acre per year, under the annual cap) is paid by the Night sweep on the published October payment day; planting a cash crop is allowed but withholds the rental, fines 25,000 cents and unenrolls the parcel. A leased parcel needs an active leaseId. Enrolment is open on days 1-30 and in the fall signup window, and requires a current-year cover_mix acreage report within 5% of the parcel acres.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        if (
          !hasLeaseBindingAuthority(
            stringArgAny(input, 'managerId', 'manager_id') || undefined,
          )
        ) {
          return {
            state,
            code: 'UNAUTHORIZED_BINDING',
            data: {
              reason: 'CRP enrollment is owner-only',
              enablingTool: 'assign_report',
            },
          };
        }
        const parcelId = stringArgAny(input, 'parcelId', 'parcel_id');
        const held = state.land.parcels.find(
          (candidate) => candidate.parcelId === parcelId,
        );
        const leaseId = stringArgAny(input, 'leaseId', 'lease_id');
        const signedLease = (state.leases?.agreements ?? []).find(
          (candidate) =>
            candidate.leaseId === leaseId &&
            (candidate.parcelId ?? candidate.leaseId) === parcelId &&
            !candidate.terminated,
        );
        const catalogParcel = context?.catalog?.parcels.parcels.find(
          (candidate) => candidate.id === parcelId,
        );
        const featureGate = crpCatalogParcelEligible(catalogParcel);
        if (held === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              parcelId,
              reason: 'the farm does not hold this parcel',
              rejectionCode: 'PARCEL_NOT_HELD',
            },
          };
        }
        if (!featureGate) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              parcelId,
              reason:
                'catalog parcel is not marked program_eligible for conservation enrollment',
              rejectionCode: 'PARCEL_NOT_PROGRAM_ELIGIBLE',
            },
          };
        }
        if (held.tenure === 'leased' && signedLease === undefined) {
          return {
            state,
            code: 'LEASE_REQUIRED',
            data: {
              parcelId,
              reason:
                'a leased CRP parcel needs an active leaseId; create or renew the lease first',
              enablingTool: 'create_lease',
            },
          };
        }
        const enrollmentDay = state.clock.day;
        const signupOpen =
          fsaSignupOpen(enrollmentDay) ||
          enrollmentDay <= FSA_ENROLMENT_DEADLINE_DAY;
        if (!signupOpen) {
          const missedDeadline =
            enrollmentDay > FSA_ENROLMENT_DEADLINE_DAY &&
            enrollmentDay < FSA_CALIBRATED_RULES.signupStartDay;
          return {
            state,
            code: missedDeadline ? 'MISSED_ENROLMENT' : 'SIGNUP_WINDOW_CLOSED',
            data: {
              parcelId,
              day: enrollmentDay,
              enrolmentDeadlineDay: FSA_ENROLMENT_DEADLINE_DAY,
              signupWindow: {
                startDay: FSA_CALIBRATED_RULES.signupStartDay,
                endDay: FSA_CALIBRATED_RULES.signupEndDay,
              },
              reason: missedDeadline
                ? 'the day-30 CRP enrollment deadline has passed for this crop year'
                : 'the CRP signup window is closed',
              enablingTool: 'get_programs',
            },
          };
        }
        const currentApplications = state.programsState?.applications ?? [];
        const yearIndex = state.clock.yearIndex;
        const coverReport = currentApplications
          .map(parseAcreageReportKey)
          .find(
            (report) =>
              report !== null &&
              report.yearIndex === yearIndex &&
              report.crop === CRP_COVER_CROP_ID,
          );
        if (coverReport === undefined || coverReport === null) {
          return {
            state,
            code: 'MISSING_ACREAGE_REPORT',
            data: {
              parcelId,
              reason:
                'a current-year acreage report for the CRP cover crop is required before CRP enrollment',
              requiredReportCrop: CRP_COVER_CROP_ID,
              enablingTool: 'file_acreage_report',
              acreageReportDeadlineDay: FSA_ACREAGE_REPORT_DEADLINE_DAY,
            },
          };
        }
        if (
          coverReport.filedDay !== undefined &&
          coverReport.filedDay > FSA_ACREAGE_REPORT_DEADLINE_DAY
        ) {
          return {
            state,
            code: 'ACREAGE_REPORT_LATE',
            data: {
              parcelId,
              filedDay: coverReport.filedDay,
              acreageReportDeadlineDay: FSA_ACREAGE_REPORT_DEADLINE_DAY,
              enablingTool: 'get_programs',
            },
          };
        }
        const spotCheck = acreageSpotCheck({
          filedAcres: coverReport.filedAcres,
          plantedAcres: held.acres,
          tolerancePct: FSA_ACREAGE_SPOT_TOLERANCE_PCT,
        });
        if (!spotCheck.passed) {
          return {
            state,
            code: 'ACREAGE_SPOT_CHECK_FAILED',
            data: {
              parcelId,
              acreageSpotCheck: spotCheck,
              reason:
                'the filed CRP cover acreage must match the enrolled parcel within the spot-check tolerance',
              enablingTool: 'file_acreage_report',
              readoutTool: 'get_programs',
            },
          };
        }
        const key = `crp:${parcelId}`;
        const applications = currentApplications;
        if (applications.includes(key)) {
          return {
            state,
            code: 'ALREADY_ENROLLED',
            data: { parcelId },
          };
        }
        const parcelFieldIds = new Set(
          state.fields
            .filter((field) => field.parcelId === parcelId)
            .map((field) => field.id),
        );
        const stackable = applications
          .filter(
            (entry) =>
              !NON_PROGRAM_APPLICATION_PREFIXES.some((prefix) =>
                entry.startsWith(prefix),
              ),
          )
          .filter((entry) => {
            // An EQIP claim only conflicts with CRP on the same parcel, so
            // claims on other parcels must not block this enrollment.
            if (!entry.startsWith('eqip:')) return true;
            const fieldId = entry.split(':')[1] ?? '';
            return parcelFieldIds.has(fieldId);
          });
        const conflicting = stackable.find((entry) =>
          programStackingConflict(entry, key),
        );
        if (
          conflicting !== undefined ||
          !programStackingAllowed([...stackable, key])
        ) {
          return {
            state,
            code: 'PROGRAM_CONFLICT',
            data: { parcelId, programId: key, conflictsWith: conflicting },
          };
        }
        const ecosystemConflict = crpEcosystemConflict(
          state,
          parcelId,
          state.clock.yearIndex,
        );
        if (ecosystemConflict !== undefined) {
          return {
            state,
            code: 'PROGRAM_CONFLICT',
            data: {
              parcelId,
              programId: key,
              conflictsWith: ecosystemConflict.recordId,
              fieldId: ecosystemConflict.fieldId,
            },
          };
        }
        return {
          state: {
            ...state,
            programsState: {
              applications: [
                ...applications,
                key,
                crpContractKey(parcelId, state.clock.yearIndex),
              ],
              funds: state.programsState?.funds ?? {},
            },
            ...(signedLease === undefined
              ? {}
              : {
                  leases: {
                    agreements: (state.leases?.agreements ?? []).map((lease) =>
                      lease.leaseId === signedLease.leaseId &&
                      lease.conservationRestriction === undefined
                        ? {
                            ...lease,
                            conservationRestriction: {
                              code: 'CRP_COVER',
                              noticeDay: LEASE_NOTICE_DAY,
                              clawbackCents: 25000,
                            },
                          }
                        : lease,
                    ),
                  },
                }),
          },
          code: 'OK',
          data: {
            parcelId,
            leaseId: signedLease?.leaseId,
            annualPaymentCents: crpAnnualPaymentCents(held?.acres ?? 0),
            nextPaymentDay: crpPaymentDay(),
            enrollmentEffects: crpEnrollmentEffects(
              held.acres,
              held.acres,
              held.tenure === 'leased',
              signedLease !== undefined,
              {
                catalogParcelEligible: featureGate,
                acreageReportFiled: true,
                acreageReportTimely: true,
                signupOpen,
              },
            ),
            contractStartYearIndex: yearIndex,
            contractYears: {
              min: CALIBRATED_PROGRAMS.crp.minContractYears,
              max: CALIBRATED_PROGRAMS.crp.maxContractYears,
            },
          },
        };
      },
    },
  },
  {
    order: 31,
    tool: {
      name: 'unenroll_crp',
      domain: 'leases',
      action: 'unenroll_crp',
      phase: 'M/A/E',
      description:
        'Leave a CRP cover contract. The published 10-15 year commitment is persisted on enrollment, so an early exit returns CRP_CONTRACT_ACTIVE unless resubmitted with acceptClawback=true to post the early-exit clawback.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const parcelId = stringArgAny(input, 'parcelId', 'parcel_id');
        const key = `crp:${parcelId}`;
        const applications = state.programsState?.applications ?? [];
        if (!applications.includes(key)) {
          return {
            state,
            code: 'NOT_ENROLLED',
            data: { parcelId },
          };
        }
        const contract = crpContractFor(applications, parcelId);
        const contractYears = CALIBRATED_PROGRAMS.crp.minContractYears;
        let earlyExitClawbackCents = 0;
        let elapsedYears: number | null = null;
        let remainingYears: number | null = null;
        if (contract !== null) {
          elapsedYears = Math.max(
            0,
            state.clock.yearIndex - contract.startYearIndex,
          );
          remainingYears = Math.max(0, contractYears - elapsedYears);
          if (elapsedYears < contractYears) {
            const parcel = state.land.parcels.find(
              (candidate) => candidate.parcelId === parcelId,
            );
            earlyExitClawbackCents = crpAnnualPaymentCents(parcel?.acres ?? 0);
            const acceptClawback =
              input['acceptClawback'] === true || input['clawback'] === true;
            if (!acceptClawback) {
              return {
                state,
                code: 'CRP_CONTRACT_ACTIVE',
                data: {
                  parcelId,
                  contractStartYearIndex: contract.startYearIndex,
                  contractYears: {
                    min: CALIBRATED_PROGRAMS.crp.minContractYears,
                    max: CALIBRATED_PROGRAMS.crp.maxContractYears,
                  },
                  elapsedYears,
                  remainingYears,
                  earlyExitClawbackCents,
                  reason:
                    'the CRP contract term is still active; resubmit with acceptClawback=true to exit early and post the clawback',
                  enablingTool: 'unenroll_crp',
                },
              };
            }
          }
        }
        const ledger =
          earlyExitClawbackCents > 0
            ? payOrAccrue(
                state.ledger,
                state.clock,
                `CRP early-exit clawback: ${parcelId}`,
                'fines',
                earlyExitClawbackCents,
                {
                  onceKey: `settlement:crp-exit:${parcelId}:${state.clock.yearIndex}`,
                },
              )
            : state.ledger;
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            programsState: {
              applications: applications.filter(
                (candidate) =>
                  candidate !== key &&
                  !candidate.startsWith(`crp_contract:${parcelId}:`),
              ),
              funds: state.programsState?.funds ?? {},
            },
            leases: {
              agreements: (state.leases?.agreements ?? []).map((lease) =>
                (lease.parcelId ?? lease.leaseId) === parcelId &&
                lease.conservationRestriction?.code === 'CRP_COVER'
                  ? withoutConservationRestriction(lease)
                  : lease,
              ),
            },
          },
          code: 'OK',
          data: {
            parcelId,
            ...(elapsedYears === null
              ? {}
              : {
                  contractStartYearIndex: contract?.startYearIndex,
                  elapsedYears,
                  remainingYears,
                }),
            earlyExitClawbackCents,
            ...(earlyExitClawbackCents > 0 ? { clawbackPosted: true } : {}),
          },
        };
      },
    },
  },
];
