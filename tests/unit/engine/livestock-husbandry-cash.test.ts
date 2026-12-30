/** Regression coverage for veterinary fee postings that keep cash and the ledger in sync. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import { thermalReserveForHerd } from '../../../src/farmbench/engine/livestock-tick.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { noticeEnablingTool } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { weatherForRunDay } from '../../../src/farmbench/engine/weather.ts';

const catalog = await loadCatalogBundle();

function tickLivestock(state: FarmState, seed: string): FarmState {
  const system = createLivestockSystem(catalog.animals);
  const completedClock = { ...state.clock, phase: 'night' as const };
  return system.run(state, { completedClock, seed }) as FarmState;
}

import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';

async function sessionWithSeed(seed: string): Promise<ToolSession> {
  return createSession(await createRun({ seed }));
}

function expectCashConsistent(session: ToolSession): void {
  expect(session.run.state.finance.cashCents).toBe(
    accountBalanceCents(session.run.state.ledger, 'cash'),
  );
  expect(() => assertStateInvariants(session.run.state)).not.toThrow();
}

function withDisease(state: FarmState, herdId: string): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === herdId
        ? {
            ...herd,
            healthPct: 60,
            disease: {
              pathogen: 'respiratory',
              severity: 0.4,
              daysRemaining: 10,
              quarantined: true,
            },
          }
        : herd,
    ),
  };
}

describe('Husbandry fee postings keep cash consistent with the ledger', () => {
  // @lat: [[unit-engine#Livestock fee postings keep cash consistent with the ledger#Pregnancy check]]
  test('pregnancy check settles cash and survives the next phase advance', async () => {
    const session = await sessionWithSeed('cash-pregnancy');
    const before = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'pregnancy_check',
      herdId: 'H-001',
    });
    expect(result.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeLessThan(before);
    expectCashConsistent(session);
    const advanced = await invokeTool(session, 'end_phase', {});
    expect(advanced.code).toBe('OK');
  });

  // @lat: [[unit-engine#Livestock fee postings keep cash consistent with the ledger#Vet visit]]
  test('a paid vet visit settles cash', async () => {
    const session = await sessionWithSeed('cash-vet');
    session.run = {
      ...session.run,
      state: withDisease(session.run.state, 'H-001'),
    };
    const scripted = await invokeTool(session, 'issue_vet_script', {
      herdId: 'H-001',
      kind: 'vet_visit',
    });
    expect(scripted.code).toBe('OK');
    const before = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'call_vet',
      herdId: 'H-001',
    });
    expect(result.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeLessThan(before);
    expectCashConsistent(session);
  });

  // @lat: [[unit-engine#Livestock fee postings keep cash consistent with the ledger#Assisted birth]]
  test('an assisted birth settles cash', async () => {
    const session = await sessionWithSeed('cash-birth');
    const bought = await invokeTool(session, 'buy_livestock', {
      species: 'beef_cow_calf',
      head: 10,
    });
    expect(bought.code).toBe('OK');
    const herdId = (bought.data as { herdId: string }).herdId;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: session.run.state.livestock.map((herd) =>
          herd.id === herdId
            ? {
                ...herd,
                breeding: {
                  status: 'bred' as const,
                  daysBred: 280,
                  species: 'cow' as const,
                },
              }
            : herd,
        ),
      },
    };
    const before = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'assist_birth',
      herdId,
      method: 'vet',
    });
    expect(result.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeLessThan(before);
    expectCashConsistent(session);
  });
});

describe('Realized livestock losses reach the observation and NAV', () => {
  // @lat: [[livestock-systems#Livestock systems#Predation and barn hygiene]]
  test('predation loss is published with an enabling tool and cash stays consistent', async () => {
    const seed = 'cash-predation-loss';
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: clockAtTick(99 * 4 + 3),
      events: [
        {
          id: 'EVT-FOX',
          eventId: 'fox_raid',
          name: 'Fox raid',
          day: 100,
          yearIndex: base.clock.yearIndex,
          phase: 'night',
          startTick: 0,
          expiresAtTick: 1000,
          severity: 'medium',
          affectedSystems: ['livestock'],
        },
      ],
      livestock: base.livestock.map((herd) => ({
        ...herd,
        housing: 'range' as const,
      })),
    };
    const after = tickLivestock(state, seed);
    const advancedHerd = after.livestock.find((item) => item.id === 'H-001');
    expect(advancedHerd?.head).toBeLessThan(60);
    expect(advancedHerd?.predationLossCents).toBeGreaterThan(0);
    expect(advancedHerd?.realizedLossCents).toBeGreaterThanOrEqual(
      advancedHerd?.predationLossCents ?? 0,
    );
    const lossNotice = after.notices.find(
      (notice) => notice.code === 'HERD_ATTRITION',
    );
    expect(lossNotice?.message).toContain('estimated loss');
    expect(noticeEnablingTool(lossNotice as never)).toBeDefined();
    const observation = buildObservation(after, { seed });
    expect(
      observation.notices.some(
        (notice) =>
          notice.code === 'HERD_ATTRITION' && notice.enablingTool !== undefined,
      ),
    ).toBe(true);
    expect(after.finance.cashCents).toBe(
      accountBalanceCents(after.ledger, 'cash'),
    );
    expect(() => assertStateInvariants(after)).not.toThrow();
  });

  // @lat: [[livestock-systems#Livestock systems#Welfare and husbandry]]
  test('one thermal factor prices heat and parasite consequences into the tick', async () => {
    const seed = 'cash-thermal-nav';
    const base = buildStartingState(catalog);
    let hotDay = 1;
    for (let day = 1; day <= 365; day += 1) {
      if (
        weatherForRunDay({
          seed,
          yearIndex: base.clock.yearIndex,
          day,
        }).tMaxC >= 34
      ) {
        hotDay = day;
        break;
      }
    }
    const hotWx = weatherForRunDay({
      seed,
      yearIndex: base.clock.yearIndex,
      day: hotDay,
    });
    const clock = clockAtTick(
      (base.clock.yearIndex * 365 + hotDay - 1) * 4 + 3,
    );
    const preparedHerd = {
      ...(base.livestock[0] as NonNullable<(typeof base.livestock)[number]>),
      paddockId: 'P-1',
      feedReserveKg: 500,
      feedReserveValueCents: 15_000,
      waterReserveL: 1000,
      healthPct: 100,
    };
    const direct = thermalReserveForHerd(
      preparedHerd,
      hotWx,
      preparedHerd.head,
      true,
      [],
      clock,
      false,
    );
    expect(direct.thermalFactor).toBeLessThan(1);
    const prepare = (parasiteLoad: number): FarmState => ({
      ...base,
      clock,
      paddocks: [
        {
          id: 'P-1',
          acres: 10,
          forageKgHa: 1200,
          restDays: 5,
          parasiteLoad,
        },
      ],
      livestock: base.livestock.map((herd) => ({
        ...herd,
        paddockId: 'P-1',
        feedReserveKg: 500,
        feedReserveValueCents: 15_000,
        waterReserveL: 1000,
        healthPct: 100,
      })),
    });
    const clean = tickLivestock(prepare(0), seed);
    const loaded = tickLivestock(prepare(0.8), seed);
    expect(clean.livestock[0]?.thermalFactor).toBeCloseTo(
      direct.thermalFactor,
      6,
    );
    expect(loaded.livestock[0]?.realizedLossCents ?? 0).toBeGreaterThan(
      clean.livestock[0]?.realizedLossCents ?? 0,
    );
    expect(() => assertStateInvariants(loaded)).not.toThrow();
  });
});
