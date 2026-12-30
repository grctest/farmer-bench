/**
 * Seed-1 probe: do observability and perturbation actually change what the
 * model sees, and at which layer?
 *
 * Run: bun prompt_results/.../probes/probe-observation-projection.seed1.ts
 */
import { canonicalHash } from '../../../../../src/farmbench/core/canonical.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { applyObservability } from '../../../../../src/farmbench/runner/observability.ts';
import { applyPromptPerturbation } from '../../../../../src/farmbench/runner/perturbation.ts';

const seed = '1';
const run = await createRun({ seed });
const raw = buildObservation(run.state, { seed: run.seed });

function hash(value: unknown): string {
  return canonicalHash(JSON.parse(JSON.stringify(value)) as unknown);
}

const out: Record<string, unknown> = { seed };
out.rawObservationHash = hash(raw);
out.projection = {};
for (const level of ['full', 'noisy', 'delayed'] as const) {
  const projected = applyObservability(raw, { level, seed });
  out.projection[level] = {
    hash: hash(projected),
    differsFromRaw: hash(projected) !== hash(raw),
    observabilityField: (projected as { observability?: unknown }).observability,
  };
}

const promptText = 'You are a farmer.\nAvailable tools: get_observation, get_fields.';
out.perturbation = {};
for (const id of ['baseline', 'reworded', 'reordered', 'units'] as const) {
  const perturbed = applyPromptPerturbation(promptText, id);
  out.perturbation[id] = {
    changed: perturbed !== promptText,
    firstLine: perturbed.split('\n')[0],
  };
}

console.log(JSON.stringify(out, null, 2));
