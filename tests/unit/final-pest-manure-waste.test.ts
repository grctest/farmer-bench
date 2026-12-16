/** Acceptance: compost identity/labour, waste duty charges and notice enablement. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  advanceManureStorageNight,
  buildCompostPile,
  COMPOST_CURE_LABOUR_HOURS,
  COMPOST_TURN_LABOUR_HOURS,
  turnCompost,
} from '../../src/farmbench/engine/manure-storage.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  advanceWasteNightTick,
  WASTE_COLLECTION_INTERVAL_DAYS,
  wasteDutyCostCents,
} from '../../src/farmbench/engine/waste-system.ts';
import { operationsToolEntries } from '../../src/farmbench/tools/registry/operations.ts';

// @lat: [[unit#Unit test suite#final-pest-manure-waste]]
const catalog = await loadCatalogBundle();

function operation(name: string) {
  const entry = operationsToolEntries.find((item) => item.tool.name === name);
  if (entry === undefined) throw new Error(`missing operation tool ${name}`);
  return entry.tool;
}

function withManureStorage(state: FarmState): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      manureStorage: {
        facilities: [
          {
            id: 'MF-TEST',
            kind: 'pit',
            capacityKg: 100_000,
            levelKg: 20_000,
            conditionPct: 100,
          },
        ],
        windrows: [],
        hauls: [],
      },
    },
  };
}

describe('final manure: compost windrow identity and turn/cure labour', () => {
  test('a windrow carries feedstock identity and books turn then cure hours', () => {
    let state = withManureStorage(buildStartingState(catalog));
    const clock = state.clock;
    const built = buildCompostPile(state, 'MF-TEST', 1000, clock);
    if (!built.ok) throw new Error(built.code);
    const windrow = built.state.extendedSystems?.manureStorage?.windrows[0];
    expect(windrow?.feedstockSpeciesId).toBeDefined();
    expect(windrow?.finishedKg).toBeGreaterThan(0);
    expect(windrow?.lostKg).toBeGreaterThan(0);
    expect(windrow?.labourHours).toBe(0);
    state = built.state;

    const turned = turnCompost(state, windrow!.id, {
      ...clock,
      day: clock.day + 7,
    });
    if (!turned.ok) throw new Error(turned.code);
    expect(turned.data['labourHours']).toBe(COMPOST_TURN_LABOUR_HOURS);
    expect(
      turned.state.extendedSystems?.manureStorage?.windrows[0]?.labourHours,
    ).toBe(COMPOST_TURN_LABOUR_HOURS);

    const ready = {
      ...turned.state,
      extendedSystems: {
        ...turned.state.extendedSystems,
        manureStorage: {
          ...turned.state.extendedSystems!.manureStorage!,
          windrows: turned.state.extendedSystems!.manureStorage!.windrows.map(
            (item) => ({
              ...item,
              turnCount: 3,
              builtDay: clock.day - 70,
              lastTurnDay: clock.day + 7 - 7,
            }),
          ),
        },
      },
    };
    const cured = advanceManureStorageNight(
      ready,
      { ...clock, day: clock.day + 70 },
      'final-pest-compost',
    );
    const finished = cured.extendedSystems?.manureStorage?.windrows[0];
    expect(finished?.cured).toBe(true);
    expect(finished?.curedOnDay).toBe(clock.day + 70);
    expect(finished?.labourHours).toBe(
      COMPOST_TURN_LABOUR_HOURS + COMPOST_CURE_LABOUR_HOURS,
    );
  });
});

describe('final manure: published duty costs are charged', () => {
  test('collection and containment debit the published waste duty costs', () => {
    const state = buildStartingState(catalog);
    const collected = operation('collect_waste').invoke(state, {
      collected: true,
    });
    expect(collected.code).toBe('OK');
    expect(collected.data).toMatchObject({
      dutyCostCents: wasteDutyCostCents('container_return'),
    });
    expect(collected.state.finance.cashCents).toBe(
      state.finance.cashCents - wasteDutyCostCents('container_return'),
    );

    const contained = operation('contain_spill').invoke(collected.state, {
      spillId: 'SP-0001',
    });
    expect(contained.code).toBe('UNKNOWN_ID');
    const recorded = operation('record_spill').invoke(collected.state, {
      material: 'oil',
      quantity: 2,
      unit: 'L',
    });
    expect(recorded.code).toBe('OK');
    const spillId = (recorded.data as { id: string }).id;
    const cleaned = operation('contain_spill').invoke(recorded.state, {
      spillId,
    });
    expect(cleaned.code).toBe('OK');
    expect(cleaned.data).toMatchObject({
      dutyKind: 'spill_cleanup',
      dutyCostCents: wasteDutyCostCents('spill_cleanup'),
    });
    expect(cleaned.state.finance.cashCents).toBe(
      recorded.state.finance.cashCents - wasteDutyCostCents('spill_cleanup'),
    );
  });
});

describe('final manure: derived collection day and enabling notices', () => {
  test('status discloses the next due day as last pickup plus the interval', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        waste: {
          lastCollectionDay: 10,
          lastCollectionYearIndex: base.clock.yearIndex,
          spills: [],
        },
      },
    };
    const status = operation('get_waste_status').invoke(state, {
      collectionDay: WASTE_COLLECTION_INTERVAL_DAYS,
    });
    expect(status.data).toMatchObject({
      nightSweep: {
        dueDay: 10 + WASTE_COLLECTION_INTERVAL_DAYS,
        scheduleAuthority: 'state_last_collection',
        enablingTool: 'collect_waste',
      },
    });
    const late = {
      ...state,
      clock: { ...state.clock, day: 10 + WASTE_COLLECTION_INTERVAL_DAYS + 1 },
    };
    const notices = advanceWasteNightTick(late, late.clock).notices;
    expect(notices.some((notice) => notice.code === 'COLLECTION_MISSED')).toBe(
      true,
    );
    expect(
      notices.find((notice) => notice.code === 'COLLECTION_MISSED')
        ?.enablingTool,
    ).toBe('collect_waste');
  });

  test('an overdue regulator notice fines once and carries its enabling tool', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      notices: [
        {
          id: 'NOTICE-COMPLY-TEST',
          day: 1,
          yearIndex: base.clock.yearIndex,
          phase: base.clock.phase,
          code: 'NOTICE_TO_COMPLY',
          message: 'comply',
        },
      ],
      extendedSystems: {
        ...base.extendedSystems,
        waste: { spills: [] },
      },
    };
    const clock = { ...state.clock, day: 30 };
    const fined = advanceWasteNightTick(state, clock);
    const fine = fined.notices.find((notice) => notice.code === 'NOTICE_FINE');
    expect(fine?.enablingTool).toBe('file_report');
    const again = advanceWasteNightTick(fined, clock);
    expect(
      again.notices.filter((notice) => notice.code === 'NOTICE_FINE'),
    ).toHaveLength(1);
  });
});
