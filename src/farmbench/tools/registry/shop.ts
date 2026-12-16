/** Agent tool for shop parts, maintenance and repair jobs. */
import {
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
        'Farm shop: list maintenance due, buy parts with lead time, open a parts-and-bay-gated repair job, complete it after downtime, upgrade bounded bay capacity, or read shop status.',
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
                  enablingTool: 'manage_shop',
                })),
                alerts: shopAlerts(state).map((alert) => ({
                  id: alert.id,
                  enablingTool: 'manage_shop',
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
                  data: { id: result.data.id },
                }
              : { state: result.state, code: result.code, data: { partId } };
          }
          case 'open': {
            const machineId = stringArgAny(input, 'machineId', 'machine_id');
            const partId = stringArgAny(input, 'partId', 'part_id');
            if (!(partId in SHOP_PARTS)) {
              return { state, code: 'UNKNOWN_PRODUCT', data: { partId } };
            }
            const result = openRepairJob(
              state,
              machineId,
              partId as keyof typeof SHOP_PARTS,
              state.clock,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: result.data.id },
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
                  data: { id: jobId },
                }
              : { state: result.state, code: result.code, data: { jobId } };
          }
          case 'upgrade': {
            const hours = numberArg(input, 'hours', 0);
            const result = upgradeShopBayHours(state, hours);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { bayHours: shopFor(result.state).bayHours },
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
