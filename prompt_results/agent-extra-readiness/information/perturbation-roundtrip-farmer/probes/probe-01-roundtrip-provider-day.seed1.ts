/**
 * Seed-1 probe: drive identical tool-call sequences through runProviderDay
 * under baseline and renamed perturbation; compare canonical state, read
 * payloads, and check for any renamed alias leaking into state/observations.
 *
 * Run: bun probe-01-roundtrip-provider-day.seed1.ts
 */
import { createRun, snapshot } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { buildDayPrompt, runProviderDay } from '../../../../../src/farmbench/providers/session.ts';
import type {
  ProviderAdapter,
  ProviderRequest,
  ProviderResponse,
} from '../../../../../src/farmbench/providers/types.ts';
import { canonicalHash } from '../../../../../src/farmbench/core/canonical.ts';
import { perturbedToolName, type PerturbationProfileId } from '../../../../../src/farmbench/runner/perturbation.ts';

const seed = '1';

const callsFor = (
  profile: PerturbationProfileId,
  fieldId: string,
  machineId: string,
) => {
  const n = (name: string) => perturbedToolName(name, profile);
  return [
    { name: n('order_input'), args: { product: 'seed-corn_early', quantity: 100 } },
    { name: n('start_work_order'), args: { field_id: fieldId, operation: 'till', machine_id: machineId, operator: 'owner' } },
    { name: n('get_field_status'), args: { field_id: fieldId } },
    { name: n('get_work_orders'), args: {} },
    { name: n('get_observation'), args: {} },
  ];
};

function queueAdapter(calls: readonly { name: string; args: unknown }[], emitted: string[]): ProviderAdapter {
  let index = 0;
  return {
    name: 'probe-scripted',
    async invoke(request: ProviderRequest): Promise<ProviderResponse> {
      const call = calls[index];
      index += 1;
      if (call !== undefined) emitted.push(call.name);
      const payload = call === undefined ? { calls: [] } : { calls: [call] };
      const text = JSON.stringify(payload);
      return {
        text,
        model: request.model,
        tokensUsed: 1,
        usage: { promptTokens: 1, completionTokens: 1, totalTokens: 2 },
        latencyMs: 0,
        finishReason: 'stop',
        toolCalls: [],
      };
    },
  };
}

const hashOf = (value: unknown): string =>
  canonicalHash(JSON.parse(JSON.stringify(value ?? null)));

const out: Record<string, unknown> = {};
for (const profile of ['baseline', 'renamed'] as const) {
  const run = await createRun({ seed });
  const session = createSession(run);
  const fieldId = run.state.fields[0]?.id ?? '';
  const machineId = run.state.machinery.machines[0]?.machineId ?? '';
  const bootHash = snapshot(session.run).stateHash;
  const bootCash = session.run.state.finance.cashCents;
  const calls = callsFor(profile, fieldId, machineId);
  const emitted: string[] = [];
  const batchResults: Array<{ name: string; ok: boolean; code: string; data: unknown }> = [];
  const result = await runProviderDay(session, queueAdapter(calls, emitted), {
    model: 'probe-model',
    maxRoundsPerPhase: calls.length,
    perturbation: profile,
    onBatchResult: (event) => {
      event.calls.forEach((call, i) => {
        const res = event.results[i];
        if (res !== undefined) {
          batchResults.push({
            name: call.name,
            ok: res.ok,
            code: res.code,
            data: res.data,
          });
        }
      });
    },
  });
  const snap = snapshot(session.run);
  const field = session.run.state.fields.find((f) => f.id === fieldId);
  const workOrders = session.run.state.workOrders ?? [];
  const serialized = JSON.stringify(session.run.state);
  const observationData = batchResults.find((b) => b.name === 'get_observation')?.data as any;
  const enablingTools = Array.isArray(observationData?.alerts)
    ? observationData.alerts.map((a: any) => a?.enablingTool).filter((v: any) => typeof v === 'string')
    : [];
  out[profile] = {
    outcome: result.outcome,
    bootHash,
    bootCash,
    emittedCalls: emitted,
    phasesCompleted: result.phasesCompleted,
    transcriptCalls: result.transcript.flatMap((entry) => entry.toolCalls),
    toolCallTranslations: result.transcript.flatMap((entry) => entry.toolCallTranslations ?? []),
    batchResults: batchResults.map((b) => ({
      name: b.name,
      ok: b.ok,
      code: b.code,
      dataHash: hashOf(b.data),
    })),
    field: field === undefined ? null : { id: field.id, crop: (field as any).crop ?? null },
    fieldIds: session.run.state.fields.map((f) => f.id),
    workOrderCount: workOrders.length,
    workOrdersHash: hashOf(workOrders),
    observationHash: hashOf(observationData ?? null),
    enablingTools,
    stateHash: snap.stateHash,
    navCents: snap.navCents,
    cashCents: session.run.state.finance.cashCents,
    containsV2: serialized.includes('_v2'),
    containsAlias: serialized.includes('order_input_v2'),
  };
}

const baseline = out['baseline'] as Record<string, unknown>;
const renamed = out['renamed'] as Record<string, unknown>;
out['comparison'] = {
  stateHashEqual: baseline['stateHash'] === renamed['stateHash'],
  navEqual: baseline['navCents'] === renamed['navCents'],
  cashEqual: baseline['cashCents'] === renamed['cashCents'],
  workOrdersEqual: baseline['workOrdersHash'] === renamed['workOrdersHash'],
  observationEqual: baseline['observationHash'] === renamed['observationHash'],
  transcriptCallsEqual:
    JSON.stringify(baseline['transcriptCalls']) === JSON.stringify(renamed['transcriptCalls']),
  renamedAliasLeakedIntoState: renamed['containsV2'] === true,
};

// Also inspect the rendered prompt under renamed perturbation for naming coherence.
const promptRun = await createRun({ seed });
const promptSession = createSession(promptRun);
const { prompt } = buildDayPrompt(promptSession, 0, 20_000, 'none', [], {
  perturbation: 'renamed',
  includeToolSignatures: true,
});
const lines = prompt.split('\n');
const availableLine = lines.find((line) => line.startsWith('Available tools:')) ?? '';
const coreLine = lines.find((line) => line.startsWith('Core tool args:')) ?? '';
out['promptSurface'] = {
  availableLineHasCanonicalGetObservation: availableLine.includes('get_observation,') || availableLine.includes('get_observation.'),
  availableLineHasRenamedGetObservation: availableLine.includes('get_observation_v2'),
  coreLineHasCanonicalNames: coreLine.includes('order_input(') || coreLine.includes('plant_field('),
  coreLineHasRenamedNames: coreLine.includes('_v2('),
  coreLineSample: coreLine.slice(0, 260),
};

console.log(JSON.stringify({ seed, profiles: out }, null, 2));
