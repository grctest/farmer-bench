/** Slice 22b: specialty gate authorities, malting spec parity, elevator rank and settle payloads. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { maltingBarleyQuality } from '../../../src/farmbench/engine/crop-quality.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  cleanoutComplete,
  cleanoutEvidenceStatus,
  maltingContractClaimStatus,
  seedSkuGateMet,
  specialtyIdentityGates,
  specialtyProgrammeTerms,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import type {
  FarmState,
  InventoryLotState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-22b]]
const catalog = await loadCatalogBundle();

function invoke(name: string, state: FarmState, args: unknown) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is missing`);
  return tool.invoke(state, args, { catalog });
}

function data(result: { readonly data: unknown }): Record<string, unknown> {
  if (result.data === null || typeof result.data !== 'object') {
    throw new Error('result data is not an object');
  }
  return result.data as Record<string, unknown>;
}

function grainLot(
  overrides: Partial<{
    readonly id: string;
    readonly moisturePct: number;
    readonly storageStructureId: string;
    readonly quantity: number;
  }> = {},
): InventoryLotState {
  return {
    id: overrides.id ?? 'SL22B-LOT',
    productId: 'corn',
    quantity: overrides.quantity ?? 1_000,
    unit: 'bu',
    valueCents: 460_000,
    grade: 'US No. 1',
    ...(overrides.moisturePct === undefined
      ? {}
      : { moisturePct: overrides.moisturePct }),
    ...(overrides.storageStructureId === undefined
      ? {}
      : { storageStructureId: overrides.storageStructureId }),
  };
}

function settleState(
  inventory: readonly InventoryLotState[],
  npcBookedBu = 0,
): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    inventory,
    competitors: {
      ...base.competitors,
      elevatorSlots: [
        {
          ...base.competitors?.elevatorSlots?.[0],
          id: 'SL22B-SLOT',
          elevatorId: 'shared',
          day: base.clock.day,
          capacityUnits: 100_000,
          bookedUnits: npcBookedBu,
        },
      ],
    },
  } as FarmState;
}

describe('SP-03: the seed-SKU gate fails closed', () => {
  test('no programme leaves planting ungated', () => {
    expect(seedSkuGateMet(undefined, undefined)).toBe(true);
    expect(seedSkuGateMet(undefined, 'seed-corn')).toBe(true);
  });

  test('an unknown programme is refused instead of waved through', () => {
    expect(seedSkuGateMet('not_a_programme', 'seed-corn')).toBe(false);
  });

  test('a seed-gated programme with no SKU is refused', () => {
    expect(seedSkuGateMet('ip_corn', undefined)).toBe(false);
  });

  test('a programme that does not gate seed still passes without a SKU', () => {
    expect(seedSkuGateMet('fresh_pumpkin', undefined)).toBe(true);
    expect(seedSkuGateMet('fresh_pumpkin', 'anything')).toBe(true);
  });

  test('approved SKUs (including a variety suffix) pass; others are refused', () => {
    expect(seedSkuGateMet('ip_corn', 'seed-corn')).toBe(true);
    expect(seedSkuGateMet('ip_corn', 'seed-corn::corn-95rm')).toBe(true);
    expect(seedSkuGateMet('ip_corn', 'seed-soybean')).toBe(false);
  });
});

describe('F40-02: malting claims share the quality spec', () => {
  const cases = [
    { proteinPct: 11, moisturePct: 12, germinationPct: 97 },
    { proteinPct: 13, moisturePct: 12, germinationPct: 97 },
    { proteinPct: 11, moisturePct: 14, germinationPct: 97 },
    { proteinPct: 11, moisturePct: 12, germinationPct: 90 },
    { proteinPct: 11, moisturePct: 12, germinationPct: 97, donRiskPct: 60 },
    {
      proteinPct: 11,
      moisturePct: 12,
      germinationPct: 97,
      fusariumRejected: true,
    },
  ] as const;

  for (const [index, input] of cases.entries()) {
    test(`claim ${index} agrees with maltingBarleyQuality`, () => {
      const claim = maltingContractClaimStatus(input);
      const quality = maltingBarleyQuality(input);
      expect(claim.specsMet).toBe(quality.accepted);
      expect(claim.reason).toBe(quality.reason ?? 'malting spec met');
    });
  }

  test('the shared spec accepts an in-band sample and rejects a high-protein one', () => {
    expect(maltingContractClaimStatus(cases[0]).specsMet).toBe(true);
    expect(maltingContractClaimStatus(cases[1]).specsMet).toBe(false);
  });

  test('a claim without protein, moisture or germination reports missing spec', () => {
    const claim = maltingContractClaimStatus({ proteinPct: 11 });
    expect(claim.missingSpec).toBe(true);
    expect(claim.specsMet).toBeNull();
  });
});

describe('F39-06/F39-07: audit and cleanout gates use explicit authorities', () => {
  test('the stewardship-audit requirement is explicit in the programme terms', () => {
    expect(specialtyProgrammeTerms('ip_corn').requiresStewardshipAudit).toBe(
      true,
    );
    expect(
      specialtyProgrammeTerms('fresh_pumpkin').requiresStewardshipAudit,
    ).not.toBe(true);
  });

  test('a seed programme needs the audit while a non-seed programme waives it', () => {
    expect(specialtyIdentityGates('ip_corn', {}).audit).toBe(false);
    expect(
      specialtyIdentityGates('ip_corn', { stewardshipAuditPassed: true }).audit,
    ).toBe(true);
    expect(specialtyIdentityGates('fresh_pumpkin', {}).audit).toBe(true);
  });

  test('the cleanout gate reads the same evidence state as the published helper', () => {
    const short = specialtyIdentityGates('ip_corn', {
      cleanoutHoursLogged: 1,
      cleanoutHoursRequired: 2,
    });
    expect(cleanoutEvidenceStatus(1, 2)).toBe('short');
    expect(short.cleanoutEvidence).toBe('short');
    expect(short.cleanout).toBe(cleanoutComplete(1, 2));
    expect(short.cleanout).toBe(false);

    const met = specialtyIdentityGates('ip_corn', {
      cleanoutHoursLogged: 2,
      cleanoutHoursRequired: 2,
    });
    expect(met.cleanoutEvidence).toBe('met');
    expect(met.cleanout).toBe(cleanoutComplete(2, 2));
    expect(met.cleanout).toBe(true);

    expect(cleanoutComplete(0, 0)).toBe(false);
    expect(specialtyIdentityGates('ip_corn', {}).cleanout).toBe(false);
    expect(specialtyIdentityGates('ip_corn', {}).cleanoutEvidence).toBe(
      'no_evidence',
    );
  });
});

describe('F33-NEW-02: a deferred delivery names the buyer whose queue deferred it', () => {
  test('the deferred payload keeps the buyer and separates the storage structure', () => {
    const state = settleState(
      [grainLot({ storageStructureId: 'elevator', moisturePct: 14 })],
      1_000_000,
    );
    const result = invoke('settle_elevator', state, {
      lotId: 'SL22B-LOT',
      dest: 'processor',
    });
    expect(result.code).toBe('DELIVERY_DEFERRED');
    const payload = data(result);
    expect(payload['dest']).toBe('processor');
    expect(payload['storageStructureId']).toBe('elevator');
  });

  test('an empty queue does not defer the same delivery', () => {
    const state = settleState([
      grainLot({ storageStructureId: 'elevator', moisturePct: 14 }),
    ]);
    const result = invoke('settle_elevator', state, {
      lotId: 'SL22B-LOT',
      dest: 'processor',
    });
    expect(result.code).toBe('OK');
  });
});

describe('F33-NEW-01: a haul uses the buyer holding its delivery booking', () => {
  test('haul_load without dest does not dead-end after a booking', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, phase: 'morning' },
      competitors: { ...base.competitors, elevatorSlots: [] },
      inventory: [
        ...base.inventory,
        grainLot({ id: 'SL22B-HAUL', quantity: 500 }),
      ],
    };
    const matrix = data(
      invoke('get_elevator_matrix', state, { lotId: 'SL22B-HAUL' }),
    );
    const top = matrix['rankedBuyerId'];
    const capacity = matrix['remainingCapacityBu'];
    expect(typeof top).toBe('string');
    expect(typeof capacity).toBe('number');
    if (typeof top !== 'string' || typeof capacity !== 'number') return;

    const booked = invoke('schedule_delivery', state, {
      dest: top,
      bushels: Math.max(500, capacity - 400),
      deliveryDay: state.clock.day,
    });
    expect(booked.code).toBe('OK');

    const truck = booked.state.machinery.machines.find((machine) =>
      machine.equipmentId?.startsWith('grain_truck'),
    );
    const hauled = invoke('haul_load', booked.state, {
      fieldId: booked.state.fields[0]?.id,
      lotId: 'SL22B-HAUL',
      bushels: 500,
      ...(truck === undefined ? {} : { machine_id: truck.machineId }),
    });
    expect(hauled.code).toBe('OK');
    expect(data(hauled)['dest']).toBe(top);
  });

  test('without a booking the haul still requires a slot', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, phase: 'morning' },
      competitors: { ...base.competitors, elevatorSlots: [] },
      inventory: [
        ...base.inventory,
        grainLot({ id: 'SL22B-HAUL-2', quantity: 500 }),
      ],
    };
    const truck = state.machinery.machines.find((machine) =>
      machine.equipmentId?.startsWith('grain_truck'),
    );
    const hauled = invoke('haul_load', state, {
      fieldId: state.fields[0]?.id,
      lotId: 'SL22B-HAUL-2',
      bushels: 500,
      ...(truck === undefined ? {} : { machine_id: truck.machineId }),
    });
    expect(hauled.code).toBe('SLOT_REQUIRED');
  });
});
