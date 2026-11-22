/** Defines agent tools for grain storage, drying, and inventory handling. */
import { grainGradeAfterDrying } from '../../engine/crop-quality.ts';
import {
  aerateGrainLot,
  binEntryAllowed,
  type DryerState,
  dryGrainLot,
  estimateDrying,
  PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR,
  planDryerBatch,
  safeStorageMoisture,
} from '../../engine/drying.ts';
import {
  freightCostCents,
  truckLoadsForBushels,
} from '../../engine/elevator.ts';
import { postLedgerEntry } from '../../engine/ledger.ts';
import { marketCrop } from '../../engine/markets.ts';
import type { StructureState } from '../../engine/state/storage-state.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  BIN_PREP_COST_CENTS,
  BIN_PREP_EMPTY_FRACTION,
  BIN_PREP_OWNER_HOURS,
  binMixingDecision,
  storageCapacityAvailable,
  storedQuantityByUnit,
  storedQuantityInStructure,
  transferGrainLot,
} from '../../engine/storage-logistics.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  type ToolInvocationResult,
} from '../registry-types.ts';
import { haulDistanceKm, rankHaulDestinations } from './logistics.ts';

/** Provisional single-shift dryer operating window (hours) per dry_batch call. */
const PROVISIONAL_DRYER_AVAILABLE_HOURS = 10;

const AERATION_FAN_COST_CENTS_PER_HOUR = 120;

/** Published weight conversions for root-capacity structures. */
const CWT_PER_TONNE = 22.046226;
const CWT_PER_SHORT_TON = 20;

/** True when a lot/structure unit is a root-crop weight unit. */
function isRootWeightUnit(unit: string): boolean {
  return unit === 'cwt' || unit === 't' || unit === 'short_ton';
}

/** Occupied hundredweight in one structure, excluding an in-flight lot. */
function rootOccupancyCwt(
  inventory: readonly {
    readonly id: string;
    readonly quantity: number;
    readonly unit: string;
    readonly storageStructureId?: string;
  }[],
  structureId: string,
  excludeLotId: string,
): number {
  return inventory
    .filter(
      (lot) =>
        lot.id !== excludeLotId && lot.storageStructureId === structureId,
    )
    .reduce((sum, lot) => sum + rootQuantityCwt(lot.quantity, lot.unit), 0);
}

/** Finds a root-capacity structure with room, or proposes a new one. */
function findOrCreateRootStructure(
  state: FarmState,
  lotId: string,
  lotUnit: string,
  lotCwt: number,
): { readonly structure: StructureState; readonly created: boolean } {
  const existing = state.structures.find((structure) => {
    if (structure.capacityUnit !== lotUnit) return false;
    if (!Number.isFinite(structure.capacity) || structure.capacity <= 0) {
      return false;
    }
    return (
      rootOccupancyCwt(state.inventory, structure.id, lotId) + lotCwt <=
      rootQuantityCwt(structure.capacity, structure.capacityUnit)
    );
  });
  if (existing !== undefined) return { structure: existing, created: false };
  const capacityCwt = Math.max(1_000, Math.ceil(lotCwt * 2));
  return {
    structure: {
      id: `ROOT-STORE-${state.structures.length + 1}`,
      name: 'Ventilated root store',
      capacity: Math.ceil(rootQuantityFromCwt(capacityCwt, lotUnit)),
      capacityUnit: lotUnit,
      condition: 100,
      resaleValueCents: 0,
    },
    created: true,
  };
}

/** Converts a root weight quantity to hundredweight for capacity checks. */
function rootQuantityCwt(quantity: number, unit: string): number {
  if (unit === 't') return quantity * CWT_PER_TONNE;
  if (unit === 'short_ton') return quantity * CWT_PER_SHORT_TON;
  return quantity;
}

/** Converts hundredweight back into the structure's own capacity unit. */
function rootQuantityFromCwt(cwt: number, unit: string): number {
  if (unit === 't') return cwt / CWT_PER_TONNE;
  if (unit === 'short_ton') return cwt / CWT_PER_SHORT_TON;
  return cwt;
}

/** Provisional dryer fuel use (litres per bushel per moisture point). */
const PROVISIONAL_DRYER_FUEL_LITRES_PER_BU = 0.02;

/**
 * Resolves the dryer throughput for a dry_batch call. A dryer state carried
 * on the farm state wins; otherwise capacity (and fuel rate) come from the
 * tool args with the provisional dryer defaults.
 */
function resolveDryer(
  input: Record<string, unknown>,
  state: unknown,
): DryerState {
  const node = asRecord(state)['dryer'];
  if (node !== null && typeof node === 'object') {
    const record = node as Record<string, unknown>;
    const capacityBuPerHour =
      typeof record['capacityBuPerHour'] === 'number'
        ? record['capacityBuPerHour']
        : PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR;
    const fuelLitresPerBu =
      typeof record['fuelLitresPerBu'] === 'number'
        ? record['fuelLitresPerBu']
        : PROVISIONAL_DRYER_FUEL_LITRES_PER_BU;
    return { capacityBuPerHour, fuelLitresPerBu };
  }
  return {
    capacityBuPerHour: numberArg(
      input,
      'capacityBuPerHour',
      PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR,
    ),
    fuelLitresPerBu: numberArg(
      input,
      'fuelLitresPerBu',
      PROVISIONAL_DRYER_FUEL_LITRES_PER_BU,
    ),
  };
}

/** Weight-unit move settlement for root lots; null for non-root lots. */
function rootMoveResult(
  state: FarmState,
  moveLot: FarmState['inventory'][number],
  destination: StructureState,
  action: string,
  structureId: string,
): ToolInvocationResult | null {
  if (!isRootWeightUnit(moveLot.unit)) return null;
  if (!isRootWeightUnit(destination.capacityUnit)) {
    return {
      state,
      code: 'INVALID_ROOT_STRUCTURE',
      data: {
        structureId,
        capacityUnit: destination.capacityUnit,
        enablingTool: 'build_root_storage',
      },
    };
  }
  const lotCwt = rootQuantityCwt(moveLot.quantity, moveLot.unit);
  const capacityCwt = rootQuantityCwt(
    destination.capacity,
    destination.capacityUnit,
  );
  const occupiedCwt = rootOccupancyCwt(
    state.inventory,
    destination.id,
    moveLot.id,
  );
  const availableCwt = Math.max(0, capacityCwt - occupiedCwt);
  if (lotCwt > availableCwt) {
    return {
      state,
      code: 'UNSAFE_STORAGE',
      data: {
        action,
        lotId: moveLot.id,
        structureId,
        quantityCwt: lotCwt,
        occupiedCwt,
        availableCwt,
        capacityShortfallCwt: lotCwt - availableCwt,
        redirect: ['sell_spot', 'sell_direct'],
        reason: 'root storage is weight-limited, not bushel-limited',
      },
    };
  }
  return {
    state: {
      ...state,
      inventory: state.inventory.map((candidate) =>
        candidate.id === moveLot.id
          ? { ...candidate, storageStructureId: destination.id }
          : candidate,
      ),
    },
    code: 'OK',
    data: {
      action,
      lotId: moveLot.id,
      structureId,
      moved: true,
      storedCwt: lotCwt,
      occupiedCwt: occupiedCwt + lotCwt,
      remainingCapacityCwt: availableCwt - lotCwt,
      unit: moveLot.unit,
    },
  };
}

// @lat: [[tool-catalog#Tool catalog#Markets and logistics]]
/** Shared storage tool entries constant used across storage calculations. */
export const storageToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 25,
    tool: {
      name: 'manage_storage',
      domain: 'storage',
      action: 'manage',
      phase: 'M/A/E',
      description:
        'Estimate grain drying and storage; report crop profiles or refuse unsupported grain calculations.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const action = stringArg(input, 'action') || 'estimate';
        if (action === 'prep_bin') {
          const structureId = stringArg(input, 'structureId');
          const structure = state.structures.find(
            (candidate) => candidate.id === structureId,
          );
          if (structure === undefined) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                structureId,
                reason: 'storage structure must exist',
              },
            };
          }
          if (structure.capacityUnit !== 'bu') {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                structureId,
                reason: 'bin prep applies to bushel-capacity bins only',
              },
            };
          }
          if (!Number.isFinite(structure.capacity) || structure.capacity < 0) {
            throw new RangeError('storage structure capacity is invalid');
          }
          const occupiedBu = storedQuantityInStructure(
            state.inventory,
            structureId,
          );
          const emptyThresholdBu = Math.max(
            1,
            structure.capacity * BIN_PREP_EMPTY_FRACTION,
          );
          if (occupiedBu > emptyThresholdBu) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                structureId,
                occupiedBu,
                emptyThresholdBu,
                reason: 'bin must be empty-ish for prep (sweep/bait/aeration)',
              },
            };
          }
          if (
            input['baited'] !== undefined &&
            typeof input['baited'] !== 'boolean'
          ) {
            throw new RangeError('baited must be a boolean');
          }
          const baited =
            typeof input['baited'] === 'boolean' ? input['baited'] : true;
          if (state.finance.cashCents < BIN_PREP_COST_CENTS) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: {
                requiredCents: BIN_PREP_COST_CENTS,
                availableCents: state.finance.cashCents,
              },
            };
          }
          const wellbeing = state.extendedSystems?.wellbeing;
          const workedHoursToday = wellbeing?.workedHoursToday ?? 0;
          if (
            wellbeing !== undefined &&
            workedHoursToday + BIN_PREP_OWNER_HOURS > 16
          ) {
            return {
              state,
              code: 'NO_OPERATOR',
              data: {
                workedHoursToday,
                requestedHours: BIN_PREP_OWNER_HOURS,
                limitHours: 16,
              },
            };
          }
          const ledger = postLedgerEntry(
            state.ledger,
            state.clock,
            `Bin prep ${structureId}`,
            [
              {
                accountId: 'storage',
                direction: 'debit',
                amountCents: BIN_PREP_COST_CENTS,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: BIN_PREP_COST_CENTS,
              },
            ],
          );
          return {
            state: {
              ...state,
              structures: state.structures.map((candidate) =>
                candidate.id === structureId
                  ? {
                      ...candidate,
                      lastBinPrepYearIndex: state.clock.yearIndex,
                      lastBinPrepDay: state.clock.day,
                      binBaited: baited,
                    }
                  : candidate,
              ),
              finance: {
                ...state.finance,
                cashCents: state.finance.cashCents - BIN_PREP_COST_CENTS,
              },
              ledger,
              ...(wellbeing === undefined
                ? {}
                : {
                    extendedSystems: {
                      ...state.extendedSystems,
                      wellbeing: {
                        ...wellbeing,
                        workedHoursToday:
                          workedHoursToday + BIN_PREP_OWNER_HOURS,
                      },
                    },
                  }),
            },
            code: 'OK',
            data: {
              action,
              structureId,
              baited,
              costCents: BIN_PREP_COST_CENTS,
              ownerHours: BIN_PREP_OWNER_HOURS,
              preppedYearIndex: state.clock.yearIndex,
              preppedDay: state.clock.day,
            },
          };
        }
        if (action === 'enter_bin') {
          const oxygen = input['oxygenPct'];
          const crusted = input['crustedGrain'];
          const harness = input['harnessUsed'];
          const observer = input['standbyObserver'];
          if (typeof oxygen !== 'number' || !Number.isFinite(oxygen)) {
            throw new RangeError('oxygenPct must be a finite number');
          }
          if (typeof crusted !== 'boolean') {
            throw new RangeError('crustedGrain must be a boolean');
          }
          if (typeof harness !== 'boolean') {
            throw new RangeError('harnessUsed must be a boolean');
          }
          if (typeof observer !== 'boolean') {
            throw new RangeError('standbyObserver must be a boolean');
          }
          const gate = binEntryAllowed(oxygen, crusted, harness, observer);
          if (!gate.allowed) {
            return {
              state,
              code: 'ENTRY_DENIED',
              data: {
                action,
                allowed: false,
                reasons: [...gate.reasons],
              },
            };
          }
          return {
            state,
            code: 'OK',
            data: {
              action,
              allowed: true,
              reasons: [] as readonly string[],
            },
          };
        }
        if (action === 'dry_batch' || action === 'dry') {
          const lotId = stringArg(input, 'lotId');
          const lot = state.inventory.find(
            (candidate) => candidate.id === lotId,
          );
          if (lot === undefined) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { lotId, reason: 'inventory lot must exist' },
            };
          }
          const cropHandlingProfile =
            context?.catalog?.grainHandling.profiles.find(
              (profile) =>
                profile.crop_id === lot.productId ||
                profile.crop_id === marketCrop(lot.productId),
            );
          const targetMoisturePct = Object.hasOwn(input, 'targetMoisturePct')
            ? numberArg(input, 'targetMoisturePct', 15)
            : (cropHandlingProfile?.safe_storage_moisture_pct?.min ?? 15);
          const rateCentsPerBu = numberArg(input, 'rateCentsPerBu', 8);
          // Capacity-limited plan FIRST: one call dries at most
          // capacityBuPerHour x availableHours; the rest stays wet.
          const dryer = resolveDryer(input, state);
          const availableHours = numberArg(
            input,
            'availableHours',
            PROVISIONAL_DRYER_AVAILABLE_HOURS,
          );
          const moisturePct =
            typeof lot.moisturePct === 'number'
              ? lot.moisturePct
              : targetMoisturePct;
          const plan = planDryerBatch(
            lot.quantity,
            moisturePct,
            targetMoisturePct,
            dryer,
            availableHours,
          );
          if (plan.overflowBu <= 1e-9) {
            const dried = dryGrainLot(lot, targetMoisturePct, rateCentsPerBu);
            // Whole-bushel accounting: state quantities must stay safe
            // integers, so the dried lot rounds to the nearest bushel with
            // value re-priced at the lot's pre-dry unit price.
            const dryUnitPrice =
              lot.quantity > 0 ? lot.valueCents / lot.quantity : 0;
            const driedQuantity = Math.round(dried.lot.quantity);
            const driedLot = {
              ...dried.lot,
              quantity: driedQuantity,
              valueCents: Math.round(dryUnitPrice * driedQuantity),
              grade: grainGradeAfterDrying(
                lot.grade,
                dried.lot.moisturePct ?? targetMoisturePct,
              ),
            };
            if (
              dried.costCents > 0 &&
              state.finance.cashCents < dried.costCents
            ) {
              return {
                state,
                code: 'INSUFFICIENT_FUNDS',
                data: {
                  requiredCents: dried.costCents,
                  availableCents: state.finance.cashCents,
                },
              };
            }
            const ledger =
              dried.costCents > 0
                ? postLedgerEntry(
                    state.ledger,
                    state.clock,
                    `Dry grain lot ${lotId}`,
                    [
                      {
                        accountId: 'storage',
                        direction: 'debit',
                        amountCents: dried.costCents,
                      },
                      {
                        accountId: 'cash',
                        direction: 'credit',
                        amountCents: dried.costCents,
                      },
                    ],
                  )
                : state.ledger;
            return {
              state: {
                ...state,
                inventory: state.inventory.map((candidate) =>
                  candidate.id === lotId ? driedLot : candidate,
                ),
                finance: {
                  ...state.finance,
                  cashCents: state.finance.cashCents - dried.costCents,
                },
                ledger,
              },
              code: 'OK',
              data: {
                action,
                lotId,
                costCents: dried.costCents,
                ...dried.estimate,
                quantityBu: driedQuantity,
                requestedBu: plan.requestedBu,
                acceptedBu: plan.acceptedBu,
                overflowBu: plan.overflowBu,
                capacityBuPerHour: dryer.capacityBuPerHour,
                availableHours,
              },
            };
          }
          // Over capacity: dry only the accepted bushels; the overflow
          // remainder stays in the lot at its original moisture.
          const unitPrice =
            lot.quantity > 0 ? lot.valueCents / lot.quantity : 0;
          const acceptedValueCents = Math.round(unitPrice * plan.acceptedBu);
          const partial = dryGrainLot(
            {
              ...lot,
              quantity: plan.acceptedBu,
              valueCents: acceptedValueCents,
            },
            targetMoisturePct,
            rateCentsPerBu,
          );
          if (
            partial.costCents > 0 &&
            state.finance.cashCents < partial.costCents
          ) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: {
                requiredCents: partial.costCents,
                availableCents: state.finance.cashCents,
              },
            };
          }
          const cappedLedger =
            partial.costCents > 0
              ? postLedgerEntry(
                  state.ledger,
                  state.clock,
                  `Dry grain lot ${lotId}`,
                  [
                    {
                      accountId: 'storage',
                      direction: 'debit',
                      amountCents: partial.costCents,
                    },
                    {
                      accountId: 'cash',
                      direction: 'credit',
                      amountCents: partial.costCents,
                    },
                  ],
                )
              : state.ledger;
          const mergedQuantity = Math.round(
            partial.lot.quantity + plan.overflowBu,
          );
          const driedMoisture = partial.lot.moisturePct ?? targetMoisturePct;
          const mergedMoisturePct =
            mergedQuantity > 0
              ? Math.round(
                  ((partial.lot.quantity * driedMoisture +
                    plan.overflowBu * moisturePct) /
                    mergedQuantity) *
                    10,
                ) / 10
              : targetMoisturePct;
          const mergedLot = {
            ...partial.lot,
            quantity: mergedQuantity,
            moisturePct: mergedMoisturePct,
            valueCents: Math.round(unitPrice * mergedQuantity),
            grade: grainGradeAfterDrying(lot.grade, mergedMoisturePct),
          };
          return {
            state: {
              ...state,
              inventory: state.inventory.map((candidate) =>
                candidate.id === lotId ? mergedLot : candidate,
              ),
              finance: {
                ...state.finance,
                cashCents: state.finance.cashCents - partial.costCents,
              },
              ledger: cappedLedger,
            },
            code: 'CAPACITY_EXCEEDED',
            data: {
              action,
              lotId,
              costCents: partial.costCents,
              ...partial.estimate,
              requestedBu: plan.requestedBu,
              acceptedBu: plan.acceptedBu,
              overflowBu: plan.overflowBu,
              driedAcceptedBu: partial.estimate.outputQuantityBu,
              mergedQuantityBu: mergedQuantity,
              capacityBuPerHour: dryer.capacityBuPerHour,
              availableHours,
              reason:
                'dryer capacity covers only part of the lot in one operating window',
            },
          };
        }
        if (action === 'aerate') {
          const result = aerateGrainLot(
            state,
            {
              lotId: stringArg(input, 'lotId'),
              airTemperatureC: numberArg(input, 'airTemperatureC', 20),
              airflowHours: numberArg(input, 'airflowHours', 24),
              exchangeRatePerHour: numberArg(input, 'exchangeRatePerHour', 0.1),
              fanCostCentsPerHour: AERATION_FAN_COST_CENTS_PER_HOUR,
              relativeHumidityPct: numberArg(input, 'relativeHumidityPct', 50),
            },
            state.clock,
          );
          return result.ok
            ? {
                state: result.state,
                code: 'OK',
                data: { action, ...result.data },
              }
            : { state, code: result.code, data: {} };
        }
        if (action === 'move') {
          const moveLotId = stringArg(input, 'lotId');
          const toStructureId =
            stringArg(input, 'structureId') ||
            stringArg(input, 'toStructureId') ||
            stringArg(input, 'destinationStructureId');
          const moveLot = state.inventory.find(
            (candidate) => candidate.id === moveLotId,
          );
          const destination = state.structures.find(
            (candidate) => candidate.id === toStructureId,
          );
          if (moveLot === undefined || destination === undefined) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                lotId: moveLotId,
                structureId: toStructureId,
                reason: 'inventory lot and storage structure must exist',
              },
            };
          }
          const rootMove = rootMoveResult(
            state,
            moveLot,
            destination,
            action,
            toStructureId,
          );
          if (rootMove !== null) return rootMove;
          if (destination.capacityUnit !== 'bu') {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                structureId: toStructureId,
                reason: 'grain requires a bushel-capacity structure',
              },
            };
          }
          if (
            !Number.isFinite(destination.capacity) ||
            destination.capacity < 0
          ) {
            throw new RangeError('storage structure capacity is invalid');
          }
          if (moveLot.storageStructureId === toStructureId) {
            const occupiedBu = storedQuantityInStructure(
              state.inventory,
              toStructureId,
            );
            return {
              state,
              code: 'OK',
              data: {
                action,
                lotId: moveLotId,
                structureId: toStructureId,
                moved: false,
                storedBushels: moveLot.quantity,
                occupiedBu,
                availableBu: storageCapacityAvailable(
                  occupiedBu,
                  destination.capacity,
                ),
              },
            };
          }
          const fromStructureId = moveLot.storageStructureId ?? null;
          const occupiedBu = storedQuantityInStructure(
            state.inventory,
            toStructureId,
          );
          const availableBu = storageCapacityAvailable(
            occupiedBu,
            destination.capacity,
          );
          if (moveLot.quantity > availableBu) {
            // Overflow/hauling completion: the bin refuses the lot, and the
            // refusal carries the haul plan for the overflow — truckloads,
            // freight and the best ranked buyer — instead of a dead end.
            const overflowBu = moveLot.quantity - availableBu;
            const overflowLoads = truckLoadsForBushels(overflowBu);
            const overflowRanked = rankHaulDestinations(
              state,
              context,
              moveLot.productId,
              overflowBu,
              typeof moveLot.moisturePct === 'number'
                ? moveLot.moisturePct
                : 15,
            );
            const overflowDest = overflowRanked[0]?.buyerId ?? 'elevator';
            return {
              state,
              code: 'UNSAFE_STORAGE',
              data: {
                action,
                lotId: moveLotId,
                structureId: toStructureId,
                movedFrom: fromStructureId,
                quantityBu: moveLot.quantity,
                occupiedBu,
                availableBu,
                capacityShortfallBu: moveLot.quantity - availableBu,
                overflowHaul: {
                  overflowBu,
                  truckLoads: overflowLoads,
                  distanceKm: haulDistanceKm(overflowDest),
                  freightCents: freightCostCents(
                    haulDistanceKm(overflowDest),
                    overflowLoads,
                  ),
                  suggestedDest: overflowDest,
                  rankedDestinations: overflowRanked.map((offer) => ({
                    buyerId: offer.buyerId,
                    netRevenueCents: offer.netRevenueCents,
                    basisCents: offer.basisCents,
                    premiumCents: offer.premiumCents,
                    queueWaitHours: offer.queueWaitHours,
                  })),
                },
              },
            };
          }
          const moved = transferGrainLot(
            state.inventory,
            moveLotId,
            toStructureId,
            destination.capacity,
          );
          return {
            state: {
              ...state,
              inventory: [...moved],
            },
            code: 'OK',
            data: {
              action,
              lotId: moveLotId,
              structureId: toStructureId,
              moved: true,
              movedFrom: fromStructureId,
              storedBushels: moveLot.quantity,
              occupiedBu: occupiedBu + moveLot.quantity,
              remainingCapacityBu: availableBu - moveLot.quantity,
            },
          };
        }
        const allowedActions = [
          'estimate',
          'prep_bin',
          'enter_bin',
          'dry',
          'dry_batch',
          'aerate',
          'move',
        ] as const;
        if (!allowedActions.some((candidate) => candidate === action)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { action, allowed: [...allowedActions] },
          };
        }
        const bushels = numberArg(input, 'bushels', 0);
        const moisture = numberArg(input, 'moisturePct', 0);
        const cropId = stringArg(input, 'cropId');
        const temperatureC = input['temperatureC'];
        const handlingProfile = context?.catalog?.grainHandling.profiles.find(
          (profile) =>
            profile.crop_id === cropId ||
            profile.crop_id === marketCrop(cropId),
        );
        const explicitMaxMoisture = Object.hasOwn(input, 'maxMoisturePct');
        const profileSafeMoisture = handlingProfile?.safe_storage_moisture_pct;
        const maxMoisture = explicitMaxMoisture
          ? numberArg(input, 'maxMoisturePct', 15)
          : (profileSafeMoisture?.min ?? 15);
        const maxMoistureSource = explicitMaxMoisture
          ? 'caller_supplied'
          : profileSafeMoisture === null || profileSafeMoisture === undefined
            ? 'generic_default'
            : 'user_supplied_provisional_profile_minimum';
        if (
          explicitMaxMoisture &&
          (typeof input['maxMoisturePct'] !== 'number' ||
            !Number.isFinite(input['maxMoisturePct']))
        ) {
          throw new RangeError('maxMoisturePct must be finite');
        }
        const wetHoldingWindowRequested = Object.hasOwn(input, 'temperatureC');
        if (
          wetHoldingWindowRequested &&
          (cropId.length === 0 ||
            typeof input['moisturePct'] !== 'number' ||
            !Number.isFinite(input['moisturePct']) ||
            typeof temperatureC !== 'number' ||
            !Number.isFinite(temperatureC))
        ) {
          throw new RangeError(
            'cropId, finite moisturePct, and finite temperatureC are required for a wet-holding estimate',
          );
        }
        const grainHandlingProfile =
          handlingProfile === undefined
            ? {
                status: 'unavailable',
                reason: `No supplied grain-handling profile for ${cropId}.`,
              }
            : {
                status: 'user_supplied_provisional',
                provenance:
                  context?.catalog?.grainHandling.provenance ?? 'unavailable',
                profile: handlingProfile,
              };
        if (cropId.length > 0 && handlingProfile === undefined) {
          return {
            state,
            code: 'GRAIN_HANDLING_PROFILE_UNAVAILABLE',
            data: { grainHandlingProfile },
          };
        }
        if (
          cropId.length > 0 &&
          handlingProfile !== undefined &&
          handlingProfile.handling_class !== 'grain' &&
          handlingProfile.handling_class !== 'oilseed'
        ) {
          return {
            state,
            code: 'NON_GRAIN_STORAGE_PROFILE',
            data: {
              grainHandlingProfile,
              ...(handlingProfile.handling_class === 'root'
                ? { redirect: ['store_root_crop'] }
                : {}),
            },
          };
        }
        const estimate = estimateDrying(
          bushels,
          moisture,
          maxMoisture,
          numberArg(input, 'rateCentsPerBu', 8),
        );
        const fuelRateRange =
          handlingProfile?.propane_gal_per_bu_per_moisture_point ?? null;
        const cropFuelGallonsRange =
          fuelRateRange === null
            ? null
            : {
                min:
                  estimate.inputQuantityBu *
                  estimate.moisturePointsRemoved *
                  fuelRateRange.min,
                max:
                  estimate.inputQuantityBu *
                  estimate.moisturePointsRemoved *
                  fuelRateRange.max,
              };
        if (
          cropFuelGallonsRange !== null &&
          (!Number.isFinite(cropFuelGallonsRange.min) ||
            !Number.isFinite(cropFuelGallonsRange.max))
        ) {
          throw new RangeError(
            'crop-specific fuel estimate exceeds finite range',
          );
        }
        const bushelStorageCapacityBu = state.structures.reduce(
          (total, structure) => {
            if (structure.capacityUnit !== 'bu') return total;
            if (
              !Number.isFinite(structure.capacity) ||
              structure.capacity < 0
            ) {
              throw new RangeError(
                `structure ${structure.id} has invalid bushel capacity`,
              );
            }
            const capacity = total + structure.capacity;
            if (!Number.isFinite(capacity)) {
              throw new RangeError(
                'bushel storage capacity exceeds finite range',
              );
            }
            return capacity;
          },
          0,
        );
        const storedGrainBu = storedQuantityByUnit(state.inventory, 'bu');
        if (!Number.isFinite(storedGrainBu) || storedGrainBu < 0) {
          throw new RangeError('stored grain quantity is invalid');
        }
        const availableStorageBu = Math.max(
          0,
          bushelStorageCapacityBu - storedGrainBu,
        );
        const capacityShortfallBu = Math.max(
          0,
          estimate.outputQuantityBu - availableStorageBu,
        );
        const fitsStorage = capacityShortfallBu === 0;
        const moistureSafe = safeStorageMoisture(moisture, maxMoisture);
        const safe = moistureSafe && fitsStorage;
        const profileMoistureRange =
          handlingProfile?.typical_harvest_moisture_pct;
        const holdingHours = handlingProfile?.short_term_holding_hours;
        const holdingTemperature =
          handlingProfile?.short_term_holding_temperature_c;
        const wetHoldingWindow =
          wetHoldingWindowRequested &&
          handlingProfile !== undefined &&
          (handlingProfile.handling_class === 'grain' ||
            handlingProfile.handling_class === 'oilseed') &&
          holdingHours !== undefined &&
          holdingHours !== null &&
          holdingTemperature !== undefined &&
          holdingTemperature !== null &&
          profileMoistureRange !== undefined &&
          moisture >= profileMoistureRange.min &&
          moisture <= profileMoistureRange.max &&
          typeof temperatureC === 'number' &&
          temperatureC >= holdingTemperature.min &&
          temperatureC <= holdingTemperature.max
            ? {
                status: 'provisional',
                minSafeHours: holdingHours.min,
                maxSafeHours: holdingHours.max,
                temperatureRangeC: holdingTemperature,
                provenance: context?.catalog?.grainHandling.provenance,
              }
            : null;
        return {
          state,
          code: safe ? 'OK' : 'UNSAFE_STORAGE',
          data: {
            dryingCostCents: estimate.dryingCostCents,
            driedBushels: estimate.outputQuantityBu,
            shrinkBushels: estimate.shrinkBushels,
            moisturePointsRemoved: estimate.moisturePointsRemoved,
            targetMoisturePct: estimate.targetMoisturePct,
            targetMoistureSource: maxMoistureSource,
            dryingHours: estimate.dryingHours,
            fuelGallons: estimate.fuelGallons,
            fuelGallonsSource: 'generic_provisional_dryer_baseline',
            cropFuelGallonsRange,
            bushelStorageCapacityBu,
            storedGrainBu,
            availableStorageBu,
            capacityShortfallBu,
            moistureSafe,
            fitsStorage,
            safe,
            ...(cropId.length > 0 ? { grainHandlingProfile } : {}),
            ...(wetHoldingWindowRequested
              ? {
                  wetHoldingWindow: wetHoldingWindow ?? {
                    status: 'unavailable',
                    reason:
                      'No supplied wet-holding estimate covers this crop, moisture, and temperature.',
                  },
                }
              : {}),
          },
        };
      },
    },
  },
  {
    order: 26,
    tool: {
      name: 'store_grain',
      domain: 'storage',
      action: 'store',
      phase: 'M/A/E',
      description:
        'Assign a grain or oilseed inventory lot to an installed bushel-capacity structure.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const lotId = stringArg(input, 'lotId');
        const structureId = stringArg(input, 'structureId');
        const lot = state.inventory.find((candidate) => candidate.id === lotId);
        const structure = state.structures.find(
          (candidate) => candidate.id === structureId,
        );
        if (lot === undefined || structure === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              lotId,
              structureId,
              reason: 'inventory lot and storage structure must exist',
            },
          };
        }

        const handlingProfile = context?.catalog?.grainHandling.profiles.find(
          (profile) =>
            profile.crop_id === lot.productId ||
            profile.crop_id === marketCrop(lot.productId),
        );
        if (handlingProfile === undefined) {
          return {
            state,
            code: 'GRAIN_HANDLING_PROFILE_UNAVAILABLE',
            data: { cropId: lot.productId },
          };
        }
        if (
          lot.unit !== 'bu' ||
          (handlingProfile.handling_class !== 'grain' &&
            handlingProfile.handling_class !== 'oilseed')
        ) {
          return {
            state,
            code: 'NON_GRAIN_STORAGE_PROFILE',
            data: {
              cropId: lot.productId,
              unit: lot.unit,
              handlingClass: handlingProfile.handling_class,
            },
          };
        }
        if (structure.capacityUnit !== 'bu') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              structureId,
              reason: 'grain requires a bushel-capacity structure',
            },
          };
        }
        if (!Number.isFinite(structure.capacity) || structure.capacity < 0) {
          throw new RangeError('storage structure capacity is invalid');
        }
        if (!Number.isFinite(lot.quantity) || lot.quantity <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              lotId,
              reason: 'only positive-quantity grain lots can be stored',
            },
          };
        }

        const occupiedBu = storedQuantityInStructure(
          state.inventory,
          structureId,
        );
        const availableBu = storageCapacityAvailable(
          occupiedBu,
          structure.capacity,
        );
        if (lot.storageStructureId === structureId) {
          return {
            state,
            code: 'OK',
            data: {
              lotId,
              structureId,
              storedBushels: lot.quantity,
              occupiedBu,
              availableBu,
            },
          };
        }
        if (
          lot.storageStructureId !== undefined &&
          lot.storageStructureId !== structureId
        ) {
          // Stored-lot transfer: re-home the lot when the destination has
          // room, reusing the same destination capacity check as fresh stores.
          const fromStructureId = lot.storageStructureId;
          const occupiedBu = storedQuantityInStructure(
            state.inventory,
            structureId,
          );
          const availableBu = storageCapacityAvailable(
            occupiedBu,
            structure.capacity,
          );
          if (lot.quantity > availableBu) {
            return {
              state,
              code: 'UNSAFE_STORAGE',
              data: {
                lotId,
                structureId,
                movedFrom: fromStructureId,
                quantityBu: lot.quantity,
                occupiedBu,
                availableBu,
                capacityShortfallBu: lot.quantity - availableBu,
              },
            };
          }
          const moved = transferGrainLot(
            state.inventory,
            lotId,
            structureId,
            structure.capacity,
          );
          return {
            state: {
              ...state,
              inventory: [...moved],
            },
            code: 'OK',
            data: {
              lotId,
              structureId,
              movedFrom: fromStructureId,
              storedBushels: lot.quantity,
              occupiedBu: occupiedBu + lot.quantity,
              remainingCapacityBu: availableBu - lot.quantity,
            },
          };
        }
        if (lot.quantity > availableBu) {
          return {
            state,
            code: 'UNSAFE_STORAGE',
            data: {
              lotId,
              structureId,
              quantityBu: lot.quantity,
              occupiedBu,
              availableBu,
              capacityShortfallBu: lot.quantity - availableBu,
            },
          };
        }

        if (
          lot.moisturePct !== undefined &&
          lot.moisturePct !== null &&
          (!Number.isFinite(lot.moisturePct) ||
            lot.moisturePct < 0 ||
            lot.moisturePct > 100)
        ) {
          throw new RangeError(`inventory lot ${lotId} has invalid moisture`);
        }
        // Wet-into-dry averaging gate: blending across moisture bins rots the bin.
        const residentMoistures = state.inventory
          .filter(
            (candidate) =>
              candidate.storageStructureId === structureId &&
              candidate.id !== lotId,
          )
          .map((candidate) => candidate.moisturePct ?? null);
        const mixing = binMixingDecision(
          lot.moisturePct ?? null,
          residentMoistures,
        );
        if (!mixing.allowed) {
          return {
            state,
            code: 'BIN_MOISTURE_SPREAD',
            data: {
              lotId,
              structureId,
              moisturePct: lot.moisturePct ?? null,
              residentMoistures,
              spreadPct: mixing.spreadPct,
              reason: mixing.detail,
            },
          };
        }
        const safeMoistureMaximum =
          handlingProfile.safe_storage_moisture_pct?.max;
        const holdingHours = handlingProfile.short_term_holding_hours;
        let wetHolding:
          | { readonly status: 'not_required' }
          | { readonly status: 'unavailable'; readonly reason: string }
          | {
              readonly status: 'tracked';
              readonly limitHours: number;
              readonly basis: 'conservative_profile_minimum';
            };
        let wetHoldingClock: {
          wetHoldingHours?: number;
          wetHoldingLimitHours?: number;
        } = {};
        if (typeof lot.moisturePct !== 'number') {
          wetHolding = {
            status: 'unavailable',
            reason: 'lot moisture is not recorded',
          };
        } else if (
          safeMoistureMaximum === undefined ||
          safeMoistureMaximum === null
        ) {
          wetHolding = {
            status: 'unavailable',
            reason: 'profile does not define a safe-storage moisture limit',
          };
        } else if (lot.moisturePct <= safeMoistureMaximum) {
          wetHolding = { status: 'not_required' };
        } else if (
          holdingHours === undefined ||
          holdingHours === null ||
          !Number.isFinite(holdingHours.min) ||
          holdingHours.min <= 0
        ) {
          wetHolding = {
            status: 'unavailable',
            reason: 'profile does not define a positive wet-holding window',
          };
        } else {
          wetHoldingClock = {
            wetHoldingHours: 0,
            wetHoldingLimitHours: holdingHours.min,
          };
          wetHolding = {
            status: 'tracked',
            limitHours: holdingHours.min,
            basis: 'conservative_profile_minimum',
          };
        }

        return {
          state: {
            ...state,
            inventory: state.inventory.map((candidate) =>
              candidate.id === lotId
                ? {
                    ...candidate,
                    storageStructureId: structureId,
                    ...wetHoldingClock,
                  }
                : candidate,
            ),
          },
          code: 'OK',
          data: {
            lotId,
            structureId,
            storedBushels: lot.quantity,
            occupiedBu: occupiedBu + lot.quantity,
            remainingCapacityBu: availableBu - lot.quantity,
            wetHolding,
          },
        };
      },
    },
  },
  {
    order: 26.5,
    tool: {
      name: 'store_root_crop',
      domain: 'storage',
      action: 'store_root_crop',
      phase: 'M/A/E',
      description:
        'Place a potato or sugar-beet lot in a ventilated root-storage structure. Root lots carry curing/storability quality and decay only at Night; capacity is in stored weight units (cwt or short tons).',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const lotId = stringArg(input, 'lotId');
        const requestedStructureId = stringArg(input, 'structureId');
        const lot = state.inventory.find((candidate) => candidate.id === lotId);
        if (lot === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { lotId, reason: 'inventory lot must exist' },
          };
        }
        const profile = context?.catalog?.grainHandling.profiles.find(
          (candidate) => candidate.crop_id === lot.productId,
        );
        if (profile === undefined || profile.handling_class !== 'root') {
          return {
            state,
            code: 'NON_ROOT_CROP',
            data: { cropId: lot.productId },
          };
        }
        if (!isRootWeightUnit(lot.unit)) {
          return {
            state,
            code: 'INVALID_ROOT_UNIT',
            data: {
              lotId,
              unit: lot.unit,
              allowed: ['cwt', 't', 'short_ton'],
            },
          };
        }
        const quality = lot.storageQuality;
        if (
          quality === undefined ||
          quality.storability === undefined ||
          quality.storedYearIndex === undefined ||
          quality.storedDay === undefined
        ) {
          return {
            state,
            code: 'NO_ROOT_QUALITY',
            data: { lotId, reason: 'lot has no curing/storability record' },
          };
        }
        const lotCwt = rootQuantityCwt(lot.quantity, lot.unit);
        const structure = state.structures.find(
          (candidate) => candidate.id === requestedStructureId,
        );
        if (requestedStructureId.length > 0 && structure === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              structureId: requestedStructureId,
              reason: 'storage structure must exist',
              enablingTool: 'build_root_storage',
            },
          };
        }
        const resolved =
          structure === undefined
            ? findOrCreateRootStructure(state, lot.id, lot.unit, lotCwt)
            : { structure, created: false };
        const activeStructure = resolved.structure;
        const createdStructure = resolved.created;
        const workingState = createdStructure
          ? {
              ...state,
              structures: [...state.structures, activeStructure],
            }
          : state;
        if (activeStructure.capacityUnit !== lot.unit) {
          return {
            state: workingState,
            code: 'INVALID_ROOT_UNIT',
            data: {
              lotId,
              lotUnit: lot.unit,
              structureId: activeStructure.id,
              capacityUnit: activeStructure.capacityUnit,
              enablingTool: 'build_root_storage',
            },
          };
        }
        if (
          !Number.isFinite(activeStructure.capacity) ||
          activeStructure.capacity <= 0 ||
          !isRootWeightUnit(activeStructure.capacityUnit)
        ) {
          return {
            state: workingState,
            code: 'INVALID_ROOT_STRUCTURE',
            data: {
              structureId: activeStructure.id,
              capacityUnit: activeStructure.capacityUnit,
              enablingTool: 'build_root_storage',
            },
          };
        }
        const capacityCwt = rootQuantityCwt(
          activeStructure.capacity,
          activeStructure.capacityUnit,
        );
        const occupiedCwt = rootOccupancyCwt(
          workingState.inventory,
          activeStructure.id,
          lot.id,
        );
        if (occupiedCwt + lotCwt > capacityCwt) {
          return {
            state: workingState,
            code: 'CAPACITY_EXCEEDED',
            data: {
              occupiedCwt,
              quantityCwt: lotCwt,
              capacityCwt,
              enablingTool: 'build_root_storage',
            },
          };
        }
        const storedYearIndex = quality.storedYearIndex;
        const storedDay = quality.storedDay;
        return {
          state: {
            ...workingState,
            inventory: workingState.inventory.map((candidate) =>
              candidate.id === lot.id
                ? {
                    ...candidate,
                    storageStructureId: activeStructure.id,
                    storageQuality: {
                      ...quality,
                      storedYearIndex,
                      storedDay,
                    },
                  }
                : candidate,
            ),
          },
          code: 'OK',
          data: {
            lotId,
            structureId: activeStructure.id,
            createdStructure,
            cropId: lot.productId,
            quantityCwt: lotCwt,
            capacityCwt,
            storability: quality.storability,
            curingDays: quality.curingDays,
            storedYearIndex,
            storedDay,
            storageTemperatureC: profile.safe_storage_temperature_c,
            storageHumidityPct: profile.safe_storage_relative_humidity_pct,
            handlingNotes: profile.handling_notes,
            deliverySlots: [
              ...new Set(
                context?.catalog?.markets.channels
                  .filter((channel) => channel.crop_ids.includes(lot.productId))
                  .flatMap((channel) => [...channel.delivery_slots]) ?? [],
              ),
            ],
          },
        };
      },
    },
  },
];
