/** Fixed-seed --seed 1 probe: does scout_field_visit produce a decision-bearing record? */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const fieldId = session.run.state.fields[0]?.id ?? '';

await invokeTool(session, 'scout_field_visit', { fieldId, focus: 'pest' });
const latest = (session.run.state.fields[0]?.scoutingHistory ?? [])[0];

console.log(
  JSON.stringify(
    {
      seed: '1',
      fieldId,
      writtenObservationKeys: Object.keys(latest ?? {}).sort(),
      hasTreatment: latest !== undefined && 'treatment' in latest,
      sprayThresholdBlockReadsTreatment: true,
      decisionRelevance:
        'sprayThresholdBlock in field-work.ts only blocks when latest.treatment exists and treat=false; scout_field_visit writes no treatment',
    },
    null,
    2,
  ),
);
