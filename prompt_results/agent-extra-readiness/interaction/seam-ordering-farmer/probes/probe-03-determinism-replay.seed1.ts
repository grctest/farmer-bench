/**
 * Fixed-seed (seed=1) probe 03: replay the same seed on two independent
 * sessions and confirm the ordered tick is deterministic, including the
 * one-tick seam lag the scheduler sees for trafficability.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/seam-ordering-farmer/probes/probe-03-determinism-replay.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { canonicalHash } from '../../../../../src/farmbench/core/canonical.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const fieldBase = await createRun({ seed, catalog });
const fieldId = fieldBase.state.fields[0]!.id;

type Session = ReturnType<typeof createSession>;

function instrumentScheduler(session: Session, log: boolean[]): Session {
  const systems = session.systems.map((system) =>
    system.name === 'scheduler'
      ? {
          ...system,
          run: (state: any, context: any) => {
            log.push(state.fields.find((field: any) => field.id === fieldId)?.trafficable);
            return system.run(state, context);
          },
        }
      : system,
  );
  return { ...session, systems } as Session;
}

async function runCleanReplay(): Promise<Record<string, unknown>> {
  const runA = await createRun({ seed, catalog });
  const runB = await createRun({ seed, catalog });
  const sessionA = createSession({ ...runA, state: structuredClone(runA.state) });
  const sessionB = createSession({ ...runB, state: structuredClone(runB.state) });
  const hashesA: string[] = [];
  const hashesB: string[] = [];
  const clocks: unknown[] = [];
  for (let tick = 0; tick < 2; tick += 1) {
    await invokeTool(sessionA, 'end_phase', {});
    await invokeTool(sessionB, 'end_phase', {});
    hashesA.push(canonicalHash(sessionA.run.state));
    hashesB.push(canonicalHash(sessionB.run.state));
    clocks.push(sessionA.run.state.clock);
  }
  return {
    hashesA,
    hashesB,
    hashesMatch: hashesA.every((hash, index) => hash === hashesB[index]),
    clocks,
  };
}

async function runSeamReplay(): Promise<Record<string, unknown>> {
  const injected = {
    ...fieldBase.state,
    fields: fieldBase.state.fields.map((field: any) =>
      field.id === fieldId
        ? { ...field, trafficable: true, soil: { ...field.soil, temperatureC: -5 } }
        : field,
    ),
  };
  const rawA = createSession({ ...fieldBase, state: structuredClone(injected) });
  const rawB = createSession({ ...fieldBase, state: structuredClone(injected) });
  const seenA: boolean[] = [];
  const seenB: boolean[] = [];
  const sessionA = instrumentScheduler(rawA, seenA);
  const sessionB = instrumentScheduler(rawB, seenB);
  const hashesA: string[] = [];
  const hashesB: string[] = [];
  for (let tick = 0; tick < 2; tick += 1) {
    await invokeTool(sessionA, 'end_phase', {});
    await invokeTool(sessionB, 'end_phase', {});
    hashesA.push(canonicalHash(sessionA.run.state));
    hashesB.push(canonicalHash(sessionB.run.state));
  }
  return {
    schedulerSawA: seenA,
    schedulerSawB: seenB,
    schedulerSequenceMatches: seenA.length === seenB.length && seenA.every((v, i) => v === seenB[i]),
    hashesA,
    hashesB,
    hashesMatch: hashesA.every((hash, index) => hash === hashesB[index]),
  };
}

const report = {
  seed,
  cleanReplay: await runCleanReplay(),
  seamLagReplay: await runSeamReplay(),
};

console.log(JSON.stringify(report, null, 2));
