/**
 * Fixed-seed (seed 1) probe for the catalog-provenance-register farmer audit.
 *
 * Stage 8: what a deterministic seed-1 season run shows about registers. A
 * full 365-day dispatcher year costs ~42s per 20 phases in this checkout, so
 * this probe measures the per-phase cost and runs one full day through the
 * public dispatcher, recording that provenance is load-time state.
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/catalog-provenance-register/probes/probe-06-season-evidence.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { catalogProvenanceRegister } from '../../../../../src/farmbench/validity/catalog-provenance.ts';
import { hashCatalogProvenance } from '../../../../../src/farmbench/catalog/loader.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

const run = await createRun({ seed });
const session = createSession(run);
const before = catalogProvenanceRegister();

const phaseStartMs = Date.now();
const phaseResults: Array<{ readonly tick: number; readonly code: string }> = [];
for (let index = 0; index < 4; index += 1) {
  const result = await invokeTool(
    session,
    session.reflectionPhase ? 'end_day' : 'end_phase',
  );
  phaseResults.push({
    tick: session.run.state.clock.ticks,
    code: result.code,
  });
}
const elapsedMs = Date.now() - phaseStartMs;

const after = catalogProvenanceRegister();
const status = await invokeTool(session, 'get_validity_status');

out.dispatch = {
  phasesRun: phaseResults.length,
  phaseResults,
  elapsedMs,
  msPerPhase: Math.round(elapsedMs / phaseResults.length),
  estimatedFullYearMs: Math.round((elapsedMs / phaseResults.length) * 1460),
  finalTick: session.run.state.clock.ticks,
  finalDay: session.run.state.clock.day,
  stateHash: session.run.stateHash,
};

out.provenance = {
  beforeHash: before.provenanceHash,
  afterHash: after.provenanceHash,
  hashStableAcrossTicks: before.provenanceHash === after.provenanceHash,
  beforeCounts: before.counts,
  afterCounts: after.counts,
  countsStableAcrossTicks:
    JSON.stringify(before.counts) === JSON.stringify(after.counts),
  hashCatalogProvenance: hashCatalogProvenance(),
  validityStatusCounts:
    (status.data as { catalogProvenance?: unknown } | undefined)
      ?.catalogProvenance ?? null,
};

console.log(JSON.stringify(out, null, 2));
