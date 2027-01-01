/** Regression coverage for the soil-lab-latency farmer audit. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { settleSoilTestNitrateCredits } from '../../../src/farmbench/engine/soil-test.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;

interface SoilTestData {
  readonly availableAt: { readonly yearIndex: number; readonly day: number };
  readonly warnings?: readonly { readonly cause: string }[];
  readonly invalidatedAnalytes?: readonly string[];
}

interface ManagementZoneData {
  readonly prescriptionsPending?: boolean;
  readonly zones?: readonly {
    readonly source?: string;
    readonly prescriptions?: readonly { readonly ratePerAcre: number }[];
  }[];
}

interface SoilReportRow {
  readonly tests: readonly {
    readonly stale?: boolean;
    readonly staleAfterDays?: number;
    readonly nitrateCreditSettlement?: {
      readonly creditedKgHa: number;
      readonly appliedKgHa?: number;
      readonly poolBeforeKgHa?: number;
      readonly poolAfterKgHa?: number;
    };
  }[];
}

interface BandData {
  readonly nitrateCredit: {
    readonly available: boolean;
    readonly ageDays: number;
    readonly freshnessFactor: number;
    readonly stale?: boolean;
    readonly lbPerAcre: number;
  };
}

interface FertiliseData {
  readonly rateSource?: string;
  readonly effectiveRateLbPerAcre?: number;
  readonly creditedRateLbNPerAcre?: number;
  readonly nitrateCreditLbNPerAcre?: number;
  readonly creditedNRecommendation?: {
    readonly rateLbNPerAcre: number;
  };
  readonly warnings?: readonly string[];
}

interface ScoutData {
  readonly record: {
    readonly observation: {
      readonly values: { readonly precipitationMm7d: number };
    };
  };
}

/** With fertilizer N inventory. */
function withFertilizerN(state: FarmState, quantity = 100_000): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-N-SOIL-LAB',
        productId: 'fertilizer-n',
        quantity,
        unit: 'lb',
        valueCents: 500_000,
      },
    ],
  };
}

/** Sets the session clock to a morning on the given run day. */
function setMorningDay(session: Session, day: number): void {
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: clockAtTick((day - 1) * 4),
    },
  };
}

// @lat: [[unit-runner#Runner unit tests#soil-test tools]]
describe('soil-lab-latency farmer regressions', () => {
  test('get_management_zones withholds pending precision-grid rates until availability', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const sampled = await invokeTool(session, 'soil_test', {
      fieldId: 'F-001',
      samplingMode: 'precision_grid',
    });
    expect(sampled.code).toBe('OK');
    const sampledData = sampled.data as SoilTestData;

    const pending = await invokeTool(session, 'get_management_zones', {
      fieldId: 'F-001',
    });
    expect(pending.code).toBe('OK');
    const pendingData = pending.data as ManagementZoneData;
    expect(pendingData.prescriptionsPending).toBe(true);
    const pendingRates = (pendingData.zones ?? []).flatMap((zone) =>
      (zone.prescriptions ?? []).map((rx) => rx.ratePerAcre),
    );
    expect(pendingRates).toEqual([]);
    const pendingManagementZones = (pendingData.zones ?? []).filter(
      (zone) => zone.source === 'managementZones',
    );
    expect(pendingManagementZones).toEqual([]);

    setMorningDay(session, sampledData.availableAt.day);
    const available = await invokeTool(session, 'get_management_zones', {
      fieldId: 'F-001',
    });
    expect(available.code).toBe('OK');
    const availableData = available.data as ManagementZoneData;
    const availableRates = (availableData.zones ?? []).flatMap((zone) =>
      (zone.prescriptions ?? []).map((rx) => rx.ratePerAcre),
    );
    expect(availableRates.length).toBeGreaterThan(0);
    expect(availableRates.every((rate) => rate > 0)).toBe(true);
  });

  test('get_soil_report and its alias both accept fieldId', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    const report = await invokeTool(session, 'get_soil_report', {
      fieldId: 'F-001',
    });
    expect(report.code).toBe('OK');
    expect(report.data as SoilReportRow[]).toHaveLength(1);
    const status = await invokeTool(session, 'get_soil_status', {
      fieldId: 'F-001',
    });
    expect(status.code).toBe('OK');
    expect(status.data as SoilReportRow[]).toHaveLength(1);
  });

  test('bare-ground tests decay by age, consumers agree, and old results are flagged stale', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: withFertilizerN({
        ...session.run.state,
        fields: session.run.state.fields.map((field) =>
          field.id === 'F-001'
            ? {
                ...field,
                fieldHistory: [{ cropId: 'corn', yearIndex: 0 }],
              }
            : field,
        ),
      }),
    };
    await invokeTool(session, 'soil_test', { fieldId: 'F-001' });
    setMorningDay(session, 31);

    const band = await invokeTool(session, 'get_corn_mrtn_n_rate_band', {
      previousCropId: 'corn',
      fieldId: 'F-001',
    });
    expect(band.code).toBe('OK');
    const bandData = band.data as BandData;
    expect(bandData.nitrateCredit.available).toBe(true);
    expect(bandData.nitrateCredit.ageDays).toBe(30);
    expect(bandData.nitrateCredit.freshnessFactor).toBeCloseTo(0.5, 9);
    expect(bandData.nitrateCredit.stale).toBe(false);

    const fertilise = await invokeTool(session, 'fertilise_field', {
      field_id: 'F-001',
      product_id: 'fertilizer-n',
      rate_lb_ac: 10,
    });
    expect(['OK', 'QUEUED']).toContain(fertilise.code);
    const fertiliseData = fertilise.data as FertiliseData;
    expect(fertiliseData.nitrateCreditLbNPerAcre).toBeCloseTo(
      Math.round(bandData.nitrateCredit.lbPerAcre * 1000) / 1000,
      6,
    );
    expect(
      fertiliseData.warnings?.some((warning) =>
        warning.startsWith('corn_underfed:'),
      ),
    ).toBe(true);

    setMorningDay(session, 4 * 365 + 2);
    const staleReport = await invokeTool(session, 'get_soil_report', {
      fieldId: 'F-001',
    });
    const staleRow = (staleReport.data as SoilReportRow[])[0];
    const staleTest = staleRow?.tests[0];
    expect(staleTest?.stale).toBe(true);
    expect(staleTest?.staleAfterDays).toBe(365 * 4);
  });

  test('fertilise_field defaults to the credited recommendation when rate is omitted', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: withFertilizerN({
        ...session.run.state,
        fields: session.run.state.fields.map((field) =>
          field.id === 'F-001'
            ? {
                ...field,
                fieldHistory: [{ cropId: 'corn', yearIndex: 0 }],
              }
            : field,
        ),
      }),
    };
    const result = await invokeTool(session, 'fertilise_field', {
      field_id: 'F-001',
      product_id: 'fertilizer-n',
    });
    expect(['OK', 'QUEUED']).toContain(result.code);
    const resultData = result.data as FertiliseData;
    expect(resultData.rateSource).toBe('credited_recommendation');
    expect(resultData.effectiveRateLbPerAcre).toBe(
      resultData.creditedNRecommendation?.rateLbNPerAcre,
    );
    expect(resultData.creditedRateLbNPerAcre).toBe(
      resultData.creditedNRecommendation?.rateLbNPerAcre,
    );
    expect(resultData.nitrateCreditLbNPerAcre).toBe(0);
  });

  test('fertilise_field accepts the camelCase rate alias', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: withFertilizerN(session.run.state),
    };
    const result = await invokeTool(session, 'fertilise_field', {
      field_id: 'F-001',
      product_id: 'fertilizer-n',
      rateLbPerAcre: 10,
    });
    expect(['OK', 'QUEUED']).toContain(result.code);
    expect((result.data as FertiliseData).effectiveRateLbPerAcre).toBe(10);
  });

  test('seed-1 state reaches waterlogging and recent-heavy-rain sampling warnings', async () => {
    const wetRun = await createRun({ seed: '1' });
    const wetSession = createSession(wetRun);
    setMorningDay(wetSession, 178);
    const waterlogged = await invokeTool(wetSession, 'soil_test', {
      fieldId: 'F-001',
    });
    expect(waterlogged.code).toBe('OK');
    const waterloggedData = waterlogged.data as SoilTestData;
    expect(waterloggedData.warnings?.map((warning) => warning.cause)).toContain(
      'waterlogging',
    );
    expect(waterloggedData.invalidatedAnalytes).toContain('nitrateNitrogenPpm');

    const rainRun = await createRun({ seed: '1' });
    const rainSession = createSession(rainRun);
    setMorningDay(rainSession, 102);
    const heavyRain = await invokeTool(rainSession, 'soil_test', {
      fieldId: 'F-001',
    });
    expect(heavyRain.code).toBe('OK');
    const heavyRainData = heavyRain.data as SoilTestData;
    expect(heavyRainData.warnings?.map((warning) => warning.cause)).toContain(
      'recent_heavy_rain',
    );
    expect(heavyRainData.invalidatedAnalytes).toContain('nitrateNitrogenPpm');
  });

  test('night settlement exposes applied kg/ha and get_soil_report surfaces it', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    await invokeTool(session, 'soil_test', { fieldId: 'F-001' });
    setMorningDay(session, 3);
    const settledState = settleSoilTestNitrateCredits(session.run.state);
    const settlement =
      settledState.fields[0]?.soilTests?.[0]?.nitrateCreditSettlement;
    expect(settlement?.appliedKgHa).toBe(0);
    expect(settlement?.poolBeforeKgHa).toBeCloseTo(55, 6);
    expect(settlement?.poolAfterKgHa).toBeCloseTo(55, 6);
    session.run = { ...session.run, state: settledState };
    const report = await invokeTool(session, 'get_soil_report', {
      fieldId: 'F-001',
    });
    const reported = (report.data as SoilReportRow[])[0]?.tests[0]
      ?.nitrateCreditSettlement;
    expect(reported?.creditedKgHa).toBeCloseTo(
      settlement?.creditedKgHa ?? 0,
      6,
    );
    expect(reported?.appliedKgHa).toBe(0);
    expect(reported?.poolBeforeKgHa).toBeCloseTo(55, 6);
    expect(reported?.poolAfterKgHa).toBeCloseTo(55, 6);
  });

  test('scout_field_visit moisture observation changes subsequent sampling conditions', async () => {
    const baselineRun = await createRun({ seed: '1' });
    const baselineSession = createSession(baselineRun);
    await invokeTool(baselineSession, 'soil_test', { fieldId: 'F-001' });
    const baselineConditions =
      baselineSession.run.state.fields[0]?.soilTests?.[0]?.samplingConditions;

    const scoutedRun = await createRun({ seed: '1' });
    const scoutedSession = createSession(scoutedRun);
    const scout = await invokeTool(scoutedSession, 'scout_field_visit', {
      fieldId: 'F-001',
      focus: 'moisture',
    });
    expect(scout.code).toBe('OK');
    const scoutData = scout.data as ScoutData;
    await invokeTool(scoutedSession, 'soil_test', { fieldId: 'F-001' });
    const scoutedConditions =
      scoutedSession.run.state.fields[0]?.soilTests?.[0]?.samplingConditions;
    expect(scoutedConditions).not.toEqual(baselineConditions);
    expect(scoutedConditions?.precipitationHistoryDays).toBe(7);
    expect(scoutedConditions?.precipitationPastSevenDaysMm).toBeCloseTo(
      scoutData.record.observation.values.precipitationMm7d,
      6,
    );
  });
});
