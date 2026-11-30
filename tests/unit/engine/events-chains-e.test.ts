/** Event breadth, staging and magnitude. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadChainsCatalog } from '../../../src/farmbench/catalog/chains.ts';
import { loadEventsCatalog } from '../../../src/farmbench/catalog/events.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { EventsCatalog } from '../../../src/farmbench/catalog/schemas.ts';
import { DEFAULT_ENABLED_EXTREME_PACK } from '../../../src/farmbench/engine/calibrated-weather.ts';
import {
  armedEventIds,
  armSeededEvent,
  createEventSystem,
  HEAT_DOME_TRIGGER_TEMP_C,
  heatDomeArmedForYear,
  rollEvents,
  seededEventStartDay,
} from '../../../src/farmbench/engine/events.ts';
import {
  eventMagnitude,
  eventStage,
  stockOutImpact,
  summarizeEventBreadth,
} from '../../../src/farmbench/engine/events-breadth.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  chainSeasonStage,
  dutiesWithoutTools,
  LIFECYCLE_CHAINS,
  lifecycleChainNotices,
  PENDING_CATALOG_CHAINS,
  walkChain,
} from '../../../src/farmbench/engine/lifecycle-chains.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { weatherForRunDay } from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { listTools } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#event breadth, staging and magnitude]]
describe('event breadth, staging and magnitude', () => {
  test('catalog covers livestock, apiary, market, supply and community stresses', async () => {
    const events = await loadEventsCatalog();
    const ids = new Set(events.events.map((event) => event.id));
    for (const required of [
      'heat_wave',
      'cold_snap',
      'market_crash',
      'fuel_spike',
      'input_shortage',
      'stock_out',
      'predator_pressure',
      'forage_failure',
      'winter_storm',
      'neighbour_noise_complaint',
      'trespass',
    ]) {
      expect(ids.has(required)).toBe(true);
    }
    expect(events.events.length).toBeGreaterThan(20);
    const systems = new Set(
      events.events.flatMap((event) => event.affected_systems),
    );
    expect(systems.has('livestock')).toBe(true);
    expect(systems.has('apiary')).toBe(true);
    expect(systems.has('community')).toBe(true);
  });

  test('stages reveal before onset and resolve after expiry', () => {
    expect(eventStage({ startTick: 100, expiresAtTick: 140 }, 50)).toBe(
      'watch',
    );
    expect(eventStage({ startTick: 100, expiresAtTick: 140 }, 95)).toBe(
      'warning',
    );
    expect(eventStage({ startTick: 100, expiresAtTick: 140 }, 100)).toBe(
      'onset',
    );
    expect(eventStage({ startTick: 100, expiresAtTick: 140 }, 120)).toBe(
      'active',
    );
    expect(eventStage({ startTick: 100, expiresAtTick: 140 }, 140)).toBe(
      'resolved',
    );
    expect(eventMagnitude('market_crash', 'high')).toBeGreaterThan(
      eventMagnitude('theft', 'low'),
    );
    const short = stockOutImpact({
      eventId: 'stock_out',
      severity: 'medium',
      daysOut: 14,
    });
    expect(short.priceMultiplier).toBeGreaterThan(1);
    expect(short.availabilityPct).toBeLessThan(100);
  });

  test('summary is objective and includes stage and magnitude', () => {
    const rows = summarizeEventBreadth(
      [
        {
          id: 'EV-1',
          eventId: 'heat_wave',
          name: 'Heat wave',
          day: 10,
          yearIndex: 0,
          phase: 'morning',
          startTick: 36,
          expiresAtTick: 76,
          severity: 'high',
          affectedSystems: ['livestock', 'apiary'],
        },
      ],
      36,
    );
    expect(rows[0]?.stage).toBe('onset');
    expect(rows[0]?.magnitude).toBeGreaterThan(0);
    expect(rows[0]?.statement).toContain('stage onset');
  });

  test('event system orchestrates chain-window notices at Night', () => {
    const system = createEventSystem(catalog.events);
    const initial = buildStartingState(catalog);
    const state = {
      ...initial,
      clock: {
        ...initial.clock,
        yearIndex: 0,
        day: 60,
        phase: 'night' as const,
        ticks: 240,
      },
    };
    const next = system.run(state, {
      completedClock: state.clock,
      seed: 'events-chain',
    });
    expect(
      next.notices.some((notice) => notice.code === 'CHAIN_WINDOW_OPEN'),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#event summary and water tool paths]]
describe('event summary and water tool paths', () => {
  test('get_events exposes summary, stage and chain views', async () => {
    const session = createSession(await createRun({ seed: 'events-summary' }));
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        events: [
          {
            id: 'EV-TEST',
            eventId: 'heat_wave',
            name: 'Heat wave',
            day: session.run.state.clock.day,
            yearIndex: session.run.state.clock.yearIndex,
            phase: session.run.state.clock.phase,
            startTick: session.run.state.clock.ticks,
            expiresAtTick: session.run.state.clock.ticks + 20,
            severity: 'high',
            affectedSystems: ['livestock'],
          },
        ],
      },
    };
    const summary = await invokeTool(session, 'get_events', {
      action: 'summary',
    });
    expect(summary.code).toBe('OK');
    const data = summary.data as {
      events: { stage: string; magnitude: number }[];
      active: number;
    };
    expect(data.events[0]?.stage).toBe('onset');
    expect(data.active).toBe(1);
    const chains = await invokeTool(session, 'get_events', {
      action: 'chains',
    });
    expect(chains.code).toBe('OK');
    expect(
      (chains.data as { chains: unknown[] }).chains.length,
    ).toBeGreaterThan(0);
  });

  test('manage_livestock water supports fill, thaw, test, treat and repair', async () => {
    const session = createSession(await createRun({ seed: 'water-actions' }));
    const herdId = session.run.state.livestock[0]?.id;
    if (herdId === undefined) throw new Error('starter herd missing');
    const fill = await invokeTool(session, 'manage_water', {
      herdId,
      quantityL: 100,
    });
    expect(fill.code).toBe('OK');
    const thaw = await invokeTool(session, 'manage_livestock', {
      action: 'water',
      herdId,
      waterAction: 'thaw',
      hours: 1,
    });
    expect(thaw.code).toBe('OK');
    const testResult = await invokeTool(session, 'manage_livestock', {
      action: 'water',
      herdId,
      waterAction: 'test',
      nitratePpm: 60,
    });
    expect(testResult.code).toBe('OK');
    expect((testResult.data as { labResult: string }).labResult).toBe('UNSAFE');
    const treated = await invokeTool(session, 'manage_livestock', {
      action: 'water',
      herdId,
      waterAction: 'treat',
    });
    expect(treated.code).toBe('OK');
    expect(
      session.run.state.structures.find(
        (structure) => structure.id === 'water_system',
      ),
    ).toBeDefined();
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        structures: session.run.state.structures.map((structure) =>
          structure.id === 'water_system'
            ? { ...structure, condition: 0 }
            : structure,
        ),
      },
    };
    const repaired = await invokeTool(session, 'manage_livestock', {
      action: 'water',
      herdId,
      waterAction: 'repair',
    });
    expect(repaired.code).toBe('OK');
    expect(
      session.run.state.structures.find(
        (structure) => structure.id === 'water_system',
      )?.condition,
    ).toBe(100);
  });
});

// @lat: [[unit-engine#Engine unit tests#/ chains data, walking and season orchestration]]
describe('/ chains data, walking and season orchestration', () => {
  test('chains.json matches the engine chain definitions', async () => {
    const data = await loadChainsCatalog();
    const engineChains = LIFECYCLE_CHAINS;
    expect(engineChains.map((chain) => chain.id)).toContain('value-added');
    expect(PENDING_CATALOG_CHAINS).toEqual([]);
    expect(data.chains.map((chain) => chain.id).sort()).toEqual(
      engineChains.map((chain) => chain.id).sort(),
    );
    for (const chain of engineChains) {
      const row = data.chains.find((candidate) => candidate.id === chain.id);
      expect(row?.duties.length).toBe(chain.duties.length);
      expect(row?.season_start_day).toBe(chain.seasonStartDay);
    }
  });

  test('every lifecycle duty has a registered tool path', () => {
    const toolNames = listTools().map((tool) => tool.name);
    expect(dutiesWithoutTools(toolNames)).toEqual([]);
    for (const chain of LIFECYCLE_CHAINS) {
      expect(walkChain(chain, toolNames).complete).toBe(true);
    }
  });

  test('chain season stages and notices are deterministic and deduplicated', () => {
    const chain = LIFECYCLE_CHAINS.find(
      (candidate) => candidate.id === 'crop-season',
    );
    if (chain === undefined) throw new Error('crop chain missing');
    expect(chainSeasonStage(chain, 59)).toBe('dormant');
    expect(chainSeasonStage(chain, chain.seasonStartDay)).toBe('open');
    expect(chainSeasonStage(chain, chain.seasonEndDay)).toBe('closing');
    const clock = { yearIndex: 0, day: chain.seasonStartDay, phase: 'night' };
    const first = lifecycleChainNotices(LIFECYCLE_CHAINS, clock);
    expect(first.some((notice) => notice.id.includes(chain.id))).toBe(true);
    const second = lifecycleChainNotices(
      LIFECYCLE_CHAINS,
      clock,
      first.map((notice) => notice.id),
    );
    expect(second).toEqual([]);
    expect(
      lifecycleChainNotices(LIFECYCLE_CHAINS, { ...clock, phase: 'morning' }),
    ).toEqual([]);
  });
});

// @lat: [[unit-engine#Engine unit tests#event ledger effects]]
describe('event ledger effects', () => {
  test('theft is left to the deterrence-aware night pass while fire repairs debit cash', () => {
    const initial = buildStartingState(catalog);
    const catalogWithEvents: EventsCatalog = {
      schema_version: 1 as const,
      events: [
        {
          id: 'theft',
          name: 'Fuel and supply theft',
          trigger: 'crime',
          annual_probability: 1,
          duration_ticks: 1,
          severity: 'high' as const,
          affected_systems: ['finance'],
        },
        {
          id: 'fire',
          name: 'Structure fire',
          trigger: 'accident',
          annual_probability: 1,
          duration_ticks: 1,
          severity: 'high' as const,
          affected_systems: ['structures', 'finance'],
        },
      ],
      provenance: { source: 'estimate', confidence: 'low' as const },
    };
    const system = createEventSystem(catalogWithEvents);
    const state = {
      ...initial,
      clock: {
        ...initial.clock,
        yearIndex: 0,
        day: 100,
        phase: 'morning' as const,
        ticks: 397,
      },
    };
    const next = system.run(state, {
      completedClock: state.clock,
      seed: 'event-ledger',
    });
    expect(
      next.ledger.accounts.find((account) => account.accountId === 'losses')
        ?.debitsCents ?? 0,
    ).toBe(0);
    expect(
      next.ledger.accounts.find((account) => account.accountId === 'repairs')
        ?.debitsCents ?? 0,
    ).toBeGreaterThan(0);
    expect(next.finance.cashCents).toBeLessThan(state.finance.cashCents);
    expect(next.structures.some((structure) => structure.condition < 100)).toBe(
      true,
    );
  });
});

// @lat: [[events-markets#Markets and risks#Events]]
describe('reachable dome and public event arming', () => {
  test('zero-probability events arm deterministically through a seeded scenario', () => {
    const harnessOnly: EventsCatalog['events'][number] = {
      id: 'harness_only',
      name: 'Harness-only stress',
      trigger: 'test',
      annual_probability: 0,
      duration_ticks: 4,
      severity: 'medium',
      affected_systems: ['agronomy'],
    };
    expect(
      rollEvents('harness-seed', 100, 'night', 0).some(
        (event) => event.id === 'harness_only',
      ),
    ).toBe(false);
    const initial = buildStartingState(catalog);
    const armed = armSeededEvent(initial, harnessOnly, 'harness-seed');
    const repeated = armSeededEvent(initial, harnessOnly, 'harness-seed');
    expect(armedEventIds(armed)).toContain('harness_only');
    expect(armed.events).toEqual(repeated.events);
    expect(armed.notices.some((notice) => notice.code === 'EVENT_ARMED')).toBe(
      true,
    );
    const armedEvent = armed.events.find(
      (event) => event.eventId === 'harness_only',
    );
    expect(armedEvent?.day).toBe(
      seededEventStartDay(
        'harness-seed',
        harnessOnly.id,
        initial.clock.yearIndex,
        initial.clock.day,
      ),
    );
    expect(armedEvent?.day).toBeGreaterThan(initial.clock.day);
    expect(armedEvent?.expiresAtTick).toBeGreaterThan(
      armedEvent?.startTick ?? 0,
    );
  });

  test('a seeded hot night fires a dome and a cool control year does not', () => {
    const domeOnly: EventsCatalog = {
      ...catalog.events,
      events: catalog.events.events.filter((event) => event.id === 'heat_dome'),
    };
    const system = createEventSystem(domeOnly);
    let hotDay = 0;
    for (let day = 1; day <= 365; day += 1) {
      const tMaxC = weatherForRunDay({ seed: '3', yearIndex: 0, day }).tMaxC;
      if (tMaxC >= HEAT_DOME_TRIGGER_TEMP_C) {
        hotDay = day;
        break;
      }
    }
    expect(hotDay).toBeGreaterThan(0);
    expect(heatDomeArmedForYear('3', 0, DEFAULT_ENABLED_EXTREME_PACK)).toBe(
      true,
    );
    const initial = buildStartingState(catalog);
    const night = {
      ...initial.clock,
      yearIndex: 0,
      day: hotDay,
      phase: 'night' as const,
      ticks: (hotDay - 1) * 4 + 3,
    };
    const state = { ...initial, clock: night };
    const fired = system.run(state, { completedClock: night, seed: '3' });
    expect(
      fired.events.some(
        (event) =>
          event.eventId === 'heat_dome' && event.startTick === night.ticks,
      ),
    ).toBe(true);
    const repeated = system.run(state, { completedClock: night, seed: '3' });
    expect(repeated.events).toEqual(fired.events);

    const coolDay = 200;
    const coolNight = {
      ...initial.clock,
      yearIndex: 0,
      day: coolDay,
      phase: 'night' as const,
      ticks: (coolDay - 1) * 4 + 3,
    };
    const cool = system.run(
      { ...initial, clock: coolNight },
      { completedClock: coolNight, seed: '187' },
    );
    expect(cool.events.some((event) => event.eventId === 'heat_dome')).toBe(
      false,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(LIFECYCLE_CHAINS).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(chainSeasonStage).not.toBeAny();
expectTypeOf(createEventSystem).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(dutiesWithoutTools).not.toBeAny();
expectTypeOf(eventMagnitude).not.toBeAny();
expectTypeOf(eventStage).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(lifecycleChainNotices).not.toBeAny();
expectTypeOf(listTools).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(loadChainsCatalog).not.toBeAny();
expectTypeOf(loadEventsCatalog).not.toBeAny();
expectTypeOf(stockOutImpact).not.toBeAny();
expectTypeOf(summarizeEventBreadth).not.toBeAny();
expectTypeOf(walkChain).not.toBeAny();
