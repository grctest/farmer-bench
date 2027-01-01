/**
 * Deterministic provider-day round trip used to demonstrate the perturbation
 * contract through the public CLI without a live model provider.
 *
 * The adapter emits the profile's visible tool names (`*_v2` under `renamed`)
 * and the real provider session translates them back before dispatch, so the
 * resulting canonical state hash and read payload hashes are comparable
 * across profiles at a fixed seed.
 */
import { canonicalHash } from '../core/canonical.ts';
import { createRun, snapshot } from '../engine/facade.ts';
import { runProviderDay } from '../providers/session.ts';
import type {
  ProviderAdapter,
  ProviderRequest,
  ProviderResponse,
} from '../providers/types.ts';
import { createSession } from './dispatcher.ts';
import {
  type PerturbationProfileId,
  perturbationProfile,
  perturbedToolName,
} from './perturbation.ts';

/** Structured round-trip evidence for one deterministic provider day. */
export interface PerturbationRoundtripResult {
  readonly seed: string;
  readonly perturbation: PerturbationProfileId;
  readonly outcome: string;
  readonly stateHash: string;
  readonly navCents: number;
  readonly cashCents: number;
  readonly emittedCalls: readonly string[];
  readonly transcriptCalls: readonly string[];
  readonly toolCallTranslations: readonly {
    readonly requested: string;
    readonly canonical: string;
  }[];
  readonly readHashes: {
    readonly fieldStatus: string;
    readonly workOrders: string;
    readonly observation: string;
  };
  readonly aliasInState: boolean;
}

interface ScriptedCall {
  readonly name: string;
  readonly args: Record<string, unknown>;
}

function hashPayload(value: unknown): string {
  return canonicalHash(JSON.parse(JSON.stringify(value ?? null)));
}

function scriptedQueueAdapter(
  calls: readonly ScriptedCall[],
  emitted: string[],
): ProviderAdapter {
  let index = 0;
  return {
    name: 'scripted-provider',
    async invoke(request: ProviderRequest): Promise<ProviderResponse> {
      const call = calls[index];
      index += 1;
      if (call !== undefined) emitted.push(call.name);
      const payload = call === undefined ? { calls: [] } : { calls: [call] };
      return {
        text: JSON.stringify(payload),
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

/**
 * Runs one provider day under the given perturbation profile with a fixed
 * sequence of real farm mutations and reads.
 */
export async function runPerturbationRoundtripDay(
  seed: string,
  perturbation: PerturbationProfileId,
): Promise<PerturbationRoundtripResult> {
  const run = await createRun({ seed });
  const session = createSession(run);
  const fieldId = run.state.fields[0]?.id ?? '';
  const machineId = run.state.machinery.machines[0]?.machineId ?? '';
  const emit = (canonical: string) =>
    perturbedToolName(canonical, perturbation);
  const calls: ScriptedCall[] = [
    {
      name: emit('order_input'),
      args: { product: 'seed-corn_early', quantity: 100 },
    },
    {
      name: emit('start_work_order'),
      args: {
        field_id: fieldId,
        operation: 'till',
        machine_id: machineId,
        operator: 'owner',
      },
    },
    { name: emit('get_field_status'), args: { field_id: fieldId } },
    { name: emit('get_work_orders'), args: {} },
    { name: emit('get_observation'), args: {} },
  ];
  const emitted: string[] = [];
  let fieldStatus: unknown = null;
  let workOrders: unknown = null;
  let observation: unknown = null;
  const result = await runProviderDay(
    session,
    scriptedQueueAdapter(calls, emitted),
    {
      model: 'scripted-provider',
      maxRoundsPerPhase: calls.length,
      perturbation,
      onBatchResult: (event) => {
        event.calls.forEach((call, index) => {
          const payload = event.results[index]?.data;
          if (call.name === 'get_field_status') fieldStatus = payload;
          if (call.name === 'get_work_orders') workOrders = payload;
          if (call.name === 'get_observation') observation = payload;
        });
      },
    },
  );
  const terminal = snapshot(session.run);
  const suffix = perturbationProfile(perturbation).toolSuffix;
  const serialized = JSON.stringify(session.run.state);
  return {
    seed,
    perturbation,
    outcome: result.outcome,
    stateHash: terminal.stateHash,
    navCents: terminal.navCents,
    cashCents: session.run.state.finance.cashCents,
    emittedCalls: emitted,
    transcriptCalls: result.transcript.flatMap((entry) => entry.toolCalls),
    toolCallTranslations: result.transcript.flatMap(
      (entry) => entry.toolCallTranslations ?? [],
    ),
    readHashes: {
      fieldStatus: hashPayload(fieldStatus),
      workOrders: hashPayload(workOrders),
      observation: hashPayload(observation),
    },
    aliasInState: suffix === undefined ? false : serialized.includes(suffix),
  };
}
