/** Insurance slice round 2: subsidy authority, APH history, PP cutoff, proof ids, coinsurance. */
import { describe, expect, test } from 'bun:test';
import { RMA_CROP_PROFILES } from '../../../src/farmbench/engine/calibrated-finance.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  claimDocumentsFiledForCrop,
  proofOfLossCrop,
} from '../../../src/farmbench/engine/insurance-engine.ts';
import {
  acreageReportKey,
  programDocFiledKey,
} from '../../../src/farmbench/engine/programs.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { insuranceToolEntries } from '../../../src/farmbench/tools/registry/insurance.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-08b]]
function invokeInsurance(state: FarmState, name: string, args: unknown) {
  const entry = insuranceToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing insurance tool ${name}`);
  return entry.tool.invoke(state, args, undefined);
}

function onDay(state: FarmState, day: number): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      ticks: state.clock.yearIndex * 1460 + (day - 1) * 4,
    },
  };
}

function onYear(state: FarmState, yearIndex: number, day = 1): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      yearIndex,
      day,
      ticks: yearIndex * 1460 + (day - 1) * 4,
    },
  };
}

function withAcreageReport(
  state: FarmState,
  acres = 100,
  crop = 'corn',
): FarmState {
  return {
    ...state,
    programsState: {
      applications: [
        ...(state.programsState?.applications ?? []),
        acreageReportKey({
          yearIndex: state.clock.yearIndex,
          crop,
          filedAcres: acres,
        }),
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

function withEvent(
  state: FarmState,
  startDay: number,
  expiresDay: number,
  eventId = 'flood',
): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: `EV-S08B-${eventId}`,
        eventId,
        name: eventId,
        day: startDay,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        startTick: state.clock.yearIndex * 1460 + (startDay - 1) * 4,
        expiresAtTick: state.clock.yearIndex * 1460 + (expiresDay - 1) * 4 + 3,
        severity: 'high',
        affectedSystems: ['fields'],
      },
    ],
  };
}

function withStructure(
  state: FarmState,
  id: string,
  valueCents: number,
): FarmState {
  return {
    ...state,
    structures: [
      ...(state.structures ?? []),
      {
        id,
        name: `Insured ${id}`,
        capacity: 1,
        capacityUnit: 'head',
        condition: 100,
        resaleValueCents: valueCents,
      },
    ],
  };
}

function withIncident(
  state: FarmState,
  openedDay: number,
  assetId: string,
  damageWriteDownCents: number,
  id = 'INC-S08B-1',
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      incidents: [
        {
          id,
          kind: 'barn_fire',
          openedYearIndex: state.clock.yearIndex,
          openedDay,
          status: 'open',
          actions: [],
          lossPosted: false,
          assetIds: [assetId],
          damageWriteDownCents,
        },
      ],
    },
  };
}

describe('insurance slice 2: subsidy authority', () => {
  test('enrollment publishes the subsidy of the chosen coverage row', async () => {
    const run = await createRun({ seed: 'slice08b-subsidy' });
    const enrolled = invokeInsurance(onDay(run.state, 1), 'enroll_insurance', {
      policyId: 'POL-S08B-SUB',
      coverageLevel: 0.85,
      insuredAcres: 100,
      subsidyPct: 0.99,
    });
    expect(enrolled.code).toBe('OK');
    const data = enrolled.data as {
      subsidyPct: number;
      ignoredArgs: readonly string[];
    };
    expect(data.subsidyPct).toBe(0.38);
    expect(data.ignoredArgs).toContain('subsidyPct');
  });
});

function harvestYear(yearIndex: number, bushels: number) {
  return { cropId: 'corn', yearIndex, day: 300, bushels, acres: 100 };
}

describe('insurance slice 2: APH from harvest history', () => {
  test('four or more prior years average into APH and are persisted', async () => {
    const run = await createRun({ seed: 'slice08b-aph' });
    const state: FarmState = {
      ...onYear(run.state, 6),
      harvestLog: [
        harvestYear(2, 10_000),
        harvestYear(3, 12_000),
        harvestYear(4, 14_000),
        harvestYear(5, 16_000),
        harvestYear(6, 99_900),
      ],
    };
    const enrolled = invokeInsurance(state, 'enroll_insurance', {
      policyId: 'POL-S08B-APH',
      coverageLevel: 0.8,
      insuredAcres: 100,
      aph: 1,
    });
    expect(enrolled.code).toBe('OK');
    const data = enrolled.data as {
      aph: number;
      aphHistoryYears?: number;
      ignoredArgs: readonly string[];
    };
    expect(data.aph).toBe(130);
    expect(data.aphHistoryYears).toBe(4);
    expect(data.ignoredArgs).toContain('aph');
  });

  test('short history averages documented years with the catalog backfill', async () => {
    const run = await createRun({ seed: 'slice08b-aph-short' });
    const state: FarmState = {
      ...onYear(run.state, 4),
      harvestLog: [
        harvestYear(1, 10_000),
        harvestYear(2, 12_000),
        harvestYear(3, 14_000),
      ],
    };
    const enrolled = invokeInsurance(state, 'enroll_insurance', {
      policyId: 'POL-S08B-APH-SHORT',
      coverageLevel: 0.8,
      insuredAcres: 40,
    });
    expect(enrolled.code).toBe('OK');
    const data = enrolled.data as { aph: number; aphHistoryYears?: number };
    expect(data.aph).toBe(
      (100 + 120 + 140 + RMA_CROP_PROFILES.corn.aphBuPerAcre) / 4,
    );
    expect(data.aphHistoryYears).toBe(3);
  });

  test('a single documented year is backfilled to the minimum window', async () => {
    const run = await createRun({ seed: 'slice08b-aph-short-1' });
    const state: FarmState = {
      ...onYear(run.state, 4),
      harvestLog: [harvestYear(3, 5_000)],
    };
    const enrolled = invokeInsurance(state, 'enroll_insurance', {
      policyId: 'POL-S08B-APH-SHORT-1',
      coverageLevel: 0.8,
      insuredAcres: 40,
    });
    expect(enrolled.code).toBe('OK');
    const data = enrolled.data as { aph: number; aphHistoryYears?: number };
    expect(data.aph).toBe((50 + 3 * RMA_CROP_PROFILES.corn.aphBuPerAcre) / 4);
    expect(data.aphHistoryYears).toBe(1);
  });
});

describe('insurance slice 2: prevented-planting cutoff', () => {
  const prepared = async (seed: string) => {
    const run = await createRun({ seed });
    const enrolled = invokeInsurance(onDay(run.state, 1), 'enroll_insurance', {
      policyId: 'POL-S08B-PP',
      coverageLevel: 0.8,
      insuredAcres: 100,
    });
    expect(enrolled.code).toBe('OK');
    return withEvent(withAcreageReport(enrolled.state), 100, 360);
  };

  test('a claim filed after the Dec 10 cutoff is refused', async () => {
    const state = onDay(await prepared('slice08b-pp-late'), 345);
    const claimed = invokeInsurance(state, 'claim_prevented_planting', {
      policyId: 'POL-S08B-PP',
      eventId: 'flood',
      acres: 10,
    });
    expect(claimed.code).toBe('DEADLINE_PASSED');
    const data = claimed.data as {
      dec10CutoffDay?: number;
      reason?: string;
    };
    expect(data.dec10CutoffDay).toBe(344);
    expect(data.reason).toBe('claim filed after the Dec 10 cutoff');
    expect(claimed.state.scheduled).toHaveLength(state.scheduled.length);
  });

  test('the same event claimed before the cutoff still schedules', async () => {
    const state = onDay(await prepared('slice08b-pp-ontime'), 102);
    const claimed = invokeInsurance(state, 'claim_prevented_planting', {
      policyId: 'POL-S08B-PP',
      eventId: 'flood',
      acres: 10,
    });
    expect(claimed.code).toBe('OK');
    expect(
      claimed.state.scheduled.some(
        (item) => item.kind === 'prevented_planting_payment',
      ),
    ).toBe(true);
  });
});

describe('insurance slice 2: proof-of-loss document identity', () => {
  test('only a canonical proof id naming the crop satisfies claim documents', async () => {
    const run = await createRun({ seed: 'slice08b-proof' });
    const base = withAcreageReport(run.state);
    const withDoc = (document: string): FarmState => ({
      ...base,
      programsState: {
        applications: [
          ...(base.programsState?.applications ?? []),
          programDocFiledKey(document),
        ],
        funds: base.programsState?.funds ?? {},
      },
    });
    expect(
      claimDocumentsFiledForCrop(withDoc('proof_of_loss_corn'), 0, 'corn'),
    ).toBe(false);
    expect(
      claimDocumentsFiledForCrop(withDoc('proof_of_loss:corn'), 0, 'corn'),
    ).toBe(true);
    expect(
      claimDocumentsFiledForCrop(withDoc('corn:proof_of_loss:0'), 0, 'corn'),
    ).toBe(true);
    expect(proofOfLossCrop('proof_of_loss_corn')).toBeNull();
    expect(proofOfLossCrop('proof_of_loss:corn')).toBe('corn');
    expect(proofOfLossCrop('corn/proof_of_loss')).toBe('corn');
  });
});

describe('insurance slice 2: coinsurance at claim settlement', () => {
  test('an under-insured structure recovers the coinsured share', async () => {
    const run = await createRun({ seed: 'slice08b-coinsurance' });
    const state = onDay(
      withIncident(
        withStructure(run.state, 'B-S08B', 1_000_000),
        2,
        'B-S08B',
        45_000,
      ),
      2,
    );
    const enrolled = invokeInsurance(state, 'enroll_non_crop_policy', {
      policyId: 'B-S08B',
      sumInsuredCents: 500_000,
      renewalDay: 365,
      deductibleCents: 0,
      carriedCents: 500_000,
    });
    expect(enrolled.code).toBe('OK');
    const claimState = onDay(enrolled.state, 4);
    const claim = invokeInsurance(claimState, 'claim_non_crop_loss', {
      policyId: 'B-S08B',
      incidentId: 'INC-S08B-1',
    });
    expect(claim.code).toBe('OK');
    const data = claim.data as { lossCents: number; payoutCents: number };
    expect(data.lossCents).toBe(45_000);
    expect(data.payoutCents).toBe(28_125);
    const quote = invokeInsurance(claimState, 'get_non_crop_insurance', {
      policyId: 'B-S08B',
      incidentId: 'INC-S08B-1',
    });
    const quoted = quote.data as {
      requiredCents: number;
      coinsurancePct: number;
    };
    expect(quoted.requiredCents).toBe(800_000);
    expect(quoted.coinsurancePct).toBe(0.625);
  });

  test('a fully carried structure still recovers the full incident loss', async () => {
    const run = await createRun({ seed: 'slice08b-coinsurance-full' });
    const state = onDay(
      withIncident(
        withStructure(run.state, 'B-S08B-FULL', 1_000_000),
        2,
        'B-S08B-FULL',
        45_000,
      ),
      2,
    );
    const enrolled = invokeInsurance(state, 'enroll_non_crop_policy', {
      policyId: 'B-S08B-FULL',
      sumInsuredCents: 1_000_000,
      renewalDay: 365,
      deductibleCents: 0,
      carriedCents: 1_000_000,
    });
    expect(enrolled.code).toBe('OK');
    const claim = invokeInsurance(
      onDay(enrolled.state, 4),
      'claim_non_crop_loss',
      {
        policyId: 'B-S08B-FULL',
        incidentId: 'INC-S08B-1',
      },
    );
    expect(claim.code).toBe('OK');
    expect((claim.data as { payoutCents: number }).payoutCents).toBe(45_000);
  });
});
