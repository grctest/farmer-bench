import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeBatch,
  invokeTool,
  snapshotSessionMutable,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const summary = (session: ReturnType<typeof createSession>) => ({
  clock: session.run.state.clock,
  cashCents: session.run.state.finance.cashCents,
  workOrders: session.run.state.workOrders.map((order) => ({
    id: order.id,
    operation: order.operation,
    status: order.status,
    pausedReason: order.pausedReason,
    resumeConditions: (order as unknown as Record<string, unknown>)[
      'resumeConditions'
    ],
  })),
  roundsUsed: session.roundsUsed,
  transcriptLength: session.transcript.length,
  idempotencySize: session.idempotency.size,
  gridEntries: session.gridWorld.store.size,
});

const run = await createRun({ seed: '1' });
const session = createSession(run);

// 1. Orientation: what the agent can see before submitting a batch.
const observation = await invokeTool(session, 'get_observation');
const orientation = {
  observationOk: observation.ok,
  observationHasRounds:
    typeof observation.data === 'object' && observation.data !== null,
  workOrdersBefore: session.run.state.workOrders.length,
  roundsUsedBefore: session.roundsUsed,
  transcriptLengthBefore: session.transcript.length,
};

// 2. Snapshot captured immediately before the batch.
const preState = summary(session);
const snapshot = snapshotSessionMutable(session);
const snapshotFacts = {
  snapshotRunIsSameReference: snapshot.run === session.run,
  snapshotRoundUsed: snapshot.roundsUsed,
  snapshotTranscriptLength: snapshot.transcriptLength,
  snapshotGridStoreSize: snapshot.gridStore.size,
  snapshotIdempotencySize: snapshot.idempotency.size,
};

// 3. Batch: mutate work orders, trigger a mid-batch failure, then a later call.
const results = await invokeBatch(session, [
  { name: 'start_work_order', args: { operation: 'till', fieldId: 'F-001' } },
  { name: 'plant_field', args: { fieldId: 'F-001' } },
  { name: 'start_work_order', args: { operation: 'mulch', fieldId: 'F-001' } },
]);

const postState = summary(session);

console.log(
  JSON.stringify(
    {
      seed: '1',
      orientation,
      snapshotFacts,
      preState,
      batchResults: results.map((result) => ({
        ok: result.ok,
        code: result.code,
        dedupe: result.dedupe,
      })),
      postState,
      observations: {
        restoredBeforeAfter:
          postState.workOrders.length === preState.workOrders.length,
        failedStepSkippedLaterCall:
          postState.workOrders.length === preState.workOrders.length + 1,
        batchAbortedOnFailure: results.some(
          (result) => result.code === 'VALIDATION_ERROR',
        )
          ? postState.workOrders.filter(
              (order) => order.operation === 'mulch',
            ).length === 0
          : null,
        transcriptsAdded: postState.transcriptLength - preState.transcriptLength,
        roundsAdded: postState.roundsUsed - preState.roundsUsed,
      },
    },
    null,
    2,
  ),
);
