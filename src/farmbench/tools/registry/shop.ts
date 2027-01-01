/** Agent tool for shop parts, maintenance and repair jobs. */
import { Type } from '@sinclair/typebox';
import {
  cancelRepairJob,
  completeRepairJob,
  maintenanceDue,
  openRepairJob,
  orderParts,
  SHOP_PARTS,
  shopAlerts,
  shopFor,
  upgradeShopBayHours,
} from '../../engine/shop.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

// @lat: [[machinery-labor#Machinery, labor, and stores#Shop, parts and preventive maintenance]]
/** Single entry point for the opt-in farm shop domain. */
export const shopToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 112.1,
    tool: {
      name: 'manage_shop',
      domain: 'machinery',
      action: 'manage_shop',
      phase: 'M/A/E',
      description:
        'Farm shop: list maintenance due, buy parts with lead time, open a parts-and-bay-gated repair job, complete or cancel it after downtime, upgrade bounded bay capacity, or read shop status.',
      inputSchema: Type.Object(
        {
          action: Type.Union(
            [
              Type.Literal('due'),
              Type.Literal('order'),
              Type.Literal('open'),
              Type.Literal('complete'),
              Type.Literal('cancel'),
              Type.Literal('upgrade'),
              Type.Literal('status'),
            ],
            { description: 'Shop action to run.' },
          ),
          partId: Type.Optional(
            Type.String({ description: 'Published shop part id.' }),
          ),
          part_id: Type.Optional(
            Type.String({ description: 'Alias for partId.' }),
          ),
          quantity: Type.Optional(
            Type.Integer({
              minimum: 1,
              description: 'Whole units to buy (default 1).',
            }),
          ),
          machineId: Type.Optional(
            Type.String({ description: 'Machine to open a job on.' }),
          ),
          machine_id: Type.Optional(
            Type.String({ description: 'Alias for machineId.' }),
          ),
          jobId: Type.Optional(
            Type.String({ description: 'Shop job id to complete or cancel.' }),
          ),
          job_id: Type.Optional(
            Type.String({ description: 'Alias for jobId.' }),
          ),
          kind: Type.Optional(
            Type.Union([Type.Literal('repair'), Type.Literal('service')], {
              description: 'Job kind for open (default repair).',
            }),
          ),
          hours: Type.Optional(
            Type.Integer({
              minimum: 1,
              description: 'Extra bay hours to add on upgrade.',
            }),
          ),
          express: Type.Optional(
            Type.Boolean({
              description: 'Express job: +50% cost and one day faster.',
            }),
          ),
        },
        { additionalProperties: false },
      ),
      invoke: (state: FarmState, args: unknown): ToolInvocationResult => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
        switch (action) {
          case 'due':
            return {
              state,
              code: 'OK' as const,
              data: {
                due: maintenanceDue(state).map((item) => ({
                  ...item,
                  dueInEngineHours: item.dueInHours,
                  dueDate:
                    item.kind === 'infrastructure'
                      ? (state.extendedSystems?.infrastructure?.assets.find(
                          (asset) => `infrastructure:${asset.id}` === item.id,
                        )?.dueDay ?? null)
                      : null,
                  enablingTool:
                    item.kind === 'infrastructure'
                      ? 'inspect_infrastructure_asset'
                      : 'schedule_maintenance',
                })),
                alerts: shopAlerts(state).map((alert) => ({
                  id: alert.id,
                  enablingTool: alert.enablingTool ?? 'manage_shop',
                })),
              },
            };
          case 'order': {
            const partId = stringArgAny(input, 'partId', 'part_id');
            const quantity = numberArg(input, 'quantity', 1);
            const result = orderParts(state, partId, quantity, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    id: result.data.id,
                    costCents: result.data.costCents,
                  },
                }
              : { state: result.state, code: result.code, data: { partId } };
          }
          case 'open': {
            const machineId = stringArgAny(input, 'machineId', 'machine_id');
            const partId = stringArgAny(input, 'partId', 'part_id');
            if (!(partId in SHOP_PARTS)) {
              return { state, code: 'UNKNOWN_PRODUCT', data: { partId } };
            }
            const kindArg = stringArg(input, 'kind');
            if (
              kindArg !== '' &&
              kindArg !== 'repair' &&
              kindArg !== 'service'
            ) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: { kind: kindArg },
              };
            }
            const result = openRepairJob(
              state,
              machineId,
              partId as keyof typeof SHOP_PARTS,
              state.clock,
              kindArg === 'service' ? 'service' : 'repair',
              input['express'] === true,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    id: result.data.id,
                    costCents: result.data.costCents,
                    ...(result.data.readyDay === undefined
                      ? {}
                      : { readyDay: result.data.readyDay }),
                    ...(result.data.readyYearIndex === undefined
                      ? {}
                      : { readyYearIndex: result.data.readyYearIndex }),
                    ...(result.data.downtimeDays === undefined
                      ? {}
                      : { downtimeDays: result.data.downtimeDays }),
                    ...(result.data.replacementCover === undefined
                      ? {}
                      : { replacementCover: result.data.replacementCover }),
                  },
                }
              : { state: result.state, code: result.code, data: { machineId } };
          }
          case 'complete': {
            const jobId = stringArgAny(input, 'jobId', 'job_id');
            const result = completeRepairJob(state, jobId, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    id: jobId,
                    costCents: result.data.costCents,
                  },
                }
              : { state: result.state, code: result.code, data: { jobId } };
          }
          case 'cancel': {
            const jobId = stringArgAny(input, 'jobId', 'job_id');
            const result = cancelRepairJob(state, jobId, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    id: jobId,
                    costCents: result.data.costCents,
                    refundCents: result.data.refundCents ?? 0,
                  },
                }
              : { state: result.state, code: result.code, data: { jobId } };
          }
          case 'upgrade': {
            const hours = numberArg(input, 'hours', 0);
            const result = upgradeShopBayHours(state, hours, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    bayHours: shopFor(result.state).bayHours,
                    costCents: result.data.costCents,
                  },
                }
              : { state, code: result.code, data: { hours } };
          }
          case 'status': {
            return {
              state,
              code: 'OK' as const,
              data: {
                parts: shopFor(state).parts,
                jobs: shopFor(state).jobs,
                bayHours: shopFor(state).bayHours,
                bayCapacitySource:
                  state.extendedSystems?.shop?.bayHours === undefined
                    ? 'published-default'
                    : 'state-upgrade',
              },
            };
          }
          default:
            return { state, code: 'VALIDATION_ERROR', data: { action } };
        }
      },
    },
  },
];
