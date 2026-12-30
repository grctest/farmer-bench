/**
 * Seed-1 probe: run the identical tool sequence at each fidelity level and
 * compare write-tool payloads and final canonical state hashes.
 *
 * Run: bun probe-03-round-trip.seed1.ts
 */
import { createRun, snapshot } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { OBSERVABILITY_LEVELS, type ObservabilityLevel } from '../../../../../src/farmbench/runner/observability.ts';
import { canonicalHash } from '../../../../../src/farmbench/core/canonical.ts';

const seed = '1';
const baseRun = await createRun({ seed });
const hashOf = (value: unknown): string =>
  canonicalHash(JSON.parse(JSON.stringify(value ?? null)));

const out: Record<string, unknown> = {};
for (const level of OBSERVABILITY_LEVELS) {
  const session = createSession(baseRun, undefined, undefined, {
    observability: level as ObservabilityLevel,
  });
  const bootHash = snapshot(session.run).stateHash;
  const trace: Array<Record<string, unknown>> = [];

  const call = async (name: string, args?: unknown) => {
    const r: any = await invokeTool(session, name, args);
    trace.push({
      tool: name,
      ok: r.ok,
      code: r.code,
      dataHash: hashOf(r.data),
      hasObservabilityBlock: r.data?.observability !== undefined,
    });
    return r;
  };

  // One deterministic mutation that does not depend on a read payload.
  await call('order_input', { product: 'seed-corn_early', quantity: 100 });
  const hashAfterMutation = snapshot(session.run).stateHash;

  // Advance one full simulated day through the public clock tools.
  for (let i = 0; i < 6; i += 1) {
    const phase = session.run.state.clock.phase;
    if (session.reflectionPhase) {
      await call('end_day');
    } else if (phase === 'night') {
      await call('end_day');
    } else {
      await call('end_phase');
    }
    if (i >= 3 && !session.reflectionPhase && session.run.state.clock.phase === 'morning') break;
  }

  const snap = snapshot(session.run);
  out[level] = {
    bootHash,
    hashAfterMutation,
    trace,
    finalStateHash: snap.stateHash,
    navCents: snap.navCents,
    day: session.run.state.clock.day,
    phase: session.run.state.clock.phase,
    observability: session.observability,
  };
}

console.log(JSON.stringify({ seed, levels: out }, null, 2));
