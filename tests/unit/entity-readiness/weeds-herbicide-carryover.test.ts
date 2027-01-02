/** Regressions for the herbicide-carryover entity-readiness findings (HC-02..HC-07). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CROP_PROTECTION_LABELS,
  carryoverPlantBackDays,
  herbicideCarryoverAfterSpray,
  isHerbicideProductId,
} from '../../../src/farmbench/engine/application-constraints.ts';
import {
  applySprayWorkOrder,
  applyZonedSprayFieldSettlement,
} from '../../../src/farmbench/engine/crop-operations.ts';
import { applyZoneDECommit } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { weedManagementAlerts } from '../../../src/farmbench/engine/observe-alerts.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';
const WEEDER_MACHINE = 'M-HC-WEEDER';

interface LooseToolResult {
  readonly code: string;
  readonly data?: Record<string, unknown>;
}

async function call(
  session: unknown,
  name: string,
  args?: unknown,
): Promise<LooseToolResult> {
  return (await invokeTool(
    session as never,
    name,
    args as never,
  )) as unknown as LooseToolResult;
}

async function sessionFor(state: FarmState, seed = 'hc') {
  const run = await createRun({ seed });
  return createSession({ ...run, state });
}

function planted(state: FarmState): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === FIELD
        ? {
            ...field,
            cropStand: createCropStand({
              cropId: 'corn',
              baseTempC: 10,
              gddTarget: 1200,
              plantingDay: 1,
              plantingYear: state.clock.yearIndex,
              populationFactor: 1,
              seedQuality: 1,
              soilClassMultiplier: 1,
              plantingFitness: 1,
              yieldPotentialPerAcre: 200,
              yieldUnit: 'bu',
              valuation: {
                kind: 'annual',
                referencePriceCentsPerUnit: 460,
                harvestCostCentsPerUnit: 92,
                expectedCutsPerYear: 1,
                standLifeYears: 1,
                establishmentCostCentsPerAcre: 0,
              },
            }),
            scoutingHistory: [
              {
                id: `SCOUT-${FIELD}-0-1`,
                yearIndex: 0,
                day: 1,
                focus: 'weed' as const,
                pressure: 0.5,
                uncertainty: 0.1,
                source: 'walk' as const,
                treatment: {
                  treat: true,
                  economicThreshold: 0.2,
                  currentPressure: 0.5,
                  profileId: 'waterhemp',
                },
              },
            ],
          }
        : field,
    ),
  };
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

function sprayState(productId: string, quantity = 1000): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    inventory: [
      ...base.inventory,
      {
        id: `L-${productId}`,
        productId,
        quantity,
        unit: 'L' as const,
        valueCents: 100_000,
      },
    ],
  };
}

function sprayOrder(productId: string, id: string, tick: number) {
  return {
    id,
    operation: 'spray',
    fieldId: FIELD,
    acres: 40,
    status: 'complete',
    lastProgressTick: tick,
  } as unknown as Parameters<typeof applySprayWorkOrder>[1];
}

describe('HC-01 a zoned spray writes the field carryover scalar', () => {
  test('zoned zone commits plus field settlement match the unzoned pass', () => {
    const state = sprayState('herbicide-broadleaf');
    const field = state.fields.find((candidate) => candidate.id === FIELD);
    const zones = field?.zones ?? [];
    expect(zones.length).toBeGreaterThan(1);
    const label = CROP_PROTECTION_LABELS['herbicide-broadleaf'];
    const rate = label?.maxRateLPerAcre ?? 2.5;
    const effectData = {
      kind: 'spray_field' as const,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: rate,
    };
    const order = {
      id: 'WO-HERB-ZONED',
      operation: 'spray',
      fieldId: FIELD,
      acres: 40,
      status: 'complete',
      lastProgressTick: state.clock.ticks,
      effectData,
    } as unknown as Parameters<typeof applySprayWorkOrder>[1];
    let zoned = state;
    for (const zone of zones) {
      zoned = applyZoneDECommit(
        zoned,
        order,
        zone.id,
        state.clock,
        catalog.crops,
        '1',
      );
    }
    zoned = applyZonedSprayFieldSettlement(
      zoned,
      order,
      effectData,
      state.clock,
      '1',
    );
    const unzoned = applySprayWorkOrder(
      state,
      { ...order, id: 'WO-HERB-UNZONED' },
      effectData,
      state.clock,
      '1',
    );
    const zonedField = zoned.fields.find((candidate) => candidate.id === FIELD);
    const unzonedField = unzoned.fields.find(
      (candidate) => candidate.id === FIELD,
    );
    expect(zonedField?.herbicideCarryover ?? 0).toBeCloseTo(0.25, 5);
    expect(zonedField?.herbicideCarryover).toBe(
      unzonedField?.herbicideCarryover,
    );
  });
});

describe('HC-02 only herbicide products write soil carryover', () => {
  test('insecticide and fungicide passes leave the residue at zero', () => {
    for (const productId of ['insecticide-generic', 'fungicide-generic']) {
      const state = sprayState(productId);
      const label = CROP_PROTECTION_LABELS[productId];
      const next = applySprayWorkOrder(
        state,
        sprayOrder(productId, `WO-${productId}`, state.clock.ticks),
        {
          kind: 'spray_field',
          productId,
          rateLPerAcre: label?.maxRateLPerAcre ?? 1,
        },
        state.clock,
        '1',
      );
      expect(next.fields[0]?.herbicideCarryover ?? 0).toBe(0);
    }
  });

  test('a full-rate herbicide pass adds 0.25 and an under-dosed pass adds the 0.1 penalty', () => {
    const state = sprayState('herbicide-broadleaf');
    const label = CROP_PROTECTION_LABELS['herbicide-broadleaf'];
    const full = applySprayWorkOrder(
      state,
      sprayOrder('herbicide-broadleaf', 'WO-HERB-FULL', state.clock.ticks),
      {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: label?.maxRateLPerAcre ?? 2.5,
      },
      state.clock,
      '1',
    );
    expect(full.fields[0]?.herbicideCarryover ?? 0).toBeCloseTo(0.25, 5);
    expect(carryoverPlantBackDays(0.25)).toBe(8);

    const under = applySprayWorkOrder(
      state,
      sprayOrder('herbicide-broadleaf', 'WO-HERB-UNDER', state.clock.ticks),
      {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 0.5,
      },
      state.clock,
      '1',
    );
    expect(under.fields[0]?.herbicideCarryover ?? 0).toBeCloseTo(
      herbicideCarryoverAfterSpray({
        current: 0,
        productId: 'herbicide-broadleaf',
        appliedRateLPerAcre: 0.5,
        maxRateLPerAcre: label?.maxRateLPerAcre ?? 2.5,
        underDosed: true,
      }),
      5,
    );
    expect(under.fields[0]?.herbicideCarryover ?? 0).toBeGreaterThan(0.1);
    expect(isHerbicideProductId('fungicide-generic')).toBe(false);
    expect(isHerbicideProductId('herbicide-broadleaf')).toBe(true);
  });
});

describe('HC-03 the plant-back clock runs from the last herbicide, not any spray', () => {
  test('a fungicide after an elapsed herbicide does not re-arm the wait', async () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 20 },
      fields: base.fields.map((field) =>
        field.id === FIELD ? { ...field, herbicideCarryover: 0.18 } : field,
      ),
      workOrders: [
        {
          id: 'WO-HERB-OLD',
          operation: 'spray',
          fieldId: FIELD,
          acres: 40,
          status: 'complete',
          lastProgressTick: 3 * 4,
          effectData: {
            kind: 'spray_field',
            productId: 'herbicide-broadleaf',
            rateLPerAcre: 2.5,
          },
        },
        {
          id: 'WO-FUNG-RECENT',
          operation: 'spray',
          fieldId: FIELD,
          acres: 40,
          status: 'complete',
          lastProgressTick: 19 * 4,
          effectData: {
            kind: 'spray_field',
            productId: 'fungicide-generic',
            rateLPerAcre: 1,
          },
        },
      ] as unknown as FarmState['workOrders'],
    };
    const session = await sessionFor(state, 'hc-03');
    const result = await call(session, 'plant_field', {
      fieldId: FIELD,
      cropId: 'corn',
      seedUnits: 1_000,
    });
    expect(result.code).not.toBe('PLANT_BACK_RESIDUE');
  });

  test('a loaded residue with no history still refuses and publishes the decay horizon', async () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD ? { ...field, herbicideCarryover: 0.25 } : field,
      ),
    };
    const session = await sessionFor(state, 'hc-03b');
    const result = await call(session, 'plant_field', {
      fieldId: FIELD,
      cropId: 'corn',
      seedUnits: 1_000,
    });
    const data = (result.data ?? {}) as {
      readonly code?: string;
      readonly requiredDays?: number;
      readonly herbicideDaysToSafe?: number;
      readonly waitUntilUnavailableReason?: string;
    };
    expect(data.code).toBe('PLANT_BACK_RESIDUE');
    expect(data.requiredDays).toBe(8);
    expect(data.herbicideDaysToSafe ?? 0).toBeGreaterThan(0);
    expect(data.waitUntilUnavailableReason).toBeDefined();
  });
});

describe('HC-04 scouting and status both publish the carryover state', () => {
  test('scout_field returns residue, band, plant-back days and days to safe', async () => {
    const state = planted(buildStartingState(catalog));
    const withCarry: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD ? { ...field, herbicideCarryover: 0.5 } : field,
      ),
    };
    const session = await sessionFor(withCarry, 'hc-04');
    const result = await call(session, 'scout_field', { fieldId: FIELD });
    expect(result.code).toBe('OK');
    const data = result.data ?? {};
    expect(data['herbicideCarryover']).toBe(0.5);
    expect(data['herbicideCarryoverBand']).toBe('caution');
    expect(data['herbicidePlantBackDays']).toBe(15);
    expect(Number(data['herbicideDaysToSafe'] ?? 0)).toBeGreaterThan(0);
  });

  test('a clean field reports clear, and the carryover alert points at get_field_status', async () => {
    const state = planted(buildStartingState(catalog));
    const session = await sessionFor(state, 'hc-04b');
    const clean = await call(session, 'scout_field', { fieldId: FIELD });
    const cleanData = clean.data ?? {};
    expect(cleanData['herbicideCarryover']).toBe(0);
    expect(cleanData['herbicideCarryoverBand']).toBe('clear');

    const withCarry: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD ? { ...field, herbicideCarryover: 0.6 } : field,
      ),
    };
    const alert = weedManagementAlerts(withCarry).find(
      (candidate) => candidate.id === `weed:${FIELD}:carryover`,
    );
    expect(alert?.enablingTool).toBe('get_field_status');

    const statusSession = await sessionFor(withCarry, 'hc-04c');
    const statusResult = await call(statusSession, 'get_field_status', {
      fieldId: FIELD,
    });
    const statusData = JSON.stringify(statusResult.data ?? {});
    expect(statusData).toContain('herbicideCarryoverBand');
    expect(statusData).toContain('herbicideDaysToSafe');
    expect(statusData).toContain('herbicidePlantBackDays');
  });
});

describe('HC-06 the weedLadder catalog override seam is reachable', () => {
  test('a catalog row prices the ladder and an absent row falls back to constants', () => {
    const state = planted(buildStartingState(catalog));
    const scout = findTool('scout_field');
    if (scout === undefined) throw new TypeError('missing scout_field');
    const shipped = scout.invoke(
      state,
      { fieldId: FIELD },
      { catalog, seed: 'hc-06' },
    );
    expect((shipped.data as Record<string, unknown>)['weedLadderSource']).toBe(
      'catalog',
    );

    const shippedRows = catalog.weedLadder?.rows ?? [];
    const customCatalog = {
      ...catalog,
      weedLadder: {
        schema_version: 1,
        id: 'weed_tool_ladder',
        rows: shippedRows.map((row) =>
          row.tool === 'weeder' ? { ...row, cost_cents_per_acre: 900 } : row,
        ),
      },
    };
    const custom = scout.invoke(
      state,
      { fieldId: FIELD },
      { catalog: customCatalog, seed: 'hc-06' },
    );
    const customData = custom.data as {
      readonly weedLadderSource?: string;
      readonly weedLadder?: readonly {
        readonly tool: string;
        readonly costCentsPerAcre: number;
      }[];
    };
    expect(customData.weedLadderSource).toBe('catalog');
    expect(
      customData.weedLadder?.find((row) => row.tool === 'weeder')
        ?.costCentsPerAcre,
    ).toBe(900);

    const noRow = scout.invoke(
      state,
      { fieldId: FIELD },
      { catalog: { ...catalog, weedLadder: undefined }, seed: 'hc-06' },
    );
    const noRowData = noRow.data as {
      readonly weedLadderSource?: string;
      readonly weedLadder?: readonly {
        readonly tool: string;
        readonly costCentsPerAcre: number;
      }[];
    };
    expect(noRowData.weedLadderSource).toBe('constants');
    expect(
      noRowData.weedLadder?.find((row) => row.tool === 'weeder')
        ?.costCentsPerAcre,
    ).toBe(800);
    expect(
      noRowData.weedLadder?.find((row) => row.tool === 'hoe')?.costCentsPerAcre,
    ).toBe(1400);
  });
});

describe('HC-05 and HC-07 weed activation preflights cash and names the next tool', () => {
  test('an unfunded weeding pass is refused INSUFFICIENT_CASH before binding', async () => {
    const state = planted(withWeeder(buildStartingState(catalog)));
    const session = await sessionFor(state, 'hc-05');
    const started = await call(session, 'start_work_order', {
      fieldId: FIELD,
      operation: 'weed',
      tool: 'weeder',
    });
    expect(started.code).toBe('OK');
    const order = session.run.state.workOrders.find(
      (candidate) => candidate.operation === 'weed',
    );
    expect(order).toBeDefined();
    const drained = postLedgerEntry(
      session.run.state.ledger,
      session.run.state.clock,
      'hc-05 drain',
      [
        {
          accountId: 'crop_protection',
          direction: 'debit',
          amountCents: session.run.state.finance.cashCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: session.run.state.finance.cashCents,
        },
      ],
      'hc-05-drain',
    );
    const broke: FarmState = {
      ...session.run.state,
      finance: {
        ...session.run.state.finance,
        cashCents: 0,
        operatingLineCents: 0,
        debtCents: 0,
      },
      ledger: drained,
    };
    session.run = { ...session.run, state: broke };
    const power = session.run.state.machinery.machines[0]?.machineId;
    const activated = await call(session, 'activate_work_order', {
      id: order?.id,
      machineId: power,
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('INSUFFICIENT_CASH');
    const data = activated.data ?? {};
    expect(Number(data['dueCents'] ?? 0)).toBeGreaterThan(0);
    expect(data['enablingTool']).toBe('borrow_operating_line');
  });

  test('large weeds refuse with WEED_TOO_LARGE_FOR_MECHANICAL naming spray_field', async () => {
    const base = planted(withWeeder(buildStartingState(catalog)));
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD ? { ...field, weedSeedbank: 0.9 } : field,
      ),
    };
    const session = await sessionFor(state, 'hc-07');
    const started = await call(session, 'start_work_order', {
      fieldId: FIELD,
      operation: 'weed',
      tool: 'weeder',
    });
    if (started.code === 'WEED_TOO_LARGE_FOR_MECHANICAL') {
      expect((started.data ?? {})['enablingTool']).toBe('spray_field');
      return;
    }
    expect(started.code).toBe('OK');
    const order = session.run.state.workOrders.find(
      (candidate) => candidate.operation === 'weed',
    );
    const power = session.run.state.machinery.machines[0]?.machineId;
    const activated = await call(session, 'activate_work_order', {
      id: order?.id,
      machineId: power,
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('WEED_TOO_LARGE_FOR_MECHANICAL');
    expect((activated.data ?? {})['enablingTool']).toBe('spray_field');
  });
});
