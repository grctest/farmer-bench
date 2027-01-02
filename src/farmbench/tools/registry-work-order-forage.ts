/** Agent tool for the opt-in forage enterprise. */

import { mowerCutQualityLossPct } from '../engine/calibration.ts';
import {
  availableForageKg,
  discardForageWindrow,
  FORAGE_CROPS,
  FORAGE_EMERGENCY_FEED_LOT_PREFIX,
  FORAGE_STORAGE,
  FORAGE_STORAGE_CAPACITY_KG,
  FORAGE_TEST_TURNAROUND_DAYS,
  type ForageStorageId,
  forageAlerts,
  forageBudgetClosure,
  forageCoverDays,
  forageCutBlockReason,
  forageCuttableStands,
  forageCutWindow,
  forageFor,
  forageForecastDays,
  forageHarvestAdvisory,
  forageInventoryCoverDays,
  forageProjectedMowBaleKg,
  forageProjectedWindrowBaleKg,
  forageStorageStatus,
  isForageCropId,
  isForageStorageId,
  projectForageWindrows,
  setForageBudget,
  testForageLot,
} from '../engine/forage.ts';
import {
  equipmentLeadTimeDays,
  FUEL_TANK_RESERVE_L,
  machineDelivered,
  machineGrounded,
  machineLaidUpForYear,
} from '../engine/machinery.ts';
import type { FarmState } from '../engine/state/types.ts';
import { storageCapacityAvailable } from '../engine/storage-logistics.ts';
import { schemaWithExtraArgs } from './registry/schema-extras.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from './registry-types.ts';
import { createOperationWorkOrder } from './registry-work-orders.ts';

// @lat: [[crops#Crops and soil#Forage enterprise]]
const FORAGE_OPERATIONS = ['mow_forage', 'rake_forage', 'bale_forage'] as const;
const FORAGE_ACTIONS = [
  'schedule',
  'test',
  'budget',
  'status',
  'dispose',
] as const;

/** Implement a forage operation needs on the machine's configured attachment. */
const FORAGE_IMPLEMENT_FOR_OPERATION: Readonly<
  Record<string, { readonly capability: string; readonly equipmentId: string }>
> = {
  mow_forage: { capability: 'mow_forage', equipmentId: 'forage_cutter' },
  rake_forage: { capability: 'rake_forage', equipmentId: 'forage_cutter' },
  bale_forage: {
    capability: 'bale_forage',
    equipmentId: 'baler_hay_equipment',
  },
};

/**
 * Machine, implement and fuel readiness for one forage operation. Purpose: the
 * schedule response names the enabling tools (lease, unlay, refuel, configure)
 * instead of letting the agent discover them through activate refusals.
 * Owner: tools/registry-work-order-forage.
 */
function forageEquipmentReadiness(
  state: FarmState,
  operation: string,
  catalog: import('../catalog/loader.ts').LoadedCatalogBundle | undefined,
): Record<string, unknown> | undefined {
  const requirement = FORAGE_IMPLEMENT_FOR_OPERATION[operation];
  if (requirement === undefined) return undefined;
  const capable = state.machinery.machines.filter((entry) => {
    const row = catalog?.equipment.machines.find(
      (item) => item.id === entry.equipmentId,
    );
    return row?.capabilities?.includes(requirement.capability) === true;
  });
  const equipmentRow = catalog?.equipment.machines.find(
    (item) => item.id === requirement.equipmentId,
  );
  const nextSteps: string[] = [];
  if (capable.length === 0) {
    nextSteps.push('lease_machine');
  }
  const machine =
    capable.find(
      (candidate) =>
        machineDelivered(candidate, state.clock.yearIndex, state.clock.day) &&
        !machineLaidUpForYear(candidate, state.clock.yearIndex) &&
        !machineGrounded(candidate),
    ) ?? capable[0];
  if (machine !== undefined) {
    if (!machineDelivered(machine, state.clock.yearIndex, state.clock.day)) {
      nextSteps.push('await_machine_delivery');
    }
    if (machineLaidUpForYear(machine, state.clock.yearIndex)) {
      nextSteps.push('unlay_machine');
    }
    if ((machine.fuelTankL ?? 0) <= FUEL_TANK_RESERVE_L) {
      nextSteps.push('refuel');
    }
    const configured =
      machine.configure?.attachmentId === requirement.equipmentId ||
      machine.attachmentId === requirement.equipmentId;
    if (!configured) nextSteps.push('configure_machine');
  }
  return {
    operation,
    requiredCapability: requirement.capability,
    requiredEquipmentId: requirement.equipmentId,
    capableMachineIds: capable.map((item) => item.machineId),
    leaseLeadTimeDays:
      equipmentRow === undefined ? null : equipmentLeadTimeDays(equipmentRow),
    machineReady:
      machine !== undefined &&
      machineDelivered(machine, state.clock.yearIndex, state.clock.day) &&
      !machineLaidUpForYear(machine, state.clock.yearIndex) &&
      !machineGrounded(machine) &&
      (machine.fuelTankL ?? 0) > FUEL_TANK_RESERVE_L,
    nextSteps,
    enablingTool: nextSteps[0] ?? 'activate_work_order',
  };
}

/**
 * Reads the persisted mower setup and its projected forage-quality debit so a
 * mow schedule can disclose an out-of-tolerance setting before the cut
 * (F-01) instead of only after the windrow exists.
 */
function forageMowerSetupReadout(
  state: FarmState,
): Record<string, unknown> | undefined {
  const machine = state.machinery.machines.find(
    (entry) =>
      entry.equipmentId === 'forage_cutter' ||
      entry.attachmentId === 'forage_cutter' ||
      entry.configure?.attachmentId === 'forage_cutter',
  );
  if (machine === undefined) return undefined;
  const settings = machine.mowerSettings ?? {};
  const qualityLossPct = mowerCutQualityLossPct(settings);
  return {
    machineId: machine.machineId,
    cuttingHeightMm: settings.cuttingHeightMm ?? null,
    conditionerEngaged: settings.conditionerEngaged ?? null,
    windrowWidthM: settings.windrowWidthM ?? null,
    qualityLossPct,
    inTolerance: qualityLossPct === 0,
    ...(qualityLossPct > 0 ? { enablingTool: 'calibrate_equipment' } : {}),
  };
}

/** Single entry point for forage harvest, testing and feed budgeting. */
export const forageToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 24.85,
    tool: {
      name: 'manage_forage',
      domain: 'field_work',
      action: 'manage_forage',
      phase: 'M/A/E',
      description:
        'Forage harvest and feed. Actions: schedule, test, budget, status, dispose. Operations (with action=schedule): mow_forage, rake_forage, bale_forage. schedule books a mow/rake/bale work order (then activate_work_order); test buys a delayed noisy RFV lab analysis on a baled lot; budget sets winter head-day cover for livestock that eat hay/silage (targetHeadDays, or the numeric budget alias; Night buys only a deficit); status reads inventory, cover days (home-grown provenance and all-inventory bases), the cut window, harvest-window advisories and equipment readiness; dispose clears a ruined windrow without minting hay. Cutting inherits weather-derived moisture and a rain/drying cut window; baling refuses >=22% moisture, allows the 18-22% damp band with state-derived combustion risk, and needs a leased/configured mower (forage_cutter) or baler (baler_hay_equipment).',
      inputSchema: schemaWithExtraArgs('manage_forage', 'field_work', {
        action: { type: 'string', enum: [...FORAGE_ACTIONS] },
        operation: { type: 'string', enum: [...FORAGE_OPERATIONS] },
        fieldId: { type: 'string' },
        field_id: { type: 'string' },
        cropId: { type: 'string' },
        crop_id: { type: 'string' },
        forage: { type: 'string' },
        acres: { type: 'number', minimum: 0 },
        storageId: { type: 'string' },
        lotId: { type: 'string' },
        targetHeadDays: { type: 'number', minimum: 0 },
        note: { type: 'string' },
        budget: {
          type: 'number',
          minimum: 0,
          description: 'Alias for targetHeadDays on action=budget',
        },
      }),
      invoke: (
        state: FarmState,
        args: unknown,
        context,
      ): ToolInvocationResult => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
        switch (action) {
          case 'schedule': {
            const operation = stringArgAny(input, 'operation');
            if (!FORAGE_OPERATIONS.includes(operation as never)) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: {
                  operation,
                  validOperations: [...FORAGE_OPERATIONS],
                },
              };
            }
            const cropId =
              stringArgAny(input, 'cropId', 'crop_id', 'forage') || 'alfalfa';
            if (!isForageCropId(cropId)) {
              return { state, code: 'UNKNOWN_PRODUCT', data: { cropId } };
            }
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            let orderInput: Record<string, unknown> = input;
            let resolvedCropId = cropId;
            let projectedBaleKg = 0;
            if (operation === 'mow_forage') {
              const nonterminal = (status: string): boolean =>
                status !== 'complete' &&
                status !== 'cancelled' &&
                status !== 'failed';
              const conflictingOrder = state.workOrders.find(
                (order) =>
                  order.fieldId === fieldId &&
                  nonterminal(order.status) &&
                  (order.operation === 'harvest' ||
                    (order.effectData?.kind === 'forage_field' &&
                      order.operation === 'mow_forage')),
              );
              if (conflictingOrder !== undefined) {
                return {
                  state,
                  code: 'PRECONDITION_FAILED',
                  data: {
                    fieldId,
                    workOrderId: conflictingOrder.id,
                    reason:
                      'finish or cancel the existing harvest/mow before cutting this field',
                  },
                };
              }
              const field = state.fields.find((item) => item.id === fieldId);
              const acres =
                typeof input['acres'] === 'number'
                  ? input['acres']
                  : field === undefined
                    ? 0
                    : field.cropStand === undefined
                      ? (field.pastureAcres ?? 0)
                      : field.acres;
              const blockReason = forageCutBlockReason(
                state,
                fieldId,
                cropId,
                acres,
                state.clock,
              );
              if (blockReason !== null) {
                return {
                  state,
                  code: blockReason,
                  data: {
                    fieldId,
                    cropId,
                    acres,
                    availableAcres:
                      field === undefined
                        ? 0
                        : field.cropStand === undefined
                          ? (field.pastureAcres ?? 0)
                          : field.acres,
                  },
                };
              }
              // The order, its precondition check and the completion must all
              // use the same validated acreage; a pasture-only field defaults
              // to `pastureAcres`, never the full deeded `field.acres`.
              projectedBaleKg = forageProjectedMowBaleKg(
                state,
                fieldId,
                cropId as Parameters<typeof forageProjectedMowBaleKg>[2],
                acres,
              );
              orderInput = { ...input, acres };
            } else {
              const windrow = forageFor(state)?.fields.find(
                (item) => item.fieldId === fieldId && item.status !== 'baled',
              );
              if (windrow === undefined) {
                return {
                  state,
                  code: 'PREREQUISITE',
                  data: {
                    fieldId,
                    operation,
                    enablingTool: 'manage_forage',
                  },
                };
              }
              if (
                Object.hasOwn(input, 'zoneId') ||
                Object.hasOwn(input, 'zone_id') ||
                Object.hasOwn(input, 'zones')
              ) {
                return {
                  state,
                  code: 'VALIDATION_ERROR',
                  data: {
                    fieldId,
                    reason: 'forage follow-up orders must use the mowed area',
                  },
                };
              }
              const field = state.fields.find((item) => item.id === fieldId);
              const cutAcres = windrow.cutAcres ?? field?.acres;
              if (
                cutAcres === undefined ||
                !Number.isFinite(cutAcres) ||
                cutAcres <= 0
              ) {
                return {
                  state,
                  code: 'PRECONDITION_FAILED',
                  data: {
                    fieldId,
                    reason: 'windrow has no recorded cut acreage',
                    enablingTool: 'manage_forage',
                  },
                };
              }
              const requestedAcres = input['acres'];
              if (
                requestedAcres !== undefined &&
                (typeof requestedAcres !== 'number' ||
                  !Number.isFinite(requestedAcres) ||
                  Math.abs(requestedAcres - cutAcres) > 1e-9)
              ) {
                return {
                  state,
                  code: 'VALIDATION_ERROR',
                  data: {
                    fieldId,
                    acres: requestedAcres,
                    cutAcres,
                    reason: 'rake and bale acreage must match the mowed area',
                  },
                };
              }
              const requestedCropId = stringArgAny(
                input,
                'cropId',
                'crop_id',
                'forage',
              );
              if (
                requestedCropId.length > 0 &&
                requestedCropId !== windrow.cropId
              ) {
                return {
                  state,
                  code: 'VALIDATION_ERROR',
                  data: {
                    fieldId,
                    cropId: requestedCropId,
                    windrowCropId: windrow.cropId,
                  },
                };
              }
              resolvedCropId = windrow.cropId;
              projectedBaleKg = forageProjectedWindrowBaleKg(windrow);
              orderInput = { ...input, acres: cutAcres };
              const seed = context?.seed ?? 'farmbench';
              const forecast = forageForecastDays(
                seed,
                state.clock.day,
                undefined,
                state.climate,
                state.clock.yearIndex,
              );
              const projection = projectForageWindrows(
                [windrow],
                forecast,
                state.clock.yearIndex * 365 + state.clock.day,
              )[0];
              const baleReady =
                windrow.status === 'ready' ||
                windrow.moisturePct <
                  FORAGE_CROPS[windrow.cropId].safeMoistureBandPct[1] ||
                windrow.rainHits >= 2 ||
                windrow.qualityPct <= 60;
              if (operation === 'bale_forage' && !baleReady) {
                return {
                  state,
                  code: 'PREREQUISITE',
                  data: {
                    fieldId,
                    operation,
                    status: windrow.status,
                    moisturePct: windrow.moisturePct,
                    safeMoistureMaxPct:
                      FORAGE_CROPS[windrow.cropId].safeMoistureBandPct[1],
                    daysToBaleWindow: projection?.daysToBaleWindow ?? null,
                    enablingTool: 'manage_forage',
                  },
                };
              }
            }
            const storageId =
              stringArgAny(input, 'storageId', 'storage_id') || 'barn';
            if (!isForageStorageId(storageId)) {
              return { state, code: 'UNKNOWN_PRODUCT', data: { storageId } };
            }
            // Storage capacity gates the mow/rake order itself, not just bale
            // intake: a cut committed against a full barn strands a windrow
            // the agent only discovers at baling (F-02). The projection uses
            // the same 0.85-recovery yield basis `baleForage` settles.
            if (
              projectedBaleKg > 0 &&
              (operation === 'mow_forage' || operation === 'rake_forage')
            ) {
              const activeLots = forageFor(state)?.lots ?? [];
              const occupiedKgFor = (id: ForageStorageId): number =>
                activeLots
                  .filter((item) => item.storageId === id && !item.depleted)
                  .reduce((sum, item) => sum + Math.max(0, item.quantityKg), 0);
              const availableKg = storageCapacityAvailable(
                occupiedKgFor(storageId),
                FORAGE_STORAGE_CAPACITY_KG[storageId],
              );
              if (availableKg < projectedBaleKg) {
                const nextStorage = (
                  Object.keys(FORAGE_STORAGE) as ForageStorageId[]
                ).find(
                  (id) =>
                    id !== storageId &&
                    storageCapacityAvailable(
                      occupiedKgFor(id),
                      FORAGE_STORAGE_CAPACITY_KG[id],
                    ) >= projectedBaleKg,
                );
                return {
                  state,
                  code: 'STORAGE_FULL',
                  data: {
                    fieldId,
                    operation,
                    storageId,
                    projectedKg: projectedBaleKg,
                    availableKg,
                    ...(nextStorage === undefined
                      ? {
                          enablingTool: 'manage_forage',
                          action: 'sell_forage',
                        }
                      : { nextStorage, enablingTool: 'manage_forage' }),
                  },
                };
              }
            }
            const created = createOperationWorkOrder(
              state,
              operation,
              orderInput,
              {
                kind: 'forage_field',
                operation: operation as
                  | 'mow_forage'
                  | 'rake_forage'
                  | 'bale_forage',
                cropId: resolvedCropId,
                storageId,
              },
            );
            if (created.code !== 'OK') return created;
            const readiness = forageEquipmentReadiness(
              state,
              operation,
              context?.catalog,
            );
            const mowerSetup =
              operation === 'mow_forage'
                ? forageMowerSetupReadout(state)
                : undefined;
            const data = asRecord(created.data);
            const priorIgnored = Array.isArray(data['ignoredArgs'])
              ? (data['ignoredArgs'] as readonly string[])
              : [];
            // `moisturePct` is in the shared fallback vocabulary, so the
            // schema accepts it; the engine never reads it. Echo it so a
            // caller cannot mistake a forged label for accepted input.
            const ignoredArgs = [
              ...priorIgnored,
              ...(Object.hasOwn(input, 'moisturePct') ? ['moisturePct'] : []),
            ];
            return {
              ...created,
              data: {
                ...data,
                ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
                ...(operation === 'mow_forage'
                  ? {
                      harvestWindow: forageHarvestAdvisory(
                        state,
                        fieldId,
                        resolvedCropId,
                      ),
                      ...(mowerSetup === undefined ? {} : { mowerSetup }),
                    }
                  : {}),
                ...(readiness === undefined
                  ? {}
                  : { equipmentReadiness: readiness }),
                nextSteps: readiness?.nextSteps ?? [],
              },
            };
          }
          case 'test': {
            const lotId = stringArgAny(input, 'lotId', 'lot_id');
            const result = testForageLot(state, lotId, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: result.data.id },
                }
              : { state: result.state, code: result.code, data: { lotId } };
          }
          case 'budget': {
            const targetHeadDays = numberArg(
              input,
              'targetHeadDays',
              numberArg(input, 'budget', 0),
            );
            const note = stringArgAny(input, 'note');
            const result = setForageBudget(
              state,
              targetHeadDays,
              note,
              state.clock,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    targetHeadDays,
                    coverDays: forageCoverDays(result.state),
                    budgetClosure: forageBudgetClosure(result.state),
                  },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { ...asRecord(result.data), targetHeadDays },
                };
          }
          case 'status': {
            const current = forageFor(state);
            const activeFields = (current?.fields ?? []).filter(
              (field) => field.status !== 'baled',
            );
            const seed = context?.seed ?? 'farmbench';
            const forecast = forageForecastDays(
              seed,
              state.clock.day,
              undefined,
              state.climate,
              state.clock.yearIndex,
            );
            const cuttableStands = forageCuttableStands(state);
            const cutWindow = forageCutWindow(forecast);
            return {
              state,
              code: 'OK' as const,
              data: {
                windrows: projectForageWindrows(
                  activeFields,
                  forecast,
                  state.clock.yearIndex * 365 + state.clock.day,
                ).map((windrow) => ({
                  ...windrow,
                  safeMoistureBandPct: [
                    windrow.safeMoistureMinPct,
                    windrow.safeMoistureMaxPct,
                  ],
                  cutMoistureBandPct: [
                    windrow.cutMoistureMinPct,
                    windrow.cutMoistureMaxPct,
                  ],
                })),
                lots: (current?.lots ?? []).map((lot) => ({
                  id: lot.id,
                  cropId: lot.cropId,
                  storageId: lot.storageId,
                  quantityKg: lot.quantityKg,
                  moisturePct: lot.moisturePct,
                  qualityPct: lot.qualityPct,
                  combustionRiskPct: lot.combustionRiskPct ?? 0,
                  testedRfv: lot.testedRfv ?? null,
                })),
                cutWindow: {
                  ...cutWindow,
                  ...(cutWindow.canCut
                    ? {
                        enablingTool: 'manage_forage',
                        operation: 'mow_forage',
                      }
                    : {
                        enablingTool: 'manage_forage',
                        operation: 'mow_forage',
                        deferred: true,
                      }),
                },
                pendingTests: (current?.tests ?? []).filter(
                  (test) => test.rfv === undefined,
                ).length,
                cuttableStands: cuttableStands.map((stand) => ({
                  ...stand,
                })),
                equipmentReadiness: {
                  mow: forageEquipmentReadiness(
                    state,
                    'mow_forage',
                    context?.catalog,
                  ),
                  bale: forageEquipmentReadiness(
                    state,
                    'bale_forage',
                    context?.catalog,
                  ),
                },
                availableKg: availableForageKg(state),
                coverDays: forageCoverDays(state),
                coverDaysBasis: 'home-grown provenance lots',
                inventoryCoverDays: forageInventoryCoverDays(state),
                inventoryCoverDaysBasis: 'all usable hay/silage inventory',
                emergencyFeedLots: state.inventory
                  .filter(
                    (lot) =>
                      lot.id.startsWith(FORAGE_EMERGENCY_FEED_LOT_PREFIX) &&
                      lot.quantity > 0,
                  )
                  .map((lot) => ({
                    lotId: lot.id,
                    quantityKg: lot.quantity,
                    valueCents: lot.valueCents,
                  })),
                budget: current?.budget ?? null,
                budgetClosure: forageBudgetClosure(state),
                alerts: forageAlerts(state).map((alert) => alert.id),
                bands: {
                  crops: Object.entries(FORAGE_CROPS).map(
                    ([cropId, profile]) => ({
                      cropId,
                      label: profile.label,
                      targetMoisturePct: profile.targetMoisturePct,
                      safeMoistureBandPct: [...profile.safeMoistureBandPct],
                      cutMoistureBandPct: [...profile.cutMoistureBandPct],
                      baseQuality: profile.baseQuality,
                      yieldKgHa: profile.yieldKgHa,
                    }),
                  ),
                  storage: Object.entries(FORAGE_STORAGE).map(
                    ([storageId, profile]) => {
                      const headroom = forageStorageStatus(state).find(
                        (entry) => entry.storageId === storageId,
                      );
                      return {
                        storageId,
                        label: profile.label,
                        monthlyLossPct: profile.monthlyLossPct,
                        costCentsPerKg: profile.costCentsPerKg,
                        capacityKg: headroom?.capacityKg ?? 0,
                        occupiedKg: headroom?.occupiedKg ?? 0,
                        availableKg: headroom?.availableKg ?? 0,
                      };
                    },
                  ),
                },
                labTurnaroundDays: FORAGE_TEST_TURNAROUND_DAYS,
              },
            };
          }
          case 'dispose': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const result = discardForageWindrow(state, fieldId);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { fieldId, discarded: true },
                }
              : { state: result.state, code: result.code, data: { fieldId } };
          }
          default:
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { action, validActions: [...FORAGE_ACTIONS] },
            };
        }
      },
    },
  },
];
