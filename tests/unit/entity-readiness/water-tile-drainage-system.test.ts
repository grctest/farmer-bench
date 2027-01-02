/** Entity-readiness regressions for the tile-drainage-system report (F-01..F-09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { advanceDrainageNight } from '../../../src/farmbench/engine/automation.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  DEFAULT_TILE_SYSTEM,
  effectiveDrainageCoefficientMmPerDay,
  type FieldDrainage,
  tileDrainageForSoilWater,
} from '../../../src/farmbench/engine/tile-drainage.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#water-tile-drainage-system]]
const catalog = await loadCatalogBundle();
const SEED = 'water-tile-drainage-system';

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  seed: string = SEED,
) {
  const entry = TOOL_REGISTRY.find((candidate) => candidate.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.invoke(state, args, { catalog, seed });
}

function localDrainage(
  acres: number,
  extra: Partial<FieldDrainage> = {},
): FieldDrainage {
  return {
    acres,
    tileInstalled: true,
    tile: { ...DEFAULT_TILE_SYSTEM },
    wetSpotFraction: 0.12,
    waterwayFraction: 0.075,
    tileCondition: 1,
    ...extra,
  };
}

function withDrainage(
  base: FarmState,
  extra: Partial<FieldDrainage> = {},
): FarmState {
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    ...base,
    fields: [
      ...base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              drainage: localDrainage(candidate.acres, extra),
            }
          : candidate,
      ),
    ],
  };
}

function firstRow(result: { data: unknown }): Record<string, unknown> {
  const rows = (result.data as { fields: Record<string, unknown>[] }).fields;
  if (rows[0] === undefined) throw new Error('missing drainage row');
  return rows[0];
}

function richState(): FarmState {
  const base = buildStartingState(catalog);
  return { ...base, finance: { ...base.finance, cashCents: 500_000_000 } };
}

describe('F-01 tile design is priced, not free to over-configure', () => {
  test('a 50 mm/day design costs strictly more than the 12 mm/day default', () => {
    const base = richState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const cheap = invoke('install_tile', base, { fieldId: field.id });
    const rich = invoke('install_tile', base, {
      fieldId: field.id,
      drainageCoefficientMmPerDay: 50,
    });
    expect(cheap.code).toBe('OK');
    expect(rich.code).toBe('OK');
    const cheapCost = (cheap.data as { costCents: number }).costCents;
    const richCost = (rich.data as { costCents: number }).costCents;
    expect(cheapCost).toBe(Math.round(field.acres * 95_000));
    expect(richCost).toBeGreaterThan(cheapCost);
  });

  test('out-of-band design is refused with no ledger posting, and a board price is ignored', () => {
    const base = richState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const postingsBefore = base.ledger.postings.length;
    const rejected = invoke('install_tile', base, {
      fieldId: field.id,
      spacingM: 4,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect((rejected.state as FarmState).ledger.postings.length).toBe(
      postingsBefore,
    );
    expect(
      (rejected.state as FarmState).fields[0]?.drainage?.tileInstalled ?? false,
    ).toBe(false);

    const forced = invoke('install_tile', base, {
      fieldId: field.id,
      installCostCentsPerAcre: 1,
    });
    expect(forced.code).toBe('OK');
    expect((forced.data as { costCents: number }).costCents).toBe(
      Math.round(field.acres * 95_000),
    );
  });
});

describe('F-02 annual condition decay is not cancelled by upkeep', () => {
  test('a Night pass on day 1 lowers condition and effective drainage', () => {
    const base = withDrainage(buildStartingState(catalog), {
      tileCondition: 1,
    });
    const clock = { yearIndex: 0, day: 1, phase: 'night' as const, ticks: 3 };
    const next = advanceDrainageNight(base, clock, 'tile-f02');
    const drainage = next.fields[0]?.drainage;
    expect(drainage?.tileCondition).toBeLessThan(1);
    expect(
      effectiveDrainageCoefficientMmPerDay(
        drainage ?? localDrainage(40),
        clock.day,
      ),
    ).toBeLessThan(DEFAULT_TILE_SYSTEM.drainageCoefficientMmPerDay);
  });

  test('condition stays inside its bounds and uninstalled fields are untouched', () => {
    const base = buildStartingState(catalog);
    const clock = { yearIndex: 0, day: 1, phase: 'night' as const, ticks: 3 };
    const next = advanceDrainageNight(base, clock, 'tile-f02-neg');
    expect(next.fields[0]?.drainage).toBeUndefined();

    let state = withDrainage(base, { tileCondition: 0.37 });
    for (let year = 0; year < 4; year += 1) {
      state = advanceDrainageNight(
        state,
        { yearIndex: year, day: 1, phase: 'night', ticks: year * 1460 + 3 },
        'tile-f02-floor',
      );
    }
    const condition = state.fields[0]?.drainage?.tileCondition ?? 1;
    expect(condition).toBeGreaterThanOrEqual(0.35);
    expect(condition).toBeLessThanOrEqual(1);
  });
});

describe('F-03 controlled-outlet retention never increases drainage', () => {
  test('below field capacity a controlled outlet drains no more than a free one', () => {
    const free = localDrainage(40, { outletControl: 'free' });
    const controlled = localDrainage(40, {
      outletControl: 'controlled',
      outletSetDay: 1,
    });
    const freeMm = tileDrainageForSoilWater({
      field: free,
      waterMm: 180,
      fieldCapacityMm: 200,
      hours: 24,
      currentDay: 30,
    });
    const controlledMm = tileDrainageForSoilWater({
      field: controlled,
      waterMm: 180,
      fieldCapacityMm: 200,
      hours: 24,
      currentDay: 30,
    });
    expect(freeMm).toBe(0);
    expect(controlledMm).toBeLessThanOrEqual(freeMm);
  });

  test('above field capacity controlled still drains less; zero retention matches free', () => {
    const free = localDrainage(40, { outletControl: 'free' });
    const controlled = localDrainage(40, {
      outletControl: 'controlled',
      outletSetDay: 1,
    });
    const args = {
      waterMm: 260,
      fieldCapacityMm: 200,
      hours: 24,
      currentDay: 30,
    };
    const freeMm = tileDrainageForSoilWater({ field: free, ...args });
    const controlledMm = tileDrainageForSoilWater({
      field: controlled,
      ...args,
    });
    expect(controlledMm).toBeLessThan(freeMm);
    const released = tileDrainageForSoilWater({
      field: controlled,
      drainageRetentionFactor: 0,
      ...args,
    });
    expect(released).toBeCloseTo(freeMm, 9);
  });
});

describe('F-04 tile inspection stamps are written and exposed', () => {
  test('repair_tile stamps the current day/year and get_drainage_status shows it', () => {
    const base = withDrainage(buildStartingState(catalog), {
      tileBlowout: true,
      tileCondition: 0.6,
    });
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const repaired = invoke('repair_tile', base, { fieldId: field.id });
    expect(repaired.code).toBe('OK');
    const status = invoke('get_drainage_status', repaired.state as FarmState, {
      fieldId: field.id,
    });
    const row = firstRow(status);
    expect(row['lastTileInspectionDay']).toBe(base.clock.day);
    expect(row['lastTileInspectionYear']).toBe(base.clock.yearIndex);
    expect(() =>
      assertStateInvariants(repaired.state as FarmState),
    ).not.toThrow();

    const postings = (repaired.state as FarmState).ledger.postings.length;
    const again = invoke('repair_tile', repaired.state as FarmState, {
      fieldId: field.id,
    });
    expect(again.code).toBe('NO_BLOWOUT');
    expect((again.state as FarmState).ledger.postings.length).toBe(postings);
  });

  test('manage_water_ops action=inspect stamps the inspection, unrelated actions do not move it', () => {
    const base = withDrainage(buildStartingState(catalog), {
      tileCondition: 0.8,
    });
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const inspected = invoke('manage_water_ops', base, {
      action: 'inspect',
      fieldId: field.id,
    });
    expect(inspected.code).toBe('OK');
    const stamps = (inspected.state as FarmState).fields[0]?.drainage;
    expect(stamps?.lastTileInspectionDay).toBe(base.clock.day);
    expect(stamps?.lastTileInspectionYear).toBe(base.clock.yearIndex);
    expect(stamps?.tileCondition).toBe(0.8);

    const outlet = invoke('manage_water_ops', inspected.state as FarmState, {
      action: 'outlet',
      fieldId: field.id,
      mode: 'free',
    });
    expect(outlet.code).toBe('OK');
    const after = (outlet.state as FarmState).fields[0]?.drainage;
    expect(after?.lastTileInspectionDay).toBe(stamps?.lastTileInspectionDay);
    expect(after?.lastTileInspectionYear).toBe(stamps?.lastTileInspectionYear);
  });
});

describe('F-05 annual drainage maintenance cannot drive cash negative', () => {
  test('short cash books the shortfall as accounts payable instead of negative cash', () => {
    const base = withDrainage(buildStartingState(catalog));
    const drainageAmount = accountBalanceCents(base.ledger, 'cash') - 100;
    const drained = postLedgerEntry(base.ledger, base.clock, 'cash drain', [
      {
        accountId: 'utilities',
        direction: 'debit',
        amountCents: drainageAmount,
      },
      { accountId: 'cash', direction: 'credit', amountCents: drainageAmount },
    ]);
    const lowCash: FarmState = {
      ...base,
      ledger: drained,
      finance: { ...base.finance, cashCents: 100 },
    };
    const clock = { yearIndex: 0, day: 1, phase: 'night' as const, ticks: 3 };
    const next = advanceDrainageNight(lowCash, clock, 'tile-f05');
    expect(next.finance.cashCents).toBeGreaterThanOrEqual(0);
    expect(
      accountBalanceCents(next.ledger, 'accounts_payable'),
    ).toBeGreaterThan(0);
  });

  test('sufficient cash posts the full charge once and nets cash to the ledger', () => {
    const base = withDrainage(buildStartingState(catalog));
    const clock = { yearIndex: 0, day: 1, phase: 'night' as const, ticks: 3 };
    const next = advanceDrainageNight(base, clock, 'tile-f05-full');
    const postings = next.ledger.postings.filter(
      (posting) => posting.memo === 'Drainage annual maintenance',
    );
    expect(postings).toHaveLength(1);
    expect(next.finance.cashCents).toBe(
      accountBalanceCents(next.ledger, 'cash'),
    );
  });
});

describe('F-06 blowout readout prices tile age like the nightly roll', () => {
  test('an older run reports a higher probability than a fresh one', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const clock = { ...base.clock, yearIndex: 10, day: 1 };
    const young = {
      ...withDrainage({ ...base, clock }, { installYearIndex: 10 }),
    };
    const old = {
      ...withDrainage({ ...base, clock }, { installYearIndex: 2 }),
    };
    const youngStatus = invoke('get_drainage_status', young, {
      fieldId: field.id,
    });
    const oldStatus = invoke('get_drainage_status', old, { fieldId: field.id });
    const youngRisk = firstRow(youngStatus)[
      'seasonalBlowoutProbability'
    ] as number;
    const oldRisk = firstRow(oldStatus)['seasonalBlowoutProbability'] as number;
    expect(oldRisk).toBeGreaterThan(youngRisk);
  });

  test('an uninstalled field reports zero blowout probability', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const status = invoke('get_drainage_status', base, { fieldId: field.id });
    expect(firstRow(status)['blowoutProbability']).toBe(0);
  });
});

describe('F-07 winterisation dueCount ignores dryland fields', () => {
  test('a farm with no irrigation systems reports dueCount 0 after day 280', async () => {
    const run = await createRun({ seed: 'tile-f07' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const dryState: FarmState = {
      ...run.state,
      clock: { yearIndex: 0, day: 281, phase: 'morning', ticks: 280 * 4 },
      fields: [
        {
          ...field,
          parcelId: 'river_bottom_80',
          parcelFeatures: ['flood_risk'],
          acres: 80,
        },
      ],
    };
    const session = createSession({ ...run, state: dryState });
    const observation = await invokeTool(session, 'get_observation', {});
    const infra = (
      observation.data as {
        infrastructure?: { winterisation?: { dueCount?: number } };
      }
    ).infrastructure;
    expect(infra?.winterisation?.dueCount).toBe(0);

    const wetState: FarmState = {
      ...dryState,
      water: {
        ...run.state.water,
        rights: [
          {
            id: 'WR-F-001',
            sourceType: 'well',
            acres: 40,
            annualLimitMl: 25,
            usedMl: 0,
            priorityYear: 0,
            expiresYearIndex: 1,
            energyCostCentsPerKwh: 12,
          },
        ],
      },
    };
    const wetSession = createSession({ ...run, state: wetState });
    const wetObservation = await invokeTool(wetSession, 'get_observation', {});
    const wetInfra = (
      wetObservation.data as {
        infrastructure?: { winterisation?: { dueCount?: number } };
      }
    ).infrastructure;
    expect(wetInfra?.winterisation?.dueCount).toBe(1);
  });
});

describe('F-08 second install and unknown field use specific result codes', () => {
  test('second install returns ALREADY_INSTALLED and unknown field returns UNKNOWN_FIELD', () => {
    const base = richState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const first = invoke('install_tile', base, { fieldId: field.id });
    expect(first.code).toBe('OK');
    expect((first.state as FarmState).ledger.postings.length).toBe(
      base.ledger.postings.length + 1,
    );
    const second = invoke('install_tile', first.state as FarmState, {
      fieldId: field.id,
    });
    expect(second.code).toBe('ALREADY_INSTALLED');
    expect((second.data as { enablingTool?: string }).enablingTool).toBe(
      'get_drainage_status',
    );
    expect((second.state as FarmState).ledger.postings.length).toBe(
      (first.state as FarmState).ledger.postings.length,
    );
    const unknown = invoke('install_tile', base, { fieldId: 'F-NOPE' });
    expect(unknown.code).toBe('UNKNOWN_FIELD');
  });
});

describe('F-09 get_drainage_status has one unknown-field branch', () => {
  test('unknown fieldId returns UNKNOWN_ID with enabling tool; valid field returns OK', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const unknown = invoke('get_drainage_status', base, {
      fieldId: 'F-NOPE',
    });
    expect(unknown.code).toBe('UNKNOWN_ID');
    expect((unknown.data as { enablingTool?: string }).enablingTool).toBe(
      'get_fields',
    );
    const known = invoke('get_drainage_status', base, { fieldId: field.id });
    expect(known.code).toBe('OK');
    expect((known.data as { fields: unknown[] }).fields).toHaveLength(1);
  });
});
