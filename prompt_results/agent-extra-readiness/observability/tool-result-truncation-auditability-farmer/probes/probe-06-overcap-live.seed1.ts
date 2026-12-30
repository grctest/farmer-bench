/**
 * Seed-1 probe (live over-cap boundary): an oversized `get_observation`
 * dispatched through the public `invokeTool` entry point, with the natural
 * farm shape intact. Records whether the result is bounded into an auditable
 * digest/preview envelope or whether `boundToolResultData` throws.
 * Run: bun prompt_results/agent-extra-readiness/observability/tool-result-truncation-auditability-farmer/probes/probe-06-overcap-live.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const baseField = run.state.fields[0];
if (baseField === undefined) throw new Error('seed-1 farm has no field');

// Clone the real field shape until the serialized observation is past 512 KiB.
const clonedFields = Array.from({ length: 3000 }, (_, index) => ({
  ...structuredClone(baseField),
  id: `F-${String(index).padStart(4, '0')}`,
}));
(run as unknown as { state: typeof run.state }).state = {
  ...run.state,
  fields: clonedFields,
};
const session = createSession(run);

let outcome: Record<string, unknown>;
try {
  const observation: any = await invokeTool(session, 'get_observation', {});
  outcome = {
    threw: false,
    ok: observation.ok,
    code: observation.code,
    dataTruncated: observation.data?.truncated === true,
    dataBytes:
      observation.data === undefined
        ? null
        : Buffer.byteLength(JSON.stringify(observation.data), 'utf8'),
    keys: Object.keys(observation.data ?? {}).slice(0, 16),
  };
} catch (error) {
  outcome = {
    threw: true,
    errorName: error instanceof Error ? error.name : typeof error,
    errorMessage: error instanceof Error ? error.message : String(error),
  };
}

console.log(
  JSON.stringify(
    {
      seed,
      fieldsInState: clonedFields.length,
      observationOutcome: outcome,
      harnessErrorsRecorded: session.harnessErrors.length,
      transcriptEntries: session.transcript.length,
    },
    null,
    2,
  ),
);