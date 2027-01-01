import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeBatch,
  invokeTool,
  sessionOperatorTelemetry,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

const observation = await invokeTool(session, 'get_observation');
const before = {
  workOrders: session.run.state.workOrders.length,
  roundsUsed: session.roundsUsed,
  transcriptLength: session.transcript.length,
};

const results = await invokeBatch(session, [
  {
    name: 'start_work_order',
    args: { operation: 'till', fieldId: 'F-001' },
    callId: 'rollback-probe-1',
  },
  { name: 'plant_field', args: { fieldId: 'F-001' } },
  {
    name: 'start_work_order',
    args: { operation: 'mulch', fieldId: 'F-001' },
    callId: 'rollback-probe-3',
  },
]);

const after = {
  workOrders: session.run.state.workOrders.length,
  roundsUsed: session.roundsUsed,
  transcriptLength: session.transcript.length,
};

const reuse = await invokeTool(
  session,
  'get_fields',
  {},
  'rollback-probe-1',
);

console.log(
  JSON.stringify(
    {
      seed: '1',
      observationOk: observation.ok,
      before,
      batchResults: results.map((result) => ({
        ok: result.ok,
        code: result.code,
        data:
          result.ok || result.data === null || typeof result.data !== 'object'
            ? null
            : {
                rolledBack: (result.data as Record<string, unknown>)[
                  'rolledBack'
                ],
                failedIndex: (result.data as Record<string, unknown>)[
                  'failedIndex'
                ],
                index: (result.data as Record<string, unknown>)['index'],
              },
      })),
      after,
      telemetry: sessionOperatorTelemetry(session).lastBatchRollback,
      observations: {
        restored: after.workOrders === before.workOrders,
        skippedLaterCall: results[2]?.code === 'BATCH_ROLLED_BACK',
        rolledBackReceipt: results[0]?.code === 'BATCH_ROLLED_BACK',
        callIdReleasedAfterRollback: {
          ok: reuse.ok,
          code: reuse.code,
          dedupe: reuse.dedupe,
        },
      },
    },
    null,
    2,
  ),
);
