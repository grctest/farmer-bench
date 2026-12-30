/**
 * Fixed-seed (seed 1) probe for the fairness-knob-pinning farmer audit.
 *
 * Stages 1-2: what the agent sees on orientation, and which knobs actually
 * change the observation on a seed-1 run.
 *
 * Run: bun prompt_results/agent-extra-readiness/validity/fairness-knob-pinning/probes/probe-orientation-inventory.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { canonicalHash } from '../../../../../src/farmbench/core/canonical.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

// --- Stage 1: orientation through the public tool surface ---
const run = await createRun({ seed });
const session = createSession(run);
const tools = availableTools(session);
out.tools = {
  total: tools.length,
  hasValidityTool: tools.includes('get_validity_status'),
  hasObservationTool: tools.includes('get_observation'),
};

const validityStatus = await invokeTool(session, 'get_validity_status');
out.validityStatus = {
  code: validityStatus.code,
  data: validityStatus.data,
};

const obs = await invokeTool(session, 'get_observation');
const obsData = obs.data as Record<string, unknown>;
out.observation = {
  code: obs.code,
  topLevelKeys: Object.keys(obsData).sort(),
  hasRunConfig: Object.hasOwn(obsData, 'runConfig'),
  fairnessFields: Object.keys(obsData).filter((key) =>
    key.toLowerCase().includes('fair'),
  ),
};

// Does the agent-visible validity surface name any observation-affecting knob?
const statusText = JSON.stringify(validityStatus.data ?? {});
out.validityStatusNamesKnobs = {
  mentionsObservability: statusText.includes('observability'),
  mentionsDifficulty: statusText.includes('difficulty'),
  mentionsPerturbation: statusText.includes('perturbation'),
  mentionsStance: statusText.includes('stance'),
  mentionsInspection: statusText.includes('inspection'),
  mentionsSeeds: statusText.includes('seed'),
};

// --- Stage 2: knob inventory for observations ---
out.runConfig = run.state.runConfig;

function obsHashOf(r: Awaited<ReturnType<typeof createRun>>): string {
  const observation = JSON.parse(
    JSON.stringify(buildObservation(r.state, { seed: r.seed })),
  ) as unknown;
  return canonicalHash(observation);
}

const baselineRun = await createRun({ seed });
const baselineHash = obsHashOf(baselineRun);
out.knobEffect = { baseline: baselineHash };

// seed changes weather/market draws -> observation should differ
const otherSeed = await createRun({ seed: '2' });
out.knobEffect.seed2 = {
  hash: obsHashOf(otherSeed),
  differs: obsHashOf(otherSeed) !== baselineHash,
};

// observability level changes what the model sees
const fullObservationHash = obsHashOf(
  await createRun({ seed, observability: 'full' }),
);
for (const level of ['full', 'noisy', 'delayed', 'missing'] as const) {
  try {
    const r = await createRun({ seed, observability: level });
    out.knobEffect[`observability:${level}`] = {
      hash: obsHashOf(r),
      differsFromFull: obsHashOf(r) !== fullObservationHash,
      runConfigObservability: r.state.runConfig.observability,
    };
  } catch (error) {
    out.knobEffect[`observability:${level}`] = {
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

// difficulty changes starting capital / land / shock rate
const standardDifficultyHash = obsHashOf(
  await createRun({ seed, difficulty: 'standard' }),
);
for (const tier of ['standard', 'hard'] as const) {
  try {
    const r = await createRun({ seed, difficulty: tier });
    out.knobEffect[`difficulty:${tier}`] = {
      hash: obsHashOf(r),
      differsFromStandard: obsHashOf(r) !== standardDifficultyHash,
      cashCents: r.state.finance.cashCents,
    };
  } catch (error) {
    out.knobEffect[`difficulty:${tier}`] = {
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

// perturbation does not touch engine state but changes the prompt/interface
const perturbed = await createRun({ seed, perturbationProfile: 'reordered' });
out.knobEffect['perturbation:reordered'] = {
  observationHash: obsHashOf(perturbed),
  observationDiffers: obsHashOf(perturbed) !== baselineHash,
  runConfigPerturbation: perturbed.state.runConfig.perturbationProfile,
};

// catalog hash is a run-level fairness fact
out.runIdentity = {
  seed: run.seed,
  catalogHash: run.catalogHash,
  rulesHashOfRunConfig: canonicalHash(run.state.runConfig),
};

console.log(JSON.stringify(out, null, 2));
