/** Targeted regression coverage for the compound-disaster readiness remediation. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { EventsCatalog } from '../../../src/farmbench/catalog/schemas.ts';
import {
  applyPlaybookAssetEffect,
  openIncident,
  REPLANT_SEED_UNITS,
  respondToIncident,
} from '../../../src/farmbench/engine/emergency-response.ts';
import {
  armDisasterCampaign,
  compoundLossFactor,
  createEventSystem,
  eventSeverityMagnitude,
} from '../../../src/farmbench/engine/events.ts';
import {
  EVENT_LOSS_COMPOUND_CEILING,
  eventLossCents,
} from '../../../src/farmbench/engine/events-breadth.ts';
import { applyStructureWeatherDamage } from '../../../src/farmbench/engine/infrastructure-assets.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  COMPOUND_DISASTER_CAMPAIGNS,
  compoundDisasterSchedule,
} from '../../../src/farmbench/engine/weather.ts';
import { environmentalEventDriverState } from '../../../src/farmbench/runner/lifecycle-drivers.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function failedStand(cropId = 'corn') {
  return {
    ...createCropStand({
      cropId,
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 150,
      yieldUnit: 'bu',
    }),
    stage: 'failed' as const,
  };
}

function stateWithFailedFields(count: number): FarmState {
  const base = buildStartingState(catalog);
  const template = base.fields[0];
  if (template === undefined) throw new Error('missing starting field');
  return {
    ...base,
    fields: Array.from({ length: count }, (_unused, index) => ({
      ...template,
      id: index === 0 ? template.id : `${template.id}-${index}`,
      cropStand: failedStand(),
    })),
  };
}

describe('compound disaster readiness implementation', () => {
  test('arming a campaign with a past start day is refused before charging', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: 3, ticks: 11 },
    };
    const atDay3 = new Date();
    expect(atDay3.getTime()).toBeGreaterThan(0);
    const engineResult = armDisasterCampaign(state, 'hail_replant_squeeze', 1);
    expect(engineResult.ok).toBe(false);
    if (!engineResult.ok) {
      expect(engineResult.code).toBe('CAMPAIGN_START_IN_PAST');
    }
    const tool = findTool('arm_disaster_campaign');
    if (tool === undefined) throw new Error('missing arm tool');
    const toolResult = tool.invoke(state, {
      campaignId: 'hail_replant_squeeze',
      startDay: 1,
    });
    expect(toolResult.code).toBe('VALIDATION_ERROR');
    expect(toolResult.state.finance.cashCents).toBe(state.finance.cashCents);
  });

  test('wind_hail_flood_replant overlaps and records a compound factor', () => {
    const emptyCatalog: EventsCatalog = {
      schema_version: 1,
      events: [],
      provenance: { source: 'estimate', confidence: 'low' },
    };
    const system = createEventSystem(emptyCatalog);
    const base = buildStartingState(catalog);
    let state: FarmState = {
      ...base,
      runConfig: {
        ...base.runConfig,
        activeDisasterCampaign: {
          campaignId: 'wind_hail_flood_replant',
          startDay: 90,
        },
      },
    };
    for (let day = 90; day <= 92; day += 1) {
      const ticks = day * 4 - 1;
      state = system.run(
        { ...state, clock: { ...state.clock, day, phase: 'night', ticks } },
        {
          completedClock: { ...state.clock, day, phase: 'night', ticks },
          seed: 'compound',
        },
      );
    }
    const campaignEvents = state.events.filter(
      (event) => event.campaignId === 'wind_hail_flood_replant',
    );
    expect(campaignEvents.length).toBeGreaterThanOrEqual(3);
    expect(campaignEvents[0]?.compoundFactor).toBe(1);
    expect(
      campaignEvents.some((event) => (event.compoundFactor ?? 1) > 1),
    ).toBe(true);
    expect(
      state.notices.some((notice) => notice.code === 'COMPOUND_EVENT_FACTOR'),
    ).toBe(true);
  });

  test('compound readers take the maximum active factor', () => {
    const base = buildStartingState(catalog);
    const clock = { ...base.clock, day: 20, ticks: 77 };
    const event = (id: string, factor: number) => ({
      id,
      eventId: 'hail',
      name: 'hail',
      yearIndex: 0,
      day: 20,
      phase: 'night' as const,
      startTick: 76,
      expiresAtTick: 80,
      severity: 'high' as const,
      affectedSystems: ['agronomy'],
      compoundFactor: factor,
    });
    const state: FarmState = {
      ...base,
      clock,
      events: [event('EV-A', 1.25), event('EV-B', 1.5)],
    };
    expect(compoundLossFactor(state)).toBe(1.5);
  });

  test('event loss uses raw severity interpolation and compound amplification', () => {
    const low = eventLossCents({
      eventId: 'hail',
      severity: 'high',
      rawSeverity: 0.45,
      exposureCents: 10_000,
    });
    const high = eventLossCents({
      eventId: 'hail',
      severity: 'high',
      rawSeverity: 1,
      exposureCents: 10_000,
    });
    expect(high).toBeGreaterThan(low);
    const compounded = eventLossCents({
      eventId: 'hail',
      severity: 'high',
      rawSeverity: 1,
      exposureCents: 10_000,
      compoundFactor: 1.25,
    });
    expect(compounded).toBeGreaterThan(high);
  });

  test('event loss is bounded at the exported compound ceiling', () => {
    const exposure = 100_000;
    expect(EVENT_LOSS_COMPOUND_CEILING).toBe(2);
    const plain = eventLossCents({
      eventId: 'hail',
      severity: 'high',
      rawSeverity: 1,
      exposureCents: exposure,
    });
    expect(plain).toBe(exposure);
    const compounded = eventLossCents({
      eventId: 'hail',
      severity: 'high',
      rawSeverity: 1,
      exposureCents: exposure,
      compoundFactor: 50,
    });
    expect(compounded).toBe(exposure * EVENT_LOSS_COMPOUND_CEILING);
  });

  test('event severity magnitude keeps compound amplification above 1', () => {
    expect(eventSeverityMagnitude({ severity: 'high' })).toBe(1);
    expect(
      eventSeverityMagnitude({ severity: 'high', compoundFactor: 1.25 }),
    ).toBe(1.25);
    expect(
      eventSeverityMagnitude({ severity: 'high', compoundFactor: 2 }),
    ).toBe(2);
    const base = buildStartingState(catalog);
    const barn = base.structures.find((structure) => structure.id === 'barn');
    if (barn === undefined) throw new Error('missing barn');
    const compounded = applyStructureWeatherDamage(base, {
      eventId: 'hail',
      severity: eventSeverityMagnitude({
        severity: 'high',
        compoundFactor: 1.25,
      }),
      structureIds: ['barn'],
      clock: base.clock,
    });
    const damaged = compounded.state.structures.find(
      (structure) => structure.id === 'barn',
    );
    expect(barn.condition - (damaged?.condition ?? 0)).toBe(50);
  });

  test('replant actions refuse a farm with no failed stand and select the requested field', () => {
    const base = buildStartingState(catalog);
    const opened = openIncident(base, 'replant_squeeze', base.clock, 'replant');
    if (!opened.ok) throw new Error('incident did not open');
    const postingsBefore = opened.state.ledger.postings.length;
    const refused = respondToIncident(
      opened.state,
      opened.data.incidentId,
      'replant_field',
      opened.state.clock,
    );
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.code).toBe('NO_FAILED_STAND');
    expect(opened.state.ledger.postings.length).toBe(postingsBefore);

    const orderRefused = respondToIncident(
      opened.state,
      opened.data.incidentId,
      'order_seed',
      opened.state.clock,
    );
    expect(orderRefused.ok).toBe(false);
    if (!orderRefused.ok) expect(orderRefused.code).toBe('NO_FAILED_STAND');
    const orderSeedState = applyPlaybookAssetEffect(
      opened.state,
      'replant_squeeze',
      'order_seed',
    );
    expect(
      orderSeedState.inventory.some((lot) =>
        lot.id.startsWith('seed-replant-'),
      ),
    ).toBe(false);

    const withFailed = stateWithFailedFields(2);
    const second = withFailed.fields[1];
    if (second === undefined) throw new Error('missing second field');
    const seeded: FarmState = {
      ...withFailed,
      inventory: [
        ...withFailed.inventory,
        {
          id: 'seed-replant-0-1-corn',
          productId: 'seed-corn',
          quantity: REPLANT_SEED_UNITS,
          unit: 'kg',
          valueCents: 1_000,
          seedLot: { lotKey: 'seed-replant-0-1-corn' },
        },
      ],
    };
    const secondOpened = openIncident(
      seeded,
      'replant_squeeze',
      seeded.clock,
      'replant',
    );
    if (!secondOpened.ok) throw new Error('second incident did not open');
    const replanted = respondToIncident(
      secondOpened.state,
      secondOpened.data.incidentId,
      'replant_field',
      secondOpened.state.clock,
      [second.id],
    );
    expect(replanted.ok).toBe(true);
    expect(replanted.state.fields[1]?.cropStand?.stage).toBe('planted');
    expect(replanted.state.fields[0]?.cropStand?.stage).toBe('failed');
  });

  test('incident deadline is anchored to the opening day', () => {
    const base = buildStartingState(catalog);
    const openedState: FarmState = {
      ...base,
      clock: { ...base.clock, day: 3, ticks: 11 },
    };
    const opened = openIncident(
      openedState,
      'replant_squeeze',
      openedState.clock,
      'deadline',
    );
    if (!opened.ok) throw new Error('incident did not open');
    expect(opened.data.deadlineDay).toBe(6);
    expect(opened.data.deadlineYearIndex).toBe(0);
    const laterState: FarmState = {
      ...opened.state,
      clock: { ...opened.state.clock, day: 13, ticks: 51 },
    };
    const responded = respondToIncident(
      laterState,
      opened.data.incidentId,
      'get_replant_advice',
      laterState.clock,
    );
    expect(responded.ok).toBe(true);
    if (responded.ok) {
      expect(responded.data.deadlineDay).toBe(6);
      expect(responded.data.deadlineYearIndex).toBe(0);
    }
  });

  test('campaign read tool exposes retainer, preview, and finished state', () => {
    const base = buildStartingState(catalog);
    const tool = findTool('get_disaster_campaign');
    if (tool === undefined) throw new Error('missing campaign tool');
    const inactive = tool.invoke(base, {});
    expect(inactive.code).toBe('OK');
    expect(inactive.data).toMatchObject({
      active: false,
      retainerCents: 250_000,
      enablingTool: 'arm_disaster_campaign',
    });
    const preview = tool.invoke(base, {
      campaignId: 'wind_hail_flood_replant',
      startDay: 10,
    });
    expect(
      (preview.data as { preview?: { schedule: unknown[] } }).preview?.schedule
        .length,
    ).toBe(4);
    const armed: FarmState = {
      ...base,
      clock: { ...base.clock, day: 365, ticks: 1459 },
      runConfig: {
        ...base.runConfig,
        activeDisasterCampaign: {
          campaignId: 'wind_hail_flood_replant',
          startDay: 1,
        },
      },
    };
    const finished = tool.invoke(armed, {});
    expect(finished.data).toMatchObject({ active: false, finished: true });
  });

  test('campaign tool schemas accept the audited arguments', () => {
    for (const [name, args] of [
      ['get_events', { action: 'summary' }],
      ['get_events', { view: 'chains' }],
      [
        'get_extreme_outlook',
        { eventId: 'hail', includeDeclaredTrigger: true },
      ],
      [
        'get_disaster_campaign',
        { campaignId: 'wind_hail_flood_replant', startDay: 10 },
      ],
      [
        'arm_disaster_campaign',
        { campaignId: 'wind_hail_flood_replant', startDay: 10 },
      ],
      ['arm_disaster_campaign', { eventId: 'hail', startDay: 10 }],
    ] as const) {
      const tool = findTool(name);
      if (tool === undefined) throw new Error(`missing tool ${name}`);
      expect(validateToolArgs(tool, args).ok, name).toBe(true);
    }
  });

  test('compound_disaster_year driver arms wind_hail_flood_replant', () => {
    const base = buildStartingState(catalog);
    const driven = environmentalEventDriverState(
      base,
      'compound_disaster_year',
    );
    expect(driven.runConfig?.activeDisasterCampaign?.campaignId).toBe(
      'wind_hail_flood_replant',
    );
    expect(COMPOUND_DISASTER_CAMPAIGNS.wind_hail_flood_replant).toBeDefined();
    expect(compoundDisasterSchedule('wind_hail_flood_replant', 90).length).toBe(
      4,
    );
  });

  test('manage_water_ops replant is the live field-scoped replant verb', () => {
    const withFailed = stateWithFailedFields(1);
    const field = withFailed.fields[0];
    if (field === undefined) throw new Error('missing field');
    const seeded: FarmState = {
      ...withFailed,
      inventory: [
        ...withFailed.inventory,
        {
          id: 'seed-replant-0-1-corn',
          productId: 'seed-corn',
          quantity: REPLANT_SEED_UNITS,
          unit: 'kg',
          valueCents: 1_000,
          seedLot: { lotKey: 'seed-replant-0-1-corn' },
        },
      ],
    };
    const tool = findTool('manage_water_ops');
    if (tool === undefined) throw new Error('missing water ops tool');
    const result = tool.invoke(seeded, {
      action: 'replant',
      fieldId: field.id,
    });
    expect(result.code).toBe('OK');
    expect(result.state.fields[0]?.cropStand?.stage).toBe('planted');
    expect(result.state.finance.cashCents).toBeLessThan(
      seeded.finance.cashCents,
    );
  });
});
