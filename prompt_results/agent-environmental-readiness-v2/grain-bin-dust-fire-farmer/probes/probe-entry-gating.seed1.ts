/**
 * Fixed-seed probe for stage 3 (entry gating) of the grain-bin dust-fire
 * farmer lens (prompt 51).
 *
 * Exercises: the no-PPE refusal, buy_ppe fall_harness, hire_worker +
 * assign_bin_observer, and both public entry surfaces (`manage_storage
 * action=enter_bin` and `bin_entry`) on a hot wet lot.
 * Run: bun prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer/probes/probe-entry-gating.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });

function withLot(wetHoldingHours: number, day = 250): FarmState {
  return {
    ...run.state,
    clock: { ...run.state.clock, day, phase: 'morning', ticks: (day - 1) * 4 },
    structures: [
      ...run.state.structures,
      {
        id: 'BIN-TEST',
        name: 'Test bin',
        capacity: 20_000,
        capacityUnit: 'bu',
        condition: 95,
        resaleValueCents: 50_000,
      },
    ],
    inventory: [
      {
        id: 'LOT-WET',
        productId: 'corn',
        quantity: 1_000,
        unit: 'bu',
        valueCents: 500_000,
        moisturePct: 22,
        grade: 'US No. 1',
        storageStructureId: 'BIN-TEST',
        grainTemperatureC: 30,
        wetHoldingHours,
        wetHoldingLimitHours: 72,
        storageQuality: {
          cropId: 'corn',
          handlingClass: 'grain',
          moisturePct: 22,
          storedYearIndex: 0,
          storedDay: day,
          storageLossPct: 0,
        },
      },
    ] as FarmState['inventory'],
  };
}

async function prepareStaffedSession(state: FarmState) {
  const session = createSession({ ...run, state });
  const ppe = await invokeTool(session, 'buy_ppe', {
    ppeId: 'fall_harness',
    quantity: 1,
  });
  const hire = await invokeTool(session, 'hire_worker', {
    role: 'operator',
    skill: 1.0,
    workerId: 'W-BIN',
    hourlyWageCents: 2000,
  });
  const workerId = (hire.data as any)?.workerId ?? 'W-BIN';
  const observer = await invokeTool(session, 'manage_storage', {
    action: 'assign_bin_observer',
    workerId,
  });
  return { session, ppe, hire, observer, workerId };
}

function lotSnapshot(state: FarmState) {
  const lot = state.inventory.find((l) => l.id === 'LOT-WET');
  return {
    quantity: lot?.quantity,
    valueCents: lot?.valueCents,
    grade: lot?.grade,
  };
}

const out: Record<string, unknown> = { seed };

// --- A. Unsafe entry: no harness, no observer.
{
  const session = createSession({ ...run, state: withLot(12) });
  const r = await invokeTool(session, 'manage_storage', {
    action: 'enter_bin',
    lotId: 'LOT-WET',
  });
  const st = session.run.state;
  out.entryWithoutPpe = {
    code: r.code,
    data: r.data,
    binEntries: st.extendedSystems?.binEntries,
    noticeCodes: st.notices.map((n) => n.code),
    lot: lotSnapshot(st),
  };
}

// --- B. Staffed session: 12 wet hours, 22% moisture (dust load 48 < 60).
{
  const { session, ppe, hire, observer } = await prepareStaffedSession(withLot(12));
  const safety = await invokeTool(session, 'get_bin_safety_status', {
    lotId: 'LOT-WET',
  });
  const prior = lotSnapshot(session.run.state);
  const r = await invokeTool(session, 'manage_storage', {
    action: 'enter_bin',
    lotId: 'LOT-WET',
  });
  const st = session.run.state;
  out.staffedEnterLowRisk = {
    ppeCode: ppe.code,
    hireCode: hire.code,
    observerCode: observer.code,
    safetyBefore: (safety.data as any)?.lots?.[0],
    code: r.code,
    data: r.data,
    lotBefore: prior,
    lotAfter: lotSnapshot(st),
    binEntries: st.extendedSystems?.binEntries,
    ledgerEntries: st.ledger.postings.slice(-4),
    noticeCodes: st.notices.map((n) => n.code),
  };
}

// --- C. Staffed session: 24 wet hours (dust load 48, risk > 60) through manage_storage.
{
  const { session } = await prepareStaffedSession(withLot(24));
  const prior = lotSnapshot(session.run.state);
  const r = await invokeTool(session, 'manage_storage', {
    action: 'enter_bin',
    lotId: 'LOT-WET',
  });
  const st = session.run.state;
  out.staffedEnterHighRisk = {
    code: r.code,
    data: r.data,
    lotBefore: prior,
    lotAfter: lotSnapshot(st),
    binEntries: st.extendedSystems?.binEntries,
    ledgerEntries: st.ledger.postings.slice(-4),
    noticeCodes: st.notices.map((n) => n.code),
  };
}

// --- D. Staffed session: 48 wet hours (dust load 63 >= 60 refusal).
//   First through manage_storage (dust gate), then through bin_entry (no dust gate).
{
  const a = await prepareStaffedSession(withLot(48));
  const managed = await invokeTool(a.session, 'manage_storage', {
    action: 'enter_bin',
    lotId: 'LOT-WET',
  });
  const managedState = a.session.run.state;

  const b = await prepareStaffedSession(withLot(48));
  const prior = lotSnapshot(b.session.run.state);
  const ops = await invokeTool(b.session, 'bin_entry', { lotId: 'LOT-WET' });
  const opsState = b.session.run.state;

  const dust = await invokeTool(a.session, 'get_storage_status', {});
  out.dustLoadRefusalDualSurface = {
    manageStorage: {
      code: managed.code,
      data: managed.data,
      binEntries: managedState.extendedSystems?.binEntries,
      lot: lotSnapshot(managedState),
      noticeCodes: managedState.notices.map((n) => n.code),
    },
    binEntryTool: {
      code: ops.code,
      data: ops.data,
      lotBefore: prior,
      lotAfter: lotSnapshot(opsState),
      binEntries: opsState.extendedSystems?.binEntries,
      ledgerEntries: opsState.ledger.postings.slice(-4),
      noticeCodes: opsState.notices.map((n) => n.code),
    },
    storageStatusStoredBushels: (dust.data as any)?.lots?.[0]?.quantity,
  };
}

// --- E. Low oxygen persisted probe read (no writer exists; state-authored).
{
  const state = withLot(24);
  const withOxygen = {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      binEntrySafety: { oxygenPct: 18 },
    },
  };
  const session = createSession({ ...run, state: withOxygen });
  const r = await invokeTool(session, 'manage_storage', {
    action: 'enter_bin',
    lotId: 'LOT-WET',
  });
  out.lowOxygenProbe = {
    code: r.code,
    data: r.data,
    oxygenSource: (await invokeTool(session, 'get_bin_safety_status', {})).data
      ?.entrySafety?.oxygenSource,
  };
}

// --- F. Recorded per-lot atmosphere after an allowed entry persists over a later weather day.
{
  const { session } = await prepareStaffedSession(withLot(24, 250));
  const entry = await invokeTool(session, 'manage_storage', {
    action: 'enter_bin',
    lotId: 'LOT-WET',
  });
  const stateDay255 = {
    ...session.run.state,
    clock: { ...session.run.state.clock, day: 255, phase: 'morning', ticks: 1016 },
  };
  const s2 = createSession({ ...run, state: stateDay255 });
  const safety2 = await invokeTool(s2, 'get_bin_safety_status', {});
  const lot = stateDay255.inventory.find((l) => l.id === 'LOT-WET');
  out.entryAtmospherePersistence = {
    entryCode: entry.code,
    lotAfterEntry: {
      grainTemperatureC: lot?.grainTemperatureC,
      grainHumidityPct: (lot as any)?.grainHumidityPct,
    },
    safetyDay255: (safety2.data as any)?.lots?.[0],
  };
}

// --- G. Same no-PPE situation through the `bin_entry` operations tool.
{
  const session = createSession({ ...run, state: withLot(12) });
  const r = await invokeTool(session, 'bin_entry', { lotId: 'LOT-WET' });
  const st = session.run.state;
  out.binEntryToolDenied = {
    code: r.code,
    data: r.data,
    binEntries: st.extendedSystems?.binEntries,
    noticeCodes: st.notices.map((n) => n.code),
    lot: lotSnapshot(st),
  };
}

console.log(JSON.stringify(out, null, 2));
