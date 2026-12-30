/**
 * Fixed-seed probe for the manure-storage-weather farmer lens (prompt 59):
 * stage 2 accrual and single debit — does `dailyManureKg` derive from the
 * per-head baselines, and is a tool application drawn exactly once?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/manure-storage-weather-farmer/probes/probe-accrual-single-debit.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { dailyManureKg } from '../../../../src/farmbench/engine/manure-storage.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });
const opening = run.state;

const session = createSession({ ...run });
let state = session.run.state;

// Register a 10,000 kg pit through the public tool.
await invokeTool(session, 'manage_manure', {
  action: 'register',
  facilityId: 'MF-ACCRUAL',
  kind: 'pit',
  capacityKg: 10000,
});
state = session.run.state;

const herdBefore = state.livestock[0]?.manureKg ?? 0;
const estimateBefore = dailyManureKg(state);

// One full 4-phase day: the livestock tick accrues the herd pool and the
// finance Night pass credits the storage delta.
await invokeTool(session, 'advance_one_day', {});
state = session.run.state;
const herdAfter = state.livestock[0]?.manureKg ?? 0;
const levelAfterDay = state.extendedSystems?.manureStorage?.facilities[0]?.levelKg ?? 0;

// Set the field setbacks from the parcel catalog, then apply 5 kg via the tool.
await invokeTool(session, 'set_field_setbacks', { fieldId: 'F-001' });
state = session.run.state;
const herdBeforeApply = state.livestock[0]?.manureKg ?? 0;
const levelBeforeApply =
  state.extendedSystems?.manureStorage?.facilities[0]?.levelKg ?? 0;

const apply = await invokeTool(session, 'apply_manure', {
  herdId: 'H-001',
  fieldId: 'F-001',
  manureKg: 1,
  applicationMethod: 'immediate_incorporation',
});
state = session.run.state;
const record = state.extendedSystems?.compliance?.manureApplicationRecords?.at(-1) as
  | Record<string, unknown>
  | undefined;
const herdAfterApply = state.livestock[0]?.manureKg ?? 0;
const levelAfterApply =
  state.extendedSystems?.manureStorage?.facilities[0]?.levelKg ?? 0;

// Run the Night pass for the same day again: a correct single debit leaves
// the facility level unchanged (no rebuild of the 5 kg).
// The Night pass runs on the tick whose completed clock is `night`.
const nightClock = clockAtTick((state.clock.day - 1) * 4 + 3);
let nightState: FarmState = { ...state, clock: nightClock };
nightState = (
  await import('../../../../src/farmbench/engine/tick.ts')
).runTick(
  nightState,
  [(await import('../../../../src/farmbench/engine/finance-system.ts')).createFinanceSystem()],
  { seed },
  undefined,
  { validate: false },
);
const levelAfterNight =
  nightState.extendedSystems?.manureStorage?.facilities[0]?.levelKg ?? 0;

const out = {
  seed,
  species: opening.livestock[0]?.speciesId,
  head: opening.livestock[0]?.head,
  dailyManureKg: estimateBefore,
  dayAccrual: {
    herdBefore,
    herdAfter,
    herdDelta: herdAfter - herdBefore,
    storageLevelAfterDay: levelAfterDay,
  },
  apply: {
    code: apply.code,
    herdBeforeApply,
    herdAfterApply,
    herdDelta: herdAfterApply - herdBeforeApply,
    levelBeforeApply,
    levelAfterApply,
    levelDelta: levelAfterApply - levelBeforeApply,
    recordStorageDrawn: record?.['storageDrawn'],
    recordManureKg: record?.['manureKg'],
    efficacyFactor: (apply.data as any)?.efficacyFactor,
    warnings: (apply.data as any)?.warnings,
    remainingManureKg: (apply.data as any)?.remainingManureKg,
  },
  nightAfterApply: {
    levelAfterNight,
    doubleDebited: levelAfterNight !== levelAfterApply,
  },
};
console.log(JSON.stringify(out, null, 2));
