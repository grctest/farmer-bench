/** Revenue-protection guarantee farmer: year-end settlement and orientation contracts. */
import { describe, expect, test } from 'bun:test';
import { runDayFromJanDayOfYear } from '../../../src/farmbench/core/calendar.ts';
import { RMA_CROP_PROFILES } from '../../../src/farmbench/engine/calibrated-finance.ts';
import { complianceFiledKey } from '../../../src/farmbench/engine/compliance.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import { createInsurancePolicy } from '../../../src/farmbench/engine/insurance-engine.ts';
import {
  acreageReportKey,
  programDocFiledKey,
} from '../../../src/farmbench/engine/programs.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import { insuranceToolEntries } from '../../../src/farmbench/tools/registry/insurance.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const YEAR = 0;

function claimableDocuments(state: FarmState): FarmState {
  const applications = [
    ...(state.programsState?.applications ?? []),
    complianceFiledKey('acreage_report', YEAR, 100),
    complianceFiledKey('insurance_sales_closing', YEAR, 10),
    acreageReportKey({ yearIndex: YEAR, crop: 'corn', filedAcres: 40 }),
    programDocFiledKey('proof_of_loss:corn'),
  ];
  return {
    ...state,
    programsState: {
      applications,
      funds: state.programsState?.funds ?? {},
    },
  };
}

function withPolicy(
  state: FarmState,
  overrides: {
    fields: readonly string[];
    insuredAcres: number;
  },
): FarmState {
  const policy = {
    ...createInsurancePolicy({
      policyId: 'POL-RP',
      coverageLevel: 0.8,
      unitStructure: 'basic',
      fields: overrides.fields,
      insuredAcres: overrides.insuredAcres,
      aph: 205,
      projectedPriceCents: 462,
      subsidyPct: 0.48,
      premiumRate: 0,
      cropId: 'corn',
    }),
    status: 'active' as const,
    coverageYearIndex: YEAR,
    coverageStartDay: 1,
    claimYearIndex: YEAR,
    claimLossDay: 300,
    claimReportedDay: 301,
    claimNoticeMet: true,
    adjusterHoldUntilDay: 308,
    claimDocumentsComplete: true,
  };
  const { climate: _climate, ...withoutClimate } = state;
  return {
    ...claimableDocuments(withoutClimate),
    insurance: { policies: [policy] },
  };
}

/** Runs the real day-365 Night pass, which advances the clock into year 1. */
function settleDay365ViaTick(state: FarmState): FarmState {
  const night: FarmState = {
    ...state,
    clock: {
      ...state.clock,
      yearIndex: YEAR,
      day: 365,
      phase: 'night',
      ticks: YEAR * 1460 + (365 - 1) * 4 + 3,
    },
  };
  return runTick(
    night,
    [createFinanceSystem()],
    { seed: 'sales-readiness-settlement' },
    undefined,
    { allowPartialSystems: true, validate: false },
  );
}

function summary(fieldId: string, acres: number, bushels: number) {
  return {
    fieldId,
    cropId: 'corn',
    yearIndex: YEAR,
    day: 300,
    acres,
    bushels,
    quantity: bushels,
    unit: 'bu',
    moisturePct: null,
    grade: null,
    revenueCents: 0,
    costCents: 0,
    netCents: 0,
    completions: 1,
    lastOrderId: 'ORD-RP',
  };
}

function invokeInsurance(state: FarmState, name: string, args: unknown) {
  const entry = insuranceToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing insurance tool ${name}`);
  return entry.tool.invoke(state, args, undefined);
}

describe('F-01 settlement measures the completed crop year', () => {
  test('a 40 bu/ac harvest settles the measured shortfall, not the full guarantee', async () => {
    const run = await createRun({ seed: 'rp-f01-shortfall' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state = withPolicy(
      {
        ...run.state,
        harvestLog: [
          {
            cropId: 'corn',
            fieldId: field.id,
            yearIndex: YEAR,
            day: 300,
            bushels: 40 * field.acres,
            acres: field.acres,
          },
        ],
        harvestSummaries: [summary(field.id, field.acres, 40 * field.acres)],
      },
      { fields: [field.id], insuredAcres: field.acres },
    );
    const settled = settleDay365ViaTick(state);
    expect(settled.clock.yearIndex).toBe(1);
    const policy = settled.insurance?.policies[0];
    expect(policy?.settledCents).toBe(124 * 475 * field.acres);
    expect(
      settled.notices.some((notice) => notice.code === 'INSURANCE_FRAUD'),
    ).toBe(false);
  });

  test('a 200 bu/ac harvest above the guarantee settles zero', async () => {
    const run = await createRun({ seed: 'rp-f01-bumper' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state = withPolicy(
      {
        ...run.state,
        harvestLog: [
          {
            cropId: 'corn',
            fieldId: field.id,
            yearIndex: YEAR,
            day: 300,
            bushels: 200 * field.acres,
            acres: field.acres,
          },
        ],
        harvestSummaries: [summary(field.id, field.acres, 200 * field.acres)],
      },
      { fields: [field.id], insuredAcres: field.acres },
    );
    const settled = settleDay365ViaTick(state);
    expect(settled.insurance?.policies[0]?.settledCents).toBe(0);
  });
});

describe('F-02 a terminated failed stand remains planted ground', () => {
  test('a completed planting order proves planting after cropStand is cleared', async () => {
    const run = await createRun({ seed: 'rp-f02-failed-stand' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plantOrder = {
      id: 'WO-RP-PLANT',
      operation: 'plant',
      fieldId: field.id,
      acres: field.acres,
      status: 'complete',
      progressPct: 100,
      priority: 1,
      createdTick: 100,
      dueDay: null,
      machineId: null,
      operatorId: null,
      startedTick: 100,
      lastProgressTick: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 1,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 1,
        seedUnit: 'bag',
        populationFactor: 1,
      },
    } as unknown as FarmState['workOrders'][number];
    const state = withPolicy(
      {
        ...run.state,
        workOrders: [...run.state.workOrders, plantOrder],
        harvestLog: [],
        harvestSummaries: [],
      },
      { fields: [field.id], insuredAcres: field.acres },
    );
    const settled = settleDay365ViaTick(state);
    expect(
      settled.notices.some(
        (notice) =>
          notice.code === 'INSURANCE_FRAUD' &&
          notice.message.includes('No acres planted'),
      ),
    ).toBe(false);
    expect(settled.insurance?.policies[0]?.settledCents).toBe(
      164 * 475 * field.acres,
    );
  });
});

describe('F-04 a partial-field policy settles only its insured fields', () => {
  test('an uninsured high-yield field does not dilute the insured yield', async () => {
    const run = await createRun({ seed: 'rp-f04-subset' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const zoneIdMap = new Map(
      (field.zones ?? []).map((zone, index) => [zone.id, `Z-1${index}`]),
    );
    const uninsuredField = {
      ...field,
      id: 'F-002',
      gridRef: { ...field.gridRef, fieldId: 'F-002' },
      zones: field.zones?.map((zone, index) => ({
        ...zone,
        id: zoneIdMap.get(zone.id) ?? `Z-1${index}`,
        ...(zone.companionZoneId === undefined
          ? {}
          : {
              companionZoneId:
                zoneIdMap.get(zone.companionZoneId) ?? zone.companionZoneId,
            }),
      })),
      zoneSoils: Object.fromEntries(
        Object.entries(field.zoneSoils ?? {}).map(([id, soil]) => [
          zoneIdMap.get(id) ?? id,
          soil,
        ]),
      ),
    };
    const state = withPolicy(
      {
        ...run.state,
        fields: [field, uninsuredField],
        harvestLog: [
          {
            cropId: 'corn',
            fieldId: field.id,
            yearIndex: YEAR,
            day: 300,
            bushels: 40 * field.acres,
            acres: field.acres,
          },
          {
            cropId: 'corn',
            fieldId: 'F-002',
            yearIndex: YEAR,
            day: 300,
            bushels: 200 * field.acres,
            acres: field.acres,
          },
        ],
        harvestSummaries: [
          summary(field.id, field.acres, 40 * field.acres),
          summary('F-002', field.acres, 200 * field.acres),
        ],
      },
      { fields: [field.id], insuredAcres: field.acres },
    );
    const settled = settleDay365ViaTick(state);
    expect(settled.insurance?.policies[0]?.settledCents).toBe(
      124 * 475 * field.acres,
    );
  });
});

describe('F-03 status APH provenance is persisted, not guessed', () => {
  test('a history the policy did not use is reported as rma_profile', async () => {
    const run = await createRun({ seed: 'rp-f03-provenance' });
    const state: FarmState = {
      ...run.state,
      harvestLog: [
        { cropId: 'corn', yearIndex: 0, day: 200, bushels: 5000, acres: 100 },
      ],
      insurance: {
        policies: [
          {
            policyId: 'POL-RP-PROV',
            coverageLevel: 0.8,
            unitStructure: 'basic',
            fields: ['F-001'],
            insuredAcres: 40,
            aph: 205,
            projectedPriceCents: 462,
            premiumCents: 51_400,
            subsidyPct: 0.48,
            salesClosingDay: 15,
            acreageReportDay: 137,
            premiumDueDay: 168,
            cropId: 'corn',
          },
        ],
      },
    };
    const tool = findTool('get_insurance_status');
    if (tool === undefined) throw new Error('get_insurance_status missing');
    const result = tool.invoke(state, {}, { catalog: run.catalog });
    const data = result.data as {
      coverageBasis?: {
        policies?: readonly {
          aphSource?: string;
          aphHistoryYears?: number;
        }[];
      };
    };
    const policy = data.coverageBasis?.policies?.[0];
    expect(policy?.aphSource).toBe('rma_profile');
    expect(policy?.aphHistoryYears).toBe(0);
  });
});

describe('F-05/F-06/F-07 enrollment boundary and coverage basis', () => {
  test('enroll_insurance discloses every discarded caller term', async () => {
    const run = await createRun({ seed: 'rp-f05-ignored' });
    const enrolled = invokeInsurance(run.state, 'enroll_insurance', {
      policyId: 'POL-RP-IGNORED',
      coverageLevel: 0.8,
      insuredAcres: 40,
      aph: 1,
      projectedPriceCents: 1,
      premiumRate: 0.5,
      premiumCents: 1,
      salesClosingDay: 1,
      acreageReportDay: 1,
      premiumDueDay: 1,
      subsidyPct: 0.99,
    });
    expect(enrolled.code).toBe('OK');
    const data = enrolled.data as {
      ignoredArgs: readonly string[];
      premiumCents: number;
      salesClosingDay: number;
    };
    expect(data.ignoredArgs).toEqual([
      'aph',
      'projectedPriceCents',
      'premiumRate',
      'premiumCents',
      'salesClosingDay',
      'acreageReportDay',
      'premiumDueDay',
      'subsidyPct',
    ]);
    expect(data.premiumCents).toBe(51_400);
    expect(data.salesClosingDay).toBe(15);
  });

  test('coverageBasis publishes notice, hold and final planting terms', async () => {
    const run = await createRun({ seed: 'rp-f06-f07-basis' });
    const tool = findTool('get_insurance_status');
    if (tool === undefined) throw new Error('get_insurance_status missing');
    const result = tool.invoke(run.state, {}, { catalog: run.catalog });
    const data = result.data as {
      coverageBasis?: {
        coverageLadder?: readonly number[];
        noticeOfLossDays?: number;
        adjusterHoldDays?: number;
        quotes?: readonly {
          cropId: string;
          finalPlantingDay: number;
          finalPlantingRunDay: number;
        }[];
      };
    };
    const basis = data.coverageBasis;
    expect(basis?.noticeOfLossDays).toBe(3);
    expect(basis?.adjusterHoldDays).toBe(7);
    const ladder = [
      ...new Set(
        Object.values(RMA_CROP_PROFILES).flatMap((profile) =>
          Object.keys(profile.producerPremiumCentsPerAcre).map(Number),
        ),
      ),
    ].sort((left, right) => left - right);
    expect(basis?.coverageLadder).toEqual(ladder);
    const corn = basis?.quotes?.find((quote) => quote.cropId === 'corn');
    expect(corn?.finalPlantingDay).toBe(
      RMA_CROP_PROFILES.corn.finalPlantingDay,
    );
    expect(corn?.finalPlantingRunDay).toBe(
      runDayFromJanDayOfYear(RMA_CROP_PROFILES.corn.finalPlantingDay),
    );
  });
});
