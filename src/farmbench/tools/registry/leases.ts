/** Defines agent tools for leasing and managing farm land agreements. */

import { errorMessage } from '../../core/errors.ts';
import { nextFieldId, uniqueId, uniqueNoticeId } from '../../core/ids.ts';
import {
  CALIBRATED_LENDERS,
  crpAnnualPaymentCents,
  crpPaymentDay,
  STORY_COUNTY_LAND,
} from '../../engine/calibrated-finance.ts';
import { clockAtTick } from '../../engine/clock.ts';
import { CREDIT_PRODUCT_TERM_DAYS } from '../../engine/credit.ts';
import { standingCropOnField } from '../../engine/crop-zone-commit.ts';
import { validatePastureAssignment } from '../../engine/housing.ts';
import { PASTURE_FORAGE_CEILING_KG_HA } from '../../engine/housing-grazing.ts';
import {
  CROP_SHARE_KIND,
  clampAnimalUnitMonths,
  clampGrazingRatePerAumCents,
  clampLeaseRentPerAcreCents,
  commodityCycleIndex,
  createLeaseAgreement,
  cropShareLotPriceCents,
  GRAZING_ACRES_PER_AUM,
  LEASE_INSTALLMENT_DAYS,
  LEASE_NOTICE_DAY,
  LEASE_TERM_LENGTH_DAYS,
  type LeaseAgreement,
  type LeaseStructure,
  leaseAuctionReserveCentsPerAcre,
  leaseEarlyTerminationCents,
  leaseIdentityConflict,
  leaseImprovementCompensationCents,
  leaseStructureSettlement,
  nextLeaseSequenceId,
  pendingLeaseSettlements,
  remainingContractedLeaseRentCents,
} from '../../engine/lease-engine.ts';
import { NAMED_LANDLORD_ID } from '../../engine/lease-shared.ts';
import {
  cropShareSettlementCents,
  leaseNoticeRequiredDay,
  missedNoticeRecurrenceDay,
} from '../../engine/leases.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  landMortgageLoanId,
  landMortgageLoans,
  lienSaleGuard,
} from '../../engine/lender.ts';
import { cropShareReservedQuantity } from '../../engine/market-sale-paths.ts';
import {
  negotiationAcceptedOffer,
  negotiationAgreedPriceCents,
  reopenNegotiationSession,
} from '../../engine/negotiation.ts';
import {
  grazingLeaseCents,
  PARCEL_MAX_LTV_PCT,
  parcelCapitalGainCents,
  parcelCapitalGainSignedCents,
  parcelClosingCostsCents,
  parcelCostBasisCents,
  parcelMinimumDownPaymentCents,
  parcelSaleNetCashCents,
  parcelSaleQuoteCents,
  revaluedLandQuoteCents,
} from '../../engine/parcel-transfers.ts';
import {
  crpEnrollmentEffects,
  FSA_ACREAGE_REPORT_DEADLINE_DAY,
  parseAcreageReportKey,
  programStackingAllowed,
  programStackingConflict,
} from '../../engine/programs.ts';
import { createSoil, type SoilTexture } from '../../engine/soil.ts';
import { buildFieldGridRef } from '../../engine/spatial/field-grid-ref.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { landBasisKey, recordPurchaseBasis } from '../../engine/tax.ts';
import {
  asRecord,
  hasLeaseBindingAuthority,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
  type ToolInvocationContext,
} from '../registry-types.ts';

/** Provisional CRP rental payment (cents/acre/year). */
export const CRP_PAYMENT_CENTS_PER_ACRE = 15000;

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
] as const;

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
 * Buyout quote for the one `starting_lease` parcel: the lowest published
 * per-acre sale price in the catalog (the engine quote adds closing costs); a
 * parcel with no sale listings anywhere cannot be bought out.
 */
function startingLeaseBuyoutPricePerAcreCents(
  parcels: readonly {
    readonly purchase_price_cents_per_acre: number | null;
  }[],
): number | null {
  const prices = parcels.flatMap((parcel) =>
    parcel.purchase_price_cents_per_acre === null
      ? []
      : [parcel.purchase_price_cents_per_acre],
  );
  return prices.length === 0 ? null : Math.min(...prices);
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
  return {
    noticeRequiredDay,
    noticeRecurrenceDay,
    noticeRecurrenceYearIndex,
    noticeMissed:
      !noticeForCurrentTerm ||
      agreement.noticeFiledDay === null ||
      agreement.noticeFiledDay === undefined ||
      agreement.noticeFiledDay > noticeRequiredDay,
  };
}

type ZoneWithStand = {
  readonly id: string;
  readonly cropStand?: {
    readonly cropId: string;
    readonly stage: string;
    readonly valuation?: { readonly kind?: string };
  };
};

/**
 * Single land-sale crop gate. Delegates stand detection to
 * `standingCropOnField`, so a whole-field stand and every management-zone
 * stand are refused with the same `CROP_STAND_BLOCKS_SALE` payload. A failed or
 * perennial stand is not a growing annual crop and does not block the sale.
 */
function standBlocksLandSale(field: FarmState['fields'][number]):
  | {
      readonly fieldId: string;
      readonly zoneId?: string;
      readonly cropId?: string;
      readonly stage?: string;
      readonly kind?: string;
      readonly zoneIds: readonly string[];
    }
  | undefined {
  const standing = standingCropOnField(field);
  if (!standing.wholeField && standing.zoneIds.length === 0) return undefined;
  if (standing.wholeField && field.cropStand !== undefined) {
    const stand = field.cropStand;
    if (stand.stage !== 'failed' && stand.valuation?.kind !== 'perennial') {
      return {
        fieldId: field.id,
        ...(stand.cropId.length > 0 ? { cropId: stand.cropId } : {}),
        stage: stand.stage,
        ...(stand.valuation?.kind === undefined
          ? {}
          : { kind: stand.valuation.kind }),
        zoneIds: standing.zoneIds,
      };
    }
  }
  const zones = (field.zones as readonly ZoneWithStand[] | undefined) ?? [];
  const zone = zones.find((candidate) =>
    standing.zoneIds.includes(candidate.id),
  );
  const stand = zone?.cropStand;
  return {
    fieldId: field.id,
    ...(zone === undefined ? {} : { zoneId: zone.id }),
    ...(stand !== undefined && stand.cropId.length > 0
      ? { cropId: stand.cropId }
      : {}),
    ...(stand?.stage === undefined ? {} : { stage: stand.stage }),
    ...(stand?.valuation?.kind === undefined
      ? {}
      : { kind: stand.valuation.kind }),
    zoneIds: standing.zoneIds,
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
  const paid = LEASE_INSTALLMENT_DAYS.map((day) => day < state.clock.day) as [
    boolean,
    boolean,
  ];
  let outstandingRentCents = 0;
  for (const lease of activeLeases) {
    const structure = lease.structure ?? 'fixed';
    if (structure === 'flex' || structure === 'crop_share') {
      outstandingRentCents += pendingLeaseSettlements(
        state,
        lease.leaseId,
      ).reduce((total, pending) => {
        const quoted = pending.quotedLandlordCents;
        return (
          total +
          (typeof quoted === 'number' && Number.isFinite(quoted) && quoted > 0
            ? quoted
            : lease.annualRentCents)
        );
      }, 0);
    } else {
      outstandingRentCents += remainingContractedLeaseRentCents(
        lease,
        state.clock.day,
        paid,
        LEASE_INSTALLMENT_DAYS,
      );
    }
  }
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
        'Lease a catalog parcel for cash rent. Requires parcelId; materializes a leased parcel and a plantable field. Rent defaults to the Story County cash-rent band when no rate is supplied.',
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
        if (state.land.parcels.some((held) => held.parcelId === parcel.id)) {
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
        const annualRentCentsPerAcre = catalogLeaseRentPerAcreCents(
          state,
          parcel,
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
        });
        const fieldId = nextFieldId(state);
        const sideM = Math.max(10, Math.round(Math.sqrt(acres * 4046.8564224)));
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
                  acres,
                  soilClass: parcel.soil_class,
                  tenure: 'leased' as const,
                  annualRentCents: lease.annualRentCents,
                },
              ],
            },
            fields: [
              ...state.fields,
              {
                id: fieldId,
                parcelId: parcel.id,
                acres,
                widthM: sideM,
                lengthM: sideM,
                soilClass: parcel.soil_class,
                trafficable: true,
                gddAccrued: 0,
                soil: createSoil(soilTextureForParcel(parcel)),
                gridRef: buildFieldGridRef({
                  fieldId,
                  widthM: sideM,
                  lengthM: sideM,
                }),
              },
            ],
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
        'Bind an accepted lease negotiation to a real catalog parcel: creates a lease whose rent is the session agreed price bounded by the published band, records the session id and named lessor, and marks the session settled. A caller parcelId cannot override the session subject.',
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
        const landlordId = namedLandlords.some(
          (candidate) => candidate.id === session.counterpartyId,
        )
          ? session.counterpartyId
          : (namedLandlords[0]?.id ?? NAMED_LANDLORD_ID);
        const annualRentCentsPerAcre =
          clampLeaseRentPerAcreCents(agreedPriceCents);
        const agreements = state.leases?.agreements ?? [];
        const leaseId =
          stringArg(input, 'leaseId') ||
          nextLeaseSequenceId(agreements, 'LEASE');
        const conflict = leaseIdentityConflict(agreements, {
          leaseId,
          parcelId: parcel.id,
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
          structure: 'fixed',
          parcelId: parcel.id,
          landlordId,
          sessionId,
          source: 'negotiated',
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
              {
                id: fieldId,
                parcelId: parcel.id,
                acres: parcel.acres,
                widthM: sideM,
                lengthM: sideM,
                soilClass: parcel.soil_class,
                trafficable: true,
                gddAccrued: 0,
                soil: createSoil(soilTextureForParcel(parcel)),
                gridRef: buildFieldGridRef({
                  fieldId,
                  widthM: sideM,
                  lengthM: sideM,
                }),
              },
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
          data: { ...lease, fieldId, sessionId, agreedPriceCents },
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
          (isBuyout
            ? startingLeaseBuyoutPricePerAcreCents(
                context?.catalog?.parcels.parcels ?? [],
              )
            : null);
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
        const withBasis = recordPurchaseBasis(
          state,
          landBasisKey(parcel.id),
          totalCents,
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
                  {
                    id: fieldId,
                    parcelId: parcel.id,
                    acres,
                    widthM: sideM,
                    lengthM: sideM,
                    soilClass: parcel.soil_class,
                    trafficable: true,
                    gddAccrued: 0,
                    soil: createSoil(soilTextureForParcel(parcel)),
                    gridRef: buildFieldGridRef({
                      fieldId,
                      widthM: sideM,
                      lengthM: sideM,
                    }),
                  },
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
            quoteSource: isBuyout
              ? 'catalog_minimum_published_price'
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
        'Sell an owned parcel at the engine-quoted market price net of sale closing costs; the capital gain against the recorded basis is posted to other_income. Caller-supplied salePriceCents/costBasisCents are ignored. Blocked while a whole-field or zoned growing crop stand occupies the parcel, and while a work order or installed machine is bound to it. Outstanding lease rent is settled in the sale posting; leases, scheduled rent, ponds, protected structures, land enrollments and field-bound infrastructure assets are retired with the fields.',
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
        const blockingField = state.fields
          .filter((field) => field.parcelId === parcelId)
          .map((field) => ({ field, blocked: standBlocksLandSale(field) }))
          .find((candidate) => candidate.blocked !== undefined);
        if (
          blockingField !== undefined &&
          blockingField.blocked !== undefined
        ) {
          const blocked = blockingField.blocked;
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
        const clearedStands = state.fields
          .filter(
            (field) =>
              field.parcelId === parcelId && field.cropStand !== undefined,
          )
          .map((field) => ({
            fieldId: field.id,
            stage: field.cropStand?.stage,
            kind: field.cropStand?.valuation?.kind,
          }));
        const catalogParcel = context?.catalog?.parcels.parcels.find(
          (candidate) => candidate.id === parcelId,
        );
        const pricingInput = {
          marketValueCents: held.marketValueCents,
          purchasePriceCentsPerAcre:
            catalogParcel?.purchase_price_cents_per_acre,
          acres: held.acres,
        };
        const bookQuoteCents = parcelSaleQuoteCents(pricingInput);
        const salePriceCents = revaluedLandQuoteCents({
          bookMarketValueCents: bookQuoteCents,
          acres: held.acres,
          yearIndex: state.clock.yearIndex,
        });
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
        const costBasisCents = parcelCostBasisCents(pricingInput);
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
        const capitalGainCents = parcelCapitalGainCents(
          salePriceCents,
          costBasisCents,
        );
        const capitalLossCents = Math.max(0, costBasisCents - salePriceCents);
        const saleGainLossCents = parcelCapitalGainSignedCents(
          salePriceCents,
          costBasisCents,
        );
        const closingCostsCents = parcelClosingCostsCents(salePriceCents);
        const netCashCents = parcelSaleNetCashCents(salePriceCents);
        const bookBasisCents = costBasisCents;
        const mortgageLoans = landMortgageLoans(state, parcelId);
        const mortgagePayoffCents = mortgageLoans.reduce(
          (total, loan) => total + loan.balanceCents,
          0,
        );
        const paidLoanIds = new Set(mortgageLoans.map((loan) => loan.id));
        const cashProceedsCents = netCashCents - mortgagePayoffCents;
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
            costBasisCents,
            capitalGainCents,
            capitalLossCents,
            saleGainLossCents,
            closingCostsCents,
            netCashCents,
            mortgagePayoffCents,
            cashProceedsCents,
            termLoanIds: mortgageLoans.map((loan) => loan.id),
            bookQuoteCents,
            revaluationApplied: salePriceCents > bookQuoteCents,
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
      invoke: (state, args) => {
        const input = asRecord(args);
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
        let quotedAcres =
          typeof rawAcres === 'number' && rawAcres > 0
            ? rawAcres
            : (boundField?.acres ??
              (perAum && typeof rawAum === 'number'
                ? Math.round(rawAum * GRAZING_ACRES_PER_AUM * 100) / 100
                : 0));
        let boundedAum: number | undefined;
        if (perAum && typeof rawAum === 'number') {
          try {
            boundedAum = clampAnimalUnitMonths(
              rawAum,
              boundField?.acres ?? quotedAcres,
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
            Math.round(boundedAum * GRAZING_ACRES_PER_AUM * 100) / 100,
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
              },
            };
          }
        }
        const leaseId =
          stringArg(input, 'leaseId') ||
          nextLeaseSequenceId(agreements, 'PASTURE');
        const parcelId =
          boundField?.parcelId ??
          stringArgAny(input, 'parcelId', 'parcel_id') ??
          `GRAZING-${leaseId}`;
        const fieldId = boundField?.id ?? nextFieldId(state);
        const conflict = leaseIdentityConflict(agreements, {
          leaseId,
          parcelId,
          pastureFieldId: fieldId,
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
              }
            : {}),
          pastureFieldId: fieldId,
          source: 'negotiated',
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
        const materialized =
          boundField === undefined
            ? [
                ...fields,
                {
                  id: fieldId,
                  parcelId,
                  acres,
                  widthM: sideM,
                  lengthM: sideM,
                  soilClass: 'loam',
                  trafficable: true,
                  gddAccrued: 0,
                  soil: createSoil('loam' as SoilTexture),
                  pastureAcres: acres,
                  forageKgHa: Math.min(PASTURE_FORAGE_CEILING_KG_HA, 1500),
                  gridRef: buildFieldGridRef({
                    fieldId,
                    widthM: sideM,
                    lengthM: sideM,
                  }),
                },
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
          'bushels',
          'priceCentsPerUnit',
          'price',
          'landlordSharePct',
          'inputCostCents',
        ].filter((name) => Object.hasOwn(input, name));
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
                applications: [...(state.programsState?.applications ?? [])],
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
        const delivered = numberArg(input, 'quantity', 0);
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
        'Return the current lease agreements with structure, annual rent, installments, notice/renewal days and the next rent due date.',
      invoke: (state, args) => {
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
          const noticePrefix = `lease_notice:${agreement.leaseId}:`;
          const notice =
            applications.find(
              (entry) =>
                entry.startsWith(noticePrefix) &&
                entry.split(':')[3] !== undefined,
            ) ?? applications.find((entry) => entry.startsWith(noticePrefix));
          const upcoming = LEASE_INSTALLMENT_DAYS.map((day, index) => ({
            day,
            amountCents: agreement.installments[index] ?? 0,
            unpaid:
              !agreement.terminated &&
              (agreement.structure ?? 'fixed') !== 'flex' &&
              (agreement.structure ?? 'fixed') !== 'crop_share' &&
              day >= state.clock.day,
          }));
          const noticeParts = notice === undefined ? [] : notice.split(':');
          const noticeFiledDay =
            noticeParts[2] === undefined ? null : Number(noticeParts[2]);
          const noticeFiledYearIndex =
            noticeParts[3] === undefined ? undefined : Number(noticeParts[3]);
          return {
            ...agreement,
            structure: agreement.structure ?? 'fixed',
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
            ),
            upcomingRent: upcoming,
            settlements: pendingLeaseSettlements(state, agreement.leaseId),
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
        const nextApplications = [
          ...applications.filter(
            (entry) => !entry.startsWith(`lease_notice:${leaseId}:`),
          ),
          key,
          legacyKey,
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
        'Terminate a lease immediately, stopping all future cash-rent installments and scheduled share settlements.',
      invoke: (state, args) => {
        const input = asRecord(args);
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
        const agreements = (state.leases?.agreements ?? []).map((candidate) =>
          candidate.leaseId === leaseId
            ? { ...candidate, terminated: true }
            : candidate,
        );
        const applications = (state.programsState?.applications ?? []).filter(
          (entry) => !entry.startsWith(`lease_notice:${leaseId}:`),
        );
        return {
          state: {
            ...state,
            leases: { agreements },
            programsState: {
              applications,
              funds: state.programsState?.funds ?? {},
            },
            scheduled: state.scheduled.filter(
              (item) => item.productId !== leaseId,
            ),
            notices: [
              ...state.notices,
              {
                id: uniqueNoticeId(
                  `LEASE_TERMINATED-${leaseId}-${state.clock.yearIndex}`,
                  state.notices,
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
              earlyTerminationCents: leaseEarlyTerminationCents({
                prepaidRentCents: (agreement.installments ?? []).reduce(
                  (total, installment, index) =>
                    total +
                    ((LEASE_INSTALLMENT_DAYS[index] ?? 0) >= state.clock.day
                      ? installment
                      : 0),
                  0,
                ),
                daysRemaining: Math.max(
                  0,
                  LEASE_TERM_LENGTH_DAYS - state.clock.day,
                ),
              }),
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
              note: 'published advisory settlement values; no cash posts until an enabling tool settles the notice',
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
        'Enroll a parcel in CRP cover; pays a provisional annual rental and blocks cash-crop planting while enrolled. A leased parcel needs an active leaseId.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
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
        const featureGate =
          catalogParcel !== undefined &&
          catalogParcel.features.includes('program_eligible');
        const eligible =
          featureGate &&
          held !== undefined &&
          (held.tenure === 'owned' ||
            (held.tenure === 'leased' && signedLease !== undefined));
        if (!eligible) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              parcelId,
              reason: !featureGate
                ? 'catalog parcel is not marked program_eligible for conservation enrollment'
                : 'CRP enrollment requires an owned parcel or a leased parcel with an active leaseId',
              ...(!featureGate
                ? { rejectionCode: 'PARCEL_NOT_PROGRAM_ELIGIBLE' }
                : {}),
            },
          };
        }
        const currentApplications = state.programsState?.applications ?? [];
        const timelyAcreageReport = currentApplications.some((entry) => {
          const report = parseAcreageReportKey(entry);
          return (
            report !== null &&
            report.yearIndex === state.clock.yearIndex &&
            (report.filedDay === undefined ||
              report.filedDay <= FSA_ACREAGE_REPORT_DEADLINE_DAY)
          );
        });
        if (!timelyAcreageReport) {
          return {
            state,
            code: 'MISSING_ACREAGE_REPORT',
            data: {
              parcelId,
              reason:
                'a timely acreage report for the crop year is required before CRP enrollment',
              enablingTool: 'file_acreage_report',
              acreageReportDeadlineDay: FSA_ACREAGE_REPORT_DEADLINE_DAY,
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
        const stackable = applications.filter(
          (entry) =>
            !NON_PROGRAM_APPLICATION_PREFIXES.some((prefix) =>
              entry.startsWith(prefix),
            ),
        );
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
        return {
          state: {
            ...state,
            programsState: {
              applications: [...applications, key],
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
              held?.acres ?? 0,
              held?.acres ?? 0,
              held?.tenure === 'leased',
              signedLease !== undefined,
            ),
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
      description: 'Remove a parcel from CRP cover enrollment.',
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
        return {
          state: {
            ...state,
            programsState: {
              applications: applications.filter(
                (candidate) => candidate !== key,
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
          data: { parcelId },
        };
      },
    },
  },
];
