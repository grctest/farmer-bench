/** Implements tool actions for inspecting and accepting apiary pollination contracts. */

import { uniform } from '../../core/rng.ts';
import {
  pollinationDepositOnceKey,
  pollinationDepositPostedCents,
  pollinationDepositRefundOnceKey,
  pollinationOfferKey,
} from '../../engine/apiary-booking-fee.ts';
import {
  type ApiaryPollinationContract,
  apiaryBloomActive,
  POLLINATION_BOOKING_FEE_SHARE,
  pollinationContractIsInternal,
  pollinationSensitivity,
  requiredHivesPerAcre,
} from '../../engine/bees.ts';
import { calibratedPollinationFeeCentsPerHive } from '../../engine/calibrated-livestock.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postOnceKeyedLedgerEntry,
} from '../../engine/ledger.ts';
import { gddForDay, stageForGdd } from '../../engine/phenology.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { weatherForRunDay } from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';

interface PollinationOffer {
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
}

type FieldedContract = ApiaryPollinationContract & {
  readonly fieldId?: string;
  readonly cropId?: string;
};

function boundedDay(day: number): number {
  return Math.max(1, Math.min(365, Math.round(day)));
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
        const weather = weatherForRunDay({
          seed: seed.length > 0 ? seed : 'farmbench',
          climate: state.climate,
          yearIndex: currentYear,
          day: today,
        });
        const dailyGdd = Math.max(
          1,
          gddForDay(
            stand.baseTempC,
            weather.tMinC,
            weather.tMaxC,
            stand.upperTempC ?? Number.POSITIVE_INFINITY,
          ),
        );
        const startOffset = Math.ceil(
          (stand.gddTarget * 0.5 - stand.gddAccrued) / dailyGdd,
        );
        const endOffset = Math.ceil(
          (stand.gddTarget * 0.7 - stand.gddAccrued) / dailyGdd,
        );
        const startDay = boundedDay(
          state.clock.day + (startOffset > 0 ? startOffset : -7),
        );
        const endDay = boundedDay(
          Math.max(
            startDay,
            state.clock.day + (endOffset > 0 ? endOffset : 14),
          ),
        );
        const stage =
          stand.stage === 'flowering'
            ? 'flowering'
            : stageForGdd(stand.gddAccrued, stand.gddTarget);
        return [
          {
            fieldId: field.id,
            cropId: stand.cropId,
            startDay: Math.min(startDay, endDay),
            endDay: Math.max(startDay, endDay),
            observationOnly: Math.min(startDay, endDay) <= today,
            acres: field.acres,
            requiredHives: Math.ceil(
              field.acres * requiredHivesPerAcre(stand.cropId),
            ),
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
  const bidFactor =
    seed.length > 0
      ? 0.9 + uniform(seed, 'apiary', yearIndex, 'pollination-bid', 0) * 0.2
      : 1;
  const feeCentsPerHive = Math.max(
    1,
    Math.round(calibratedPollinationFeeCentsPerHive() * bidFactor),
  );
  // An offer whose booking deposit was refunded was cancelled: it stays out
  // of the published list instead of being advertised forever.
  const refunded = (offerId: string): boolean =>
    hasLedgerOnceKey(state.ledger, pollinationDepositRefundOnceKey(offerId));
  if (bloomWindows.length > 0) {
    return bloomWindows
      .map((window) => ({
      offerId: `POLL-${yearIndex}-${window.fieldId}-${window.startDay}-${window.endDay}`,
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
      ...(window.observationOnly ? { observationOnly: true } : {}),
        settlementRisk: window.settlementRisk,
      }))
      .filter((offer) => !refunded(offer.offerId));
  }
  if (fieldId !== undefined || cropId !== undefined) return [];
  if (startDay > endDay) return [];
  return (
    [
      {
        offerId: `POLL-${yearIndex}-${startDay}-${endDay}`,
      yearIndex,
      startDay,
      endDay,
      feeCentsPerHive,
      maxHives,
      ...counterparty,
      ...(calendarBloom ? { observationOnly: true } : {}),
      settlementRisk: apiaryBloomActive(today)
        ? 'calendar bloom fallback'
          : 'nectar season fallback',
      },
    ] as const
  ).filter((offer) => !refunded(offer.offerId));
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
    return {
      state,
      code: 'OK',
      data: { contracts: state.apiaryContracts ?? [] },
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
          ...(accepted === undefined ? {} : { existingContractId: accepted.id }),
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
    // A contract with no field binding can never deliver pollination: the
    // accept `fieldId` is a binding target, not only an offer filter.
    const requestedFieldId = fieldId === '' ? undefined : fieldId;
    const bindingFieldId = offer.fieldId ?? requestedFieldId;
    if (bindingFieldId === undefined) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          offerId: offer.offerId,
          reason:
            'this offer names no field; pass fieldId so the colonies can deliver pollination',
          enablingTool: 'get_fields',
        },
      };
    }
    const boundField = state.fields.find(
      (field) => field.id === bindingFieldId,
    );
    if (boundField === undefined) {
      return {
        state,
        code: 'UNKNOWN_FIELD',
        data: { fieldId: bindingFieldId, enablingTool: 'get_fields' },
      };
    }
    if (boundField.cropStand?.stage === 'failed') {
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
        (prior) => prior.id === offer.offerId,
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
            coverageShortfall: Math.max(0, offer.requiredHives - hiveCount),
          }),
      fieldId: bindingFieldId,
      ...(offer.cropId === undefined ? {} : { cropId: offer.cropId }),
    };
    // A rented colony must be briefed onto the contracted field at signing;
    // otherwise settlement pays for a service no crop ever received (HF-6).
    const seams = [...(state.apiarySeams ?? [])];
    for (const colonyId of colonyIds) {
      const index = seams.findIndex((seam) => seam.colonyId === colonyId);
      if (index >= 0) {
        seams[index] = {
          ...(seams[index] as (typeof seams)[number]),
          fieldId: bindingFieldId,
        };
      } else {
        seams.push({ colonyId, fieldId: bindingFieldId });
      }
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
      },
      code: 'OK',
      data: {
        contract,
        apiarySeams: seams,
        settlementDueDay: offer.endDay,
        feePosted: !internalPollination,
        feeDepositCents,
      },
    };
  }
  return { state, code: 'VALIDATION_ERROR', data: { action } };
}
