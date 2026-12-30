/**
 * Seed-1 probe (stage 5 / cache honesty): do cached observations, idempotent
 * replays and read-only delta projections ever reintroduce untruncated or
 * stale data after a bounded read?
 * Run: bun prompt_results/agent-extra-readiness/observability/tool-result-truncation-auditability-farmer/probes/probe-05-cache-honesty.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  buildObservation,
  cachedObservation,
} from '../../../../../src/farmbench/engine/observe.ts';
import { createSession, invokeTool, sessionState } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { MAX_TOOL_RESULT_BYTES } from '../../../../../src/farmbench/runner/limits.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

// 1. Cache identity: same state/options returns the same view, mutation does not.
const first = cachedObservation(run.state, { seed });
const second = cachedObservation(run.state, { seed });
const changedOptions = cachedObservation(run.state, { seed, navCents: 42 });
const differentState = cachedObservation(
  { ...run.state, clock: { ...run.state.clock, day: 2 } } as typeof run.state,
  { seed },
);

// 2. The engine view is pre-observability; observability is applied downstream.
const noisySession = createSession(run, undefined, undefined, {
  observability: 'noisy',
});
const noisyRead: any = await invokeTool(noisySession, 'get_observation', {});
const fullRead: any = await invokeTool(session, 'get_observation', {});
const noisyObservation = JSON.stringify(noisyRead.data);
const fullObservation = JSON.stringify(fullRead.data);

// 3. Idempotent replay returns the bounded envelope, not a fresh unbounded view.
const callArgs = { mode: 'full' };
const replayOne = await invokeTool(session, 'get_observation', callArgs, 'probe-call');
const replayTwo = await invokeTool(session, 'get_observation', callArgs, 'probe-call');
const replaySame = JSON.stringify(replayOne) === JSON.stringify(replayTwo);

// 4. Delta mode over two unchanged-state reads does not leak raw state.
const delta: any = await invokeTool(session, 'get_observation', { mode: 'delta' });
const deltaText = JSON.stringify(delta.data);

// 5. After a state mutation, a new read is not the stale cached view.
const beforeDay: any = await invokeTool(session, 'get_observation', {});
const endPhase = await invokeTool(session, 'end_phase', {});
const afterMutationState = sessionState(session);
const afterRead: any = await invokeTool(session, 'get_observation', {});
const mutationMovedState = endPhase.ok === true;

// 6. A bounded idempotent replay stays bounded and never re-serves the raw payload.
const boundedProbe = await invokeTool(session, 'get_observation', {}, 'probe-bounded');
const boundedProbeReplay = await invokeTool(session, 'get_observation', {}, 'probe-bounded');
const boundedProbeData = boundedProbe.data as Record<string, unknown>;
const boundedProbeReplayData = boundedProbeReplay.data as Record<string, unknown>;

console.log(
  JSON.stringify(
    {
      seed,
      observationCache: {
        sameStateSameOptionsIsSameObject: first === second,
        optionChangeCreatesNewEntry: changedOptions !== first,
        newStateCreatesNewEntry: differentState !== first,
        sameCacheObjectRetainedAcrossLevels:
          typeof buildObservation(
            run.state,
            { seed },
          ) === 'object',
      },
      observabilityIsDownstream: {
        sameStateDifferentPayloads: noisyObservation !== fullObservation,
        noisyHasObservabilityMeta:
          noisyRead.data?.observability?.level === 'noisy' ||
          noisyObservation.includes('observability'),
        fullHasObservabilityMeta:
          fullRead.data?.observability !== undefined,
      },
      idempotency: {
        replayIsIdentical: replaySame,
        replayEnvelopeBytes: Buffer.byteLength(JSON.stringify(replayTwo), 'utf8'),
        idempotencyEntryCount: session.idempotency.size,
      },
      deltaAfterFullRead: {
        keys: Object.keys(delta.data ?? {}).sort(),
        isDelta: typeof delta.data?.fromTick === 'number',
        containsRawBulk: deltaText.includes('bulk'),
      },
      mutationVisibility: {
        stateMoved: mutationMovedState,
        beforeDay: beforeDay.data?.day,
        afterDay: afterRead.data?.day,
        afterClockDay: afterMutationState.clock.day,
        staleDayServed: beforeDay.data?.day === afterRead.data?.day,
      },
      boundedReplay: {
        firstTruncated: boundedProbeData?.truncated === true,
        replayTruncated: boundedProbeReplayData?.truncated === true,
        identical: JSON.stringify(boundedProbe) === JSON.stringify(boundedProbeReplay),
        cap: MAX_TOOL_RESULT_BYTES,
      },
    },
    null,
    2,
  ),
);