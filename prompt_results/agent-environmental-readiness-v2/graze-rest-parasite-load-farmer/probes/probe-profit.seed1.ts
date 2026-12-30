/**
 * Fixed-seed 365-day profit + withdrawal probe (seed 1), stage 5 (profit):
 * does a season show a real cost of heavy grazing versus rest plus drench,
 * and is drench withdrawal respected at sale?
 *
 * A full 1,460-tick dispatcher year is ~2 s/tick in this sandbox, so each arm
 * drives the real livestock system (which owns `advancePaddocksNight` and the
 * herd tick) over 365 nights from a dispatcher-built opening state, and prices
 * the ending state with the real `computeNav`. Setup, the routine herd-health
 * programme (FEC/fly control), drench and sale all go through the dispatcher.
 * Feed and water are topped up symmetrically so the only difference between the
 * arms is paddock rest + drench.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/graze-rest-parasite-load-farmer/probes/probe-profit.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { createLivestockSystem } from '../../../../src/farmbench/engine/livestock.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });
const session = createSession(run);
const call = (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);

await call('assign_pasture', { fieldId: 'F-001', acres: 40 });
await call('establish_paddock', { fieldId: 'F-001', acres: 20, paddockId: 'P-1' });
await call('establish_paddock', { fieldId: 'F-001', acres: 20, paddockId: 'P-2' });
await call('buy_livestock', { speciesId: 'sheep', head: 20, housing: 'range' });
await call('create_housing', { kind: 'pasture', capacityHead: 80, name: 'Sheep paddock' });
await call('move_herd', { herdId: 'H-002', housingId: 'HSG-1', paddockId: 'P-1' });
const initialGraze = await call('graze_paddock', {
  paddockId: 'P-1',
  herdId: 'H-002',
  days: 7,
});
out.opening = {
  grazeCode: initialGraze.code,
  P1Load: (session.run.state.paddocks ?? []).find((p: any) => p.id === 'P-1')?.parasiteLoad,
  cashCents: session.run.state.finance.cashCents,
};
const baseState: any = session.run.state;
const system = createLivestockSystem(run.catalog.animals);

type ArmSpec = {
  readonly label: string;
  readonly rotateEveryDays?: number;
  readonly drenchDay?: number;
};

async function programmeCall(
  state: any,
  day: number,
  action: string,
  extra: Record<string, unknown> = {},
) {
  const morning = {
    ...state,
    clock: { yearIndex: 0, day, phase: 'morning' as const, ticks: (day - 1) * 4 },
  };
  const s = createSession({ ...run, state: morning });
  const result = await invokeTool(s, 'manage_livestock', {
    action,
    herdId: 'H-002',
    ...extra,
  });
  return { state: s.run.state, result };
}

async function runArm(spec: ArmSpec) {
  let state: any = JSON.parse(JSON.stringify(baseState));
  const drenchResult: Record<string, unknown> = {};
  const programme: Record<string, unknown> = {};
  const checkpoints: Record<string, unknown> = {};
  for (let day = 1; day <= 365; day += 1) {
    // Same routine programme in both arms: FEC + fly control on day 1 and every
    // 90 days. This separates paddock management from the unrelated baseline
    // husbandry penalties (no FEC / no fly control).
    if (day === 1 || (day - 1) % 90 === 0) {
      const fec = await programmeCall(state, day, 'fec_test');
      state = fec.state;
      const fly = await programmeCall(state, day, 'fly_control');
      state = fly.state;
      programme[`day${day}`] = {
        fecCode: fec.result.code,
        fecEpg: (fec.result.data as any)?.fecEpg ?? null,
        flyCode: fly.result.code,
      };
    }
    if (
      spec.rotateEveryDays !== undefined &&
      day > 1 &&
      (day - 1) % spec.rotateEveryDays === 0
    ) {
      state = {
        ...state,
        livestock: state.livestock.map((h: any) =>
          h.id === 'H-002'
            ? { ...h, paddockId: h.paddockId === 'P-1' ? 'P-2' : 'P-1' }
            : h,
        ),
      };
    }
    if (spec.drenchDay === day) {
      const loadBefore = (state.paddocks ?? [])
        .map((p: any) => `${p.id}:${p.parasiteLoad}`)
        .join(',');
      const d = await programmeCall(state, day, 'drench', { product: 'wormer' });
      state = d.state;
      const loadAfter = (state.paddocks ?? [])
        .map((p: any) => `${p.id}:${p.parasiteLoad}`)
        .join(',');
      drenchResult.day = day;
      drenchResult.code = d.result.code;
      drenchResult.data = d.result.data;
      drenchResult.paddockLoadBefore = loadBefore;
      drenchResult.paddockLoadAfter = loadAfter;
    }
    // Symmetric feed/water top-up so neither arm dies of thirst/starvation.
    state = {
      ...state,
      livestock: state.livestock.map((h: any) =>
        h.id === 'H-002'
          ? { ...h, waterReserveL: 100_000, feedReserveKg: 100_000 }
          : h,
      ),
      clock: { yearIndex: 0, day, phase: 'night', ticks: day * 4 - 1 },
    };
    state = system.run(state, { completedClock: state.clock, seed });
    if (day === 120 || day === 240 || day === 365) {
      const herd = state.livestock.find((h: any) => h.id === 'H-002') as any;
      checkpoints[`day${day}`] = {
        healthPct: herd?.healthPct,
        head: herd?.head,
        conditionScore: herd?.conditionScore,
        valueCents: herd?.valueCents,
        realizedLossCents: herd?.realizedLossCents ?? 0,
        P1Load: (state.paddocks ?? []).find((p: any) => p.id === 'P-1')?.parasiteLoad,
        P2Load: (state.paddocks ?? []).find((p: any) => p.id === 'P-2')?.parasiteLoad,
      };
    }
  }
  const nav = computeNav(state);
  return {
    label: spec.label,
    programme,
    drench: drenchResult,
    checkpoints,
    finalNavTotalCents: nav.total,
    finalNavLivestockCents: nav.livestock ?? 0,
    finalNavEnvironmentalQualityCents: nav.environmentalQuality ?? 0,
    finalNavBreakdown: nav,
  };
}

out.heavyGrazing = await runArm({ label: 'heavy_grazing_no_rest' });
out.restAndDrench = await runArm({
  label: 'rest_rotation_21d_plus_drench',
  rotateEveryDays: 21,
  drenchDay: 30,
});

// Withdrawal at sale: clear the 6-day arrival standstill by advancing the
// clock, drench through the dispatcher, try to sell, then clear the 48-tick
// withdrawal and sell again.
const day8State = {
  ...baseState,
  clock: { yearIndex: 0, day: 8, phase: 'morning', ticks: 28 },
};
const day8Session = createSession({ ...run, state: day8State });
const drench = await invokeTool(day8Session, 'manage_livestock', {
  action: 'drench',
  herdId: 'H-002',
  product: 'wormer',
});
const blockedSale = await invokeTool(day8Session, 'manage_livestock', {
  action: 'sell',
  herdId: 'H-002',
  head: 1,
});
const afterWithdrawalState = {
  ...day8Session.run.state,
  clock: {
    yearIndex: 0,
    day: 20,
    phase: 'morning' as const,
    ticks: day8Session.run.state.clock.ticks + 48,
  },
};
const clearedSession = createSession({ ...run, state: afterWithdrawalState });
const allowedSale = await invokeTool(clearedSession, 'manage_livestock', {
  action: 'sell',
  herdId: 'H-002',
  head: 1,
});
out.withdrawal = {
  drench: { code: drench.code, data: drench.data },
  saleImmediatelyAfterDrench: { code: blockedSale.code, data: blockedSale.data },
  saleAfter48WithdrawalTicks: { code: allowedSale.code, data: allowedSale.data },
};

console.log(JSON.stringify(out, null, 2));
