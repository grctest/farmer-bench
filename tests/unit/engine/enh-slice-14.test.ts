/**
 * Batch slice 14: perennial care-season identity, bounded yield history, and
 * infrastructure failure/notice recovery.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { validatePastureAssignment } from '../../../src/farmbench/engine/housing.ts';
import {
  addInfrastructureAsset,
  advanceInfrastructureNight,
  INFRASTRUCTURE_ASSET_KINDS,
  type InfrastructureAssetKind,
  inspectInfrastructureAsset,
  MAX_FLOOD_EXPOSURE_DAMAGE_PCT,
  MAX_STORM_STRUCTURE_DAMAGE_PCT,
  repairInfrastructureAsset,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  establishBlock,
  harvestBlock,
  perennialBlockAlerts,
  perennialBlockFactor,
  pruneBlock,
  sellPerennialFruitLot,
} from '../../../src/farmbench/engine/perennial-blocks.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { cropAnimalExpansionToolEntries } from '../../../src/farmbench/tools/registry/crop-animal-expansion.ts';
import { perennialBlockToolEntries } from '../../../src/farmbench/tools/registry/perennial-blocks.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-14]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function base(): FarmState {
  const state = buildStartingState(catalog);
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Test working capital',
    [
      { accountId: 'cash', direction: 'debit', amountCents: 100_000_000 },
      {
        accountId: 'owner_equity',
        direction: 'credit',
        amountCents: 100_000_000,
      },
    ],
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

function establish(
  state: FarmState,
  cropId: 'apple' | 'grape',
  clock = state.clock,
): FarmState {
  const result = establishBlock(state, FIELD, cropId, 'open_center', clock);
  if (!result.ok) throw new TypeError('establish failed');
  return result.state;
}

function fieldOf(state: FarmState) {
  const field = state.fields.find((candidate) => candidate.id === FIELD);
  if (field === undefined) throw new TypeError('missing field');
  return field;
}

function blockOf(state: FarmState) {
  const block = fieldOf(state).perennialBlock;
  if (block === undefined) throw new TypeError('missing block');
  return block;
}

function failAsset(state: FarmState, clock = state.clock): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      infrastructure: {
        assets: (state.extendedSystems?.infrastructure?.assets ?? []).map(
          (asset) =>
            asset.id === 'IF-PUMP'
              ? {
                  ...asset,
                  failed: true,
                  failedYearIndex: clock.yearIndex,
                  failedDay: clock.day,
                }
              : asset,
        ),
      },
    },
  };
}

function withFailedAsset(
  kind: InfrastructureAssetKind = 'pump',
  conditionPct = 50,
): FarmState {
  const state = base();
  return failAsset(
    addInfrastructureAsset(state, {
      id: 'IF-PUMP',
      kind,
      fieldId: FIELD,
      conditionPct,
      repairCostCents: 1_000,
    }),
  );
}

function assetOf(state: FarmState) {
  const asset = state.extendedSystems?.infrastructure?.assets.find(
    (candidate) => candidate.id === 'IF-PUMP',
  );
  if (asset === undefined) throw new TypeError('missing asset');
  return asset;
}

function failureNoticeCount(state: FarmState): number {
  return state.notices.filter((notice) =>
    notice.code.startsWith('INFRASTRUCTURE_FAILED'),
  ).length;
}

describe('perennial care seasons across New Year', () => {
  test('a prune on day 355 still counts on day 10 of the next year', () => {
    const state = base();
    const pruneClock = { ...state.clock, day: 355 };
    const established = establish(state, 'grape', pruneClock);
    const pruned = pruneBlock(established, FIELD, pruneClock);
    expect(pruned.ok).toBe(true);
    if (!pruned.ok) throw new TypeError('prune failed');

    const nextYear = {
      ...state.clock,
      day: 10,
      yearIndex: state.clock.yearIndex + 1,
    };
    expect(pruneBlock(pruned.state, FIELD, nextYear)).toEqual({
      ok: false,
      code: 'PRECONDITION_FAILED',
    });
    const prunedFactor = perennialBlockFactor(
      fieldOf(pruned.state),
      nextYear,
      'season',
    );
    const unprunedFactor = perennialBlockFactor(
      fieldOf(established),
      nextYear,
      'season',
    );
    // The unpruned penalty must not come back just because the year rolled.
    expect(prunedFactor).toBeGreaterThan(unprunedFactor);
    // The next dormant season opens a new prune.
    const nextSeason = { ...nextYear, day: 355 };
    expect(pruneBlock(pruned.state, FIELD, nextSeason).ok).toBe(true);
  });

  test('alerts name the next opening in the current year until a window passes', () => {
    const state = establish(base(), 'apple');
    const inDormancyGap = { ...state, clock: { ...state.clock, day: 100 } };
    const prune = perennialBlockAlerts(inDormancyGap).find((alert) =>
      alert.id.includes(':prune:'),
    );
    expect(prune?.nextOpenDay).toBe(350);
    expect(prune?.nextOpenYearIndex).toBe(inDormancyGap.clock.yearIndex);

    const afterThinWindow = { ...state, clock: { ...state.clock, day: 200 } };
    const thin = perennialBlockAlerts(afterThinWindow).find((alert) =>
      alert.id.includes(':thin:'),
    );
    expect(thin?.nextOpenDay).toBe(100);
    expect(thin?.nextOpenYearIndex).toBe(afterThinWindow.clock.yearIndex + 1);
  });

  test('skipped-year backfill keeps the current harvest record', () => {
    const state = establish(base(), 'apple');
    const lateClock = { ...state.clock, yearIndex: 10, day: 200 };
    const harvested = harvestBlock(state, FIELD, lateClock, 'backfill');
    expect(harvested.ok).toBe(true);
    if (!harvested.ok) throw new TypeError('harvest failed');
    const history = blockOf(harvested.state).yieldHistory;
    expect(history).toHaveLength(4);
    expect(
      history.some(
        (entry) =>
          entry.year === lateClock.yearIndex &&
          entry.skipped !== true &&
          entry.advisory !== true,
      ),
    ).toBe(true);

    const lotId = harvested.data['lotId'] as string;
    const sold = sellPerennialFruitLot(harvested.state, lotId, lateClock);
    expect(sold.ok).toBe(true);
    if (!sold.ok) throw new TypeError('sale failed');
    expect(harvestBlock(sold.state, FIELD, lateClock, 'backfill')).toEqual({
      ok: false,
      code: 'ALREADY_HARVESTED',
    });
  });
});

describe('infrastructure failure recovery', () => {
  test('an inspection-detected failure applies the condition penalty once', () => {
    const state = base();
    const added = addInfrastructureAsset(state, {
      id: 'IF-PUMP',
      kind: 'pump',
      fieldId: FIELD,
      conditionPct: 50,
      dueDay: 1,
      repairCostCents: 1_000,
    });
    const clock = { ...added.clock, day: 365 };
    let failedState: FarmState | undefined;
    let failedCondition: number | undefined;
    for (let index = 0; index < 200; index += 1) {
      const result = inspectInfrastructureAsset(
        { ...added, clock },
        'IF-PUMP',
        `inspect-${index}`,
      );
      if (result.failed) {
        failedState = result.state;
        failedCondition = result.asset.conditionPct;
        break;
      }
    }
    expect(failedState).toBeDefined();
    expect(failedCondition).toBe(35);
    if (failedState === undefined) throw new TypeError('no failure draw');
    let repeated = failedState;
    for (let index = 0; index < 50; index += 1) {
      repeated = inspectInfrastructureAsset(
        repeated,
        'IF-PUMP',
        `repeat-${index}`,
      ).state;
    }
    expect(assetOf(repeated).conditionPct).toBe(35);
  });

  test('failure notices are once per asset per year and renew after repair', () => {
    const state = withFailedAsset();
    const clock = { ...state.clock, day: 200, phase: 'night' as const };
    const first = advanceInfrastructureNight(
      { ...state, clock },
      clock,
      'infra-notices',
    );
    expect(failureNoticeCount(first)).toBe(2);
    const second = advanceInfrastructureNight(first, clock, 'infra-notices');
    expect(failureNoticeCount(second)).toBe(2);

    const repaired = repairInfrastructureAsset(first, 'IF-PUMP', clock);
    expect(assetOf(repaired).lastFailureNoticeYearIndex).toBeUndefined();
    const refailed = failAsset(repaired, clock);
    const third = advanceInfrastructureNight(refailed, clock, 'infra-notices');
    expect(failureNoticeCount(third)).toBe(4);
  });

  test('pasture rejection names the registered repair tool', () => {
    // Pasture access is gated by the access assets (fence/gate), not by a
    // pump, so this exercises a failed gate.
    const state = withFailedAsset('gate');
    const result = validatePastureAssignment(state, FIELD, 1);
    expect(result.ok).toBe(false);
    expect(result.code).toBe('PASTURE_ASSET_FAILED');
    expect(result.enablingTool).toBe('repair_infrastructure_asset');
    expect(findTool('repair_infrastructure_asset')).toBeDefined();
  });

  test('damage caps are published and registration describes every kind', () => {
    expect(MAX_STORM_STRUCTURE_DAMAGE_PCT).toBe(40);
    expect(MAX_FLOOD_EXPOSURE_DAMAGE_PCT).toBe(15);
    const tool = findTool('register_infrastructure_asset');
    if (tool === undefined) throw new TypeError('missing registration tool');
    for (const kind of INFRASTRUCTURE_ASSET_KINDS) {
      expect(tool.description).toContain(kind);
    }
  });
});

describe('tool ordering', () => {
  test('perennial order keys are unique against the expansion registry', () => {
    const expansionOrders = new Set(
      cropAnimalExpansionToolEntries.map((entry) => entry.order),
    );
    const orders = perennialBlockToolEntries.map((entry) => entry.order);
    expect(new Set(orders).size).toBe(orders.length);
    for (const order of orders) {
      expect(expansionOrders.has(order)).toBe(false);
    }
  });
});
