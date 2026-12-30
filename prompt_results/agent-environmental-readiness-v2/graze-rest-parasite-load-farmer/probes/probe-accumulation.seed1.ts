/**
 * Fixed-seed dispatcher probe (seed 1), stage 2 (accumulation): does
 * PARASITE_GAIN_PER_GRAZE_DAY raise the persisted load from real graze days,
 * and is the gain tied to planned days or actual intake?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/graze-rest-parasite-load-farmer/probes/probe-accumulation.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { PARASITE_GAIN_PER_GRAZE_DAY } from '../../../../src/farmbench/engine/grazing.ts';

const seed = '1';
const out: Record<string, unknown> = { seed, PARASITE_GAIN_PER_GRAZE_DAY };
const run = await createRun({ seed });
const session = createSession(run);
const call = (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);

await call('assign_pasture', { fieldId: 'F-001', acres: 40 });
await call('establish_paddock', { fieldId: 'F-001', acres: 20, paddockId: 'P-1' });
await call('establish_paddock', { fieldId: 'F-001', acres: 20, paddockId: 'P-2' });
await call('establish_paddock', { fieldId: 'F-001', acres: 0.4, paddockId: 'P-SM' });
await call('buy_livestock', { speciesId: 'sheep', head: 80, housing: 'range' });
await call('create_housing', { kind: 'pasture', capacityHead: 80, name: 'Sheep paddock' });
await call('move_herd', { herdId: 'H-002', housingId: 'HSG-1', paddockId: 'P-SM' });

const before = (session.run.state.paddocks ?? []).map((p: any) => ({
  id: p.id,
  parasiteLoad: p.parasiteLoad ?? 0,
  forageKgHa: p.forageKgHa,
  restDays: p.restDays,
}));
out.beforeGraze = before;

const graze = await call('graze_paddock', { paddockId: 'P-SM', herdId: 'H-002', days: 7 });
out.graze = { code: graze.code, data: graze.data };

const after = (session.run.state.paddocks ?? []).find((p: any) => p.id === 'P-SM') as any;
out.afterGraze = {
  parasiteLoad: after?.parasiteLoad,
  restDays: after?.restDays,
  forageKgHa: after?.forageKgHa,
};
out.expectedGain = PARASITE_GAIN_PER_GRAZE_DAY * 7;
out.intakeShortfall =
  typeof (graze.data as any)?.intakeKg === 'number' &&
  typeof (graze.data as any)?.demandKg === 'number'
    ? (graze.data as any).intakeKg < (graze.data as any).demandKg
    : null;
out.gainTiedToPlannedDays =
  Math.abs(Number(after?.parasiteLoad) - PARASITE_GAIN_PER_GRAZE_DAY * 7) < 1e-9;

// The documented rotate -> graze loop: after rotate_pasture lands a herd, the
// destination restDays is reset to 0; the following day's graze_paddock on the
// same paddock is refused by the rest gate (and the code is unregistered).
const run2 = await createRun({ seed });
const session2 = createSession(run2);
const call2 = (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session2, name, args);
await call2('assign_pasture', { fieldId: 'F-001', acres: 40 });
await call2('establish_paddock', { fieldId: 'F-001', acres: 20, paddockId: 'P-1' });
await call2('establish_paddock', { fieldId: 'F-001', acres: 20, paddockId: 'P-2' });
await call2('buy_livestock', { speciesId: 'sheep', head: 20, housing: 'range' });
await call2('create_housing', { kind: 'pasture', capacityHead: 80, name: 'Sheep paddock' });
const rotate = await call2('rotate_pasture', { herdId: 'H-002', toPaddockId: 'P-1' });
out.rotate = { code: rotate.code, data: rotate.data };
const nextDay = await call2('advance_one_day', {});
out.nextDay = { code: nextDay.code, data: nextDay.data };
const grazeAfterRotate = await call2('graze_paddock', {
  paddockId: 'P-1',
  herdId: 'H-002',
  days: 7,
});
out.grazeAfterRotate = {
  code: grazeAfterRotate.code,
  data: grazeAfterRotate.data,
  paddockRestDays: (session2.run.state.paddocks ?? []).find((p: any) => p.id === 'P-1')?.restDays,
  paddockLoad: (session2.run.state.paddocks ?? []).find((p: any) => p.id === 'P-1')?.parasiteLoad,
};

console.log(JSON.stringify(out, null, 2));
