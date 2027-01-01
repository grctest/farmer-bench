/** Agent-readiness v6: tile-drainage-farmer remediation regressions (TD-01..TD-11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { BASE_RATE_CENTS } from '../../../src/farmbench/engine/contractor-capacity.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  applyTileBlowout,
  DEFAULT_TILE_SYSTEM,
  drainageTrafficabilityGain,
  effectiveDrainageCoefficientMmPerDay,
  type FieldDrainage,
  repairTileBlowout,
  tileReopensField,
} from '../../../src/farmbench/engine/tile-drainage.ts';
import { workWindowGateForOrder } from '../../../src/farmbench/engine/work-windows.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function drainage(extra: Partial<FieldDrainage> = {}): FieldDrainage {
  return {
    acres: 40,
    tileInstalled: true,
    tile: { ...DEFAULT_TILE_SYSTEM },
    wetSpotFraction: 0.12,
    waterwayFraction: 0.075,
    tileCondition: 1,
    ...extra,
  };
}

function tiledState(base: FarmState, extra: Partial<FieldDrainage> = {}) {
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing field');
  const state = {
    ...base,
    fields: [
      { ...field, drainage: drainage({ acres: field.acres, ...extra }) },
      ...base.fields.slice(1),
    ],
  } as FarmState;
  return { state, field, fieldId: field.id };
}

function blownDrainage(extra: Partial<FieldDrainage> = {}): FieldDrainage {
  return {
    ...drainage(extra),
    tileBlowout: true,
    tileCondition: 0.6,
  };
}

describe('TD-01 tile repairs are expensed, not capitalised', () => {
  test('repair_tile debits repairs and leaves structures untouched', async () => {
    const base = buildStartingState(catalog);
    const { state, fieldId } = tiledState(base, blownDrainage());
    const run = await createRun({ seed: 'v6-td01' });
    const session = createSession({ ...run, state });
    const structuresBefore = accountBalanceCents(
      session.run.state.ledger,
      'structures',
    );
    const cashBefore = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'repair_tile', { fieldId });
    expect(result.code).toBe('OK');
    const costCents = (result.data as { repairCostCents: number })
      .repairCostCents;
    const next = session.run.state as FarmState;
    expect(costCents).toBeGreaterThan(0);
    expect(next.finance.cashCents).toBe(cashBefore - costCents);
    expect(accountBalanceCents(next.ledger, 'structures')).toBe(
      structuresBefore,
    );
    const postings = next.ledger.postings.flatMap((posting) =>
      posting.memo.includes('Repair tile')
        ? posting.entries.map((entry) => ({ memo: posting.memo, ...entry }))
        : [],
    );
    const repairPosting = postings.find(
      (entry) => entry.accountId === 'repairs' && entry.direction === 'debit',
    );
    expect(repairPosting).toBeDefined();
    expect(repairPosting?.amountCents).toBe(costCents);
    const capitalPosting = postings.find(
      (entry) => entry.accountId === 'structures',
    );
    expect(capitalPosting).toBeUndefined();

    const ledgerCount = next.ledger.postings.length;
    const again = await invokeTool(session, 'repair_tile', { fieldId });
    expect(again.code).toBe('NO_BLOWOUT');
    expect(session.run.state.ledger.postings.length).toBe(ledgerCount);
  });
});

describe('TD-03 contractor tiling shares the catalog pricing authority', () => {
  test('contractor tiling is never cheaper than install_tile for the same design', () => {
    expect(BASE_RATE_CENTS.tiling).toBe(
      DEFAULT_TILE_SYSTEM.installCostCentsPerAcre,
    );
  });

  test('contractor install and install_tile persist the same asset basis', async () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const contractorRun = await createRun({ seed: 'v6-td03' });
    const contractorSession = createSession({ ...contractorRun, state: base });
    const directRun = await createRun({ seed: 'v6-td03' });
    const directSession = createSession({ ...directRun, state: base });

    const direct = await invokeTool(directSession, 'install_tile', {
      fieldId: field.id,
    });
    expect(direct.code).toBe('OK');
    const hired = await invokeTool(contractorSession, 'hire_contractor', {
      service: 'tiling',
      fieldId: field.id,
      acres: field.acres,
    });
    expect(hired.code).toBe('OK');

    const directDrainage = (directSession.run.state as FarmState).fields.find(
      (f) => f.id === field.id,
    )?.drainage;
    const hiredDrainage = (
      contractorSession.run.state as FarmState
    ).fields.find((f) => f.id === field.id)?.drainage;
    expect(directDrainage?.tile?.drainageCoefficientMmPerDay).toBe(
      hiredDrainage?.tile?.drainageCoefficientMmPerDay,
    );
    expect(directDrainage?.installYearIndex).toBe(
      hiredDrainage?.installYearIndex,
    );
    expect(directDrainage?.waterwayFraction).toBe(
      hiredDrainage?.waterwayFraction,
    );
    expect(hiredDrainage?.tile?.installCostCentsPerAcre).toBeGreaterThanOrEqual(
      DEFAULT_TILE_SYSTEM.installCostCentsPerAcre,
    );
  });
});

describe('TD-04 tile design pricing and bounds', () => {
  test('cost is non-decreasing in drainage coefficient and bounded out-of-band', async () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const costs: number[] = [];
    for (const coefficient of [6, 12, 18, 24]) {
      const run = await createRun({ seed: `v6-td04-${coefficient}` });
      const session = createSession(run);
      const result = await invokeTool(session, 'install_tile', {
        fieldId: field.id,
        drainageCoefficientMmPerDay: coefficient,
      });
      expect(result.code).toBe('OK');
      costs.push((result.data as { costCents: number }).costCents);
    }
    expect(costs[1]).toBeGreaterThanOrEqual(costs[0] ?? 0);
    expect(costs[2]).toBeGreaterThan(costs[1] ?? 0);
    expect(costs[3]).toBeGreaterThan(costs[2] ?? 0);

    const badRun = await createRun({ seed: 'v6-td04-bad' });
    const badSession = createSession(badRun);
    const ledgerBefore = badSession.run.state.ledger;
    const bad = await invokeTool(badSession, 'install_tile', {
      fieldId: field.id,
      spacingM: 61,
    });
    expect(bad.code).toBe('VALIDATION_ERROR');
    expect(badSession.run.state.ledger).toBe(ledgerBefore);
  });
});

describe('TD-06 controlled-outlet reads reflect the live retention age', () => {
  test('get_drainage_status reports the aged effective coefficient', async () => {
    const base = buildStartingState(catalog);
    const { state, fieldId } = tiledState(base, {
      outletControl: 'controlled',
      outletSetDay: 0,
    });
    const agedState = {
      ...state,
      clock: { ...state.clock, day: 40, phase: 'morning' as const },
    } as FarmState;
    const entry = TOOL_REGISTRY.find(
      (candidate) => candidate.name === 'get_drainage_status',
    );
    if (entry === undefined) throw new Error('missing status tool');
    const status = entry.invoke(agedState, { fieldId }, { seed: 'v6-td06' });
    expect(status.code).toBe('OK');
    const row = (status.data as { fields: Array<Record<string, number>> })
      .fields[0];
    expect(row?.['retentionPct']).toBeCloseTo(60, 6);
    expect(row?.['effectiveDrainageMmPerDay']).toBeCloseTo(
      effectiveDrainageCoefficientMmPerDay(
        drainage({ outletControl: 'controlled', outletSetDay: 0 }),
        40,
      ),
      6,
    );
  });
});

describe('TD-07 repair clears the stale persisted trafficability gain', () => {
  test('a repaired run re-derives the healthy gain on the same tick', () => {
    const damaged = blownDrainage({ trafficabilityGain: 0.0225 });
    expect(damaged.tileBlowout).toBe(true);
    const repaired = repairTileBlowout(damaged);
    expect(repaired.trafficabilityGain).toBeUndefined();
    expect(repaired.tileBlowout).toBe(false);
    expect(drainageTrafficabilityGain(repaired)).toBeGreaterThan(
      damaged.trafficabilityGain ?? 0,
    );
    const span = 120 - 60;
    const threshold = 60 + 0.95 * span;
    expect(
      tileReopensField(threshold + 5, 60, 120, 15, { ...repaired, acres: 40 }),
    ).toBe(true);
    expect(
      tileReopensField(threshold + 5, 60, 120, 15, {
        ...damaged,
        acres: 40,
      }),
    ).toBe(false);
  });
});

describe('TD-08 blowout alert states the real effective throttle', () => {
  test('fresh blowout alert reports 9% of design, not 15%', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const blown = applyTileBlowout(drainage({ acres: field.acres })).field;
    const state = {
      ...base,
      fields: [{ ...field, drainage: blown }, ...base.fields.slice(1)],
    } as FarmState;
    const observation = buildObservation(state, { navCents: 0 });
    const alert = observation.alerts?.find(
      (entry) => entry.id === `drainage:blowout:${field.id}`,
    );
    expect(alert).toBeDefined();
    expect(alert?.message).toContain('9% of design');
    expect(alert?.message).not.toContain('throttled to 15%');
  });
});

describe('TD-09 calm-day seasonal blowout risk is published', () => {
  test('get_drainage_status publishes a nonzero seasonal risk on a calm day', async () => {
    const base = buildStartingState(catalog);
    const { state, fieldId } = tiledState(base);
    const run = await createRun({ seed: 'v6-td09' });
    const session = createSession({ ...run, state });
    const status = await invokeTool(session, 'get_drainage_status', {
      fieldId,
    });
    const row = (status.data as { fields: Array<Record<string, number>> })
      .fields[0];
    expect(row?.['seasonalBlowoutProbability']).toBeGreaterThan(0);
    expect(typeof row?.['blowoutProbability']).toBe('number');
  });
});

describe('TD-10 repair_tile no longer advertises repairCostCents', () => {
  test('the generated schema omits repairCostCents and the call is rejected', async () => {
    const entry = TOOL_REGISTRY.find(
      (candidate) => candidate.name === 'repair_tile',
    );
    expect(entry).toBeDefined();
    expect(
      (
        entry?.inputSchema?.['properties'] as
          | Record<string, unknown>
          | undefined
      )?.repairCostCents,
    ).toBeUndefined();

    const base = buildStartingState(catalog);
    const { state, fieldId } = tiledState(base, blownDrainage());
    const run = await createRun({ seed: 'v6-td10' });
    const session = createSession({ ...run, state });
    const result = await invokeTool(session, 'repair_tile', {
      fieldId,
      repairCostCents: 1,
    });
    expect(result.code).not.toBe('OK');
    expect(session.run.state.fields[0]?.drainage?.tileBlowout).toBe(true);
  });
});

describe('TD-11 default infrastructure asset ids do not collide across years', () => {
  test('registering a ditch on day 90 of year 0 and year 1 yields distinct ids', () => {
    const base = buildStartingState(catalog);
    const entry = TOOL_REGISTRY.find(
      (candidate) => candidate.name === 'register_infrastructure_asset',
    );
    if (entry === undefined) throw new Error('missing register tool');
    const atYear = (yearIndex: number): FarmState => ({
      ...base,
      clock: { ...base.clock, yearIndex, day: 90 },
    });
    const first = entry.invoke(
      atYear(0),
      { kind: 'ditch' },
      { catalog, seed: 'v6-td11' },
    );
    expect(first.code).toBe('OK');
    const second = entry.invoke(
      atYear(1),
      { kind: 'ditch' },
      { catalog, seed: 'v6-td11' },
    );
    expect(second.code).toBe('OK');
    const firstId = (
      first.state.extendedSystems?.infrastructure?.assets ?? []
    ).find((asset) => asset.kind === 'ditch')?.id;
    const secondId = (
      second.state.extendedSystems?.infrastructure?.assets ?? []
    ).find((asset) => asset.kind === 'ditch')?.id;
    expect(firstId).toBeDefined();
    expect(secondId).toBeDefined();
    expect(firstId).not.toBe(secondId);
  });
});

describe('TD-02 tiled trafficability refusals name a tiled-field follow-up', () => {
  test('workWindowGateForOrder does not tell a tiled field to install_tile', () => {
    const base = buildStartingState(catalog);
    const { state } = tiledState(base, { outletControl: 'free' });
    const gate = workWindowGateForOrder(state, 'outdoor', false, {
      activeEvents: state.events,
      completedTick: state.clock.ticks,
      trafficEnablingTool: 'end_day',
    });
    expect(gate.code).toBe('TRAFFICABILITY');
    expect(gate.enablingTool).toBe('end_day');
  });
});
