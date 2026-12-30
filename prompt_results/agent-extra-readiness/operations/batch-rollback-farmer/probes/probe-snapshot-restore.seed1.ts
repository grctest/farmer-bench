import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
  restoreSessionMutable,
  snapshotSessionMutable,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

// Allocate a live grid entry (grids are created on the first phase tick).
await invokeTool(session, 'end_phase');
const gridEntry = [...session.gridWorld.store.values()][0];
if (gridEntry === undefined) throw new Error('expected a live grid entry');
const originalCell = gridEntry.field.layers.nitrogenKgHa[0];
const originalChecksum = gridEntry.checksum;

const snapshot = snapshotSessionMutable(session);

// 1. Simulate the state + grid mutation an early batch step would apply.
gridEntry.field.layers.nitrogenKgHa[0] = 999;
await invokeTool(
  session,
  'start_work_order',
  { operation: 'till', fieldId: 'F-001' },
);

const mutatedCell = [...session.gridWorld.store.values()][0]?.field.layers
  .nitrogenKgHa[0];
const mutatedWorkOrders = session.run.state.workOrders.length;

restoreSessionMutable(session, snapshot);
const restoredEntry = [...session.gridWorld.store.values()][0];

// 2. An uncaptured seam: callIdFingerprints survives restoreSessionMutable.
const fingerprintSnapshot = snapshotSessionMutable(session);
await invokeTool(session, 'get_work_orders', {}, 'cid-1');
const fingerprintsBeforeRestore = [...session.callIdFingerprints.keys()];
restoreSessionMutable(session, fingerprintSnapshot);
const fingerprintsAfterRestore = [...session.callIdFingerprints.keys()];
const conflictAfterRestore = await invokeTool(
  session,
  'get_fields',
  {},
  'cid-1',
);

console.log(
  JSON.stringify(
    {
      seed: '1',
      grid: {
        originalCell,
        originalChecksum,
        mutatedCell,
        restoredCell: restoredEntry?.field.layers.nitrogenKgHa[0] ?? null,
        restoredChecksum: restoredEntry?.checksum ?? null,
        gridRestored: restoredEntry?.checksum === originalChecksum,
      },
      runState: {
        mutatedWorkOrders,
        restoredWorkOrders: session.run.state.workOrders.length,
        workOrderStateRestored: session.run.state.workOrders.length === 0,
      },
      uncapturedSeam: {
        fingerprintsBeforeRestore,
        fingerprintsAfterRestore,
        conflictAfterRestore: {
          ok: conflictAfterRestore.ok,
          code: conflictAfterRestore.code,
          reason:
            typeof conflictAfterRestore.data === 'object' &&
            conflictAfterRestore.data !== null
              ? (conflictAfterRestore.data as Record<string, unknown>)['reason']
              : null,
        },
      },
    },
    null,
    2,
  ),
);
