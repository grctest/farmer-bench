/** Regressions for the weed-resistance entity-readiness findings (WR-01..WR-11). */
import '../../../src/farmbench/runner/dispatcher.ts';
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { fieldMoaResistance } from '../../../src/farmbench/engine/agronomy.ts';
import {
  parseWeedLadderCatalogRow,
  RESISTANCE_SPRAY_GATE,
  resistanceStampAfterPass,
  WEED_LADDER_CATALOG_ROW,
  WEED_TOOL_ECONOMICS,
} from '../../../src/farmbench/engine/application-constraints.ts';
import { WEED_RESISTANCE_EFFICACY_SHARE } from '../../../src/farmbench/engine/crop-operations.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { weedManagementAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { fieldRiskProjection } from '../../../src/farmbench/engine/observe-views.ts';
import { PEST_PROFILES } from '../../../src/farmbench/engine/pests.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { productMode } from '../../../src/farmbench/engine/sprayer-hygiene.ts';
import { assertFieldChemicalState } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { fieldWorkToolEntries } from '../../../src/farmbench/tools/registry/field-work.ts';
import { sprayThresholdBlock } from '../../../src/farmbench/tools/registry/field-work-resistance.ts';
import { observabilityToolEntries } from '../../../src/farmbench/tools/registry/observability.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';
const WEEDER_MACHINE = 'M-WR-WEEDER';
const SEED = 'weeds-weed-resistance';

function toolEntry<T extends { readonly tool: { readonly name: string } }>(
  entries: readonly T[],
  name: string,
): T['tool'] {
  const entry = entries.find((item) => item.tool.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool;
}

function fieldOf(state: FarmState): FarmState['fields'][number] {
  const field = state.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new Error(`missing ${FIELD}`);
  return field;
}

function freshScout(state: FarmState) {
  return {
    id: `SCOUT-${FIELD}-${state.clock.day}`,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    focus: 'weed' as const,
    pressure: 0.5,
    uncertainty: 0.08,
    source: 'walk' as const,
    treatment: {
      treat: true,
      economicThreshold: 0.2,
      currentPressure: 0.5,
      profileId: 'waterhemp',
    },
  };
}

function baseState(cropId = 'corn'): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    finance: { ...state.finance, cashCents: 10_000_000 },
    inventory: [
      ...state.inventory,
      {
        id: 'L-WR-HB',
        productId: 'herbicide-broadleaf',
        quantity: 10_000,
        unit: 'L' as const,
        valueCents: 1_000_000,
      },
      {
        id: 'L-WR-HG',
        productId: 'herbicide-grass',
        quantity: 10_000,
        unit: 'L' as const,
        valueCents: 1_000_000,
      },
    ],
    fields: state.fields.map((field) =>
      field.id === FIELD
        ? {
            ...field,
            cropStand: {
              cropId,
              plantingYear: state.clock.yearIndex,
              plantingDay: 1,
              stage: 'vegetative',
              gddAccrued: 200,
              gddTarget: 1200,
              baseTempC: 10,
            } as unknown as FarmState['fields'][number]['cropStand'],
            scoutingHistory: [freshScout(state)],
          }
        : field,
    ),
  };
}

/** A completed, full-rate spray of one mode, pinned to an older tick. */
function sprayOrder(
  productId: string,
  index: number,
  tick = 36,
): WorkOrderState {
  return {
    id: `WO-WR-SPRAY-${index}`,
    operation: 'spray',
    fieldId: FIELD,
    acres: 40,
    status: 'complete',
    lastProgressTick: tick,
    effectData: {
      kind: 'spray_field',
      productId,
      rateLPerAcre: 2.5,
      modeOfAction: productMode(productId) ?? productId,
    },
  } as unknown as WorkOrderState;
}

/** A completed mechanical weed pass that walks the resistance peak down. */
function weedOrder(id: string, tick = 40): WorkOrderState {
  return {
    id,
    operation: 'weed',
    fieldId: FIELD,
    acres: 40,
    status: 'complete',
    lastProgressTick: tick,
    configuredAttachmentId: 'mechanical_weeder',
  } as unknown as WorkOrderState;
}

function saturatedSprays(count = 10): readonly WorkOrderState[] {
  return Array.from({ length: count }, (_, index) =>
    sprayOrder('herbicide-broadleaf', index),
  );
}

function withWeeder(state: FarmState): FarmState {
  const shell = state.machinery.machines[0];
  if (shell === undefined) throw new Error('missing opening machine');
  const { attachmentId: _a, headerId: _h, fuelTankL: _f, ...rest } = shell;
  void _a;
  void _h;
  void _f;
  return {
    ...state,
    machinery: {
      ...state.machinery,
      machines: [
        ...state.machinery.machines,
        {
          ...rest,
          machineId: WEEDER_MACHINE,
          equipmentId: 'mechanical_weeder',
        },
      ],
    },
  };
}

describe('WR-02 resistance gate recovery path', () => {
  test('a saturated mode returns a mechanical enabling tool, not scout_field', () => {
    const state: FarmState = {
      ...baseState(),
      workOrders: saturatedSprays(),
    };
    const block = sprayThresholdBlock(state, FIELD, 'herbicide-broadleaf');
    expect(block?.code).toBe('RESISTANCE_LIMIT');
    expect(block?.data['enablingTool']).toBe('start_work_order');
    expect(block?.data['enablingTools']).toEqual([
      'start_work_order',
      'activate_work_order',
    ]);
    expect(String(block?.data['reason'])).toContain('mechanical');
  });

  test('mechanical weed passes lower the field peak and reopen the spray gate', () => {
    const blocked: FarmState = {
      ...baseState(),
      workOrders: saturatedSprays(),
    };
    expect(
      sprayThresholdBlock(blocked, FIELD, 'herbicide-broadleaf')?.code,
    ).toBe('RESISTANCE_LIMIT');
    const relieved: FarmState = {
      ...blocked,
      workOrders: [
        ...blocked.workOrders,
        weedOrder('WO-WR-RELIEF-1', 40),
        weedOrder('WO-WR-RELIEF-2', 41),
      ],
    };
    expect(fieldMoaResistance(relieved.workOrders, FIELD)).toBeLessThan(
      RESISTANCE_SPRAY_GATE,
    );
    expect(
      sprayThresholdBlock(relieved, FIELD, 'herbicide-broadleaf'),
    ).toBeNull();
  });

  test('rotating to an unused mode clears the per-mode gate', () => {
    const state: FarmState = {
      ...baseState(),
      workOrders: saturatedSprays(),
    };
    expect(sprayThresholdBlock(state, FIELD, 'herbicide-grass')).toBeNull();
  });

  test('scout_field advice names rotation and the mechanical relief mechanism', () => {
    const state: FarmState = {
      ...baseState(),
      workOrders: saturatedSprays(),
    };
    const scouted = toolEntry(fieldWorkToolEntries, 'scout_field').invoke(
      state,
      { fieldId: FIELD },
      { catalog, seed: SEED },
    );
    const data = scouted.data as Record<string, unknown>;
    expect(data['resistanceLimit']).toBe(true);
    expect(String(data['advice'])).toContain('rotate');
    expect(String(data['advice'])).toContain('mechanical weed pass');
  });
});

describe('WR-01 resistance projection is labelled advisory', () => {
  test('get_spray_stop_status marks the trajectory advisory and read-only', () => {
    const entry = toolEntry(observabilityToolEntries, 'get_spray_stop_status');
    const state = baseState();
    const result = entry.invoke(
      state,
      { fieldId: FIELD },
      { catalog, seed: SEED },
    );
    const data = result.data as Record<string, unknown>;
    expect(data['resistanceTrajectoryBasis']).toBe('advisory-projection');
    expect(data['settlementInput']).toBe(false);
    expect(result.state).toBe(state);
  });

  test('two fields with different histories publish different projections', () => {
    const entry = toolEntry(observabilityToolEntries, 'get_spray_stop_status');
    const sprayed: FarmState = {
      ...baseState(),
      workOrders: Array.from({ length: 4 }, (_, index) =>
        sprayOrder('herbicide-broadleaf', index),
      ),
    };
    const first = sprayed.fields[0];
    if (first === undefined) throw new Error('missing field');
    const twoFields: FarmState = {
      ...sprayed,
      fields: [...sprayed.fields, { ...first, id: 'F-002' }],
    };
    const freshResult = entry.invoke(
      twoFields,
      { fieldId: 'F-002' },
      { catalog, seed: SEED },
    );
    const sprayedResult = entry.invoke(
      twoFields,
      { fieldId: FIELD },
      { catalog, seed: SEED },
    );
    const freshTrajectory = (
      freshResult.data as { resistanceTrajectory: readonly number[] }
    ).resistanceTrajectory;
    const sprayedTrajectory = (
      sprayedResult.data as { resistanceTrajectory: readonly number[] }
    ).resistanceTrajectory;
    expect(sprayedTrajectory[0]).toBeGreaterThan(freshTrajectory[0] ?? 0);
  });

  test('no settlement module calls projectResistanceTrajectory', () => {
    for (const file of [
      'agronomy.ts',
      'crop-operations.ts',
      'scoring.ts',
      'ledger.ts',
    ]) {
      const source = readFileSync(
        new URL(`../../../src/farmbench/engine/${file}`, import.meta.url),
        'utf8',
      );
      expect(source).not.toContain('projectResistanceTrajectory');
    }
  });
});

describe('WR-03 persisted mechanical resistance is observable on fieldRisk', () => {
  test('a fresh field reports no mechanical resistance', () => {
    const observation = buildObservation(baseState());
    const field = observation.fields.find((item) => item.id === FIELD);
    expect(field?.fieldRisk?.mechanicalResistance).toBeUndefined();
  });

  test('a stamped field publishes the factor and efficacy haircut', () => {
    const state = baseState();
    const factor = resistanceStampAfterPass(0, 2);
    const stamped: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              weedResistance: {
                factor,
                mode: 'weeder' as const,
                sameModeStreak: 2,
                orderId: 'WO-WR-STAMP',
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
              },
            }
          : candidate,
      ),
    };
    const observation = buildObservation(stamped);
    const observed = observation.fields.find((item) => item.id === FIELD);
    const mechanical = observed?.fieldRisk?.mechanicalResistance;
    expect(mechanical).toBeDefined();
    expect(mechanical?.factor).toBe(factor);
    expect(mechanical?.mode).toBe('weeder');
    expect(mechanical?.sameModeStreak).toBe(2);
    expect(mechanical?.efficacyShare).toBeCloseTo(
      1 - factor * WEED_RESISTANCE_EFFICACY_SHARE,
      4,
    );
    expect(factor).toBeGreaterThan(0);
  });
});

describe('WR-04 observation trip threshold matches the spray gate', () => {
  test('trip is true at the gate and false just below', () => {
    const atGate: FarmState = {
      ...baseState(),
      workOrders: [...saturatedSprays(5), weedOrder('WO-WR-TRIP-A', 40)],
    };
    const riskAt = fieldRiskProjection(atGate, fieldOf(atGate));
    expect(riskAt.resistanceRisk.sameModeResistance).toBe(
      RESISTANCE_SPRAY_GATE,
    );
    expect(riskAt.resistanceRisk.trip).toBe(true);

    const below: FarmState = {
      ...atGate,
      workOrders: [...atGate.workOrders, weedOrder('WO-WR-TRIP-B', 41)],
    };
    const riskBelow = fieldRiskProjection(below, fieldOf(below));
    expect(riskBelow.resistanceRisk.sameModeResistance).toBeLessThan(
      RESISTANCE_SPRAY_GATE,
    );
    expect(riskBelow.resistanceRisk.trip).toBe(false);
  });
});

describe('WR-05 catalog weed ladder row is loaded', () => {
  test('a catalog row override is published with weedLadderSource catalog', () => {
    const row = parseWeedLadderCatalogRow({
      ...WEED_LADDER_CATALOG_ROW,
      rows: WEED_LADDER_CATALOG_ROW.rows.map((entry) =>
        entry.tool === 'weeder'
          ? { ...entry, cost_cents_per_acre: 100 }
          : entry,
      ),
    });
    const withRow = { ...catalog, weedLadder: row } as typeof catalog;
    const scouted = toolEntry(fieldWorkToolEntries, 'scout_field').invoke(
      baseState(),
      { fieldId: FIELD },
      { catalog: withRow, seed: SEED },
    );
    const data = scouted.data as Record<string, unknown>;
    expect(data['weedLadderSource']).toBe('catalog');
    const ladder = data['weedLadder'] as readonly {
      readonly tool: string;
      readonly costCentsPerAcre: number;
    }[];
    expect(
      ladder.find((entry) => entry.tool === 'weeder')?.costCentsPerAcre,
    ).toBe(100);
  });

  test('the shipped bundle reports the catalog sweep at the settled cost', () => {
    const scouted = toolEntry(fieldWorkToolEntries, 'scout_field').invoke(
      baseState(),
      { fieldId: FIELD },
      { catalog, seed: SEED },
    );
    const data = scouted.data as Record<string, unknown>;
    expect(data['weedLadderSource']).toBe('catalog');
  });
});

describe('WR-06 carryover alert points at a carryover-disclosing tool', () => {
  test('the alert names get_field_status and that tool publishes band and plant-back', () => {
    const state = baseState();
    const withCarry: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD ? { ...field, herbicideCarryover: 0.5 } : field,
      ),
    };
    const alert = weedManagementAlerts(withCarry).find(
      (candidate) => candidate.id === `weed:${FIELD}:carryover`,
    );
    expect(alert?.enablingTool).toBe('get_field_status');
    const status = toolEntry(
      observabilityToolEntries,
      'get_field_status',
    ).invoke(withCarry, { fieldId: FIELD }, { catalog, seed: SEED });
    const serialized = JSON.stringify(status.data ?? {});
    expect(serialized).toContain('herbicideCarryoverBand');
    expect(serialized).toContain('herbicidePlantBackDays');
    expect(serialized).toContain('herbicideDaysToSafe');
  });
});

describe('WR-07 mechanical weed order preflights cash', () => {
  test('an unfunded weeder pass is refused without mutation', () => {
    const funded = withWeeder(baseState());
    const broke: FarmState = {
      ...funded,
      finance: {
        ...funded.finance,
        cashCents: 0,
        operatingLineCents: 0,
        debtCents: 0,
      },
    };
    const refused = createOperationWorkOrder(broke, 'weed', {
      fieldId: FIELD,
      tool: 'weeder',
    });
    expect(refused.code).toBe('INSUFFICIENT_FUNDS');
    expect(refused.data['enablingTool']).toBe('borrow_operating_line');
    expect(refused.state).toBe(broke);
  });

  test('a funded weeder pass still books', () => {
    const funded = withWeeder(baseState());
    const booked = createOperationWorkOrder(funded, 'weed', {
      fieldId: FIELD,
      tool: 'weeder',
    });
    expect(booked.code).toBe('OK');
  });
});

describe('WR-09 published ladder labour hours are marked advisory', () => {
  test('scout_field marks labour hours advisory and names the capacity authority', () => {
    const scouted = toolEntry(fieldWorkToolEntries, 'scout_field').invoke(
      baseState(),
      { fieldId: FIELD },
      { catalog, seed: SEED },
    );
    const data = scouted.data as Record<string, unknown>;
    const ladder = data['weedLadder'] as readonly {
      readonly tool: string;
      readonly labourHoursBasis: string;
    }[];
    expect(ladder.length).toBeGreaterThan(0);
    for (const entry of ladder) {
      expect(entry.labourHoursBasis).toBe('advisory');
    }
    expect(String(data['weedLadderLabourNote'])).toContain('machine capacity');
  });
});

describe('WR-10 zone resistance store is validated', () => {
  test('an out-of-range zone resistance is rejected by the invariant', () => {
    const state = baseState();
    const corrupt: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD
          ? ({
              ...candidate,
              zoneSpray: {
                'Z-01': {
                  id: 'Z-01',
                  acres: candidate.acres,
                  soil: candidate.soil,
                  resistanceByMoa: { broadleaf: 1.2 },
                },
              },
            } as unknown as FarmState['fields'][number])
          : candidate,
      ),
    };
    expect(() => assertFieldChemicalState(corrupt)).toThrow(
      /zone spray resistance/,
    );
  });

  test('a clean zone passes the invariant', () => {
    const state = baseState();
    const clean: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD
          ? ({
              ...candidate,
              zoneSpray: {
                'Z-01': {
                  id: 'Z-01',
                  acres: candidate.acres,
                  soil: candidate.soil,
                },
              },
            } as unknown as FarmState['fields'][number])
          : candidate,
      ),
    };
    expect(() => assertFieldChemicalState(clean)).not.toThrow();
  });
});

describe('WR-11 herbicide ladder price matches the settled profile cost', () => {
  test('corn herbicide row is priced from the waterhemp profile', () => {
    const scouted = toolEntry(fieldWorkToolEntries, 'scout_field').invoke(
      baseState(),
      { fieldId: FIELD },
      { catalog, seed: SEED },
    );
    const data = scouted.data as Record<string, unknown>;
    const ladder = data['weedLadder'] as readonly {
      readonly tool: string;
      readonly costCentsPerAcre: number;
      readonly costCentsPerAcreBasis: string;
    }[];
    const waterhemp = PEST_PROFILES['waterhemp'];
    if (waterhemp === undefined) throw new Error('missing waterhemp');
    const herbicide = ladder.find((entry) => entry.tool === 'herbicide');
    expect(herbicide?.costCentsPerAcre).toBe(
      waterhemp.treatmentCostCentsPerAcre,
    );
    expect(herbicide?.costCentsPerAcreBasis).toBe('weed-profile');
    expect(herbicide?.costCentsPerAcre).toBe(1800);
    expect(
      ladder.find((entry) => entry.tool === 'weeder')?.costCentsPerAcre,
    ).toBe(WEED_TOOL_ECONOMICS.weeder.costCentsPerAcre);
    expect(ladder.find((entry) => entry.tool === 'hoe')?.costCentsPerAcre).toBe(
      WEED_TOOL_ECONOMICS.hoe.costCentsPerAcre,
    );
  });

  test('a crop with no weed profile falls back to the ladder constant', () => {
    const scouted = toolEntry(fieldWorkToolEntries, 'scout_field').invoke(
      baseState('dry_bean'),
      { fieldId: FIELD },
      { catalog, seed: SEED },
    );
    const data = scouted.data as Record<string, unknown>;
    const ladder = data['weedLadder'] as readonly {
      readonly tool: string;
      readonly costCentsPerAcre: number;
      readonly costCentsPerAcreBasis: string;
    }[];
    const herbicide = ladder.find((entry) => entry.tool === 'herbicide');
    expect(herbicide?.costCentsPerAcre).toBe(
      WEED_TOOL_ECONOMICS.herbicide.costCentsPerAcre,
    );
    expect(herbicide?.costCentsPerAcreBasis).toBe('ladder-constants');
  });
});
