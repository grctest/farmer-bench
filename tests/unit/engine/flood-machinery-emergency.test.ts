/** Flood-machinery emergency farmer: weather trigger, targeting, horizons, cold stores. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { EventsCatalog } from '../../../src/farmbench/catalog/schemas.ts';
import { majorFloodDurationTicks } from '../../../src/farmbench/engine/calibrated-weather.ts';
import {
  advanceIncidentsNight,
  INCIDENT_PLAYBOOKS,
  incidentAlerts,
  openIncident,
  respondToIncident,
} from '../../../src/farmbench/engine/emergency-response.ts';
import {
  createEventSystem,
  floodLiveBandForState,
} from '../../../src/farmbench/engine/events.ts';
import { eventMagnitude } from '../../../src/farmbench/engine/events-breadth.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  addInfrastructureAsset,
  applyFloodAssetExposure,
  buildFlowerCoolerStructure,
  COLD_STORE_CONTENTS_FLOOD_LOSS_PCT,
  FLOOD_PROTECTION_COST_PER_ASSET_CENTS,
  protectAssetsFromFlood,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import { projectAssetWatch } from '../../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { saturationWaterMm } from '../../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  environmentalEventDriverState,
  LIFECYCLE_DRIVERS,
} from '../../../src/farmbench/runner/lifecycle-drivers.ts';
import { lensCounterfactualSpec } from '../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'flood-machinery-tests';

function base(): FarmState {
  return buildStartingState(catalog);
}

function saturatedState(): FarmState {
  const state = base();
  return {
    ...state,
    fields: state.fields.map((field) => ({
      ...field,
      rainMmLast48h: 100,
      soil: { ...field.soil, waterMm: saturationWaterMm(field.soil) },
    })),
  };
}

function heavyRainDay(state: FarmState, seed = SEED): number {
  for (let day = 1; day <= 365; day += 1) {
    if (
      floodLiveBandForState({
        state,
        seed,
        yearIndex: 0,
        day,
      }).exceed
    ) {
      return day;
    }
  }
  throw new RangeError('no heavy-rain day found');
}

function dryDay(state: FarmState, seed = SEED): number {
  for (let day = 1; day <= 365; day += 1) {
    if (
      !floodLiveBandForState({
        state,
        seed,
        yearIndex: 0,
        day,
      }).exceed
    ) {
      return day;
    }
  }
  throw new RangeError('no dry day found');
}

function activeFloodEventState(state: FarmState, day: number): FarmState {
  const startTick = (day - 1) * 4;
  return {
    ...state,
    clock: {
      ...state.clock,
      yearIndex: 0,
      day,
      phase: 'morning',
      ticks: startTick,
    },
    events: [
      ...state.events,
      {
        id: 'EV-FLOOD-TEST',
        eventId: 'flood',
        name: 'Test flood',
        yearIndex: 0,
        day,
        phase: 'morning',
        startTick,
        expiresAtTick: startTick + majorFloodDurationTicks(4),
        severity: 'medium',
        affectedSystems: ['agronomy'],
      },
    ],
  };
}

describe('flood weather trigger and natural duration', () => {
  test('dry conditions fail the live flood band; saturated heavy rain passes', () => {
    const dry = base();
    const dryDayNumber = dryDay(dry, 'flood-dry-seed');
    const dryBand = floodLiveBandForState({
      state: dry,
      seed: 'flood-dry-seed',
      yearIndex: 0,
      day: dryDayNumber,
    });
    expect(dryBand.exceed).toBe(false);
    expect(dryBand.rain48hMm).toBeLessThan(30);
    const wet = saturatedState();
    const wetDay = heavyRainDay(wet, 'flood-wet-seed');
    const wetBand = floodLiveBandForState({
      state: wet,
      seed: 'flood-wet-seed',
      yearIndex: 0,
      day: wetDay,
    });
    expect(wetBand.exceed).toBe(true);
  });

  test('a dry annual roll cannot emit a natural flood', () => {
    const floodCatalog: EventsCatalog = {
      schema_version: 1,
      events: [
        {
          id: 'flood',
          name: 'Flash flood',
          trigger: 'weather',
          annual_probability: 1,
          duration_ticks: 12,
          severity: 'high',
          affected_systems: ['agronomy'],
        },
      ],
      provenance: { source: 'estimate', confidence: 'low' },
    };
    const system = createEventSystem(floodCatalog);
    const wet = saturatedState();
    const day = dryDay(wet, 'dry-flood');
    const state = {
      ...wet,
      clock: {
        ...wet.clock,
        yearIndex: 0,
        day,
        phase: 'night' as const,
        ticks: (day - 1) * 4 + 3,
      },
    };
    const next = system.run(state, {
      completedClock: state.clock,
      seed: 'dry-flood',
    });
    expect(next.events.some((event) => event.eventId === 'flood')).toBe(false);
  });
});

describe('flood response targeting and horizons', () => {
  test('respond_to_incident accepts assetIds through the dispatcher', async () => {
    const run = await createRun({ seed: 'flood-dispatch' });
    const session = createSession(run);
    const clock = session.run.state.clock;
    session.run.state = {
      ...session.run.state,
      events: [
        ...session.run.state.events,
        {
          id: 'EV-FLOOD-DISPATCH',
          eventId: 'flood',
          name: 'Dispatch flood',
          yearIndex: clock.yearIndex,
          day: clock.day,
          phase: clock.phase,
          startTick: clock.ticks,
          expiresAtTick: clock.ticks + 8,
          severity: 'medium',
          affectedSystems: ['agronomy'],
        },
      ],
    };
    const opened = await invokeTool(session, 'open_incident', {
      kind: 'flood',
    });
    expect(opened.code).toBe('OK');
    const incidentId = (opened.data as { incidentId: string }).incidentId;
    const target = session.run.state.machinery.machines[0]?.machineId ?? '';
    const responded = await invokeTool(session, 'respond_to_incident', {
      incidentId,
      action: 'move_machinery',
      assetIds: [target],
    });
    expect(responded.code).toBe('OK');
    const protectedMachine = session.run.state.machinery.machines.find(
      (machine) => machine.machineId === target,
    );
    expect(protectedMachine?.floodSafe).toBe(true);
    const otherProtected = session.run.state.machinery.machines
      .filter((machine) => machine.machineId !== target)
      .some((machine) => machine.floodSafe === true);
    expect(otherProtected).toBe(false);
  });

  test('flood actions reject missing and unknown asset ids', () => {
    const state = base();
    const opened = openIncident(state, 'flood', state.clock, SEED);
    if (!opened.ok) throw new TypeError('open failed');
    const missing = respondToIncident(
      opened.state,
      opened.data.incidentId,
      'move_machinery',
      opened.state.clock,
    );
    expect(missing).toEqual({ ok: false, code: 'VALIDATION_ERROR' });
    const unknown = respondToIncident(
      opened.state,
      opened.data.incidentId,
      'move_machinery',
      opened.state.clock,
      ['M-NOPE'],
    );
    expect(unknown).toEqual({ ok: false, code: 'UNKNOWN_ASSET' });
  });

  test('protection horizon covers the linked flood event expiry', () => {
    const day = 100;
    const state = activeFloodEventState(base(), day);
    const opened = openIncident(state, 'flood', state.clock, SEED, {
      eventId: 'EV-FLOOD-TEST',
      severity: 'medium',
      deadlineTick: state.events[0]?.expiresAtTick ?? 0,
    });
    if (!opened.ok) throw new TypeError('open failed');
    const target = opened.state.machinery.machines[0];
    if (target === undefined) throw new TypeError('missing machine');
    const responded = respondToIncident(
      opened.state,
      opened.data.incidentId,
      'move_machinery',
      opened.state.clock,
      [target.machineId],
    );
    if (!responded.ok) throw new TypeError('response failed');
    const protectedMachine = responded.state.machinery.machines.find(
      (machine) => machine.machineId === target.machineId,
    );
    const expiryDay = Math.floor((majorFloodDurationTicks(4) - 1) / 4) + day;
    expect(protectedMachine?.floodProtectedThroughDay).toBe(expiryDay);
    // The incident deadline also tracks the event expiry.
    const alert = incidentAlerts(responded.state)[0];
    expect(alert?.deadlineDay).toBe(expiryDay);
    expect(alert?.projectedNextLossCents).toBeGreaterThan(0);
  });

  test('incident cap emits a notice instead of failing silently', () => {
    let state = base();
    for (let index = 0; index < 12; index += 1) {
      const opened = openIncident(state, 'flood', state.clock, `cap-${index}`);
      if (!opened.ok) throw new TypeError('seed incident failed');
      state = opened.state;
    }
    const emptied = {
      ...state,
      notices: [],
      events: [],
    };
    const catalogWithFlood: EventsCatalog = {
      schema_version: 1,
      events: [
        {
          id: 'flood',
          name: 'Flash flood',
          trigger: 'weather',
          annual_probability: 1,
          duration_ticks: 12,
          severity: 'high',
          affected_systems: ['agronomy'],
        },
      ],
      provenance: { source: 'estimate', confidence: 'low' },
    };
    const system = createEventSystem(catalogWithFlood);
    const wet = saturatedState();
    const day = heavyRainDay(wet, 'cap-seed');
    const stateAtNight = {
      ...emptied,
      fields: wet.fields,
      clock: {
        ...emptied.clock,
        yearIndex: 0,
        day,
        phase: 'night' as const,
        ticks: (day - 1) * 4 + 3,
      },
    };
    const next = system.run(stateAtNight, {
      completedClock: stateAtNight.clock,
      seed: 'cap-seed',
    });
    expect(
      next.notices.some((notice) => notice.code === 'INCIDENT_CAP_EXCEEDED'),
    ).toBe(true);
  });
});

describe('flood exposure horizon, magnitude and cold-store contents', () => {
  test('stale infrastructure protection does not suppress damage or observation', () => {
    const state = base();
    const fieldId = state.fields[0]?.id ?? '';
    const withAsset = addInfrastructureAsset(state, {
      id: 'IF-PUMP',
      kind: 'pump',
      fieldId,
      conditionPct: 100,
      repairCostCents: 1_000,
    });
    const protectedState = protectAssetsFromFlood(
      { ...withAsset, clock: { ...withAsset.clock, day: 2 } },
      ['IF-PUMP'],
      2,
      0,
    ).state;
    const later = {
      ...protectedState,
      clock: { ...protectedState.clock, day: 6 },
    };
    const exposed = applyFloodAssetExposure(later, later.clock, 1, 'EV-STALE');
    const asset = exposed.state.extendedSystems?.infrastructure?.assets.find(
      (item) => item.id === 'IF-PUMP',
    );
    expect(asset?.conditionPct).toBeLessThan(100);
    const watch = projectAssetWatch(later).find(
      (row) => row.assetId === 'IF-PUMP',
    );
    expect(watch?.floodExposed).toBe(true);
  });

  test('flood exposure uses the calibrated EVENT_MAGNITUDES multiplier', () => {
    const state = base();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new TypeError('missing machine');
    const magnitude = eventMagnitude('flood', 'medium');
    const exposed = applyFloodAssetExposure(
      state,
      state.clock,
      magnitude,
      'EV-MAG',
    );
    const after = exposed.state.machinery.machines[0];
    expect(after?.condition).toBe(
      machine.condition - Math.round(magnitude * 15),
    );
  });

  test('cold-store flood damage spoils stored lot contents', () => {
    const state = base();
    const cooled = buildFlowerCoolerStructure(state, { clock: state.clock });
    const coolerId = 'flower_cooler';
    const withLot: FarmState = {
      ...cooled,
      inventory: [
        ...cooled.inventory,
        {
          id: 'FL-CONTENTS',
          productId: 'cut_flowers',
          quantity: 1_000,
          unit: 'bunch',
          valueCents: 100_000,
          storageStructureId: coolerId,
        },
      ],
    };
    const exposed = applyFloodAssetExposure(
      withLot,
      withLot.clock,
      1,
      'EV-COLD',
    );
    expect(exposed.coldStoreDamagedIds).toContain(coolerId);
    expect(exposed.spoiledLotIds).toContain('FL-CONTENTS');
    const lot = exposed.state.inventory.find(
      (item) => item.id === 'FL-CONTENTS',
    );
    expect(lot?.valueCents).toBe(
      Math.round(100_000 * (1 - COLD_STORE_CONTENTS_FLOOD_LOSS_PCT / 100)),
    );
    expect(exposed.coldStoreContentsLossCents).toBeGreaterThan(0);
  });
});

describe('flood protection pricing and playbook costs', () => {
  test('protect_flood_assets charges per asset during an active flood window', () => {
    const tool = findTool('protect_flood_assets');
    if (tool === undefined) throw new TypeError('missing tool');
    const day = 100;
    const state = activeFloodEventState(base(), day);
    const result = tool.invoke(state, { assetId: 'barn,fuel_tank' });
    expect(result.code).toBe('OK');
    const data = result.data as { sandbaggingCostCents: number };
    expect(data.sandbaggingCostCents).toBe(
      FLOOD_PROTECTION_COST_PER_ASSET_CENTS * 2,
    );
    const flooded = tool.invoke(state, {
      assetId:
        'barn,fuel_tank,water_system,perimeter_fence,flower_cooler,grain_bin_hopper,other',
    });
    expect(flooded.code).toBe('BATCH_TOO_LARGE');
  });

  test('a targeted playbook action charges a per-asset component', () => {
    const state = base();
    const opened = openIncident(state, 'flood', state.clock, SEED);
    if (!opened.ok) throw new TypeError('open failed');
    const target = state.machinery.machines[0]?.machineId ?? '';
    const responded = respondToIncident(
      opened.state,
      opened.data.incidentId,
      'move_machinery',
      state.clock,
      [target],
    );
    if (!responded.ok) throw new TypeError('response failed');
    expect(responded.data.costCents).toBe(
      INCIDENT_PLAYBOOKS.flood.actions[0].costCents + 500,
    );
  });

  test('nightly loss uses the incident event deadline', () => {
    const day = 100;
    const state = activeFloodEventState(base(), day);
    const opened = openIncident(state, 'flood', state.clock, SEED, {
      eventId: 'EV-FLOOD-TEST',
      severity: 'medium',
      deadlineTick: state.events[0]?.expiresAtTick ?? 0,
    });
    if (!opened.ok) throw new TypeError('open failed');
    let next = opened.state;
    for (
      let offset = 1;
      offset <= INCIDENT_PLAYBOOKS.flood.deadlineDays;
      offset += 1
    ) {
      next = {
        ...next,
        clock: { ...next.clock, day: day + offset },
      };
      next = advanceIncidentsNight(next, next.clock);
    }
    const incident = next.extendedSystems?.incidents?.[0];
    expect(incident?.lossCount ?? 0).toBe(0);
  });
});

describe('flood response driver and proxy lens', () => {
  test('flood_response arms the wet spring campaign and flood_neglect exists', () => {
    const ids = LIFECYCLE_DRIVERS.map((driver) => driver.id);
    expect(ids).toContain('flood_response');
    expect(ids).toContain('flood_neglect');
    const armed = environmentalEventDriverState(
      base(),
      'flood_response' as never,
    );
    expect(armed.runConfig?.activeDisasterCampaign?.campaignId).toBe(
      'wet_spring_chain',
    );
  });

  test('the static flood machinery lens is labelled as a proxy', () => {
    expect(
      lensCounterfactualSpec('flood-machinery-emergency-farmer').proxy,
    ).toBe(true);
  });
});
