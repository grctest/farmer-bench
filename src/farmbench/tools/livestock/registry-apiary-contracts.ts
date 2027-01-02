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
  type PollinationOffer,
  pollinationOffers,
} from '../../engine/apiary-contracts.ts';
import {
  type ApiaryPollinationContract,
  activePollinationContractColonyIds,
  effectiveHives,
  effectiveHivesForField,
  hiveMoveStress,
  POLLINATION_BOOKING_FEE_SHARE,
  pollinationContractIsInternal,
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
import { perennialBlockBloomWindow } from '../../engine/perennial-blocks.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { floweringHeatRecordedFactor } from '../../engine/timing-curves.ts';
import { droughtSeverityForState } from '../../engine/water-rights.ts';
import { weatherForStateRead } from '../../engine/weather.ts';
import { effectiveWorkWindowSmokeIndex } from '../../engine/work-windows.ts';
import {
  asRecord,
  numberArg,
  stringArg,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';
import { withHiveMoveStressNotice } from './registry-apiary-upkeep.ts';

/**
 * Adapter from the tool's invocation context to the engine offer generator:
 * the engine owns the offer terms, the tool only supplies the loaded catalog
 * nectar-season rules and the run seed.
 */
function offersForToolContext(
  state: FarmState,
  context: ToolInvocationContext | undefined,
  fieldId?: string,
  cropId?: string,
): PollinationOffer[] {
  const rules = context?.catalog?.apiary.colony;
  return pollinationOffers({
    state,
    ...(rules === undefined ? {} : { rules }),
    ...(typeof context?.seed === 'string' ? { seed: context.seed } : {}),
    ...(fieldId === undefined ? {} : { fieldId }),
    ...(cropId === undefined ? {} : { cropId }),
  });
}

/**
 * Next pollination offer for a state/filter: the published symbol the
 * environmental readiness prompt names. Returns undefined when no offer is
 * available for the filter. Delegates to the engine generator.
 */
export function nextPollinationOffer(
  state: FarmState,
  context?: ToolInvocationContext,
  fieldId?: string,
  cropId?: string,
): PollinationOffer | undefined {
  return offersForToolContext(state, context, fieldId, cropId)[0];
}

export type { PollinationOffer };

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
    const droughtSeverity = droughtActive ? droughtSeverityForState(state) : 0;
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
        (contract.fieldId === undefined
          ? effectiveHives(state.apiary, foragingIds)
          : effectiveHivesForField(state, contract.fieldId, foragingIds)) +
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
    const offers = offersForToolContext(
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
    const currentOffers = offersForToolContext(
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
    const rentIn = offer.direction === 'rent-in';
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
        data: {
          message: 'unknown field',
          fieldId: bindingFieldId,
          enablingTool: 'get_fields',
        },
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
    if (boundField !== undefined) {
      const boundCropId =
        boundField.cropStand?.cropId ?? boundField.perennialBlock?.cropId;
      const boundBlockWindow =
        boundField.perennialBlock === undefined
          ? undefined
          : perennialBlockBloomWindow(boundField.perennialBlock.cropId);
      if (
        boundCropId === undefined ||
        pollinationSensitivity(boundCropId) <= 0 ||
        (boundField.perennialBlock !== undefined &&
          boundBlockWindow === undefined)
      ) {
        return {
          state,
          code: 'PRECONDITION_FAILED',
          data: {
            fieldId: bindingFieldId,
            reason:
              boundCropId === undefined
                ? 'the bound field has neither a pollination-sensitive crop stand nor a perennial block'
                : 'the bound field crop has no pollination mapping',
            enablingTool:
              boundCropId === undefined
                ? 'get_perennial_profiles'
                : 'get_fields',
            ...(boundCropId === undefined
              ? { alternativeTool: 'plant_field' }
              : {}),
          },
        };
      }
    }
    let colonyIds: string[] = [];
    if (!rentIn) {
      const reserved = new Set(
        (state.apiaryContracts ?? [])
          .filter((prior) => prior.status === 'accepted')
          .flatMap((prior) => prior.colonyIds),
      );
      colonyIds = state.apiary
        .filter(
          (entry) =>
            entry.colony.population > 0 &&
            entry.colony.healthPct > 0 &&
            !reserved.has(entry.colony.id),
        )
        .slice(0, hiveCount)
        .map((entry) => entry.colony.id);
      if (colonyIds.length !== hiveCount) {
        const liveHives = state.apiary.filter(
          (entry) => entry.colony.population > 0 && entry.colony.healthPct > 0,
        ).length;
        return {
          state,
          code: 'NO_LIVING_COLONIES',
          data: {
            hiveCount,
            availableHives: colonyIds.length,
            ...(liveHives > colonyIds.length
              ? {
                  reason:
                    'live colonies are reserved by accepted pollination contracts; cancel or wait for settlement',
                  enablingTool: 'manage_bees action=cancel_contract',
                }
              : {}),
          },
        };
      }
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
    const internalPollination =
      !rentIn &&
      pollinationContractIsInternal(state, {
        fieldId: bindingFieldId,
      });
    const billedHives = rentIn ? hiveCount : colonyIds.length;
    const feeDepositCents = internalPollination
      ? 0
      : Math.round(
          offer.feeCentsPerHive * billedHives * POLLINATION_BOOKING_FEE_SHARE,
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
      direction: rentIn
        ? 'rent-in'
        : internalPollination
          ? 'internal'
          : 'rent-out',
      ...(rentIn ? { rentedInHives: hiveCount } : {}),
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
