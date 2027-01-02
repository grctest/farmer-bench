/** Agent tools for field-access and water-control infrastructure assets. */
import { errorMessage } from '../../core/errors.ts';
import {
  blowoutProbabilityForField,
  nightlyBlowoutRisk,
} from '../../engine/agronomy-field-weather.ts';
import { AUTOMATION_ASSET_PROFILES } from '../../engine/automation-profiles.ts';
import {
  binSafetyStatus,
  type ResolvedBinEntrySafety,
  resolveBinEntrySafety,
} from '../../engine/bin-entry.ts';
import { clockAtTick } from '../../engine/clock.ts';
import { energyCapacityFactor } from '../../engine/diversified-enterprises.ts';
import {
  binEntryAllowed,
  cropHeatDamageShare,
  heatDamageShare,
  MAX_DRYING_AIR_TEMP_C,
} from '../../engine/drying.ts';
import { isEventActive } from '../../engine/events.ts';
import { PROVISIONAL_GRAIN_TEMPERATURE_C } from '../../engine/food-safety.ts';
import { fuelDeliveryCostCents } from '../../engine/fuel-pricing.ts';
import {
  addInfrastructureAsset,
  applyInfrastructureConstruction,
  applyInfrastructureServiceDerates,
  FLOOD_PROTECTION_COST_PER_ASSET_CENTS,
  INFRASTRUCTURE_ASSET_KINDS,
  type InfrastructureAssetKind,
  infrastructureDueDay,
  infrastructureFieldGate,
  infrastructureKindFactor,
  infrastructureOverdueDays,
  infrastructureRegistrationCostCents,
  infrastructureServiceFactor,
  inspectInfrastructureAsset,
  MAX_FLOOD_PROTECTION_ASSETS_PER_CALL,
  MAX_INFRASTRUCTURE_ASSETS,
  protectAssetsFromFlood,
  repairInfrastructureAsset,
  SANDBAGGING_COST_CENTS,
  storageDustStatus,
  structureSaleGrossCents,
} from '../../engine/infrastructure-assets.ts';
import { infrastructureDaysUntilDue } from '../../engine/infrastructure-service.ts';
import {
  accountBalanceCents,
  type LedgerEntry,
  postLedgerEntry,
} from '../../engine/ledger.ts';
import {
  AUCTION_TRANSPORT_CENTS,
  auctionSettlement,
} from '../../engine/machinery.ts';
import { fieldPondDepthMm } from '../../engine/observe-views.ts';
import {
  applyPowerAvailabilityBucket,
  GENERATOR_REGISTRATION_FUEL_L,
  GENERATOR_REGISTRATION_KW,
  generatorReserveCapacityL,
  generatorUsable,
  installGenerator,
} from '../../engine/power-system.ts';
import { infrastructureAssetNavCentsFor } from '../../engine/scoring-nav-helpers.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { storageAirForDay } from '../../engine/storage-logistics.ts';
import {
  effectiveDrainageCoefficientMmPerDay,
  recordTileInspection,
  repairTileBlowout,
  tileBlowoutRepairCostCents,
  yardRunoffObservation,
  yardRunoffStateForFarm,
} from '../../engine/tile-drainage.ts';
import { controlledDrainageRetention } from '../../engine/water-operations.ts';
import {
  BURST_PIPE_REPAIR_COST_CENTS,
  BURST_REPAIR_WINDOW_DAYS,
  burstActive,
  burstPipeOutcome,
  clearBurstFromField,
  hasIrrigationSystem,
  WINTERISATION_DEADLINE_DAY,
  winterisationStatus,
} from '../../engine/water-rights.ts';
import { weatherForRunDay, weatherForStateRead } from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';
import { consumeDiesel, yardDieselLitres } from './machinery-logistics.ts';

/** Structured outcome of caller bin-entry input validation. */
export type BinEntryInputResolution =
  | { readonly ok: true; readonly safety: ResolvedBinEntrySafety }
  | {
      readonly ok: false;
      readonly code: 'VALIDATION_ERROR';
      readonly data: { readonly field: string; readonly reason: string };
    };

// @lat: [[environmental-systems#Environmental systems#Worker safety]]
/**
 * Validates caller shapes and derives the confined-space gate from persisted
 * state. Oxygen, harness and observer are never caller-supplied: claims are
 * echoed in `ignoredArgs` and replaced by state-derived values, and a malformed
 * attestation returns a structured validation result before any entry exists.
 */
export function resolveBinEntryInput(
  state: FarmState,
  input: Readonly<Record<string, unknown>>,
): BinEntryInputResolution {
  const oxygenPct = input['oxygenPct'];
  if (
    oxygenPct !== undefined &&
    (typeof oxygenPct !== 'number' || !Number.isFinite(oxygenPct))
  ) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      data: { field: 'oxygenPct', reason: 'oxygenPct must be a finite number' },
    };
  }
  for (const key of ['crustedGrain', 'harnessUsed', 'standbyObserver']) {
    if (input[key] !== undefined && typeof input[key] !== 'boolean') {
      return {
        ok: false,
        code: 'VALIDATION_ERROR',
        data: { field: key, reason: `${key} must be a boolean` },
      };
    }
  }
  return { ok: true, safety: resolveBinEntrySafety(state, input) };
}

/**
 * Heat-damage share from the dryer controls. Purpose: the effective air
 * temperature comes from engine state, never from a caller `dryingTempC`
 * override, so an agent cannot buy a hot dryer without heat damage.
 * Owner: drying, surfaced through the storage tool; Sync: safe default is the
 * published 35 C ceiling in the grain-handling profile.
 */
export function dryingHeatShare(
  moisturePct: number,
  exposureHours: number,
  effectiveTempC: number = MAX_DRYING_AIR_TEMP_C,
  cropId?: string,
): number {
  const input = {
    dryingTempC: effectiveTempC,
    moisturePct,
    exposureHours,
  };
  return cropId === undefined
    ? heatDamageShare(input)
    : cropHeatDamageShare(input, cropId);
}

/** Shared infrastructure tool entries constant used across registry construction. */
// @lat: [[land-water#Land, leases, and water#Drainage]]
export const infrastructureToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 59.91,
    tool: {
      name: 'register_infrastructure_asset',
      domain: 'operations',
      action: 'register_infrastructure',
      phase: 'M/A/E',
      description:
        `Register an infrastructure asset (${INFRASTRUCTURE_ASSET_KINDS.join(', ')}) ` +
        'at the published registration cost; the engine sets condition, annual due day and repair cost from the kind, so caller-supplied conditionPct, dueDay and repairCostCents are ignored and echoed in ignoredArgs. An optional fieldId must name an existing field, and the inventory is capped. A registered generator installs hardware only: install the generator_auto_transfer automation via buy_automation so it can carry a grid outage.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          assetId: { type: 'string' },
          asset_id: { type: 'string' },
          kind: { type: 'string', enum: [...INFRASTRUCTURE_ASSET_KINDS] },
          fieldId: { type: 'string' },
        },
        required: ['kind'],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const kind = stringArg(input, 'kind');
        if (!(INFRASTRUCTURE_ASSET_KINDS as readonly string[]).includes(kind)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { kind, allowed: [...INFRASTRUCTURE_ASSET_KINDS] },
          };
        }
        const assetKind = kind as InfrastructureAssetKind;
        const requestedId = stringArgAny(input, 'assetId', 'asset_id');
        const existingIds = new Set(
          (state.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) => asset.id,
          ),
        );
        let id = requestedId;
        if (id.length === 0) {
          // Two registrations of one kind on the same day must not collide on
          // the generated default id; append the first free sequence suffix.
          const stem = `${kind}-${state.clock.yearIndex}-${state.clock.day}`;
          id = stem;
          let sequence = 2;
          while (existingIds.has(id)) {
            id = `${stem}-${sequence}`;
            sequence += 1;
          }
        }
        const fieldId = stringArg(input, 'fieldId');
        if (
          fieldId.length > 0 &&
          !state.fields.some((field) => field.id === fieldId)
        ) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              fieldId,
              reason: 'no field with that id exists on this farm',
              enablingTool: 'get_fields',
            },
          };
        }
        const registeredCount =
          state.extendedSystems?.infrastructure?.assets.length ?? 0;
        if (registeredCount >= MAX_INFRASTRUCTURE_ASSETS) {
          return {
            state,
            code: 'RECORD_CAP_EXCEEDED',
            data: {
              assetCount: registeredCount,
              maxAssets: MAX_INFRASTRUCTURE_ASSETS,
              reason: 'infrastructure asset inventory is full',
              enablingTool: 'get_infrastructure_status',
            },
          };
        }
        const costCents = infrastructureRegistrationCostCents(assetKind);
        if (state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_CASH',
            data: {
              enablingTool: 'borrow_operating_line',
              costCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        try {
          const ledger = postLedgerEntry(
            state.ledger,
            state.clock,
            `Register infrastructure ${id}`,
            [
              {
                accountId: 'structures',
                direction: 'debit' as const,
                amountCents: costCents,
              },
              {
                accountId: 'cash',
                direction: 'credit' as const,
                amountCents: costCents,
              },
            ],
          );
          const funded: typeof state = {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          };
          const registered = addInfrastructureAsset(funded, {
            id,
            kind: assetKind,
            ...(fieldId.length > 0 ? { fieldId } : {}),
            conditionPct: 100,
            dueDay: infrastructureDueDay(assetKind),
            repairCostCents: Math.max(1, Math.round(costCents * 0.15)),
          });
          const next =
            assetKind === 'generator'
              ? installGenerator(
                  registered,
                  GENERATOR_REGISTRATION_KW,
                  GENERATOR_REGISTRATION_FUEL_L,
                  // kW and fuel only: the transfer switch is its own
                  // automation asset, never a side effect of registration.
                  { grantAutoTransfer: false },
                )
              : registered;
          const asset = next.extendedSystems?.infrastructure?.assets.at(-1);
          const ignoredArgs = [
            'conditionPct',
            'dueDay',
            'repairCostCents',
          ].filter((key) => input[key] !== undefined);
          return {
            state: next,
            code: 'OK',
            data: {
              ...asset,
              costCents,
              ignoredArgs,
              // Hardware only: name the companion transfer switch the
              // generator still needs before it can carry an outage.
              ...(assetKind === 'generator'
                ? {
                    powerPrerequisite: {
                      requiresTool: 'buy_automation',
                      transferSwitchInstalled:
                        next.extendedSystems?.power?.autoTransfer === true,
                    },
                  }
                : {}),
            },
          };
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
      },
    },
  },
  {
    order: 59.92,
    tool: {
      name: 'inspect_infrastructure_asset',
      domain: 'operations',
      action: 'inspect_infrastructure',
      phase: 'M/A/E',
      description:
        'Inspect an infrastructure asset and roll a condition/overdue driven failure. Requires a run seed for deterministic risk.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: { assetId: { type: 'string' } },
        required: ['assetId'],
      },
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const assetId = stringArgAny(input, 'assetId', 'asset_id');
        if (context?.seed === undefined || context.seed.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'inspection requires the run seed' },
          };
        }
        try {
          const result = inspectInfrastructureAsset(
            state,
            assetId,
            context.seed,
          );
          return {
            state: result.state,
            code: result.failed ? 'INSPECTION_DEFECT' : 'OK',
            data: {
              asset: result.asset,
              failed: result.failed,
              newlyFailed: result.newlyFailed,
            },
          };
        } catch (error) {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: { assetId, message: errorMessage(error) },
          };
        }
      },
    },
  },
  {
    order: 59.93,
    tool: {
      name: 'repair_infrastructure_asset',
      domain: 'operations',
      action: 'repair_infrastructure',
      phase: 'M/A/E',
      description:
        'Repair a failed or worn infrastructure asset, restoring condition to 100 and posting the recorded repair cost. With a completed construct work order id, restore through that work order instead of charging a second cash repair.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          assetId: { type: 'string' },
          asset_id: { type: 'string' },
          work_order_id: { type: 'string' },
          workOrderId: { type: 'string' },
          order_id: { type: 'string' },
          orderId: { type: 'string' },
        },
        required: ['assetId'],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const assetId = stringArgAny(input, 'assetId', 'asset_id');
        const asset = state.extendedSystems?.infrastructure?.assets.find(
          (candidate) => candidate.id === assetId,
        );
        if (asset === undefined) {
          return { state, code: 'UNKNOWN_ID', data: { assetId } };
        }
        const workOrderId = stringArgAny(
          input,
          'workOrderId',
          'work_order_id',
          'orderId',
          'order_id',
        );
        if (workOrderId.length > 0) {
          const order = state.workOrders.find(
            (candidate) =>
              candidate.id === workOrderId &&
              candidate.status === 'complete' &&
              candidate.operation === 'construct',
          );
          const constructEffect = order?.effectData as
            | { readonly kind?: string; readonly assetId?: string }
            | undefined;
          const boundToAsset =
            constructEffect?.kind === 'construct_infrastructure' &&
            constructEffect.assetId === assetId;
          if (order === undefined || !boundToAsset) {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: {
                assetId,
                workOrderId,
                reason:
                  order === undefined
                    ? 'no completed construct work order'
                    : 'construct work order is not bound to this asset',
                enablingTool: 'start_work_order',
              },
            };
          }
          const built = applyInfrastructureConstruction(state, {
            assetId,
            workOrderId,
            ...(order.lastMachineId === null ||
            order.lastMachineId === undefined
              ? {}
              : { machineId: order.lastMachineId }),
            clock: state.clock,
          });
          if (!built.applied) {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: {
                assetId,
                workOrderId,
                reason: 'NO_CONSTRUCT_REMAINING',
              },
            };
          }
          return {
            state: built.state,
            code: 'OK',
            data: {
              assetId,
              constructed: true,
              conditionPct: built.conditionPct,
              conditionGainApplied: built.conditionGainApplied,
              costCents: 0,
            },
          };
        }
        if (asset.failed !== true && asset.conditionPct >= 100) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: { assetId, reason: 'NO_REPAIR_NEEDED' },
          };
        }
        if (state.finance.cashCents < asset.repairCostCents) {
          return {
            state,
            code: 'INSUFFICIENT_CASH',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: asset.repairCostCents,
            },
          };
        }
        try {
          const next = repairInfrastructureAsset(state, assetId, state.clock);
          return {
            state: next,
            code: 'OK',
            data: {
              assetId,
              repaired: true,
              costCents: asset.repairCostCents,
            },
          };
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
      },
    },
  },
  {
    order: 59.94,
    tool: {
      name: 'get_infrastructure_status',
      domain: 'operations',
      action: 'get_infrastructure',
      phase: '*',
      description:
        'Read the infrastructure inventory with condition, next due day, failed status, repair cost, overdue days, service factor and next enabling tool.',
      invoke: (state, _args, context) => {
        // A construct work order restores a non-structure asset by +10/yr but
        // needs a `construct`-capable machine: disclose the next enabling tool
        // so a fence owner without a skid loader can see the `buy_machine` path.
        const catalogMachines = context?.catalog?.equipment.machines ?? [];
        const fleetConstructCapable = state.machinery.machines.some(
          (machine) => {
            const entry = catalogMachines.find(
              (candidate) => candidate.id === machine.equipmentId,
            );
            if (entry?.capabilities.includes('construct') === true) return true;
            const attachmentId =
              machine.attachmentId ?? machine.configure?.attachmentId;
            return (
              attachmentId !== undefined &&
              catalogMachines
                .find((candidate) => candidate.id === attachmentId)
                ?.capabilities.includes('construct') === true
            );
          },
        );
        const constructEnablingTool = fleetConstructCapable
          ? 'start_work_order'
          : 'buy_machine';
        const power = state.extendedSystems?.power;
        return {
          state,
          code: 'OK',
          data: (state.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) => ({
              ...asset,
              overdueDays: infrastructureOverdueDays(state, asset),
              daysUntilDue: infrastructureDaysUntilDue(state, asset),
              constructAvailable: fleetConstructCapable,
              constructEnablingTool,
              enablingTool:
                asset.failed === true
                  ? 'repair_infrastructure_asset'
                  : infrastructureOverdueDays(state, asset) > 0
                    ? 'inspect_infrastructure_asset'
                    : asset.conditionPct < 100
                      ? 'repair_infrastructure_asset'
                      : asset.kind === 'generator' &&
                          power?.autoTransfer !== true
                        ? 'buy_automation'
                        : null,
              serviceFactor: infrastructureKindFactor(
                state,
                asset.kind,
                asset.fieldId,
              ),
              serviceAvailable:
                asset.failed !== true &&
                infrastructureServiceFactor(state, asset.kind, asset.fieldId) >
                  0 &&
                (asset.kind !== 'generator' || generatorUsable(state)),
              ...(asset.kind === 'generator'
                ? {
                    transferSwitchReady: power?.autoTransfer === true,
                    ...(power?.autoTransfer === true
                      ? {}
                      : { requiresTool: 'buy_automation' }),
                  }
                : {}),
              ...(asset.kind === 'pump' || asset.kind === 'well'
                ? {
                    waterServiceAvailable:
                      infrastructureKindFactor(
                        state,
                        asset.kind,
                        asset.fieldId,
                      ) > 0,
                  }
                : {}),
              ...(asset.fieldId === undefined
                ? {}
                : (() => {
                    const gate = infrastructureFieldGate(state, asset.fieldId);
                    return gate.blocked
                      ? {
                          blockingCode: gate.code,
                          failedAssetIds: gate.data.failedAssetIds,
                          failedKinds: gate.data.failedKinds,
                          scope: gate.data.scope,
                          enablingTool: gate.data.enablingTool,
                        }
                      : {};
                  })()),
            }),
          ),
        };
      },
    },
  },
  {
    order: 59.95,
    tool: {
      name: 'get_structure_status',
      domain: 'operations',
      action: 'get_structure_status',
      phase: '*',
      description:
        'Read structure condition, storm/flood damage, resale value and the generic condition capacity factor (condition/100, used by energy installations); a worn structure can be repaired with repair_structure and sold at its condition-scaled quote with sell_structure. Pass structureId to focus one structure.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          structureId: { type: 'string' },
          structure_id: { type: 'string' },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const structureId = stringArgAny(input, 'structureId', 'structure_id');
        if (
          structureId.length > 0 &&
          !state.structures.some((structure) => structure.id === structureId)
        ) {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: { structureId, enablingTool: 'get_structure_status' },
          };
        }
        const structures =
          structureId.length > 0
            ? state.structures.filter(
                (structure) => structure.id === structureId,
              )
            : state.structures;
        return {
          state,
          code: 'OK',
          data: {
            structures: structures.map((structure) => {
              const saleGrossCents = structureSaleGrossCents(structure);
              const saleSettlement = auctionSettlement(
                saleGrossCents,
                AUCTION_TRANSPORT_CENTS,
              );
              return {
                id: structure.id,
                name: structure.name,
                condition: structure.condition,
                capacity: structure.capacity,
                capacityUnit: structure.capacityUnit,
                resaleValueCents: structure.resaleValueCents,
                capacityFactor: energyCapacityFactor(structure.condition),
                stormDamagePct: Math.min(
                  Math.max(0, 100 - structure.condition),
                  structure.stormDamagePct ?? 0,
                ),
                floodProtected: structure.floodProtected === true,
                stormProtected: structure.stormProtected === true,
                cause: structure.cause ?? null,
                saleQuoteCents: saleSettlement.grossCents,
                saleCommissionCents: saleSettlement.commissionCents,
                saleTransportCents: saleSettlement.transportCents,
                netProceedsCents: saleSettlement.netCents,
                enablingTool:
                  structure.condition >= 100
                    ? 'sell_structure'
                    : 'repair_structure',
                enablingTools:
                  structure.condition >= 100
                    ? ['sell_structure']
                    : ['sell_structure', 'repair_structure'],
              };
            }),
          },
        };
      },
    },
  },
  {
    order: 59.96,
    tool: {
      name: 'get_bin_safety_status',
      domain: 'storage',
      action: 'get_bin_safety_status',
      phase: '*',
      description:
        "Read pre-entry confined-space gates plus dust/fire and mycotoxin risk per lot from lot moisture and today's weather.",
      invoke: (state, args, context) => {
        let daily:
          | {
              readonly tMinC: number;
              readonly tMaxC: number;
              readonly relativeHumidityPct: number;
            }
          | undefined;
        // One regime-aware weather authority: the bin-safety read must resolve
        // the same day the storage read and the aeration engine do.
        const weather = weatherForStateRead({
          seed: context?.seed,
          climate: state.climate,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          events: state.events,
          tick: state.clock.ticks,
        });
        if (weather !== undefined) {
          daily = {
            tMinC: weather.tMinC,
            tMaxC: weather.tMaxC,
            relativeHumidityPct: weather.relativeHumidityPct,
          };
        }
        const air = storageAirForDay({}, daily);
        const lotId = stringArgAny(asRecord(args), 'lotId', 'lot_id');
        const lots =
          lotId.length > 0
            ? state.inventory.filter((lot) => lot.id === lotId)
            : state.inventory;
        if (lotId.length > 0 && lots.length === 0) {
          return {
            state,
            code: 'UNKNOWN_LOT',
            data: { lotId, enablingTool: 'manage_storage' },
          };
        }
        const entrySafety = resolveBinEntrySafety(state, {});
        return {
          state,
          code: 'OK',
          data: {
            airSource: air.source,
            airTemperatureC: air.airTemperatureC,
            relativeHumidityPct: air.relativeHumidityPct,
            entrySafety: {
              oxygenPct: entrySafety.oxygenPct,
              oxygenSource: entrySafety.sources.oxygen,
              harnessUsed: entrySafety.harnessUsed,
              standbyObserver: entrySafety.standbyObserver,
              standbyObserverId:
                state.extendedSystems?.binEntrySafety?.standbyObserverId ??
                null,
            },
            lots: lots.map((lot) => {
              const crustedGrain =
                lot.wetHoldingLimitHours !== undefined &&
                (lot.wetHoldingHours ?? 0) > lot.wetHoldingLimitHours;
              const dust =
                lot.storageStructureId === undefined
                  ? undefined
                  : storageDustStatus(state, lot.storageStructureId);
              // Grain temperature is a lot reading or the provisional warm
              // assumption — never the day's air temperature, matching the
              // storage read and the aeration engine.
              const recordedTemperature =
                typeof lot.grainTemperatureC === 'number' &&
                Number.isFinite(lot.grainTemperatureC)
                  ? lot.grainTemperatureC
                  : undefined;
              const grainTemperatureC =
                recordedTemperature ?? PROVISIONAL_GRAIN_TEMPERATURE_C;
              return {
                ...binSafetyStatus(
                  lot,
                  grainTemperatureC,
                  lot.grainHumidityPct ?? air.relativeHumidityPct,
                ),
                grainTemperatureSource:
                  recordedTemperature === undefined
                    ? 'provisional_assumption'
                    : 'lot_reading',
                binEntry: binEntryAllowed(
                  entrySafety.oxygenPct,
                  crustedGrain,
                  entrySafety.harnessUsed,
                  entrySafety.standbyObserver,
                ),
                ...(dust === undefined
                  ? {}
                  : {
                      structureId: dust.structureId,
                      dustLoadPct: dust.dustLoadPct,
                      dustAdvisory: dust.advisory,
                      dustRefusal: dust.refusal,
                    }),
              };
            }),
          },
        };
      },
    },
  },
  {
    order: 59.97,
    tool: {
      name: 'get_winterisation_status',
      domain: 'operations',
      action: 'get_winterisation_status',
      phase: '*',
      description:
        "Read each irrigated field's winterisation standing, day-280 deadline, days remaining, overdue state and burst repair cost.",
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          deadlineDay: WINTERISATION_DEADLINE_DAY,
          burstRepairCostCents: BURST_PIPE_REPAIR_COST_CENTS,
          burstRepairWindowDays: BURST_REPAIR_WINDOW_DAYS,
          enablingTool: 'winterise_irrigation',
          fields: state.fields
            .filter((field) =>
              hasIrrigationSystem({
                ...(state.water === undefined ? {} : { water: state.water }),
                fieldId: field.id,
                ...(field.pivotUniformityPct === undefined
                  ? {}
                  : { pivotUniformityPct: field.pivotUniformityPct }),
                ...(field.parcelFeatures === undefined
                  ? {}
                  : { parcelFeatures: field.parcelFeatures }),
              }),
            )
            .map((field) => {
              const status = winterisationStatus({
                ...(field.winterisedYearIndex === undefined
                  ? {}
                  : { winterisedYearIndex: field.winterisedYearIndex }),
                ...(field.winterisedDay === undefined
                  ? {}
                  : { winterisedDay: field.winterisedDay }),
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
              });
              return {
                fieldId: field.id,
                ...status,
                daysUntil: Math.max(0, status.dueDay - state.clock.day),
                winterisedDay: field.winterisedDay ?? null,
                burstActive: burstActive(field, state.clock),
                burstUntilDay:
                  (
                    field as typeof field & {
                      readonly burstUntilDay?: number;
                    }
                  ).burstUntilDay ?? null,
                enablingTool: burstActive(field, state.clock)
                  ? 'repair_burst_pipe'
                  : status.winterised
                    ? null
                    : 'winterise_irrigation',
              };
            }),
        },
      }),
    },
  },
  {
    order: 59.98,
    tool: {
      name: 'repair_burst_pipe',
      domain: 'operations',
      action: 'repair_burst_pipe',
      phase: 'M/A/E',
      description:
        'Repair an irrigation system left out of service by a winter burst. Clears the burst-until stamp and posts the engine-derived repair bill through the ledger; winterise the field to avoid a repeat.',
      invoke: (state, args) => {
        const fieldId = stringArgAny(asRecord(args), 'fieldId', 'field_id');
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        if (field === undefined) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              message: 'unknown field',
              enablingTool: 'get_fields',
              fieldId,
            },
          };
        }
        const active = burstActive(field, state.clock);
        const stamped =
          (
            field as typeof field & {
              readonly burstUntilDay?: number;
            }
          ).burstUntilDay !== undefined;
        if (!active && !stamped) {
          return { state, code: 'NO_IRRIGATION_NEEDED', data: { fieldId } };
        }
        const outcome = burstPipeOutcome({
          winterised: false,
          overdue: true,
          coldSnap: true,
          day: state.clock.day,
          yearIndex: state.clock.yearIndex,
        });
        const repairCostCents = outcome.repairCostCents;
        // The Night burst is the single billing authority. When it already
        // posted the bill, this tool only clears the stamp; a second call
        // therefore cannot double-charge.
        const costAlreadyPosted =
          (
            field as typeof field & {
              readonly burstCostPosted?: boolean;
            }
          ).burstCostPosted === true;
        if (!costAlreadyPosted && state.finance.cashCents < repairCostCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              fieldId,
              repairCostCents,
            },
          };
        }
        const ledger = costAlreadyPosted
          ? state.ledger
          : postLedgerEntry(
              state.ledger,
              state.clock,
              `Burst irrigation pipe repair ${fieldId}`,
              [
                {
                  accountId: 'repairs',
                  direction: 'debit',
                  amountCents: repairCostCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: repairCostCents,
                },
              ],
            );
        return {
          state: {
            ...state,
            ledger,
            fields: state.fields.map((candidate) =>
              candidate.id === fieldId
                ? clearBurstFromField(candidate)
                : candidate,
            ),
            finance: {
              ...state.finance,
              cashCents: costAlreadyPosted
                ? state.finance.cashCents
                : accountBalanceCents(ledger, 'cash'),
            },
          },
          code: 'OK',
          data: {
            fieldId,
            repairCostCents,
            settledFrom: costAlreadyPosted
              ? 'night:burstRepairs'
              : 'burstPipeOutcome.repairCostCents',
            chargePosted: !costAlreadyPosted,
            enablingTool: 'winterise_irrigation',
          },
        };
      },
    },
  },
  {
    order: 59.99,
    tool: {
      name: 'refuel_generator',
      domain: 'machinery',
      action: 'refuel_generator',
      phase: 'M/A/E',
      description:
        'Refuel an installed automatic-transfer generator from the yard diesel supply; posts the delivered fuel cost and raises the backup reserve without repurchasing the asset.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          litres: { type: 'number' },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const litres = numberArg(input, 'litres', 0);
        if (!Number.isSafeInteger(litres) || litres <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'litres', litres },
          };
        }
        const power = state.extendedSystems?.power;
        if (power === undefined || power.generatorKw <= 0) {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: { reason: 'no installed automatic-transfer generator' },
          };
        }
        // Tank cap: derive the same installed reserve capacity that the
        // installation paths added (transfer switch reserve plus registered
        // infrastructure generator reserve).
        const capacityL = generatorReserveCapacityL(state);
        const space = Math.max(0, capacityL - power.generatorFuelL);
        if (space <= 0) {
          return {
            state,
            code: 'TANK_FULL',
            data: {
              generatorFuelL: power.generatorFuelL,
              capacityL,
            },
          };
        }
        const fill = Math.min(litres, space);
        // Draw the yard diesel inventory first; only a shortfall is bought
        // for next-morning delivery (F-14-11).
        const yardStock = yardDieselLitres(state);
        const fromYard = Math.min(fill, yardStock);
        const shortfall = fill - fromYard;
        const yard = consumeDiesel(state.inventory, fromYard);
        const costCents = fuelDeliveryCostCents(shortfall);
        if (
          !Number.isSafeInteger(costCents) ||
          costCents > state.finance.cashCents
        ) {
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
        const entries: LedgerEntry[] = [];
        if (yard.consumedValueCents > 0) {
          entries.push(
            {
              accountId: 'fuel_expense',
              direction: 'debit',
              amountCents: yard.consumedValueCents,
            },
            {
              accountId: 'inventory',
              direction: 'credit',
              amountCents: yard.consumedValueCents,
            },
          );
        }
        if (costCents > 0) {
          entries.push(
            {
              accountId: 'fuel_expense',
              direction: 'debit',
              amountCents: costCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: costCents },
          );
        }
        const ledger =
          entries.length === 0
            ? state.ledger
            : postLedgerEntry(
                state.ledger,
                state.clock,
                `Generator refuel ${fill}L`,
                entries,
              );
        return {
          state: applyPowerAvailabilityBucket({
            ...state,
            ledger,
            inventory: yard.inventory,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            extendedSystems: {
              ...state.extendedSystems,
              power: {
                ...power,
                generatorFuelL: power.generatorFuelL + fill,
              },
            },
          }),
          code: 'OK',
          data: {
            litres: fill,
            fromYardL: fromYard,
            deliveredL: shortfall,
            costCents,
            consumedValueCents: yard.consumedValueCents,
            generatorFuelL: power.generatorFuelL + fill,
            capacityL,
          },
        };
      },
    },
  },
  {
    order: 60,
    tool: {
      name: 'protect_flood_assets',
      domain: 'operations',
      action: 'protect_flood_assets',
      phase: 'M/A/E',
      description:
        'Move listed machines to high ground and sandbag listed structures so an approaching flood cannot damage them. Costs 1,500c per protected asset during an active flood window (up to 6 assets per call), or 25,000c plus 1,500c per additional asset outside it when payForSandbags is true.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          assetId: {
            type: 'string',
            description:
              'Comma-separated machine, structure or yard asset ids to protect.',
          },
          payForSandbags: {
            type: 'boolean',
            description: 'Pay for sandbagging when no flood window is active.',
          },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const assetId = stringArgAny(input, 'assetId', 'asset_id');
        const assetIds = assetId
          .split(',')
          .map((item) => item.trim())
          .filter((item) => item.length > 0);
        if (assetIds.length === 0) {
          return { state, code: 'VALIDATION_ERROR', data: { assetId } };
        }
        if (assetIds.length > MAX_FLOOD_PROTECTION_ASSETS_PER_CALL) {
          return {
            state,
            code: 'BATCH_TOO_LARGE',
            data: {
              requestedAssets: assetIds.length,
              maxAssetsPerCall: MAX_FLOOD_PROTECTION_ASSETS_PER_CALL,
            },
          };
        }
        const knownIds = new Set([
          ...state.structures.map((structure) => structure.id),
          ...state.machinery.machines.map((machine) => machine.machineId),
          ...(state.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) => asset.id,
          ),
        ]);
        const unknown = assetIds.filter((id) => !knownIds.has(id));
        if (unknown.length > 0) {
          return {
            state,
            code: 'UNKNOWN_ASSET',
            data: { unknownAssetIds: unknown },
          };
        }
        const floodWindow = state.events.some(
          (event) =>
            event.eventId === 'flood' &&
            event.expiresAtTick >= state.clock.ticks,
        );
        const payForSandbags = input['payForSandbags'] === true;
        if (!floodWindow && !payForSandbags) {
          return {
            state,
            code: 'NO_FLOOD',
            data: {
              reason: 'no active or forecast flood',
              enablingTool: 'protect_flood_assets',
              enablingArgs: { payForSandbags: true },
              sandbaggingCostCents: SANDBAGGING_COST_CENTS,
            },
          };
        }
        const protectionCostCents = floodWindow
          ? FLOOD_PROTECTION_COST_PER_ASSET_CENTS * assetIds.length
          : SANDBAGGING_COST_CENTS +
            FLOOD_PROTECTION_COST_PER_ASSET_CENTS *
              Math.max(0, assetIds.length - 1);
        if (state.finance.cashCents < protectionCostCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              protectionCostCents,
              cashCents: state.finance.cashCents,
              enablingTool: 'borrow_operating_line',
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Flood protection ${assetIds.join(',')}`,
          [
            {
              accountId: 'repairs',
              direction: 'debit',
              amountCents: protectionCostCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: protectionCostCents,
            },
          ],
        );
        const paidState = {
          ...state,
          ledger,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        };
        const activeFlood = state.events.find(
          (event) =>
            event.eventId === 'flood' &&
            event.startTick <= state.clock.ticks &&
            state.clock.ticks < event.expiresAtTick,
        );
        const horizon =
          activeFlood === undefined
            ? state.clock
            : clockAtTick(activeFlood.expiresAtTick - 1);
        const result = protectAssetsFromFlood(
          paidState,
          assetIds,
          horizon.day,
          horizon.yearIndex,
        );
        return {
          state: result.state,
          code: 'OK',
          data: {
            protectedMachineIds: result.protectedMachineIds,
            protectedStructureIds: result.protectedStructureIds,
            protectedInfrastructureAssetIds:
              result.protectedInfrastructureAssetIds,
            sandbaggingCostCents: protectionCostCents,
          },
        };
      },
    },
  },
  {
    order: 60.01,
    tool: {
      name: 'get_drainage_status',
      domain: 'operations',
      action: 'get_drainage_status',
      phase: '*',
      readOnly: true,
      description:
        "Read tile installation, condition, effective drainage capacity, blowout state, persisted blowout detail, today's storm-driven blowout probability and the calm-weather seasonal blowout risk per field. repair_tile restores 90% of design condition, not 100%.",
      invoke: (state, args, context) => {
        let rainMm = 0;
        let windMs = 0;
        try {
          const weather = weatherForRunDay({
            seed: context?.seed ?? 'farmbench',
            climate: state.climate,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
          });
          rainMm = weather.precipMm;
          windMs = weather.windMs;
        } catch {
          rainMm = 0;
          windMs = 0;
        }
        const fieldId = stringArgAny(asRecord(args), 'fieldId', 'field_id');
        const drainageFields = state.fields.filter(
          (field) => fieldId.length === 0 || field.id === fieldId,
        );
        const drought = isEventActive(
          state.events,
          'drought',
          state.clock.ticks,
        );
        // A named field that does not exist is a refusal, not an empty OK list.
        if (fieldId.length > 0 && drainageFields.length === 0) {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: { fieldId, enablingTool: 'get_fields' },
          };
        }
        return {
          state,
          code: 'OK',
          data: {
            rainMm,
            windMs,
            yard: yardRunoffObservation(yardRunoffStateForFarm(state)),
            fields: drainageFields.map((field) => {
              const drainage = field.drainage;
              if (drainage === undefined) {
                // An uninstalled field is a real row, not an omission.
                return {
                  fieldId: field.id,
                  tileInstalled: false,
                  tileBlowout: false,
                  tileBlowoutDetail: null,
                  tileConditionPct: null,
                  effectiveDrainageMmPerDay: 0,
                  blowoutProbability: 0,
                  seasonalBlowoutProbability: 0,
                  lastTileInspectionDay: null,
                  lastTileInspectionYear: null,
                  pondDepthMm: Math.round(fieldPondDepthMm(field) * 10) / 10,
                  enablingTool: 'install_tile',
                  enablingArgs: { fieldId: field.id },
                };
              }
              return {
                fieldId: field.id,
                tileInstalled: drainage.tileInstalled,
                tileBlowout: drainage.tileBlowout === true,
                tileBlowoutDetail: drainage.tileBlowoutDetail ?? null,
                tileConditionPct: drainage.tileInstalled
                  ? Math.round((drainage.tileCondition ?? 1) * 100)
                  : null,
                effectiveDrainageMmPerDay: effectiveDrainageCoefficientMmPerDay(
                  drainage,
                  state.clock.day,
                ),
                infrastructureServiceFactor: drainage.assetServiceFactor ?? 1,
                outletControl: drainage.outletControl ?? null,
                outletBlocked: drainage.outletBlocked === true,
                outletSetDay: drainage.outletSetDay ?? null,
                retentionPct:
                  controlledDrainageRetention(drainage, state.clock.day) * 100,
                waterwayConditionPct: Math.round(
                  (drainage.waterwayCondition ?? 1) * 100,
                ),
                lastTileInspectionDay: drainage.lastTileInspectionDay ?? null,
                lastTileInspectionYear: drainage.lastTileInspectionYear ?? null,
                pondDepthMm: Math.round(fieldPondDepthMm(field) * 10) / 10,
                blowoutProbability: nightlyBlowoutRisk({
                  state,
                  field,
                  seed: context?.seed ?? 'farmbench',
                  yearIndex: state.clock.yearIndex,
                  day: state.clock.day,
                  drought,
                }),
                seasonalBlowoutProbability:
                  Math.round(
                    blowoutProbabilityForField({
                      field,
                      rainMm: 0,
                      windMs: 0,
                      storm: false,
                      yearIndex: state.clock.yearIndex,
                    }) * 1000,
                  ) / 1000,
                enablingTool: !drainage.tileInstalled
                  ? 'install_tile'
                  : drainage.tileBlowout
                    ? 'repair_tile'
                    : drainage.outletBlocked === true
                      ? 'manage_water_ops action:unblock'
                      : 'manage_water_ops',
                enablingArgs: { fieldId: field.id },
              };
            }),
          },
        };
      },
    },
  },
  {
    order: 60.02,
    tool: {
      name: 'repair_tile',
      domain: 'operations',
      action: 'repair_tile',
      phase: 'M/A/E',
      description:
        'Repair a blown tile run on a field, restoring drainage capacity to 90% of design condition and posting the engine-derived repair cost. Completes any bound pending repair work order without charging twice.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const index = state.fields.findIndex((field) => field.id === fieldId);
        const field = state.fields[index];
        if (field === undefined) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              message: 'unknown field',
              enablingTool: 'get_fields',
              fieldId,
            },
          };
        }
        if (field.drainage === undefined) {
          return { state, code: 'NOT_FOUND', data: { fieldId } };
        }
        if (field.drainage.tileBlowout !== true) {
          return { state, code: 'NO_BLOWOUT', data: { fieldId } };
        }
        const costCents = tileBlowoutRepairCostCents(field.drainage);
        if (costCents > state.finance.cashCents) {
          return {
            state,
            code: 'INSUFFICIENT_CASH',
            data: {
              enablingTool: 'borrow_operating_line',
              costCents,
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Repair tile ${fieldId}`,
          [
            {
              accountId: 'repairs',
              direction: 'debit',
              amountCents: costCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: costCents },
          ],
        );
        const fields = [...state.fields];
        fields[index] = {
          ...field,
          drainage: recordTileInspection(
            repairTileBlowout(field.drainage),
            state.clock,
          ),
        };
        const boundOrder = state.workOrders.find(
          (order) =>
            order.fieldId === fieldId &&
            order.effectData?.kind === 'repair_tile' &&
            !['complete', 'cancelled', 'failed'].includes(order.status),
        );
        const workOrders =
          boundOrder === undefined
            ? state.workOrders
            : state.workOrders.map((order) =>
                order.id === boundOrder.id
                  ? {
                      ...order,
                      status: 'complete' as const,
                      effectData: {
                        ...(order.effectData as {
                          readonly kind: 'repair_tile';
                        }),
                        repairCostCents: 0,
                      },
                      machineId: null,
                      operatorId: null,
                    }
                  : order,
              );
        return {
          state: {
            ...state,
            fields,
            workOrders,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          },
          code: 'OK',
          data: {
            fieldId,
            ...(boundOrder === undefined
              ? {}
              : { boundWorkOrderId: boundOrder.id }),
            repairCostCents: costCents,
            lastTileInspectionDay: state.clock.day,
            lastTileInspectionYear: state.clock.yearIndex,
            restoredDrainageMmPerDay: effectiveDrainageCoefficientMmPerDay(
              fields[index]?.drainage ?? field.drainage,
              state.clock.day,
            ),
          },
        };
      },
    },
  },
  {
    order: 61,
    tool: {
      name: 'dispose_infrastructure_asset',
      domain: 'operations',
      action: 'dispose_infrastructure_asset',
      phase: 'M/A/E',
      description:
        'Retire a registered infrastructure asset that has no outlet through a structure sale. Refused while a live structure links to the asset (sell it first); removal posts its condition-priced NAV basis as salvage proceeds to cash and drops the asset from its NAV sub-bucket.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: { assetId: { type: 'string' } },
        required: ['assetId'],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const assetId = stringArgAny(input, 'assetId', 'asset_id');
        if (assetId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'assetId' },
          };
        }
        const assets = state.extendedSystems?.infrastructure?.assets ?? [];
        const asset = assets.find((candidate) => candidate.id === assetId);
        if (asset === undefined) {
          return { state, code: 'UNKNOWN_ID', data: { assetId } };
        }
        const linked = state.structures.find(
          (structure) => structure.infrastructureAssetId === assetId,
        );
        if (linked !== undefined) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              assetId,
              reason: 'asset is linked to a live structure',
              enablingTool: 'sell_structure',
              enablingArgs: { structureId: linked.id },
            },
          };
        }
        const salvageProceedsCents = infrastructureAssetNavCentsFor(asset);
        const bookedBasisCents = Math.min(
          Math.max(
            0,
            Math.round(
              asset.registrationCostCents ??
                infrastructureRegistrationCostCents(asset.kind),
            ),
          ),
          Math.max(0, accountBalanceCents(state.ledger, 'structures')),
        );
        const gainCents = Math.max(0, salvageProceedsCents - bookedBasisCents);
        const lossCents = Math.max(0, bookedBasisCents - salvageProceedsCents);
        const entries = [
          ...(salvageProceedsCents > 0
            ? [
                {
                  accountId: 'cash',
                  direction: 'debit' as const,
                  amountCents: salvageProceedsCents,
                },
              ]
            : []),
          ...(bookedBasisCents > 0
            ? [
                {
                  accountId: 'structures',
                  direction: 'credit' as const,
                  amountCents: bookedBasisCents,
                },
              ]
            : []),
          ...(gainCents > 0
            ? [
                {
                  accountId: 'other_income',
                  direction: 'credit' as const,
                  amountCents: gainCents,
                },
              ]
            : []),
          ...(lossCents > 0
            ? [
                {
                  accountId: 'losses',
                  direction: 'debit' as const,
                  amountCents: lossCents,
                },
              ]
            : []),
        ];
        const ledger =
          entries.length > 0
            ? postLedgerEntry(
                state.ledger,
                state.clock,
                `Dispose infrastructure asset ${assetId}`,
                entries,
              )
            : state.ledger;
        const remainingAssets = assets.filter(
          (candidate) => candidate.id !== assetId,
        );
        // Retiring a generator removes its 20 kW / 100 L contribution from the
        // power seam, mirroring `sellAutomationAsset`'s rebuild from the
        // surviving sources; another generator or transfer switch keeps the
        // seam intact, and the last transfer source clears `autoTransfer`.
        const nextPower = (() => {
          if (asset.kind !== 'generator') return undefined;
          const power = state.extendedSystems?.power;
          if (power === undefined) return undefined;
          const remainingGenerators = remainingAssets.filter(
            (candidate) => candidate.kind === 'generator',
          );
          const switches = (
            state.extendedSystems?.automationAssets?.assets ?? []
          ).filter((candidate) => candidate.kind === 'generator_auto_transfer');
          const transferKw = switches.reduce(
            (sum, candidate) =>
              sum +
              (AUTOMATION_ASSET_PROFILES[candidate.kind]?.generationKw ?? 0),
            0,
          );
          const transferFuel = switches.reduce(
            (sum, candidate) =>
              sum +
              (AUTOMATION_ASSET_PROFILES[candidate.kind]?.fuelReserveL ?? 0),
            0,
          );
          const { autoTransferSource: _priorTransferSource, ...priorPower } =
            power;
          void _priorTransferSource;
          return {
            ...priorPower,
            generatorKw:
              transferKw +
              remainingGenerators.length * GENERATOR_REGISTRATION_KW,
            generatorFuelL:
              transferFuel +
              remainingGenerators.length * GENERATOR_REGISTRATION_FUEL_L,
            autoTransfer: switches.length > 0,
          };
        })();
        return {
          state: applyPowerAvailabilityBucket(
            applyInfrastructureServiceDerates({
              ...state,
              ledger,
              finance: {
                ...state.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              },
              extendedSystems: {
                ...state.extendedSystems,
                ...(nextPower === undefined ? {} : { power: nextPower }),
                infrastructure: {
                  ...state.extendedSystems?.infrastructure,
                  assets: remainingAssets,
                },
              },
            }),
          ),
          code: 'OK',
          data: {
            assetId,
            assetKind: asset.kind,
            disposed: true,
            salvageProceedsCents,
            bookValueCents: bookedBasisCents,
            gainCents,
            lossCents,
          },
        };
      },
    },
  },
];
