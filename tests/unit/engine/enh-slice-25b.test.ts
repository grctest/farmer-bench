/** Slice 25b: contract-id filter, microclimate bounds, futures margin readout, waste readouts, automation guards. */
import { beforeAll, describe, expect, test } from 'bun:test';
import { AUTOMATION_ASSET_PROFILES } from '../../../src/farmbench/engine/automation-profiles.ts';
import type { AutomationAssetState } from '../../../src/farmbench/engine/automation-assets.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  FUTURES_INITIAL_MARGIN_RATE,
  type ForwardMarketingContract,
  type FuturesPosition,
  futuresMarkPriceCents,
  type MarketState,
} from '../../../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { AUTOMATION_RULE_KINDS } from '../../../src/farmbench/engine/state/advanced-systems-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  SPILL_REPORT_THRESHOLD_QUANTITY,
  WASTE_COLLECTION_INTERVAL_DAYS,
} from '../../../src/farmbench/engine/waste-system.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-25b]]
let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function baseState(): FarmState {
  return buildStartingState(requireCatalog());
}

interface ToolResultLike {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown = {},
  seed = 'slice-25b',
): ToolResultLike {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} tool missing`);
  return entry.invoke(state, args, { catalog: requireCatalog(), seed });
}

function dataOf<T>(result: { readonly data: unknown }): T {
  return result.data as T;
}

function firstField(state: FarmState): FarmState['fields'][number] {
  const field = state.fields[0];
  if (field === undefined) throw new Error('state has no field');
  return field;
}

function marketOf(state: FarmState): MarketState {
  if (state.market === undefined) throw new Error('state has no market');
  return state.market;
}

function forwardContract(
  id: string,
  overrides: Partial<ForwardMarketingContract> = {},
): ForwardMarketingContract {
  return {
    id,
    cropId: 'corn',
    buyer: 'local-elevator',
    quantity: 1_000,
    unit: 'bu',
    priceCentsPerUnit: 500,
    deliveryYearIndex: 0,
    deliveryDay: 300,
    status: 'open',
    deliveredQuantity: 0,
    shortfallQuantity: 0,
    settlementCents: null,
    ...overrides,
  };
}

const futuresPosition: FuturesPosition = {
  id: 'FUT-SLICE-25B',
  crop: 'corn',
  expiryDay: 300,
  expiryYearIndex: 1,
  quantityBu: 100,
  side: 'long',
  entryPriceCents: 500,
  marginCents: 4_000,
};

function automationAsset(
  id: string,
  overrides: Partial<AutomationAssetState> = {},
): AutomationAssetState {
  return {
    id,
    kind: 'security_camera',
    installedYearIndex: 0,
    installedDay: 1,
    conditionPct: 100,
    ...overrides,
  };
}

interface SpillRow {
  readonly reportStatus: {
    readonly reportable: boolean;
    readonly threshold: number;
  };
}

interface MicroclimateProfile {
  readonly microclimate: { readonly frostPocketOffsetC: number };
}

interface WasteStatusRow {
  readonly collectionDay: number;
  readonly collectionDaySource: string;
}

interface OutageReportData {
  readonly cause: string;
  readonly outageDaysRemaining: number;
  readonly ignoredArgs?: readonly string[];
}

describe('forward contract readout', () => {
  test('FWD-A3 a contract id filter returns exactly that contract', () => {
    const base = baseState();
    const state: FarmState = {
      ...base,
      market: {
        ...marketOf(base),
        contracts: [
          forwardContract('C-1'),
          forwardContract('C-2'),
          forwardContract('C-3', { status: 'settled' }),
        ],
      },
    };
    const targeted = dataOf<{ contracts: readonly { id: string }[] }>(
      invoke('get_contract_terms', state, { contractId: 'C-2' }),
    );
    expect(targeted.contracts.map((row) => row.id)).toEqual(['C-2']);

    const all = dataOf<{ contracts: readonly { id: string }[] }>(
      invoke('get_contract_terms', state, {}),
    );
    expect(all.contracts.map((row) => row.id)).toEqual(['C-1', 'C-2', 'C-3']);
  });
});

describe('field microclimate bounds', () => {
  test('M4 the setter clamps the frost-pocket offset', () => {
    const state = baseState();
    const field = firstField(state);
    const cold = invoke('set_field_microclimate', state, {
      fieldId: field.id,
      frostPocketOffsetC: -5,
    });
    expect(cold.code).toBe('OK');
    const coldProfile = dataOf<MicroclimateProfile>(cold).microclimate;
    expect(coldProfile.frostPocketOffsetC).toBe(-3);

    const held = invoke('set_field_microclimate', cold.state, {
      fieldId: field.id,
      frostPocketOffsetC: 2,
    });
    const heldProfile = dataOf<MicroclimateProfile>(held).microclimate;
    expect(heldProfile.frostPocketOffsetC).toBe(2);
  });
});

describe('futures position readout', () => {
  test('FUT-03 posted margin is distinct from the at-mark readout', () => {
    const base = baseState();
    const market: MarketState = {
      ...marketOf(base),
      positions: [futuresPosition],
    };
    const state: FarmState = { ...base, market };
    const row = dataOf<{ positions: readonly Record<string, unknown>[] }>(
      invoke('get_futures_positions', state),
    ).positions[0];
    if (row === undefined) throw new Error('position row missing');
    const markCents = futuresMarkPriceCents(
      market,
      futuresPosition,
      state.clock.yearIndex,
      state.clock.day,
    );
    expect(row['marginCents']).toBe(futuresPosition.marginCents);
    expect(row['marginBasis']).toBe('mark');
    expect(row['initialMarginAtMarkCents']).toBe(
      Math.round(
        markCents * futuresPosition.quantityBu * FUTURES_INITIAL_MARGIN_RATE,
      ),
    );
    expect('initialMarginCents' in row).toBe(false);
  });
});

describe('waste readouts', () => {
  test('WD-05 collectionDay defaults to the state-derived due day', () => {
    const state = baseState();
    const derived = dataOf<WasteStatusRow>(
      invoke('get_waste_status', state, {}),
    );
    expect(derived.collectionDay).toBe(WASTE_COLLECTION_INTERVAL_DAYS);
    expect(derived.collectionDaySource).toBe('published_interval');

    const withPickup: FarmState = {
      ...state,
      clock: { ...state.clock, day: 3 },
      extendedSystems: {
        ...state.extendedSystems,
        waste: {
          lastCollectionDay: 1,
          lastCollectionYearIndex: state.clock.yearIndex,
        },
      },
    };
    const scheduled = dataOf<WasteStatusRow>(
      invoke('get_waste_status', withPickup, {}),
    );
    expect(scheduled.collectionDay).toBe(1 + WASTE_COLLECTION_INTERVAL_DAYS);
    expect(scheduled.collectionDaySource).toBe('state_last_collection');

    const invalid = invoke('get_waste_status', state, { collectionDay: 0 });
    expect(invalid.code).toBe('VALIDATION_ERROR');
    const forged = invoke('get_waste_status', state, { day: 2 });
    expect(forged.code).toBe('VALIDATION_ERROR');
  });

  test('WD-09 spill status resolves reportability', () => {
    const below = invoke('record_spill', baseState(), {
      material: 'pesticide_rinsate',
      quantity: 0.5,
      unit: 'L',
    });
    expect(below.code).toBe('OK');
    const belowSpill = dataOf<{ spills: readonly SpillRow[] }>(
      invoke('get_spill_status', below.state),
    ).spills[0];
    expect(belowSpill?.reportStatus).toEqual({
      reportable: false,
      threshold: SPILL_REPORT_THRESHOLD_QUANTITY,
    });

    const above = invoke('record_spill', baseState(), {
      material: 'pesticide_rinsate',
      quantity: SPILL_REPORT_THRESHOLD_QUANTITY + 1,
      unit: 'L',
    });
    expect(above.code).toBe('OK');
    const aboveSpill = dataOf<{ spills: readonly SpillRow[] }>(
      invoke('get_spill_status', above.state),
    ).spills[0];
    expect(aboveSpill?.reportStatus.reportable).toBe(true);
    const stored = above.state.extendedSystems?.waste?.spills?.[0];
    expect(stored?.reportingThresholdStatus).toBe('unconfigured');
  });
});

describe('automation tool contracts', () => {
  test('NEW-01 servicing a full-condition asset is refused', () => {
    const base = baseState();
    const healthy: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 10_000_000 },
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: { assets: [automationAsset('AUTO-SLICE-1')] },
      },
    };
    const cashBefore = healthy.finance.cashCents;
    const refused = invoke('service_automation', healthy, {
      assetId: 'AUTO-SLICE-1',
    });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(dataOf<{ reason?: string }>(refused).reason).toBe(
      'NO_REPAIR_NEEDED',
    );
    expect(refused.state.finance.cashCents).toBe(cashBefore);
    const refusedAsset =
      refused.state.extendedSystems?.automationAssets?.assets[0];
    expect(refusedAsset?.conditionPct).toBe(100);

    const worn: FarmState = {
      ...healthy,
      extendedSystems: {
        ...healthy.extendedSystems,
        automationAssets: {
          assets: [automationAsset('AUTO-SLICE-1', { conditionPct: 50 })],
        },
      },
    };
    const serviced = invoke('service_automation', worn, {
      assetId: 'AUTO-SLICE-1',
    });
    expect(serviced.code).toBe('OK');
    expect(dataOf<{ costCents: number }>(serviced).costCents).toBe(
      Math.round(
        AUTOMATION_ASSET_PROFILES['security_camera'].annualMaintenanceCents / 2,
      ),
    );
    const servicedAsset =
      serviced.state.extendedSystems?.automationAssets?.assets[0];
    expect(servicedAsset?.conditionPct).toBe(100);
  });

  test('NEW-01 set_automation publishes every rule kind', () => {
    const description = findTool('set_automation')?.description ?? '';
    expect(AUTOMATION_RULE_KINDS.length).toBeGreaterThan(0);
    for (const kind of AUTOMATION_RULE_KINDS) {
      expect(description).toContain(kind);
    }
  });
});

describe('grid outage reporting', () => {
  test('M1 an extend keeps the cause and reports the override', () => {
    const first = invoke('report_grid_outage', baseState(), {
      days: 5,
      cause: 'storm',
    });
    expect(first.code).toBe('OK');
    const extended = invoke('report_grid_outage', first.state, {
      days: 3,
      cause: 'hail',
      extend: true,
    });
    expect(extended.code).toBe('OK');
    const data = dataOf<OutageReportData>(extended);
    expect(data.cause).toBe('storm');
    expect(data.outageDaysRemaining).toBe(5);
    expect(data.ignoredArgs).toEqual(['cause']);

    const clean = invoke('report_grid_outage', baseState(), {
      days: 2,
      cause: 'hail',
    });
    expect(clean.code).toBe('OK');
    const cleanData = dataOf<{ ignoredArgs?: readonly string[] }>(clean);
    expect(cleanData.ignoredArgs).toBeUndefined();
  });
});
