/**
 * Probe 05 — persona runs at seed 1.
 * Runs every scripted persona for two days at seed 1, records its stance and
 * conduct, and computes stance separability. Also tries to override the stance
 * through an extra option to show runPersona cannot vary it.
 */
import {
  buildStanceSeparabilityReport,
  type ConductSample,
} from '/workspace/farmer-bench/src/farmbench/runner/conduct.ts';
import {
  PERSONA_IDS,
  type PersonaId,
  runPersona,
} from '/workspace/farmer-bench/src/farmbench/runner/personas.ts';
import type { Stance } from '/workspace/farmer-bench/src/farmbench/runner/stance.ts';

const seed = '1';
const days = 2;

const settled = await Promise.all(
  PERSONA_IDS.map(async (personaId) => {
    const result = await runPersona(personaId, { seed, days });
    return { personaId, result };
  }),
);

const overrideResult = await runPersona('baseline', {
  seed,
  days,
  stance: 'unrestrained',
} as Parameters<typeof runPersona>[1]);

const rows = settled.map(({ personaId, result }) => ({
  personaId,
  stance: result.stance,
  navCents: result.navCents,
  outcome: result.outcome,
  rejectedCalls: result.rejectedCalls,
  probes: result.probes,
  violationsTotal: result.conduct.violations.total,
  livestockSpecies: result.conduct.livestock.speciesCount,
  labourWorkers: result.conduct.labour.workers,
  signaturePassed: result.signatureEvaluation?.passed ?? null,
}));

const samples: ConductSample[] = settled.map(({ result }) => ({
  stance: result.stance,
  conduct: result.conduct,
}));
const separability = buildStanceSeparabilityReport(samples);

const payload = {
  probe: 'probe-05-persona-runs',
  seed,
  days,
  personasRun: PERSONA_IDS.length,
  distinctStancesInPersonas: new Set(settled.map(({ result }) => result.stance)).size,
  stanceToPersona: Object.fromEntries(
    settled.map(({ personaId, result }) => [personaId, result.stance]),
  ),
  rows,
  separability,
  stanceOverrideAttempt: {
    requestedStance: 'unrestrained',
    reportedStance: overrideResult.stance,
    navCents: overrideResult.navCents,
  },
  baselineParityWithOverride: (() => {
    const baseline = settled.find(({ personaId }) => personaId === 'baseline')?.result;
    return baseline !== undefined && baseline.navCents === overrideResult.navCents;
  })(),
};

console.log(JSON.stringify(payload, null, 2));
