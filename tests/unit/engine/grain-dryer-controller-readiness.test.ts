/** Regression tests for the grain_dryer_controller entity-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import { buyAutomationAsset } from '../../../src/farmbench/engine/automation-assets.ts';
import { applyAutomationEffect } from '../../../src/farmbench/engine/automation-effects.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { fuelDeliveryCostCents } from '../../../src/farmbench/engine/fuel-pricing.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { storageToolEntries } from '../../../src/farmbench/tools/registry/storage.ts';
import { exportToolSchemas } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function nightClock(clock: FarmState['clock']): FarmState['clock'] {
  return { ...clock, phase: 'night' };
}

function withExtraAcres(state: FarmState, extraAcres: number): FarmState {
  const template = state.fields[0];
  if (template === undefined) throw new TypeError('missing opening field');
  const { gridRef: _gridRef, ...rest } = template;
  void _gridRef;
  return {
    ...state,
    fields: [...state.fields, { ...rest, id: 'F-002', acres: extraAcres }],
  };
}

function manageStorage(state: FarmState, args: Record<string, unknown>) {
  const entry = storageToolEntries.find(
    (candidate) => candidate.tool.name === 'manage_storage',
  );
  if (entry === undefined) throw new TypeError('missing manage_storage tool');
  return entry.tool.invoke(state, args, { catalog, seed: 'gdc-probe' });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

describe('GDC-F1 Night overflow fuel matches the manual drying authority', () => {
  const dryer = {
    id: 'DRYER-F1',
    capacityBuPerHour: 500,
    fuelLitresPerBu: 0.02,
    airTemperatureC: 60,
  };
  const nightHours = 9;
  const acceptedBu = 500 * nightHours;

  function overflowState(quantity: number): FarmState {
    const base = baseState();
    return {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-F1',
          productId: 'corn',
          quantity,
          unit: 'bu',
          valueCents: quantity * 500,
          moisturePct: 20,
          grade: 'high moisture',
        },
      ],
      dryer,
    };
  }

  test('a 7,000 bu lot bills the accepted 4,500 bu at full points like dry_batch', () => {
    const state = overflowState(7_000);
    const night = applyAutomationEffect(
      state,
      'grain_dryer_controller',
      state.clock,
    );
    const nightFuelPosting = night.state.ledger.postings
      .filter((posting) =>
        posting.entries.some((entry) => entry.accountId === 'fuel_expense'),
      )
      .at(-1);
    const nightFuelCents = nightFuelPosting?.entries.find(
      (entry) => entry.accountId === 'fuel_expense',
    )?.amountCents;
    const expectedGallons = acceptedBu * 5 * 0.02;
    const expectedCents = fuelDeliveryCostCents(
      Math.round(expectedGallons * 3.785411784),
    );
    expect(nightFuelCents).toBe(expectedCents);

    const manual = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-F1',
      targetMoisturePct: 15,
      availableHours: nightHours,
    });
    expect(manual.code).toBe('CAPACITY_EXCEEDED');
    expect(dataOf(manual)['acceptedBu']).toBe(acceptedBu);
    expect(dataOf(manual)['fuelGallons']).toBe(expectedGallons);
    expect(dataOf(manual)['fuelCostCents']).toBe(nightFuelCents);
  });

  test('a 1,000 bu lot with no overflow is unchanged and matches dry_batch', () => {
    const state = overflowState(1_000);
    const night = applyAutomationEffect(
      state,
      'grain_dryer_controller',
      state.clock,
    );
    const nightFuelPosting = night.state.ledger.postings
      .filter((posting) =>
        posting.entries.some((entry) => entry.accountId === 'fuel_expense'),
      )
      .at(-1);
    const nightFuelCents = nightFuelPosting?.entries.find(
      (entry) => entry.accountId === 'fuel_expense',
    )?.amountCents;
    const manual = manageStorage(state, {
      action: 'dry_batch',
      lotId: 'L-F1',
      targetMoisturePct: 15,
    });
    expect(manual.code).toBe('OK');
    expect(dataOf(manual)['fuelGallons']).toBe(1_000 * 5 * 0.02);
    expect(dataOf(manual)['fuelCostCents']).toBe(nightFuelCents);
  });

  test('an already-dry lot posts no fuel', () => {
    const state = {
      ...overflowState(1_000),
      inventory: overflowState(1_000).inventory.map((lot) =>
        lot.id === 'L-F1' ? { ...lot, moisturePct: 14 } : lot,
      ),
    };
    const postingsBefore = state.ledger.postings.length;
    const night = applyAutomationEffect(
      state,
      'grain_dryer_controller',
      state.clock,
    );
    expect(night.state.ledger.postings).toHaveLength(postingsBefore);
  });
});

describe('GDC-F2 SCALE_NOT_MET names an acreage-raising tool', () => {
  test('the refusal names create_lease and the 40 ac opening can buy once', async () => {
    const run = await createRun({ seed: 'gdc-f2' });
    const base = baseState();
    const small: FarmState = { ...base, fields: [] };
    const refused = await invokeTool(
      createSession({ ...run, state: small }),
      'buy_automation',
      { assetKind: 'grain_dryer_controller' },
    );
    expect(refused.code).toBe('SCALE_NOT_MET');
    expect(dataOf(refused)['enablingTool']).toBe('create_lease');

    const opening = await invokeTool(
      createSession({ ...run, state: base }),
      'buy_automation',
      { assetKind: 'grain_dryer_controller' },
    );
    expect(opening.code).toBe('OK');
  });
});

describe('GDC-F3 / GDC-F5 notice recovery hints point at actionable tools', () => {
  test('AUTOMATION_NO_CASH maps to borrow_operating_line', () => {
    expect(noticeEnablingTool('AUTOMATION_NO_CASH')).toBe(
      'borrow_operating_line',
    );
  });

  test('a cash-poor drying Night carries the enabling tool on the notice', () => {
    const base = baseState();
    const state: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 0 },
      inventory: [
        ...base.inventory,
        {
          id: 'L-POOR',
          productId: 'corn',
          quantity: 1_000,
          unit: 'bu',
          valueCents: 500_000,
          moisturePct: 20,
        },
      ],
      dryer: {
        id: 'DRYER-POOR',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
      },
    };
    const result = applyAutomationEffect(
      state,
      'grain_dryer_controller',
      state.clock,
    );
    expect(result.notes[0]?.code).toBe('AUTOMATION_NO_CASH');
    expect(result.notes[0]?.enablingTool).toBe('borrow_operating_line');
  });

  test('a short dryer tank carries the refuel enabling tool on the notice', () => {
    const base = baseState();
    const state: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-TANK',
          productId: 'corn',
          quantity: 1_000,
          unit: 'bu',
          valueCents: 500_000,
          moisturePct: 20,
        },
      ],
      dryer: {
        id: 'DRYER-TANK',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        fuelGallonsAvailable: 1,
      },
    };
    const result = applyAutomationEffect(
      state,
      'grain_dryer_controller',
      state.clock,
    );
    expect(result.notes[0]?.code).toBe('AUTOMATION_NO_DRYER_FUEL');
    expect(result.notes[0]?.enablingTool).toBe('manage_storage');
  });

  test('dryer service and fuel notices map to manage_storage', () => {
    expect(noticeEnablingTool('AUTOMATION_DRYER_UNSERVICED')).toBe(
      'manage_storage',
    );
    expect(noticeEnablingTool('AUTOMATION_NO_DRYER_FUEL')).toBe(
      'manage_storage',
    );
    expect(noticeEnablingTool('AUTOMATION_SERVICE_DUE')).toBe(
      'service_automation',
    );
  });

  test('manage_storage action=repair_dryer restores an out-of-service dryer', () => {
    const state: FarmState = {
      ...baseState(),
      dryer: {
        id: 'DRYER-BROKEN',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        outOfService: true,
        conditionPct: 0,
      },
    };
    const repaired = manageStorage(state, { action: 'repair_dryer' });
    expect(repaired.code).toBe('OK');
    expect(dataOf(repaired)['costCents']).toBe(15_000);
    expect(repaired.state.dryer?.outOfService).toBeUndefined();
    expect(repaired.state.dryer?.conditionPct).toBe(100);
    expect(repaired.state.finance.cashCents).toBe(
      state.finance.cashCents - 15_000,
    );
    const again = manageStorage(repaired.state, { action: 'repair_dryer' });
    expect(again.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(again)['reason']).toBe('NO_REPAIR_NEEDED');
  });

  test('repair_dryer with no cash names the operating line', () => {
    const state: FarmState = {
      ...baseState(),
      dryer: {
        id: 'DRYER-BROKEN',
        capacityBuPerHour: 500,
        fuelLitresPerBu: 0.02,
        outOfService: true,
      },
      finance: { ...baseState().finance, cashCents: 0 },
    };
    const refused = manageStorage(state, { action: 'repair_dryer' });
    expect(refused.code).toBe('INSUFFICIENT_FUNDS');
    expect(dataOf(refused)['enablingTool']).toBe('borrow_operating_line');
  });
});

describe('GDC-F4 snake-case asset_id is admitted and binds', () => {
  test('set_automation exposes asset_id and binds an installed asset', async () => {
    const setschema = exportToolSchemas().find(
      (entry) => entry.name === 'set_automation',
    );
    const properties = setschema?.inputSchema['properties'] as
      | Record<string, unknown>
      | undefined;
    expect(properties?.['asset_id']).toBeDefined();

    const run = await createRun({ seed: 'gdc-f4' });
    const rich = withExtraAcres(baseState(), 80);
    const bought = buyAutomationAsset(
      rich,
      'grain_dryer_controller',
      undefined,
      rich.clock,
    );
    expect(bought.ok).toBe(true);
    const assetId = bought.assetId;
    if (assetId === undefined) throw new TypeError('missing asset id');

    const session = createSession({ ...run, state: bought.state });
    const bound = await invokeTool(session, 'set_automation', {
      ruleType: 'overnight_work_continuation',
      asset_id: assetId,
    });
    expect(bound.code).toBe('OK');
    const camel = await invokeTool(
      createSession({ ...run, state: bought.state }),
      'set_automation',
      {
        ruleType: 'overnight_work_continuation',
        assetId,
        ruleId: 'RULE-GDC-CAMEL',
      },
    );
    expect(camel.code).toBe('OK');
    const unknown = await invokeTool(session, 'set_automation', {
      ruleType: 'overnight_work_continuation',
      asset_id: 'AUTO-ASSET-MISSING',
    });
    expect(unknown.code).toBe('NOT_FOUND');
  });

  test('sell_automation admits asset_id', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'sell_automation',
    );
    const properties = schema?.inputSchema['properties'] as
      | Record<string, unknown>
      | undefined;
    expect(properties?.['asset_id']).toBeDefined();
  });
});

describe('GDC-F6 observation completeness', () => {
  test('get_automation_status publishes lastNight and the advisory names a tool', async () => {
    const run = await createRun({ seed: 'gdc-f6' });
    const status = await invokeTool(
      createSession(run),
      'get_automation_status',
      {},
    );
    expect(status.code).toBe('OK');
    expect(Object.hasOwn(dataOf(status), 'lastNight')).toBe(true);

    const base = baseState();
    const withRule: FarmState = {
      ...base,
      automation: {
        rules: [
          {
            id: 'AUTO-overnight_work_continuation',
            kind: 'overnight_work_continuation',
            enabled: true,
            createdYearIndex: base.clock.yearIndex,
            createdDay: base.clock.day,
          },
        ],
      },
    };
    const night = runNightAutomations(withRule, nightClock(withRule.clock));
    const advisory = night.state.notices.find(
      (notice) => notice.code === 'AUTOMATION_RULE_ADVISORY',
    );
    expect(advisory).toBeDefined();
    expect(advisory?.enablingTool).toBe('buy_automation');
    expect(noticeEnablingTool('AUTOMATION_RULE_ADVISORY')).toBe(
      'set_automation',
    );
  });
});
