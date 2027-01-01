/**
 * Fixed-seed probe (seed "1") re-verifying the pit-overflow implementation
 * fixes without mutating herd head (which the post-audit livestock invariant
 * `head must equal the living individual rows` rejects).
 *
 * Run:
 *   bun prompt_results/testing-readiness/pit-overflow-and-carcass-farmer/probes/probe-pit-overflow-impl.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { appendHerdMovement } from '../../../../src/farmbench/engine/livestock-movements.ts';
import {
  dailyManureKg,
  manureStorageFor,
  registerManureFacility,
} from '../../../../src/farmbench/engine/manure-storage.ts';
import { predationIntroductionMultiplier } from '../../../../src/farmbench/engine/predation.ts';
import { assertManureStorageMassConservation } from '../../../../src/farmbench/engine/state/manure-invariants.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const SEED = '1';
const out: Record<string, unknown> = { seed: SEED };

const run = await createRun({ seed: SEED });
const daily = dailyManureKg(run.state);
const registered = registerManureFacility(run.state, 'PIT-1', 'pit', 1);
if (!registered.ok) throw new TypeError(`register failed: ${registered.code}`);
const session = createSession({ ...run, state: registered.state });
const timeline: Record<string, unknown>[] = [];
for (let day = 1; day <= 5; day += 1) {
  const advance = await invokeTool(session, 'advance_one_day', {});
  const state = session.run.state;
  timeline.push({
    day,
    ok: advance.ok,
    cashCents: state.finance.cashCents,
    levelKg: manureStorageFor(state)?.facilities[0]?.levelKg ?? 0,
    clampLossKg: manureStorageFor(state)?.massLedger?.clampLossKg ?? 0,
    overflowNotices: state.notices
      .filter((notice) => notice.code === 'MANURE_OVERFLOW')
      .map((notice) => ({
        id: notice.id,
        enablingTool: notice.enablingTool ?? null,
      })),
  });
}
out['overflow'] = {
  dailyManureKg: daily,
  timeline,
};

// Mass conservation: missing ledger and sub-kg drift both fail closed.
const baseStorage = manureStorageFor(session.run.state);
const facility = baseStorage?.facilities[0];
if (baseStorage === undefined || facility === undefined) {
  throw new TypeError('no facility');
}
const withFacility = (
  state: FarmState,
  overrides: { levelDelta?: number; dropLedger?: boolean },
): FarmState => ({
  ...state,
  extendedSystems: {
    ...state.extendedSystems,
    manureStorage: {
      ...baseStorage,
      facilities: [
        { ...facility, levelKg: facility.levelKg + (overrides.levelDelta ?? 0) },
      ],
      ...(overrides.dropLedger === true
        ? { massLedger: undefined }
        : { massLedger: baseStorage.massLedger }),
    },
  },
});
const check = (label: string, state: FarmState) => {
  try {
    assertManureStorageMassConservation(state);
    return { label, rejected: false };
  } catch (error) {
    return {
      label,
      rejected: true,
      error: error instanceof Error ? error.message : String(error),
    };
  }
};
out['massConservation'] = [
  check('intact', withFacility(session.run.state, {})),
  check('sub-kg-drift', withFacility(session.run.state, { levelDelta: 0.5 })),
  check('no-mass-ledger', withFacility(session.run.state, { dropLedger: true })),
];

// Carcass pressure without a predation seam.
const herd = session.run.state.livestock.find((item) => item.head > 0);
if (herd === undefined) throw new TypeError('no herd');
out['predationCoupling'] = {
  seamPresent: herd.predation !== undefined,
  multiplierNoCarcass: predationIntroductionMultiplier(herd),
  multiplierOneCarcass: predationIntroductionMultiplier(
    appendHerdMovement(herd, {
      kind: 'death',
      head: 1,
      yearIndex: session.run.state.clock.yearIndex,
      day: session.run.state.clock.day,
    }),
  ),
};

console.log(JSON.stringify(out, null, 2));
