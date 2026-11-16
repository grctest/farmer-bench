/** Agent tools for field-access and water-control infrastructure assets. */
import {
  addInfrastructureAsset,
  INFRASTRUCTURE_ASSET_KINDS,
  type InfrastructureAssetKind,
  inspectInfrastructureAsset,
  repairInfrastructureAsset,
} from '../../engine/infrastructure-assets.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

/** Shared infrastructure tool entries constant used across registry construction. */
export const infrastructureToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 59.91,
    tool: {
      name: 'register_infrastructure_asset',
      domain: 'operations',
      action: 'register_infrastructure',
      phase: 'M/A/E',
      description:
        'Register a ditch, culvert, lane or field-entrance asset with condition, annual due day and repair cost.',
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
        const id = stringArg(input, 'assetId') || `${kind}-${state.clock.day}`;
        const fieldId = stringArg(input, 'fieldId');
        try {
          const next = addInfrastructureAsset(state, {
            id,
            kind: kind as InfrastructureAssetKind,
            ...(fieldId.length > 0 ? { fieldId } : {}),
            conditionPct: numberArg(input, 'conditionPct', 80),
            ...(input['dueDay'] === undefined
              ? {}
              : { dueDay: numberArg(input, 'dueDay', 90) }),
            repairCostCents: numberArg(input, 'repairCostCents', 100_000),
          });
          const asset = next.extendedSystems?.infrastructure?.assets.at(-1);
          return { state: next, code: 'OK', data: asset };
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: (error as Error).message },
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
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const assetId = stringArg(input, 'assetId');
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
            data: { asset: result.asset, failed: result.failed },
          };
        } catch (error) {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: { assetId, message: (error as Error).message },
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
        'Repair a failed or worn infrastructure asset, restoring condition to 100 and posting the recorded repair cost.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const assetId = stringArg(input, 'assetId');
        const asset = state.extendedSystems?.infrastructure?.assets.find(
          (candidate) => candidate.id === assetId,
        );
        if (asset === undefined) {
          return { state, code: 'UNKNOWN_ID', data: { assetId } };
        }
        if (state.finance.cashCents < asset.repairCostCents) {
          return {
            state,
            code: 'INSUFFICIENT_CASH',
            data: { requiredCents: asset.repairCostCents },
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
            data: { message: (error as Error).message },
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
        'Read the infrastructure inventory with condition, next due day, failed status and repair cost.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: state.extendedSystems?.infrastructure?.assets ?? [],
      }),
    },
  },
];
