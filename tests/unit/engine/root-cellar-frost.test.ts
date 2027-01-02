/** Regression tests for root-cellar frost exposure (prompt 62). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyRootFrostExposure } from '../../../src/farmbench/engine/crop-quality.ts';
import {
  createRun,
  type FarmRun,
} from '../../../src/farmbench/engine/facade.ts';
import {
  contractSaleRefusal,
  rootStorageSettlementDock,
  settledLotPriceCents,
} from '../../../src/farmbench/engine/market-sale-paths.ts';
import type {
  FarmState,
  InventoryLotState,
} from '../../../src/farmbench/engine/state/types.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-root-storage-cellar]]
const catalog = await loadCatalogBundle();
const SEED = '1';
const SUB_ZERO_DAY = 276;
const LOT_ID = 'L-FROST-TEST';

function potatoLot(day: number): InventoryLotState {
  return {
    id: LOT_ID,
    productId: 'potato',
    quantity: 1000,
    unit: 'cwt',
    valueCents: 1_200_000,
    grade: 'US No. 1',
    storageQuality: {
      cropId: 'potato',
      handlingClass: 'root',
      curingDays: 14,
      storability: 0.86,
      storageLossPct: 0,
      storedYearIndex: 0,
      storedDay: day,
      ventilationOn: true,
    },
  };
}

async function sessionAt(day: number): Promise<ToolSession> {
  const created = await createRun({ seed: SEED, catalog });
  const clock = {
    ...created.state.clock,
    yearIndex: 0,
    day,
    phase: 'morning' as const,
    ticks: (day - 1) * 4,
  };
  const state: FarmState = {
    ...created.state,
    clock,
    inventory: [...created.state.inventory, potatoLot(day)],
  };
  const run: FarmRun = { ...created, state };
  return createSession(run);
}

function lotOf(session: ToolSession): InventoryLotState | undefined {
  return session.run.state.inventory.find((lot) => lot.id === LOT_ID);
}

async function runNightOf(session: ToolSession) {
  await invokeTool(session, 'end_phase', {});
  await invokeTool(session, 'end_phase', {});
  return invokeTool(session, 'end_phase', {});
}

describe('root-cellar frost exposure', () => {
  test('a sub-zero night without a frost event still shrinks an unprotected lot', async () => {
    const session = await sessionAt(SUB_ZERO_DAY);
    await invokeTool(session, 'store_root_crop', {
      lotId: LOT_ID,
      temperatureC: 7,
      relativeHumidityPct: 92,
    });
    const before = lotOf(session)?.quantity ?? 0;
    await runNightOf(session);
    const after = lotOf(session);
    const lossPct = dailyWeather(SEED, SUB_ZERO_DAY).tMinC;
    expect(lossPct).toBeLessThan(0);
    expect(after?.quantity).toBeLessThan(before);
    expect(after?.storageQuality?.storageLossPct).toBeGreaterThan(0);
    expect(after?.storageQuality?.settledLossPct).toBe(
      after?.storageQuality?.storageLossPct,
    );
    const notice = session.run.state.notices.find(
      (entry) => entry.code === 'ROOT_FROST_EXPOSURE',
    );
    expect(notice?.enablingTool).toBe('manage_storage');
  }, 30_000);

  test('an undelivered uncontracted potato sell_spot hits the delivery gate and contract refusal is registered', async () => {
    const session = await sessionAt(SUB_ZERO_DAY);
    await invokeTool(session, 'store_root_crop', { lotId: LOT_ID });
    await invokeTool(session, 'end_phase', {});
    await invokeTool(session, 'end_phase', {});
    const result = await invokeTool(session, 'sell_spot', {
      crop: 'potato',
      lotId: LOT_ID,
      quantity: 1000,
    });
    expect(result.ok).toBe(false);
    // Standard runs now enforce physical delivery (F24-15), so the delivery
    // gate precedes the strict contract gate on an undelivered lot.
    expect(result.code).toBe('DELIVERY_REQUIRED');
    expect((result.data as { enablingTool?: string }).enablingTool).toBe(
      'haul_load',
    );
    expect(contractSaleRefusal({ contracts: [], cropId: 'potato' })).toEqual({
      code: 'NO_CONTRACT',
      reason:
        'potato requires a signed open buyer contract before it can be sold',
      crop: 'potato',
      enablingTool: 'sign_marketing_contract',
    });
    expect(session.harnessErrors).toHaveLength(0);
  }, 30_000);

  test('frost loss is not double-docked at settlement', () => {
    expect(
      rootStorageSettlementDock({
        storageLossPct: 0.034,
        settledLossPct: 0.034,
      }),
    ).toBe(0);
    expect(rootStorageSettlementDock({ storageLossPct: 0.034 })).toBeCloseTo(
      0.034,
    );
    const clock = { ...createRunClock() };
    const lot = potatoLot(SUB_ZERO_DAY);
    const exposedResult = applyRootFrostExposure([lot], {
      tMinC: -6.8,
      active: true,
      clock,
    });
    const exposed = exposedResult.lots[0];
    if (exposed === undefined) throw new Error('exposed lot missing');
    const protectedPricing = settledLotPriceCents({
      cropId: 'potato',
      quantity: 1000,
      valueCents: 1_200_000,
      grade: 'US No. 1',
      basePriceCentsPerUnit: 1197,
      marketPriceCentsPerUnit: 1197,
      hasStateSignedBuyer: true,
      storageQuality: { clampCondition: 'protected' },
    });
    const exposedPricing = settledLotPriceCents({
      cropId: 'potato',
      quantity: exposed.quantity,
      valueCents: exposed.valueCents,
      grade: 'US No. 1',
      basePriceCentsPerUnit: 1197,
      marketPriceCentsPerUnit: 1197,
      hasStateSignedBuyer: true,
      storageQuality: exposed.storageQuality,
    });
    expect(exposedPricing.priceCentsPerUnit).toBe(
      protectedPricing.priceCentsPerUnit,
    );
    expect(exposedPricing.totalPayableCents).toBe(
      Math.round(
        (protectedPricing.totalPayableCents ?? 0) * (exposed.quantity / 1000),
      ),
    );
  });

  test('root storage observation publishes conditions, threshold and risk', async () => {
    const session = await sessionAt(SUB_ZERO_DAY);
    await invokeTool(session, 'store_root_crop', {
      lotId: LOT_ID,
      temperatureC: 7,
      relativeHumidityPct: 92,
      ventilationOn: true,
    });
    const observed = await invokeTool(session, 'get_observation', {});
    const v6 = ((observed.data as { v6?: Record<string, unknown> }).v6 ??
      {}) as Record<string, unknown>;
    const lotRows = v6.rootLotQuality as Array<Record<string, unknown>>;
    const row = lotRows[0];
    if (row === undefined) throw new Error('rootLotQuality row missing');
    expect(typeof row['holdingTempC']).toBe('number');
    expect(typeof row['holdingRhPct']).toBe('number');
    expect(row['climateSource']).toBe('derived');
    expect(row['ventilationOn']).toBe(true);
    expect(row['clampCondition']).toBeNull();
    expect(row['enablingTool']).toBe('manage_storage');
    const riskRows = v6.rootFrostRisk as Array<Record<string, unknown>>;
    const risk = riskRows[0];
    if (risk === undefined) throw new Error('rootFrostRisk row missing');
    expect(risk['thresholdC']).toBe(0);
    expect(risk['tMinC']).toBe(dailyWeather(SEED, SUB_ZERO_DAY).tMinC);
    expect(risk['exposurePct']).toBeGreaterThan(0);
    expect(risk['frostProtected']).toBe(false);
    expect((risk['alert'] as { severity?: string }).severity).toBe('medium');
  });

  test('configure_root_store echoes clamp protection args as ignored', async () => {
    const session = await sessionAt(SUB_ZERO_DAY);
    await invokeTool(session, 'store_root_crop', { lotId: LOT_ID });
    const result = await invokeTool(session, 'configure_root_store', {
      lotId: LOT_ID,
      temperatureC: 7,
      relativeHumidityPct: 92,
      clampCondition: 'protected',
      frostProtection: true,
    });
    expect(result.ok).toBe(true);
    const ignored = (result.data as { ignoredArgs?: string[] }).ignoredArgs ?? [];
    expect(ignored).toContain('frostProtection');
    expect(ignored).toContain('clampCondition');
    expect(ignored).toContain('temperatureC');
    expect(ignored).toContain('relativeHumidityPct');
    expect((result.data as { enablingTool?: string }).enablingTool).toBe(
      'manage_storage',
    );
    expect(lotOf(session)?.storageQuality?.clampCondition).toBeUndefined();
  });
});

function createRunClock() {
  return {
    yearIndex: 0,
    day: SUB_ZERO_DAY,
    phase: 'night' as const,
    ticks: (SUB_ZERO_DAY - 1) * 4 + 3,
  };
}
