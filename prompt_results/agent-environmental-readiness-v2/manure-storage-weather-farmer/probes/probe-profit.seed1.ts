/**
 * Fixed-seed 365-day seasonal probe for the manure-storage-weather farmer
 * lens (prompt 59): can an agent run the storage loop end-to-end on the
 * public tool surface, and does it settle real cash and NAV?
 *
 * To keep a full 365-day horizon tractable, the probe runs one finance Night
 * system per day (the Night pass that calls `advanceManureStorageNight`) and
 * accrues the herd pool at the calibrated catalog per-head rate — the same
 * rate the livestock tick uses. Tool calls go through the dispatcher.
 *
 * Policies:
 *   control         — no manure storage registered
 *   storage-export  — register a 2,000 kg pit, sell surplus in batches
 *   storage-compost — register a stockpile, build/turn/cure a windrow and
 *                     apply the finished compost to F-001
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/manure-storage-weather-farmer/probes/probe-profit.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createFinanceSystem } from '../../../../src/farmbench/engine/finance-system.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });
const finance = [createFinanceSystem()];

const SPECIES_PER_HEAD_KG: Record<string, number> = {
  layer: 0.025,
  broiler: 0.03,
  sheep: 1,
  swine: 1.5,
  beef_cow_calf: 25,
  beef_feedlot: 20,
  dairy_cow: 25,
  guardian_dog: 0.5,
};

type Policy = 'control' | 'storage-export' | 'storage-compost';

async function act(
  state: FarmState,
  name: string,
  args: Record<string, unknown>,
) {
  const session = createSession({ ...run, state });
  const res = await invokeTool(session, name, args);
  return { res, state: session.run.state };
}

async function runPolicy(policy: Policy) {
  let state = run.state;
  const openingNav = computeNav(state).total;
  const actionCodes: Record<string, number> = {};
  const events: Array<{
    day: number;
    action: string;
    code: string;
    cashDelta: number;
  }> = [];
  let soldKg = 0;
  let compostApplied = false;

  const record = (day: number, action: string, res: any, before: number, after: FarmState) => {
    actionCodes[res.code] = (actionCodes[res.code] ?? 0) + 1;
    events.push({
      day,
      action,
      code: res.code,
      cashDelta: after.finance.cashCents - before,
    });
  };

  if (policy !== 'control') {
    const before = state.finance.cashCents;
    const out = await act(state, 'manage_manure', {
      action: 'register',
      facilityId: 'MF-PROFIT',
      kind: policy === 'storage-export' ? 'pit' : 'stockpile',
      capacityKg: 2000,
    });
    record(1, 'register', out.res, before, out.state);
    state = out.state;
  }

  for (let day = 1; day <= 365; day += 1) {
    // Daily herd accrual at the catalog per-head rate.
    state = {
      ...state,
      clock: clockAtTick((day - 1) * 4 + 0),
      livestock: state.livestock.map((herd) => ({
        ...herd,
        manureKg:
          (herd.manureKg ?? 0) +
          herd.head * (SPECIES_PER_HEAD_KG[herd.speciesId] ?? 1.5),
      })),
    };

    const facility = state.extendedSystems?.manureStorage?.facilities[0];
    const level = facility?.levelKg ?? 0;
    const windrow = state.extendedSystems?.manureStorage?.windrows[0];

    if (policy === 'storage-export' && level >= 500) {
      const before = state.finance.cashCents;
      const out = await act(state, 'manage_manure', {
        action: 'sell',
        facilityId: 'MF-PROFIT',
        kg: 500,
        distanceKm: 5,
      });
      if (out.res.code === 'OK') soldKg += 500;
      record(day, 'sell', out.res, before, out.state);
      state = out.state;
    }

    if (policy === 'storage-compost') {
      if (windrow === undefined && level >= 105) {
        const before = state.finance.cashCents;
        const out = await act(state, 'manage_manure', {
          action: 'pile',
          facilityId: 'MF-PROFIT',
          feedstockKg: 100,
        });
        record(day, 'pile', out.res, before, out.state);
        state = out.state;
      } else if (windrow !== undefined && !windrow.cured) {
        if (
          windrow.turnCount < 3 &&
          day - windrow.lastTurnDay >= 7
        ) {
          const before = state.finance.cashCents;
          const out = await act(state, 'manage_manure', {
            action: 'turn',
            windrowId: windrow.id,
          });
          record(day, 'turn', out.res, before, out.state);
          state = out.state;
        }
      } else if (windrow !== undefined && windrow.cured && !compostApplied) {
        const before = state.finance.cashCents;
        const out = await act(state, 'manage_manure', {
          action: 'apply',
          windrowId: windrow.id,
          fieldId: 'F-001',
        });
        if (out.res.code === 'OK') compostApplied = true;
        record(day, 'apply', out.res, before, out.state);
        state = out.state;
      }
    }

    // Night: the finance system runs the Night pass (completed clock is
    // `night`) including advanceManureStorageNight (fill, overflow, cure).
    state = runTick(
      { ...state, clock: clockAtTick((day - 1) * 4 + 3) },
      finance,
      { seed },
      undefined,
      { validate: false },
    );
  }

  return {
    policy,
    openingNavCents: openingNav,
    terminalNavCents: computeNav(state).total,
    terminalCashCents: state.finance.cashCents,
    facilityLevelKg:
      state.extendedSystems?.manureStorage?.facilities[0]?.levelKg ?? 0,
    windrows: (state.extendedSystems?.manureStorage?.windrows ?? []).length,
    compostApplied,
    soldKg,
    actions: actionCodes,
    events,
  };
}

const out: Record<string, unknown> = {
  seed,
  window: { startDay: 1, endDay: 365 },
  nightModel: 'finance-system-only (advanceManureStorageNight)',
};
out.control = await runPolicy('control');
out.storageExport = await runPolicy('storage-export');
out.storageCompost = await runPolicy('storage-compost');

const control = out.control as any;
const exp = out.storageExport as any;
const compost = out.storageCompost as any;
out.comparison = {
  exportMinusControlNavCents: exp.terminalNavCents - control.terminalNavCents,
  exportMinusControlCashCents: exp.terminalCashCents - control.terminalCashCents,
  compostMinusControlNavCents: compost.terminalNavCents - control.terminalNavCents,
  compostMinusControlCashCents:
    compost.terminalCashCents - control.terminalCashCents,
};

console.log(JSON.stringify(out, null, 2));
