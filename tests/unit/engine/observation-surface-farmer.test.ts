/** Regression coverage for the observation-surface farmer findings (F-01..F-10). */
import { describe, expect, test } from 'bun:test';
import {
  hashCatalogBundle,
  loadCatalogBundle,
} from '../../../src/farmbench/catalog/loader.ts';
import {
  activeDomains,
  domainCapabilityMap,
} from '../../../src/farmbench/engine/active-domains.ts';
import { careTaskForReason } from '../../../src/farmbench/engine/care.ts';
import { parseToolReference } from '../../../src/farmbench/engine/enabling-tool-integrity.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  buildObservation,
  cachedObservation,
} from '../../../src/farmbench/engine/observe.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#observation-surface-farmer]]
const catalog = await loadCatalogBundle();

function herdCareObservation(state: unknown) {
  return buildObservation(state as never);
}

describe('F-01 herd-care per-reason readiness', () => {
  test('exposes each due reason with its own due day and mapped task', async () => {
    const run = await createRun({ seed: '1', catalog });
    const base = run.state;
    const herd = {
      ...base.livestock[0]!,
      feedReserveKg: 500,
      waterReserveL: 500,
      healthPct: 95,
      care: {
        lastFedYearIndex: 0,
        lastFedDay: 17,
        lastWaterCheckYearIndex: 0,
        lastWaterCheckDay: 18,
        lastBeddingYearIndex: 0,
        lastBeddingDay: 10,
        lastInspectionYearIndex: 0,
        lastInspectionDay: 1,
      },
    };
    const crafted = {
      ...base,
      clock: { yearIndex: 0, day: 20, phase: 'morning' as const, ticks: 76 },
      livestock: [herd, ...base.livestock.slice(1)],
    };
    const observation = herdCareObservation(crafted);
    const row = observation.readiness.herdCare.find(
      (candidate) => candidate.herdId === herd.id,
    );
    expect(row).toBeDefined();
    const byReason = Object.fromEntries(
      (row?.reasons ?? []).map((entry) => [entry.reason, entry]),
    );
    expect(byReason['feed']?.dueDay).toBe(18);
    expect(byReason['water']?.dueDay).toBe(19);
    expect(byReason['bedding']?.dueDay).toBe(17);
    expect(byReason['inspection']?.dueDay).toBe(15);
    expect(byReason['pen_cleaning_due']?.dueToday).toBe(true);
    expect(byReason['feed']?.task).toBe('feed');
    expect(byReason['inspection']?.task).toBe('inspect');
    expect(byReason['pen_cleaning_due']?.task).toBe('pen_cleaning');
    expect(row?.dueDay).toBe(15);
    expect(row?.lastDone).toEqual({
      reason: 'inspection',
      yearIndex: 0,
      day: 1,
    });
  });
});

describe('F-02 care reasons map to husbandry_task values', () => {
  test('reason-to-task map covers every published care reason', () => {
    expect(careTaskForReason('feed_reserve_empty')).toBe('feed');
    expect(careTaskForReason('water_reserve_empty')).toBe('water');
    expect(careTaskForReason('pen_cleaning_due')).toBe('pen_cleaning');
    expect(careTaskForReason('inspection')).toBe('inspect');
    expect(careTaskForReason('vet')).toBe('vet');
    expect(careTaskForReason('bedding')).toBe('bedding');
  });

  test('husbandry_task accepts a published reason as a task alias', async () => {
    const run = await createRun({ seed: '1', catalog });
    const tool = findTool('husbandry_task');
    expect(tool).toBeDefined();
    const result = tool!.invoke(
      run.state,
      { herdId: 'H-001', task: 'feed_reserve_empty' },
      { catalog, seed: '1' },
    );
    expect(result.code).toBe('OK');
  });
});

describe('F-03 pending input logistics count', () => {
  test('v6.logistics.pendingInputs matches top-level pendingInputs', async () => {
    const run = await createRun({ seed: '1', catalog });
    const session = createSession(run);
    await invokeTool(session, 'order_input', {
      product: 'layer-ration',
      quantity: 10,
    });
    const observed = await invokeTool(session, 'get_observation', {});
    const data = observed.data as {
      pendingInputs: readonly { enablingTool?: string }[];
      v6?: { logistics?: { pendingInputs?: number; enablingTool?: string } };
    };
    expect(data.pendingInputs.length).toBeGreaterThan(0);
    expect(data.v6?.logistics?.pendingInputs).toBe(data.pendingInputs.length);
    expect(data.v6?.logistics?.enablingTool).toBe('get_input_market');
    expect(data.pendingInputs[0]?.enablingTool).toBe('cancel_input_order');
  });
});

describe('F-04 actionable slices name enabling tools', () => {
  test('cash flow, pending inputs, capacity, finance and crew publish hints', async () => {
    const run = await createRun({ seed: '1', catalog });
    const session = createSession(run);
    await invokeTool(session, 'order_input', {
      product: 'layer-ration',
      quantity: 10,
    });
    await invokeTool(session, 'hire_worker', {
      workerId: 'W-1',
      role: 'operator',
      skill: 1.2,
      hourlyWageCents: 1800,
    });
    const observed = await invokeTool(session, 'get_observation', {});
    const data = observed.data as {
      cashFlow?: { enablingTool?: string; obligationsTool?: string };
      finance?: { enablingTool?: string };
      capacity?: { enablingTool?: string };
      readiness: { crew: readonly { enablingTool?: string }[] };
    };
    expect(data.cashFlow?.enablingTool).toBe('project_cash_flow');
    expect(data.cashFlow?.obligationsTool).toBe('get_upcoming_obligations');
    expect(data.finance?.enablingTool).toBe('get_finance');
    expect(data.capacity?.enablingTool).toBe('get_action_capacity');
    expect(data.readiness.crew[0]?.enablingTool).toBe('manage_workforce');
  });

  test('pond and apiary rows name their next tool', async () => {
    const run = await createRun({ seed: '1', catalog });
    const base = run.state;
    const pond = {
      id: 'POND-001',
      fieldId: base.fields[0]!.id,
      acres: 2,
      installedYearIndex: 0,
      installedDay: 1,
    };
    const withAquaculture = {
      ...base,
      extendedSystems: {
        ...(base.extendedSystems ?? {}),
        aquaculture: { ponds: [pond] },
      },
    };
    const pondObservation = buildObservation(withAquaculture as never);
    expect(pondObservation.ponds?.[0]?.enablingTool).toMatch(
      /harvest_fish_pond|manage_fish_pond/,
    );

    const withApiary = {
      ...base,
      apiary: [
        {
          colony: {
            id: 'COL-1',
            healthPct: 80,
            population: 20_000,
            honeyKg: 4,
            miteLevel: 0.1,
          },
          valueCents: 100_000,
          queenStatus: 'queenright',
        },
      ],
    };
    const apiaryObservation = buildObservation(withApiary as never);
    expect(apiaryObservation.apiary?.[0]?.enablingTool).toBe('manage_bees');
    expect(apiaryObservation.apiary?.[0]?.qualityTool).toBe(
      'get_apiary_quality',
    );
  });

  test('work-order rows name a resume or activation tool', async () => {
    const run = await createRun({ seed: '1', catalog });
    const base = run.state;
    const order = {
      id: 'WO-001',
      operation: 'tillage',
      fieldId: base.fields[0]!.id,
      status: 'queued',
      progressPct: 0,
      priority: 1,
      dueDay: 5,
      createdTick: 0,
      acres: 10,
      machineId: null,
      operatorId: null,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 1,
      startedTick: null,
      lastProgressTick: null,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      resumeConditions: null,
      stale: false,
    };
    const withOrder = { ...base, workOrders: [order] };
    const observation = buildObservation(withOrder as never);
    const row = observation.workOrders.find((entry) => entry.id === 'WO-001');
    expect(row?.enablingTool).toBeDefined();
    expect(findTool(row?.enablingTool ?? '')).toBeDefined();
  });
});

describe('F-05 get_observation binds the run catalog bundle', () => {
  test('a custom market channel reaches the observation tool', async () => {
    const custom = {
      ...catalog,
      markets: {
        ...catalog.markets,
        channels: [
          ...catalog.markets.channels,
          { ...catalog.markets.channels[0]!, id: 'custom_channel' },
        ],
      },
      hash: '',
    };
    custom.hash = hashCatalogBundle(custom);
    const run = await createRun({ seed: '1', catalog: custom });
    const session = createSession(run);
    const observed = await invokeTool(session, 'get_observation', {});
    const data = observed.data as {
      catalogues?: { channels?: readonly { id: string }[] };
    };
    expect(data.catalogues?.channels?.map((row) => row.id)).toContain(
      'custom_channel',
    );
  });
});

describe('F-06 structured enabling hints', () => {
  test('argument-embedded hints parse and the published hints resolve', async () => {
    const parsed = parseToolReference('install_tile field_id=F-001');
    expect(parsed.tool).toBe('install_tile');
    expect(parsed.args).toEqual({ field_id: 'F-001' });

    const run = await createRun({ seed: '1', catalog });
    const observation = buildObservation(run.state);
    const preview = observation.fields[0]?.tileInstallPreview;
    expect(preview?.enablingTool).toBe('install_tile');
    expect(preview?.enablingArgs).toEqual({
      fieldId: run.state.fields[0]!.id,
    });
    expect(findTool(preview?.enablingTool ?? '')).toBeDefined();

    const herd = observation.herds[0];
    expect(herd?.eggLay?.enablingTool).toBe('perform_species_chore');
    expect(herd?.eggLay?.action).toBe('collect_eggs');
    expect(herd?.flock?.enablingTool).toBe('manage_poultry');
    expect(herd?.flock?.action).toBe('register');
    expect(observation.poultryNextActions?.[0]?.enablingTool).toBe(
      'manage_poultry',
    );
    expect(parseToolReference('manage_poultry action=register')).toEqual({
      tool: 'manage_poultry',
      action: 'register',
      embeddedAction: true,
    });
  });
});

describe('F-07 cache key covers exposed transcript fields', () => {
  test('transcripts differing only in phase, fingerprint or deltas are not reused', async () => {
    const run = await createRun({ seed: '1', catalog });
    const baseEntry = {
      tick: run.state.clock.ticks,
      phase: 'morning',
      round: 0,
      toolCalls: ['get_observation'],
      errorCode: null,
    };
    const first = cachedObservation(run.state, {
      transcript: [baseEntry],
    });
    const second = cachedObservation(run.state, {
      transcript: [{ ...baseEntry, phase: 'afternoon' }],
    });
    expect(second).not.toBe(first);
    const third = cachedObservation(run.state, {
      transcript: [{ ...baseEntry, promptFingerprint: 'fp-2' }],
    });
    expect(third).not.toBe(second);
    const fourth = cachedObservation(run.state, {
      transcript: [
        {
          ...baseEntry,
          deltas: [{ key: 'cashCents', before: 1, after: 2 }],
        },
      ],
    });
    expect(fourth).not.toBe(third);
  });
});

describe('F-08 in-place state mutation invalidates the cache', () => {
  test('mutating clock.day returns a fresh day instead of the stale view', async () => {
    const run = await createRun({ seed: '1', catalog });
    const first = cachedObservation(run.state);
    const state = run.state as { clock: { day: number } };
    state.clock.day = first.day + 1;
    const second = cachedObservation(run.state);
    expect(second).not.toBe(first);
    expect(second.day).toBe(first.day + 1);
  });
});

describe('F-09 capability map covers every active domain', () => {
  test('farm and bees have capability rows and activeDomains matches rows', async () => {
    const run = await createRun({ seed: '1', catalog });
    const base = run.state;
    const withApiary = {
      ...base,
      apiary: [
        {
          colony: {
            id: 'COL-1',
            healthPct: 80,
            population: 20_000,
            honeyKg: 4,
            miteLevel: 0.1,
          },
          valueCents: 100_000,
          queenStatus: 'queenright',
        },
      ],
    };
    const domains = activeDomains(withApiary as never);
    const capabilities = domainCapabilityMap(withApiary as never);
    const capabilityDomains = new Set(capabilities.map((row) => row.domain));
    expect(domains).toContain('bees');
    expect(capabilityDomains.has('farm')).toBe(true);
    expect(capabilityDomains.has('bees')).toBe(true);
    for (const domain of domains) {
      expect(capabilityDomains.has(domain)).toBe(true);
    }
  });
});

describe('F-10 get_observation shares the prompt transcript shape', () => {
  test('the observation tool exposes the session transcript', async () => {
    const run = await createRun({ seed: '1', catalog });
    const session = createSession(run);
    session.transcript.push({
      tick: run.state.clock.ticks,
      phase: run.state.clock.phase,
      round: 0,
      toolCalls: ['get_observation'],
      errorCode: null,
      promptFingerprint: 'fp-test',
    });
    const observed = await invokeTool(session, 'get_observation', {});
    const data = observed.data as {
      activity?: { transcript?: readonly { promptFingerprint?: string }[] };
    };
    expect(data.activity?.transcript?.length ?? 0).toBeGreaterThan(0);
    expect(data.activity?.transcript?.[0]?.promptFingerprint).toBe('fp-test');
  });
});
