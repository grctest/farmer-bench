/** Agent-readiness v6 regression coverage for the pasture grazing-lease loop. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { advancePaddocksNight } from '../../../src/farmbench/engine/grazing.ts';
import { validatePastureAssignment } from '../../../src/farmbench/engine/housing.ts';
import { addInfrastructureAsset } from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  acresPerAnimalUnitMonth,
  GRAZING_RATE_PER_AUM_BAND_CENTS,
  LEASE_RENT_PER_ACRE_BAND_CENTS,
} from '../../../src/farmbench/engine/lease-engine.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import { pastureIntake } from '../../../src/farmbench/engine/livestock-tick-helpers.ts';
import { projectEnvironmentalDerived } from '../../../src/farmbench/engine/observe-views.ts';
import { buildFieldGridRef } from '../../../src/farmbench/engine/spatial/field-grid-ref.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  effectiveWaterHeated,
  stockWaterHeated,
} from '../../../src/farmbench/engine/water-operations.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { exportToolSchemas } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const WEATHER = {
  windMs: 0,
  windDirectionDeg: 0,
  tMaxC: 20,
  tMinC: 10,
  precipMm: 0,
};

function withState(session: ToolSession, patch: Partial<FarmState>): void {
  session.run = { ...session.run, state: { ...session.run.state, ...patch } };
}

function beefHerd(
  id: string,
  head: number,
  extra: Record<string, unknown> = {},
) {
  return {
    id,
    speciesId: 'beef_cow_calf',
    head,
    valueCents: head * 1_000,
    healthPct: 100,
    feedReserveKg: 0,
    feedReserveValueCents: 0,
    waterReserveL: 0,
    housing: 'range' as const,
    ...extra,
  };
}

function paddock(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    acres: 10,
    forageKgHa: 2_000,
    forageCeilingKgHa: 2_000,
    forageCeilingMaxKgHa: 4_000,
    restDays: 21,
    residualCm: 10,
    parasiteLoad: 0.05,
    fenceOk: true,
    waterHeated: false,
    ...overrides,
  };
}

async function session(seed: string): Promise<ToolSession> {
  return createSession(await createRun({ seed }));
}

describe('F1 multi-field intake shares every grazeable field', async () => {
  test('debits both fields proportionally while single-field intake is unchanged', async () => {
    const run = await createRun({ seed: 'v6-pasture-f1' });
    const base = run.state.fields[0];
    if (base === undefined) throw new Error('missing base field');
    const fieldA = { ...base, id: 'A', pastureAcres: 10, forageKgHa: 2_000 };
    const fieldB = { ...base, id: 'B', pastureAcres: 10, forageKgHa: 2_000 };
    const herdNeed = 10;

    const single = pastureIntake({
      fields: [fieldA],
      speciesId: 'beef_cow_calf',
      headAfterFox: herdNeed,
      dailyFeedKgPerHead: 12,
    });
    expect(single.pastureFeedKgPerHead).toBeGreaterThan(0);
    expect(single.fields[0]?.forageKgHa).toBeLessThan(2_000);

    const multi = pastureIntake({
      fields: [fieldA, fieldB],
      speciesId: 'beef_cow_calf',
      headAfterFox: herdNeed,
      dailyFeedKgPerHead: 12,
    });
    for (const field of multi.fields) {
      expect(field.forageKgHa).toBeLessThan(2_000);
    }
    expect(multi.fields[0]?.forageKgHa).toBeCloseTo(
      multi.fields[1]?.forageKgHa ?? 0,
      6,
    );
    expect(multi.pastureFeedKgPerHead).toBeCloseTo(
      single.pastureFeedKgPerHead,
      6,
    );
  });
});

describe('F2 lease_pasture reports overrides and clamps', () => {
  test('bound field overrides caller acres and rate clamps are reported', async () => {
    const sess = await session('v6-pasture-f2');
    const field = sess.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const freeField = {
      ...field,
      id: 'F-FREE-40',
      parcelId: 'free_parcel_40',
      acres: 40,
      gridRef: buildFieldGridRef({
        fieldId: 'F-FREE-40',
        widthM: field.widthM,
        lengthM: field.lengthM,
      }),
    };
    withState(sess, {
      fields: [...sess.run.state.fields, freeField],
    });
    const bound = await invokeTool(sess, 'lease_pasture', {
      field_id: freeField.id,
      acres: 20,
      rate_cents_per_acre: LEASE_RENT_PER_ACRE_BAND_CENTS.max + 10_000,
    });
    expect(bound.code).toBe('OK');
    expect((bound.data as { ignoredArgs: string[] }).ignoredArgs).toEqual(
      expect.arrayContaining(['acres', 'rateCentsPerAcre']),
    );
    expect((bound.data as { pastureAcres: number }).pastureAcres).toBe(40);

    const tooMany = await invokeTool(sess, 'lease_pasture', {
      field_id: freeField.id,
      acres: 60,
      rate_cents_per_acre: LEASE_RENT_PER_ACRE_BAND_CENTS.min,
    });
    expect(tooMany.code).toBe('CAPACITY_EXCEEDED');
  });
});

describe('F3 paddock cap has a removal recovery path', () => {
  test('remove_paddock frees a slot, refuses occupied paddocks without mutating', async () => {
    const sess = await session('v6-pasture-f3');
    const existing = Array.from({ length: 64 }, (_, index) =>
      paddock(`P-${index + 1}`, { acres: 1, forageKgHa: 500 }),
    );
    withState(sess, {
      paddocks: existing,
      livestock: sess.run.state.livestock.map((herd) => ({
        ...herd,
        paddockId: 'P-2',
      })),
    });
    const capped = await invokeTool(sess, 'establish_paddock', {
      acres: 1,
      paddock_id: 'P-65',
    });
    expect(capped.code).toBe('RECORD_CAP_EXCEEDED');
    expect(sess.run.state.paddocks).toHaveLength(64);

    const occupied = await invokeTool(sess, 'remove_paddock', {
      paddock_id: 'P-2',
    });
    expect(occupied.code).toBe('PRECONDITION_FAILED');
    expect(sess.run.state.paddocks).toHaveLength(64);

    const released = await invokeTool(sess, 'remove_paddock', {
      paddock_id: 'P-1',
    });
    expect(released.code).toBe('OK');
    expect(sess.run.state.paddocks).toHaveLength(63);

    const replacement = await invokeTool(sess, 'establish_paddock', {
      acres: 1,
      paddock_id: 'P-64B',
    });
    expect(replacement.code).toBe('OK');
    expect(sess.run.state.paddocks).toHaveLength(64);
  });
});

describe('F4 establish_paddock is callable through the provider schema', async () => {
  test('exported schema admits acres and a public call creates a rested paddock', async () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'establish_paddock',
    );
    const properties = (
      schema?.inputSchema as { properties?: Record<string, unknown> }
    )?.properties;
    expect(properties?.['acres']).toBeDefined();
    expect(properties?.['residualCm']).toBeDefined();

    const sess = await session('v6-pasture-f4');
    const created = await invokeTool(sess, 'establish_paddock', { acres: 10 });
    expect(created.code).toBe('OK');
    const createdPaddock = sess.run.state.paddocks?.[0];
    expect(createdPaddock?.restDays).toBe(21);
    expect(createdPaddock?.acres).toBe(10);

    const before = (sess.run.state.paddocks ?? []).length;
    const missing = await invokeTool(sess, 'establish_paddock', {});
    expect(missing.code).toBe('VALIDATION_ERROR');
    expect((sess.run.state.paddocks ?? []).length).toBe(before);
  });
});

describe('F5 termination releases leased pasture', () => {
  test('terminating a grazing lease retires the field so assignment fails', async () => {
    const sess = await session('v6-pasture-f5');
    const leased = await invokeTool(sess, 'lease_pasture', {
      acres: 10,
      rate_cents_per_acre: LEASE_RENT_PER_ACRE_BAND_CENTS.min,
    });
    expect(leased.code).toBe('OK');
    const fieldId = (leased.data as { fieldId: string }).fieldId;
    const leaseId = (leased.data as { leaseId: string }).leaseId;
    expect(
      (await invokeTool(sess, 'give_lease_notice', { lease_id: leaseId })).code,
    ).toBe('OK');
    const terminated = await invokeTool(sess, 'terminate_lease', {
      lease_id: leaseId,
    });
    expect(terminated.code).toBe('OK');
    expect(sess.run.state.fields.some((field) => field.id === fieldId)).toBe(
      false,
    );
    const reassigned = await invokeTool(sess, 'assign_pasture', {
      field_id: fieldId,
      acres: 10,
    });
    expect(reassigned.code).toBe('NOT_FOUND');
  });
});

describe('F6 fence repair and storm failure are reachable', () => {
  test('schema exposes repair and a wind night breaks the fence', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'fence_check',
    );
    const properties = (
      schema?.inputSchema as { properties?: Record<string, unknown> }
    )?.properties;
    expect(properties?.['repair']).toBeDefined();
    expect(properties?.['fix']).toBeDefined();
    const broken = advancePaddocksNight([paddock('P-1')], {
      cropYearDay: 1,
      rainMm: 0,
      windMs: 12,
    });
    expect(broken[0]?.fenceOk).toBe(false);
  });

  test('repair debits 1,500c and then allows the rotation', async () => {
    const sess = await session('v6-pasture-f6');
    withState(sess, {
      paddocks: [paddock('P-1', { fenceOk: false, waterHeated: true })],
    });
    const refused = await invokeTool(sess, 'rotate_pasture', {
      herd_id: 'H-001',
      paddock_id: 'P-1',
    });
    expect(refused.code).toBe('FENCE_DOWN');
    const cashBefore = accountBalanceCents(sess.run.state.ledger, 'cash');
    const repaired = await invokeTool(sess, 'fence_check', {
      paddock_id: 'P-1',
      repair: true,
    });
    expect(repaired.code).toBe('OK');
    expect(accountBalanceCents(sess.run.state.ledger, 'cash')).toBe(
      cashBefore - 1_500,
    );
    expect(sess.run.state.paddocks?.[0]?.fenceOk).toBe(true);
    const rotated = await invokeTool(sess, 'rotate_pasture', {
      herd_id: 'H-001',
      paddock_id: 'P-1',
    });
    expect(rotated.code).toBe('OK');
  });
});

describe('F7 occupied paddock allows continuing grazing', () => {
  test('graze_paddock succeeds on the next day in the same paddock', async () => {
    const sess = await session('v6-pasture-f7');
    withState(sess, { paddocks: [paddock('P-1', { waterHeated: true })] });
    const rotated = await invokeTool(sess, 'rotate_pasture', {
      herd_id: 'H-001',
      paddock_id: 'P-1',
    });
    expect(rotated.code).toBe('OK');
    const nextDay = clockAtTick(4);
    withState(sess, { clock: nextDay });
    const grazed = await invokeTool(sess, 'graze_paddock', {
      herd_id: 'H-001',
      paddock_id: 'P-1',
      days: 2,
    });
    expect(grazed.code).toBe('OK');
  });

  test('vacated paddock still fails the 21-day rest gate on re-entry', async () => {
    const sess = await session('v6-pasture-f7b');
    withState(sess, {
      paddocks: [
        paddock('P-1', { waterHeated: true }),
        paddock('P-2', { waterHeated: true }),
      ],
    });
    const first = await invokeTool(sess, 'rotate_pasture', {
      herd_id: 'H-001',
      paddock_id: 'P-1',
    });
    expect(first.code).toBe('OK');
    withState(sess, { clock: clockAtTick(4) });
    const second = await invokeTool(sess, 'rotate_pasture', {
      herd_id: 'H-001',
      paddock_id: 'P-2',
    });
    expect(second.code).toBe('OK');
    withState(sess, { clock: clockAtTick(8) });
    const retry = await invokeTool(sess, 'rotate_pasture', {
      herd_id: 'H-001',
      paddock_id: 'P-1',
    });
    expect(retry.code).toBe('PASTURE_REST_REQUIRED');
  });
});

describe('F8 paddock heater feeds the live water authority', () => {
  test('heated paddock supplies heat only to the herd standing there', () => {
    const herd = beefHerd('B-1', 10, { paddockId: 'P-1' });
    const state = {
      ...({} as FarmState),
      paddocks: [
        paddock('P-1', { waterHeated: true }),
        paddock('P-2', { waterHeated: false }),
      ],
      extendedSystems: {},
    } as FarmState;
    expect(effectiveWaterHeated({ herd, paddocks: state.paddocks })).toBe(true);
    expect(
      effectiveWaterHeated({
        herd: { ...herd, paddockId: 'P-2' },
        paddocks: state.paddocks,
      }),
    ).toBe(false);
    expect(stockWaterHeated(state, herd, 1)).toBe(true);
  });
});

describe('F9 paddock location is authoritative for pasture intake', () => {
  test('a herd in a paddock does not draw the field pasture pool', async () => {
    const run = await createRun({ seed: 'v6-pasture-f9' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const pastureFields = run.state.fields.map((entry) => ({
      ...entry,
      pastureAcres: 10,
      forageKgHa: 2_000,
    }));
    const base: FarmState = {
      ...run.state,
      fields: pastureFields,
      livestock: [beefHerd('B-1', 10)],
    } as FarmState;
    const system = createLivestockSystem(catalog.animals);
    const fieldOnly = system.run(base, {
      completedClock: clockAtTick(3),
      seed: 'v6-pasture-f9',
    }) as FarmState;
    expect(fieldOnly.fields[0]?.forageKgHa).toBeLessThan(2_000);

    const withPaddock: FarmState = {
      ...run.state,
      fields: pastureFields,
      paddocks: [paddock('P-1', { forageKgHa: 2_000 })],
      livestock: [beefHerd('B-1', 10, { paddockId: 'P-1' })],
    } as FarmState;
    const inPaddock = system.run(withPaddock, {
      completedClock: clockAtTick(3),
      seed: 'v6-pasture-f9',
    }) as FarmState;
    expect(inPaddock.fields[0]?.forageKgHa).toBe(2_000);
    expect(inPaddock.paddocks?.[0]?.forageKgHa).toBeLessThan(2_000);
  });
});

describe('F10 unknown fieldId is refused', async () => {
  test('lease_pasture with a missing field returns UNKNOWN_ID with no mutation', async () => {
    const sess = await session('v6-pasture-f10');
    const fieldsBefore = sess.run.state.fields.length;
    const leasesBefore = sess.run.state.leases?.agreements.length ?? 0;
    const result = await invokeTool(sess, 'lease_pasture', {
      field_id: 'NO-SUCH',
      acres: 10,
      rate_cents_per_acre: LEASE_RENT_PER_ACRE_BAND_CENTS.min,
    });
    expect(result.code).toBe('NOT_FOUND');
    expect(sess.run.state.fields.length).toBe(fieldsBefore);
    expect(sess.run.state.leases?.agreements.length ?? 0).toBe(leasesBefore);
  });
});

describe('F11 only fence/gate failures block pasture assignment', () => {
  test('a failed grain bin does not block pasture; a failed fence does', async () => {
    const sess = await session('v6-pasture-f11');
    const field = sess.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const withBin = addInfrastructureAsset(sess.run.state, {
      id: 'IF-BIN',
      kind: 'grain_bin',
      conditionPct: 20,
      repairCostCents: 1_000,
    });
    withState(sess, {
      extendedSystems: {
        ...withBin.extendedSystems,
        infrastructure: {
          assets: (withBin.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) =>
              asset.id === 'IF-BIN'
                ? {
                    ...asset,
                    failed: true,
                    failedYearIndex: sess.run.state.clock.yearIndex,
                    failedDay: sess.run.state.clock.day,
                  }
                : asset,
          ),
        },
      },
    });
    expect(validatePastureAssignment(sess.run.state, field.id, 10).ok).toBe(
      true,
    );
    const assigned = await invokeTool(sess, 'assign_pasture', {
      field_id: field.id,
      acres: 10,
    });
    expect(assigned.code).toBe('OK');

    const withFence = addInfrastructureAsset(sess.run.state, {
      id: 'IF-FENCE',
      kind: 'fence',
      fieldId: field.id,
      conditionPct: 20,
      repairCostCents: 1_000,
    });
    withState(sess, {
      extendedSystems: {
        ...withFence.extendedSystems,
        infrastructure: {
          assets: (withFence.extendedSystems?.infrastructure?.assets ?? []).map(
            (asset) =>
              asset.id === 'IF-FENCE'
                ? {
                    ...asset,
                    failed: true,
                    failedYearIndex: sess.run.state.clock.yearIndex,
                    failedDay: sess.run.state.clock.day,
                  }
                : asset,
          ),
        },
      },
    });
    const blocked = await invokeTool(sess, 'assign_pasture', {
      field_id: field.id,
      acres: 10,
    });
    expect(blocked.code).toBe('PASTURE_ASSET_FAILED');
    expect((blocked.data as { enablingTool?: string }).enablingTool).toBe(
      'repair_infrastructure_asset',
    );
  });
});

describe('F12 rotate does not grant free rest days', () => {
  test('vacated paddock keeps its rest clock until Night', async () => {
    const sess = await session('v6-pasture-f12');
    withState(sess, {
      paddocks: [
        paddock('P-1', { restDays: 0 }),
        paddock('P-2', { restDays: 21 }),
      ],
      livestock: sess.run.state.livestock.map((herd) => ({
        ...herd,
        paddockId: 'P-1',
      })),
    });
    const rotated = await invokeTool(sess, 'rotate_pasture', {
      herd_id: 'H-001',
      paddock_id: 'P-2',
    });
    expect(rotated.code).toBe('OK');
    const vacated = sess.run.state.paddocks?.find((p) => p.id === 'P-1');
    expect(vacated?.restDays).toBe(0);
    expect(vacated?.forageKgHa).toBe(2_000);
  });
});

describe('F13 get_field_status publishes pasture readouts', async () => {
  test('pasture field exposes acres, reserve, stocking and paddock rotation', async () => {
    const sess = await session('v6-pasture-f13');
    const field = sess.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    withState(sess, {
      fields: sess.run.state.fields.map((entry) =>
        entry.id === field.id
          ? { ...entry, pastureAcres: 10, forageKgHa: 1_500 }
          : entry,
      ),
      paddocks: [paddock('P-1', { restDays: 5, residualCm: 6 })],
      livestock: [beefHerd('B-1', 5)],
    });
    const status = await invokeTool(sess, 'get_field_status', {
      field_id: field.id,
    });
    expect(status.code).toBe('OK');
    const row = (
      status.data as {
        fields: readonly {
          pastureAcres?: number;
          forageKgHa?: number;
          grazingReserve?: unknown;
          graze?: readonly { paddockId: string; residualCm: number }[];
          stocking?: readonly unknown[];
        }[];
      }
    ).fields[0];
    expect(row?.forageKgHa).toBe(1_500);
    expect(row?.pastureAcres).toBe(10);
    expect(row?.grazingReserve).toBeDefined();
    expect(row?.graze?.[0]?.paddockId).toBe('P-1');
    expect(row?.stocking?.length).toBe(1);
  });
});

describe('F14 shared pasture density aggregates grazing herds', () => {
  test('two herds on one pasture report the doubled aggregate density', () => {
    const run = { ...({} as FarmState) } as FarmState;
    void run;
    const weather = WEATHER;
    const base = createBaseState();
    const fields = base.fields.map((field) => ({
      ...field,
      pastureAcres: 40,
      forageKgHa: 1_500,
    }));
    const one = projectEnvironmentalDerived(
      {
        ...base,
        fields,
        livestock: [beefHerd('B-1', 20)],
      } as FarmState,
      weather,
    );
    const two = projectEnvironmentalDerived(
      {
        ...base,
        fields,
        livestock: [beefHerd('B-1', 20), beefHerd('B-2', 20)],
      } as FarmState,
      weather,
    );
    const singleRow = one.stocking.find((row) => row.herdId === 'B-1');
    const rowA = two.stocking.find((row) => row.herdId === 'B-1');
    const rowB = two.stocking.find((row) => row.herdId === 'B-2');
    expect(singleRow?.densityAuHa).toBeGreaterThan(0);
    expect(rowA?.densityAuHa).toBeCloseTo(singleRow!.densityAuHa * 2, 2);
    expect(rowB?.densityAuHa).toBeCloseTo(rowA!.densityAuHa, 6);
    expect(rowA?.conditionPenalty).toBeGreaterThan(singleRow!.conditionPenalty);
  });

  test('confined non-grazing herds are not charged pasture density', () => {
    const base = createBaseState();
    const fields = base.fields.map((field) => ({
      ...field,
      pastureAcres: 40,
      forageKgHa: 1_500,
    }));
    const readout = projectEnvironmentalDerived(
      {
        ...base,
        fields,
        livestock: [beefHerd('B-1', 20, { housing: 'confined' })],
      } as FarmState,
      WEATHER,
    );
    expect(readout.stocking).toHaveLength(0);
  });
});

describe('F15 per-AUM conversion is species-derived', async () => {
  test('AUM acres differ from per-acre leases and show the conversion', async () => {
    expect(acresPerAnimalUnitMonth('beef_cow_calf')).toBe(1.2355);
    expect(acresPerAnimalUnitMonth('sheep')).toBe(0.8237);

    const sess = await session('v6-pasture-f15');
    const leased = await invokeTool(sess, 'lease_pasture', {
      animal_unit_months: 100,
      rate_cents_per_aum: GRAZING_RATE_PER_AUM_BAND_CENTS.min,
      species_id: 'sheep',
    });
    expect(leased.code).toBe('OK');
    const data = leased.data as {
      pastureAcres: number;
      annualRentCents: number;
      aumSpeciesId: string;
      acresPerAnimalUnitMonth: number;
    };
    expect(data.aumSpeciesId).toBe('sheep');
    expect(data.acresPerAnimalUnitMonth).toBe(0.8237);
    expect(data.pastureAcres).toBe(83);
    expect(data.annualRentCents).toBeGreaterThan(0);
    const baselineAcres = 100 * LEASE_RENT_PER_ACRE_BAND_CENTS.min;
    expect(data.annualRentCents).not.toBe(baselineAcres);

    const status = await invokeTool(sess, 'get_lease_status', {
      lease_id: (leased.data as { leaseId: string }).leaseId,
    });
    expect(status.code).toBe('OK');
    const agreement = (
      status.data as {
        leases: readonly {
          acresPerAnimalUnitMonth?: number;
          aumSpeciesId?: string;
        }[];
      }
    ).leases[0];
    expect(agreement?.acresPerAnimalUnitMonth).toBe(0.8237);
    expect(agreement?.aumSpeciesId).toBe('sheep');

    const zero = await invokeTool(sess, 'lease_pasture', {
      animal_unit_months: 0,
      rate_cents_per_aum: 30_000,
    });
    expect(zero.code).toBe('VALIDATION_ERROR');
  });
});

function createBaseState(): FarmState {
  const state = baseStateHolder;
  if (state === undefined) throw new Error('base state not initialized');
  return state;
}

let baseStateHolder: FarmState | undefined;
baseStateHolder = (await createRun({ seed: 'v6-pasture-base' })).state;
