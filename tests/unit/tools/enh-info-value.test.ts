/** Enhanced info-value: scouting valuation stays state-derived after a parcel sale. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  scoutingCostCents,
  scoutingOwnerHours,
} from '../../../src/farmbench/engine/scouting.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#enh-info-value]]
const SEED = 'enh-info-value';
const PARCEL_ID = 'enh-info-value-parcel';
const FIELD_ID = 'F-INFO-1';
const ACRES = 40;

interface ToolResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED }) as ToolResult;
}

async function baseState(): Promise<FarmState> {
  const run = await createRun({ seed: SEED });
  return {
    ...run.state,
    land: {
      parcels: [
        ...run.state.land.parcels,
        {
          parcelId: PARCEL_ID,
          acres: ACRES,
          soilClass: 'C',
          tenure: 'owned' as const,
          annualRentCents: null,
          marketValueCents: 4_000_000,
        },
      ],
    },
    fields: [
      ...run.state.fields,
      {
        id: FIELD_ID,
        parcelId: PARCEL_ID,
        acres: ACRES,
        widthM: 100,
        lengthM: 100,
        soilClass: 'C',
        trafficable: true,
        gddAccrued: 0,
        soil: run.state.fields[0]?.soil ?? createSoil('loam'),
      },
    ],
  };
}

function dataOf(result: ToolResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

interface PricingRow {
  readonly fieldId: string;
  readonly costCentsPerVisit: number;
  readonly ownerHoursPerVisit: number;
  readonly enablingTool: string;
}

function pricingScoutingRows(result: ToolResult): readonly PricingRow[] {
  const pricing = dataOf(result)['pricing'] as
    | { scouting?: readonly PricingRow[] }
    | undefined;
  return pricing?.scouting ?? [];
}

function scoutingSummaryFieldIds(result: ToolResult): readonly string[] {
  const scouting = dataOf(result)['scouting'];
  return Array.isArray(scouting)
    ? scouting.map((entry) => (entry as { fieldId: string }).fieldId)
    : [];
}

async function scoutedState(): Promise<FarmState> {
  const scouted = invoke('scout_field_visit', await baseState(), {
    fieldId: FIELD_ID,
    focus: 'nutrient',
  });
  expect(scouted.code).toBe('OK');
  return scouted.state;
}

async function soldScoutedState(): Promise<FarmState> {
  const sold = invoke('sell_land', await scoutedState(), {
    parcelId: PARCEL_ID,
  });
  expect(sold.code).toBe('OK');
  expect(sold.state.fields.some((field) => field.id === FIELD_ID)).toBe(false);
  return sold.state;
}

describe('enh info value', () => {
  test('a live scouted field prices from its acres', async () => {
    const state = await scoutedState();
    const result = invoke('get_value_of_information', state);
    expect(result.code).toBe('OK');
    expect(result.state).toBe(state);
    const row = pricingScoutingRows(result).find(
      (entry) => entry.fieldId === FIELD_ID,
    );
    expect(row).toBeDefined();
    expect(row?.costCentsPerVisit).toBe(scoutingCostCents(ACRES));
    expect(row?.ownerHoursPerVisit).toBe(scoutingOwnerHours(ACRES));
    expect(row?.enablingTool).toBe('scout_field_visit');
    expect(scoutingSummaryFieldIds(result)).toContain(FIELD_ID);
  });

  test('selling the scouted parcel drops its history instead of throwing', async () => {
    const state = await soldScoutedState();
    const info = state.extendedSystems?.infoNetwork as
      | { scoutingHistory?: readonly { fieldId: string }[] }
      | undefined;
    expect(
      info?.scoutingHistory?.some((entry) => entry.fieldId === FIELD_ID),
    ).toBe(true);

    const result = invoke('get_value_of_information', state);
    expect(result.code).toBe('OK');
    expect(result.state).toBe(state);
    expect(
      pricingScoutingRows(result).some((entry) => entry.fieldId === FIELD_ID),
    ).toBe(false);
    expect(scoutingSummaryFieldIds(result)).not.toContain(FIELD_ID);
  });

  test('filtering to the sold field returns a structured envelope', async () => {
    const state = await soldScoutedState();
    const result = invoke('get_value_of_information', state, {
      fieldId: FIELD_ID,
    });
    expect(result.code).toBe('UNKNOWN_FIELD');
    expect(result.state).toBe(state);
    const data = dataOf(result);
    expect(data['fieldId']).toBe(FIELD_ID);
    expect(typeof data['reason']).toBe('string');
    expect(data['enablingTool']).toBe('get_fields');
  });
});
