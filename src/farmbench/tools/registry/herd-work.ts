/** Agent tool for mustered herd-work days and the vaccine cold chain. */

import type { HerdWorkKind } from '../../engine/herd-work.ts';
import {
  HERD_WORK_KINDS,
  herdFecRecord,
  herdWorkAlerts,
  herdWorkFor,
  herdWorkGuidance,
  restockVaccine,
  runDrenchDecision,
  runHoofTrimSession,
  runWeighSession,
  scheduleHerdWorkDay,
  VACCINE_RESTOCK_COST_CENTS,
  vaccineEfficacy,
} from '../../engine/herd-work.ts';
import { powerAvailable } from '../../engine/power-system.ts';
import { stockOperatorQualified } from '../../engine/routine-husbandry.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

// @lat: [[livestock-systems#Livestock systems#Herd-work days]]
function derivedFec(
  state: FarmState,
  sessionId: string,
): {
  readonly fecEpg: number;
  readonly daysSinceFec: number;
} | null {
  const session = herdWorkFor(state).sessions.find(
    (entry) => entry.id === sessionId,
  );
  if (session === undefined) return null;
  return herdFecRecord(state, session.herdId);
}

/** Herd-work actions that mutate state and therefore need a stock operator. */
const MUTATING_HERD_WORK_ACTIONS: ReadonlySet<string> = new Set([
  'schedule',
  'weigh',
  'trim',
  'hoof_trim',
  'drench',
  'restock_vaccine',
]);

/** Single entry point for the opt-in herd-work domain. */
export const herdWorkToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 116.1,
    tool: {
      name: 'manage_herd_work',
      domain: 'livestock',
      action: 'manage_herd_work',
      phase: 'M/A/E',
      description:
        'Mustered herd work: schedule a trim/weigh/drench session (returns its proposed work order and activation path), complete a trim, weigh or drench decision (drench reports withdrawal ticks and residue-tested products it gates; completion reports the posted session cost and overtime), restock vaccine after a cold-chain excursion once the fridge is powered and in range, or read sessions, resistance and vaccine efficacy.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          action: {
            type: 'string',
            enum: [
              'schedule',
              'weigh',
              'trim',
              'hoof_trim',
              'drench',
              'restock_vaccine',
              'status',
            ],
          },
          verb: { type: 'string' },
          herdId: { type: 'string' },
          herd_id: { type: 'string' },
          kind: {
            type: 'string',
            enum: ['hoof_trim', 'weigh', 'drench', 'trim'],
          },
          task: { type: 'string' },
          day: { type: 'integer', minimum: 1, maximum: 365 },
          sessionId: { type: 'string' },
          session_id: { type: 'string' },
          product: { type: 'string' },
          product_id: { type: 'string' },
          operatorId: { type: 'string' },
          operator_id: { type: 'string' },
          fecEpg: { type: 'number', minimum: 0 },
          daysSinceFec: { type: 'integer', minimum: 0 },
          skill: { type: 'number' },
          dry_run: { type: 'boolean' },
        },
      },
      invoke: (
        state: FarmState,
        args: unknown,
        context?: { seed?: string },
      ): ToolInvocationResult => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
        const operatorId = stringArgAny(input, 'operatorId', 'operator_id');
        // An omitted operator binds to the hand already assigned to the
        // session's herd_work order instead of silently falling back to the
        // owner, so a non-stockperson bound to a muster cannot complete it.
        const sessionId = stringArgAny(input, 'sessionId', 'session_id');
        const boundOperatorId =
          operatorId.length > 0 || sessionId.length === 0
            ? operatorId
            : (() => {
                const session = herdWorkFor(state).sessions.find(
                  (entry) => entry.id === sessionId,
                );
                const orderId = session?.workOrderId;
                if (orderId === undefined) return '';
                const order = state.workOrders.find(
                  (entry) => entry.id === orderId,
                );
                return order?.operatorId ?? '';
              })();
        // Caller skill is never an authority: name the exact supplied keys so
        // a successful call echoes what it ignored instead of dropping them.
        const ignoredOperatorArgs = ['skill', 'operatorSkill'].filter(
          (key) => input[key] !== undefined,
        );
        const operatorEcho =
          ignoredOperatorArgs.length === 0
            ? {}
            : { ignoredArgs: ignoredOperatorArgs };
        if (
          MUTATING_HERD_WORK_ACTIONS.has(action) &&
          !stockOperatorQualified(state, boundOperatorId)
        ) {
          return {
            state,
            code: 'OPERATOR_NOT_QUALIFIED',
            data: {
              operatorId: boundOperatorId,
              action,
              enablingTool: 'manage_workforce',
              ...(ignoredOperatorArgs.length === 0
                ? {}
                : { ignoredArgs: ignoredOperatorArgs }),
            },
          };
        }
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        switch (action) {
          case 'schedule': {
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const rawKind =
              stringArgAny(input, 'kind') || stringArgAny(input, 'task');
            const kind = rawKind === 'trim' ? 'hoof_trim' : rawKind;
            if (!(kind in HERD_WORK_KINDS)) {
              return { state, code: 'VALIDATION_ERROR', data: { kind } };
            }
            const day = numberArg(input, 'day', state.clock.day);
            const result = scheduleHerdWorkDay(
              state,
              herdId,
              kind as HerdWorkKind,
              day,
              state.clock,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { ...result.data, ...operatorEcho },
                }
              : { state: result.state, code: result.code, data: { herdId } };
          }
          case 'weigh': {
            const sessionId = stringArgAny(input, 'sessionId', 'session_id');
            const result = runWeighSession(state, sessionId, seed);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { ...result.data, id: sessionId, ...operatorEcho },
                }
              : { state: result.state, code: result.code, data: { sessionId } };
          }
          case 'trim':
          case 'hoof_trim': {
            const sessionId = stringArgAny(input, 'sessionId', 'session_id');
            const result = runHoofTrimSession(state, sessionId);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { ...result.data, id: sessionId, ...operatorEcho },
                }
              : { state: result.state, code: result.code, data: { sessionId } };
          }
          case 'drench': {
            const sessionId = stringArgAny(input, 'sessionId', 'session_id');
            const product = stringArgAny(input, 'product', 'product_id');
            const derived = derivedFec(state, sessionId);
            const ignoredArgs = [
              ...ignoredOperatorArgs,
              ...(input['fecEpg'] === undefined &&
              input['fec_epg'] === undefined
                ? []
                : ['fecEpg']),
              ...(input['daysSinceFec'] === undefined &&
              input['days_since_fec'] === undefined
                ? []
                : ['daysSinceFec']),
            ];
            const ignored = ignoredArgs.length === 0 ? {} : { ignoredArgs };
            if (derived === null) {
              return {
                state,
                code: 'PRECONDITION_FAILED',
                data: {
                  sessionId,
                  enablingTool: 'run_herd_diagnostic',
                  ...ignored,
                },
              };
            }
            const result = runDrenchDecision(
              state,
              sessionId,
              product,
              derived.fecEpg,
              derived.daysSinceFec,
              state.clock,
              seed,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { ...result.data, id: sessionId, ...ignored },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { sessionId, ...ignored },
                };
          }
          case 'restock_vaccine': {
            const result = restockVaccine(state, state.clock);
            if (!result.ok) {
              return {
                state: result.state,
                code: result.code,
                data: {
                  enablingTool: powerAvailable(state)
                    ? 'manage_herd_work'
                    : 'repair_infrastructure_asset',
                  ...operatorEcho,
                },
              };
            }
            return {
              state: result.state,
              code: 'OK' as const,
              data: { ...result.data, ...operatorEcho },
            };
          }
          case 'status': {
            const work = herdWorkFor(state);
            const guidance = herdWorkGuidance(state);
            // Name the next session so a status read is actionable without
            // parsing the whole session list.
            const pending = work.sessions
              .filter((session) => !session.complete)
              .sort(
                (left, right) =>
                  left.scheduledYearIndex * 365 +
                  left.scheduledDay -
                  (right.scheduledYearIndex * 365 + right.scheduledDay),
              )[0];
            return {
              state,
              code: 'OK' as const,
              data: {
                sessions: work.sessions,
                nextSession:
                  pending === undefined
                    ? null
                    : {
                        id: pending.id,
                        kind: pending.kind,
                        herdId: pending.herdId,
                        scheduledYearIndex: pending.scheduledYearIndex,
                        scheduledDay: pending.scheduledDay,
                        enablingTool: 'manage_herd_work',
                      },
                enablingTool: guidance.enablingTool,
                nextAction: guidance.nextAction,
                ...(guidance.fecEnablingTool === undefined
                  ? {}
                  : { fecEnablingTool: guidance.fecEnablingTool }),
                ...(guidance.vaccineRecovery === undefined
                  ? {}
                  : { vaccineRecovery: guidance.vaccineRecovery }),
                drenchResistance: work.drenchResistance,
                lastDrenchProduct: work.lastDrenchProduct ?? {},
                fridgeTempC: work.fridgeTempC,
                fridgeExcursions: work.fridgeExcursions,
                fridgeMaterialized:
                  state.extendedSystems?.herdWork !== undefined,
                vaccineEfficacy: vaccineEfficacy(state),
                vaccineRestockCostCents: VACCINE_RESTOCK_COST_CENTS,
                alerts: herdWorkAlerts(state).map((alert) => alert.id),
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
