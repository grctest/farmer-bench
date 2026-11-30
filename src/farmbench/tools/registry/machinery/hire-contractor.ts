/** Hire-contractor tool entry, split from the machinery registry barrel. */

import { uniqueNoticeId } from '../../../core/ids.ts';
import { contractorRate } from '../../../engine/commercial-helpers.ts';
import {
  BASE_RATE_CENTS,
  bookContractor,
  CONTRACTOR_CANCELLATION_PCT,
  type ContractorService,
  cancellationPenaltyFromCostCents,
  contractorAdjustedRemainingPct,
  contractorWeekQuote,
  nextWeekWithCapacityFor,
} from '../../../engine/contractor-capacity.ts';
import { contractorTileInstallEffect } from '../../../engine/coop-system.ts';
import { applyCropWorkOrderCompletion } from '../../../engine/crop-completion.ts';
import { applyHaulWorkOrder } from '../../../engine/crop-haul.ts';
import {
  applyFieldOperationCompletion,
  applySprayWorkOrder,
} from '../../../engine/crop-operations.ts';
import {
  applyForageWorkOrderCompletion,
  forageFor,
  isForageBaleBlockedResult,
  isForageStorageId,
} from '../../../engine/forage.ts';
import { externalLaborAllowed } from '../../../engine/labour-management.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../engine/ledger.ts';
import { headerCoversCrop } from '../../../engine/machinery.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  getCounterpartyReputation,
} from '../../../engine/reputation.ts';
import type { WorkOrderEffectData } from '../../../engine/scheduler/work-orders.ts';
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
        message,
      },
    ],
  };
}

/**
 * Crew-days booked on this farm for one contractor service week.
 * Purpose: keeps an agent's own prior bookings from double-counting against
 * the seasonal pool in the quote and booking paths. Owner: machinery tool
 * registry. Sync: the crop year comes from `dueYearIndex`, so a booking made
 * for a later year cannot suppress capacity in the current year's same week;
 * settlement removes consumed items, so no separate consumed flag is read.
 */
function bookedCrewDaysForWeek(
  state: FarmState,
  service: string,
  weekIndex: number,
): number {
  return state.scheduled
    .filter(
      (item) =>
        item.kind === 'contractor_booking' &&
        item.productId === service &&
        (item.dueYearIndex ?? state.clock.yearIndex) === state.clock.yearIndex,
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
}

/** Agent-specific contractor capacity context derived from state. */
export function contractorContext(
  state: FarmState,
  service: string,
  weekIndex: number,
): { bookedCrewDays: number; contractorScore: number } {
  return {
    bookedCrewDays: bookedCrewDaysForWeek(state, service, weekIndex),
    contractorScore: getCounterpartyReputation(state, 'contractor').score,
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
  for (let offset = 0; offset < 9; offset += 1) {
    const week = fromWeek + offset;
    const quote = contractorWeekQuote(
      seed,
      service as ContractorService,
      week,
      yearIndex,
    );
    const remaining = contractorAdjustedRemainingPct(
      quote,
      contractorContext(state, service, week),
    );
    if (Math.floor((remaining / 100) * quote.poolCrewDays) >= crewDays) {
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
      'Book regional contractor capacity (combine_harvest/spraying/hauling/tiling/baling/trucking/till/plant/drill) for a field; rates are cents per acre (rateCentsPerAcre quotes and charges the same cents/acre unit). Capacity is checked against the contractor market and work is recorded as a completed contractor order with real field effect for harvest/spray/till; an immediate spraying pass needs productId and a positive rateLPerAcre (the shared spray settlement consumes that product from inventory), otherwise it is rejected with enablingTool spray_field. Booked (startDay/bookOnly) spraying locks crew capacity only and writes no crop effect until spray_field is called. plant/drill immediate use is rejected — book a future window and call plant_field with the returned booking id and seed. `hauling` and `trucking` book crew-days and debit cost; with a booked `lotId` and positive `bushels` they move the lot into elevator receiving through the shared haul settlement, otherwise they are recorded only and require `schedule_delivery` before grain can be delivered. A service is required; a bare acres/rate call is rejected. Pass startDay (or bookOnly) to lock a future window with written spec terms (boundary, grade, dates, rate) under the documented 25% cancellation term instead of immediate use.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const service =
        stringArg(input, 'service') || stringArg(input, 'operation');
      const fieldId =
        stringArg(input, 'fieldId') || stringArg(input, 'field_id');
      // A bare acres/rate call cannot post an expense: every charge must
      // resolve a real field, a published service and a capacity-checked
      // state-derived quote. Purpose: close the no-service cash-sink that
      // bypassed crew-days, field identity and standing. Owner: machinery
      // tool registry. Sync: keep this refusal ahead of the field checks.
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
              reason === 'saturated' ? 'set_drainage_outlet' : 'rest_until_fit',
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
          const otherStart = spec.startDay ?? item.dueDay ?? 1;
          const otherEnd = spec.endDay ?? otherStart;
          return startDay <= otherEnd && endDay >= otherStart;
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
        const startWeek = Math.floor((startDay - 1) / 7);
        const bookingYearIndex =
          startDay < state.clock.day
            ? state.clock.yearIndex + 1
            : state.clock.yearIndex;
        const crewDays = Math.max(1, Math.ceil(acres / 10));
        const currentWeek = Math.floor((state.clock.day - 1) / 7);
        if (startWeek > currentWeek + 8) {
          const horizonQuotes = Array.from({ length: 9 }, (_unused, offset) =>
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
              `Contractor ${service} week ${startWeek} is beyond the published nine-week horizon; inspect get_contractor_market.`,
            ),
            code: 'CONTRACTOR_UNAVAILABLE',
            data: {
              service,
              weekIndex: startWeek,
              requestedWeek: startWeek,
              horizonEndWeek: currentWeek + 8,
              nextAvailableWeek:
                hintOffset < 0 ? null : currentWeek + hintOffset,
              reason: 'booking window exceeds the nine-week horizon',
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
        const future = bookContractor({
          seed,
          service: service as ContractorService,
          weekIndex: startWeek,
          crewDays,
          acres,
          ...(offeredRateCents === undefined ? {} : { offeredRateCents }),
          yearIndex: bookingYearIndex,
          ...contractorContext(state, service, startWeek),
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
        const bookingPrefix = `CONTRACTOR-${service}-${startDay}-`;
        const usedBookingIds = new Set(existingBookings.map((item) => item.id));
        let bookingSequence = 1;
        while (usedBookingIds.has(`${bookingPrefix}${bookingSequence}`)) {
          bookingSequence += 1;
        }
        const bookingId = `${bookingPrefix}${bookingSequence}`;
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
            ...(recordedOnly ? { nextEnablingTool: 'haul_load' } : {}),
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
      const crewDays = Math.max(1, Math.ceil(acres / 10));
      const booking = bookContractor({
        seed,
        service: service as ContractorService,
        weekIndex,
        crewDays,
        yearIndex: state.clock.yearIndex,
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
      // Caller-declared rates never price an immediate booking. Echo the
      // discarded value so the agent sees that the market quote is authority.
      const offeredImmediateRate = input['rateCentsPerAcre'] ?? input['rate'];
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
      let tileInstalled = false;
      let tileRelief = 0;
      let baleLotId: string | null = null;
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
          };
          const syntheticOrder = {
            id: 'WO-CONTRACTOR-HARVEST',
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
        }
        effectNote = 'harvested';
      } else if (operation === 'bale_straw') {
        // A hired baler mints the hay/straw lot through the same forage
        // completion writer as a scheduled bale order. With no ready windrow
        // the hire stays a recorded-only cost; capacity refusals never mint a
        // lot and never credit cash for it. Owner: machinery hire settlement.
        const windrow = forageFor(next)?.fields.find(
          (item) => item.fieldId === field.id && item.status !== 'baled',
        );
        if (windrow !== undefined) {
          const requestedStorage = stringArgAny(
            input,
            'storageId',
            'storage_id',
          );
          const storageId = isForageStorageId(requestedStorage)
            ? requestedStorage
            : 'barn';
          const baleEffectData = {
            kind: 'forage_field' as const,
            operation: 'bale_forage' as const,
            cropId: windrow.cropId,
            storageId,
          };
          const syntheticBale = {
            id: 'WO-CONTRACTOR-BALE',
            operation: 'bale_forage' as const,
            fieldId: field.id,
            acres,
            machineId: 'CONTRACTOR',
            operatorId: 'CONTRACTOR',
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
            effectData: baleEffectData,
          };
          const baled = applyForageWorkOrderCompletion(
            next,
            syntheticBale,
            baleEffectData,
            next.clock,
            typeof context?.seed === 'string' ? context.seed : 'farmbench',
          );
          const blocked = baled.notices.find(
            (notice) =>
              isForageBaleBlockedResult(notice) &&
              notice.blockedOrderId === syntheticBale.id,
          );
          if (blocked !== undefined && isForageBaleBlockedResult(blocked)) {
            return {
              state,
              code: 'FORAGE_BALE_BLOCKED',
              data: {
                service,
                fieldId: field.id,
                enablingTool: blocked.enablingTool ?? 'manage_forage',
                reason: blocked.message,
              },
            };
          }
          next = baled;
          baleLotId = forageFor(next)?.lots.at(-1)?.id ?? null;
          effectNote = 'baled';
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
        const syntheticSpray = {
          id: 'WO-CONTRACTOR-SPRAY',
          operation: 'spray' as const,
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
        const syntheticTill = {
          id: 'WO-CONTRACTOR-TILL',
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
      } else if (contractorHaul) {
        const effectData = {
          kind: 'haul_grain' as const,
          lotId: haulLotId,
          bushels: haulBushels,
          dest: haulDest,
        };
        const syntheticHaul = {
          id: 'WO-CONTRACTOR-HAUL',
          operation: 'haul' as const,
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
          effectData,
        };
        next = applyHaulWorkOrder(next, syntheticHaul, effectData, next.clock);
        effectNote = 'grain_hauled';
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
      const orderId = `WO-${String(next.workOrders.length + 1).padStart(3, '0')}-C`;
      const contractorOrder = {
        id: orderId,
        operation: operation as never,
        fieldId: field.id,
        acres,
        machineId: 'CONTRACTOR',
        operatorId: 'CONTRACTOR',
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
        ...(operation === 'harvest'
          ? {
              effectData: {
                kind: 'harvest_crop' as const,
                cropId: field.cropStand?.cropId ?? '',
              },
            }
          : contractorHaul
            ? {
                effectData: {
                  kind: 'haul_grain' as const,
                  lotId: haulLotId,
                  bushels: haulBushels,
                  dest: haulDest,
                },
              }
            : {}),
      };
      return {
        state: adjustReputation(
          {
            ...next,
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
        ),
        code: 'OK',
        data: {
          service,
          fieldId: field.id,
          acres,
          costCents,
          ratePerAcre,
          weekIndex,
          ...(ignoredImmediateRate === undefined
            ? {}
            : { ignoredArgs: ignoredImmediateRate }),
          recordedOnly:
            RECORDED_ONLY_CONTRACTOR_SERVICES.has(service) && !contractorHaul,
          ...(RECORDED_ONLY_CONTRACTOR_SERVICES.has(service) && !contractorHaul
            ? { nextEnablingTool: 'haul_load' }
            : {}),
          ...(contractorHaul
            ? {
                hauledLotId: haulLotId,
                hauledBushels: haulBushels,
                dest: haulDest,
              }
            : {}),
          effect: effectNote,
          ...(baleLotId === null ? {} : { baleLotId }),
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
