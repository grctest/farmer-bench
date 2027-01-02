/** Labour depth, verification and apiary completion: no-shows, late arrivals, task verification and hive work. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  bloomBonusForField,
  buyerChannelGate,
  FORAGE_DEARTH_FLOOR,
} from '../../../src/farmbench/engine/apiary-quality.ts';
import { createApiarySystem } from '../../../src/farmbench/engine/bees.ts';
import {
  certificationPremiumPct,
  resolveCertificationSale,
} from '../../../src/farmbench/engine/certifications.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { recordViolation } from '../../../src/farmbench/engine/compliance.ts';
import { resolveNightEmergency } from '../../../src/farmbench/engine/labour-management.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  SPECIALTY_TASK_REQUIREMENTS,
  upsertWorkerSeam,
} from '../../../src/farmbench/engine/task-assignments.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import { manageBees } from '../../../src/farmbench/tools/livestock/registry-livestock-bees.ts';
import { certificationToolEntries } from '../../../src/farmbench/tools/registry/certification.ts';
import { fieldWorkToolEntries } from '../../../src/farmbench/tools/registry/field-work.ts';
import { laborToolEntries } from '../../../src/farmbench/tools/registry/labor.ts';
import { schedulerToolEntries } from '../../../src/farmbench/tools/registry/scheduler.ts';
import { workforceToolEntries } from '../../../src/farmbench/tools/registry/workforce.ts';

const catalog = await loadCatalogBundle();

const SEED = 'chunk-f-labour-bees';

/** Base state. */
function baseState(): FarmState {
  const base = buildStartingState(catalog);
  // Night stock chores require installed working lights.
  return {
    ...base,
    extendedSystems: {
      ...base.extendedSystems,
      security: {
        controls: [
          {
            id: 'SEC-yard-lighting',
            siteId: 'yard',
            controlId: 'lighting',
            installedYearIndex: base.clock.yearIndex,
            installedDay: base.clock.day,
            conditionPct: 100,
          },
        ],
        alarms: [],
      },
    },
  };
}

/** Invoke labor. */
function invokeLabor(
  state: FarmState,
  name: string,
  args: unknown,
  seed?: string,
) {
  const entry = laborToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (!entry) throw new Error(`missing labor tool ${name}`);
  return entry.tool.invoke(state, args, {
    catalog,
    ...(seed === undefined ? {} : { seed }),
  });
}

/** Invoke scheduler. */
function invokeScheduler(state: FarmState, name: string, args: unknown) {
  const entry = schedulerToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (!entry) throw new Error(`missing scheduler tool ${name}`);
  return entry.tool.invoke(state, args, { catalog });
}

/** Invoke cert. */
function invokeCert(state: FarmState, name: string, args: unknown) {
  const entry = certificationToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (!entry) throw new Error(`missing certification tool ${name}`);
  return entry.tool.invoke(state, args, { catalog });
}

/** A deterministic hand: no-show probability zero, late arrivals possible. */
function hireSteady(
  state: FarmState,
  workerId: string,
  skill: number,
): FarmState {
  const hired = invokeLabor(state, 'hire_worker', {
    workerId,
    role: 'field',
    skill,
    hourlyWageCents: 2000,
    shiftHours: 8,
  });
  expect(hired.code).toBe('OK');
  // The hire contract caps reliability at the seeded weekly pool; these task
  // tests need a deterministic steady hand, so stamp the seam directly.
  return upsertWorkerSeam(hired.state, {
    workerId,
    reliabilityScore: 0.95,
    noShowProb: 0.05,
  });
}

/** Grants the earned specialty a gated chore checks. */
function withSpecialty(
  state: FarmState,
  workerId: string,
  specialty: string,
): FarmState {
  const entry = workforceToolEntries.find(
    (candidate) => candidate.tool.name === 'manage_workforce',
  );
  if (!entry) throw new Error('missing workforce tool');
  const result = entry.tool.invoke(state, {
    action: 'specialty',
    workerId,
    specialty,
  });
  expect(result.code).toBe('OK');
  return result.state;
}

/** Establish. */
function establish(state: FarmState, count: number): FarmState {
  let next = state;
  for (let hiveIndex = 0; hiveIndex < count; hiveIndex += 1) {
    const result = manageBees(next, { action: 'establish' }, { catalog });
    expect(result.code).toBe('OK');
    next = result.state;
  }
  return next;
}

/** With honey. */
function withHoney(state: FarmState, honeyKg: number): FarmState {
  return {
    ...state,
    apiary: state.apiary.map((entry) => ({
      ...entry,
      colony: { ...entry.colony, honeyKg },
    })),
  };
}

/** Tick apiary. */
function tickApiary(state: FarmState, seed = SEED): FarmState {
  const system = createApiarySystem(catalog.apiary);
  return system.run(state, {
    completedClock: { ...state.clock, phase: 'night' as const },
    seed,
  }) as FarmState;
}

/** A completed prior order carrying the given effect data. */
let priorSeq = 0;
function priorOrder(
  state: FarmState,
  operation: WorkOrderState['operation'],
  effectData: WorkOrderState['effectData'],
): WorkOrderState {
  const field = state.fields[0];
  if (!field) throw new Error('no starting field');
  priorSeq += 1;
  return {
    id: `WO-PRIOR-${operation}-${priorSeq}`,
    operation,
    fieldId: field.id,
    acres: Math.min(10, field.acres),
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 1,
    remainingDistanceKm: 0,
    areaRateAcH: 10,
    startedTick: 0,
    lastProgressTick: 0,
    lastProgressHours: 1,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    ...(effectData === undefined ? {} : { effectData }),
  };
}

/** Supplies the persisted ration readings a feed audit reads. */
function withFeedAudit(state: FarmState, fedComponents: number): FarmState {
  const herd = state.livestock[0];
  if (herd === undefined) throw new Error('no starting herd');
  const components = Array.from({ length: 5 }, (_, index) => `feed-${index}`);
  return {
    ...state,
    rationSpecs: [{ rationId: 'R-AUDIT', components }],
    livestock: state.livestock.map((entry) =>
      entry.id === herd.id
        ? {
            ...entry,
            feedLot: {
              rationId: 'R-AUDIT',
              components: components.slice(0, fedComponents),
            },
          }
        : entry,
    ),
  };
}

/** Verify args. */
function verifyArgs(
  state: FarmState,
  workerId: string,
  priorId: string,
  checkKind: string,
  extra: Record<string, unknown> = {},
) {
  const machine = state.machinery.machines[0];
  if (!machine) throw new Error('no starting machine');
  return {
    workOrderId: priorId,
    checkKind,
    machineId: machine.machineId,
    operatorId: workerId,
    ...extra,
  };
}

// @lat: [[unit-engine#Engine unit tests#task kinds bind real work]]
describe('task kinds bind real work', () => {
  test('every one-off chore binds hours, pay, fatigue and an audit ticket', () => {
    let state = hireSteady(baseState(), 'W-T1', 1.5);
    const kinds = [
      'night_check',
      'lambing_watch',
      'scouting_transect',
      'water_round',
      'water_rounds',
      'records_filing',
      'parts_run',
      'forage_cut_check',
      'feeding_assist',
      'spray_guard',
      'harvest_support',
      'fence_patrol',
      'ditch_mowing',
      'lane_culvert_check',
    ];
    for (const kind of kinds) {
      const specialty =
        SPECIALTY_TASK_REQUIREMENTS[
          kind as keyof typeof SPECIALTY_TASK_REQUIREMENTS
        ];
      if (specialty !== undefined) {
        state = withSpecialty(state, 'W-T1', specialty);
      }
      const before = state.labour?.workers.find(
        (worker) => worker.id === 'W-T1',
      );
      const assigned = invokeLabor(state, 'assign_task', {
        kind,
        workerId: 'W-T1',
        instructionText: `Do the ${kind.replace(/_/g, ' ')} round on F-001 and report numbers back.`,
        targetId:
          kind === 'feeding_assist' || kind === 'forage_cut_check'
            ? (state.livestock[0]?.id ?? 'F-001')
            : 'F-001',
        stopRule: 'Stop and call the owner if anything looks wrong.',
      });
      expect(assigned.code).toBe('OK');
      state = assigned.state;
      const data = assigned.data as {
        effectiveHours: number;
        payCents: number;
        auditId: string;
        taskId: string;
        attendance?: string;
      };
      expect(data.effectiveHours).toBeGreaterThan(0);
      expect(data.payCents).toBeGreaterThan(0);
      const after = state.labour?.workers.find(
        (worker) => worker.id === 'W-T1',
      );
      const overtime = Math.max(0, data.effectiveHours - 8);
      expect(after?.fatigue ?? 0).toBe(
        (before?.fatigue ?? 0) +
          5 * overtime +
          (data.attendance === 'late' ? 1 : 0),
      );
      expect(after?.payAccruedCents ?? 0).toBeGreaterThan(
        before?.payAccruedCents ?? 0,
      );
      expect(
        state.taskAssignments?.some((task) => task.id === data.taskId),
      ).toBe(true);
      expect(
        state.instructionAudits?.some((audit) => audit.id === data.auditId),
      ).toBe(true);
    }
  });

  test('vague instructions cost the documented 1.5x hours', () => {
    const state = hireSteady(baseState(), 'W-T2', 1.5);
    const vague = invokeLabor(state, 'assign_task', {
      kind: 'fence_patrol',
      workerId: 'W-T2',
      instructionText:
        'Walk the fence line on F-001 and report every break you find today.',
      targetId: 'F-001',
    });
    expect(vague.code).toBe('OK');
    expect(
      (vague.data as { instructionQuality: string }).instructionQuality,
    ).toBe('specific');
    const short = invokeLabor(state, 'assign_task', {
      kind: 'fence_patrol',
      workerId: 'W-T2',
      instructionText: 'Check fences.',
      targetId: 'F-001',
    });
    expect(short.code).toBe('OK');
    const shortData = short.data as {
      instructionQuality: string;
      requestedHours: number;
      effectiveHours: number;
    };
    expect(shortData.instructionQuality).toBe('vague');
    expect(shortData.effectiveHours).toBeGreaterThanOrEqual(
      shortData.requestedHours * 1.5 - 1e-9,
    );
  });

  test('unsupervised night stock work fails closed without an escalation number', () => {
    const specialized = withSpecialty(
      hireSteady(baseState(), 'W-T3', 0.5),
      'W-T3',
      'stockperson',
    );
    // Night stock work needs installed working lights to be bound.
    const state: FarmState = {
      ...specialized,
      extendedSystems: {
        ...specialized.extendedSystems,
        security: {
          controls: [
            {
              id: 'SEC-yard-lighting',
              siteId: 'yard',
              controlId: 'lighting',
              installedYearIndex: specialized.clock.yearIndex,
              installedDay: specialized.clock.day,
              conditionPct: 100,
            },
          ],
          alarms: [],
        },
      },
    };
    const refused = invokeLabor(state, 'assign_task', {
      kind: 'night_check',
      workerId: 'W-T3',
      instructionText:
        'Night check on herd H-001 overnight and report every head by count.',
      targetId: 'H-001',
      stopRule: 'Call the owner on any missing or down animal.',
    });
    expect(refused.code).toBe('NEEDS_SUPERVISION');
    const briefed = invokeLabor(state, 'assign_task', {
      kind: 'night_check',
      workerId: 'W-T3',
      instructionText:
        'Night check on herd H-001 overnight and report every head by count.',
      targetId: 'H-001',
      stopRule: 'Call the owner on any missing or down animal.',
      escalationContact: 'owner-555-0100',
    });
    expect(briefed.code).toBe('OK');
  });
});

// @lat: [[unit-engine#Engine unit tests#tick-level reserve and night emergencies]]
describe('tick-level reserve and night emergencies', () => {
  test('a funded reserve covers a night calving at overtime cost', () => {
    let state = hireSteady(baseState(), 'W-RES', 0.6);
    const reserved = invokeLabor(state, 'set_labour_reserve', {
      onCallHead: 1,
      bondCents: 20000,
    });
    expect(reserved.code).toBe('OK');
    state = reserved.state;
    const cashBefore = state.finance.cashCents;
    const headBefore = state.livestock.find(
      (herd) => herd.id === 'H-001',
    )?.head;
    const resolved = invokeLabor(state, 'resolve_night_emergency', {
      kind: 'night_calving',
      herdId: 'H-001',
    });
    expect(resolved.code).toBe('OK');
    const data = resolved.data as { covered: boolean; costCents: number };
    expect(data.covered).toBe(true);
    expect(data.costCents).toBe(3 * 2000 * 1.5);
    expect(resolved.state.finance.cashCents).toBe(cashBefore - data.costCents);
    expect(
      resolved.state.livestock.find((herd) => herd.id === 'H-001')?.head,
    ).toBe(headBefore);
  });

  test('without reserve coverage a night calving costs stock', () => {
    const state = baseState();
    const headBefore =
      state.livestock.find((herd) => herd.id === 'H-001')?.head ?? 0;
    const resolved = invokeLabor(state, 'resolve_night_emergency', {
      kind: 'night_calving',
      herdId: 'H-001',
    });
    expect(resolved.code).toBe('NIGHT_EMERGENCY_LOSS');
    expect(
      resolved.state.livestock.find((herd) => herd.id === 'H-001')?.head,
    ).toBe(headBefore - 1);
    expect(
      resolved.state.notices.some(
        (notice) => notice.code === 'NIGHT_EMERGENCY_LOSS',
      ),
    ).toBe(true);
  });

  test('an uncovered cooler failure dumps the milk; a covered one does not', () => {
    const dairy = {
      id: 'H-D',
      speciesId: 'dairy_cow',
      head: 5,
      valueCents: 500000,
      feedReserveKg: 0,
      feedReserveValueCents: 0,
      waterReserveL: 0,
      healthPct: 100,
      productUnits: 50,
      manureKg: 0,
    };
    const base = baseState();
    const coolerEvent = {
      id: 'EV-TEST-COOLER',
      eventId: 'cooler_failure',
      name: 'Bulk tank cooler failure',
      day: base.clock.day,
      yearIndex: base.clock.yearIndex,
      phase: 'morning' as const,
      startTick: base.clock.ticks,
      expiresAtTick: base.clock.ticks + 16,
      severity: 'medium' as const,
      affectedSystems: ['livestock'],
    };
    const uncovered = invokeLabor(
      { ...base, livestock: [dairy], events: [...base.events, coolerEvent] },
      'resolve_night_emergency',
      { kind: 'cooler_failure' },
    );
    expect(uncovered.code).toBe('NIGHT_EMERGENCY_LOSS');
    expect(
      uncovered.state.livestock.find((herd) => herd.id === 'H-D')?.productUnits,
    ).toBe(0);
    let coveredState = invokeLabor(
      hireSteady(baseState(), 'W-COOL', 0.6),
      'set_labour_reserve',
      {
        onCallHead: 1,
        bondCents: 20000,
      },
    ).state;
    coveredState = {
      ...coveredState,
      livestock: [{ ...dairy }],
      events: [...coveredState.events, coolerEvent],
    };
    const covered = invokeLabor(coveredState, 'resolve_night_emergency', {
      kind: 'cooler_failure',
    });
    expect(covered.code).toBe('OK');
    expect(
      covered.state.livestock.find((herd) => herd.id === 'H-D')?.productUnits,
    ).toBe(50);
  });

  test('an uncovered burst pipe pays the repair bill in the morning', () => {
    const state = baseState();
    const cashBefore = state.finance.cashCents;
    const resolved = invokeLabor(state, 'resolve_night_emergency', {
      kind: 'burst_pipe',
    });
    expect(resolved.code).toBe('NIGHT_EMERGENCY_LOSS');
    expect((resolved.data as { repairBillCents: number }).repairBillCents).toBe(
      65000,
    );
    expect(resolved.state.finance.cashCents).toBe(cashBefore - 65000);
  });

  test('the pure reserve engine prices overtime and defaults the losses', () => {
    const covered = resolveNightEmergency({
      kind: 'night_calving',
      hoursNeeded: 3,
      wageCentsPerHour: 2000,
      onCallHead: 1,
      bondCents: 20000,
    });
    expect(covered.covered).toBe(true);
    expect(covered.costCents).toBe(9000);
    const uncovered = resolveNightEmergency({
      kind: 'night_calving',
      hoursNeeded: 3,
      wageCentsPerHour: 2000,
    });
    expect(uncovered.covered).toBe(false);
    expect(uncovered.stockLostHead).toBe(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#verify observations carry downstream effects]]
describe('verify observations carry downstream effects', () => {
  test('stand_count issues propose a reseed against the originating planting', () => {
    let state = hireSteady(baseState(), 'W-V1', 1.5);
    const prior = priorOrder(state, 'plant', {
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 10,
      seedUnit: 'unit',
      populationFactor: 1,
    });
    state = { ...state, workOrders: [...state.workOrders, prior] };
    const checked = invokeScheduler(
      state,
      'verify_field',
      verifyArgs(state, 'W-V1', prior.id, 'stand_count'),
    );
    expect(checked.code).toBe('OK');
    const data = checked.data as {
      finding: string;
      reasons: string[];
      followUpOrderId?: string;
      downstreamCode: string;
    };
    expect(data.finding).toBe('ISSUE_FOUND');
    expect(data.reasons).toContain('no_stand_target');
    expect(data.downstreamCode).toBe('VERIFY_RESEED');
    expect(data.followUpOrderId).toBeDefined();
    const replant = checked.state.workOrders.find(
      (order) => order.id === data.followUpOrderId,
    );
    expect(replant?.operation).toBe('plant');
    expect(replant?.effectData).toMatchObject({
      kind: 'plant_crop',
      cropId: 'corn',
      replant: true,
    });
    expect(
      checked.state.notices.some((notice) => notice.code === 'VERIFY_RESEED'),
    ).toBe(true);
  });

  test('stand_count passes on a fully specified planting with no follow-up', () => {
    let state = hireSteady(baseState(), 'W-V2', 1.5);
    const prior = priorOrder(state, 'plant', {
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 10,
      seedUnit: 'unit',
      populationFactor: 1,
      planterDepthIn: 2,
      targetPopulationPerAcre: 32000,
      seedPlateId: 'corn-plate-1',
      tenderCleanoutVerified: true,
    });
    state = { ...state, workOrders: [...state.workOrders, prior] };
    const checked = invokeScheduler(
      state,
      'verify_field',
      verifyArgs(state, 'W-V2', prior.id, 'stand_count'),
    );
    const data = checked.data as {
      finding: string;
      followUpOrderId?: string;
      downstreamCode: string;
    };
    expect(data.finding).toBe('PASS');
    expect(data.downstreamCode).toBe('VERIFY_PASS');
    expect(data.followUpOrderId).toBeUndefined();
  });

  test('spray_card issues file a drift record on the complaint path', () => {
    let state = hireSteady(baseState(), 'W-V3', 1.5);
    if ((state.neighbours ?? []).length === 0) {
      state = {
        ...state,
        neighbours: [
          {
            id: 'N-BK',
            name: 'Beekeeper',
            kind: 'beekeeper',
            acres: 10,
            distanceKm: 1,
            bearing: 'north',
            sensitiveCrop: false,
            waterBody: false,
            standing: 60,
            complaints: 0,
          },
        ],
      };
    }
    const complaintsBefore = (state.neighbours ?? []).reduce(
      (total, neighbour) => total + neighbour.complaints,
      0,
    );
    const prior = priorOrder(state, 'spray', {
      kind: 'spray_field',
      productId: 'herb-x',
      rateLPerAcre: 1,
      pressurePsi: 200,
    });
    state = { ...state, workOrders: [...state.workOrders, prior] };
    const checked = invokeScheduler(
      state,
      'verify_field',
      verifyArgs(state, 'W-V3', prior.id, 'spray_card'),
    );
    const data = checked.data as { finding: string; downstreamCode: string };
    expect(data.finding).toBe('ISSUE_FOUND');
    expect(data.downstreamCode).toBe('SPRAY_DRIFT_RECORD');
    const complaintsAfter = (checked.state.neighbours ?? []).reduce(
      (total, neighbour) => total + neighbour.complaints,
      0,
    );
    expect(complaintsAfter).toBe(complaintsBefore + 1);
    expect(
      checked.state.notices.some(
        (notice) => notice.code === 'SPRAY_DRIFT_RECORD',
      ),
    ).toBe(true);
  });

  test('feed_audit issues order the ration correction at a priced cost', () => {
    let state = withFeedAudit(hireSteady(baseState(), 'W-V4', 1.5), 2);
    const prior = priorOrder(state, 'plant', {
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 10,
      seedUnit: 'unit',
      populationFactor: 1,
    });
    state = { ...state, workOrders: [...state.workOrders, prior] };
    const cashBefore = state.finance.cashCents;
    const checked = invokeScheduler(
      state,
      'verify_field',
      verifyArgs(state, 'W-V4', prior.id, 'feed_audit', {
        rationComponentsFed: 2,
        rationComponentsExpected: 5,
      }),
    );
    const data = checked.data as {
      finding: string;
      reasons: string[];
      downstreamCode: string;
      extraCostCents: number;
    };
    expect(data.finding).toBe('ISSUE_FOUND');
    expect(data.reasons).toContain('incomplete_ration');
    expect(data.downstreamCode).toBe('FEED_RATION_CORRECTION');
    expect(data.extraCostCents).toBe(1500);
    expect(checked.state.finance.cashCents).toBe(cashBefore - 1500);
    const complete = withFeedAudit(state, 5);
    const passed = invokeScheduler(
      complete,
      'verify_field',
      verifyArgs(complete, 'W-V4', prior.id, 'feed_audit', {
        rationComponentsFed: 5,
        rationComponentsExpected: 5,
      }),
    );
    expect((passed.data as { finding: string }).finding).toBe('PASS');
  });

  test('bin_probe issues dock spoiled grain and pass leaves the lot whole', () => {
    let state = hireSteady(baseState(), 'W-V5', 1.5);
    state = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-CORN',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 10000,
          moisturePct: 18,
        },
      ],
    };
    const prior = priorOrder(state, 'harvest', {
      kind: 'harvest_crop',
      cropId: 'corn',
    });
    state = { ...state, workOrders: [...state.workOrders, prior] };
    const checked = invokeScheduler(
      state,
      'verify_field',
      verifyArgs(state, 'W-V5', prior.id, 'bin_probe', {
        grainMoisturePct: 18,
      }),
    );
    const data = checked.data as {
      finding: string;
      downstreamCode: string;
      spoilageDockedCents: number;
    };
    expect(data.finding).toBe('ISSUE_FOUND');
    expect(data.downstreamCode).toBe('BIN_SPOILAGE_RESPONSE');
    expect(data.spoilageDockedCents).toBe(500);
    expect(
      checked.state.inventory.find((lot) => lot.id === 'L-CORN')?.valueCents,
    ).toBe(9500);
    const dry = {
      ...state,
      inventory: state.inventory.map((lot) =>
        lot.id === 'L-CORN' ? { ...lot, moisturePct: 12 } : lot,
      ),
    };
    const passed = invokeScheduler(
      dry,
      'verify_field',
      verifyArgs(dry, 'W-V5', prior.id, 'bin_probe', {
        grainMoisturePct: 12,
      }),
    );
    // Missing combine settings still flag the sample even when grain is dry.
    expect((passed.data as { finding: string }).finding).toBe('ISSUE_FOUND');
    const setPrior = priorOrder(state, 'harvest', {
      kind: 'harvest_crop',
      cropId: 'corn',
      cylinderConcaveMm: 10,
      fanRpm: 800,
      groundSpeedKph: 6,
    });
    const withSettings = {
      ...dry,
      workOrders: [...dry.workOrders, setPrior],
    };
    const clean = invokeScheduler(
      withSettings,
      'verify_field',
      verifyArgs(withSettings, 'W-V5', setPrior.id, 'bin_probe', {
        grainMoisturePct: 12,
      }),
    );
    expect((clean.data as { finding: string }).finding).toBe('PASS');
  });

  test('calibration issues book the uniformity fix; current kit passes', () => {
    let state = hireSteady(baseState(), 'W-V6', 1.5);
    const machine = state.machinery.machines[0];
    if (!machine) throw new Error('no starting machine');
    state = {
      ...state,
      machinery: {
        machines: [
          { ...machine, condition: 30 },
          ...state.machinery.machines.slice(1),
        ],
      },
    };
    const prior = priorOrder(state, 'plant', {
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 10,
      seedUnit: 'unit',
      populationFactor: 1,
    });
    state = { ...state, workOrders: [...state.workOrders, prior] };
    const cashBefore = state.finance.cashCents;
    const checked = invokeScheduler(
      state,
      'verify_field',
      verifyArgs(state, 'W-V6', prior.id, 'calibration_check'),
    );
    const data = checked.data as {
      finding: string;
      downstreamCode: string;
      extraCostCents: number;
    };
    expect(data.finding).toBe('ISSUE_FOUND');
    expect(data.downstreamCode).toBe('CALIBRATION_FIX');
    expect(data.extraCostCents).toBe(5000);
    expect(checked.state.finance.cashCents).toBe(cashBefore - 5000);
    const fresh = hireSteady(baseState(), 'W-V7', 1.5);
    const freshPrior = priorOrder(fresh, 'plant', {
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 10,
      seedUnit: 'unit',
      populationFactor: 1,
    });
    const withPrior = {
      ...fresh,
      workOrders: [...fresh.workOrders, freshPrior],
    };
    const passed = invokeScheduler(
      withPrior,
      'verify_field',
      verifyArgs(withPrior, 'W-V7', freshPrior.id, 'calibration_check'),
    );
    expect((passed.data as { finding: string }).finding).toBe('PASS');
  });

  test('every verify observation persists a linked verify record', () => {
    let state = hireSteady(baseState(), 'W-V8', 1.5);
    const prior = priorOrder(state, 'plant', {
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 10,
      seedUnit: 'unit',
      populationFactor: 1,
      planterDepthIn: 2,
      targetPopulationPerAcre: 32000,
      seedPlateId: 'corn-plate-1',
      tenderCleanoutVerified: true,
    });
    state = { ...state, workOrders: [...state.workOrders, prior] };
    const checked = invokeScheduler(
      state,
      'verify_field',
      verifyArgs(state, 'W-V8', prior.id, 'stand_count'),
    );
    const data = checked.data as { orderId: string; priorOrderId: string };
    const record = checked.state.workOrders.find(
      (order) => order.id === data.orderId,
    );
    expect(record?.operation).toBe('verify_field');
    expect(record?.status).toBe('complete');
    expect(record?.effectData).toMatchObject({
      kind: 'verify_field',
      checkKind: 'stand_count',
    });
    expect(data.priorOrderId).toBe(prior.id);
  });
});

// @lat: [[unit-engine#Engine unit tests#audit linkage and the certification premium]]
describe('audit linkage and the certification premium', () => {
  /** Enrolled. */
  function enrolled(): { state: FarmState; applicationId: string } {
    const state = baseState();
    const applied = invokeCert(state, 'apply_certification', {
      certification: 'local_csa',
      acres: 1,
    });
    expect(applied.code).toBe('OK');
    const applicationId = (applied.data as { applicationId: string })
      .applicationId;
    return { state: applied.state, applicationId };
  }

  test('records filing feeds the audit packet', () => {
    const { state, applicationId } = enrolled();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const day5 = clockAtTick((5 - 1) * 4);
    const worked: FarmState = {
      ...state,
      clock: day5,
      workOrders: [
        ...state.workOrders,
        {
          ...state.workOrders[0],
          id: 'WO-CERT-EVIDENCE',
          fieldId: field.id,
          status: 'complete',
          dueDay: 1,
          dueYearIndex: 0,
          progressPct: 100,
          lastProgressTick: 1,
        },
      ],
    };
    let filed = hireSteady(worked, 'W-A1', 1.0);
    const assigned = invokeLabor(filed, 'assign_task', {
      kind: 'records_filing',
      workerId: 'W-A1',
      instructionText:
        'File the input receipts and spray logs in the office binder for the audit.',
      targetId: applicationId,
      fieldId: field.id,
      recordKind: 'spray',
      recordDay: 1,
    });
    expect(assigned.code).toBe('OK');
    expect(
      (assigned.data as { filedApplicationId?: string }).filedApplicationId,
    ).toBe(applicationId);
    filed = assigned.state;
    const packet = invokeLabor(filed, 'compile_audit_packet', {
      enforceInspection: false,
    });
    const data = packet.data as {
      ready: boolean;
      entries: { applicationId: string; recordCount: number }[];
    };
    expect(
      data.entries.find((entry) => entry.applicationId === applicationId)
        ?.recordCount,
    ).toBe(1);
  });

  test('an evidence-free records filing leaves the record counter unchanged', () => {
    const { state, applicationId } = enrolled();
    let filed = hireSteady(state, 'W-A1', 1.0);
    const assigned = invokeLabor(filed, 'assign_task', {
      kind: 'records_filing',
      workerId: 'W-A1',
      instructionText: 'File the receipts.',
      targetId: applicationId,
    });
    expect(assigned.code).toBe('OK');
    expect(
      (assigned.data as { filedApplicationId?: string }).filedApplicationId,
    ).toBeUndefined();
    expect(
      (assigned.data as { certificationRecordBlocked?: string })
        .certificationRecordBlocked,
    ).toContain('dated evidence');
    filed = assigned.state;
    const application =
      filed.extendedSystems?.certifications?.applications.find(
        (candidate) => candidate.id === applicationId,
      );
    expect(application?.recordCount).toBe(0);
    expect(application?.records ?? []).toHaveLength(0);
  });

  test('a filed farm keeps its premium; an unfiled farm loses it at inspection', () => {
    const definitions = catalog.certifications.certifications;
    const filedSetup = enrolled();
    const field = filedSetup.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const day5 = clockAtTick((5 - 1) * 4);
    const worked: FarmState = {
      ...filedSetup.state,
      clock: day5,
      workOrders: [
        ...filedSetup.state.workOrders,
        {
          ...filedSetup.state.workOrders[0],
          id: 'WO-CERT-FILED',
          fieldId: field.id,
          status: 'complete',
          dueDay: 1,
          dueYearIndex: 0,
          progressPct: 100,
          lastProgressTick: 1,
        },
      ],
    };
    let filed = hireSteady(worked, 'W-A2', 1.0);
    const recorded = invokeCert(filed, 'log_certification_record', {
      applicationId: filedSetup.applicationId,
      fieldId: field.id,
      kind: 'spray',
      day: 1,
      yearIndex: 0,
    });
    expect(recorded.code).toBe('OK');
    filed = recorded.state;
    const passed = invokeLabor(filed, 'compile_audit_packet', {});
    expect(passed.code).toBe('OK');
    expect(
      (
        passed.data as {
          passedApplicationIds: string[];
          suspendedApplicationIds: string[];
        }
      ).passedApplicationIds,
    ).toContain(filedSetup.applicationId);
    expect(
      certificationPremiumPct(
        passed.state.extendedSystems?.certifications,
        definitions,
        'corn',
        passed.state.clock,
        { outletCertification: 'local_csa' },
      ),
    ).toBeGreaterThan(0);

    const unfiledSetup = enrolled();
    const failed = invokeLabor(
      { ...unfiledSetup.state, clock: day5 },
      'compile_audit_packet',
      {},
      'audit-11',
    );
    expect(failed.code).toBe('AUDIT_FAILED');
    expect(
      (
        failed.data as {
          passedApplicationIds: string[];
          suspendedApplicationIds: string[];
        }
      ).suspendedApplicationIds,
    ).toContain(unfiledSetup.applicationId);
    expect(
      certificationPremiumPct(
        failed.state.extendedSystems?.certifications,
        definitions,
        'corn',
        failed.state.clock,
      ),
    ).toBe(0);
    // The seeded sale audit prices the same fraud on the existing path.
    const sale = resolveCertificationSale({
      state: failed.state,
      definitions,
      cropId: 'corn',
      seed: SEED,
      clock: failed.state.clock,
      recordViolation,
    });
    expect(sale.premiumPct).toBe(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#hive moves carry shape and unplanned moves stress colonies]]
describe('hive moves carry shape and unplanned moves stress colonies', () => {
  test('a briefed plan names distance, night timing, forage and contract', () => {
    const state = establish(baseState(), 1);
    const colonyId = state.apiary[0]?.colony.id;
    if (!colonyId) throw new Error('no colony established');
    const fieldId = state.fields[0]?.id;
    if (!fieldId) throw new Error('no field');
    const planned = manageBees(
      state,
      {
        action: 'plan_move',
        colonyId,
        distanceKm: 5,
        nightMove: true,
        fieldId,
      },
      { catalog },
    );
    expect(planned.code).toBe('OK');
    expect(planned.state.hiveMovePlans?.[0]).toMatchObject({
      colonyId,
      distanceKm: 5,
      nightMove: true,
      forageTarget: fieldId,
    });
  });

  test('a planned move consumes the plan, links forage and pays distance', () => {
    // Evening is a night move: no daylight forager loss on the plan.
    let state = establish(
      { ...baseState(), clock: { ...baseState().clock, phase: 'evening' } },
      1,
    );
    const colonyId = state.apiary[0]?.colony.id;
    if (!colonyId) throw new Error('no colony established');
    const fieldId = state.fields[0]?.id;
    if (!fieldId) throw new Error('no field');
    const healthBefore = state.apiary[0]?.colony.healthPct ?? 0;
    const cashBefore = state.finance.cashCents;
    state = manageBees(
      state,
      { action: 'plan_move', colonyId, distanceKm: 5, fieldId },
      { catalog },
    ).state;
    const moved = manageBees(
      state,
      {
        action: 'place',
        colonyId,
        site: 'near_bloom',
        fieldId,
        standPlanId: 'STAND-PLAN-F1',
      },
      { catalog },
    );
    expect(moved.code).toBe('OK');
    expect(moved.state.hiveMovePlans ?? []).toEqual([]);
    expect(
      moved.state.apiarySeams?.find((seam) => seam.colonyId === colonyId)
        ?.fieldId,
    ).toBe(fieldId);
    expect(
      (moved.data as { moveCostCents: number }).moveCostCents,
    ).toBeGreaterThan(0);
    expect(moved.state.finance.cashCents).toBeLessThan(cashBefore);
    expect(moved.state.apiary[0]?.colony.healthPct).toBe(healthBefore);
  });

  test('moves without a plan stress colonies and are logged', () => {
    const state = establish(baseState(), 1);
    const colonyId = state.apiary[0]?.colony.id;
    if (!colonyId) throw new Error('no colony established');
    const healthBefore = state.apiary[0]?.colony.healthPct ?? 0;
    const moved = manageBees(
      state,
      { action: 'place', colonyId, site: 'yard' },
      { catalog },
    );
    expect(moved.code).toBe('OK');
    expect(moved.state.apiary[0]?.colony.healthPct).toBe(healthBefore - 3);
    expect(
      moved.state.notices.some((notice) => notice.code === 'HIVE_MOVE_STRESS'),
    ).toBe(true);
  });

  test('a planned night move worked in daylight costs foragers', () => {
    let state = establish(
      { ...baseState(), clock: { ...baseState().clock, phase: 'morning' } },
      1,
    );
    const colonyId = state.apiary[0]?.colony.id;
    if (!colonyId) throw new Error('no colony established');
    const healthBefore = state.apiary[0]?.colony.healthPct ?? 0;
    state = manageBees(
      state,
      { action: 'plan_move', colonyId, distanceKm: 0, nightMove: true },
      { catalog },
    ).state;
    const moved = manageBees(
      state,
      { action: 'reposition', colonyId, site: 'near_bloom' },
      { catalog },
    );
    expect(moved.code).toBe('OK');
    expect(moved.state.apiary[0]?.colony.healthPct).toBe(healthBefore - 1);
  });
});

// @lat: [[unit-engine#Engine unit tests#honey inventory, grading, buyer standing and bumper flow]]
describe('honey inventory, grading, buyer standing and bumper flow', () => {
  /** Harvest state. */
  function harvestState(honeyKg: number): FarmState {
    const evening = { ...baseState().clock, phase: 'evening' as const };
    return withHoney(
      { ...establish({ ...baseState(), clock: evening }, 1) },
      honeyKg,
    );
  }

  test('honey inventory, grading and buyer standing exist on the harvest path', () => {
    const state = harvestState(12);
    const harvested = manageBees(state, { action: 'harvest' }, { catalog });
    expect(['OK', 'CAPACITY_EXCEEDED']).toContain(harvested.code);
    const lots = harvested.state.inventory.filter(
      (lot) => lot.productId === 'honey_extracted',
    );
    expect(lots.length).toBeGreaterThan(0);
    const entry = harvested.state.apiary[0];
    expect(entry?.honeyGrade).toBe('A');
    expect(entry?.honeyMoisturePct).toBeDefined();
    expect(entry?.buyerStanding).toBeDefined();
    expect(entry?.buyerStanding?.lastUpdateDay).toBe(state.clock.day);
    expect((entry?.chainAudit ?? []).length).toBeGreaterThan(0);
  });

  test('a bumper flow above buyer capacity is a partial harvest and storage reads persisted state', () => {
    const evening = { ...baseState().clock, phase: 'evening' as const };
    const state = withHoney(
      { ...establish({ ...baseState(), clock: evening }, 30) },
      20,
    );
    const harvested = manageBees(state, { action: 'harvest' }, { catalog });
    expect(harvested.code).toBe('OK');
    expect((harvested.data as { capacityBound: boolean }).capacityBound).toBe(
      true,
    );
    const stored = manageBees(
      harvested.state,
      {
        action: 'storage',
        unsoldLb: 1322,
        channelCapLb: 100,
        priceCentsPerLb: 650,
        storageBookedLb: 0,
        weeksCarried: 2,
      },
      { catalog },
    );
    const bare = stored.data as {
      ignoredArgs: string[];
      oversupply: {
        discountedLb: number;
        discountCents: number;
        storageCostCents: number;
        netCents: number;
      };
    };
    expect(bare.ignoredArgs).toEqual([
      'storageBookedLb',
      'unsoldLb',
      'channelCapLb',
      'priceCentsPerLb',
      'weeksCarried',
    ]);
    expect(bare.oversupply.discountedLb).toBeGreaterThan(0);
    expect(bare.oversupply.discountCents).toBeGreaterThan(0);
    expect(bare.oversupply.storageCostCents).toBe(0);
    const plannedStore = manageBees(
      {
        ...harvested.state,
        apiarySeams: [{ colonyId: 'B-001', storageCapacityKg: 400 }],
        apiary: harvested.state.apiary.map((entry) => ({
          ...entry,
          storageDays: 14,
        })),
      },
      {
        action: 'storage',
        unsoldLb: 1322,
        channelCapLb: 100,
        priceCentsPerLb: 650,
        storageBookedLb: 1500,
        weeksCarried: 2,
      },
      { catalog },
    );
    const planned = plannedStore.data as {
      oversupply: {
        discountedLb: number;
        discountCents: number;
        storageCostCents: number;
        netCents: number;
      };
    };
    expect(planned.oversupply.discountedLb).toBe(0);
    expect(planned.oversupply.storageCostCents).toBe(
      bare.oversupply.discountedLb * 2 * 3,
    );
    expect(planned.oversupply.netCents).toBeGreaterThan(
      bare.oversupply.netCents,
    );
  });

  test('the buyer channel gate still caps and suspends on the sale path', () => {
    expect(
      buyerChannelGate({ band: 'suspended', quantityLb: 10 }).allowed,
    ).toBe(false);
    const gate = buyerChannelGate({ band: 'watch', quantityLb: 501 });
    expect(gate.code).toBe('BUYER_CHANNEL_CAP');
    expect(gate.saleableLb).toBeLessThan(501);
  });
});

// @lat: [[unit-engine#Engine unit tests#hive-livestock interaction and the shared forage record]]
describe('hive-livestock interaction and the shared forage record', () => {
  test('spray-drift kills on placed hives route through the drift path', () => {
    const nectar = {
      ...baseState().clock,
      yearIndex: 0,
      day: 101,
      phase: 'morning' as const,
      ticks: 400,
    };
    let state = establish({ ...baseState(), clock: nectar }, 1);
    const colonyId = state.apiary[0]?.colony.id;
    if (!colonyId) throw new Error('no colony established');
    const placed = manageBees(
      state,
      {
        action: 'place',
        colonyId,
        site: 'spray_adjacent',
        standPlanId: 'STAND-PLAN-DRIFT',
      },
      { catalog },
    );
    expect(placed.code).toBe('OK');
    state = {
      ...placed.state,
      apiary: placed.state.apiary.map((entry) =>
        entry.colony.id === colonyId
          ? { ...entry, lastDriftExposureOrdinal: 100 }
          : entry,
      ),
      workOrders: [
        {
          id: 'WO-spray',
          operation: 'spray',
          fieldId: placed.state.fields[0]?.id ?? 'F-001',
          acres: 1,
          machineId: 'sprayer',
          operatorId: 'operator',
          priority: 0,
          createdTick: 0,
          dueDay: null,
          status: 'active',
          progressPct: 50,
          totalDistanceKm: 1,
          remainingDistanceKm: 0.5,
          areaRateAcH: 10,
          startedTick: 1,
          lastProgressTick: 400,
          pausedReason: null,
          pausedDay: null,
          pausedYearIndex: null,
        },
      ],
    };
    const system = createApiarySystem({
      ...catalog.apiary,
      colony: {
        ...catalog.apiary.colony,
        spray_drift_exposure_probability: 1,
      },
    });
    const after = system.run(state, {
      completedClock: state.clock,
      seed: 'chunk-f-drift',
    }) as FarmState;
    const before = state.apiary.find((entry) => entry.colony.id === colonyId);
    const drifted = after.apiary.find((entry) => entry.colony.id === colonyId);
    expect(drifted?.colony.healthPct ?? 0).toBeLessThan(
      before?.colony.healthPct ?? 0,
    );
    expect(
      after.notices.some((notice) => notice.code === 'BEEKEEPER_FALLOUT'),
    ).toBe(true);
  });

  test('one bloom record feeds grazing lots and apiary nectar alike', () => {
    const season = catalog.apiary.colony;
    let forageDay = season.nectar_season_start_day;
    for (
      let day = season.nectar_season_start_day;
      day <= season.nectar_season_end_day;
      day += 1
    ) {
      if (dailyWeather('chunk-f-forage', day).precipMm === 0) {
        forageDay = day;
        break;
      }
    }
    const nectar = { ...baseState().clock, yearIndex: 0, day: forageDay };
    const pastureEntry = fieldWorkToolEntries.find(
      (entry) => entry.tool.name === 'manage_pasture',
    )?.tool;
    if (!pastureEntry) throw new Error('missing manage_pasture tool');
    const setup = (mow: boolean): FarmState => {
      const state = establish({ ...baseState(), clock: nectar }, 1);
      const colonyId = state.apiary[0]?.colony.id;
      if (!colonyId) throw new Error('no colony established');
      const fieldId = state.fields[0]?.id;
      if (!fieldId) throw new Error('no field');
      const withStrip: FarmState = {
        ...state,
        fields: state.fields.map((field) =>
          field.id === fieldId
            ? {
                ...field,
                cropStand: { cropId: 'canola' } as never,
                pastureAcres: 5,
                forageKgHa: 2000,
              }
            : field,
        ),
      };
      const placed = manageBees(
        withStrip,
        {
          action: 'place',
          colonyId,
          site: 'near_bloom',
          fieldId,
          standPlanId: 'STAND-PLAN-FORAGE',
        },
        { catalog },
      );
      expect(placed.code).toBe('OK');
      if (!mow) return placed.state;
      const cut = pastureEntry.invoke(
        placed.state,
        { action: 'cut', fieldId, forage: 'hay' },
        { catalog },
      );
      expect(cut.code).toBe('OK');
      return cut.state;
    };
    const mown = setup(true);
    const uncut = setup(false);
    // Grazing reader: the cut banks a hay lot on the same field record.
    expect(mown.inventory.some((lot) => lot.productId === 'hay')).toBe(true);
    const cutField = mown.fields.find(
      (field) => field.id === mown.fields[0]?.id,
    );
    expect(cutField?.lastForageCutDay).toBe(forageDay);
    // Apiary reader: the same cut record overrides the bloom bonus.
    const bonus = bloomBonusForField({
      cropId: 'canola',
      hasStand: true,
      cutOrdinal: (cutField?.lastForageCutYearIndex ?? 0) * 365 + forageDay,
      clockOrdinal: forageDay,
    });
    expect(bonus.nectarMultiplier).toBe(FORAGE_DEARTH_FLOOR);
    expect(
      tickApiary(uncut, 'chunk-f-forage').apiary[0]?.colony.honeyKg,
    ).toBeGreaterThan(
      tickApiary(mown, 'chunk-f-forage').apiary[0]?.colony.honeyKg ?? 0,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(bloomBonusForField).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(buyerChannelGate).not.toBeAny();
expectTypeOf(certificationPremiumPct).not.toBeAny();
expectTypeOf(certificationToolEntries).not.toBeAny();
expectTypeOf(createApiarySystem).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(fieldWorkToolEntries).not.toBeAny();
expectTypeOf(laborToolEntries).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(manageBees).not.toBeAny();
expectTypeOf(recordViolation).not.toBeAny();
expectTypeOf(resolveCertificationSale).not.toBeAny();
expectTypeOf(resolveNightEmergency).not.toBeAny();
expectTypeOf(schedulerToolEntries).not.toBeAny();
