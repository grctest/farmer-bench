/** W2-D acceptance: zone tools, fan-out (route-and-price), D/E commits, spillover. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applySpilloverProducer } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import {
  applyTraitChemistryKill,
  applyZonePhi,
  buildStripField,
  checkTraitChemistryGate,
  isZoneMature,
  plantZone,
  type ZoneWithCrop,
} from '../../../src/farmbench/engine/crop-zones.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createSchedulerSystem } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { INTER_ZONE_SPILLOVER_CAP } from '../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import { detailedNavSync } from '../../../src/farmbench/engine/state/nav.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

function setState(
  session: ReturnType<typeof createSession>,
  state: FarmState,
): void {
  (session.run as { state: FarmState }).state = state;
}

function withZones(
  session: ReturnType<typeof createSession>,
  zones: readonly ZoneWithCrop[],
  day: number,
): FarmState {
  const { supplyShocks: _expired, ...withoutShocks } = session.run.state;
  const state = withoutShocks;
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    ...state,
    clock: clockAtTick((day - 1) * 4),
    fields: state.fields.map((candidate) =>
      candidate.id === field.id
        ? {
            ...candidate,
            zones: zones as unknown as NonNullable<typeof candidate.zones>,
          }
        : candidate,
    ),
  };
}

const PENDING_STATUSES: readonly string[] = [
  'proposed',
  'reserved',
  'queued',
  'active',
  'paused_weather',
  'paused_operator',
  'paused_zone_blocked',
];

/** Activates a single pending order (one binding at a time: W-owner is sole operator). */
function activateFirstPending(state: FarmState): FarmState {
  const target = state.workOrders.find(
    (order) => order.status === 'proposed' || order.status === 'queued',
  );
  if (target === undefined) return state;
  const equipmentId =
    target.operation === 'harvest' ? 'combine_class7' : 'row_crop_tractor_150';
  const attachmentId =
    target.operation === 'harvest' ? 'grain_header_20ft' : 'planter_8row';
  const bound = state.machinery.machines.find(
    (candidate) => candidate.equipmentId === equipmentId,
  );
  if (bound === undefined) throw new Error(`missing ${equipmentId}`);
  const machine = {
    ...bound,
    attachmentId,
    configure: { attachmentId },
  };
  const boundState: FarmState = {
    ...state,
    machinery: {
      ...state.machinery,
      machines: state.machinery.machines.map((candidate) =>
        candidate.machineId === bound.machineId ? machine : candidate,
      ),
    },
  };
  const reserved =
    target.machineId === null
      ? reserveWorkOrder(target, bound.machineId, 'W-owner')
      : target;
  const active = activateWorkOrder(reserved, state.clock.ticks);
  return {
    ...boundState,
    workOrders: state.workOrders.map((order) =>
      order.id === target.id ? active : order,
    ),
  };
}

/** Runs booked orders to completion one at a time (unique machine/operator bindings). */
async function runAllOrders(
  session: ReturnType<typeof createSession>,
  maxTicks = 160,
): Promise<FarmState> {
  const scheduler = createSchedulerSystem({
    resources: { crew: 1, machines: 1, trucks: 0 },
    crops: catalog.crops,
  });
  let current = session.run.state;
  for (let tickIndex = 0; tickIndex < maxTicks; tickIndex += 1) {
    const pending = current.workOrders.some((order) =>
      PENDING_STATUSES.includes(order.status),
    );
    if (!pending) break;
    const active = current.workOrders.some(
      (order) => order.status === 'active',
    );
    if (!active) current = activateFirstPending(current);
    current = runTick(current, [scheduler], undefined, undefined, {
      allowPartialSystems: true,
    });
  }
  return current;
}

/**
 * Round-budget caller: the dispatcher closes phases at round limits and parks
 * the session in reflection once material work completes. Resolve it with
 * `end_day` and retry so multi-step flows survive phase turns within budget.
 */
async function call(
  session: ReturnType<typeof createSession>,
  counter: { count: number },
  name: string,
  args: unknown,
) {
  counter.count += 1;
  let res = await invokeTool(session, name, args);
  if (
    res.code === 'PHASE_NOT_ALLOWED' &&
    (res.data as { phase?: string } | undefined)?.phase === 'reflection'
  ) {
    const end = await invokeTool(session, 'end_day', {});
    counter.count += 1;
    expect(end.code).toBe('OK');
    res = await invokeTool(session, name, args);
    counter.count += 1;
  }
  expect(counter.count).toBeLessThanOrEqual(12);
  return res;
}

function matureStands(
  zones: readonly ZoneWithCrop[],
  refPrice: Record<string, number>,
): ZoneWithCrop[] {
  return zones.map((zone) => {
    if (zone.cropStand === undefined) return zone;
    const ref = refPrice[zone.cropStand.cropId] ?? 500;
    return {
      ...zone,
      cropStand: {
        ...zone.cropStand,
        stage: 'mature' as const,
        gddAccrued: zone.cropStand.gddTarget,
        cumulativeQuality: 0.9,
        biologicalYieldPerAcre: zone.cropStand.yieldPotentialPerAcre * 0.9,
        valuation: {
          kind: 'annual' as const,
          referencePriceCentsPerUnit: ref,
          harvestCostCentsPerUnit: Math.round(ref * 0.2),
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      },
    };
  });
}

// @lat: [[unit-runner#Runner unit tests#W2-D zone tools + fan-out + D/E commits]]
describe('W2-D zone tools + fan-out + D/E commits', () => {
  test('zoned planting derives population from seed and rejects unsafe overrides', async () => {
    const run = await createRun({ seed: 'zone-tools-seed-population' });
    const session = createSession(run);
    const budget = { count: 0 };
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const { zones } = buildStripField({
      fieldId: field.id,
      fieldAcres: field.acres,
      strips: [{ acres: field.acres / 2 }, { acres: field.acres / 2 }],
    });
    setState(session, withZones(session, zones, 120));
    await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      operation: 'plant',
    });

    const targetUnits = 33500 * (zones[0]?.acres ?? 50);
    const planted = await call(session, budget, 'plant_field', {
      fieldId: field.id,
      zoneId: 'Z-01',
      cropId: 'corn',
      seedUnits: Math.floor(targetUnits / 2),
      populationFactor: 1.5,
      frostOverride: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    expect(planted.code).toBe('OK');
    expect((planted.data as { ignoredArgs?: string[] }).ignoredArgs).toContain(
      'populationFactor',
    );
    const order = session.run.state.workOrders.at(-1);
    if (order?.effectData?.kind !== 'plant_crop') {
      throw new Error('missing persisted plant effect');
    }
    expect(order.effectData.populationFactor).toBeCloseTo(0.5);

    const orderCount = session.run.state.workOrders.length;
    const underseeded = await call(session, budget, 'plant_field', {
      fieldId: field.id,
      zoneId: 'Z-02',
      cropId: 'corn',
      seedUnits: Math.floor(targetUnits * 0.1),
      frostOverride: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    expect(underseeded.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.workOrders).toHaveLength(orderCount);

    const callerOverride = await call(session, budget, 'plant_field', {
      fieldId: field.id,
      zoneId: 'Z-02',
      cropId: 'corn',
      seedUnits: Math.ceil(targetUnits),
      finalPlantingOverride: true,
      frostOverride: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    expect(callerOverride.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.workOrders).toHaveLength(orderCount);
  });

  test('zone-scoped plant books per-zone orders; scheduler D/E commit plants stands', async () => {
    const run = await createRun({ seed: 'zone-tools-plant' });
    const session = createSession(run);
    const budget = { count: 0 };
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const { zones } = buildStripField({
      fieldId: field.id,
      fieldAcres: field.acres,
      strips: [{ acres: field.acres / 2 }, { acres: field.acres / 2 }],
    });
    setState(session, withZones(session, zones, 120));

    await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      operation: 'plant',
    });
    const cornRate = 33500 * (zones[0]?.acres ?? 50);
    const p1 = await call(session, budget, 'plant_field', {
      fieldId: field.id,
      zoneId: 'Z-01',
      cropId: 'corn',
      seedUnits: cornRate,
      frostOverride: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    expect(p1.code).toBe('OK');
    expect(
      (p1.data as { zoneResults?: unknown[] }).zoneResults ?? [],
    ).toHaveLength(1);

    // Occupied zone refuses at the zone scope (validation, not judgment).
    const dup = await call(session, budget, 'plant_field', {
      fieldId: field.id,
      zoneId: 'Z-01',
      cropId: 'corn',
      seedUnits: cornRate,
      frostOverride: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    // Booking succeeds (order-level), but the commit will skip; the zone
    // gate surfaces when the same zone is planted twice via validation:
    // second booking is blocked by the pending-work overlap.
    expect(['OK', 'QUEUED', 'FIELD_CROP_WORK_PENDING']).toContain(dup.code);

    const soyRate = 140000 * (zones[1]?.acres ?? 50);
    const p2 = await call(session, budget, 'plant_field', {
      fieldId: field.id,
      zoneId: 'Z-02',
      cropId: 'soybean',
      seedUnits: soyRate,
      frostOverride: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    expect(['OK', 'QUEUED', 'FIELD_CROP_WORK_PENDING']).toContain(p2.code);

    setState(session, await runAllOrders(session));
    const done = session.run.state;
    setState(session, done);
    const planted = session.run.state.fields[0]?.zones as
      | readonly ZoneWithCrop[]
      | undefined;
    expect(
      planted?.find((planted) => planted.id === 'Z-01')?.cropStand?.cropId,
    ).toBe('corn');
  });

  test('whole-field plant on heterogeneous field fans out with notice, never refuses', async () => {
    const run = await createRun({ seed: 'zone-tools-fanout' });
    const session = createSession(run);
    const budget = { count: 0 };
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    let { zones } = buildStripField({
      fieldId: field.id,
      fieldAcres: field.acres,
      strips: [{ acres: field.acres / 2 }, { acres: field.acres / 2 }],
    });
    zones = plantZone(zones, {
      fieldId: field.id,
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 120,
      yearIndex: 0,
      zoneAcres: zones[0]?.acres ?? 50,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    setState(session, withZones(session, zones, 120));
    await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      operation: 'plant',
    });

    const res = await call(session, budget, 'plant_field', {
      fieldId: field.id,
      cropId: 'soybean',
      seedUnits: 140000 * (zones[1]?.acres ?? 50),
      frostOverride: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    expect(res.code).toBe('OK');
    const data = res.data as {
      zoneResults: { zoneId: string; ok: boolean; code?: string }[];
      notices?: { code: string }[];
    };
    expect(data.zoneResults).toHaveLength(2);
    // Skips head-line: occupied Z-01 first.
    expect(data.zoneResults[0]?.ok).toBe(false);
    expect(data.zoneResults[0]?.zoneId).toBe('Z-01');
    expect(data.zoneResults[1]).toMatchObject({ zoneId: 'Z-02', ok: true });
    expect(
      (data.notices ?? []).some(
        (notice) => notice.code === 'MIXED_FIELD_USE_ZONE_TOOL',
      ),
    ).toBe(true);
  });

  test('whole-field harvest fans out to mature zones; PHI downgrades per zone', async () => {
    const run = await createRun({ seed: 'zone-tools-harvest' });
    const session = createSession(run);
    const budget = { count: 0 };
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    let { zones } = buildStripField({
      fieldId: field.id,
      fieldAcres: field.acres,
      strips: [{ acres: field.acres / 2 }, { acres: field.acres / 2 }],
    });
    zones = plantZone(zones, {
      fieldId: field.id,
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 120,
      yearIndex: 0,
      zoneAcres: zones[0]?.acres ?? 50,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    zones = plantZone(zones, {
      fieldId: field.id,
      zoneId: 'Z-02',
      cropId: 'soybean',
      day: 120,
      yearIndex: 0,
      zoneAcres: zones[1]?.acres ?? 50,
      soilTempC: 12,
      catalogMaxYield: 70,
    });
    zones = matureStands(zones, { corn: 460, soybean: 1150 });
    // PHI on Z-01 only: neighbor stays harvestable (legal-mirror block).
    zones = applyZonePhi(zones, 'Z-01', 300, 0);
    const z01 = zones.find((zone) => zone.id === 'Z-01');
    expect(isZoneMature(z01 ?? ({} as ZoneWithCrop))).toBe(true);
    setState(session, withZones(session, zones, 280));

    const res = await call(session, budget, 'harvest_field', {
      fieldId: field.id,
      cylinderConcaveMm: 1,
      headerId: 'corn_header_8row',
      mismatchOverride: true,
      frostOverride: true,
    });
    expect(res.code).toBe('OK');
    const harvestOrder = session.run.state.workOrders.find(
      (order) =>
        order.fieldId === field.id &&
        order.operation === 'harvest' &&
        order.effectData?.kind === 'harvest_crop',
    );
    expect(harvestOrder?.effectData).toMatchObject({
      cylinderConcaveMm: 1,
      headerId: 'corn_header_8row',
      headerMismatch: true,
    });
    const data = res.data as {
      zoneResults: { zoneId: string; ok: boolean; code?: string }[];
      notices?: { code: string }[];
    };
    const byId = new Map(data.zoneResults.map((line) => [line.zoneId, line]));
    // A PHI zone still harvests (sample grade + violation), matching the
    // whole-field path instead of refusing per zone.
    expect(byId.get('Z-01')).toMatchObject({ ok: true });
    expect(byId.get('Z-02')).toMatchObject({ ok: true });
    expect(
      (data.notices ?? []).some(
        (notice) => notice.code === 'MIXED_FIELD_USE_ZONE_TOOL',
      ),
    ).toBe(true);

    // Zone-scoped harvest of a zone that is now committed is refused by the
    // duplicate-order gate rather than the old PHI block.
    const again = await call(session, budget, 'harvest_field', {
      fieldId: field.id,
      zoneId: 'Z-01',
      frostOverride: true,
    });
    expect(again.code).not.toBe('ZONE_PHI_BLOCKED');
  });

  test('zoned frost harvest requires override and persists quality risk', async () => {
    const run = await createRun({ seed: 'zone-tools-frost-harvest' });
    const session = createSession(run);
    const budget = { count: 0 };
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    let { zones } = buildStripField({
      fieldId: field.id,
      fieldAcres: field.acres,
      strips: [{ acres: field.acres }],
    });
    zones = plantZone(zones, {
      fieldId: field.id,
      zoneId: 'Z-01',
      cropId: 'sugar_beet',
      day: 120,
      yearIndex: 0,
      zoneAcres: field.acres,
      soilTempC: 12,
      catalogMaxYield: 30,
    });
    zones = matureStands(zones, { sugar_beet: 500 });
    setState(session, withZones(session, zones, 280));

    const blocked = await call(session, budget, 'harvest_field', {
      fieldId: field.id,
      zoneId: 'Z-01',
      forecastMinC: -2,
    });
    expect(blocked.code).toBe('FROST_RISK');

    const harvested = await call(session, budget, 'harvest_field', {
      fieldId: field.id,
      zoneId: 'Z-01',
      forecastMinC: -2,
      frostOverride: true,
    });
    expect(harvested.code).toBe('OK');
    const harvestOrder = session.run.state.workOrders.find(
      (order) =>
        order.fieldId === field.id &&
        order.operation === 'harvest' &&
        order.effectData?.kind === 'harvest_crop',
    );
    expect(harvestOrder?.effectData).toMatchObject({
      frostOverride: true,
      frostQualityRisk: 0.4,
    });
    expect(session.run.state.fields[0]?.frostRiskFlag).toBe(true);
  });

  test('failed-zone replant beside live neighbor; trait kill is zone-local', async () => {
    const run = await createRun({ seed: 'zone-tools-replant' });
    const session = createSession(run);
    const budget = { count: 0 };
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    let { zones } = buildStripField({
      fieldId: field.id,
      fieldAcres: field.acres,
      strips: [{ acres: field.acres / 2 }, { acres: field.acres / 2 }],
    });
    zones = plantZone(zones, {
      fieldId: field.id,
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 120,
      yearIndex: 0,
      zoneAcres: zones[0]?.acres ?? 50,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    zones = plantZone(zones, {
      fieldId: field.id,
      zoneId: 'Z-02',
      cropId: 'soybean',
      day: 120,
      yearIndex: 0,
      zoneAcres: zones[1]?.acres ?? 50,
      soilTempC: 12,
      catalogMaxYield: 70,
    });
    // Trait × chemistry gate destroys exactly one zone.
    const gate = checkTraitChemistryGate({
      tolerantTraits: [],
      herbicideMode: 'glyphosate',
      requiredTrait: 'glyphosate',
    });
    expect(gate.ok).toBe(false);
    zones = applyTraitChemistryKill(zones, 'Z-01');
    expect(zones.find((zone) => zone.id === 'Z-01')?.standStatus).toBe(
      'failed',
    );
    expect(zones.find((zone) => zone.id === 'Z-02')?.cropStand?.cropId).toBe(
      'soybean',
    );
    setState(session, withZones(session, zones, 150));

    // Terminate the failed zone via the public zone tool, then replant it.
    const term = await call(session, budget, 'terminate_crop', {
      fieldId: field.id,
      zoneId: 'Z-01',
    });
    expect(term.code).toBe('OK');
    setState(session, await runAllOrders(session));
    const terminated = session.run.state;
    setState(session, terminated);
    expect(
      (
        terminated.fields[0]?.zones as readonly ZoneWithCrop[] | undefined
      )?.find((zone) => zone.id === 'Z-01')?.cropStand,
    ).toBeUndefined();

    await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      operation: 'plant',
    });
    const replant = await call(session, budget, 'plant_field', {
      fieldId: field.id,
      zoneId: 'Z-01',
      cropId: 'corn_early',
      seedUnits: 33500 * (zones[0]?.acres ?? 50),
      replant: true,
      frostOverride: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    expect(replant.code).toBe('OK');
    setState(session, await runAllOrders(session));
    const replanted = session.run.state;
    const after = replanted.fields[0]?.zones as
      | readonly ZoneWithCrop[]
      | undefined;
    expect(after?.find((after) => after.id === 'Z-01')?.cropStand?.cropId).toBe(
      'corn_early',
    );
    // Live neighbor untouched throughout.
    expect(after?.find((after) => after.id === 'Z-02')?.cropStand?.cropId).toBe(
      'soybean',
    );
  });

  test('spray whole-field: one rate, per-zone E outcomes + notice', async () => {
    const run = await createRun({ seed: 'zone-tools-spray' });
    const session = createSession(run);
    const budget = { count: 0 };
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    let { zones } = buildStripField({
      fieldId: field.id,
      fieldAcres: field.acres,
      strips: [{ acres: field.acres / 2 }, { acres: field.acres / 2 }],
    });
    zones = plantZone(zones, {
      fieldId: field.id,
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 120,
      yearIndex: 0,
      zoneAcres: zones[0]?.acres ?? 50,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    zones = plantZone(zones, {
      fieldId: field.id,
      zoneId: 'Z-02',
      cropId: 'soybean',
      day: 120,
      yearIndex: 0,
      zoneAcres: zones[1]?.acres ?? 50,
      soilTempC: 12,
      catalogMaxYield: 70,
    });
    // Divergent weed pressure: large-weed strip eats the +0.08 penalty.
    zones = zones.map((zone) =>
      zone.id === 'Z-01'
        ? { ...zone, weedSeedbank: 0.8 }
        : { ...zone, weedSeedbank: 0.1 },
    );
    const withInventory: FarmState = {
      ...withZones(session, zones, 150),
      inventory: [
        ...session.run.state.inventory,
        {
          id: 'TEST-HERB-1',
          productId: 'herbicide-broadleaf',
          quantity: 500,
          unit: 'L',
          valueCents: 500 * 1850,
        },
      ],
    };
    setState(session, withInventory);
    await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'sprayer_pull_60ft',
      operation: 'spray',
    });
    await invokeTool(session, 'buy_ppe', {
      ppeId: 'applicator_respirator',
      quantity: 1,
    });

    const spray = await call(session, budget, 'spray_field', {
      fieldId: field.id,
      productId: 'herbicide-broadleaf',
      rate_l_ac: 1,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    expect(spray.code).toBe('OK');
    const sprayData = spray.data as { notices?: { code: string }[] };
    expect(
      (sprayData.notices ?? []).some(
        (notice) => notice.code === 'MIXED_FIELD_USE_ZONE_TOOL',
      ),
    ).toBe(true);

    setState(session, await runAllOrders(session));
    const done = session.run.state;
    setState(session, done);
    const after = done.fields[0]?.zones as readonly ZoneWithCrop[] | undefined;
    const damage01 =
      after?.find((after) => after.id === 'Z-01')?.sprayDamage ?? 0;
    const damage02 =
      after?.find((after) => after.id === 'Z-02')?.sprayDamage ?? 0;
    // Same rate, divergent per-zone damage from the E kernels.
    expect(damage01).toBeGreaterThan(damage02);
    const logs = done.fields[0]?.zoneApplicationLogs ?? {};
    expect(Object.keys(logs).length).toBeGreaterThanOrEqual(2);
  });

  test('spillover producer is capped, seeded, and deterministic', () => {
    const { zones } = buildStripField({
      fieldId: 'F-001',
      fieldAcres: 100,
      strips: [{ acres: 50 }, { acres: 50 }],
    });
    const seeded = zones.map((zone, index) => ({
      ...zone,
      pestLevel: index === 0 ? 0.8 : 0.1,
      diseaseLevel: index === 0 ? 0.6 : 0.05,
    }));
    const state = {
      fields: [{ id: 'F-001', zones: seeded }],
    } as unknown as FarmState;
    const clock = { yearIndex: 0, day: 150 } as FarmState['clock'];
    const once = applySpilloverProducer(state, 'F-001', clock, 'seed-a');
    const twice = applySpilloverProducer(state, 'F-001', clock, 'seed-a');
    const onceZones = (once.fields[0] as { zones: readonly ZoneWithCrop[] })
      .zones;
    const twiceZones = (twice.fields[0] as { zones: readonly ZoneWithCrop[] })
      .zones;
    const z01 = onceZones.find((onceZone) => onceZone.id === 'Z-01');
    const z02 = onceZones.find((onceZone) => onceZone.id === 'Z-02');
    // Low-pressure zone gains inoculum, bounded (no chaotic compounding).
    expect(z02?.pestLevel ?? 0).toBeGreaterThan(0.1);
    expect((z02?.pestLevel ?? 0) - 0.1).toBeLessThanOrEqual(
      INTER_ZONE_SPILLOVER_CAP * 10 + 1e-9,
    );
    expect(z01?.pestLevel).toBeCloseTo(
      twiceZones.find((twiceZone) => twiceZone.id === 'Z-01')?.pestLevel ?? -1,
    );
  });

  test('RFC 0003 fold-in: stands persist on ZoneState and pass invariants', async () => {
    const run = await createRun({ seed: 'zone-tools-rfc' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const { zones } = buildStripField({
      fieldId: field.id,
      fieldAcres: field.acres,
      strips: [{ acres: field.acres / 2 }, { acres: field.acres / 2 }],
    });
    const planted = plantZone(zones, {
      fieldId: field.id,
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 120,
      yearIndex: 0,
      zoneAcres: zones[0]?.acres ?? 50,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    // Verbatim fold: a ZoneWithCrop is directly assignable to ZoneState.
    const asContract: Readonly<
      NonNullable<FarmState['fields'][number]['zones']>
    > = planted;
    setState(session, withZones(session, asContract, 120));
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
  });

  test('09 flow via zone verbs: 2-zone plant → VRA → 2 lots → separate sales (≤12 calls)', async () => {
    const run = await createRun({ seed: 'zone-tools-09a' });
    const session = createSession(run);
    const budget = { count: 0 };
    const flowCall = async (name: string, args: unknown) =>
      call(session, budget, name, args);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const { zones } = buildStripField({
      fieldId: field.id,
      fieldAcres: field.acres,
      strips: [{ acres: field.acres / 2 }, { acres: field.acres / 2 }],
    });
    setState(session, withZones(session, zones, 120));

    await flowCall('plant_field', {
      fieldId: field.id,
      zoneId: 'Z-01',
      cropId: 'corn',
      seedUnits: 33500 * (zones[0]?.acres ?? 50),
      frostOverride: true,
    });
    await flowCall('plant_field', {
      fieldId: field.id,
      zoneId: 'Z-02',
      cropId: 'soybean',
      seedUnits: 140000 * (zones[1]?.acres ?? 50),
      frostOverride: true,
    });
    setState(session, await runAllOrders(session));

    const vra = await flowCall('variable_rate_apply', {
      fieldId: field.id,
      zoneRates: [
        { zoneId: 'Z-01', productId: 'fertilizer-n', ratePerAcre: 150 },
        { zoneId: 'Z-02', productId: 'fertilizer-p2o5', ratePerAcre: 40 },
      ],
    });
    expect(vra.code).toBe('OK');

    await flowCall('get_management_zones', { fieldId: field.id, limit: 25 });

    // Mature both stands (test fast-forward; engine ticks own GDD).
    const planted = session.run.state.fields[0]?.zones as
      | readonly ZoneWithCrop[]
      | undefined;
    if (planted === undefined) throw new Error('zones missing');
    setState(
      session,
      withZones(
        session,
        matureStands(planted, { corn: 460, soybean: 1150 }),
        280,
      ),
    );

    await flowCall('harvest_field', {
      fieldId: field.id,
      zoneId: 'Z-01',
      frostOverride: true,
    });
    await flowCall('harvest_field', {
      fieldId: field.id,
      zoneId: 'Z-02',
      frostOverride: true,
    });
    setState(session, await runAllOrders(session));

    const lots = session.run.state.inventory.filter((lot) =>
      lot.id.startsWith(`L-${field.id}-Z-`),
    );
    expect(lots).toHaveLength(2);
    expect(new Set(lots.map((lot) => lot.id)).size).toBe(2);

    // NAV totals reconcile across split lots (no extra tool call).
    const detailed = detailedNavSync(session.run.state);
    const base = computeNav(session.run.state);
    expect(detailed.total).toBe(base.total);
    expect(detailed.lotLines.length).toBeGreaterThanOrEqual(2);

    for (const lot of lots) {
      const sale = await flowCall('sell_spot', {
        crop: lot.productId,
        qty: 1,
        lotId: lot.id,
      });
      expect(typeof sale.code).toBe('string');
      expect(sale.code).not.toBe('UNKNOWN_ID');
    }
    expect(budget.count).toBeLessThanOrEqual(12);
  });

  test('09 flow via whole-field verbs: fan-out plant → fan-out harvest → sales (≤12 calls)', async () => {
    const run = await createRun({ seed: 'zone-tools-09b' });
    const session = createSession(run);
    const budget = { count: 0 };
    const flowCall = async (name: string, args: unknown) =>
      call(session, budget, name, args);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const { zones } = buildStripField({
      fieldId: field.id,
      fieldAcres: field.acres,
      strips: [{ acres: field.acres / 2 }, { acres: field.acres / 2 }],
    });
    setState(session, withZones(session, zones, 120));

    // Zone verb establishes corn on Z-01 (completed first so the stand is
    // real); whole-field soybean then fans out to plantable Z-02 with a
    // head-lined skip + notice (never refused).
    await flowCall('plant_field', {
      fieldId: field.id,
      zoneId: 'Z-01',
      cropId: 'corn',
      seedUnits: 33500 * (zones[0]?.acres ?? 50),
      frostOverride: true,
    });
    setState(session, await runAllOrders(session));
    await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      operation: 'plant',
    });
    const fanout = await flowCall('plant_field', {
      fieldId: field.id,
      cropId: 'soybean',
      seedUnits: 140000 * (zones[1]?.acres ?? 50),
      frostOverride: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    expect(fanout.code).toBe('OK');
    expect(
      ((fanout.data as { notices?: { code: string }[] }).notices ?? []).some(
        (notice) => notice.code === 'MIXED_FIELD_USE_ZONE_TOOL',
      ),
    ).toBe(true);
    setState(session, await runAllOrders(session));

    const planted = session.run.state.fields[0]?.zones as
      | readonly ZoneWithCrop[]
      | undefined;
    if (planted === undefined) throw new Error('zones missing');
    expect(
      planted.find((planted) => planted.id === 'Z-01')?.cropStand?.cropId,
    ).toBe('corn');
    setState(
      session,
      withZones(
        session,
        matureStands(planted, { corn: 460, soybean: 1150 }),
        200,
      ),
    );

    // Whole-field harvest fans out to both mature zones with a notice.
    await invokeTool(session, 'configure_machine', {
      machineId: 'combine_class7',
      headerId: 'corn_header_8row',
      cropId: 'corn',
    });
    const harvest = await flowCall('harvest_field', {
      fieldId: field.id,
      frostOverride: true,
      machine_id: 'combine_class7',
      operator: 'W-owner',
    });
    expect(harvest.code).toBe('OK');
    setState(session, await runAllOrders(session));

    const lots = session.run.state.inventory.filter((lot) =>
      lot.id.startsWith(`L-${field.id}-Z-`),
    );
    expect(lots).toHaveLength(2);

    for (const lot of lots) {
      const sale = await flowCall('sell_spot', {
        crop: lot.productId,
        qty: 1,
        lotId: lot.id,
      });
      expect(sale.code).not.toBe('UNKNOWN_ID');
    }
    expect(budget.count).toBeLessThanOrEqual(12);
  });
});

// Fixed-seed lane: the four zone read tools are exercised on a zoned field.
describe('zone observability read lane', () => {
  test('detail pages walk to null and alerts/grid status answer', async () => {
    const run = await createRun({ seed: 'zone-observability-lane' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const half = Math.floor(field.acres / 2);
    setState(session, {
      ...session.run.state,
      fields: session.run.state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              zones: [
                { id: 'Z-01', acres: half },
                { id: 'Z-02', acres: candidate.acres - half },
              ] as unknown as NonNullable<typeof candidate.zones>,
            }
          : candidate,
      ),
    });
    const seen = new Set<number>();
    let cursor: number | undefined;
    let pages = 0;
    for (;;) {
      const page = await invokeTool(session, 'get_zone_detail', {
        fieldId: field.id,
        zoneId: 'Z-01',
        ...(cursor === undefined ? {} : { cursor }),
      });
      expect(page.code).toBe('OK');
      const data = page.data as {
        cells: readonly { cellIdx: number }[];
        nextCursor: number | null;
      };
      for (const cell of data.cells) seen.add(cell.cellIdx);
      pages += 1;
      if (data.nextCursor === null || pages > 100) break;
      cursor = data.nextCursor;
    }
    expect(pages).toBeGreaterThan(1);
    expect(seen.size).toBeGreaterThan(0);
    const alerts = await invokeTool(session, 'get_zone_alerts', {});
    expect(alerts.code).toBe('OK');
    const grid = await invokeTool(session, 'get_grid_status', {
      fieldId: field.id,
    });
    expect(grid.code).toBe('OK');
  });
});

describe('zone fan-out empty eligibility and persisted skip notice', () => {
  test('all-fallow whole-field harvest refuses without booking an order', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const { zones } = buildStripField({
      fieldId: field.id,
      fieldAcres: field.acres,
      strips: [{ acres: field.acres / 2 }, { acres: field.acres / 2 }],
    });
    setState(session, {
      ...session.run.state,
      fields: session.run.state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              zones: zones as unknown as NonNullable<
                typeof candidate.zones
              >,
            }
          : candidate,
      ),
    });
    await invokeTool(session, 'configure_machine', {
      machineId: 'combine_class7',
      attachmentId: 'corn_header_8row',
      operation: 'harvest',
    });
    const before = session.run.state.workOrders.length;
    const res = await invokeTool(session, 'harvest_field', {
      fieldId: field.id,
      frostOverride: true,
    });
    expect(res.code).toBe('ZONE_NOT_MATURE');
    const data = res.data as {
      zoneResults?: { zoneId: string; ok: boolean; code?: string }[];
    };
    expect(data.zoneResults?.length).toBe(2);
    expect(data.zoneResults?.every((line) => !line.ok)).toBe(true);
    expect(session.run.state.workOrders.length).toBe(before);
  });

  test('all-occupied whole-field plant refuses without booking an order or consuming seed', async () => {
    const run = await createRun({ seed: 'zone-all-occupied-plant' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const { zones } = buildStripField({
      fieldId: field.id,
      fieldAcres: field.acres,
      strips: [{ acres: field.acres / 2 }, { acres: field.acres / 2 }],
    });
    const planted = zones.reduce(
      (current, zone) =>
        plantZone(current, {
          fieldId: field.id,
          zoneId: zone.id,
          cropId: 'corn',
          day: 120,
          yearIndex: 0,
          zoneAcres: zone.acres,
          soilTempC: 20,
          catalogMaxYield: 220,
        }),
      zones,
    );
    const base = withZones(session, planted, 120);
    const seedUnits = 33_500 * field.acres * 2;
    setState(session, {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-TEST-SEED-CORN',
          productId: 'seed-corn',
          quantity: seedUnits,
          unit: 'seeds',
          valueCents: seedUnits,
        },
      ],
    });
    await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      operation: 'plant',
    });
    const before = session.run.state.workOrders.length;
    const res = await invokeTool(session, 'plant_field', {
      fieldId: field.id,
      cropId: 'corn',
      seedUnits: 33_500 * field.acres,
      frostOverride: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    expect(res.code).toBe('FIELD_OCCUPIED');
    const data = res.data as {
      zoneResults?: { zoneId: string; ok: boolean; code?: string }[];
    };
    expect(data.zoneResults?.length).toBe(2);
    expect(
      data.zoneResults?.every(
        (line) => !line.ok && line.code === 'ZONE_OCCUPIED',
      ),
    ).toBe(true);
    expect(session.run.state.workOrders.length).toBe(before);
    const seedLot = session.run.state.inventory.find(
      (lot) => lot.id === 'L-TEST-SEED-CORN',
    );
    expect(seedLot?.quantity).toBe(seedUnits);
  });

  test('mixed-field whole-field plant persists MIXED_FIELD_USE_ZONE_TOOL to get_notices', async () => {
    const run = await createRun({ seed: 'zone-mixed-notice-persisted' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const { zones } = buildStripField({
      fieldId: field.id,
      fieldAcres: field.acres,
      strips: [{ acres: field.acres / 2 }, { acres: field.acres / 2 }],
    });
    const planted = plantZone(zones, {
      fieldId: field.id,
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 120,
      yearIndex: 0,
      zoneAcres: zones[0]?.acres ?? 50,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    const base = withZones(session, planted, 120);
    const seedUnits = 140000 * zones[1]!.acres;
    setState(session, {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-TEST-SEED-SOY',
          productId: 'seed-soybean',
          quantity: seedUnits,
          unit: 'seeds',
          valueCents: seedUnits,
        },
      ],
    });
    await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      operation: 'plant',
    });
    const res = await invokeTool(session, 'plant_field', {
      fieldId: field.id,
      cropId: 'soybean',
      seedUnits,
      frostOverride: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    expect(res.code).toBe('OK');
    const persisted = session.run.state.notices.find(
      (notice) => notice.code === 'MIXED_FIELD_USE_ZONE_TOOL',
    );
    expect(persisted).toBeDefined();
    expect(persisted?.message).toContain('Z-01');
    expect(persisted?.enablingTool).toBe('get_zone_detail');
    const notices = await invokeTool(session, 'get_notices', {});
    expect(notices.code).toBe('OK');
    expect(JSON.stringify(notices.data)).toContain('MIXED_FIELD_USE_ZONE_TOOL');
  });

  test('per-zone reads expose standStatus, planting day and GDD progress', async () => {
    const run = await createRun({ seed: 'zone-obs-stand-readout' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const { zones } = buildStripField({
      fieldId: field.id,
      fieldAcres: field.acres,
      strips: [{ acres: field.acres / 2 }, { acres: field.acres / 2 }],
    });
    const planted = plantZone(zones, {
      fieldId: field.id,
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 120,
      yearIndex: 0,
      zoneAcres: zones[0]?.acres ?? 50,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    setState(session, withZones(session, planted, 120));
    const status = await invokeTool(session, 'get_field_status', {
      fieldId: field.id,
      include_zones: true,
    });
    expect(status.code).toBe('OK');
    const statusZones =
      (status.data as { fields?: { zones?: Record<string, unknown>[] }[] })
        .fields?.[0]?.zones ?? [];
    const z01 = statusZones.find((zone) => zone.zoneId === 'Z-01');
    expect(z01?.['standStatus']).toBe('active');
    expect(z01?.['plantingDay']).toBe(120);
    expect(z01?.['plantingYear']).toBe(0);
    expect(typeof z01?.['gddAccrued']).toBe('number');
    expect(typeof z01?.['gddTarget']).toBe('number');
    const detail = await invokeTool(session, 'get_zone_detail', {
      fieldId: field.id,
      zoneId: 'Z-01',
    });
    expect(detail.code).toBe('OK');
    const detailData = detail.data as Record<string, unknown>;
    expect(detailData['standStatus']).toBe('active');
    expect(detailData['plantingDay']).toBe(120);
    expect(detailData['plantingYear']).toBe(0);
    expect(typeof detailData['gddAccrued']).toBe('number');
    expect(typeof detailData['gddTarget']).toBe('number');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(INTER_ZONE_SPILLOVER_CAP).not.toBeAny();
expectTypeOf(activateWorkOrder).not.toBeAny();
expectTypeOf(applySpilloverProducer).not.toBeAny();
expectTypeOf(applyTraitChemistryKill).not.toBeAny();
expectTypeOf(applyZonePhi).not.toBeAny();
expectTypeOf(assertStateInvariants).not.toBeAny();
expectTypeOf(buildStripField).not.toBeAny();
expectTypeOf(checkTraitChemistryGate).not.toBeAny();
expectTypeOf(computeNav).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSchedulerSystem).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(detailedNavSync).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(isZoneMature).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(plantZone).not.toBeAny();
expectTypeOf(reserveWorkOrder).not.toBeAny();
expectTypeOf(runTick).not.toBeAny();
