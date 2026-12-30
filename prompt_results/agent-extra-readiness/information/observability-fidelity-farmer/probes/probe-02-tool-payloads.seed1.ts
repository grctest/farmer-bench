/**
 * Seed-1 probe: do read-tool payloads carry the same values at every fidelity
 * level? Calls a representative set of read tools through the public
 * dispatcher at each level and compares payloads and state hashes.
 *
 * Run: bun probe-02-tool-payloads.seed1.ts
 */
import { createRun, snapshot } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { OBSERVABILITY_LEVELS, type ObservabilityLevel } from '../../../../../src/farmbench/runner/observability.ts';
import { canonicalHash } from '../../../../../src/farmbench/core/canonical.ts';

const seed = '1';
const baseRun = await createRun({ seed });
const calls: Array<{ name: string; args?: unknown }> = [
  { name: 'get_observation', args: {} },
  { name: 'get_fields', args: {} },
  { name: 'get_field_status', args: { field_id: 'F-001' } },
  { name: 'get_herd_status', args: {} },
  { name: 'get_finance', args: {} },
  { name: 'get_inventory', args: {} },
  { name: 'get_market_prices', args: {} },
  { name: 'get_work_orders', args: {} },
  { name: 'get_nav_breakdown', args: {} },
];

function collect(obj: unknown, key: string, out: unknown[] = []): unknown[] {
  if (Array.isArray(obj)) for (const v of obj) collect(v, key, out);
  else if (obj !== null && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (k === key) out.push(v);
      collect(v, key, out);
    }
  }
  return out;
}

const hashOf = (value: unknown): string =>
  canonicalHash(JSON.parse(JSON.stringify(value ?? null)));
const result: Record<string, unknown> = {};
const fullData: Record<string, unknown> = {};

for (const level of OBSERVABILITY_LEVELS) {
  const session = createSession(baseRun, undefined, undefined, {
    observability: level as ObservabilityLevel,
  });
  const bootHash = snapshot(session.run).stateHash;
  const payloads: Record<string, unknown> = {};
  for (const call of calls) {
    const r: any = await invokeTool(session, call.name, call.args);
    const data = r.data ?? {};
    payloads[call.name] = {
      ok: r.ok,
      code: r.code,
      hasObservability: data.observability !== undefined,
      observabilityLevel: data.observability?.level ?? null,
      payloadHash: hashOf(data),
      soilWaterValues: collect(data, 'soilWaterMm'),
      healthPctValues: collect(data, 'healthPct'),
    };
    if (level === 'full') fullData[call.name] = data;
  }
  const perCallDiff: Record<string, unknown> = {};
  for (const call of calls) {
    const d = payloads[call.name] as Record<string, unknown>;
    const full = fullData[call.name];
    perCallDiff[call.name] = {
      sameAsFull: d.payloadHash === hashOf(full),
      hasObservability: d.hasObservability,
      observabilityLevel: d.observabilityLevel,
      soilWaterValues: d.soilWaterValues,
      healthPctValues: d.healthPctValues,
    };
  }
  result[level] = {
    bootHash,
    stateHashAfterReads: snapshot(session.run).stateHash,
    calls: perCallDiff,
  };
}

console.log(
  JSON.stringify(
    {
      seed,
      baselineHash: snapshot(baseRun).stateHash,
      levels: result,
      fullObservationSoilWater: (fullData['get_observation'] as any)?.fields?.[0]?.soilWaterMm ?? null,
      fullFieldsSoilWater: collect(fullData['get_fields'], 'soilWaterMm'),
    },
    null,
    2,
  ),
);
