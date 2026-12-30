/**
 * Fixed-seed dry-run preview probe (daytime) for the dispatcher stress audit.
 * Run: bun prompt_results/testing-readiness/dispatcher-phase-stress-farmer/probes/probe-dry-run.seed1.ts
 */
import { createRun, stateHash } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const before = stateHash(session.run.state);

const preview = await invokeTool(session, 'record_spill', {
  material: 'diesel',
  quantity: 5,
  unit: 'L',
  dry_run: true,
});
const afterPreview = stateHash(session.run.state);

const rejectedRead = await invokeTool(session, 'get_observation', {
  dry_run: true,
});

const previewData = preview.data as {
  dryRun?: boolean;
  stateChanged?: boolean;
  previewDigest?: string;
  previewChanges?: string[];
  code?: string;
};

console.log(
  JSON.stringify(
    {
      seed: '1',
      before,
      afterPreview,
      stateChangedByPreview: before !== afterPreview,
      preview: {
        ok: preview.ok,
        status: preview.status,
        code: preview.code,
        dryRun: previewData.dryRun ?? null,
        stateChanged: previewData.stateChanged ?? null,
        previewDigest: previewData.previewDigest ?? null,
        previewChanges: previewData.previewChanges ?? null,
      },
      rejectedReadOnReadOnly: {
        ok: rejectedRead.ok,
        status: rejectedRead.status,
        code: rejectedRead.code,
        data: rejectedRead.data,
      },
    },
    null,
    2,
  ),
);
