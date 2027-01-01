/** v6 diversified / ancillary income fixes: F18-02 .. F18-09. */
import { describe, expect, test } from 'bun:test';

// @lat: [[unit-engine#Engine unit tests#diversified enterprises]]
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  AGRITOURISM_OFFERINGS,
  buildDigester,
  convertFieldToEnergy,
  ENERGY_SETTLEMENT_DAYS,
  hostAgritourism,
  retireDiversifiedEnterprise,
  settleBiogasRevenue,
} from '../../../src/farmbench/engine/diversified-enterprises.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  catalogSystemOptions,
  createStandardSystems,
} from '../../../src/farmbench/engine/systems.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

type Phase = 'morning' | 'afternoon' | 'evening';

function at(state: FarmState, day: number, phase: Phase): FarmState {
  const phaseIndex = phase === 'morning' ? 0 : phase === 'afternoon' ? 1 : 2;
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      phase,
      ticks: (day - 1) * 4 + phaseIndex,
    },
  };
}

function richStartingState(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    finance: { ...base.finance, cashCents: 100_000_000 },
    livestock: base.livestock.map((herd) => ({
      ...herd,
      head: 150,
      manureKg: 150 * 50,
    })),
  };
}

/** Session opened on a fixed day/phase, public-dispatcher only. */
async function openSession(seed: string, day: number, phase: Phase) {
  const run = await createRun({ seed });
  return createSession({
    ...run,
    state: at(run.state, day, phase),
  });
}

describe('F18-09 agritourism cap exhaustion returns a capped success', () => {
  test('an exhausted phase cap no longer throws a harness fault', async () => {
    const session = await openSession('v6-f18-09', 200, 'morning');
    const enrolled = await invokeTool(session, 'enroll_non_crop_policy', {
      policyId: 'barn',
      sumInsuredCents: 2_000_000,
      deductibleCents: 1_000,
      renewalDay: 365,
    });
    expect(enrolled.code).toBe('OK');
    // 60 heads = 108,000c of the 120,000c agritourism phase cap.
    const first = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 60,
    });
    expect(first.code).toBe('OK');
    expect((first.data as Record<string, unknown>)['revenueCents']).toBe(
      108_000,
    );
    // 7 more heads leave exactly 12,000c of phase room (gross 12,600c).
    const second = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 7,
    });
    expect(second.code).toBe('OK');
    expect((second.data as Record<string, unknown>)['revenueCents']).toBe(
      12_000,
    );
    expect(
      (second.data as Record<string, unknown>)['remainingPhaseCapCents'],
    ).toBe(0);
    const exhausted = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 1,
    });
    expect(exhausted.code).toBe('OK');
    expect((exhausted.data as Record<string, unknown>)['revenueCents']).toBe(0);
    expect((exhausted.data as Record<string, unknown>)['ancillaryCapped']).toBe(
      true,
    );
    const state = session.run.state;
    expect(state.extendedSystems?.diversified?.agritourismPhase?.cents).toBe(
      120_000,
    );
    for (const posting of state.ledger.postings) {
      for (const entry of posting.entries) {
        expect(entry.amountCents).toBeGreaterThan(0);
      }
    }
    assertLedgerBalanced(state.ledger);
    assertStateInvariants(state);
  });

  test('the public tool returns OK with revenueCents 0 instead of HARNESS_ERROR', async () => {
    const session = await openSession('v6-f18-09b', 200, 'morning');
    const enrolled = await invokeTool(session, 'enroll_non_crop_policy', {
      policyId: 'barn',
      sumInsuredCents: 2_000_000,
      deductibleCents: 1_000,
      renewalDay: 365,
    });
    expect(enrolled.code).toBe('OK');
    const first = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 60,
    });
    expect(first.code).toBe('OK');
    const second = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 7,
    });
    expect(second.code).toBe('OK');
    const third = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'u_pick',
      heads: 1,
    });
    expect(third.code).toBe('OK');
    expect((third.data as Record<string, unknown>)['revenueCents']).toBe(0);
  });
});

describe('F18-02 the >20-head cover gate is a daily total', () => {
  test('split same-day events must clear the cover threshold together', () => {
    const base = buildStartingState(catalog);
    const morning = at(base, 95, 'morning');
    const first = hostAgritourism(morning, 'farm_tours', 15, morning.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const afternoon = at(
      { ...first.state, clock: { ...first.state.clock } },
      95,
      'afternoon',
    );
    const second = hostAgritourism(
      afternoon,
      'farm_tours',
      10,
      afternoon.clock,
    );
    expect(second.ok).toBe(false);
    if (second.ok) return;
    expect(second.code).toBe('INSURANCE_REQUIRED');
    expect(second.data?.['dailyHeadsTotal']).toBe(25);
    expect(afternoon.extendedSystems?.diversified?.events ?? []).toHaveLength(
      1,
    );
    expect(afternoon.ledger.postings.length).toBe(
      first.state.ledger.postings.length,
    );
  });

  test('with non-crop cover the split events both settle', async () => {
    const session = await openSession('v6-f18-02', 95, 'morning');
    const enrolled = await invokeTool(session, 'enroll_non_crop_policy', {
      policyId: 'barn',
      sumInsuredCents: 2_000_000,
      deductibleCents: 1_000,
      renewalDay: 365,
    });
    expect(enrolled.code).toBe('OK');
    const first = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'farm_tours',
      heads: 15,
    });
    expect(first.code).toBe('OK');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, phase: 'afternoon', ticks: 377 },
      },
    } as typeof session.run;
    const second = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'farm_tours',
      heads: 10,
    });
    expect(second.code).toBe('OK');
  });
});

describe('F18-07 harvest_dinner published band matches the owner-hour gate', () => {
  test('the advertised maxHeadsPerDay equals the highest accepted headcount', () => {
    expect(AGRITOURISM_OFFERINGS.harvest_dinner.maxHeadsPerDay).toBe(19);
    const base = buildStartingState(catalog);
    const evening = at(base, 230, 'evening');
    const accepted = hostAgritourism(
      evening,
      'harvest_dinner',
      19,
      evening.clock,
    );
    expect(accepted.ok).toBe(true);
    const refused = hostAgritourism(
      evening,
      'harvest_dinner',
      24,
      evening.clock,
    );
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.code).toBe('CAPACITY_EXCEEDED');
  });
});

describe('F18-05 record_ancillary_income shares the owner-day budget', () => {
  test('a 9-hour day rejects a 2-hour outside job with the remaining budget', async () => {
    const session = await openSession('v6-f18-05a', 200, 'afternoon');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        extendedSystems: {
          ...session.run.state.extendedSystems,
          wellbeing: {
            ...(session.run.state.extendedSystems?.wellbeing ?? {}),
            workedHoursToday: 9,
          },
        },
      },
    } as typeof session.run;
    const result = await invokeTool(session, 'record_ancillary_income', {
      offFarmHours: 2,
      wageCentsPerHour: 1_500,
      ownerHours: 2,
    });
    expect(result.code).toBe('CAPACITY_EXCEEDED');
    expect(
      (result.data as Record<string, unknown>)['remainingOwnerHours'],
    ).toBe(1);
  });

  test('same-day calls accumulate workedHoursToday against the 10-hour day', async () => {
    const session = await openSession('v6-f18-05b', 200, 'morning');
    const first = await invokeTool(session, 'record_ancillary_income', {
      offFarmHours: 4,
      wageCentsPerHour: 2_400,
      ownerHours: 4,
    });
    expect(first.code).toBe('OK');
    expect(session.run.state.extendedSystems?.wellbeing?.workedHoursToday).toBe(
      4,
    );
    // A new phase keeps the money cap fresh while the owner-day budget carries.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, phase: 'afternoon', ticks: 797 },
      },
    } as typeof session.run;
    const second = await invokeTool(session, 'record_ancillary_income', {
      offFarmHours: 4,
      wageCentsPerHour: 2_400,
      ownerHours: 4,
    });
    expect(second.code).toBe('OK');
    expect(session.run.state.extendedSystems?.wellbeing?.workedHoursToday).toBe(
      8,
    );
    const third = await invokeTool(session, 'record_ancillary_income', {
      offFarmHours: 3,
      wageCentsPerHour: 2_400,
      ownerHours: 3,
    });
    expect(third.code).toBe('CAPACITY_EXCEEDED');
  });
});

describe('F18-04 settle_biogas_revenue waits for the settlement day', () => {
  test('a day-1 settlement is refused and the due day settles once', () => {
    const rich = richStartingState();
    const built = buildDigester(rich, rich.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    const early = settleBiogasRevenue(built.state, built.state.clock);
    expect(early.ok).toBe(false);
    if (early.ok) return;
    expect(early.code).toBe('NOT_DUE');
    expect(early.data?.['settlementDueDay']).toBe(ENERGY_SETTLEMENT_DAYS);
    const dueClock = { ...built.state.clock, day: ENERGY_SETTLEMENT_DAYS };
    const settled = settleBiogasRevenue(built.state, dueClock);
    expect(settled.ok).toBe(true);
    expect(
      settleBiogasRevenue(settled.ok ? settled.state : built.state, dueClock)
        .code,
    ).toBe('ALREADY_SETTLED');
  });

  test('the year-end Night pass settles the biogas contract once', () => {
    const rich = richStartingState();
    const built = buildDigester(rich, rich.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    const clock = {
      ...built.state.clock,
      day: ENERGY_SETTLEMENT_DAYS,
      phase: 'night' as const,
      ticks: (ENERGY_SETTLEMENT_DAYS - 1) * 4 + 3,
    };
    const systems = createStandardSystems({
      ...catalogSystemOptions(catalog, 'realism_v1'),
      animals: catalog.animals,
      apiary: catalog.apiary,
      crops: catalog.crops,
      events: catalog.events,
    });
    const finance = systems.find((system) => system.name === 'finance');
    if (finance === undefined) throw new Error('missing finance system');
    const cashBefore = built.state.finance.cashCents;
    const settled = finance.run(
      { ...built.state, clock },
      { completedClock: clock, seed: 'v6-biogas-night' },
    );
    expect(
      settled.notices.some((notice) => notice.code === 'BIOGAS_AUTO_SETTLED'),
    ).toBe(true);
    expect(settled.finance.cashCents).toBeGreaterThan(cashBefore);
    const biogasPostings = (state: FarmState) =>
      state.ledger.postings.filter(
        (posting) => posting.memo === 'Biogas contract settlement',
      ).length;
    expect(biogasPostings(settled)).toBe(1);
    const replay = finance.run(settled, {
      completedClock: clock,
      seed: 'v6-biogas-night',
    });
    expect(biogasPostings(replay)).toBe(1);
  });
});

describe('F18-06 retiring a digester writes off stranded digestate', () => {
  test('inventory, ledger and result data all reflect the write-off', () => {
    const rich = richStartingState();
    const built = buildDigester(rich, rich.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    const settled = settleBiogasRevenue(built.state, {
      ...built.state.clock,
      day: ENERGY_SETTLEMENT_DAYS,
    });
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    const lot = settled.state.inventory.find(
      (item) => item.productId === 'digestate',
    );
    expect(lot).toBeDefined();
    const retirement = retireDiversifiedEnterprise(
      settled.state,
      settled.state.clock,
      'digester',
    );
    expect(retirement.ok).toBe(true);
    if (!retirement.ok) return;
    expect(retirement.data['strandedDigestateKg']).toBe(lot?.quantity ?? 0);
    expect(retirement.data['strandedDigestateCents']).toBe(
      lot?.valueCents ?? 0,
    );
    expect(
      retirement.state.inventory.some((item) => item.productId === 'digestate'),
    ).toBe(false);
    expect(accountBalanceCents(retirement.state.ledger, 'inventory')).toBe(
      accountBalanceCents(settled.state.ledger, 'inventory') -
        (lot?.valueCents ?? 0),
    );
    assertLedgerBalanced(retirement.state.ledger);
  });

  test('retiring a digester with no digestate lot reports zero stranded value', () => {
    const rich = richStartingState();
    const built = buildDigester(rich, rich.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    const retirement = retireDiversifiedEnterprise(
      built.state,
      built.state.clock,
      'digester',
    );
    expect(retirement.ok).toBe(true);
    if (!retirement.ok) return;
    expect(retirement.data['strandedDigestateKg']).toBe(0);
    expect(retirement.data['strandedDigestateCents']).toBe(0);
  });
});

describe('F18-08 lifecycle split and accounts payable are visible pre-investment', () => {
  test('get_enterprise_status publishes the decommission and resale split', () => {
    const base = buildStartingState(catalog);
    const status = findTool('get_enterprise_status')!.invoke(base, {});
    const economics = status.data?.['energyEconomics'] as Record<
      string,
      Record<string, unknown>
    >;
    expect(economics['solar']?.['decommissionShare']).toBe(0.1);
    expect(economics['solar']?.['resaleShare']).toBe(0.6);
    expect(economics['solar']?.['decommissionLiabilityCentsPerAcre']).toBe(
      90_000,
    );
    expect(economics['solar']?.['resaleValueCentsPerAcre']).toBe(540_000);
  });

  test('get_upcoming_obligations lists the accounts_payable balance', () => {
    const rich = richStartingState();
    const built = buildDigester(rich, rich.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    const obligations = findTool('get_upcoming_obligations')!.invoke(
      built.state,
      {},
    );
    expect(obligations.code).toBe('OK');
    expect(obligations.data?.['accountsPayableCents']).toBe(200_000);
    const payables = obligations.data?.['payables'] as readonly {
      readonly kind: string;
      readonly amountCents: number;
    }[];
    expect(payables.some((row) => row.kind === 'accounts_payable')).toBe(true);
  });
});

describe('F18-03 field-to-energy conversion is whole-field', () => {
  test('a partial acres request converts and prices the whole field', () => {
    const base = buildStartingState(catalog);
    const rich = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000_000 },
    };
    const fieldId = rich.fields[0]?.id ?? 'F-001';
    const fieldAcres = rich.fields[0]?.acres ?? 0;
    const converted = convertFieldToEnergy(
      rich,
      fieldId,
      'solar',
      rich.clock,
      5,
    );
    expect(converted.ok).toBe(true);
    if (!converted.ok) return;
    expect(converted.data?.['acres']).toBe(fieldAcres);
    expect(converted.data?.['requestedAcres']).toBe(5);
    expect(converted.data?.['staged']).toBe(false);
    expect(converted.data?.['capitalCents']).toBe(fieldAcres * 900_000);
    expect(converted.state.fields[0]?.energyUse?.technology).toBe('solar');
  });

  test('the opening cash cannot buy a partial conversion and the plant gate still refuses', async () => {
    const base = buildStartingState(catalog);
    const fieldId = base.fields[0]?.id ?? 'F-001';
    const refused = convertFieldToEnergy(base, fieldId, 'solar', base.clock, 5);
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.code).toBe('INSUFFICIENT_FUNDS');
    expect(refused.data?.['requiredCents']).toBe(
      (base.fields[0]?.acres ?? 0) * 900_000,
    );
    const rich = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000_000 },
    };
    const converted = convertFieldToEnergy(rich, fieldId, 'solar', rich.clock);
    expect(converted.ok).toBe(true);
    if (!converted.ok) return;
    const plant = findTool('plant_field')!.invoke(converted.state, {
      fieldId,
      cropId: 'corn',
    });
    expect(plant.code).toBe('FIELD_IS_ENERGY_SITE');
  });
});
