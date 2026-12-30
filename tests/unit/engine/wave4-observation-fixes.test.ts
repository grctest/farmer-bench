/** Wave 4 observation fixes: grain temperature, dates, late deadlines, zone causes, fan-in. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { mycotoxinRiskIndex } from '../../../src/farmbench/engine/drying.ts';
import { lotBinTemperatureC } from '../../../src/farmbench/engine/food-safety.ts';
import { RMA_INSURANCE_DEADLINES } from '../../../src/farmbench/engine/insurance-engine.ts';
import { PROVISIONAL_GRAIN_TEMPERATURE_C } from '../../../src/farmbench/engine/market-system.ts';
import {
  buildObservation,
  observationDelta,
} from '../../../src/farmbench/engine/observe.ts';
import {
  mergeAlertsById,
  resolveDate,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildSalesObservationSlices } from '../../../src/farmbench/engine/observe-views.ts';
import { zoneBriefingAlerts } from '../../../src/farmbench/engine/realism/zone-observation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { EventState } from '../../../src/farmbench/engine/state/record-state.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { buildZoneAlerts } from '../../../src/farmbench/engine/zone-observability.ts';

// @lat: [[unit-engine#Engine unit tests#p0-observation-pipeline]]
const catalog = await loadCatalogBundle();

function starter(): FarmState {
  return buildStartingState(catalog);
}

describe('sales mycotoxin temperature', () => {
  test('prices the sales readout at the shared published provisional temperature', () => {
    const base = starter();
    const lot = {
      id: 'L-W4-MYC',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
      grade: 'US No. 1',
      moisturePct: 22,
      wetHoldingHours: 6,
    } as FarmState['inventory'][number];
    const state = { ...base, inventory: [lot] } as FarmState;
    const row = buildSalesObservationSlices(state, false)?.saleableLots?.[0];
    const atPublished = Math.round(
      mycotoxinRiskIndex(22, PROVISIONAL_GRAIN_TEMPERATURE_C, 6, {
        donRiskPct: undefined,
      }),
    );
    const atGateDefault = Math.round(
      mycotoxinRiskIndex(22, lotBinTemperatureC(lot), 6, {
        donRiskPct: undefined,
      }),
    );
    expect(PROVISIONAL_GRAIN_TEMPERATURE_C).toBe(20);
    expect(row?.mycotoxinRiskIndex).toBe(atPublished);
    expect(row?.mycotoxinRiskIndex).toBe(atGateDefault);
  });
});

describe('calendar dates', () => {
  test('January and February run days resolve into the following calendar year', () => {
    expect(resolveDate(0, 1, 'morning').iso).toBe('2026-03-01');
    expect(resolveDate(0, 307, 'morning').iso).toBe('2027-01-01');
    expect(resolveDate(0, 338, 'morning').iso).toBe('2027-02-01');
    expect(resolveDate(1, 307, 'morning').iso).toBe('2028-01-01');
  });
});

describe('late named deadlines', () => {
  test('a deadline more than a week late stays on the rail as overdue', () => {
    const base = starter();
    const late = buildObservation({
      ...base,
      clock: clockAtTick(
        (RMA_INSURANCE_DEADLINES.salesClosingDay + 20 - 1) * 4,
      ),
    } as FarmState);
    const lateRow = late.deadlines.find(
      (deadline) => deadline.id === 'insurance:rma:sales_closing',
    );
    expect(lateRow).toBeDefined();
    expect(lateRow?.dueDay).toBe(RMA_INSURANCE_DEADLINES.salesClosingDay);
    expect(lateRow?.daysUntil).toBe(-7);
    expect(lateRow?.overdue).toBe(true);

    const recent = buildObservation({
      ...base,
      clock: clockAtTick((RMA_INSURANCE_DEADLINES.salesClosingDay + 6 - 1) * 4),
    } as FarmState);
    const recentRow = recent.deadlines.find(
      (deadline) => deadline.id === 'insurance:rma:sales_closing',
    );
    expect(recentRow?.daysUntil).toBe(-6);
    expect(recentRow?.overdue).toBe(true);
  });
});

describe('zone briefing alerts', () => {
  test('a critical zone alert keeps critical severity and its structured causes', () => {
    const base = starter();
    const zoned = {
      ...base,
      fields: [
        {
          ...(base.fields[0] ?? {}),
          id: 'F-W4',
          acres: 10,
          zones: [{ id: 'Z-W4', pestLevel: 0.8 }],
        },
      ],
      livestock: [],
      workOrders: [],
    } as unknown as FarmState;
    const source = buildZoneAlerts(zoned).find(
      (alert) => alert.type === 'ZONE_STRESS_ALERT',
    );
    expect(source).toBeDefined();
    const briefing = zoneBriefingAlerts(zoned).find(
      (alert) => alert.id === source?.id,
    );
    expect(briefing?.severity as string | undefined).toBe('critical');
    expect(briefing?.zoneAlertType).toBe('ZONE_STRESS_ALERT');
    expect(briefing?.causeChain).toEqual(source?.causeChain ?? []);
    expect(briefing?.data?.['causeChain']).toEqual(source?.causeChain ?? []);
  });
});

describe('alert and notice fan-in', () => {
  test('one stable alert id keeps the highest-severity row', () => {
    const low = {
      id: 'A-W4-DUP',
      kind: 'event' as const,
      severity: 'low' as const,
      message: 'low',
    };
    const high = {
      id: 'A-W4-DUP',
      kind: 'event' as const,
      severity: 'high' as const,
      message: 'high',
    };
    const other = {
      id: 'A-W4-OTHER',
      kind: 'event' as const,
      severity: 'medium' as const,
      message: 'other',
    };
    const merged = mergeAlertsById([low, other, high]);
    expect(merged.map((alert) => alert.id)).toEqual(['A-W4-DUP', 'A-W4-OTHER']);
    expect(merged[0]?.severity).toBe('high');
  });

  test('duplicate event ids collapse in the published alert list', () => {
    const base = starter();
    const lowEvent: EventState = {
      id: 'E-W4-DUP',
      eventId: 'EV-W4-DUP',
      name: 'duplicate low',
      day: 1,
      yearIndex: 0,
      phase: 'morning',
      startTick: 0,
      expiresAtTick: 10,
      severity: 'low',
      affectedSystems: [],
    };
    const observation = buildObservation({
      ...base,
      events: [
        lowEvent,
        { ...lowEvent, name: 'duplicate high', severity: 'high' },
      ],
    } as FarmState);
    const rows = observation.alerts.filter(
      (alert) => alert.id === 'event:E-W4-DUP',
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.severity).toBe('high');
  });

  test('a duplicate merged notice keeps one row and the count delta reconciles', () => {
    const base = starter();
    const notice = {
      id: 'N-W4-DUP',
      day: 1,
      yearIndex: 0,
      phase: 'morning' as const,
      code: 'ROUTINE_EVENT',
      message: 'notice',
    };
    const single = { ...base, notices: [notice] } as FarmState;
    const duplicated = {
      ...base,
      notices: [notice, { ...notice, message: 'notice again' }],
    } as FarmState;
    const before = buildObservation(single);
    const after = buildObservation(duplicated);
    expect(after.noticeCount).toBe(before.noticeCount);
    expect(after.notices).toHaveLength(1);
    expect(after.noticesDropped ?? 0).toBe(0);
    const delta = observationDelta(before, after);
    expect('noticeCountDelta' in delta).toBe(false);
    expect(
      (delta as { changes?: { notices?: unknown } }).changes?.notices,
    ).toBeUndefined();
  });

  test('the capped notice slice reconciles after duplicates are merged', () => {
    const base = starter();
    const notices = Array.from({ length: 120 }, (_, index) => ({
      id: `N-W4-${String(index).padStart(4, '0')}`,
      day: (index % 365) + 1,
      yearIndex: 0,
      phase: 'morning' as const,
      code: 'ROUTINE_EVENT',
      message: `notice ${index}`,
    }));
    const observation = buildObservation({
      ...base,
      notices: [...notices, notices[0]],
    } as FarmState);
    expect(observation.noticeCount).toBe(120);
    expect(observation.noticesDropped).toBe(20);
    expect(observation.noticeCount).toBe(
      observation.notices.length + (observation.noticesDropped ?? 0),
    );
  });
});
