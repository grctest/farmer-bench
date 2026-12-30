/**
 * Fixed-seed dispatcher probe (seed 1), stage 1 (orientation): does the public
 * tool surface expose paddock parasite load, rest days and the days-grazed
 * state before allocation?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/graze-rest-parasite-load-farmer/probes/probe-orientation.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });
const session = createSession(run);

async function call(name: string, args: Record<string, unknown> = {}) {
  return await invokeTool(session, name, args);
}

out.setup = {
  assignPasture: (await call('assign_pasture', { fieldId: 'F-001', acres: 40 })).code,
  establishP1: (await call('establish_paddock', { fieldId: 'F-001', acres: 20, paddockId: 'P-1' })).code,
  establishP2: (await call('establish_paddock', { fieldId: 'F-001', acres: 20, paddockId: 'P-2' })).code,
  buySheep: (await call('buy_livestock', { speciesId: 'sheep', head: 20, housing: 'range' })).code,
  createHousing: (await call('create_housing', { kind: 'pasture', capacityHead: 80, name: 'Sheep paddock' })).code,
};

const move = await call('move_herd', { herdId: 'H-002', housingId: 'HSG-1', paddockId: 'P-1' });
const graze = await call('graze_paddock', { paddockId: 'P-1', herdId: 'H-002', days: 7 });
out.graze = { code: graze.code, data: graze.data };

// 1. The published observation readout (infrastructure.derived.graze).
const obs = await call('get_observation', {});
const grazeRows = ((obs.data as any)?.infrastructure?.derived?.graze ?? []) as any[];
out.observationGraze = grazeRows.map((row) => ({
  paddockId: row.paddockId,
  parasiteLoad: row.parasiteLoad,
  parasiteLoadFloor: row.parasiteLoadFloor,
  daysToClean: row.daysToClean,
  restDays: row.restDays,
  restDaysRequired: row.restDaysRequired,
  parasiteBand: row.parasiteBand,
  residualCm: row.residualCm,
  residualBand: row.residualBand,
  herdId: row.herdId,
  rotation: row.rotation,
  hasDaysGrazedField: Object.hasOwn(row, 'daysGrazed'),
  readoutKeys: Object.keys(row),
}));

// 2. The herd view: is the last graze stamp exposed?
const herd = ((obs.data as any)?.herds ?? []).find((item: any) => item.herdId === 'H-002' || item.id === 'H-002') ?? {};
out.herdView = {
  keys: Object.keys(herd).slice(0, 80),
  paddockId: herd.paddockId ?? null,
  lastGrazeDay: herd.lastGrazeDay ?? null,
  lastGrazeYearIndex: herd.lastGrazeYearIndex ?? null,
  healthPct: herd.healthPct ?? null,
};

// 3. check_rotation readout before allocation.
const cr = await call('check_rotation', { paddockId: 'P-2' });
out.checkRotationClean = { code: cr.code, data: cr.data };

// 4. Placement: get_field_status does NOT publish the graze slice.
const fs = await call('get_field_status', { fieldId: 'F-001' });
out.fieldStatusPublishesGraze = JSON.stringify(fs.data).includes('parasiteLoad');
out.fieldStatusKeys = Object.keys(fs.data as any);

// 5. Likewise get_herd_status (per-herd read) for paddock link.
const hs = await call('get_herd_status', { herdId: 'H-002' });
out.herdStatusPublishesParasite = JSON.stringify(hs.data).includes('parasiteLoad');

console.log(JSON.stringify(out, null, 2));
