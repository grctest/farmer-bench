/**
 * Fixed-seed (seed 1) production-attempt probe for the scoring-policy-hash
 * farmer.
 *
 * Runs one real managed attempt through `executeAttempt` with the deterministic
 * MockProvider, to see whether the production path can actually produce a
 * sealed result card for the fixed seed.
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/scoring-policy-hash/probes/probe-06-production-attempt.seed1.ts
 */
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { MockProvider } from '../../../../../src/farmbench/providers/mock.ts';
import { executeAttempt } from '../../../../../src/farmbench/season/attempt.ts';
import type { SeasonModelAttempt } from '../../../../../src/farmbench/season/manager.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const dataDir = await mkdtemp(join(tmpdir(), 'fb-scoring-policy-attempt-'));
const attempt: SeasonModelAttempt = {
  runId: 'probe-attempt-seed-1',
  seasonId: 'probe-season',
  modelKey: 'mock-model',
  seed,
  baseSeed: seed,
  seedIndex: 0,
  runNumber: 1,
  status: 'declared',
};

const adapter = new MockProvider([
  { id: 'mock-model', provider: 'mock', label: 'mock-model' } as any,
]);

let outcome: string;
let manifestSummary: Record<string, unknown> | null = null;
try {
  const result = await executeAttempt(
    attempt,
    adapter,
    { dataDir },
    1,
    catalog,
  );
  outcome = 'succeeded';
  manifestSummary = {
    runId: result.manifest.runId,
    failureClass: result.manifest.failureClass,
    outcome: result.manifest.outcome,
    navCents: result.manifest.navCents,
    contentHash: result.manifest.contentHash,
    archivePath: result.archivePath ?? null,
  };
} catch (error) {
  outcome = `threw: ${error instanceof Error ? error.message : String(error)}`;
  const cause =
    error instanceof Error && error.cause !== undefined
      ? error.cause instanceof Error
        ? error.cause.message
        : String(error.cause)
      : null;
  manifestSummary = { cause };
}

await rm(dataDir, { recursive: true, force: true });

console.log(
  JSON.stringify(
    {
      seed,
      attemptRunId: attempt.runId,
      outcome,
      manifestSummary,
    },
    null,
    2,
  ),
);
