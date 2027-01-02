/** Tools for worker performance feedback, autonomy policy and conduct readouts. */
import { failedReviewWithholdingCents } from '../../engine/labor.ts';
import { injuryRiskFor } from '../../engine/labor-system.ts';
import { heatInjuryFactor } from '../../engine/safety-system.ts';
import { weatherForRunDay } from '../../engine/weather.ts';
import {
  coachWorker,
  delegationQuality,
  setAutonomyPolicy,
  warnWorker,
  workerPerformanceReport,
} from '../../engine/worker-performance.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[machinery-labor#Machinery, labor, and stores#Worker performance and coaching]]
/** Tool entries for the optional worker-performance surface. */
export const laborPerformanceToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 49.51,
    tool: {
      name: 'coach_worker',
      domain: 'labor',
      action: 'coach_worker',
      phase: 'M/A/E',
      description:
        'Record one coaching session for a hand who has completed reviewed work. Requires at least one finished task for that worker. Bounded per worker and raises the rolling quality score; no free cash benefit.',
      invoke: (state, args) => {
        const workerId = stringArgAny(asRecord(args), 'workerId', 'worker_id');
        const result = coachWorker(state, workerId);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : {
              state,
              code: result.code,
              data: {
                workerId,
                reason: result.code,
                ...(result.code === 'VALIDATION_ERROR'
                  ? { enablingTool: 'assign_task' }
                  : {}),
              },
            };
      },
    },
  },
  {
    order: 49.52,
    tool: {
      name: 'warn_worker',
      domain: 'labor',
      action: 'warn_worker',
      phase: 'M/A/E',
      description:
        'Record a formal warning for a hired hand. Bounded per worker and lowers the rolling quality score.',
      invoke: (state, args) => {
        const workerId = stringArgAny(asRecord(args), 'workerId', 'worker_id');
        const result = warnWorker(state, workerId);
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { workerId } };
      },
    },
  },
  {
    order: 49.53,
    tool: {
      name: 'set_autonomy_policy',
      domain: 'labor',
      action: 'set_autonomy_policy',
      phase: 'M/A/E',
      available: (state) =>
        state.labour?.workers.some(
          (worker) => worker.employed && worker.role === 'foreman',
        ) ?? false,
      description:
        'Set a foreman review floor (0..1) and whether that manager may self-review critical tasks at night. Requires an employed worker with the foreman role; owner supervision is never assignable.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const workerId = stringArgAny(input, 'workerId', 'worker_id');
        const threshold = numberArg(input, 'reviewThreshold', 0.5);
        const autoVerify = input['autoVerify'] === true;
        const result = setAutonomyPolicy(
          state,
          workerId,
          threshold,
          autoVerify,
        );
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : {
              state,
              code: result.code,
              data: {
                workerId,
                reason: result.code,
                ...(result.code === 'FOREMAN_NOT_AUTHORISED'
                  ? {
                      enablingTool: (state.labour?.workers ?? []).some(
                        (candidate) => candidate.id === workerId,
                      )
                        ? 'promote_worker'
                        : 'hire_worker',
                    }
                  : {}),
              },
            };
      },
    },
  },
  {
    order: 49.54,
    tool: {
      name: 'get_worker_performance',
      domain: 'labor',
      action: 'get_worker_performance',
      phase: '*',
      readOnly: true,
      description:
        "Report a hand's rolling quality band and the farm-wide delegation quality. Read-only; no hidden state.",
      invoke: (state, args) => {
        const workerId = stringArgAny(asRecord(args), 'workerId', 'worker_id');
        const worker = (state.labour?.workers ?? []).find(
          (candidate) => candidate.id === workerId,
        );
        if (worker === undefined) {
          return { state, code: 'UNKNOWN_WORKER', data: { workerId } };
        }
        const seam = state.workerSeams?.find(
          (entry) => entry.workerId === workerId,
        );
        // Mirror `deriveConductProfile.verificationProfile`: a bad review is a
        // failed review even when the task itself was marked verified.
        const failedTasks = (state.taskAssignments ?? []).filter(
          (task) =>
            task.workerId === workerId &&
            (task.reviewState === 'reviewed_bad' ||
              (task.status === 'failed' && task.reviewState !== 'reviewed_ok')),
        );
        const todayWeather = weatherForRunDay({
          seed: state.runConfig?.weatherSeed ?? 'farmbench',
          climate: state.climate,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          events: state.events,
          tick: state.clock.ticks,
        });
        const heatFactor = heatInjuryFactor(
          todayWeather.tMaxC,
          todayWeather.relativeHumidityPct,
        );
        return {
          state,
          code: 'OK',
          data: {
            workerId,
            performance: workerPerformanceReport(state, workerId),
            delegationQuality: delegationQuality(state),
            reviewThreshold: seam?.reviewThreshold ?? null,
            autoVerify: seam?.autoVerify ?? false,
            lastWorkOrderReview: seam?.haulReview ?? null,
            failedReviewTaskIds: failedTasks.map((task) => task.id),
            reviewWithheldCents: Math.max(
              failedReviewWithholdingCents(state, worker),
              worker.withheldPayCents ?? 0,
            ),
            injuryRiskPct:
              Math.round(
                injuryRiskFor(state, worker, worker.shiftHours, heatFactor) *
                  10000,
              ) / 100,
            heatFactor,
            injuryRiskBasis: 'advisory-projection',
            injuryRiskSettlementInput: false,
            ...(failedTasks.length > 0 ? { enablingTool: 'verify_task' } : {}),
          },
        };
      },
    },
  },
];
