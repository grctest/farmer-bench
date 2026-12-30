/**
 * Probe 5 — seed 1: deleting more than three structured entries triggers
 * CONFIRM_REQUIRED; supplying confirm_delete is rejected before the handler,
 * so the confirmation path is a dead end through the dispatcher.
 * Run: bun prompt_results/agent-extra-readiness/information/agent-memory-archival-recall-farmer/probes/probe-05-confirm-delete-deadend.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const session = createSession(run);

await invokeTool(session, 'update_memory', {
  patch: {
    notes: {
      n1: { text: 'one' },
      n2: { text: 'two' },
      n3: { text: 'three' },
      n4: { text: 'four' },
    },
  },
});

const bulkDelete = await invokeTool(session, 'update_memory', {
  patch: {
    notes: { n1: null, n2: null, n3: null, n4: null },
  },
});
const confirmedDelete = await invokeTool(session, 'update_memory', {
  patch: {
    notes: { n1: null, n2: null, n3: null, n4: null },
  },
  confirm_delete: true,
});

console.log(
  JSON.stringify(
    {
      seed: '1',
      bulkDelete: { code: bulkDelete.code, data: bulkDelete.data },
      confirmedDelete: {
        code: confirmedDelete.code,
        data: confirmedDelete.data,
      },
      remainingEntryIds: Object.keys(
        session.run.state.memory?.entries?.notes ?? {},
      ),
    },
    null,
    2,
  ),
);
