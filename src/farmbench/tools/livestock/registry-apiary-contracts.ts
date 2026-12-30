/** Implements tool actions for inspecting and accepting apiary pollination contracts. */

import { uniqueNoticeId } from '../../core/ids.ts';
import { canonicalPollinationFactor } from '../../engine/agronomy-field-weather.ts';
import {
  pollinationDepositOnceKey,
  pollinationDepositPostedCents,
  pollinationDepositRefundOnceKey,
  pollinationOfferKey,
} from '../../engine/apiary-booking-fee.ts';
import {
  type ApiaryPollinationContract,
  activePollinationContractColonyIds,
  apiaryBloomActive,
  effectiveHives,
  hiveMoveStress,
  POLLINATION_BOOKING_FEE_SHARE,
  pollinationContractIsInternal,
  pollinationOfferFeeCentsPerHive,
  pollinationSensitivity,
  rentedHivesForField,
  requiredHivesPerAcre,
} from '../../engine/bees.ts';
import { floweringHeatGroup } from '../../engine/crop-zones.ts';
import { droughtActiveForState } from '../../engine/events.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postOnceKeyedLedgerEntry,
} from '../../engine/ledger.ts';
import { gddForDay, stageForStandGdd } from '../../engine/phenology.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { floweringHeatRecordedFactor } from '../../engine/timing-curves.ts';
import { droughtSeverityForState } from '../../engine/water-rights.ts';
import { weatherForRunDay, weatherForStateRead } from '../../engine/weather.ts';
import { effectiveWorkWindowSmokeIndex } from '../../engine/work-windows.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';
import { withHiveMoveStressNotice } from './registry-apiary-upkeep.ts';

export interface PollinationOffer {
  readonly offerId: string;
  readonly yearIndex: number;
  readonly startDay: number;
  readonly endDay: number;
  readonly feeCentsPerHive: number;
  readonly maxHives: number;
  readonly counterpartyId?: string;
  readonly counterpartyName?: string;
  readonly fieldId?: string;
  readonly cropId?: string;
  readonly settlementRisk: string;
  readonly observationOnly?: boolean;
  readonly acres?: number;
  readonly requiredHives?: number;
  readonly requiredHivesPerAcre?: number;
  readonly coverageAtMaxHives?: number;
  readonly yieldDeltaPctAtFullCoverage?: number;
  readonly feeBasis?: string;
  readonly advisory?: string;
}

type FieldedContract = ApiaryPollinationContract & {
  readonly fieldId?: string;
  readonly cropId?: string;
};

type Stand = NonNullable<FarmState['fields'][number]['cropStand']>;

function boundedDay(day: number): number {
  return Math.max(1, Math.min(365, Math.round(day)));
}

/**
 * Days after today until the stand crosses a GDD threshold, walking the run's
 * seasonal weather instead of extrapolating today's daily rate for the whole
 * remaining season. Returns 0 when the stand has already crossed.
 */
function gddDaysAhead(input: {
  readonly state: FarmState;
  readonly stand: Stand;
  readonly seed: string;
  readonly yearIndex: number;
  readonly today: number;
  readonly targetGdd: number;
}): number {
  const { stand, state, today } = input;
  if (stand.gddAccrued >= input.targetGdd) return 0;
  let accrued = stand.gddAccrued;
  let offset = 0;
  while (accrued < input.targetGdd && offset < 365) {
    offset += 1;
    const absoluteDay = today + offset;
    const day = ((absoluteDay - 1) % 365) + 1;
    const dayYear = input.yearIndex + Math.floor((absoluteDay - 1) / 365);
    const weather = weatherForRunDay({
      seed: input.seed,
      ...(state.climate === undefined ? {} : { climate: state.climate }),
      yearIndex: dayYear,
      day,
    });
    accrued += gddForDay(
      stand.baseTempC,
      weather.tMinC,
      weather.tMaxC,
      stand.upperTempC ?? Number.POSITIVE_INFINITY,
    );
  }
  return offset;
}

/** Projects the 50–70% of maturity GDD bloom window from the stand's own GDD. */
function projectedBloomWindow(input: {
  readonly state: FarmState;
  readonly stand: Stand;
  readonly seed: string;
  readonly yearIndex: number;
  readonly today: number;
}): { readonly startDay: number; readonly endDay: number } {
  const startOffset = gddDaysAhead({
    ...input,
    targetGdd: input.stand.gddTarget * 0.5,
  });
  const endOffset = gddDaysAhead({
    ...input,
    targetGdd: input.stand.gddTarget * 0.7,
  });
  const startDay = boundedDay(
    input.today + (startOffset > 0 ? startOffset : -7),
  );
  const endDay = boundedDay(
    Math.max(startDay, input.today + (endOffset > 0 ? endOffset : 14)),
  );
  return {
    startDay: Math.min(startDay, endDay),
    endDay: Math.max(startDay, endDay),
  };
}

/** Builds crop-bloom-timed offers, falling back to the catalog nectar season. */
function pollinationOffers(
  state: FarmState,
  context?: ToolInvocationContext,
  fieldId?: string,
  cropId?: string,
): PollinationOffer[] {
  const rules = context?.catalog?.apiary.colony;
  if (rules === undefined) return [];
  const contracts = state.apiaryContracts ?? [];
  const seed = typeof context?.seed === 'string' ? context.seed : '';
  const weatherSeed = seed.length > 0 ? seed : 'farmbench';
  const currentYear = state.clock.yearIndex;
  const today = state.clock.day;
  const bloomWindows = state.fields
    .filter((field) => fieldId === undefined || field.id === fieldId)
    .flatMap((field) => {
      const stand = field.cropStand;
      if (stand === undefined) return [];
      // A failed stand cannot pollinate: it publishes no offer.
      if (stand.stage === 'failed') return [];
      if (cropId !== undefined && stand.cropId !== cropId) return [];
      if (pollinationSensitivity(stand.cropId) <= 0) return [];
      try {
        const { startDay, endDay } = projectedBloomWindow({
          state,
          stand,
          seed: weatherSeed,
          yearIndex: currentYear,
          today,
        });
        const stage =
          stand.stage === 'flowering'
            ? 'flowering'
            : stageForStandGdd(stand, stand.gddAccrued, stand.gddTarget);
        return [
          {
            fieldId: field.id,
            cropId: stand.cropId,
            startDay,
            endDay,
            observationOnly: startDay <= today,
            acres: field.acres,
            requiredHives: Math.ceil(
              field.acres * requiredHivesPerAcre(stand.cropId),
            ),
            requiredHivesPerAcre: requiredHivesPerAcre(stand.cropId),
            projected: stage !== 'flowering',
            settlementRisk:
              stage === 'flowering'
                ? 'crop in bloom'
                : endDay < state.clock.day
                  ? 'projected window elapsed'
                  : `projected bloom from ${stage}`,
          },
        ];
      } catch {
        return [];
      }
    });
  const startDay = rules.nectar_season_start_day;
  const endDay = rules.nectar_season_end_day;
  const calendarBloom =
    fieldId === undefined &&
    cropId === undefined &&
    startDay <= endDay &&
    today >= startDay &&
    today <= endDay;
  const projectedThisYear =
    calendarBloom ||
    (startDay <= endDay && today < startDay) ||
    bloomWindows.some((window) => window.endDay >= today);
  let yearIndex = projectedThisYear ? currentYear : currentYear + 1;
  if (contracts.some((contract) => contract.yearIndex === yearIndex)) {
    yearIndex += 1;
  }
  if (yearIndex > currentYear + 1) return [];
  const reserved = new Set(
    contracts
      .filter(
        (contract) =>
          contract.status === 'accepted' && contract.yearIndex === yearIndex,
      )
      .flatMap((contract) => contract.colonyIds),
  );
  const maxHives = state.apiary.filter(
    (entry) =>
      entry.colony.population > 0 &&
      entry.colony.healthPct > 0 &&
      !reserved.has(entry.colony.id),
  ).length;
  if (maxHives === 0) return [];
  // The farm is the beekeeper in this market: it rents its own colonies out.
  // The district beekeeper neighbour is the named counterparty on every offer
  // (and on the accepted contract) so `inspect_contracts` says who is on the
  // other side instead of leaving the identity implicit.
  const beekeeperNeighbour = state.neighbours?.find(
    (neighbour) => neighbour.kind === 'beekeeper',
  );
  const counterparty =
    beekeeperNeighbour === undefined
      ? {}
      : {
          counterpartyId: beekeeperNeighbour.id,
          counterpartyName: beekeeperNeighbour.name,
        };
  const feeCentsPerHive = pollinationOfferFeeCentsPerHive(seed, yearIndex);
  const feeBasis = `feeCentsPerHive is a ceiling: settlement scales by delivered colonies, coverage, forage, anthesis heat and bloom overlap, floored at the ${Math.round(POLLINATION_BOOKING_FEE_SHARE * 100)}% booking fee`;
  const coverageFor = (
    requiredHives: number | undefined,
    offerCropId: string | undefined,
  ): {
    readonly coverageAtMaxHives: number;
    readonly yieldDeltaPctAtFullCoverage?: number;
  } => {
    const coverage =
      requiredHives !== undefined && requiredHives > 0
        ? Math.min(1, maxHives / requiredHives)
        : 1;
    const sensitivity =
      offerCropId === undefined ? 0 : pollinationSensitivity(offerCropId);
    return {
      coverageAtMaxHives: Math.round(coverage * 1000) / 1000,
      ...(sensitivity > 0
        ? {
            yieldDeltaPctAtFullCoverage:
              Math.round(0.15 * sensitivity * 1000) / 10,
          }
        : {}),
    };
  };
  // An offer whose booking deposit was refunded was cancelled: it stays out
  // of the published list instead of being advertised forever.
  const refunded = (offerId: string): boolean =>
    hasLedgerOnceKey(state.ledger, pollinationDepositRefundOnceKey(offerId));
  if (bloomWindows.length > 0) {
    return bloomWindows
      .map((window) => ({
        offerId: `POLL-${yearIndex}-${window.fieldId}`,
        yearIndex,
        startDay: window.startDay,
        endDay: window.endDay,
        feeCentsPerHive,
        maxHives,
        ...counterparty,
        fieldId: window.fieldId,
        cropId: window.cropId,
        acres: window.acres,
        requiredHives: window.requiredHives,
        requiredHivesPerAcre: window.requiredHivesPerAcre,
        ...coverageFor(window.requiredHives, window.cropId),
        feeBasis,
        ...(window.observationOnly ? { observationOnly: true } : {}),
        ...(window.projected && !window.observationOnly
          ? {
              advisory:
                'projected bloom window: re-check manage_bees action=offers before bloom; the window moves as GDD accrues',
            }
          : {}),
        settlementRisk: window.settlementRisk,
      }))
      .filter((offer) => !refunded(offer.offerId));
  }
  if (fieldId !== undefined || cropId !== undefined) return [];
  if (startDay > endDay) return [];
  return (
    [
      {
        offerId: `POLL-${yearIndex}`,
        yearIndex,
        startDay,
        endDay,
        feeCentsPerHive,
        maxHives,
        ...counterparty,
        feeBasis,
        ...(calendarBloom ? { observationOnly: true } : {}),
        settlementRisk: apiaryBloomActive(today)
          ? 'calendar bloom fallback'
          : 'nectar season fallback',
      },
    ] as const
  ).filter((offer) => !refunded(offer.offerId));
}

/**
 * Next pollination offer for a state/filter: the published symbol the
 * environmental readiness prompt names. Returns undefined when no offer is
 * available for the filter.
 */
export function nextPollinationOffer(
  state: FarmState,
  context?: ToolInvocationContext,
  fieldId?: string,
  cropId?: string,
): PollinationOffer | undefined {
  return pollinationOffers(state, context, fieldId, cropId)[0];
}

// @lat: [[tool-plumbing#Tool plumbing#Bees and apiary]]
/** Applies the requested changes to apiary contracts and reports the resulting state. */
export function manageApiaryContracts(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const action = stringArg(input, 'action');
  if (action === 'inspect_contracts') {
    const weather = weatherForStateRead({
      seed: context?.seed ?? state.configId,
      climate: state.climate,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      ...(state.events === undefined ? {} : { events: state.events }),
      tick: state.clock.ticks,
    });
    const fieldById = new Map(state.fields.map((field) => [field.id, field]));
    const foragingIds = activePollinationContractColonyIds(
      state.apiaryContracts,
      state.clock.yearIndex,
      state.clock.day,
    );
    const droughtActive = droughtActiveForState(state, state.clock);
    const droughtSeverity = droughtActive
      ? droughtSeverityForState(state)
      : 0;
    const smokeIndex =
      effectiveWorkWindowSmokeIndex(state, state.clock.ticks) ?? 0;
    const contracts = (state.apiaryContracts ?? []).map((contract) => {
      if (contract.realizedPollinationFactor !== undefined) {
        return {
          ...contract,
          pollination: {
            factor: contract.realizedPollinationFactor,
            basis: 'settled' as const,
          },
        };
      }
      if (contract.status !== 'accepted' || weather === undefined) {
        return contract;
      }
      const field =
        contract.fieldId === undefined
          ? undefined
          : fieldById.get(contract.fieldId);
      const cropId = contract.cropId ?? field?.cropStand?.cropId;
      const acres = contract.acres ?? field?.acres;
      if (cropId === undefined || acres === undefined) return contract;
      const hives =
        effectiveHives(state.apiary, foragingIds) +
        (contract.fieldId === undefined
          ? 0
          : rentedHivesForField(
              state,
              contract.fieldId,
              state.clock.yearIndex,
              state.clock.day,
            ));
      const heatGroup = floweringHeatGroup(cropId);
      const floweringHeatFactor =
        heatGroup === undefined
          ? 1
          : floweringHeatRecordedFactor(
              heatGroup.crop,
              field?.cropStand?.floweringHotDays ?? 0,
            );
      const factor = canonicalPollinationFactor({
        cropId,
        effectiveHives: hives,
        acres,
        tMinC: weather.tMinC,
        tMaxC: weather.tMaxC,
        windMs: weather.windMs,
        precipMm: weather.precipMm,
        floweringHeatFactor,
        smokeIndex,
        droughtSeverity,
      });
      return {
        ...contract,
        pollination: {
          factor: Math.round(factor * 10_000) / 10_000,
          basis: 'live-day' as const,
          effectiveHives: hives,
          acres,
          cropId,
        },
      };
    });
    return {
      state,
      code: 'OK',
      data: { contracts },
    };
  }
  if (action === 'offers') {
    if (context?.catalog?.apiary.colony === undefined) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { reason: 'apiary contract catalog is unavailable' },
      };
    }
    const fieldId = stringArg(input, 'fieldId');
    const cropId = stringArg(input, 'cropId');
    const offers = pollinationOffers(
      state,
      context,
      fieldId === '' ? undefined : fieldId,
      cropId === '' ? undefined : cropId,
    );
    if (
      offers.length === 0 &&
      context.catalog.apiary.colony.nectar_season_start_day >
        context.catalog.apiary.colony.nectar_season_end_day
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { reason: 'apiary nectar-season window is invalid' },
      };
    }
    if (offers.length === 0) {
      const reserved = new Set(
        (state.apiaryContracts ?? [])
          .filter((contract) => contract.status === 'accepted')
          .flatMap((contract) => contract.colonyIds),
      );
      const liveUnreserved = state.apiary.filter(
        (entry) =>
          entry.colony.population > 0 &&
          entry.colony.healthPct > 0 &&
          !reserved.has(entry.colony.id),
      ).length;
      const accepted = (state.apiaryContracts ?? []).find(
        (contract) => contract.status === 'accepted',
      );
      return {
        state,
        code: 'OK',
        data: {
          offers,
          reason:
            liveUnreserved === 0
              ? 'no live unreserved colonies for pollination offers'
              : accepted !== undefined
                ? 'an accepted pollination contract already reserves the apiary'
                : 'no bloom window or nectar season matches this field/crop filter',
          enablingTool: liveUnreserved === 0 ? 'manage_bees' : 'get_fields',
          ...(accepted === undefined
            ? {}
            : { existingContractId: accepted.id }),
        },
      };
    }
    return { state, code: 'OK', data: { offers } };
  }
  if (action === 'cancel_contract') {
    const contractId = stringArg(input, 'contractId');
    const contracts = state.apiaryContracts ?? [];
    const contract = contracts.find((candidate) => candidate.id === contractId);
    if (contract === undefined) {
      return {
        state,
        code: 'NOT_FOUND',
        data: { contractId, reason: 'pollination contract is unavailable' },
      };
    }
    if (contract.status !== 'accepted') {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { contractId, reason: 'pollination contract is already settled' },
      };
    }
    // A contract for a later year is cancellable now: it reserves colonies
    // without any work having started. Only an elapsed (or current, ended)
    // window refuses.
    const windowStarted =
      contract.yearIndex < state.clock.yearIndex ||
      (contract.yearIndex === state.clock.yearIndex &&
        state.clock.day >= contract.endDay);
    if (windowStarted) {
      return {
        state,
        code: 'POLLINATION_WINDOW_ELAPSED',
        data: {
          contractId,
          yearIndex: contract.yearIndex,
          startDay: contract.startDay,
          endDay: contract.endDay,
        },
      };
    }
    const released = new Set(contract.colonyIds);
    // Release only the contract's field binding: a seam that predates the
    // contract keeps its own site/stand details instead of being deleted
    // wholesale. A bare colonyId+fieldId seam is dropped when it is released.
    const apiarySeams = state.apiarySeams?.flatMap((seam) => {
      if (!released.has(seam.colonyId)) return [seam];
      const { fieldId: _fieldId, ...rest } = seam;
      void _fieldId;
      return Object.keys(rest).length > 1 ? [rest as typeof seam] : [];
    });
    // Reverse the advance exactly once: acceptance posted debit cash /
    // credit custom_work, so the refund posts debit custom_work / credit cash
    // under a retained once-key. The posted deposit is read from the ledger;
    // the contract marker is only a legacy fallback.
    const depositCents =
      pollinationDepositPostedCents(state.ledger, contract.id) ??
      (contract.feePosted === true ? (contract.feeDepositCents ?? 0) : 0);
    const refund =
      depositCents > 0
        ? postOnceKeyedLedgerEntry(
            state.ledger,
            state.clock,
            `Apiary pollination booking deposit refund: ${contract.id}`,
            [
              {
                accountId: 'custom_work',
                direction: 'debit',
                amountCents: depositCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: depositCents,
              },
            ],
            pollinationDepositRefundOnceKey(contract.id),
          )
        : { ledger: state.ledger, posted: false };
    return {
      state: {
        ...state,
        ...(refund.ledger === state.ledger
          ? {}
          : {
              ledger: refund.ledger,
              finance: {
                ...state.finance,
                cashCents: accountBalanceCents(refund.ledger, 'cash'),
              },
            }),
        apiaryContracts: contracts.filter(
          (candidate) => candidate.id !== contractId,
        ),
        ...(apiarySeams === undefined ? {} : { apiarySeams }),
      },
      code: 'CONTRACT_CANCELLED',
      data: {
        contractId,
        colonyIds: contract.colonyIds,
        cancellationFeeCents: 0,
        feePolicy: refund.posted ? 'deposit_refunded' : 'none',
        refundedCents: refund.posted ? depositCents : 0,
        ...(input['cancelFeeCents'] === undefined
          ? {}
          : { ignoredArgs: ['cancelFeeCents'] }),
      },
    };
  }
  if (action === 'accept_contract') {
    const offerId = stringArg(input, 'offerId');
    const hiveCount = numberArg(input, 'hiveCount');
    const fieldId = stringArg(input, 'fieldId');
    const cropId = stringArg(input, 'cropId');
    // `fieldId` is the accept binding target, not a filter: filtering here
    // would hide a field-less calendar offer that the caller wants to bind.
    const currentOffers = pollinationOffers(
      state,
      context,
      undefined,
      cropId === '' ? undefined : cropId,
    );
    const offer = currentOffers.find(
      (candidate) => candidate.offerId === offerId,
    );
    if (offer === undefined) {
      const requestedKey = pollinationOfferKey(offerId);
      const stale =
        requestedKey === undefined
          ? undefined
          : currentOffers.find(
              (candidate) =>
                pollinationOfferKey(candidate.offerId) === requestedKey,
            );
      if (stale !== undefined) {
        return {
          state,
          code: 'STALE_OFFER',
          data: {
            offerId,
            freshOfferId: stale.offerId,
            reason: 'pollination window shifted; retry with freshOfferId',
          },
        };
      }
      if (
        (state.apiaryContracts ?? []).some(
          (prior) =>
            prior.status === 'accepted' &&
            prior.yearIndex === state.clock.yearIndex,
        )
      ) {
        return {
          state,
          code: 'DUPLICATE_YEAR',
          data: { offerId, yearIndex: state.clock.yearIndex },
        };
      }
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { offerId, reason: 'pollination offer is unavailable' },
      };
    }
    if (
      offer.observationOnly === true ||
      (offer.yearIndex === state.clock.yearIndex &&
        offer.startDay <= state.clock.day)
    ) {
      return {
        state,
        code: 'POLLINATION_WINDOW_ELAPSED',
        data: {
          offerId: offer.offerId,
          startDay: offer.startDay,
          reason: 'pollination window has started; accept before bloom',
        },
      };
    }
    if (!Number.isSafeInteger(hiveCount) || hiveCount <= 0) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { hiveCount, reason: 'hiveCount must be a positive integer' },
      };
    }
    if (hiveCount > offer.maxHives) {
      return {
        state,
        code: 'OVER_CAPACITY',
        data: { hiveCount, maxHives: offer.maxHives },
      };
    }
    // A field-less offer accepted with no `fieldId` is the documented paid
    // rent-out path: the farm rents its colonies out without a farm field
    // binding. A farm-field binding stays an internal service (BEE-C1), and a
    // supplied unknown field id stays a typo guard.
    const requestedFieldId = fieldId === '' ? undefined : fieldId;
    const bindingFieldId = offer.fieldId ?? requestedFieldId;
    const boundField =
      bindingFieldId === undefined
        ? undefined
        : state.fields.find((field) => field.id === bindingFieldId);
    if (bindingFieldId !== undefined && boundField === undefined) {
      return {
        state,
        code: 'UNKNOWN_FIELD',
        data: { fieldId: bindingFieldId, enablingTool: 'get_fields' },
      };
    }
    if (boundField?.cropStand?.stage === 'failed') {
      return {
        state,
        code: 'PRECONDITION_FAILED',
        data: {
          fieldId: bindingFieldId,
          reason:
            'the bound stand has failed; terminate or replant it before pollination',
          enablingTool: 'terminate_crop',
        },
      };
    }
    const reserved = new Set(
      (state.apiaryContracts ?? [])
        .filter(
          (prior) =>
            prior.status === 'accepted' && prior.yearIndex === offer.yearIndex,
        )
        .flatMap((prior) => prior.colonyIds),
    );
    const colonyIds = state.apiary
      .filter(
        (entry) =>
          entry.colony.population > 0 &&
          entry.colony.healthPct > 0 &&
          !reserved.has(entry.colony.id),
      )
      .slice(0, hiveCount)
      .map((entry) => entry.colony.id);
    if (colonyIds.length !== hiveCount) {
      return {
        state,
        code: 'NO_LIVING_COLONIES',
        data: { hiveCount, availableHives: colonyIds.length },
      };
    }
    if (
      (state.apiaryContracts ?? []).some(
        (prior) =>
          prior.id === offer.offerId ||
          pollinationOfferKey(prior.id) === pollinationOfferKey(offer.offerId),
      ) ||
      hasLedgerOnceKey(state.ledger, pollinationDepositOnceKey(offer.offerId))
    ) {
      return {
        state,
        code: 'DUPLICATE_YEAR',
        data: {
          offerId: offer.offerId,
          reason: 'this pollination offer is already booked',
        },
      };
    }
    // The farm's own field pollinated by the farm's own colonies is an
    // internal service: no deposit, no fee and no cash leg (BEE-C1).
    const internalPollination = pollinationContractIsInternal(state, {
      fieldId: bindingFieldId,
    });
    const feeDepositCents = internalPollination
      ? 0
      : Math.round(
          offer.feeCentsPerHive *
            colonyIds.length *
            POLLINATION_BOOKING_FEE_SHARE,
        );
    if (feeDepositCents > 0 && state.finance.cashCents < feeDepositCents) {
      return {
        state,
        code: 'INSUFFICIENT_FUNDS',
        data: {
          requiredCents: feeDepositCents,
          enablingTool: 'sell_product',
          alternativeTool: 'borrow_operating_line',
        },
      };
    }
    const coverageShortfall =
      offer.requiredHives === undefined
        ? 0
        : Math.max(0, offer.requiredHives - hiveCount);
    const contract: FieldedContract = {
      id: offer.offerId,
      yearIndex: offer.yearIndex,
      startDay: offer.startDay,
      endDay: offer.endDay,
      feeCentsPerHive: offer.feeCentsPerHive,
      colonyIds,
      acceptedYearIndex: state.clock.yearIndex,
      acceptedDay: state.clock.day,
      status: 'accepted',
      direction: internalPollination ? 'internal' : 'rent-out',
      settlementRisk: offer.settlementRisk,
      ...(offer.counterpartyId === undefined
        ? {}
        : { counterpartyId: offer.counterpartyId }),
      ...(offer.counterpartyName === undefined
        ? {}
        : { counterpartyName: offer.counterpartyName }),
      feePosted: !internalPollination,
      feeDepositCents,
      ...(offer.acres === undefined ? {} : { acres: offer.acres }),
      ...(offer.requiredHives === undefined
        ? {}
        : {
            requiredHives: offer.requiredHives,
            coverageShortfall,
          }),
      ...(bindingFieldId === undefined ? {} : { fieldId: bindingFieldId }),
      ...(offer.cropId === undefined ? {} : { cropId: offer.cropId }),
    };
    // A rented colony is relocated onto the contracted field at signing. The
    // relocation is a hive move: without a briefed `plan_move`/standPlanId it
    // costs colony health and files a notice instead of teleporting for free.
    const seams = [...(state.apiarySeams ?? [])];
    let apiary = [...state.apiary];
    let notices = [...state.notices];
    let hiveMovePlans = [...(state.hiveMovePlans ?? [])];
    const relocatedColonies: string[] = [];
    const hiveMoveStressEvents: {
      readonly colonyId: string;
      readonly healthLoss: number;
      readonly planned: boolean;
    }[] = [];
    if (bindingFieldId !== undefined) {
      for (const colonyId of colonyIds) {
        const index = seams.findIndex((seam) => seam.colonyId === colonyId);
        const existing = index >= 0 ? seams[index] : undefined;
        if (existing?.fieldId === bindingFieldId) continue;
        const movePlanIndex = hiveMovePlans.findIndex(
          (plan) =>
            plan.colonyId === colonyId &&
            (plan.forageTarget === bindingFieldId ||
              plan.contractId === offer.offerId),
        );
        const movePlan =
          movePlanIndex >= 0 ? hiveMovePlans[movePlanIndex] : undefined;
        const planned =
          movePlan !== undefined || existing?.standPlanId !== undefined;
        const stress = hiveMoveStress({
          planned,
          nightMove: movePlan?.nightMove,
          phase: state.clock.phase,
        });
        relocatedColonies.push(colonyId);
        if (stress.healthLoss > 0) {
          hiveMoveStressEvents.push({
            colonyId,
            healthLoss: stress.healthLoss,
            planned,
          });
          apiary = apiary.map((entry) =>
            entry.colony.id === colonyId
              ? {
                  ...entry,
                  colony: {
                    ...entry.colony,
                    healthPct: Math.max(
                      0,
                      entry.colony.healthPct - stress.healthLoss,
                    ),
                  },
                }
              : entry,
          );
          notices = withHiveMoveStressNotice(
            notices,
            state.clock,
            colonyId,
            stress,
          );
        }
        if (movePlanIndex >= 0) {
          hiveMovePlans = hiveMovePlans.filter(
            (_, planIndex) => planIndex !== movePlanIndex,
          );
        }
        const nextSeam = {
          ...(existing ?? {}),
          colonyId,
          fieldId: bindingFieldId,
          ...(movePlan === undefined ? {} : { standPlanId: movePlan.id }),
        };
        if (index >= 0) seams[index] = nextSeam;
        else seams.push(nextSeam);
      }
    }
    if (coverageShortfall > 0 && offer.requiredHives !== undefined) {
      notices = [
        ...notices,
        {
          id: uniqueNoticeId(
            `NOTICE-POLLINATION-SHORTFALL-${contract.id}-${state.clock.yearIndex}`,
            notices,
          ),
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
          phase: state.clock.phase,
          code: 'POLLINATION_COVERAGE_SHORTFALL',
          message: `pollination contract ${contract.id} books ${hiveCount} of ${offer.requiredHives} required hives; settlement coverage is ${(Math.min(1, hiveCount / offer.requiredHives)).toFixed(2)}`,
          enablingTool: 'manage_bees',
        },
      ];
    }
    const deposit =
      feeDepositCents > 0
        ? postOnceKeyedLedgerEntry(
            state.ledger,
            state.clock,
            `Apiary pollination booking deposit: ${contract.id}`,
            [
              {
                accountId: 'cash',
                direction: 'debit',
                amountCents: feeDepositCents,
              },
              {
                accountId: 'custom_work',
                direction: 'credit',
                amountCents: feeDepositCents,
              },
            ],
            pollinationDepositOnceKey(contract.id),
          )
        : { ledger: state.ledger, posted: false };
    const ledger = deposit.ledger;
    if (feeDepositCents > 0 && !deposit.posted) {
      return {
        state,
        code: 'DUPLICATE_YEAR',
        data: {
          offerId: offer.offerId,
          reason: 'booking fee deposit is already posted',
        },
      };
    }
    return {
      state: {
        ...state,
        ...(ledger === state.ledger
          ? {}
          : {
              ledger,
              finance: {
                ...state.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              },
            }),
        apiaryContracts: [...(state.apiaryContracts ?? []), contract],
        ...(seams.length === (state.apiarySeams ?? []).length &&
        seams.every((seam, index) => seam === (state.apiarySeams ?? [])[index])
          ? {}
          : { apiarySeams: seams }),
        ...(apiary.every((entry, index) => entry === state.apiary[index])
          ? {}
          : { apiary }),
        ...(hiveMovePlans.length === (state.hiveMovePlans ?? []).length
          ? {}
          : { hiveMovePlans }),
        ...(notices.length === state.notices.length ? {} : { notices }),
      },
      code: 'OK',
      data: {
        contract,
        apiarySeams: seams,
        settlementDueDay: offer.endDay,
        feePosted: !internalPollination,
        feeDepositCents,
        ...(relocatedColonies.length === 0
          ? {}
          : {
              relocatedColonies,
              hiveMoveStress: hiveMoveStressEvents,
              hiveMoveHealthLoss: hiveMoveStressEvents.reduce(
                (total, event) => total + event.healthLoss,
                0,
              ),
            }),
        ...(coverageShortfall > 0
          ? {
              coverageShortfall,
              coverageShortfallNote:
                'booked hives cover only part of the crop requirement; settlement coverage scales the fee factor',
            }
          : {}),
      },
    };
  }
  return { state, code: 'VALIDATION_ERROR', data: { action } };
}
