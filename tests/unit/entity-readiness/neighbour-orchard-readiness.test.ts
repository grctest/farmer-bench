/** Regressions for the `neighbour-orchard` entity-readiness findings (OR-01..OR-12). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  adjustNeighbourStanding,
  driftComplaintRisk,
  neighbourLenderMachines,
  sensitiveNeighbourForSpray,
} from '../../../src/farmbench/engine/community.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { neighbourReputationKey } from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { capacityResourcesForState } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';
import { pricedSprayStandingMultiplier } from '../../../src/farmbench/tools/work-order-planning.ts';

const catalog = await loadCatalogBundle();
const SEED = 'neighbour-orchard-readiness';
const ORCHARD = 'neighbour-orchard';
const CREEK = 'neighbour-creek';

function starter(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolInvocationResult {
  const found = findTool(name);
  if (found === undefined) throw new Error(`missing tool ${name}`);
  return found.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return (result as { data: unknown }).data as Record<string, unknown>;
}

function orchard(state: FarmState) {
  const neighbour = state.neighbours?.find((entry) => entry.id === ORCHARD);
  if (neighbour === undefined) throw new Error('missing neighbour-orchard');
  return neighbour;
}

function withStanding(state: FarmState, standing: number): FarmState {
  return {
    ...state,
    neighbours: (state.neighbours ?? []).map((neighbour) =>
      neighbour.id === ORCHARD ? { ...neighbour, standing } : neighbour,
    ),
  };
}

describe('OR-01 equipment lend/return cannot mint cash or standing', () => {
  test('a same-day lend then return earns no standing and a re-lend is cooling down', () => {
    const state = starter();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('no machine');
    const lent = invoke('share_equipment', state, {
      neighbourId: ORCHARD,
      machineId: machine.machineId,
      direction: 'lend',
    });
    expect(lent.code).toBe('OK');
    const before = orchard(lent.state).standing;
    const returned = invoke('return_equipment', lent.state, {
      loanId: String(dataOf(lent)['loanId']),
    });
    expect(returned.code).toBe('OK');
    expect(dataOf(returned)['standingGain']).toBe(0);
    expect(orchard(returned.state).standing).toBe(before);
    const again = invoke('share_equipment', returned.state, {
      neighbourId: ORCHARD,
      machineId: machine.machineId,
      direction: 'lend',
    });
    expect(again.code).toBe('LOAN_COOLDOWN');
    expect(again.state).toBe(returned.state);
  });

  test('a loan held for a full day pays the standing gain once on return', () => {
    const state = starter();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('no machine');
    const lent = invoke('share_equipment', state, {
      neighbourId: ORCHARD,
      machineId: machine.machineId,
      direction: 'lend',
    });
    expect(lent.code).toBe('OK');
    const nextDay: FarmState = {
      ...lent.state,
      clock: {
        ...lent.state.clock,
        day: lent.state.clock.day + 1,
      },
    };
    const before = orchard(nextDay).standing;
    const returned = invoke('return_equipment', nextDay, {
      loanId: String(dataOf(lent)['loanId']),
    });
    expect(returned.code).toBe('OK');
    expect(dataOf(returned)['standingGain']).toBe(5);
    expect(orchard(returned.state).standing).toBe(before + 5);
  });
});

describe('OR-02 borrow delivers a machine and return removes it', () => {
  test('a borrow adds a fleet machine and a return takes it away', () => {
    const state = starter();
    const lender = neighbourLenderMachines(orchard(state))[0];
    if (lender === undefined) throw new Error('no lender machine');
    const before = capacityResourcesForState(state).machines;
    const borrowed = invoke('share_equipment', state, {
      neighbourId: ORCHARD,
      neighbourMachineId: lender.machineId,
      direction: 'borrow',
    });
    expect(borrowed.code).toBe('OK');
    expect(capacityResourcesForState(borrowed.state).machines).toBe(before + 1);
    const returned = invoke('return_equipment', borrowed.state, {
      loanId: String(dataOf(borrowed)['loanId']),
    });
    expect(returned.code).toBe('OK');
    expect(capacityResourcesForState(returned.state).machines).toBe(before);
  });
});

describe('OR-03 get_reputation resolves the bare orchard id', () => {
  test('a bare neighbour id reports the live standing', () => {
    const state = withStanding(starter(), 44);
    const bare = invoke('get_reputation', state, {
      counterpartyId: ORCHARD,
    });
    expect(bare.code).toBe('OK');
    expect(dataOf(bare)['score']).toBe(44);
    expect(dataOf(bare)['band']).toBe('neutral');
    expect(dataOf(bare)['resolvedId']).toBe(`neighbour:${ORCHARD}`);
    const prefixed = invoke('get_reputation', state, {
      counterpartyId: `neighbour:${ORCHARD}`,
    });
    expect(dataOf(prefixed)['score']).toBe(44);
  });
});

describe('OR-04 drift direction targets the neighbour the wind reaches', () => {
  test('wind blowing east selects the orchard over the creek', () => {
    const state = starter();
    const rig = sensitiveNeighbourForSpray(state, {
      windDirectionDeg: 270,
      maxOffsetDeg: 45,
    });
    expect(rig?.id).toBe(ORCHARD);
    const other = sensitiveNeighbourForSpray(state, {
      windDirectionDeg: 0,
      maxOffsetDeg: 45,
    });
    expect(other?.id).not.toBe(ORCHARD);
  });

  test('drift risk on the orchard alone is positive only when the wind blows at it', () => {
    const state = starter();
    const onlyOrchard = {
      neighbours: state.neighbours?.filter((n) => n.id === ORCHARD),
    };
    const toward = driftComplaintRisk(onlyOrchard, {
      windMs: 4,
      windDirectionDeg: 270,
    });
    const away = driftComplaintRisk(onlyOrchard, {
      windMs: 4,
      windDirectionDeg: 90,
    });
    expect(toward).toBeGreaterThan(0);
    expect(away).toBe(0);
  });
});

describe('OR-05 get_drift_risk accepts bufferM and prices it', () => {
  test('bufferM validates and lowers the advisory risk', () => {
    const tool = findTool('get_drift_risk');
    if (tool === undefined) throw new Error('missing get_drift_risk');
    const validated = validateToolArgs(tool, {
      crop_id: 'pumpkin',
      bufferM: 30,
    });
    expect(validated.ok).toBe(true);
    const state = starter();
    const bare = dataOf(invoke('get_drift_risk', state, { cropId: 'pumpkin' }));
    const buffered = dataOf(
      invoke('get_drift_risk', state, { cropId: 'pumpkin', bufferM: 30 }),
    );
    expect(Number(buffered['driftComplaintRisk'])).toBeLessThanOrEqual(
      Number(bare['driftComplaintRisk']),
    );
  });
});

describe('OR-06 standing writers keep the reputation graph in step', () => {
  test('adjustNeighbourStanding mirrors into neighbour:<id>', () => {
    const state = adjustNeighbourStanding(
      starter(),
      ORCHARD,
      -4,
      starter().clock,
      'test dock',
    );
    const record = state.reputation?.counterparties?.[`neighbour:${ORCHARD}`];
    expect(record?.score).toBe(orchard(state).standing);
  });
});

describe('OR-07 neighbour trade quotes cannot round-trip for a profit', () => {
  test('a buy quote is never below the sell quote at the same standing', () => {
    const state = withStanding(starter(), 100);
    const bought = invoke('trade_with_neighbour', state, {
      action: 'buy',
      neighbourId: ORCHARD,
      product: 'seed-winter_wheat',
      quantity: 1,
    });
    expect(bought.code).toBe('OK');
    const buyPrice = Number(dataOf(bought)['unitPriceCents']);
    const sold = invoke('trade_with_neighbour', bought.state, {
      action: 'sell',
      neighbourId: ORCHARD,
      product: 'seed-winter_wheat',
      quantity: 1,
    });
    expect(sold.code).toBe('OK');
    const sellPrice = Number(dataOf(sold)['unitPriceCents']);
    expect(sellPrice).toBeLessThan(buyPrice);
    expect(sold.state.finance.cashCents).toBeLessThan(state.finance.cashCents);
  });

  test('standing moves once per neighbour per day on a buy', () => {
    const state = withStanding(starter(), 50);
    const first = invoke('trade_with_neighbour', state, {
      action: 'buy',
      neighbourId: ORCHARD,
      product: 'seed-winter_wheat',
      quantity: 1,
    });
    expect(first.code).toBe('OK');
    expect(orchard(first.state).standing).toBe(51);
    const second = invoke('trade_with_neighbour', first.state, {
      action: 'buy',
      neighbourId: ORCHARD,
      product: 'seed-winter_wheat',
      quantity: 1,
    });
    expect(second.code).toBe('OK');
    expect(orchard(second.state).standing).toBe(51);
  });
});

describe('OR-08 trade_with_neighbour honours counterparty_id', () => {
  test('the documented alias resolves the orchard', () => {
    const state = withStanding(starter(), 50);
    const result = invoke('trade_with_neighbour', state, {
      action: 'buy',
      counterparty_id: ORCHARD,
      product: 'seed-winter_wheat',
      quantity: 1,
    });
    expect(result.code).toBe('OK');
    const unknown = invoke('trade_with_neighbour', state, {
      action: 'buy',
      counterparty_id: 'neighbour-nope',
      product: 'seed-winter_wheat',
      quantity: 1,
    });
    expect(unknown.code).toBe('UNKNOWN_NEIGHBOUR');
  });
});

describe('OR-09 observation community block is typed and populated', () => {
  test('standingLedger is present at runtime', () => {
    const observation = buildObservation(starter(), { seed: SEED });
    const community = observation.externalities?.community;
    expect(community).toBeDefined();
    expect(Array.isArray(community?.standingLedger)).toBe(true);
    expect(community?.standingLedger?.some((row) => row.id === ORCHARD)).toBe(
      true,
    );
  });
});

describe('OR-10 spray standing price is field-scoped', () => {
  test('a pumpkin field prices the orchard standing', () => {
    const state = withStanding(starter(), 80);
    const field = state.fields.find(
      (candidate) => candidate.cropStand?.cropId === 'pumpkin',
    );
    if (field === undefined) {
      const pumpkinField = {
        ...state.fields[0],
        id: 'orchard-adjacent',
        cropStand: { cropId: 'pumpkin' },
      };
      const next: FarmState = {
        ...state,
        fields: [...state.fields, pumpkinField],
      };
      const multiplier = pricedSprayStandingMultiplier(
        next,
        'orchard-adjacent',
      );
      expect(multiplier).toBeCloseTo(0.95 + 80 / 1000, 3);
      return;
    }
    const multiplier = pricedSprayStandingMultiplier(state, field.id);
    expect(multiplier).toBeCloseTo(0.95 + 80 / 1000, 3);
  });
});

describe('OR-11 community mutation schemas are not the migration blob', () => {
  test('share_equipment, file_complaint and respond_to_complaint stay narrow', () => {
    const schemas = exportToolSchemas() as readonly {
      name: string;
      inputSchema?: { properties?: Record<string, unknown> };
    }[];
    for (const name of [
      'share_equipment',
      'file_complaint',
      'respond_to_complaint',
      'trade_with_neighbour',
      'get_drift_risk',
    ]) {
      const schema = schemas.find((entry) => entry.name === name);
      const keys = Object.keys(schema?.inputSchema?.properties ?? {});
      expect(keys.length).toBeLessThan(20);
      expect(keys).not.toContain('manureKg');
    }
  });
});

describe('OR-12 the neighbour reputation key has one authority', () => {
  test('the canonical key is the mirrored graph key', () => {
    const state = adjustNeighbourStanding(
      starter(),
      ORCHARD,
      3,
      starter().clock,
      'test bump',
    );
    expect(neighbourReputationKey(ORCHARD)).toBe(`neighbour:${ORCHARD}`);
    expect(
      state.reputation?.counterparties?.[neighbourReputationKey(ORCHARD)],
    ).toBeDefined();
  });
});

describe('OR-04/OR-10 creek remains the water-body drift target', () => {
  test('the creek is still resolvable by id', () => {
    const state = starter();
    expect(state.neighbours?.some((n) => n.id === CREEK)).toBe(true);
  });
});
