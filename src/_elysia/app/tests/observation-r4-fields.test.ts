import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#observation-r4-fields]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r4-fields',
    runRef,
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'local',
    seedVisible: false,
    day: 1,
    yearIndex: 0,
    horizonDays: 365,
    phase: 'morning',
    roundsLeft: 4,
    cashCents: 0,
    debtCents: 0,
    autonomyLabel: 'human',
    practice: false,
    resumable: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('observation round-4 field projections', () => {
  test('storage lot publishes aeration, intake clock and DON risk fields', async () => {
    const run = await createRun({ seed: 'r4-storage-fields' });
    const base = createSession(run);
    const state = base.run.state;
    const structure = {
      id: 'R4-BIN',
      name: 'R4 bin',
      capacity: 50_000,
      capacityUnit: 'bu',
      condition: 100,
      resaleValueCents: 0,
    };
    const lot = {
      id: 'R4-LOT-DON',
      productId: 'corn',
      quantity: 5_000,
      unit: 'bu',
      valueCents: 1_000_000,
      storageStructureId: structure.id,
      moisturePct: 18.2,
      grainTemperatureC: 24,
      grainHumidityPct: 71,
      wetHoldingHours: 14,
      wetHoldingLimitHours: 24,
      aerationEquilibriumTargetPct: 13.4,
      lastAerationAir: {
        airTemperatureC: 12.5,
        relativeHumidityPct: 63,
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        source: 'weather',
      },
      aerationFanHoursDay: state.clock.day,
      aerationFanHoursYearIndex: state.clock.yearIndex,
      aerationFanHoursOnDay: 3,
      donRiskPct: 42,
      fusariumRejected: false,
      storageQuality: {
        cropId: 'corn',
        handlingClass: 'grain',
        storedYearIndex: state.clock.yearIndex,
        storedDay: state.clock.day - 4,
        storageLossPct: 0.01,
      },
    };
    const patched = {
      ...state,
      structures: [structure],
      inventory: [lot],
    } as unknown as typeof state;
    const session = {
      ...base,
      run: { ...base.run, state: patched },
    };
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r4-storage',
      round: 0,
      phase: 'morning',
    });
    const row = context.desks?.storage?.lots.find(
      (candidate) => candidate.lotId === 'R4-LOT-DON',
    );
    expect(row).toBeDefined();
    expect(row?.storedYearIndex).toBe(state.clock.yearIndex);
    expect(row?.storedDay).toBe(state.clock.day - 4);
    expect(row?.grainHumidityPct).toBe(71);
    expect(row?.aerationEquilibriumTargetPct).toBe(13.4);
    expect(row?.aerationAirTemperatureC).toBe(12.5);
    expect(row?.aerationRelativeHumidityPct).toBe(63);
    expect(row?.aerationFanHoursUsedToday).toBe(3);
    expect(row?.donRiskPct).toBe(42);
    expect(row?.fusariumRejected).toBe(false);
  });

  test('manure desk publishes the recorded winter-spread variance state', async () => {
    const run = await createRun({ seed: 'r4-manure-variance' });
    const base = createSession(run);
    const state = base.run.state;
    const patched = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        manureVariances: [
          {
            id: 'DNRV-0-0',
            issuedYearIndex: state.clock.yearIndex,
            issuedDay: 12,
            kind: 'emergency_dnr_variance',
          },
        ],
      },
    } as unknown as typeof state;
    const session = {
      ...base,
      run: { ...base.run, state: patched },
    };
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r4-variance',
      round: 0,
      phase: 'morning',
    });
    expect(context.desks?.manure?.winterVariance).toEqual({
      id: 'DNRV-0-0',
      issuedYearIndex: state.clock.yearIndex,
      issuedDay: 12,
      status: 'active',
    });
  });

  test('beneficial desk publishes target kind, provenance, cap and strongest release', async () => {
    const run = await createRun({ seed: 'r5-beneficials-desk' });
    const base = createSession(run);
    const state = base.run.state;
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const day = 20;
    const patched = {
      ...state,
      clock: { ...state.clock, day },
      fields: state.fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              beneficials: [
                {
                  id: 'B-OBS',
                  beneficialId: 'lady_beetle',
                  releasedYearIndex: state.clock.yearIndex,
                  releasedDay: 1,
                  untilDay: 35,
                },
              ],
            }
          : field,
      ),
    } as unknown as typeof state;
    const session = { ...base, run: { ...base.run, state: patched } };
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r5-beneficials',
      round: 0,
      phase: 'morning',
    });
    const desk = context.desks?.beneficials;
    expect(desk?.profiles?.[0]?.targetKind).toBe('pest');
    expect(desk?.profiles?.[0]?.provenanceId).toBe(
      'beneficial-lady-beetle-release-band',
    );
    expect(desk?.profiles?.[0]?.provisional).toBe(true);
    const row = desk?.releases?.find((entry) => entry.id === 'B-OBS');
    expect(row).toMatchObject({
      fieldId,
      untilDay: 35,
      targetKind: 'pest',
      provisional: true,
      provenanceId: 'beneficial-lady-beetle-release-band',
    });
    expect(row?.windowTruncated).toBeUndefined();
    expect(row?.consumedLotId).toBeUndefined();
    expect(desk?.fieldCaps?.find((cap) => cap.fieldId === fieldId)).toEqual({
      fieldId,
      active: 1,
      max: 6,
      remaining: 5,
    });
    expect(
      desk?.strongestByField?.find((entry) => entry.fieldId === fieldId),
    ).toMatchObject({ id: 'B-OBS', beneficialId: 'lady_beetle' });
  });

  test('insurance desk publishes appeal policy, prevented-planting events and policy terms', async () => {
    const run = await createRun({ seed: 'r5-insurance-desk' });
    const base = createSession(run);
    const state = base.run.state;
    const policy = {
      policyId: 'P-R5',
      coverageLevel: 0.75,
      unitStructure: 'basic' as const,
      fields: [state.fields[0]?.id ?? 'F-001'],
      insuredAcres: 10,
      aph: 180,
      projectedPriceCents: 460,
      harvestPriceCentsPerBu: 520,
      premiumCents: 1_000,
      subsidyPct: 0.5,
      salesClosingDay: 30,
      acreageReportDay: 130,
      premiumDueDay: 300,
      dec10CutoffDay: 344,
      finalPlantingDay: 150,
      cropId: 'corn',
    };
    const patched = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        insurance: { policies: [policy] },
      },
    } as unknown as typeof state;
    const session = { ...base, run: { ...base.run, state: patched } };
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r5-insurance',
      round: 0,
      phase: 'morning',
    });
    const desk = context.desks?.insurance;
    expect(desk?.appealPolicy).toMatchObject({
      windowDays: 60,
      windowStarts: 'loss_day',
      paysAs: 'other_income',
    });
    expect(desk?.preventedPlantingEvents).toContain('flood');
    expect(desk?.adjusterHoldDays).toBe(7);
    const row = desk?.policies.find((entry) => entry.policyId === 'P-R5');
    expect(row).toMatchObject({
      subsidyPct: 0.5,
      harvestPriceCentsPerBu: 520,
      dec10CutoffDay: 344,
      finalPlantingDay: 150,
    });
  });

  test('community standing publishes donation rules and complaint text/evidence band', async () => {
    const run = await createRun({ seed: 'r5-community-desk' });
    const base = createSession(run);
    const state = base.run.state;
    const neighbour = {
      id: 'N-R5',
      name: 'R5 Neighbour',
      kind: 'farm' as const,
      acres: 100,
      distanceKm: 2,
      bearing: 'north' as const,
      sensitiveCrop: true,
      waterBody: false,
      standing: 50,
      complaints: 1,
    };
    const notice = {
      id: 'NOTICE-R5',
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
      code: 'SPRAY_DRIFT_COMPLAINT',
      neighbourId: neighbour.id,
      message: 'R5 Neighbour filed a drift complaint about F-001',
    };
    const patched = {
      ...state,
      neighbours: [neighbour],
      notices: [notice],
    } as unknown as typeof state;
    const session = { ...base, run: { ...base.run, state: patched } };
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-r5-community',
      round: 0,
      phase: 'morning',
    });
    const standing = context.desks?.community?.standing as
      | Record<string, unknown>
      | undefined;
    expect(standing?.['donationRules']).toEqual({
      kinds: ['food_bank', 'town', 'farm'],
      townMaxDistanceKm: 5,
    });
    const chain = standing?.['complaintChain'] as
      | readonly Record<string, unknown>[]
      | undefined;
    expect(chain?.[0]).toMatchObject({
      id: 'NOTICE-R5',
      reportedText: 'R5 Neighbour filed a drift complaint about F-001',
      source: 'spray',
    });
  });
});
