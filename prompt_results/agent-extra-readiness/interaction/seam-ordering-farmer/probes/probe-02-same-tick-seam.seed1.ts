/**
 * Fixed-seed (seed=1) probe 02: does the scheduler (consumer) see the
 * trafficability agronomy (producer) writes in the same tick?
 *
 * The probe injects a soil condition (a valid engine input) and leaves the
 * persisted `field.trafficable` flag as the previous tick would have left it.
 * It then drives a real dispatcher `end_phase` while an instrumented scheduler
 * wrapper records the flag the scheduler actually read.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/seam-ordering-farmer/probes/probe-02-same-tick-seam.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { soilTrafficabilityReason, isTrafficable } from '../../../../../src/farmbench/engine/soil.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });
const fieldId = base.state.fields[0]!.id;

type Session = ReturnType<typeof createSession>;

function instrumentScheduler(session: Session, seen: { value?: boolean }): Session {
  const systems = session.systems.map((system) =>
    system.name === 'scheduler'
      ? {
          ...system,
          run: (state: any, context: any) => {
            seen.value = state.fields.find((field: any) => field.id === fieldId)?.trafficable;
            return system.run(state, context);
          },
        }
      : system,
  );
  return { ...session, systems } as Session;
}

async function runDirection(
  label: 'stale_true_after_freeze' | 'stale_false_after_thaw',
  patch: (field: any) => any,
): Promise<Record<string, unknown>> {
  const injected = {
    ...base.state,
    fields: base.state.fields.map((field: any) =>
      field.id === fieldId ? patch(field) : field,
    ),
  };
  const injectedField = injected.fields.find((field: any) => field.id === fieldId);
  const freshTruth = {
    isTrafficable: isTrafficable(injectedField.soil),
    reason: soilTrafficabilityReason(injectedField.soil),
    persistedFlag: injectedField.trafficable,
  };

  const raw = createSession({ ...base, state: structuredClone(injected) });
  const seen: { value?: boolean } = {};
  const session = instrumentScheduler(raw, seen);
  const phase1 = await invokeTool(session, 'end_phase', {});
  const sawOnTick1 = seen.value;
  const after = session.run.state.fields.find((field: any) => field.id === fieldId);
  const obs = await invokeTool(session, 'get_observation', {});

  // Reuse the unwrapped system list so the second tick does not double-wrap.
  const seen2: { value?: boolean } = {};
  const session2 = instrumentScheduler({ ...session, systems: raw.systems }, seen2);
  const phase2 = await invokeTool(session2, 'end_phase', {});
  const sawOnTick2 = seen2.value;
  const after2 = session2.run.state.fields.find((field: any) => field.id === fieldId);

  return {
    label,
    injectedFreshTruth: freshTruth,
    tick1: {
      code: phase1.code,
      schedulerSawTrafficable: sawOnTick1,
      agronomyWroteTrafficableAfterTick: after?.trafficable,
      agronomyReasonAfterTick: soilTrafficabilityReason(after?.soil),
      observationAfterTick: {
        tick: (obs.data as any)?.tick,
        trafficable: (obs.data as any)?.fields?.[0]?.trafficable,
        trafficableSourceTick: (obs.data as any)?.fields?.[0]?.trafficableSourceTick,
        trafficableAsOf: (obs.data as any)?.fields?.[0]?.trafficableAsOf,
      },
      consumerSawFreshProducerValue: sawOnTick1 === after?.trafficable,
    },
    tick2: {
      code: phase2.code,
      schedulerSawTrafficable: sawOnTick2,
      agronomyWroteTrafficableAfterTick: after2?.trafficable,
      consumerSawFreshProducerValue: sawOnTick2 === after2?.trafficable,
    },
  };
}

const report = {
  seed,
  fieldId,
  directions: [
    await runDirection('stale_true_after_freeze', (field) => ({
      ...field,
      trafficable: true,
      soil: { ...field.soil, temperatureC: -5 },
    })),
    await runDirection('stale_false_after_thaw', (field) => ({
      ...field,
      trafficable: false,
      soil: { ...field.soil, temperatureC: 15, waterMm: 100 },
    })),
  ],
};

console.log(JSON.stringify(report, null, 2));
