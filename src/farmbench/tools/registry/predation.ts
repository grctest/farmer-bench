/** Agent tool for livestock predation, disposal choice and barn hygiene. */
import {
  assignGuardian,
  checkBarnHygiene,
  chooseDisposalMethod,
  DISPOSAL_METHODS,
  installPredatorControl,
  predationAlerts,
  predationFor,
  predationRiskView,
  registerPredation,
} from '../../engine/predation.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

// @lat: [[livestock-systems#Livestock systems#Predation and barn hygiene]]
/** Single entry point for the opt-in predation and hygiene domain. */
export const predationToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 95.4,
    tool: {
      name: 'manage_predation',
      domain: 'livestock',
      action: 'manage_predation',
      phase: 'M/A/E',
      description:
        'Livestock predation and barn hygiene: opt a herd in, install priced controls, assign a guardian_dog herd, choose dead-stock disposal, run a paid barn-hygiene round, or read status. Valid installable controlId values: electric_fence, night_penning, lighting, trap. guardian_dog is not installable: buy it with buy_livestock, walk it with perform_species_chore, then use manage_predation action=assign_guardian. Only trap (lethal trapping) needs permit:true; the other controls need no permit. Unregistered herds keep the existing fox-raid and care-ledger behavior.',
      invoke: (
        state: FarmState,
        args: unknown,
        context?: { seed?: string },
      ): ToolInvocationResult => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        switch (action) {
          case 'register': {
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const result = registerPredation(state, herdId);
            return result.ok
              ? { state: result.state, code: 'OK' as const, data: { herdId } }
              : {
                  state: result.state,
                  code: result.code,
                  data: {
                    herdId,
                    ...(result.code === 'NOT_FOUND'
                      ? { enablingTool: 'manage_predation action=register' }
                      : {}),
                  },
                };
          }
          case 'assign_guardian': {
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const guardianHerdId = stringArgAny(
              input,
              'guardianHerdId',
              'guardian_herd_id',
            );
            const result = assignGuardian(
              state,
              herdId,
              guardianHerdId,
              state.clock,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { guardianHerdId },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: {
                    herdId,
                    guardianHerdId,
                    ...(result.code === 'NOT_FOUND'
                      ? { enablingTool: 'manage_predation action=register' }
                      : {}),
                  },
                };
          }
          case 'install': {
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const controlId = stringArgAny(input, 'controlId', 'control_id');
            const permit = input['permit'] === true;
            const result = installPredatorControl(
              state,
              herdId,
              controlId,
              state.clock,
              permit,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: result.data.id },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: {
                    herdId,
                    controlId,
                    ...(result.code === 'NOT_FOUND'
                      ? { enablingTool: 'manage_predation action=register' }
                      : {}),
                  },
                };
          }
          case 'dispose': {
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const method = stringArgAny(input, 'method');
            if (
              method !== 'render' &&
              method !== 'compost' &&
              method !== 'bury'
            ) {
              return { state, code: 'VALIDATION_ERROR', data: { method } };
            }
            const result = chooseDisposalMethod(state, herdId, method);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    herdId,
                    method,
                    costCents: result.data.costCents,
                    economics: DISPOSAL_METHODS[method],
                  },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: {
                    herdId,
                    ...(result.code === 'NOT_FOUND'
                      ? { enablingTool: 'manage_predation action=register' }
                      : {}),
                  },
                };
          }
          case 'risk': {
            return {
              state,
              code: 'OK' as const,
              data: { risk: predationRiskView(state, seed) },
            };
          }
          case 'hygiene': {
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const result = checkBarnHygiene(state, herdId, state.clock, seed);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: result.data.id },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: {
                    herdId,
                    ...(result.code === 'NOT_FOUND'
                      ? { enablingTool: 'manage_predation action=register' }
                      : {}),
                  },
                };
          }
          case 'status': {
            return {
              state,
              code: 'OK' as const,
              data: {
                herds: (state.livestock ?? []).map((herd) => ({
                  herdId: herd.id,
                  enrolled: predationFor(herd) !== undefined,
                  head: herd.head,
                  events: predationFor(herd)?.events ?? [],
                  controls: predationFor(herd)?.controls ?? [],
                  disposalMethod: predationFor(herd)?.disposalMethod ?? null,
                  beddingConditionPct:
                    predationFor(herd)?.beddingConditionPct ?? null,
                  pestCount: predationFor(herd)?.pestCount ?? null,
                  lastHygieneDay: predationFor(herd)?.lastHygieneDay ?? null,
                  ...(predationFor(herd) === undefined
                    ? { enablingTool: 'manage_predation action=register' }
                    : {}),
                })),
                alerts: predationAlerts(state, seed).map((alert) => ({
                  ...alert,
                  enablingTool: alert.enablingTool ?? 'manage_predation',
                })),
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
