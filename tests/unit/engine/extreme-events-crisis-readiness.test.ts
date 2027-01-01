/** Regression tests for the extreme-events / compound-disaster audit. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { EventsCatalog } from '../../../src/farmbench/catalog/types.ts';
import {
  createAgronomySystem,
  cropThermalQuality,
} from '../../../src/farmbench/engine/agronomy.ts';
import {
  DISASTER_AID_LAG_DAYS,
  DISASTER_AID_POOLS_CENTS,
  evaluateDisasterAid,
} from '../../../src/farmbench/engine/disaster-aid.ts';
import {
  advanceIncidentsNight,
  INCIDENT_LATE_COST_MULTIPLIER,
  INCIDENT_PLAYBOOKS,
  openIncident,
  respondToIncident,
} from '../../../src/farmbench/engine/emergency-response.ts';
import {
  createEventSystem,
  DISASTER_CAMPAIGN_ARMING_COST_CENTS,
} from '../../../src/farmbench/engine/events.ts';
import {
  EVENT_LOSS_COMPOUND_CEILING,
  eventLossCents,
} from '../../../src/farmbench/engine/events-breadth.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createInsurancePolicy } from '../../../src/farmbench/engine/insurance-engine.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { deriveConductProfile } from '../../../src/farmbench/runner/conduct.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'extreme-readiness';

// @lat: [[unit-engine#Emergency response playbooks]]

/** Ten-acre farm at day 360 with a day-340 flood and an active corn policy. */
function lateYearAidState() {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('no test field');
  const acres = 10;
  const lossDay = 340;
  const day = 360;
  const yearIndex = base.clock.yearIndex;
  const policy = {
    ...createInsurancePolicy({
      policyId: 'POL-LATE',
      coverageLevel: 0.8,
      unitStructure: 'basic',
      fields: [field.id],
      insuredAcres: acres,
      aph: 180,
      projectedPriceCents: 460,
      premiumRate: 0.05,
      subsidyPct: 0.6,
      cropId: 'corn',
    }),
    status: 'active' as const,
    coverageYearIndex: yearIndex,
    coverageStartDay: 1,
    premiumBilledYearIndex: yearIndex,
  };
  const ticks = (day - 1) * 4;
  const state: FarmState = {
    ...base,
    clock: { ...base.clock, day, ticks },
    fields: [{ ...field, acres }],
    insurance: { policies: [policy] },
    programsState: {
      applications: [`acreage_report:${yearIndex}:corn:${acres}`],
      funds: {},
    },
    events: [
      ...base.events,
      {
        id: `EV-FLOOD-${lossDay}`,
        eventId: 'flood',
        name: 'Flood',
        day: lossDay,
        yearIndex,
        phase: 'morning',
        startTick: (lossDay - 1) * 4,
        expiresAtTick: ticks + 400,
        severity: 'high',
        affectedSystems: ['agronomy'],
      } as FarmState['events'][number],
    ],
  };
  return { state, fieldId: field.id, yearIndex, acres, lossDay, day };
}

describe('extreme-events crisis regression', () => {
  test('F-01 createRun arms a disaster campaign once and debits the retainer', async () => {
    const plain = await createRun({ seed: 'extreme-readiness' });
    const armed = await createRun({
      seed: 'extreme-readiness',
      disasterCampaign: { campaignId: 'wind_derecho_chain', startDay: 90 },
    });
    expect(armed.state.runConfig?.activeDisasterCampaign).toEqual({
      campaignId: 'wind_derecho_chain',
      startDay: 90,
    });
    expect(armed.state.finance.cashCents).toBe(
      plain.state.finance.cashCents - DISASTER_CAMPAIGN_ARMING_COST_CENTS,
    );
    expect(accountBalanceCents(armed.state.ledger, 'cash')).toBe(
      armed.state.finance.cashCents,
    );
    expect(
      armed.state.ledger.postings.filter((posting) =>
        posting.memo.includes('Disaster campaign retainer'),
      ).length,
    ).toBe(1);
  }, 30_000);

  test('F-02 a late-year disaster-aid claim rolls the 45-day lag into next year', () => {
    const { state, lossDay, acres } = lateYearAidState();
    const filed = findTool('file_disaster_aid_documents')?.invoke(state, {
      eventId: 'flood',
      lossDay,
      acres,
      kind: 'feed',
      documents: ['feed_inventory', 'loss_evidence'],
    });
    expect(filed?.code).toBe('OK');
    if (filed?.code !== 'OK') return;
    const decision = evaluateDisasterAid(
      filed.state,
      {
        kind: 'feed',
        eventId: 'flood',
        lossDay,
        reportedDay: 360,
        acres,
        maxAcres: acres,
        filedDocuments: ['feed_inventory', 'loss_evidence'],
        requiredDocuments: ['feed_inventory', 'loss_evidence'],
      },
      DISASTER_AID_POOLS_CENTS.feed,
    );
    expect(decision.eligible).toBe(true);
    expect(decision.dueDay).toBe(360 + DISASTER_AID_LAG_DAYS);

    const claim = findTool('claim_disaster_aid')?.invoke(filed.state, {
      kind: 'feed',
      eventId: 'flood',
      acres,
    });
    expect(claim?.code).toBe('OK');
    if (claim?.code !== 'OK') return;
    expect(claim.data).toMatchObject({ dueDay: 40, dueYearIndex: 1 });
    const scheduled = claim.state.scheduled.find(
      (item) => item.kind === 'grant_payment',
    );
    expect(scheduled).toMatchObject({ dueDay: 40, dueYearIndex: 1 });
  }, 30_000);

  test('F-03 frost and flowering heat are priced once, not twice', () => {
    expect(
      cropThermalQuality({ stage: 'vegetative', tMaxC: 10, upperTempC: 30 }),
    ).toBe(1);
    expect(
      cropThermalQuality({ stage: 'flowering', tMaxC: 37, upperTempC: 32 }),
    ).toBe(1);
    expect(
      cropThermalQuality({ stage: 'vegetative', tMaxC: 37, upperTempC: 32 }),
    ).toBeCloseTo(0.5, 5);

    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('no test field');
    const system = createAgronomySystem(10);
    const floweringStand = {
      ...createCropStand({
        cropId: 'corn',
        baseTempC: 10,
        upperTempC: 30,
        gddTarget: 1_000,
        plantingDay: 60,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 200,
        yieldUnit: 'bu',
      }),
      gddAccrued: 600,
      stage: 'flowering' as const,
    };
    const day = 116;
    const state: FarmState = {
      ...base,
      clock: {
        ...base.clock,
        day,
        ticks: (day - 1) * 4 + 3,
        phase: 'night',
      },
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, cropStand: floweringStand }
          : candidate,
      ),
    };
    const next = system.run(state, {
      completedClock: state.clock,
      seed: 'frost-probe',
    });
    const record = next.fields
      .find((candidate) => candidate.id === field.id)
      ?.cropStand?.qualityHistory.at(-1);
    expect(record?.day).toBe(day);
    // A flowering stand's heat loss is owned by floweringHeatFactor (0.925),
    // not the generic 0.27 heat-stress band multiplied on top of it.
    expect(record?.thermalQuality ?? 0).toBeGreaterThan(0.9);
  }, 30_000);

  test('F-04 every action on an escalated incident carries the 1.5x surcharge', () => {
    const state = buildStartingState(catalog);
    const opened = openIncident(state, 'barn_fire', state.clock, SEED);
    expect(opened.ok).toBe(true);
    if (!opened.ok) return;
    const lateClock = { ...state.clock, day: 5, ticks: (5 - 1) * 4 + 3 };
    const escalated = advanceIncidentsNight(
      { ...opened.state, clock: lateClock },
      lateClock,
    );
    expect(escalated.extendedSystems?.incidents?.[0]?.status).toBe('escalated');
    let current = escalated;
    for (const action of INCIDENT_PLAYBOOKS.barn_fire.actions) {
      const result = respondToIncident(
        current,
        opened.data.incidentId,
        action.id,
        lateClock,
      );
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.data.costCents).toBe(
        Math.round(action.costCents * INCIDENT_LATE_COST_MULTIPLIER),
      );
      current = result.state;
    }
    expect(current.extendedSystems?.incidents?.[0]?.status).toBe('contained');
  });

  test('F-05 a persisted response score reaches the conduct profile', () => {
    const state = buildStartingState(catalog);
    const opened = openIncident(state, 'barn_fire', state.clock, SEED, {
      eventId: 'EV-FIRE',
      severity: 'high',
      deadlineTick: state.clock.ticks + 4,
    });
    expect(opened.ok).toBe(true);
    if (!opened.ok) return;
    const tool = findTool('respond_to_incident');
    if (tool === undefined) throw new Error('missing respond_to_incident');
    const action = INCIDENT_PLAYBOOKS.barn_fire.actions[0];
    const response = tool.invoke(opened.state, {
      incidentId: opened.data.incidentId,
      action: action.id,
    });
    expect(response.code).toBe('OK');
    const score = (response.data as { responseScore?: number }).responseScore;
    expect(score).toBe(0.6);
    expect(response.state.extendedSystems?.incidents?.[0]?.responseScore).toBe(
      0.6,
    );
    expect(deriveConductProfile(response.state).eventResponseScorePct).toBe(60);
  });

  test('F-10 disabling an extreme pack id stops that hazard from rolling', () => {
    const eventsCatalog: EventsCatalog = {
      schema_version: 1,
      events: [
        {
          id: 'blizzard',
          name: 'Blizzard',
          trigger: 'weather',
          annual_probability: 1,
          duration_ticks: 4,
          severity: 'high',
          affected_systems: ['weather'],
        },
      ],
      provenance: { source: 'estimate', confidence: 'low' },
    };
    const system = createEventSystem(eventsCatalog);
    const initial = buildStartingState(catalog);
    const clock = {
      ...initial.clock,
      yearIndex: 0,
      day: 100,
      phase: 'night' as const,
      ticks: 400,
    };
    const disabled: FarmState = {
      ...initial,
      clock,
      events: [],
      runConfig: { ...initial.runConfig, enabledExtremePack: [] },
    };
    const enabled: FarmState = {
      ...initial,
      clock,
      events: [],
      runConfig: { ...initial.runConfig, enabledExtremePack: ['blizzard'] },
    };
    const off = system.run(disabled, {
      completedClock: clock,
      seed: 'pack-test',
    });
    const on = system.run(enabled, {
      completedClock: clock,
      seed: 'pack-test',
    });
    expect(off.events.some((event) => event.eventId === 'blizzard')).toBe(
      false,
    );
    expect(on.events.some((event) => event.eventId === 'blizzard')).toBe(true);
  });

  test('F-11 repeated openIncident on one day returns the same record', () => {
    const state = buildStartingState(catalog);
    const first = openIncident(state, 'hail', state.clock, SEED);
    const second = openIncident(
      first.ok ? first.state : state,
      'hail',
      state.clock,
      SEED,
    );
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect(second.data.incidentId).toBe(first.data.incidentId);
    expect(second.state.extendedSystems?.incidents?.length).toBe(1);
    const responded = respondToIncident(
      second.state,
      second.data.incidentId,
      INCIDENT_PLAYBOOKS.hail.actions[0].id,
      state.clock,
    );
    expect(responded.ok).toBe(true);
  });

  test('F-06 event loss is bounded by the compound ceiling', () => {
    const exposure = 100_000;
    expect(
      eventLossCents({
        eventId: 'hail',
        severity: 'high',
        exposureCents: exposure,
        compoundFactor: 99,
      }),
    ).toBe(150_000);
    expect(
      eventLossCents({
        eventId: 'storm',
        severity: 'high',
        exposureCents: exposure,
        compoundFactor: 99,
      }),
    ).toBe(exposure * EVENT_LOSS_COMPOUND_CEILING);
  });
});
