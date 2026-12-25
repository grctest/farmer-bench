/** Hire-contractor tool entry, split from the machinery registry barrel. */

import { uniqueNoticeId } from '../../../core/ids.ts';
import { contractorRate } from '../../../engine/commercial-helpers.ts';
import { npcContractorSharePct } from '../../../engine/competitor-arena.ts';
import {
  BASE_RATE_CENTS,
  bookContractor,
  CONTRACTOR_CANCELLATION_PCT,
  type ContractorService,
  cancellationPenaltyFromCostCents,
  contractorAdjustedRemainingPct,
  contractorAvailableCrewDays,
  contractorServiceEnablingTool,
  contractorWeekQuote,
  nextWeekWithCapacityFor,
} from '../../../engine/contractor-capacity.ts';
import { contractorTileInstallEffect } from '../../../engine/coop-system.ts';
import { applyCropWorkOrderCompletion } from '../../../engine/crop-completion.ts';
import { recordedHaulDistanceKmBasis } from '../../../engine/crop-haul.ts';
import {
  applyFieldOperationCompletion,
  applySprayWorkOrder,
} from '../../../engine/crop-operations.ts';
import { sprayPPEStocked } from '../../../engine/labour-compliance.ts';
import { externalLaborAllowed } from '../../../engine/labour-management.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../engine/ledger.ts';
import { headerCoversCrop } from '../../../engine/machinery.ts';
import { protectedSeasonExtensionDays } from '../../../engine/protected-cultivation.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  getCounterpartyReputation,
} from '../../../engine/reputation.ts';
import {
  allocateWorkOrderId,
  type WorkOrderEffectData,
} from '../../../engine/scheduler/work-orders.ts';
import {
  isTrafficable,
  soilTrafficabilityReason,
} from '../../../engine/soil.ts';
import { FOUNDATION_BOUNDS } from '../../../engine/state/foundation-seams.ts';
import type { FarmState } from '../../../engine/state/types.ts';
import {
  tillageConflictReason,
  tillageSystemForbids,
} from '../../../engine/tillage-policy.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../../registry-types.ts';
import { harvestGateOutcome } from '../../harvest-gates.ts';
import { workWindowBlock } from '../../work-window-gates.ts';
import { reservedInventoryQuantity } from '../../registry-work-orders.ts';
import {
  applicatorCertifiedFor,
  applySprayLabelChecks,
  checkStandardSprayBlocks,
} from '../../work-order-label-checks.ts';
import { sprayLegalContextWithBuffer } from '../../work-order-planning.ts';

/**
 * Services whose hire records cost and crew-days only.
 * Purpose: flags bookings and responses that move no grain and need a separate
 * delivery tool. Owner: tools/registry/machinery.ts. Sync: keep in step with
 * the recorded-only branch of engine/coop-system.ts contractor booking effects.
 */
const RECORDED_ONLY_CONTRACTOR_SERVICES: ReadonlySet<string> = new Set([
  'baling',
  'hauling',
  'trucking',
]);

/**
 * Attaches an actionable refusal notice so contractor rejections surface in
 * compact observation. Purpose: an agent refused for a missing enabling tool
 * or an exhausted week sees the next call to make. Owner: machinery tool
 * registry. Sync: codes mirror `NOTICE_TOOL_BY_CODE` in observe-alerts.ts.
 */
function withContractorRefusalNotice(
  state: FarmState,
  code: string,
  message: string,
  enablingTool?: string,
): FarmState {
  const id = uniqueNoticeId(
    `NOTICE-CONTRACTOR-REFUSAL-${state.clock.yearIndex}-${state.clock.day}`,
    state.notices,
  );
  return {
    ...state,
    notices: [
      ...state.notices,
      {
        id,
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        code,
        ...(enablingTool === undefined ? {} : { enablingTool }),
        message,
      },
    ],
  };
}

/**
 * Crew-days booked on this farm for one contractor service week: an agent's own
 * prior bookings must not double-count against the seasonal pool. The crop year
 * comes from `dueYearIndex`, so a later-year booking cannot suppress this year's
 * capacity; settlement removes consumed items, so no consumed flag is read.
 */
export function bookedCrewDaysForWeek(
  state: FarmState,
  service: string,
  weekIndex: number,
  yearIndex: number = state.clock.yearIndex,
): number {
  const scheduledDays = state.scheduled
    .filter(
      (item) =>
        item.kind === 'contractor_booking' &&
        item.productId === service &&
        (item.dueYearIndex ?? state.clock.yearIndex) === yearIndex,
    )
    .reduce((total, item) => {
      const spec = item.contractorSpec as
        | { readonly startDay?: number; readonly endDay?: number }
        | undefined;
      const startDay = spec?.startDay ?? item.dueDay ?? 1;
      const endDay = spec?.endDay ?? startDay;
      const firstWeek = Math.floor((startDay - 1) / 7);
      const lastWeek = Math.floor((endDay - 1) / 7);
      if (weekIndex < firstWeek || weekIndex > lastWeek) return total;
      const weekCount = lastWeek - firstWeek + 1;
      const quantity = Math.max(0, item.quantity ?? 0);
      const perWeek = Math.floor(quantity / weekCount);
      const remainder = quantity % weekCount;
      return total + perWeek + (weekIndex - firstWeek < remainder ? 1 : 0);
    }, 0);
  // Immediate hires and accepted custom jobs consume the same physical crew
  // pool but complete without a scheduled booking row. They persist a crew-day
  // marker so a second quote in the same week sees the reduced pool.
  const markerDays = (prefix: string): number => {
    const value =
      state.programsState?.funds?.[
        `${prefix}:${yearIndex}:${weekIndex}:${service}`
      ] ?? 0;
    return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
  };
  return (
    scheduledDays +
    markerDays('hire_contractor_crew') +
    markerDays('custom_job_crew')
  );
}

// @lat: [[scheduler#Work scheduling#Contractor service contracts]]
/** Agent-specific contractor capacity context derived from state. */
export function contractorContext(
  state: FarmState,
  service: string,
  weekIndex: number,
  yearIndex: number = state.clock.yearIndex,
): {
  bookedCrewDays: number;
  contractorScore: number;
  npcBookedSharePct: number;
} {
  return {
    bookedCrewDays: bookedCrewDaysForWeek(state, service, weekIndex, yearIndex),
    contractorScore: getCounterpartyReputation(state, 'contractor').score,
    npcBookedSharePct: npcContractorSharePct(
      state.competitors,
      state.contractorCapacityPct ?? 100,
    ),
  };
}

function tilingRatePerAcre(
  state: FarmState,
  seed: string,
  weekIndex: number,
  yearIndex: number,
): number {
  const quote = contractorWeekQuote(seed, 'tiling', weekIndex, yearIndex);
  const remaining = Math.max(
    1,
    contractorAdjustedRemainingPct(
      quote,
      contractorContext(state, 'tiling', weekIndex),
    ),
  );
  return contractorRate(BASE_RATE_CENTS.tiling, remaining);
}

function nextAvailableWeekForService(
  state: FarmState,
  seed: string,
  service: string,
  fromWeek: number,
  crewDays: number,
  yearIndex: number,
): number | null {
  for (let offset = 0; offset < 8; offset += 1) {
    const week = fromWeek + offset;
    const quote = contractorWeekQuote(
      seed,
      service as ContractorService,
      week,
      yearIndex,
    );
    if (
      contractorAvailableCrewDays(
        quote,
        contractorContext(state, service, week),
      ) >= crewDays
    ) {
      return week;
    }
  }
  return null;
}

export const hireContractorToolEntry: OrderedToolDefinition = {
  order: 72,
  tool: {
    name: 'hire_contractor',
    domain: 'machinery',
    action: 'hire_contractor',
    phase: 'M/A/E',
    available: externalLaborAllowed,
    description:
      'Book regional contractor capacity (combine_harvest/spraying/hauling/tiling/baling/trucking/till/plant/drill) for a field; rates are cents per acre (rateCentsPerAcre quotes and charges the same cents/acre unit). Capacity is checked against the contractor market and work is recorded as a completed contractor hire with real field effect for harvest/spray/till/tiling (tiling installs the tile system; the recorded order is a completed hire, not a tillage pass); an immediate spraying pass needs productId and a positive rateLPerAcre (the shared spray settlement consumes that product from inventory), otherwise it is rejected with enablingTool spray_field. Booked (startDay/bookOnly) spraying locks crew capacity only and writes no crop effect until spray_field is called. plant/drill immediate use is rejected — book a future window and call plant_field with the returned booking id and seed. `baling`, `hauling` and `trucking` are recorded-only: they book crew-days, debit one locked cost (one distance basis per booking, never one per truck) and move no grain; call the gated manage_forage/schedule_delivery/haul_load tools to do the work. A service is required; a bare acres/rate call is rejected. Pass startDay (or bookOnly) to lock a future window with written spec terms (boundary, grade, dates, rate) under the documented 25% cancellation term instead of immediate use.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const service =
        stringArg(input, 'service') || stringArg(input, 'operation');
      const fieldId =
        stringArg(input, 'fieldId') || stringArg(input, 'field_id');
      // A bare acres/rate call cannot post an expense: every charge must
      // resolve a real field, a published service and a capacity-checked
      // state-derived quote. Keep this refusal ahead of the field checks.
      if (service.length === 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'service',
            reason:
              'service is required; use hire_contractor with service:trucking',
          },
        };
      }
      const validServices = [
        'combine_harvest',
        'spraying',
        'hauling',
        'tiling',
        'baling',
        'trucking',
        'till',
        'plant',
        'drill',
      ];
      if (!validServices.includes(service)) {
        return {
          state,
          code: 'UNKNOWN_SERVICE',
          data: { service, validServices },
        };
      }
      const bookOnly =
        input['bookOnly'] === true || input['book_only'] === true;
      const startDayRaw = input['startDay'] ?? input['start_day'];
      if (bookOnly && startDayRaw === undefined) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'startDay',
            reason:
              'a bookOnly hire needs a future startDay; choose a future week',
          },
        };
      }
      if (!bookOnly && startDayRaw === undefined) {
        const immediateEnabling: Record<string, string> = {
          plant: 'plant_field',
          drill: 'plant_field',
        };
        const enablingTool = immediateEnabling[service];
        if (enablingTool !== undefined) {
          return {
            state: withContractorRefusalNotice(
              state,
              'ENABLING_TOOL_REQUIRED',
              `Immediate ${service} hire records no field effect; book a window and call ${enablingTool}.`,
              enablingTool,
            ),
            code: 'ENABLING_TOOL_REQUIRED',
            data: {
              service,
              enablingTool,
              reason:
                'immediate contractor use records no field effect; book a window and call the enabling tool',
            },
          };
        }
      }
      const field = state.fields.find((field) => field.id === fieldId);
      if (field === undefined) {
        return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
      }
      if (field.energyUse !== undefined) {
        return { state, code: 'FIELD_IS_ENERGY_SITE', data: { fieldId } };
      }
      if (
        (service === 'plant' || service === 'drill') &&
        field.enterpriseUse !== undefined
      ) {
        return {
          state,
          code: 'PRECONDITION_FAILED',
          data: {
            fieldId,
            enterpriseUse: field.enterpriseUse,
            enablingTool: 'terminate_land_enterprise',
          },
        };
      }
      if (service === 'till' && tillageSystemForbids(field, 'till')) {
        return {
          state,
          code: 'TILLAGE_SYSTEM_CONFLICT',
          data: {
            fieldId,
            tillageSystem: field.tillageSystem ?? 'conventional',
            reason: tillageConflictReason(field, 'till'),
            enablingTool: 'set_tillage_system',
          },
        };
      }
      if (service === 'till' && !isTrafficable(field.soil)) {
        const reason = soilTrafficabilityReason(field.soil);
        return {
          state,
          code: 'FIELD_NOT_TRAFFICABLE',
          data: {
            fieldId,
            reason,
            enablingTool:
              reason === 'saturated'
                ? 'manage_water_ops action:outlet'
                : 'end_day',
          },
        };
      }
      if (service === 'tiling') {
        if (field.drainage?.tileInstalled === true) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { fieldId, reason: 'field is already tiled' },
          };
        }
        if (field.soil.temperatureC <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { fieldId, reason: 'frozen ground cannot be trenched' },
          };
        }
      }
      const acresValue = input['acres'];
      const requestedAcres =
        acresValue === undefined ? field.acres : acresValue;
      if (
        typeof requestedAcres !== 'number' ||
        !Number.isSafeInteger(requestedAcres) ||
        requestedAcres <= 0
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: 'acres', acres: requestedAcres },
        };
      }
      if (requestedAcres > field.acres) {
        return {
          state,
          code: 'CAPACITY_EXCEEDED',
          data: { acres: requestedAcres, fieldAcres: field.acres },
        };
      }
      // Whole-field services settle the field's authoritative acreage: a
      // caller-supplied smaller value cannot under-price the harvested area.
      const acres = field.acres;
      const seed =
        typeof context?.seed === 'string' ? context.seed : 'farmbench';
      // Spec'd future booking: locks a window with written terms instead of
      // burning capacity now. The booking holds no cash; cancelling it (or
      // leaving it unused) collects the documented 25% penalty via
      // cancel_contractor_booking.
      if (bookOnly || startDayRaw !== undefined) {
        const boundaryId = stringArgAny(input, 'boundaryId', 'boundary_id');
        if (boundaryId.length > 64) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'boundaryId', reason: 'max 64 chars' },
          };
        }
        const grade = stringArg(input, 'grade');
        if (grade.length > 64) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'grade', reason: 'max 64 chars' },
          };
        }
        const startDay =
          startDayRaw === undefined ? state.clock.day : startDayRaw;
        if (
          typeof startDay !== 'number' ||
          !Number.isSafeInteger(startDay) ||
          startDay < 1 ||
          startDay > 365
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'startDay', reason: 'day must be 1..365' },
          };
        }
        if (startDay === state.clock.day) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'startDay',
              reason: 'same-day hire is rejected; choose a future week',
            },
          };
        }
        const endDayRaw = input['endDay'] ?? input['end_day'];
        const endDay =
          endDayRaw === undefined ? Math.min(365, startDay + 7) : endDayRaw;
        if (
          typeof endDay !== 'number' ||
          !Number.isSafeInteger(endDay) ||
          endDay < startDay ||
          endDay > 365
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'endDay',
              reason: 'end day must be within startDay..365',
            },
          };
        }
        const startWeek = Math.floor((startDay - 1) / 7);
        const bookingYearIndex =
          startDay < state.clock.day
            ? state.clock.yearIndex + 1
            : state.clock.yearIndex;
        // Overlap is compared on absolute days: a next-year booking must not
        // collide with this year's same calendar days.
        const bookingStart = bookingYearIndex * 365 + startDay;
        const bookingEnd = bookingYearIndex * 365 + endDay;
        const overlappingBooking = state.scheduled.find((item) => {
          if (
            item.kind !== 'contractor_booking' ||
            item.productId !== service
          ) {
            return false;
          }
          const spec = item.contractorSpec as
            | {
                readonly fieldId?: string;
                readonly startDay?: number;
                readonly endDay?: number;
              }
            | undefined;
          if (spec === undefined || spec.fieldId !== fieldId) return false;
          const otherYear = item.dueYearIndex ?? state.clock.yearIndex;
          const otherStart = spec.startDay ?? item.dueDay ?? 1;
          const otherEnd = spec.endDay ?? otherStart;
          return (
            bookingStart <= otherYear * 365 + otherEnd &&
            bookingEnd >= otherYear * 365 + otherStart
          );
        });
        if (overlappingBooking !== undefined) {
          return {
            state,
            code: 'WINDOW_OVERLAP',
            data: {
              service,
              fieldId,
              startDay,
              endDay,
              conflictingBookingId: overlappingBooking.id,
            },
          };
        }
        const cancellationRaw =
          input['cancellationPct'] ?? input['cancellation_pct'];
        if (
          cancellationRaw !== undefined &&
          cancellationRaw !== CONTRACTOR_CANCELLATION_PCT
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'cancellationPct',
              reason: 'the published cancellation term is 25%',
              documentedCancellationPct: CONTRACTOR_CANCELLATION_PCT,
            },
          };
        }
        const existingBookings = state.scheduled.filter(
          (item) => item.kind === 'contractor_booking',
        );
        if (existingBookings.length >= FOUNDATION_BOUNDS.maxContractorTerms) {
          return {
            state,
            code: 'BOOKING_LIMIT_EXCEEDED',
            data: { max: FOUNDATION_BOUNDS.maxContractorTerms },
          };
        }
        const crewDays = Math.max(1, Math.ceil(acres / 10));
        const currentWeek = Math.floor((state.clock.day - 1) / 7);
        // The advertised horizon is eight weeks ahead on absolute weeks, so a
        // late-season booking for early next year is still nearly a year out.
        const absoluteWeek = bookingYearIndex * 52 + startWeek;
        const currentAbsoluteWeek = state.clock.yearIndex * 52 + currentWeek;
        if (absoluteWeek > currentAbsoluteWeek + 7) {
          const horizonQuotes = Array.from({ length: 8 }, (_unused, offset) =>
            contractorWeekQuote(
              seed,
              service as ContractorService,
              currentWeek + offset,
              state.clock.yearIndex,
            ),
          );
          const hintOffset = horizonQuotes.findIndex(
            (_quote, offset) =>
              nextWeekWithCapacityFor(
                horizonQuotes.slice(offset, offset + 1),
                0,
                crewDays,
                contractorContext(state, service, currentWeek + offset),
              ) !== null,
          );
          return {
            state: withContractorRefusalNotice(
              state,
              'CONTRACTOR_UNAVAILABLE',
              `Contractor ${service} week ${startWeek} is beyond the published eight-week horizon; inspect get_contractor_market.`,
            ),
            code: 'CONTRACTOR_UNAVAILABLE',
            data: {
              service,
              weekIndex: startWeek,
              requestedWeek: startWeek,
              // Exclusive end of the eight bookable weeks (current..+7).
              horizonEndWeek: currentWeek + 8,
              nextAvailableWeek:
                hintOffset < 0 ? null : currentWeek + hintOffset,
              reason: 'booking window exceeds the eight-week horizon',
            },
          };
        }
        const rateRaw = input['rateCentsPerAcre'] ?? input['rate'];
        const offeredRateCents =
          service === 'tiling'
            ? tilingRatePerAcre(state, seed, startWeek, bookingYearIndex)
            : typeof rateRaw === 'number'
              ? rateRaw
              : undefined;
        // A window spanning several weeks must have capacity in every week it
        // occupies, not only the first: the scheduled row spreads its
        // crew-days across the whole window.
        const endWeek = Math.floor((endDay - 1) / 7);
        const weekCount = endWeek - startWeek + 1;
        const perWeekCrewDays = Math.floor(crewDays / weekCount);
        const remainderCrewDays = crewDays % weekCount;
        for (let offset = 0; offset < weekCount; offset += 1) {
          const week = startWeek + offset;
          const neededCrewDays =
            perWeekCrewDays + (offset < remainderCrewDays ? 1 : 0);
          if (neededCrewDays <= 0) continue;
          const weekQuote = contractorWeekQuote(
            seed,
            service as ContractorService,
            week,
            bookingYearIndex,
          );
          const weekAvailable = contractorAvailableCrewDays(
            weekQuote,
            contractorContext(state, service, week, bookingYearIndex),
          );
          if (weekAvailable < neededCrewDays) {
            return {
              state: withContractorRefusalNotice(
                state,
                'CONTRACTOR_UNAVAILABLE',
                `Contractor ${service} week ${week} has ${weekAvailable} crew-day(s) free but the window needs ${neededCrewDays}; inspect get_contractor_market.`,
              ),
              code: 'CONTRACTOR_UNAVAILABLE',
              data: {
                service,
                weekIndex: week,
                requestedWeek: startWeek,
                neededCrewDays,
                availableCrewDays: weekAvailable,
                reason:
                  'multi-week booking window exceeds capacity in a later week',
              },
            };
          }
        }
        const future = bookContractor({
          seed,
          service: service as ContractorService,
          weekIndex: startWeek,
          crewDays,
          ...(offeredRateCents === undefined ? {} : { offeredRateCents }),
          yearIndex: bookingYearIndex,
          bookedCrewDaysForWeek: (week) =>
            bookedCrewDaysForWeek(state, service, week, bookingYearIndex),
          ...contractorContext(state, service, startWeek, bookingYearIndex),
        });
        if (!future.ok) {
          return {
            state: withContractorRefusalNotice(
              state,
              'CONTRACTOR_UNAVAILABLE',
              `No contractor capacity for ${service} in week ${startWeek}; inspect get_contractor_market.`,
            ),
            code: 'CONTRACTOR_UNAVAILABLE',
            data: {
              service,
              weekIndex: startWeek,
              nextAvailableWeek: nextAvailableWeekForService(
                state,
                seed,
                service,
                startWeek,
                crewDays,
                bookingYearIndex,
              ),
            },
          };
        }
        const quotedRatePerAcre =
          service === 'tiling'
            ? tilingRatePerAcre(state, seed, startWeek, bookingYearIndex)
            : future.booking.rateCents;
        const offeredRate =
          service === 'tiling' || rateRaw === undefined ? undefined : rateRaw;
        if (
          offeredRate !== undefined &&
          (typeof offeredRate !== 'number' ||
            !Number.isSafeInteger(offeredRate) ||
            offeredRate < quotedRatePerAcre)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'rateCentsPerAcre',
              reason: 'offered rate must be a whole cent at or above the quote',
              quotedRatePerAcre,
            },
          };
        }
        // Price from the state-derived quote, never from the caller's offer:
        // a higher offer cannot buy capacity or raise the locked cost.
        const ratePerAcre = quotedRatePerAcre;
        const ignoredArgs =
          offeredRate !== undefined && offeredRate > quotedRatePerAcre
            ? {
                rateCentsPerAcre: offeredRate,
                reason:
                  'over-market offer ignored; charged the published quote',
              }
            : undefined;
        const lockedCostCents = Math.round(ratePerAcre * acres);
        const dueYearIndex = bookingYearIndex;
        // Bookings are year- and field-scoped: a pruned or settled row from a
        // previous season (or another field) must never be re-minted by the
        // same sequence number. The high-water also scans persisted notices and
        // deferral counters, because a settled row leaves `scheduled` but its
        // id-keyed guards remain: re-minting that id would make the settlement
        // notice skip the new booking forever.
        const bookingPrefix = `CONTRACTOR-${service}-${bookingYearIndex}-${fieldId}-${startDay}-`;
        let bookingHighWater = 0;
        const recordBookingSequence = (candidate: string): void => {
          const at = candidate.indexOf(bookingPrefix);
          if (at < 0) return;
          const match = /^(\d+)(?:-|$)/.exec(
            candidate.slice(at + bookingPrefix.length),
          );
          if (match === null) return;
          const sequence = Number(match[1]);
          if (Number.isSafeInteger(sequence) && sequence > bookingHighWater) {
            bookingHighWater = sequence;
          }
        };
        for (const item of state.scheduled) recordBookingSequence(item.id);
        for (const notice of state.notices) recordBookingSequence(notice.id);
        for (const key of Object.keys(state.programsState?.funds ?? {})) {
          recordBookingSequence(key);
        }
        const bookingId = `${bookingPrefix}${bookingHighWater + 1}`;
        const startQuote = contractorWeekQuote(
          seed,
          service as ContractorService,
          startWeek,
          bookingYearIndex,
        );
        const recordedOnly = RECORDED_ONLY_CONTRACTOR_SERVICES.has(service);
        // Written crop/seed intent is optional at hire time; when supplied it
        // is persisted verbatim so the enabling plant can be checked against
        // the same terms the agent booked. Owner: machinery tool registry.
        const specCropId = stringArgAny(input, 'cropId', 'crop_id');
        const specSeedUnitsRaw = input['seedUnits'] ?? input['seed_units'];
        const specSeedUnits =
          typeof specSeedUnitsRaw === 'number' &&
          Number.isFinite(specSeedUnitsRaw)
            ? specSeedUnitsRaw
            : undefined;
        const specSeedUnit = stringArgAny(input, 'seedUnit', 'seed_unit');
        const specSeedLotId = stringArgAny(input, 'seedLotId', 'seed_lot_id');
        const bookingItem = {
          id: bookingId,
          dueDay: startDay,
          dueYearIndex,
          kind: 'contractor_booking',
          amountCents: lockedCostCents,
          productId: service,
          quantity: crewDays,
          unit: 'crew-days',
          supplierId: fieldId,
          effectKind: recordedOnly ? 'recorded_only' : 'field_effect',
          acres,
          weekIndex: startWeek,
          ratePerAcreCents: ratePerAcre,
          contractorSpec: {
            service,
            fieldId,
            weekIndex: startWeek,
            crewDays,
            acres,
            startDay,
            endDay,
            ratePerAcreCents: ratePerAcre,
            ...(boundaryId.length === 0 ? {} : { boundaryId }),
            ...(grade.length === 0 ? {} : { grade }),
            ...(specCropId.length === 0 ? {} : { cropId: specCropId }),
            ...(specSeedUnits === undefined
              ? {}
              : { seedUnits: specSeedUnits }),
            ...(specSeedUnit.length === 0 ? {} : { seedUnit: specSeedUnit }),
            ...(specSeedLotId.length === 0 ? {} : { seedLotId: specSeedLotId }),
          },
        } as const;
        return {
          state: {
            ...state,
            scheduled: [...state.scheduled, bookingItem],
          },
          code: 'OK',
          data: {
            booked: true,
            bookingId,
            service,
            fieldId,
            acres,
            ...(ignoredArgs === undefined ? {} : { ignoredArgs }),
            ...(boundaryId.length === 0 ? {} : { boundaryId }),
            ...(grade.length === 0 ? {} : { grade }),
            startDay,
            endDay,
            dueYearIndex,
            crewDays,
            recordedOnly,
            ...(recordedOnly
              ? {
                  nextEnablingTool:
                    contractorServiceEnablingTool(service) ?? 'haul_load',
                }
              : {}),
            quotedRatePerAcre,
            ratePerAcre,
            lockedCostCents,
            weekIndex: startWeek,
            remainingCapacityPct: contractorAdjustedRemainingPct(
              startQuote,
              contractorContext(state, service, startWeek),
            ),
            cancellationPct: CONTRACTOR_CANCELLATION_PCT,
            cancellationPenaltyCents:
              cancellationPenaltyFromCostCents(lockedCostCents),
          },
        };
      }
      const weekIndex = Math.floor((state.clock.day - 1) / 7);
      if (service === 'combine_harvest') {
        const windowBlock = workWindowBlock(
          state,
          fieldId,
          'harvest',
          input['trafficOverride'] === true,
        );
        if (windowBlock !== null) {
          return { state, code: windowBlock.code, data: windowBlock.data };
        }
      }
      const crewDays = Math.max(1, Math.ceil(acres / 10));
      const booking = bookContractor({
        seed,
        service: service as ContractorService,
        weekIndex,
        crewDays,
        yearIndex: state.clock.yearIndex,
        bookedCrewDaysForWeek: (week) =>
          bookedCrewDaysForWeek(state, service, week),
        ...contractorContext(state, service, weekIndex),
      });
      if (!booking.ok) {
        return {
          state: withContractorRefusalNotice(
            state,
            'CONTRACTOR_UNAVAILABLE',
            `No contractor capacity for ${service} in week ${weekIndex}; inspect get_contractor_market.`,
          ),
          code: 'CONTRACTOR_UNAVAILABLE',
          data: {
            service,
            weekIndex,
            nextAvailableWeek: nextAvailableWeekForService(
              state,
              seed,
              service,
              weekIndex,
              crewDays,
              state.clock.yearIndex,
            ),
          },
        };
      }
      const ratePerAcre =
        service === 'tiling'
          ? tilingRatePerAcre(state, seed, weekIndex, state.clock.yearIndex)
          : booking.booking.rateCents;
      // Caller-declared rates never price an immediate booking. A whole-cent
      // offer below the published quote is refused before any cash is derived;
      // a higher offer is echoed as discarded rather than charged.
      const offeredImmediateRate = input['rateCentsPerAcre'] ?? input['rate'];
      if (
        offeredImmediateRate !== undefined &&
        (typeof offeredImmediateRate !== 'number' ||
          !Number.isSafeInteger(offeredImmediateRate) ||
          offeredImmediateRate < ratePerAcre)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'rateCentsPerAcre',
            reason: 'offered rate must be a whole cent at or above the quote',
            quotedRatePerAcre: ratePerAcre,
          },
        };
      }
      const ignoredImmediateRate =
        typeof offeredImmediateRate === 'number' &&
        offeredImmediateRate !== ratePerAcre
          ? { rateCentsPerAcre: offeredImmediateRate }
          : undefined;
      const costCents = Math.round(ratePerAcre * acres);
      if (state.finance.cashCents < costCents) {
        return {
          state,
          code: 'INSUFFICIENT_FUNDS',
          data: {
            enablingTool: 'borrow_operating_line',
            requiredCents: costCents,
            cashCents: state.finance.cashCents,
          },
        };
      }
      const opMap: Record<string, string> = {
        combine_harvest: 'harvest',
        spraying: 'spray',
        hauling: 'haul',
        tiling: 'till',
        baling: 'bale_straw',
        trucking: 'haul',
        till: 'till',
        plant: 'plant',
        drill: 'plant',
      };
      const operation = opMap[service] ?? 'haul';
      const contractorHaul = service === 'hauling' || service === 'trucking';
      const haulLotId = contractorHaul
        ? stringArgAny(input, 'lotId', 'lot_id')
        : '';
      const haulBushelsRaw =
        input['bushels'] ?? input['qty'] ?? input['quantity'];
      const haulBushels =
        typeof haulBushelsRaw === 'number' &&
        Number.isFinite(haulBushelsRaw) &&
        haulBushelsRaw > 0
          ? haulBushelsRaw
          : 0;
      const haulDest = stringArgAny(input, 'dest', 'destination') || 'elevator';
      const haulLot =
        haulLotId.length === 0
          ? undefined
          : state.inventory.find((lot) => lot.id === haulLotId);
      if (contractorHaul && haulLotId.length === 0) {
        return {
          state,
          code: 'ENABLING_TOOL_REQUIRED',
          data: {
            service,
            enablingTool: 'schedule_delivery',
            reason:
              'contractor hauling needs a booked grain lot (lotId) and bushels to move',
          },
        };
      }
      if (contractorHaul && haulLot === undefined) {
        return { state, code: 'UNKNOWN_LOT', data: { lotId: haulLotId } };
      }
      if (
        contractorHaul &&
        (haulBushels <= 0 || (haulLot?.quantity ?? 0) < haulBushels - 1e-9)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'bushels',
            reason: 'bushels must be positive and covered by the named lot',
          },
        };
      }
      if (
        operation === 'harvest' &&
        (field.cropStand === undefined || field.cropStand.stage !== 'mature')
      ) {
        const zonedStands = (field.zones ?? []).filter(
          (zone) => zone.cropStand !== undefined,
        );
        // A zone-managed field has no whole-field stand: the contractor path
        // would settle the wrong authority, so refuse honestly and point at
        // the tool that owns per-zone harvest commits instead of deferring a
        // zoned booking until it forfeits.
        if (field.cropStand === undefined && zonedStands.length > 0) {
          return {
            state: withContractorRefusalNotice(
              state,
              'ZONED_HARVEST_USE_HARVEST_FIELD',
              'This field is managed in zones; harvest it with harvest_field so every zone settles through the zone commit path.',
              'harvest_field',
            ),
            code: 'ZONED_HARVEST_USE_HARVEST_FIELD',
            data: {
              fieldId: field.id,
              zoneIds: zonedStands.map((zone) => zone.id),
              enablingTool: 'harvest_field',
              reason:
                'zoned stands are not harvestable through the contractor path',
            },
          };
        }
        return {
          state,
          code: 'CROP_NOT_MATURE',
          data: {
            fieldId: field.id,
            stage: field.cropStand?.stage ?? null,
            enablingTool: 'advance_one_day',
            nextCheckDay: state.clock.day + 1,
          },
        };
      }
      // Real field effect for harvest/spray via contractor equipment.
      let next: typeof state = state;
      let effectNote = 'recorded';
      if (
        service === 'combine_harvest' &&
        context?.catalog?.crops === undefined
      ) {
        // Without the crops catalog the harvest branch can never run; refuse
        // before booking capacity, charging, or awarding standing (CCH-M12).
        return {
          state,
          code: 'ENABLING_TOOL_REQUIRED',
          data: {
            service,
            reason: 'crops catalog is required to settle a contractor harvest',
            enablingTool: 'harvest_field',
          },
        };
      }
      // Monotonic id sequence consumed by the synthetic immediate-harvest
      // order, persisted below so a second harvest cannot reuse its id.
      let syntheticSequence: number | undefined;
      let tileInstalled = false;
      let tileRelief = 0;
      if (
        operation === 'harvest' &&
        field.cropStand !== undefined &&
        field.cropStand.stage === 'mature'
      ) {
        const crops = context?.catalog?.crops;
        if (crops !== undefined) {
          const cropId = field.cropStand.cropId;
          const equipmentRows = context?.catalog?.equipment?.machines ?? [];
          const requestedHeaderId = stringArgAny(
            input,
            'headerId',
            'header_id',
            'header',
          );
          // A contractor brings its own combine and header. An explicitly
          // named header must cover the standing crop; otherwise fall back to
          // a published scoped header so contractor work is header-accounted
          // rather than crop-agnostic.
          const headerRow =
            requestedHeaderId.length > 0
              ? equipmentRows.find((row) => row.id === requestedHeaderId)
              : equipmentRows.find(
                  (row) =>
                    (row.kind === 'header' ||
                      row.kind === 'specialist' ||
                      row.kind === 'mower') &&
                    row.capabilities.includes('harvest') &&
                    headerCoversCrop(row.crop_scope ?? [], cropId),
                );
          if (requestedHeaderId.length > 0 && headerRow === undefined) {
            return {
              state,
              code: 'IMPLEMENT_INCOMPATIBLE',
              data: {
                fieldId,
                headerId: requestedHeaderId,
                reason: 'unknown header',
              },
            };
          }
          if (
            headerRow !== undefined &&
            !headerCoversCrop(headerRow.crop_scope ?? [], cropId)
          ) {
            return {
              state,
              code: 'IMPLEMENT_INCOMPATIBLE',
              data: {
                fieldId,
                headerId: headerRow.id,
                cropId,
                detail: `${headerRow.id} crop scope [${(headerRow.crop_scope ?? []).join(', ')}] excludes ${cropId}`,
                enablingTool: 'configure_machine',
              },
            };
          }
          const numericSetting = (...keys: string[]): number | undefined => {
            for (const key of keys) {
              const value = input[key];
              if (typeof value === 'number' && Number.isFinite(value)) {
                return value;
              }
            }
            return undefined;
          };
          const cylinderConcaveMm = numericSetting(
            'cylinderConcaveMm',
            'cylinder_concave_mm',
            'cylinderConcave',
          );
          const fanRpm = numericSetting('fanRpm', 'fan_rpm', 'fanSpeed');
          const groundSpeedKph = numericSetting(
            'groundSpeedKph',
            'ground_speed_kph',
            'groundSpeed',
          );
          const rotorSpeedRpm = numericSetting(
            'rotorSpeedRpm',
            'rotor_speed_rpm',
            'rotorSpeed',
          );
          const sieveOpeningMm = numericSetting(
            'sieveOpeningMm',
            'sieve_opening_mm',
          );
          // The farm's own harvest_field gates apply to a paid contractor pass
          // too: trafficability, the catalog dated window, frost risk and hand
          // labour. Same helper, same refusal codes as the owner-operated path.
          const cropRow = crops.crops.find((row) => row.id === cropId);
          const gate = harvestGateOutcome({
            state,
            field,
            cropId,
            ...(cropRow === undefined ? {} : { crop: cropRow }),
            ...(typeof context?.seed === 'string' ? { seed: context.seed } : {}),
            args: input,
            seasonExtensionDays: protectedSeasonExtensionDays(field),
          });
          if (gate.kind === 'blocked') {
            return { state, code: gate.code, data: gate.data };
          }
          if (gate.handLabour !== null && !gate.handLabourCovered) {
            return {
              state: withContractorRefusalNotice(
                state,
                'HAND_HARVEST_CREW_REQUIRED',
                'This crop needs a hand-harvest crew; book one with manage_harvest before hiring a combine.',
                'manage_harvest',
              ),
              code: 'HAND_HARVEST_CREW_REQUIRED',
              data: {
                fieldId,
                cropId,
                handHarvestLabour: gate.handLabour,
                reason: 'HAND_HARVEST_CREW_REQUIRED',
                enablingTool: 'manage_harvest',
              },
            };
          }
          const effectData: WorkOrderEffectData = {
            kind: 'harvest_crop',
            cropId,
            contractorCombine: true,
            ...(headerRow === undefined ? {} : { headerId: headerRow.id }),
            ...(cylinderConcaveMm === undefined ? {} : { cylinderConcaveMm }),
            ...(fanRpm === undefined ? {} : { fanRpm }),
            ...(groundSpeedKph === undefined ? {} : { groundSpeedKph }),
            ...(rotorSpeedRpm === undefined ? {} : { rotorSpeedRpm }),
            ...(sieveOpeningMm === undefined ? {} : { sieveOpeningMm }),
            ...(gate.frost.gated
              ? { frostOverride: true, frostQualityRisk: gate.frost.qualityRisk }
              : {}),
          };
          const harvestAllocation = allocateWorkOrderId(
            state.workOrders,
            state.workOrderIdSequence,
          );
          syntheticSequence = harvestAllocation.sequence;
          const syntheticOrder = {
            id: `${harvestAllocation.id}-H`,
            operation: 'harvest' as const,
            fieldId: field.id,
            acres: field.acres,
            machineId: 'CONTRACTOR',
            operatorId: 'CONTRACTOR',
            priority: 0,
            createdTick: state.clock.ticks,
            dueDay: null,
            status: 'complete' as const,
            progressPct: 100,
            totalDistanceKm: 0,
            remainingDistanceKm: 0,
            areaRateAcH: 0,
            startedTick: state.clock.ticks,
            lastProgressTick: state.clock.ticks,
            pausedReason: null,
            pausedDay: null,
            pausedYearIndex: null,
            effectData,
          };
          next = applyCropWorkOrderCompletion(
            next,
            syntheticOrder,
            crops,
            next.clock,
            context?.catalog?.grainHandling,
            typeof context?.seed === 'string' ? context.seed : undefined,
          );
          effectNote = 'harvested';
        }
      } else if (operation === 'spray') {
        // Contractor spray is a real crop-protection pass, not a booking
        // stub: it needs a product and a positive application rate so the
        // shared spray settlement can consume inventory and write field
        // state. Without them the enabling spray_field tool stays required.
        const productId = stringArgAny(input, 'productId', 'product_id');
        const rateRaw =
          input['rateLPerAcre'] ??
          input['rateLPerAc'] ??
          input['rate_l_ac'] ??
          input['rate'];
        if (
          productId.length === 0 ||
          typeof rateRaw !== 'number' ||
          !Number.isFinite(rateRaw) ||
          rateRaw <= 0
        ) {
          return {
            state,
            code: 'ENABLING_TOOL_REQUIRED',
            data: {
              service,
              enablingTool: 'spray_field',
              reason:
                'contractor spraying needs a productId and a positive rateLPerAcre to apply a crop-protection effect',
            },
          };
        }
        const sprayEffectData = {
          kind: 'spray_field' as const,
          productId,
          rateLPerAcre: rateRaw,
        };
        const product = context?.catalog?.products.products.find(
          (candidate) => candidate.id === productId,
        );
        if (product === undefined) {
          return { state, code: 'UNKNOWN_ID', data: { productId } };
        }
        if (
          product.category !== 'crop_protection' ||
          product.base_price.unit !== 'L'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              productId,
              reason: 'spray requires a crop-protection product priced per L',
            },
          };
        }
        const requestedL = rateRaw * acres;
        const matchingLots = state.inventory.filter(
          (lot) => lot.productId === productId && lot.unit === 'L',
        );
        const availableL = matchingLots.reduce(
          (total, lot) => total + lot.quantity,
          0,
        );
        const reservedL = reservedInventoryQuantity(state, (effect) =>
          effect.kind === 'spray_field' && effect.productId === productId
            ? effect.rateLPerAcre
            : null,
        );
        if (requestedL + reservedL > availableL + 1e-9) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: {
              productId,
              requestedL,
              reservedL,
              availableL,
              missingL:
                Math.round((requestedL + reservedL - availableL) * 100) / 100,
              enablingTool: 'order_input',
            },
          };
        }
        const expiredLot = matchingLots.find((lot) =>
          lot.id.toUpperCase().includes('EXPIRED'),
        );
        const expiredStockOverride =
          input['expiredStockOverride'] === true ||
          input['expired_stock_override'] === true;
        if (expiredLot !== undefined && !expiredStockOverride) {
          return {
            state,
            code: 'EXPIRED_STOCK',
            data: {
              productId,
              lotId: expiredLot.id,
              reason: 'expired product stock requires supervisor override',
            },
          };
        }
        const spraySeed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        // Contractor-applied spray still needs a real, persisted certified
        // applicator. A caller cannot attest one; an empty id fails closed for
        // restricted-use products through the shared label checker.
        const certifiedContractorOperator =
          state.labour?.workers.find((worker) =>
            applicatorCertifiedFor(state, worker.id),
          )?.id ?? '';
        const legal = sprayLegalContextWithBuffer(
          input,
          state,
          field,
          productId,
        );
        const standardBlocks = checkStandardSprayBlocks({
          state,
          field,
          productId,
          rateLPerAcre: rateRaw,
          seed: spraySeed,
          operatorId: certifiedContractorOperator,
          legal,
        });
        if (standardBlocks.blocks.length > 0) {
          return {
            state,
            code: 'LABEL_VIOLATION',
            data: {
              productId,
              fieldId: field.id,
              blocks: standardBlocks.blocks.map((block) => ({ ...block })),
            },
          };
        }
        if (!sprayPPEStocked(state)) {
          return {
            state,
            code: 'PPE_REQUIRED',
            data: {
              fieldId: field.id,
              operation: 'spray',
              requiredPpe: 'applicator_respirator',
              enablingTool: 'buy_ppe',
            },
          };
        }
        next = applySprayLabelChecks({
          state: next,
          field,
          productId,
          rateLPerAcre: rateRaw,
          seed: spraySeed,
          operatorId: certifiedContractorOperator,
        }).state;
        const sprayAllocation = allocateWorkOrderId(
          state.workOrders,
          state.workOrderIdSequence,
        );
        syntheticSequence = sprayAllocation.sequence;
        const syntheticSpray = {
          id: `${sprayAllocation.id}-S`,
          operation: 'spray' as const,
          fieldId: field.id,
          acres,
          machineId: 'CONTRACTOR',
          operatorId:
            certifiedContractorOperator === ''
              ? 'CONTRACTOR'
              : certifiedContractorOperator,
          priority: 0,
          createdTick: state.clock.ticks,
          dueDay: null,
          status: 'complete' as const,
          progressPct: 100,
          totalDistanceKm: 0,
          remainingDistanceKm: 0,
          areaRateAcH: 0,
          startedTick: state.clock.ticks,
          lastProgressTick: state.clock.ticks,
          pausedReason: null,
          pausedDay: null,
          pausedYearIndex: null,
          effectData: sprayEffectData,
        };
        next = applySprayWorkOrder(
          next,
          syntheticSpray,
          sprayEffectData,
          next.clock,
          typeof context?.seed === 'string' ? context.seed : undefined,
        );
        effectNote = 'spray_applied';
      } else if (service === 'tiling') {
        const installed = contractorTileInstallEffect(next, field.id, acres);
        if (installed === null) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { fieldId, reason: 'field is already tiled or frozen' },
          };
        }
        next = installed.state;
        tileInstalled = true;
        tileRelief = installed.relief;
        effectNote = 'tile_installed';
      } else if (operation === 'till') {
        // Real tillage effect through the existing till work path (no
        // second contractor model): residue, compaction relief, plough
        // flag and failed-stand clearing ride applyFieldOperationCompletion.
        const tillAllocation = allocateWorkOrderId(
          state.workOrders,
          state.workOrderIdSequence,
        );
        syntheticSequence = tillAllocation.sequence;
        const syntheticTill = {
          id: `${tillAllocation.id}-T`,
          operation: 'till' as const,
          fieldId: field.id,
          acres,
          machineId: 'CONTRACTOR',
          operatorId: 'CONTRACTOR',
          priority: 0,
          createdTick: state.clock.ticks,
          dueDay: null,
          status: 'complete' as const,
          progressPct: 100,
          totalDistanceKm: 0,
          remainingDistanceKm: 0,
          areaRateAcH: 0,
          startedTick: state.clock.ticks,
          lastProgressTick: state.clock.ticks,
          pausedReason: null,
          pausedDay: null,
          pausedYearIndex: null,
        };
        next = applyFieldOperationCompletion(next, syntheticTill, next.clock);
        effectNote = 'tilled';
      }
      const ledger = postLedgerEntry(
        next.ledger,
        next.clock,
        `Contractor ${service} ${field.id}`,
        [
          {
            accountId: tileInstalled ? 'structures' : 'contractor_expense',
            direction: 'debit',
            amountCents: costCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: costCents },
        ],
      );
      // Crew-days substitute for owned kit: a contractor job must not wear
      // or fuel an owned machine, and the locked rate already prices fuel.
      const chargedLedger = ledger;
      const workOrderAllocation = allocateWorkOrderId(
        next.workOrders,
        next.workOrderIdSequence,
      );
      const orderId = `${workOrderAllocation.id}-C`;
      const contractorOrder = {
        id: orderId,
        operation: operation as never,
        fieldId: field.id,
        acres,
        machineId: null,
        operatorId: null,
        priority: 0,
        createdTick: next.clock.ticks,
        dueDay: null,
        status: 'complete' as const,
        progressPct: 100,
        totalDistanceKm: 0,
        remainingDistanceKm: 0,
        areaRateAcH: 0,
        startedTick: next.clock.ticks,
        lastProgressTick: next.clock.ticks,
        pausedReason: null,
        pausedDay: null,
        pausedYearIndex: null,
        ...(operation === 'harvest' && effectNote === 'harvested'
          ? {
              effectData: {
                kind: 'harvest_crop' as const,
                cropId: field.cropStand?.cropId ?? '',
              },
            }
          : {}),
      };
      const consumedCrewKey = `hire_contractor_crew:${state.clock.yearIndex}:${weekIndex}:${service}`;
      const hiredState = adjustReputation(
          {
            ...next,
            workOrderIdSequence:
              syntheticSequence ?? workOrderAllocation.sequence,
            programsState: {
              applications: next.programsState?.applications ?? [],
              funds: {
                ...(next.programsState?.funds ?? {}),
                [consumedCrewKey]:
                  (next.programsState?.funds?.[consumedCrewKey] ?? 0) +
                  crewDays,
              },
            },
            finance: {
              ...next.finance,
              cashCents: accountBalanceCents(chargedLedger, 'cash'),
            },
            ledger: chargedLedger,
            workOrders: [...next.workOrders, contractorOrder],
          },
          COUNTERPARTY.contractor,
          2,
          'contractor job honoured',
        );
      return {
        state: hiredState,
        code: 'OK',
        data: {
          service,
          fieldId: field.id,
          acres,
          costCents,
          ratePerAcre,
          weekIndex,
          reputationDelta: 2,
          contractorReputationScore: getCounterpartyReputation(
            hiredState,
            COUNTERPARTY.contractor,
          ).score,
          ...(ignoredImmediateRate === undefined
            ? {}
            : { ignoredArgs: ignoredImmediateRate }),
          recordedOnly: RECORDED_ONLY_CONTRACTOR_SERVICES.has(service),
          ...(RECORDED_ONLY_CONTRACTOR_SERVICES.has(service)
            ? {
                nextEnablingTool:
                  contractorServiceEnablingTool(service) ?? 'haul_load',
              }
            : {}),
          ...(contractorHaul
            ? {
                recordedLotId: haulLotId,
                recordedBushels: haulBushels,
                dest: haulDest,
                distanceKmBasis: recordedHaulDistanceKmBasis(haulDest),
                distanceChargeCount: 1,
              }
            : {}),
          effect: effectNote,
          ...(tileInstalled
            ? { tileInstalled: true, tileWaterloggingRelief: tileRelief }
            : {}),
          fuelCents: 0,
          wearHours: 0,
          machineId: null,
          booking: {
            crewDays,
            quotedRateCents: booking.booking.quotedRateCents,
          },
        },
      };
    },
  },
};
