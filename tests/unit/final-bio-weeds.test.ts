/** Acceptance: advisory weed projection, alerts, scouting gate and weed-ladder advice. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  DEFAULT_WEED_SEEDBANK,
  scoutingVisibleResistance,
  weedLadderCostOrdering,
  weedStageFromSeedbank,
} from '../../src/farmbench/engine/application-constraints.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import { projectWeedSeedbank } from '../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { fieldWorkToolEntries } from '../../src/farmbench/tools/registry/field-work.ts';
import {
  SCOUT_REQUIRED,
  SPRAY_SCOUT_FRESHNESS_DAYS,
  sprayThresholdBlock,
} from '../../src/farmbench/tools/registry/field-work-resistance.ts';
import { observabilityToolEntries } from '../../src/farmbench/tools/registry/observability.ts';

// @lat: [[unit#Unit test suite#final-bio-weeds]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function tool(name: string) {
  const entry = fieldWorkToolEntries.find((item) => item.tool.name === name);
  if (entry === undefined) throw new Error(`missing field tool ${name}`);
  return entry.tool;
}

function observationTool(name: string) {
  const entry = observabilityToolEntries.find(
    (item) => item.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing observe tool ${name}`);
  return entry.tool;
}

function planted(state: FarmState): FarmState {
  const plantedState: FarmState = {
    ...state,
    fields: state.fields.map((field) =>
      field.id === FIELD
        ? {
            ...field,
            cropStand: {
              cropId: 'corn',
              plantingYear: state.clock.yearIndex,
              plantingDay: 1,
              stage: 'vegetative',
              gddAccrued: 200,
              gddTarget: 1200,
              baseTempC: 10,
            } as unknown as FarmState['fields'][number]['cropStand'],
          }
        : field,
    ) as FarmState['fields'],
  };
  return plantedState;
}

function sprayPass(index: number): WorkOrderState {
  return {
    id: `WO-FINAL-BIO-${index}`,
    operation: 'spray',
    fieldId: FIELD,
    acres: 10,
    machineId: null,
    operatorId: null,
    priority: 1,
    createdTick: 100 + index,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 1,
    startedTick: 100 + index,
    lastProgressTick: 100 + index,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: {
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 2,
    },
  } as WorkOrderState;
}

describe('final biofix: weed seedbank advisory surface', () => {
  test('projection is advisory and get_field_status exposes the same trajectory without mutating state', () => {
    const state = planted(buildStartingState(catalog));
    const forecast = projectWeedSeedbank({
      initial: DEFAULT_WEED_SEEDBANK,
      seasons: 3,
      escapesPerSeason: 1,
      controlsPerSeason: 0,
    });
    expect(forecast).toHaveLength(3);
    expect(forecast[1]).toBeGreaterThan(forecast[0] ?? 0);
    const before = state.fields.find(
      (field) => field.id === FIELD,
    )?.weedSeedbank;
    const result = observationTool('get_field_status').invoke(
      state,
      { fieldId: FIELD },
      { catalog, seed: 'final-bio-weeds' },
    );
    const row = (
      result.data as {
        fields: readonly { fieldId: string; weedRisk: unknown }[];
      }
    ).fields.find((candidate) => candidate.fieldId === FIELD);
    const risk = row?.weedRisk as {
      readonly seedbank: number;
      readonly stage: string;
      readonly projection: readonly number[];
      readonly alerts: readonly unknown[];
      readonly advisory: boolean;
    };
    expect(risk.advisory).toBe(true);
    expect(risk.seedbank).toBe(DEFAULT_WEED_SEEDBANK);
    expect(risk.stage).toBe(weedStageFromSeedbank(DEFAULT_WEED_SEEDBANK));
    expect(risk.projection).toEqual(forecast);
    expect(Array.isArray(risk.alerts)).toBe(true);
    expect(state.fields.find((field) => field.id === FIELD)?.weedSeedbank).toBe(
      before,
    );
  });

  test('seedbank, resistance and carryover produce enabling alerts in observation', () => {
    const state = planted(buildStartingState(catalog));
    const risky: FarmState = {
      ...state,
      workOrders: Array.from({ length: 10 }, (_, index) => sprayPass(index)),
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              weedSeedbank: 0.8,
              herbicideCarryover: 0.5,
            }
          : field,
      ),
    };
    const result = observationTool('get_field_status').invoke(
      risky,
      { fieldId: FIELD },
      { catalog, seed: 'final-bio-weeds' },
    );
    const row = (
      result.data as {
        fields: readonly {
          fieldId: string;
          weedRisk: {
            alerts: readonly {
              code: string;
              enablingTool: string;
            }[];
          };
        }[];
      }
    ).fields.find((candidate) => candidate.fieldId === FIELD);
    const codes = (row?.weedRisk.alerts ?? []).map((alert) => alert.code);
    expect(codes).toContain('WEED_SEEDBANK_HIGH');
    expect(codes).toContain('WEED_RESISTANCE_LIMIT');
    expect(codes).toContain('HERBICIDE_CARRYOVER_HIGH');
    for (const alert of row?.weedRisk.alerts ?? []) {
      expect(alert.enablingTool.length).toBeGreaterThan(0);
    }
  });
});

describe('final biofix: spray scouting gate', () => {
  test('no scouting is refused with SCOUT_REQUIRED and the scout_field enabling tool', () => {
    const block = sprayThresholdBlock(
      planted(buildStartingState(catalog)),
      FIELD,
    );
    expect(block).not.toBeNull();
    expect(block?.code).toBe('ENABLING_TOOL_REQUIRED');
    expect(block?.data['code']).toBe(SCOUT_REQUIRED);
    expect(block?.data['enablingTool']).toBe('scout_field');
    expect(block?.data['freshnessDays']).toBe(SPRAY_SCOUT_FRESHNESS_DAYS);
    const result = tool('spray_field').invoke(
      planted(buildStartingState(catalog)),
      { fieldId: FIELD, productId: 'herbicide-broadleaf', rateLPerAcre: 1 },
      { catalog, seed: 'final-bio-weeds' },
    );
    expect(result.code).toBe('ENABLING_TOOL_REQUIRED');
    expect(result.state).toBeDefined();
  });

  test('stale scouting is refused but a fresh above-threshold read clears the gate', () => {
    const state = planted(buildStartingState(catalog));
    const stale = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              scoutingHistory: [
                {
                  id: 'SCOUT-OLD',
                  yearIndex: state.clock.yearIndex - 1,
                  day: state.clock.day,
                  pressure: 0.9,
                  uncertainty: 0.08,
                  source: 'walk' as const,
                  treatment: {
                    treat: true,
                    economicThreshold: 0.5,
                    currentPressure: 0.9,
                    profileId: 'waterhemp',
                  },
                },
              ],
            }
          : field,
      ),
    };
    const staleBlock = sprayThresholdBlock(stale, FIELD);
    expect(staleBlock?.data['code']).toBe(SCOUT_REQUIRED);
    expect(staleBlock?.data['enablingTool']).toBe('scout_field');
    const fresh = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              scoutingHistory: [
                {
                  id: 'SCOUT-NEW',
                  yearIndex: state.clock.yearIndex,
                  day: state.clock.day,
                  pressure: 0.9,
                  uncertainty: 0.08,
                  source: 'walk' as const,
                  treatment: {
                    treat: true,
                    economicThreshold: 0.5,
                    currentPressure: 0.9,
                    profileId: 'waterhemp',
                  },
                },
              ],
            }
          : field,
      ),
    };
    expect(sprayThresholdBlock(fresh, FIELD)).toBeNull();
  });

  test('legacy generic pest scouting remains eligible for pest sprays', () => {
    const state = planted(buildStartingState(catalog));
    const withLegacyRead = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              scoutingHistory: [
                {
                  id: 'SCOUT-LEGACY',
                  yearIndex: state.clock.yearIndex,
                  day: state.clock.day,
                  pressure: 0.8,
                  uncertainty: 0.1,
                  source: 'walk' as const,
                  treatment: {
                    treat: true,
                    economicThreshold: 0.5,
                    currentPressure: 0.8,
                    profileId: 'pest',
                  },
                },
              ],
            }
          : field,
      ),
    };
    expect(sprayThresholdBlock(withLegacyRead, FIELD)).toBeNull();
  });
});

describe('final biofix: scout advice uses the weed ladder and resistance view', () => {
  test('scout_field publishes cost ordering and the scouting-visible resistance', () => {
    const state = planted(buildStartingState(catalog));
    const result = tool('scout_field').invoke(
      state,
      { fieldId: FIELD },
      { catalog, seed: 'final-bio-weeds' },
    );
    expect(result.code).toBe('OK');
    const data = result.data as {
      readonly weeds: number;
      readonly resistance: number;
      readonly resistanceVisiblePressure: number;
      readonly weedLadder: readonly {
        tool: string;
        costCentsPerAcre: number;
      }[];
      readonly weedLadderNote: string;
    };
    expect(data.weedLadder.map((entry) => entry.tool)).toEqual([
      ...weedLadderCostOrdering(),
    ]);
    expect(data.weedLadder.map((entry) => entry.costCentsPerAcre)).toEqual(
      [...data.weedLadder.map((entry) => entry.costCentsPerAcre)].sort(
        (a, b) => a - b,
      ),
    );
    expect(data.resistanceVisiblePressure).toBe(
      scoutingVisibleResistance(data.weeds, data.resistance),
    );
    expect(data.weedLadderNote).toContain('no weed tool cost');
  });
});
