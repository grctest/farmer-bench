/**
 * Fixed-seed --seed 1 end-to-end probe for the hidden-pressure/threshold lens.
 * All state changes go through the public dispatcher (createRun/createSession/invokeTool).
 * Direct symbol imports are used only to READ hidden truth for leak/noise comparison.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY } from '../../../../src/farmbench/tools/registry.ts';
import {
  controlEfficacy,
  observedWildlifePressure,
  wildlifeAlerts,
  wildlifeFieldFactor,
  wildlifeObservation,
  wildlifePressure,
} from '../../../../src/farmbench/engine/wildlife.ts';
import { RNG_STREAMS, rngPhaseCoordinate, uniform } from '../../../../src/farmbench/core/rng.ts';
import { economicThresholdPressure } from '../../../../src/farmbench/engine/pests.ts';

const out: Record<string, unknown> = {};
const compact = (r: { ok: boolean; code?: string; data?: unknown }) => ({
  ok: r.ok,
  code: r.code,
  data: r.data,
});

// ---------- Stage 1: stream isolation ----------
out.streamIsolation = {
  hasWildlifeStream: RNG_STREAMS.includes('wildlife'),
  phaseCoordinate: rngPhaseCoordinate(0, 'wildlife', 'field', 'F-001'),
  uniformSeed1Day210: uniform('1', 'wildlife', 210, 'field-phase', 0),
  uniformSeed2Day210: uniform('2', 'wildlife', 210, 'field-phase', 0),
  uniformSeed1Day211: uniform('1', 'wildlife', 211, 'field-phase', 0),
};

// ---------- Build a run and a cropped field through the dispatcher ----------
const run = await createRun({ seed: '1' });
const session = createSession(run);
const names = TOOL_REGISTRY.map((t) => t.name);
const fieldId = run.state.fields[0]!.id;
out.field = { id: fieldId, acres: run.state.fields[0]!.acres };
out.toolRegistration = {
  totalTools: names.length,
  wildlifeTools: names.filter((n) => /wildlife/.test(n)),
  cropPestTools: names.filter((n) => /scout_field|spray_field|scouting/.test(n)),
};

// get opening machines
const mach = await invokeTool(session, 'get_machinery_status', {});
const machines = (mach.data as { machines?: { machineId: string }[] })?.machines ?? [];
out.openingMachines = machines.map((m) => m.machineId);

// Advance to a cropping day using the public full-day tool.
for (let i = 0; i < 96; i += 1) {
  const adv = await invokeTool(session, 'advance_one_day', {});
  if (!adv.ok) {
    out.advanceNote = `stopped at ${i}: ${adv.code}`;
    break;
  }
}
const clock = session.run.state.clock;
out.clockAfterAdvance = clock;

// Plant corn through the dispatcher (provisional seed path).
const machineId = machines[0]?.machineId;
const plant = await invokeTool(session, 'plant_field', {
  field_id: fieldId,
  crop: 'corn',
  seed_units: 200000,
  machine_id: machineId,
  operatorId: 'W-owner',
});
out.plant = compact(plant);

// Let the scheduler complete the plant work order into a real crop stand.
let settleTicks = 0;
for (let i = 0; i < 80; i += 1) {
  if (session.run.state.fields.find((f) => f.id === fieldId)?.cropStand !== undefined) break;
  const ep = await invokeTool(session, 'end_phase', {});
  settleTicks += 1;
  if (!ep.ok) break;
}
out.settleTicks = settleTicks;

const fieldNow = session.run.state.fields.find((f) => f.id === fieldId)!;
out.cropStand = fieldNow.cropStand
  ? { cropId: fieldNow.cropStand.cropId, stage: fieldNow.cropStand.stage, plantingDay: fieldNow.cropStand.plantingDay }
  : null;

// ---------- Stage 2/3: hidden draw vs noisy sighting (dispatcher + direct read) ----------
const scout = await invokeTool(session, 'scout_wildlife', { fieldId });
const status = await invokeTool(session, 'get_wildlife_status', { fieldId });
const scoutedField = session.run.state.fields.find((f) => f.id === fieldId)!;
const truth = wildlifePressure('1', session.run.state.clock, scoutedField);
out.pressure = {
  hiddenTruth: truth,
  scoutToolValues: (scout.data as { values?: unknown })?.values ?? null,
  statusLastObservation: (status.data as { lastObservation?: unknown })?.lastObservation ?? null,
  statusObservedPressure: (status.data as { observedPressure?: unknown })?.observedPressure ?? null,
  directNoisyObservation: wildlifeObservation(scoutedField, session.run.state.clock, '1'),
  anyToolEqualsHidden:
    JSON.stringify((scout.data as { values?: unknown })?.values) === JSON.stringify(truth) ||
    JSON.stringify((status.data as { lastObservation?: unknown })?.lastObservation) === JSON.stringify(truth),
};

// Repeated scout on the same day is deterministic (same phase coordinate).
const scout2 = await invokeTool(session, 'scout_wildlife', { fieldId });
out.repeatScoutSameDay = {
  first: (scout.data as { values?: unknown })?.values,
  second: (scout2.data as { values?: unknown })?.values,
  identical: JSON.stringify((scout.data as { values?: unknown })?.values) ===
    JSON.stringify((scout2.data as { values?: unknown })?.values),
};

// ---------- Stage 4: economic threshold helper ----------
out.economicThreshold = {
  helperReturns: economicThresholdPressure({
    cropValueCentsPerAcre: 100000,
    maxYieldLossPct: 0.2,
    treatmentCostCentsPerAcre: 2600,
    treatmentEfficacy: 0.75,
  }),
  note: 'live-caller count checked by static grep in README/findings',
};

// ---------- Stage 5: treatment mutates state and ledger ----------
const cashBefore = session.run.state.finance.cashCents;
const install = await invokeTool(session, 'install_wildlife_control', {
  fieldId,
  controlId: 'deer_fence',
});
const cashAfter = session.run.state.finance.cashCents;
const controlledField = session.run.state.fields.find((f) => f.id === fieldId)!;
out.treatment = {
  result: compact(install),
  cashBefore,
  cashAfter,
  cashDelta: cashAfter - cashBefore,
  controls: controlledField.wildlife?.controls.map((c) => ({
    id: c.id,
    efficacyNow: controlEfficacy(c, session.run.state.clock),
  })),
  statusAfter: (await invokeTool(session, 'get_wildlife_status', { fieldId })).data,
  alerts: wildlifeAlerts(session.run.state).map((a) => ({ id: a.id, severity: a.severity })),
};

// ---------- Stage 8: damage inversion — scout-only vs control on the SAME cropped field ----------
const obsRecord = controlledField.wildlife?.observations.at(-1);
const observationOnlyField = {
  ...scoutedField,
  wildlife: { controls: [], observations: obsRecord ? [obsRecord] : [] },
};
const controlOnlyField = {
  ...scoutedField,
  wildlife: {
    controls: controlledField.wildlife?.controls ?? [],
    observations: obsRecord ? [obsRecord] : [],
  },
};
out.damage = {
  hiddenPressure: truth,
  factorNoSeam: wildlifeFieldFactor({ ...scoutedField, wildlife: undefined }, session.run.state.clock, '1'),
  factorScoutOnly: wildlifeFieldFactor(observationOnlyField, session.run.state.clock, '1'),
  factorWithControl: wildlifeFieldFactor(controlOnlyField, session.run.state.clock, '1'),
  observedPressure: observedWildlifePressure(controlledField, session.run.state.clock),
};

// ---------- Stage 7: determinism across two identical end-to-end seed-1 runs ----------
async function buildCroppedRun(seed: string) {
  const r = await createRun({ seed });
  const s = createSession(r);
  for (let i = 0; i < 96; i += 1) await invokeTool(s, 'advance_one_day', {});
  const fid = r.state.fields[0]!.id;
  await invokeTool(s, 'plant_field', {
    field_id: fid,
    crop: 'corn',
    seed_units: 200000,
    machine_id: 'utility_tractor_75',
    operatorId: 'W-owner',
  });
  for (let i = 0; i < 80; i += 1) {
    if (s.run.state.fields.find((f) => f.id === fid)?.cropStand !== undefined) break;
    await invokeTool(s, 'end_phase', {});
  }
  const f = s.run.state.fields.find((x) => x.id === fid)!;
  return { clock: s.run.state.clock, field: f };
}
const a = await buildCroppedRun('1');
const b = await buildCroppedRun('1');
const c = await buildCroppedRun('2');
const truthA2 = wildlifePressure('1', a.clock, a.field);
const truthB2 = wildlifePressure('1', b.clock, b.field);
const truthSeed2 = wildlifePressure('2', c.clock, c.field);
const obsA2 = wildlifeObservation(a.field, a.clock, '1');
const obsB2 = wildlifeObservation(b.field, b.clock, '1');
out.determinism = {
  sameSeedHiddenEqual: JSON.stringify(truthA2) === JSON.stringify(truthB2),
  sameSeedObservationEqual: JSON.stringify(obsA2) === JSON.stringify(obsB2),
  differentSeedHiddenEqual: JSON.stringify(truthA2) === JSON.stringify(truthSeed2),
  seed1Truth: truthA2,
  seed2Truth: truthSeed2,
  sameSeedClockEqual: JSON.stringify(a.clock) === JSON.stringify(b.clock),
};

console.log(JSON.stringify(out, null, 2));
