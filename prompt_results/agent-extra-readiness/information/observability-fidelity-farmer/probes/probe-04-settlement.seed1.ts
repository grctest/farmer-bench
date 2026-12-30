/**
 * Seed-1 probe: settlement parity across fidelity levels. Runs the same
 * one-simulated-day lifecycle driver (noop_loop) at each level and compares
 * final hash, NAV, cash and outcome.
 *
 * Run: bun probe-04-settlement.seed1.ts
 */
import { runLifecycleDriver } from '../../../../../src/farmbench/runner/lifecycle-drivers.ts';
import { OBSERVABILITY_LEVELS } from '../../../../../src/farmbench/runner/observability.ts';

const seed = '1';
const out: Record<string, unknown> = {};
for (const level of OBSERVABILITY_LEVELS) {
  const r = await runLifecycleDriver('noop_loop', seed, 1, {
    observability: level,
  });
  out[level] = {
    outcome: r.outcome,
    ticks: r.ticks,
    finalHash: r.finalHash,
    navCents: r.navCents,
    cashCents: r.cashCents ?? null,
    openingNavCents: r.openingNavCents ?? null,
    observabilityLevel: r.observabilityLevel ?? null,
    runConfigObservability: r.runConfig?.observabilityLevel ?? null,
  };
}
console.log(JSON.stringify({ seed, levels: out }, null, 2));
