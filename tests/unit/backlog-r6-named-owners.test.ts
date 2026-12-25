/** Round-6 named-owner projections: wildlife metadata, frost escape, heat ceiling, labour. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import {
  crewPayRampProjection,
  labourComplianceObservation,
} from '../../src/farmbench/engine/observe-alerts.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  WILDLIFE_PROFILES,
  wildlifePressure,
} from '../../src/farmbench/engine/wildlife.ts';

// @lat: [[unit#Unit test suite#backlog-r6-named-owners]]
const base = await createRun({ seed: 'r6-named-owners' });

describe('round-6 named-owner field repairs', () => {
  test('wildlife profiles cover the catalog crop ids the issues named', () => {
    expect(WILDLIFE_PROFILES.crow.crops).toContain('corn_early');
    expect(WILDLIFE_PROFILES.vole.crops).toContain('potato');
    expect(WILDLIFE_PROFILES.vole.crops).toContain('sugar_beet');
    expect(WILDLIFE_PROFILES.rabbit.crops).toContain('pumpkin');
    expect(WILDLIFE_PROFILES.rabbit.crops).toContain('potato');
    expect(WILDLIFE_PROFILES.rabbit.crops).toContain('sugar_beet');
    expect(WILDLIFE_PROFILES.rabbit.crops).not.toContain('wheat');
    expect(WILDLIFE_PROFILES.rabbit.crops).toContain('winter_wheat');
  });

  test('seeded wildlife pressure never outlives the damage window', () => {
    const field = {
      ...base.state.fields[0],
      cropStand: {
        ...(base.state.fields[0]?.cropStand ?? {}),
        cropId: 'corn',
        stage: 'vegetative',
        qualityHistory: [],
        plantingYear: base.state.clock.yearIndex,
        plantingDay: Math.max(1, base.state.clock.day - 20),
      },
    } as unknown as FarmState['fields'][number];
    const early = wildlifePressure(
      'r6-pressure',
      { ...base.state.clock, day: 1 },
      field,
    );
    expect(early['crow']).toBe(0);
    expect(early['rabbit']).toBe(0);
    const peak = wildlifePressure(
      'r6-pressure',
      { ...base.state.clock, day: 200 },
      field,
    );
    expect(peak['rabbit']).toBe(0);
  });

  test('wildlife species rows publish threshold control and window shape', () => {
    const field = {
      ...base.state.fields[0],
      cropStand: {
        ...(base.state.fields[0]?.cropStand ?? {}),
        cropId: 'corn',
        stage: 'vegetative',
        qualityHistory: [],
        plantingYear: base.state.clock.yearIndex,
        plantingDay: Math.max(1, base.state.clock.day - 20),
      },
      wildlife: {
        controls: [],
        observations: [
          {
            id: 'WS-R6',
            yearIndex: base.state.clock.yearIndex,
            day: base.state.clock.day,
            values: { crow: 0.25, vole: 0.4 },
          },
        ],
      },
    } as unknown as FarmState['fields'][number];
    const state = {
      ...base.state,
      fields: [field],
      livestock: [],
      apiary: [],
    } as unknown as FarmState;
    const row = buildObservation(state, {
      navCents: 0,
      seed: 'r6-named-owners',
    }).fields[0]!;
    const crow = row.wildlifeObservation?.species?.find(
      (entry) => entry.id === 'crow',
    );
    expect(crow?.pressure).toBe(0.25);
    expect(crow?.threshold.controlId).toBe('bird_netting');
    expect(crow?.threshold.controlCostCentsPerAcre).toBe(3400);
    expect(crow?.threshold.controlTargetsOnlySpecies).toBe(false);
    expect(typeof crow?.daysUntilPeak).toBe('number');
    expect(typeof crow?.daysLeftInWindow).toBe('number');
    const vole = row.wildlifeObservation?.species?.find(
      (entry) => entry.id === 'vole',
    );
    expect(vole?.threshold.controlId).toBe('rodent_control');
    expect(vole?.threshold.controlTargetsOnlySpecies).toBe(true);
  });

  test('field payload publishes the frost-escape projection', () => {
    const field = {
      ...base.state.fields[0],
      cropStand: {
        ...(base.state.fields[0]?.cropStand ?? {}),
        cropId: 'corn',
        stage: 'vegetative',
        qualityHistory: [],
        plantingYear: base.state.clock.yearIndex,
        plantingDay: 120,
        gddTarget: 1200,
      },
      pivotUniformityPct: 60,
      burstUntilDay: 135,
    } as unknown as FarmState['fields'][number];
    const state = {
      ...base.state,
      fields: [field],
      livestock: [],
      apiary: [],
    } as unknown as FarmState;
    const row = buildObservation(state, {
      navCents: 0,
      seed: 'r6-named-owners',
    }).fields[0]!;
    expect(row.frostEscape?.predictedMaturityDay).toBeGreaterThan(120);
    expect(row.frostEscape?.basis).toBe('advisory-projection');
    expect(row.frostEscape?.settlementInput).toBe(false);
    expect(typeof row.frostEscape?.frostEscapeMarginDays).toBe('number');
    expect(row.pivotUniformityPct).toBe(60);
    expect(row.pivotUniformityFactor).toBeLessThan(1);
    expect(row.pivotClogged).toBe(true);
    expect(row.burstUntilDay).toBe(135);
    expect(row.burstRepairEnablingTool).toBe('repair_burst_pipe');
  });

  test('herd observation publishes the heat ceiling thresholds', () => {
    const herd = {
      ...(base.state.livestock[0] ?? {
        id: 'R6-HERD',
        speciesId: 'dairy_cow',
        head: 20,
      }),
      id: 'R6-HERD',
      speciesId: 'dairy_cow',
      head: 20,
    } as unknown as FarmState['livestock'][number];
    const state = {
      ...base.state,
      livestock: [herd],
    } as unknown as FarmState;
    const row = buildObservation(state, {
      navCents: 0,
      seed: 'r6-named-owners',
    }).herds[0]!;
    expect(row.heatCeilingC).toBe(38);
    expect(row.heatFertilityCeilingC).toBe(38);
  });

  test('labour compliance publishes dated unfiled forms with penalties', () => {
    const state = {
      ...base.state,
      clock: { ...base.state.clock, day: 100, yearIndex: 0 },
      programsState: {
        applications: ['labour_filing_unfiled:0:minimum_wage_report'],
        funds: {},
      },
    } as unknown as FarmState;
    const readout = labourComplianceObservation(state);
    expect(readout.unfiledMarkers).toEqual([
      'labour_filing_unfiled:0:minimum_wage_report',
    ]);
    const form = readout.unfiledForms[0];
    expect(form?.filingId).toBe('minimum_wage_report');
    expect(form?.dueDay).toBe(60);
    expect(form?.daysOverdue).toBe(40);
    expect(form?.daysUntilDue).toBe(0);
    expect(form?.enablingTool).toBe('file_labour_compliance');
  });

  test('crew pay ramp publishes the withholding reason and release tool', () => {
    const worker = {
      id: 'W-R6',
      skill: 0.8,
      payAccruedCents: 0,
      withheldPayCents: 500,
    } as unknown as FarmState['labour'] extends
      | { workers: readonly (infer W)[] }
      | undefined
      ? W
      : never;
    const state = {
      ...base.state,
      taskAssignments: [
        {
          id: 'TASK-R6',
          kind: 'chore',
          workerId: 'W-R6',
          yearIndex: 0,
          day: 1,
          status: 'failed',
        },
      ],
    } as unknown as FarmState;
    const readout = crewPayRampProjection(worker, state);
    expect(readout.withheldReason).toContain('TASK-R6');
    expect(readout.withheldTaskId).toBe('TASK-R6');
    expect(readout.withheldReleaseTool).toBe('verify_task');
  });

  test('parlour crew publishes the bound parlor machine condition', () => {
    const herd = {
      id: 'R6-DAIRY',
      speciesId: 'dairy_cow',
      head: 40,
      milkingParlorMachineId: 'PM-R6',
    } as unknown as FarmState['livestock'][number];
    const machine = {
      machineId: 'PM-R6',
      condition: 42,
      engineHours: 100,
      resaleValueCents: 0,
    };
    const state = {
      ...base.state,
      livestock: [herd],
      machinery: {
        ...base.state.machinery,
        machines: [machine],
      },
    } as unknown as FarmState;
    const observation = buildObservation(state, {
      navCents: 0,
      seed: 'r6-named-owners',
    }) as unknown as {
      parlourCrew?: readonly {
        herdId: string;
        parlorMachine?: {
          machineId: string;
          conditionPct: number;
          serviceDue: boolean;
          repairEnablingTool: string;
        };
      }[];
    };
    const parlour = observation.parlourCrew?.find(
      (row) => row.herdId === 'R6-DAIRY',
    );
    expect(parlour?.parlorMachine?.machineId).toBe('PM-R6');
    expect(parlour?.parlorMachine?.conditionPct).toBe(42);
    expect(parlour?.parlorMachine?.serviceDue).toBe(true);
    expect(parlour?.parlorMachine?.repairEnablingTool).toBe('repair_machine');
  });
});
