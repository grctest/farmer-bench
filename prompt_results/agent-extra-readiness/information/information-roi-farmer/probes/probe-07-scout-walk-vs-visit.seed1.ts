/**
 * Seed-1 probe: does the free scout_field walk satisfy the same spray gate and
 * settlement efficacy multiplier as the paid scout_field_visit?
 *
 * Run: bun probe-07-scout-walk-vs-visit.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { sprayThresholdBlock } from '../../../../../src/farmbench/tools/registry/field-work-resistance.ts';
import {
  hasRecentScouting,
  scoutingEfficacyFactor,
} from '../../../../../src/farmbench/engine/application-constraints.ts';

const seed = '1';
const run = await createRun({ seed });
const base = run.state;
const field = base.fields[0]!;

const stand = {
  cropId: 'corn_early',
  stage: 'vegetative',
  plantingYear: 0,
  plantingDay: 100,
} as any;

const clockAtScout = { yearIndex: 0, day: 110, phase: 'morning', ticks: 440 };
const withStand = {
  ...base,
  clock: clockAtScout,
  fields: [{ ...field, cropStand: stand }, ...base.fields.slice(1)],
};

const noScout = sprayThresholdBlock(withStand, field.id, 'herbicide-broadleaf');

const walkEntry = {
  id: 'SCOUT-F-001-0-110-1',
  yearIndex: 0,
  day: 110,
  focus: 'weed' as const,
  pressure: 0.34,
  uncertainty: 0.05,
  source: 'walk' as const,
  treatment: {
    treat: true,
    economicThreshold: 0.079,
    currentPressure: 0.34,
    profileId: 'waterhemp',
  },
};
const withWalk = {
  ...withStand,
  fields: [
    {
      ...field,
      cropStand: stand,
      scoutingHistory: [walkEntry],
    },
    ...base.fields.slice(1),
  ],
};
const walkGate = sprayThresholdBlock(withWalk, field.id, 'herbicide-broadleaf');

const paidEntry = {
  ...walkEntry,
  id: 'SCOUT-F-001-0-110-1-V',
  source: 'sensor' as const,
};
const withPaid = {
  ...withStand,
  fields: [
    {
      ...field,
      cropStand: stand,
      scoutingHistory: [paidEntry],
    },
    ...base.fields.slice(1),
  ],
};
const paidGate = sprayThresholdBlock(withPaid, field.id, 'herbicide-broadleaf');

const out = {
  seed,
  sprayGateWithoutScouting: noScout,
  sprayGateWithFreeWalk: walkGate,
  sprayGateWithPaidVisit: paidGate,
  efficacyNoScouting: scoutingEfficacyFactor(
    hasRecentScouting([], 0, 110),
  ),
  efficacyFreeWalk: scoutingEfficacyFactor(
    hasRecentScouting([{ yearIndex: 0, day: 110 }], 0, 110),
  ),
  efficacyStaleWalk: scoutingEfficacyFactor(
    hasRecentScouting([{ yearIndex: 0, day: 80 }], 0, 110),
  ),
};
console.log(JSON.stringify(out, null, 2));
