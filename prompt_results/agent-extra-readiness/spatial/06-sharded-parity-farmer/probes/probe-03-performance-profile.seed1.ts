/**
 * Fixed-seed probe for the sharded-parity lens: the validity harness.
 *
 * Runs the named harness `runPerformanceProfile` with 1 timed sample (0 warmup)
 * and prints the `grid_night_close` sample's parity verdicts plus the
 * `comparePerformanceProfile` / `performanceProfileGate` outcome.
 *
 * Run: bun prompt_results/agent-extra-readiness/spatial/06-sharded-parity-farmer/probes/probe-03-performance-profile.seed1.ts
 */
import {
  comparePerformanceProfile,
  performanceProfileGate,
  runPerformanceProfile,
} from '../../../../../src/farmbench/validity/performance.ts';

const profile = await runPerformanceProfile({ samples: 1, warmupSamples: 0 });
const gridSample = profile.samples.find(
  (sample) => sample.label === 'grid_night_close',
);
console.log('== grid_night_close sample ==');
console.log(
  JSON.stringify(
    {
      label: gridSample?.label,
      p50Ms: gridSample?.p50Ms,
      p95Ms: gridSample?.p95Ms,
      parity: gridSample?.parity,
      parities: gridSample?.parities,
    },
    null,
    2,
  ),
);
const verdict = comparePerformanceProfile(profile);
const gate = performanceProfileGate(profile, { strict: true });
console.log('\n== verdicts ==');
console.log(`comparePerformanceProfile: pass=${verdict.pass} failures=${JSON.stringify(verdict.failures)}`);
console.log(`performanceProfileGate(strict): pass=${gate.pass} strict=${gate.strict} failures=${JSON.stringify(gate.failures)}`);
console.log(`labels measured=${JSON.stringify(profile.samples.map((s) => s.label))}`);
