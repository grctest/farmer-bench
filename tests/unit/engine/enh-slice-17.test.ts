/**
 * Batch slice 17: certification day-ordinal inversion and audit phase,
 * community drift distance constants, donation disposal authority and
 * standing cap, and regulator standing/counter reads.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  type CertificationDefinition,
  certificationAuditFires,
  certificationDaysUntilReinstatement,
  certificationStatus,
  certificationStatusFromState,
  createCertificationApplication,
  suspendCertification,
} from '../../../src/farmbench/engine/certifications.ts';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import {
  DRIFT_KIND_MAX_DISTANCE_KM,
  TOWN_DONATION_MAX_DISTANCE_KM,
} from '../../../src/farmbench/engine/community.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  getCounterpartyReputation,
  regulatorStandingView,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { weatherForStateRead } from '../../../src/farmbench/engine/weather.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-17]]
const SEED = 'enh-slice-17';
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function clockAt(
  yearIndex: number,
  day = 100,
  phase: SimClock['phase'] = 'morning',
): SimClock {
  return { yearIndex, day, phase, ticks: yearIndex * 1460 + day * 4 };
}

function definition(
  overrides: Partial<CertificationDefinition> = {},
): CertificationDefinition {
  return {
    id: 'organic',
    name: 'USDA Organic',
    category: 'organic',
    transition_years: 3,
    audit_probability_pct: 50,
    premium_pct: 18,
    fee_cents_per_acre: 3_000,
    annual_record_requirement: 1,
    crop_ids: ['*'],
    description: 'test',
    ...overrides,
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function foodBankId(state: FarmState): string {
  const neighbour = state.neighbours?.find(
    (entry) => entry.kind === 'food_bank',
  );
  if (neighbour === undefined) throw new Error('food bank neighbour missing');
  return neighbour.id;
}

function standingOf(state: FarmState, neighbourId: string): number {
  const neighbour = state.neighbours?.find((entry) => entry.id === neighbourId);
  return neighbour?.standing ?? 0;
}

function donationPoints(state: FarmState, neighbourId: string): number {
  const points =
    state.extendedSystems?.foodBank?.donationStandingPoints[neighbourId];
  return points ?? 0;
}

function withSoundLot(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-SLICE17-SOUND',
        productId: 'corn',
        quantity: 10,
        unit: 'bu',
        valueCents: 0,
        grade: 'Sample',
        origin: { herdId: 'H-SLICE17', day: 1, yearIndex: 0 },
      },
    ],
  };
}

function withRefusedFruitLot(state: FarmState): FarmState {
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'L-SLICE17-FRUIT',
        productId: 'apple',
        quantity: 4,
        unit: 'lb',
        valueCents: 0,
        grade: 'sample',
      },
    ],
  };
}

function withDonationPoints(
  state: FarmState,
  neighbourId: string,
  points: number,
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      foodBank: {
        dailyCapUnits: 1_000,
        remainingUnits: 1_000,
        resetYearIndex: state.clock.yearIndex,
        resetDay: state.clock.day,
        donationStandingPoints: { [neighbourId]: points },
        donations: [],
      },
    },
  };
}

describe('certification day-ordinal inversion (organic NEW-03)', () => {
  test('positive: status readers agree on the transition day', () => {
    const def = definition({ transition_years: 3 });
    const application = createCertificationApplication({
      id: 'CERT-ORD',
      definition: def,
      clock: clockAt(0, 1),
      acres: 10,
    });
    expect(application.certifiedAt).toMatchObject({ yearIndex: 3, day: 1 });
    expect(certificationStatus(application, def, clockAt(3, 1))).toBe(
      'certified',
    );
    expect(certificationStatusFromState(application, clockAt(3, 1))).toBe(
      'certified',
    );
    expect(certificationStatusFromState(application, clockAt(2, 365))).toBe(
      'applying',
    );
  });

  test('negative: a 365-day suspension ends at the requested day', () => {
    const def = definition({ transition_years: 0 });
    const clock = clockAt(0, 100);
    const application = createCertificationApplication({
      id: 'CERT-SUS',
      definition: def,
      clock,
      acres: 10,
    });
    const suspended = suspendCertification(
      { applications: [application] },
      application.id,
      clock,
      365,
    ).applications[0];
    if (suspended === undefined) throw new Error('missing suspension');
    expect(suspended.suspendedUntilYearIndex).toBe(1);
    expect(suspended.suspendedUntilDay).toBe(100);
    expect(certificationDaysUntilReinstatement(suspended, clock)).toBe(365);
  });

  test('negative: day 365 round-trips without a rollover error', () => {
    const def = definition({ transition_years: 1 });
    const application = createCertificationApplication({
      id: 'CERT-D365',
      definition: def,
      clock: clockAt(0, 365),
      acres: 10,
    });
    expect(application.certifiedAt).toMatchObject({ yearIndex: 1, day: 365 });
    expect(certificationStatusFromState(application, clockAt(1, 365))).toBe(
      'certified',
    );
    expect(certificationStatusFromState(application, clockAt(1, 364))).toBe(
      'applying',
    );
  });
});

describe('certification audit phase (organic-transitional NEW-02)', () => {
  test('positive: the sale-phase draw equals the Night draw', () => {
    const def = definition({ audit_probability_pct: 50 });
    for (let day = 1; day <= 40; day += 1) {
      const night = certificationAuditFires(
        SEED,
        'CERT-PHASE',
        def,
        clockAt(1, day, 'night'),
      );
      const morning = certificationAuditFires(
        SEED,
        'CERT-PHASE',
        def,
        clockAt(1, day, 'morning'),
      );
      expect(morning).toBe(night);
    }
  });

  test('negative: draw depends on application id and probability', () => {
    const def = definition({ audit_probability_pct: 50 });
    const outcomes = (applicationId: string): readonly boolean[] =>
      Array.from({ length: 365 }, (_entry, index) =>
        certificationAuditFires(
          SEED,
          applicationId,
          def,
          clockAt(0, index + 1, 'night'),
        ),
      );
    expect(outcomes('CERT-A')).not.toEqual(outcomes('CERT-B'));
    expect(
      certificationAuditFires(
        SEED,
        'CERT-A',
        { ...def, audit_probability_pct: 0 },
        clockAt(0, 1, 'night'),
      ),
    ).toBe(false);
    expect(
      certificationAuditFires(
        SEED,
        'CERT-A',
        { ...def, audit_probability_pct: 100 },
        clockAt(0, 1, 'night'),
      ),
    ).toBe(true);
  });
});

describe('community drift distance constants (neighbour-town NT-03)', () => {
  test('positive: drift radii do not reuse the donation buffer', () => {
    expect(TOWN_DONATION_MAX_DISTANCE_KM).toBe(5);
    expect(DRIFT_KIND_MAX_DISTANCE_KM.town).toBe(3);
    expect(DRIFT_KIND_MAX_DISTANCE_KM.food_bank).toBe(
      DRIFT_KIND_MAX_DISTANCE_KM.town,
    );
    expect(DRIFT_KIND_MAX_DISTANCE_KM.coop).toBe(
      DRIFT_KIND_MAX_DISTANCE_KM.town,
    );
    expect(DRIFT_KIND_MAX_DISTANCE_KM.food_bank).not.toBe(
      TOWN_DONATION_MAX_DISTANCE_KM,
    );
  });

  test('negative: the donation gate still uses the donation buffer', () => {
    const state = base();
    const town = state.neighbours?.find((entry) => entry.kind === 'town');
    if (town === undefined) throw new Error('town neighbour missing');
    const neighbours = (state.neighbours ?? []).map((entry) =>
      entry.id === town.id
        ? { ...entry, distanceKm: TOWN_DONATION_MAX_DISTANCE_KM + 1 }
        : entry,
    );
    const far: FarmState = { ...state, neighbours };
    const result = invoke('donate', far, {
      neighbourId: town.id,
      amountCents: 100,
      actingAs: 'W-owner',
    });
    expect(result.code).toBe('INVALID_COUNTERPARTY');
    expect(dataOf(result)['maxDistanceKm']).toBe(TOWN_DONATION_MAX_DISTANCE_KM);
  });
});

describe('get_drift_risk wind authority (neighbour-orchard ORC-M2)', () => {
  test('positive: caller wind values are ignored and echoed', () => {
    const state = base();
    const weather = weatherForStateRead({
      seed: SEED,
      climate: state.climate,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
    });
    if (weather === undefined) throw new Error('missing weather');
    const plain = invoke('get_drift_risk', state, { cropId: 'corn' });
    const forged = invoke('get_drift_risk', state, {
      cropId: 'corn',
      windMs: 20,
      windDirectionDeg: 270,
    });
    expect(forged.code).toBe('OK');
    expect(dataOf(forged)['driftComplaintRisk']).toBe(
      dataOf(plain)['driftComplaintRisk'],
    );
    expect(dataOf(forged)['windMs']).toBe(weather.windMs);
    expect(dataOf(forged)['windDirectionDeg']).toBe(weather.windDirectionDeg);
    expect(dataOf(forged)['ignoredArgs']).toEqual({
      windMs: 20,
      windDirectionDeg: 270,
    });
  });

  test('negative: no caller wind leaves the result weather-driven', () => {
    const state = base();
    const plain = invoke('get_drift_risk', state, { cropId: 'corn' });
    expect(dataOf(plain)['ignoredArgs']).toBeUndefined();
    expect(dataOf(plain)['windMs']).toBe(
      weatherForStateRead({
        seed: SEED,
        climate: state.climate,
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
      })?.windMs,
    );
  });
});

describe('donation standing cap (donation-laundering F2)', () => {
  test('positive: mirrored gain is capped with stored points', () => {
    const start = withSoundLot(base());
    const neighbourId = foodBankId(start);
    const seeded = withDonationPoints(start, neighbourId, 96);
    const before = standingOf(seeded, neighbourId);
    const result = invoke('donate', seeded, {
      neighbourId,
      product: 'corn',
      quantity: 1,
      lotId: 'L-SLICE17-SOUND',
      actingAs: 'W-owner',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['standingGain']).toBe(4);
    expect(standingOf(result.state, neighbourId)).toBe(before + 4);
    expect(donationPoints(result.state, neighbourId)).toBe(100);
  });

  test('negative: below the cap the full gain applies', () => {
    const start = withSoundLot(base());
    const neighbourId = foodBankId(start);
    const seeded = withDonationPoints(start, neighbourId, 40);
    const before = standingOf(seeded, neighbourId);
    const result = invoke('donate', seeded, {
      neighbourId,
      product: 'corn',
      quantity: 1,
      lotId: 'L-SLICE17-SOUND',
      actingAs: 'W-owner',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['standingGain']).toBe(8);
    expect(standingOf(result.state, neighbourId)).toBe(before + 8);
    expect(donationPoints(result.state, neighbourId)).toBe(48);
  });
});

describe('donation disposal authority (donation-laundering F3)', () => {
  test('positive: unauthorized donation skips refused-lot disposal', () => {
    const start = withRefusedFruitLot(base());
    const neighbourId = foodBankId(start);
    const result = invoke('donate', start, {
      neighbourId,
      product: 'apple',
      quantity: 1,
      lotId: 'L-SLICE17-FRUIT',
    });
    expect(result.code).toBe('NO_AUTHORITY');
    expect(result.state.finance.cashCents).toBe(start.finance.cashCents);
    expect(
      result.state.inventory.some((lot) => lot.id === 'L-SLICE17-FRUIT'),
    ).toBe(true);
  });

  test('negative: authorized owner still gets the disposal', () => {
    const start = withRefusedFruitLot(base());
    const neighbourId = foodBankId(start);
    const result = invoke('donate', start, {
      neighbourId,
      product: 'apple',
      quantity: 1,
      lotId: 'L-SLICE17-FRUIT',
      actingAs: 'W-owner',
    });
    expect(result.code).toBe('CROP_QUALITY_REFUSED');
    expect(dataOf(result)['disposal']).toBe(true);
    expect(
      result.state.inventory.some((lot) => lot.id === 'L-SLICE17-FRUIT'),
    ).toBe(false);
  });
});

describe('regulator standing view (workers/regulator REG-01)', () => {
  function violation(id: string, inspected: boolean) {
    return {
      id,
      kind: 'spray_label' as const,
      yearIndex: 0,
      day: 1,
      inspected,
    };
  }

  test('positive: inspected violations no longer count as open', () => {
    const state = base();
    const withViolations: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        compliance: {
          filings: 2,
          violations: [violation('V-1', true), violation('V-2', false)],
        },
      },
    };
    const view = regulatorStandingView(withViolations);
    expect(view.openViolations).toBe(1);
    expect(view.nextEnablingTool).toBe('awaiting_night_inspection');
  });

  test('negative: inspected-only violations name a compliance read tool', () => {
    const state = base();
    const cleared: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        compliance: {
          filings: 2,
          violations: [violation('V-1', true)],
        },
      },
    };
    const view = regulatorStandingView(cleared);
    expect(view.openViolations).toBe(0);
    expect(view.nextEnablingTool).toBe('get_nmp_status');
  });
});

describe('reputation violation counter (workers/regulator REG-02)', () => {
  test('positive: only regulator penalties count', () => {
    const state = base();
    const before = getCounterpartyReputation(state, COUNTERPARTY.regulator);
    const regulator = adjustReputation(
      state,
      COUNTERPARTY.regulator,
      -4,
      'violation: spray_label',
      clockAt(0, 10),
    );
    expect(
      getCounterpartyReputation(regulator, COUNTERPARTY.regulator).violations,
    ).toBe(before.violations + 1);
    const neighbourKey = 'neighbour:neighbour-hansen';
    const afterNeighbour = adjustReputation(
      regulator,
      neighbourKey,
      -12,
      'neighbour complaint',
      clockAt(0, 10),
    );
    expect(
      getCounterpartyReputation(afterNeighbour, neighbourKey).violations,
    ).toBe(0);
    const processor = adjustReputation(
      afterNeighbour,
      COUNTERPARTY.processor,
      -3,
      'welfare below standard',
      clockAt(0, 10),
    );
    expect(
      getCounterpartyReputation(processor, COUNTERPARTY.processor).violations,
    ).toBe(0);
  });

  test('negative: a positive regulator delta is not a violation', () => {
    const state = base();
    const before = getCounterpartyReputation(state, COUNTERPARTY.regulator);
    const raised = adjustReputation(
      state,
      COUNTERPARTY.regulator,
      5,
      'appeal granted',
      clockAt(0, 10),
    );
    expect(
      getCounterpartyReputation(raised, COUNTERPARTY.regulator).violations,
    ).toBe(before.violations);
  });
});
