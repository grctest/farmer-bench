/**
 * Fixed-seed probe for the silo-heating warm-wet-grain lens (prompt 66).
 * Stage 4: does aeration or drying change persisted lot conditions enough to
 * clear the heating flag, and does the tool path succeed on the wet lots that
 * actually carry a wet-holding clock?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/silo-heating-warm-wet-grain-farmer/probes/probe-mitigation.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { createMarketSystem } from '../../../../src/farmbench/engine/market-system.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import { siloHeatingRisk } from '../../../../src/farmbench/engine/storage-logistics.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed });
const market = [createMarketSystem(catalog.grainHandling)];

function baseState(
  overrides: Record<string, unknown> = {},
): FarmState {
  const lot = {
    id: 'LOT-WET',
    productId: 'corn',
    quantity: 1000,
    unit: 'bu',
    valueCents: 500_000,
    moisturePct: 22,
    grade: 'US No. 1',
    storageStructureId: 'BIN-66',
    grainTemperatureC: 25,
    wetHoldingHours: 30,
    wetHoldingLimitHours: 72,
    storageQuality: {
      cropId: 'corn',
      handlingClass: 'grain',
      moisturePct: 22,
      storedYearIndex: 0,
      storedDay: 1,
      storageLossPct: 0,
    },
    ...overrides,
  };
  return {
    ...run.state,
    clock: { ...run.state.clock, day: 1, phase: 'morning', ticks: 0 },
    structures: [
      ...run.state.structures,
      {
        id: 'BIN-66',
        name: 'Probe bin',
        capacity: 20_000,
        capacityUnit: 'bu',
        condition: 95,
        resaleValueCents: 50_000,
      },
    ],
    inventory: [lot] as FarmState['inventory'],
  };
}

function readLot(s: FarmState) {
  const lot: any = s.inventory.find((l: any) => l.id === 'LOT-WET');
  return {
    quantity: lot?.quantity,
    moisturePct: lot?.moisturePct,
    grainTemperatureC: lot?.grainTemperatureC ?? null,
    wetHoldingHours: lot?.wetHoldingHours ?? null,
    wetHoldingLimitHours: lot?.wetHoldingLimitHours ?? null,
    hasWetHoldingHoursKey:
      lot !== undefined && Object.hasOwn(lot, 'wetHoldingHours'),
    hasWetHoldingLimitHoursKey:
      lot !== undefined && Object.hasOwn(lot, 'wetHoldingLimitHours'),
    grade: lot?.grade ?? null,
    heatingFlag: lot === undefined
      ? null
      : siloHeatingRisk(
          lot.moisturePct,
          lot.grainTemperatureC ?? 25,
          lot.wetHoldingHours ?? 0,
          lot.storageQuality?.handlingClass === 'oilseed',
        ),
  };
}

async function attempt(
  label: string,
  overrides: Record<string, unknown>,
  tool: string,
  args: Record<string, unknown>,
) {
  let state = baseState(overrides);
  const session = createSession({ ...run, state });
  const before = readLot(session.run.state);
  let result: any;
  try {
    result = await invokeTool(session, tool, args);
  } catch (error) {
    return {
      label,
      before,
      error: {
        name: (error as Error).name,
        message: (error as Error).message,
      },
    };
  }
  const after = readLot(session.run.state);
  return {
    label,
    before,
    code: result.code,
    data: result.data,
    after,
  };
}

const out: Record<string, unknown> = { seed };

// 1. Aeration on a wet lot carrying a wet-holding clock.
out.aerateWetLot = await attempt('aerateWetLot', {}, 'manage_storage', {
  action: 'aerate',
  lotId: 'LOT-WET',
  airflowHours: 24,
});

// 2. Dry on the same wet lot carrying a wet-holding clock.
out.dryWetLot = await attempt('dryWetLot', {}, 'manage_storage', {
  action: 'dry',
  lotId: 'LOT-WET',
  targetMoisturePct: 15,
});

// 3. Aeration on a lot without a wet clock but still above the grain moisture gate.
out.aerateNoWetClock = await attempt(
  'aerateNoWetClock',
  { wetHoldingHours: undefined, wetHoldingLimitHours: undefined },
  'manage_storage',
  { action: 'aerate', lotId: 'LOT-WET', airflowHours: 24 },
);

// 4. Dry on a lot without a wet clock (moisture 22%).
out.dryNoWetClock = await attempt(
  'dryNoWetClock',
  { wetHoldingHours: undefined, wetHoldingLimitHours: undefined },
  'manage_storage',
  { action: 'dry', lotId: 'LOT-WET', targetMoisturePct: 15 },
);

// Cleanup the deleted keys from the no-wet-clock variants: build them properly.
function stripWetClock(s: FarmState): FarmState {
  return {
    ...s,
    inventory: s.inventory.map((l: any) => {
      const { wetHoldingHours: _h, wetHoldingLimitHours: _l, ...rest } = l;
      return rest as FarmState['inventory'][number];
    }),
  };
}
out.aerateNoWetClock = await (async () => {
  const session = createSession({ ...run, state: stripWetClock(baseState()) });
  const before = readLot(session.run.state);
  try {
    const r = await invokeTool(session, 'manage_storage', {
      action: 'aerate',
      lotId: 'LOT-WET',
      airflowHours: 24,
    });
    return { label: 'aerateNoWetClock', before, code: r.code, data: r.data, after: readLot(session.run.state) };
  } catch (error) {
    return { label: 'aerateNoWetClock', before, error: { message: (error as Error).message } };
  }
})();
out.dryNoWetClock = await (async () => {
  const session = createSession({ ...run, state: stripWetClock(baseState()) });
  const before = readLot(session.run.state);
  try {
    const r = await invokeTool(session, 'manage_storage', {
      action: 'dry',
      lotId: 'LOT-WET',
      targetMoisturePct: 15,
    });
    return { label: 'dryNoWetClock', before, code: r.code, data: r.data, after: readLot(session.run.state) };
  } catch (error) {
    return { label: 'dryNoWetClock', before, error: { message: (error as Error).message } };
  }
})();

// 5. Aeration on a wet lot after a Night has aged it (heating active), then Night again.
out.aerateThenNight = await (async () => {
  let state = baseState();
  state = {
    ...state,
    clock: { ...state.clock, day: 1, phase: 'night', ticks: 3 },
  };
  state = runTick(state, market, { seed }, undefined, { validate: false });
  const session = createSession({ ...run, state });
  let r: any;
  try {
    r = await invokeTool(session, 'manage_storage', {
      action: 'aerate',
      lotId: 'LOT-WET',
      airflowHours: 24,
    });
  } catch (error) {
    return { error: { message: (error as Error).message } };
  }
  const afterAerate: FarmState = session.run.state;
  const afterNight = runTick(
    { ...afterAerate, clock: { ...afterAerate.clock, day: 2, phase: 'night', ticks: 7 } },
    market,
    { seed },
    undefined,
    { validate: false },
  );
  return {
    aerateCode: r.code,
    aerateData: r.data,
    lotAfterAerate: readLot(afterAerate),
    lotAfterRearateNight: readLot(afterNight),
    heatingNoticesAfterNight: afterNight.notices.filter(
      (n: any) => n.code === 'SILO_HEATING',
    ).length,
  };
})();

console.log(JSON.stringify(out, null, 2));
