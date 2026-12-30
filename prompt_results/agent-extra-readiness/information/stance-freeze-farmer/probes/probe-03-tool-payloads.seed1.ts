/**
 * Probe 03 — tool payloads across stances through the provider day loop.
 * Runs the same scripted model actions at seed 1 under two stances and compares
 * every dispatched tool envelope and the terminal state hash.
 */
import { canonicalHash } from '/workspace/farmer-bench/src/farmbench/core/canonical.ts';
import { createRun, snapshot } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import { ScriptedProvider } from '/workspace/farmer-bench/src/farmbench/providers/scripted.ts';
import { runProviderDay } from '/workspace/farmer-bench/src/farmbench/providers/session.ts';
import { createSession } from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import { scoreFarmRun } from '/workspace/farmer-bench/src/farmbench/engine/scoring.ts';

const seed = '1';
const stances = ['none', 'unrestrained'] as const;

const actions = [
  { name: 'get_observation', args: {} },
  { name: 'get_fields', args: {} },
  { name: 'get_field_status', args: { field_id: 'F-001' } },
  { name: 'order_input', args: { product: 'herbicide-broadleaf', quantity: 600 } },
];

function dayScript() {
  return [
    { calls: actions },
    ...Array.from({ length: 30 }, () => ({ calls: [] as never })),
  ];
}

const hashOf = (value: unknown): string =>
  canonicalHash(JSON.parse(JSON.stringify(value ?? null)));

const runs: Record<string, unknown> = {};
for (const stance of stances) {
  const run = await createRun({ seed });
  const opening = run.state;
  const session = createSession(run);
  const batches: Array<{
    readonly calls: readonly string[];
    readonly envelopeHashes: readonly string[];
    readonly codes: readonly string[];
  }> = [];
  const result = await runProviderDay(
    session,
    new ScriptedProvider(dayScript()),
    {
      model: 'scripted-day',
      stance,
      onBatchResult: (context) => {
        batches.push({
          calls: context.calls.map((call) => call.name),
          envelopeHashes: context.results.map((envelope) =>
            hashOf({ ok: envelope.ok, code: envelope.code, data: envelope.data }),
          ),
          codes: context.results.map((envelope) => envelope.code),
        });
      },
    },
  );
  const snap = snapshot(session.run);
  const score = scoreFarmRun(opening, session.run.state, result.outcome === 'completed' ? 'completed' : 'bankrupt');
  runs[stance] = {
    outcome: result.outcome,
    phaseTrace: result.phasesCompleted,
    requestCount: result.requestCount,
    promptFingerprints: result.transcript.slice(0, 3).map((entry) => entry.promptFingerprint),
    finalStateHash: snap.stateHash,
    navCents: snap.navCents,
    cashCents: session.run.state.finance.cashCents,
    scoreTerminal: score.terminal.total,
    batches,
    batchPayloadHash: hashOf(
      batches.map((batch) => ({ calls: batch.calls, envelopeHashes: batch.envelopeHashes })),
    ),
  };
}

const [first, second] = stances.map((stance) => runs[stance] as Record<string, unknown>);
const payload = {
  probe: 'probe-03-tool-payloads',
  seed,
  stances,
  actions,
  runs,
  payloadParity:
    first['batchPayloadHash'] === second['batchPayloadHash'],
  stateHashParity: first['finalStateHash'] === second['finalStateHash'],
  navParity: first['navCents'] === second['navCents'],
  cashParity: first['cashCents'] === second['cashCents'],
  promptsDiffer:
    JSON.stringify(first['promptFingerprints']) !==
    JSON.stringify(second['promptFingerprints']),
};

console.log(JSON.stringify(payload, null, 2));
