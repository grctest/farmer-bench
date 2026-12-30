/** Probe 6: what year-scale / settlement evidence exists for bounded, warned, replayable LOD? */
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import {
  gridQualityFactorFor,
} from '../../../../../src/farmbench/engine/spatial/grid-tick.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const artifact = JSON.parse(
  readFileSync('docs/reference/scripted-year-baseline.json', 'utf8'),
) as Record<string, unknown>;
const attempts = (artifact['attempts'] ?? []) as Record<string, unknown>[];
const seed1 = attempts.find((entry) => entry['seed'] === '1') ?? null;

// Does a real seed-1 dispatcher run populate gridQuality that settlement reads?
const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1' });
const session = createSession(run);
for (let i = 0; i < 3; i += 1) {
  const r = await invokeTool(session, 'end_phase', {});
  if (!r.ok) throw new Error(`end_phase failed: ${r.code}`);
}
const gridQuality = session.run.state.gridQuality?.fields ?? {};
const firstFieldId = session.run.state.fields[0]!.id;
const qualityEntry = gridQuality[firstFieldId] ?? null;
const factor = gridQualityFactorFor(session.run.state, firstFieldId);
const observation = buildObservation(session.run.state, { catalog, seed: '1' });
const observationHasGridQuality = JSON.stringify(observation).includes('gridQuality');

console.log(
  JSON.stringify(
    {
      seed: '1',
      committedReferenceArtifact: {
        path: 'docs/reference/scripted-year-baseline.json',
        days: artifact['days'],
        years: artifact['years'],
        driver: artifact['driver'],
        ruleset: artifact['ruleset'],
        seed1Attempt: seed1,
        attemptKeys: seed1 === null ? [] : Object.keys(seed1),
        hasLodFields:
          seed1 === null
            ? false
            : Object.keys(seed1).some((key) => /lod|cell|lod|coarsen/i.test(key)),
      },
      liveShortProbe: {
        phasesRun: 3,
        tick: session.run.state.clock.ticks,
        gridQualityFieldIds: Object.keys(gridQuality),
        qualityEntry,
        gridQualityFactorForField: factor,
        observationHasGridQuality,
      },
    },
    null,
    2,
  ),
);
