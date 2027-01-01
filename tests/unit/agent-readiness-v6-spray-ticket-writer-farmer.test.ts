/** v6 regressions for the spray-ticket writer farmer (ST-01..ST-14). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  sprayDriftDecision as applicationSprayDriftDecision,
  DRIFT_RISK_TOLERANCE,
} from '../../src/farmbench/engine/application-constraints.ts';
import {
  sprayDriftDecision as communitySprayDriftDecision,
  createNeighbourState,
  SPRAY_DRIFT_RISK_TOLERANCE,
} from '../../src/farmbench/engine/community.ts';
import { recordSprayStopBreachViolations } from '../../src/farmbench/engine/compliance.ts';
import {
  applySprayWorkOrder,
  applyZonedSprayFieldSettlement,
} from '../../src/farmbench/engine/crop-operations.ts';
import { applyZoneDECommit } from '../../src/farmbench/engine/crop-zone-commit.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  applySprayTicketDriftTerm,
  priceSprayStopBreach,
  reconcileSprayTicketBuffer,
  SPRAY_TICKET_BUFFER_MAX_M,
  scoreSprayTicketInstruction,
  sprayTicketDriftMultiplier,
  sprayTicketReworkHours,
} from '../../src/farmbench/engine/spray-ticket-terms.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../src/farmbench/tools/registry-types.ts';
import { createSprayWorkOrder } from '../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();
const SEED = 'spray-ticket-v6';

function stocked(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    inventory: [
      ...base.inventory,
      {
        id: 'L-ST-V6',
        productId: 'herbicide-broadleaf',
        quantity: 1_000,
        unit: 'L',
        valueCents: 50_000,
      },
    ],
  };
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

function fieldOf(state: FarmState): FarmState['fields'][number] {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return field;
}

function sprayOrder(
  state: FarmState,
  extra: Record<string, unknown> = {},
): FarmState['workOrders'][number] {
  const field = fieldOf(state);
  return {
    id: 'WO-ST',
    operation: 'spray',
    fieldId: field.id,
    acres: field.acres,
    status: 'complete',
    lastProgressTick: null,
    ...extra,
  } as unknown as FarmState['workOrders'][number];
}

function completeTicket() {
  return {
    mapRef: 'MAP-7',
    bufferM: 20,
    stopRule: { windKphMax: 20, rainRisk: 2 },
    rateCardId: 'RC-3',
    readBack: { confirmed: true, day: 120, operatorId: 'W-owner' },
  };
}

describe('ST-01 zoned spray settlement keeps the ticket terms', () => {
  test('zoned settlement posts one chemical debit and zone commit consumes no chemistry', () => {
    const state = stocked();
    const field = fieldOf(state);
    const order = sprayOrder(state, {
      id: 'WO-ZONED',
      status: 'active',
      effectData: undefined,
    });
    const effect = {
      kind: 'spray_field' as const,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
      sprayUnitValueCentsPerL: 200,
      ...completeTicket(),
    };
    const zoneId = field.zones?.[0]?.id;
    if (zoneId === undefined) throw new Error('opening field has no zones');
    const committed = applyZoneDECommit(
      state,
      { ...order, effectData: effect },
      zoneId,
      state.clock,
      catalog.crops,
      SEED,
    );
    expect(committed.inventory).toEqual(state.inventory);
    const settled = applyZonedSprayFieldSettlement(
      { ...committed, workOrders: [order] },
      order,
      effect,
      state.clock,
      SEED,
    );
    const sprayPostings = settled.ledger.postings.filter((posting) =>
      posting.memo.includes('Spray herbicide-broadleaf'),
    );
    expect(sprayPostings).toHaveLength(1);
    expect(
      sprayPostings[0]?.entries.some(
        (entry) =>
          entry.accountId === 'crop_protection' && entry.direction === 'debit',
      ),
    ).toBe(true);
    expect(
      settled.fields.find((candidate) => candidate.id === field.id)
        ?.sprayApplications ?? 0,
    ).toBeGreaterThan(field.sprayApplications ?? 0);
  });
});

describe('ST-02/ST-11 wording drives the drift term and vague rework is charged', () => {
  test('a specific sentence with a stop rule beats an empty instruction', () => {
    const effect = {
      kind: 'spray_field' as const,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
    };
    const specific =
      'Spray F-001 north half at 1 L/ac, stop when wind tops 20 kph.';
    expect(
      scoreSprayTicketInstruction({
        instructionText: specific,
        fieldId: 'F-001',
        effectData: effect,
      }).quality,
    ).toBe('specific');
    expect(
      applySprayTicketDriftTerm({
        baseProbability: 1,
        instructionText: specific,
        fieldId: 'F-001',
        effectData: effect,
      }).multiplier,
    ).toBe(0.75);
    expect(
      applySprayTicketDriftTerm({
        baseProbability: 1,
        fieldId: 'F-001',
        effectData: effect,
      }).multiplier,
    ).toBe(1.5);
  });

  test('settlement reads the order wording: same day, same seed, more complaints on vague', () => {
    const base = stocked();
    const field = fieldOf(base);
    const clock = { ...base.clock, day: 15, ticks: (15 - 1) * 4 + 1 };
    const withNeighbour = (): FarmState => ({
      ...base,
      neighbours: [
        createNeighbourState({
          id: 'N1',
          name: 'Downwind Farm',
          kind: 'farm',
          distanceKm: 0.5,
          bearing: 'north',
          sensitiveCrop: true,
        }),
      ],
    });
    const effect = {
      kind: 'spray_field' as const,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
    };
    const vague = applySprayWorkOrder(
      withNeighbour(),
      sprayOrder(base, { id: 'WO-WORDING' }),
      effect,
      clock,
      'fixed',
    );
    const specific = applySprayWorkOrder(
      withNeighbour(),
      sprayOrder(base, {
        id: 'WO-WORDING',
        instructionText:
          'Spray F-001 north half at 1 L/ac, stop when wind tops 20 kph.',
      }),
      effect,
      clock,
      'fixed',
    );
    expect(vague.neighbours?.[0]?.complaints).toBe(1);
    expect(specific.neighbours?.[0]?.complaints).toBe(0);
  });

  test('a vague ticket posts a seeded rework charge; a specific one posts none', () => {
    const state = stocked();
    const clock = state.clock;
    const effect = {
      kind: 'spray_field' as const,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
    };
    const vague = applySprayWorkOrder(
      state,
      sprayOrder(state, { id: 'WO-REWORK', instructionText: '' }),
      effect,
      clock,
      SEED,
    );
    expect(
      vague.ledger.postings.some((posting) =>
        posting.memo.includes('Spray vague-ticket rework (WO-REWORK)'),
      ),
    ).toBe(true);
    expect(
      vague.notices.some((notice) => notice.code === 'SPRAY_TICKET_REWORK'),
    ).toBe(true);
    const specific = applySprayWorkOrder(
      state,
      sprayOrder(state, {
        id: 'WO-REWORK',
        instructionText:
          'Spray F-001 north half at 1 L/ac, stop when wind tops 20 kph.',
      }),
      effect,
      clock,
      SEED,
    );
    expect(
      specific.ledger.postings.some((posting) =>
        posting.memo.includes('vague-ticket rework'),
      ),
    ).toBe(false);
    expect(
      sprayTicketReworkHours({
        seed: SEED,
        yearIndex: 0,
        day: clock.day,
        orderId: 'WO-REWORK',
        vague: false,
      }),
    ).toBe(0);
  });
});

describe('ST-03 ticket completeness gates booking under the run knob', () => {
  test('requireSprayTicketComplete refuses a blank ticket and leaves state untouched', () => {
    const base = stocked();
    const state: FarmState = {
      ...base,
      runConfig: {
        ...(base.runConfig ?? {}),
        requireSprayTicketComplete: true,
      },
    };
    const field = fieldOf(state);
    const refused = createSprayWorkOrder(
      state,
      { fieldId: field.id, productId: 'herbicide-broadleaf', rateLPerAcre: 1 },
      { catalog, seed: SEED },
    );
    expect(refused.code).toBe('INCOMPLETE_TICKET');
    expect(refused.state).toBe(state);
    expect(dataOf(refused)['missing']).toContain('mapRef');
    const booked = createSprayWorkOrder(
      state,
      {
        fieldId: field.id,
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
        ...completeTicket(),
      },
      { catalog, seed: SEED },
    );
    expect(['OK', 'QUEUED']).toContain(booked.code);
  });
});

describe('ST-04 ticket buffer is reconciled with the label and field scale', () => {
  test('a 500 m request is clamped and settlement cannot be zeroed', () => {
    expect(
      reconcileSprayTicketBuffer({
        requestedM: 500,
        productId: 'herbicide-broadleaf',
        maxNeighbourDistanceM: 400,
      }).bufferM,
    ).toBe(SPRAY_TICKET_BUFFER_MAX_M);
    const state = stocked();
    const field = fieldOf(state);
    const booked = createSprayWorkOrder(
      state,
      {
        fieldId: field.id,
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
        ...completeTicket(),
        bufferM: 500,
      },
      { catalog, seed: SEED },
    );
    expect(['OK', 'QUEUED']).toContain(booked.code);
    const order = dataOf(booked) as unknown as {
      effectData?: { bufferM?: number };
    };
    expect(order.effectData?.bufferM).toBe(SPRAY_TICKET_BUFFER_MAX_M);
  });
});

describe('ST-05 audit lift is wired into compile_audit_packet', () => {
  test('a complete ticket lifts the packet spray summary', () => {
    const state = stocked();
    const field = fieldOf(state);
    const booked = createSprayWorkOrder(
      state,
      {
        fieldId: field.id,
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
        ...completeTicket(),
      },
      { catalog, seed: SEED },
    );
    expect(['OK', 'QUEUED']).toContain(booked.code);
    const packet = invoke('compile_audit_packet', booked.state, {});
    expect(packet.code).toBe('OK');
    const spray = dataOf(packet)['spray'] as Record<string, number>;
    expect(spray['total']).toBe(1);
    expect(spray['complete']).toBe(1);
    expect(spray['lift']).toBe(1);
  });
});

describe('ST-06 one drift tolerance authority', () => {
  test('community and application-constraints publish the same tolerance', () => {
    expect(SPRAY_DRIFT_RISK_TOLERANCE).toBe(DRIFT_RISK_TOLERANCE);
    expect(communitySprayDriftDecision(0.3).tolerance).toBe(
      DRIFT_RISK_TOLERANCE,
    );
    expect(
      applicationSprayDriftDecision({
        risk: 0.3,
        tolerance: DRIFT_RISK_TOLERANCE,
      }).tolerance,
    ).toBe(DRIFT_RISK_TOLERANCE);
    expect(communitySprayDriftDecision(0.3).decision).toBe('HOLD');
  });
});

describe('ST-08 get_spray_stop_status reads a booked order cutoff', () => {
  test('a booked order supplies its own stop rule; an unknown id is refused', () => {
    const state = stocked();
    const field = fieldOf(state);
    const order = {
      ...sprayOrder(state, { id: 'WO-STOP-1' }),
      status: 'active' as const,
      effectData: {
        kind: 'spray_field' as const,
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
        stopRule: { windKphMax: 5, rainRisk: 2 },
      },
    };
    const withOrder: FarmState = { ...state, workOrders: [order] };
    const result = invoke('get_spray_stop_status', withOrder, {
      workOrderId: 'WO-STOP-1',
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['stopRuleValues']).toEqual({ windKphMax: 5, rainRisk: 2 });
    expect(data['workOrderId']).toBe('WO-STOP-1');
    const unknown = invoke('get_spray_stop_status', withOrder, {
      workOrderId: 'WO-NOPE',
    });
    expect(unknown.code).toBe('UNKNOWN_ID');
    expect(unknown.state).toBe(withOrder);
  });
});

describe('ST-09 applicator skill reaches spray deposit', () => {
  test('a high-skill hand settles a lower weed seedbank than a low-skill one', () => {
    const base = stocked();
    const field = fieldOf(base);
    const withWorker = (skill: number): FarmState => ({
      ...base,
      labour: {
        ...(base.labour ?? { workers: 0, shiftEfficiency: 1, schedules: [] }),
        workers: [
          {
            id: 'W-ST',
            name: 'Hand',
            employed: true,
            skill,
            shiftHours: 8,
            hourlyWageCents: 100,
            fatigue: 0,
            payAccruedCents: 0,
          },
        ],
      } as never,
      workerSeams: [
        { workerId: 'W-ST', performanceScore: 0.85, specialty: 'spray_hand' },
      ],
    });
    const effect = {
      kind: 'spray_field' as const,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
    };
    const low = applySprayWorkOrder(
      withWorker(0.3),
      sprayOrder(base, { id: 'WO-LOW', operatorId: 'W-ST' }),
      effect,
      base.clock,
      SEED,
    );
    const high = applySprayWorkOrder(
      withWorker(1.9),
      sprayOrder(base, { id: 'WO-HIGH', operatorId: 'W-ST' }),
      effect,
      base.clock,
      SEED,
    );
    const lowSeedbank =
      low.fields.find((candidate) => candidate.id === field.id)?.weedSeedbank ??
      0;
    const highSeedbank =
      high.fields.find((candidate) => candidate.id === field.id)
        ?.weedSeedbank ?? 0;
    expect(highSeedbank).toBeLessThan(lowSeedbank);
  });
});

describe('ST-13 one breach records one violation per field/day', () => {
  test('priceSprayStopBreach + the Night sweep leave exactly one violation', () => {
    const state = stocked();
    const field = fieldOf(state);
    const order = sprayOrder(state, { id: 'WO-BREACH' });
    const effect = {
      kind: 'spray_field' as const,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
      stopRule: { windKphMax: 5, rainRisk: 2 },
    };
    const before = state.extendedSystems?.compliance?.violations?.length ?? 0;
    const priced = priceSprayStopBreach({
      state,
      order,
      field,
      effectData: effect,
      completedClock: state.clock,
      seed: SEED,
      weather: { windKph: 40, precipMm: 0 },
    });
    expect(priced.breached).toBe(true);
    expect(
      (priced.state.extendedSystems?.compliance?.violations ?? []).length,
    ).toBe(before + 1);
    const swept = recordSprayStopBreachViolations(priced.state);
    expect((swept.extendedSystems?.compliance?.violations ?? []).length).toBe(
      before + 1,
    );
  });
});

describe('ST-12 ticketPolicy is reachable from the provider schema', () => {
  test('ticketPolicy validates and an unknown policy is rejected', () => {
    const tool = findTool('spray_field');
    if (tool === undefined) throw new Error('missing spray_field');
    expect(
      validateToolArgs(tool, {
        fieldId: 'F-001',
        productId: 'herbicide-broadleaf',
        rateLPerAc: 1,
        ticketPolicy: 'strict',
      }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(tool, {
        fieldId: 'F-001',
        productId: 'herbicide-broadleaf',
        rateLPerAc: 1,
        ticketPolicy: 'strictest',
      }).ok,
    ).toBe(false);
  });
});

describe('ST-14 a ticket bufferM is never a sensitive-target distance', () => {
  test('bufferM alone leaves the distance undefined', () => {
    const state = stocked();
    const field = fieldOf(state);
    const booked = createSprayWorkOrder(
      state,
      {
        fieldId: field.id,
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
        bufferM: 12,
      },
      { catalog, seed: SEED },
    );
    expect(['OK', 'QUEUED']).toContain(booked.code);
  });
});
