/**
 * Fixed-seed dispatcher probe: after the implementation fix, confirm the
 * delivered advice signal is visible in get_observation (sales.marketing and
 * info.deliveredSignals), raises a delivery alert, and that a fresh run
 * publishes the advice source table in info.adviceSources.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/advice-rumour-price-signal-farmer/probes/probe-delivery-visibility.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

const fresh = await invokeTool(session, 'get_observation', {});
const freshData = fresh.data as {
  readonly info?: {
    readonly adviceSources?: readonly unknown[];
    readonly deliveredSignals?: readonly unknown[];
  };
};
console.log('FRESH', JSON.stringify({
  infoPresent: freshData.info !== undefined,
  adviceSourcesCount: freshData.info?.adviceSources?.length ?? null,
  deliveredSignalsCount: freshData.info?.deliveredSignals?.length ?? null,
}));

const buy = await invokeTool(session, 'get_advice', {
  source: 'market_analyst',
  topic: 'price',
  crop_id: 'corn',
});
const signalRef = String((buy.data as Record<string, unknown>)['signalRef'] ?? '');
for (let day = 0; day < 2; day += 1) {
  await invokeTool(session, 'advance_one_day', {});
}

const obs = await invokeTool(session, 'get_observation', {});
const data = obs.data as {
  readonly info?: {
    readonly pendingAdvice?: readonly unknown[];
    readonly deliveredSignals?: readonly {
      readonly signalRef: string;
      readonly enablingTool: string;
      readonly value: number;
    }[];
  };
  readonly sales?: {
    readonly marketing?: {
      readonly adviceSignal?: { readonly signalRef: string } | null;
      readonly enablingTool?: string;
    };
  };
  readonly alerts?: readonly { readonly id: string; readonly enablingTool?: string }[];
};
console.log('AFTER_DELIVERY', JSON.stringify({
  clock: session.run.state.clock,
  signalRef,
  pendingAdviceCount: data.info?.pendingAdvice?.length ?? null,
  deliveredSignal: (data.info?.deliveredSignals ?? []).find(
    (signal) => signal.signalRef === signalRef,
  ) ?? null,
  marketingSignalRef: data.sales?.marketing?.adviceSignal?.signalRef ?? null,
  marketingEnablingTool: data.sales?.marketing?.enablingTool ?? null,
  readyAlert: (data.alerts ?? []).find(
    (alert) => alert.id === `advice:signal_ready:${signalRef}`,
  ) ?? null,
}, null, 2));
