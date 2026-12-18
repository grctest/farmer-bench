/**
 * Fish-outlet readouts follow the outlet: grade C is saleable at the published
 * discount, so only genuinely blocked lots raise a refusal alert and the alert
 * names the real block.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { fishGrade } from '../../../src/farmbench/engine/animal-enterprises.ts';
import {
  enterpriseAlerts,
  fishOutletRefusalAlerts,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog);

function pondState(healthPct: number) {
  const fieldId = base.fields[0]?.id ?? 'F-001';
  return {
    id: 'POND-1',
    fieldId,
    acres: 1,
    installedYearIndex: 0,
    installedDay: 1,
    healthPct,
  };
}

function withPond(state: FarmState, healthPct: number): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...(state.extendedSystems ?? {}),
      aquaculture: { ponds: [pondState(healthPct)] },
    },
  };
}

function fishLot(overrides: Record<string, unknown> = {}) {
  return {
    id: 'FISH-LOT-1',
    productId: 'fish',
    quantity: 10,
    unit: 'lb',
    valueCents: 4_250,
    grade: 'C',
    ...overrides,
  } as unknown as FarmState['inventory'][number];
}

function withLot(
  state: FarmState,
  lot: FarmState['inventory'][number],
): FarmState {
  return { ...state, inventory: [lot] };
}

// @lat: [[unit-engine#Engine unit tests#fish outlet refusal alerts]]
describe('fish outlet refusal alerts', () => {
  test('a grade-C pond is not reported as refused', () => {
    expect(fishGrade(50)).toBe('C');
    expect(fishOutletRefusalAlerts(withPond(base, 50))).toEqual([]);
  });

  test('a clean grade-C lot is saleable, so no refusal alert is raised', () => {
    expect(fishOutletRefusalAlerts(withLot(base, fishLot()))).toEqual([]);
  });

  test('an unsound lot raises the real block with its cure', () => {
    const alerts = fishOutletRefusalAlerts(
      withLot(base, fishLot({ grade: 'unsound' })),
    );
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({
      id: 'fish_outlet_refusal:FISH-LOT-1:UNSOUND_LOT',
      severity: 'high',
      enablingTool: 'sample_lot',
      data: { lotId: 'FISH-LOT-1', code: 'UNSOUND_LOT' },
    });
  });

  test('a quarantined grade-C lot names UNSOUND_LOT, not its saleable grade', () => {
    const alerts = fishOutletRefusalAlerts(
      withLot(base, fishLot({ quarantined: true })),
    );
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({
      id: 'fish_outlet_refusal:FISH-LOT-1:UNSOUND_LOT',
      enablingTool: 'sample_lot',
    });
    expect(alerts[0]?.message).not.toContain('grade C');
  });

  test('the pond grade readout states the discount instead of a refusal', () => {
    const alerts = enterpriseAlerts(withPond(base, 50));
    const gradeAlert = alerts.find(
      (alert) => alert.id === 'pond:POND-1:grade:C',
    );
    expect(gradeAlert).toBeDefined();
    expect(gradeAlert?.severity).not.toBe('high');
    expect(gradeAlert?.message).toContain('0.85x');
    expect(gradeAlert?.message).not.toContain('refused');
  });
});
