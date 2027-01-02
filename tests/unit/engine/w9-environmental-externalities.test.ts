/** W9 environmental externalities: events, complaints, playbooks and credits. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  COMMUNITY_COMPLAINT_KINDS,
  communityTermsMultiplier,
  complaintKindForEvent,
  complaintStandingDelta,
  recordNeighbourComplaint,
} from '../../../src/farmbench/engine/community.ts';
import {
  ecosystemFieldPracticeEligible,
  verifyEcosystemCreditsFromState,
} from '../../../src/farmbench/engine/ecosystem-markets.ts';
import {
  applyPlaybookAssetEffect,
  INCIDENT_PLAYBOOKS,
  openIncident,
  respondToIncident,
} from '../../../src/farmbench/engine/emergency-response.ts';
import {
  compoundEventFactor,
  createEventSystem,
  HEAT_DOME_MIN_DURATION_TICKS,
  heatDomeArmedForYear,
  startDisasterCampaign,
} from '../../../src/farmbench/engine/events.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { evaluatePracticeEvidence } from '../../../src/farmbench/engine/verification.ts';

// @lat: [[unit-engine#Engine unit tests#w9-environmental-externalities]]
const catalog = await loadCatalogBundle();
const SEED = 'w9-externalities';

function base(): FarmState {
  return buildStartingState(catalog);
}

describe('heat-dome arming', () => {
  test('catalog heat dome is a sustained temperature-triggered event', () => {
    const dome = catalog.events.events.find((e) => e.id === 'heat_dome');
    expect(dome).toBeDefined();
    expect(dome?.duration_ticks).toBeGreaterThanOrEqual(
      HEAT_DOME_MIN_DURATION_TICKS,
    );
    expect(dome?.trigger).toBe('temperature');
  });

  test('disabled extreme pack never arms the dome', () => {
    expect(heatDomeArmedForYear(SEED, 0, [])).toBe(false);
  });
});

describe('compound campaigns and overlap factor', () => {
  test('compound factor is 1 alone and amplifies overlaps', () => {
    expect(compoundEventFactor(1)).toBe(1);
    expect(compoundEventFactor(2)).toBe(1.25);
    expect(compoundEventFactor(6)).toBe(2);
  });

  test('armed campaign produces campaign events and a flood incident', () => {
    const armed = startDisasterCampaign(base(), 'wet_spring_chain', 10);
    expect(armed.runConfig?.activeDisasterCampaign?.campaignId).toBe(
      'wet_spring_chain',
    );
    let state: FarmState = {
      ...armed,
      clock: { ...armed.clock, day: 10, ticks: 40, phase: 'night' },
    };
    const system = createEventSystem(catalog.events);
    state = system.run(state, {
      completedClock: state.clock,
      seed: SEED,
    });
    expect(
      state.events.some((event) => event.campaignId === 'wet_spring_chain'),
    ).toBe(true);
    expect(
      state.events.find((event) => event.campaignId === 'wet_spring_chain')
        ?.compoundFactor,
    ).toBeGreaterThanOrEqual(1);
    expect(
      state.extendedSystems?.incidents?.some(
        (incident) => incident.kind === 'flood',
      ),
    ).toBe(true);
  });
});

describe('causal nuisance complaints', () => {
  test('all six complaint kinds are mapped from events', () => {
    const eventIds = [
      'neighbour_drift_complaint',
      'neighbour_odour_complaint',
      'neighbour_runoff_complaint',
      'neighbour_noise_complaint',
      'trespass',
      'crop_damage',
    ];
    for (const id of eventIds) {
      expect(complaintKindForEvent(id)).not.toBeNull();
    }
    expect(COMMUNITY_COMPLAINT_KINDS).toHaveLength(6);
  });

  test('standing debit scales with magnitude and neighbour terms invert', () => {
    expect(complaintStandingDelta('drift', 1)).toBeLessThan(0);
    expect(complaintStandingDelta('drift', 1.5)).toBeLessThan(
      complaintStandingDelta('drift', 0.5),
    );
    expect(communityTermsMultiplier(0)).toBeGreaterThan(1);
    expect(communityTermsMultiplier(100)).toBeLessThan(1);
  });

  test('recording a complaint with magnitude is additive and deterministic', () => {
    const state = base();
    const id = state.neighbours?.[0]?.id ?? '';
    const after = recordNeighbourComplaint(state, id, state.clock, {
      kind: 'noise',
      magnitude: 1,
    });
    expect(after.neighbours?.[0]?.standing).toBeLessThan(
      state.neighbours?.[0]?.standing ?? 0,
    );
    expect(after.neighbours?.[0]?.complaints).toBe(
      (state.neighbours?.[0]?.complaints ?? 0) + 1,
    );
  });
});

describe('playbooks change real assets', () => {
  test('flood playbook includes asset-protecting actions', () => {
    const actions = INCIDENT_PLAYBOOKS.flood.actions.map((a) => a.id);
    expect(actions).toContain('move_machinery');
    expect(actions).toContain('sandbag');
  });

  test('move_machinery targets only the named machines', () => {
    const state = base();
    const target = state.machinery.machines[0];
    if (target === undefined) throw new TypeError('missing machine');
    const protectedState = applyPlaybookAssetEffect(
      state,
      'flood',
      'move_machinery',
      state.clock,
      [target.machineId],
    );
    expect(
      protectedState.machinery.machines.find(
        (m) => m.machineId === target.machineId,
      )?.floodSafe,
    ).toBe(true);
    expect(
      protectedState.machinery.machines
        .filter((m) => m.machineId !== target.machineId)
        .every((m) => m.floodSafe !== true),
    ).toBe(true);
  });

  test('responding returns remaining actions and a response score', () => {
    const state = buildStartingState(catalog);
    const opened = openIncident(state, 'hail', state.clock, SEED);
    expect(opened.ok).toBe(true);
    if (!opened.ok) return;
    const responded = respondToIncident(
      opened.state,
      opened.data.incidentId,
      'scout_stand',
      state.clock,
    );
    expect(responded.ok).toBe(true);
    if (!responded.ok) return;
    expect(responded.data.remainingActions?.length).toBeGreaterThan(0);
    expect(responded.data.lossPerDayCents).toBeGreaterThan(0);
  });
});

describe('ecosystem credit integrity', () => {
  test('paper evidence is rejected, filed field practice is accepted', () => {
    const state = base();
    const programs = catalog.ecosystemMarkets?.programs ?? [];
    const program = programs.find((p) => p.kind === 'carbon') ?? programs[0];
    const field = state.fields[0];
    if (program === undefined || field === undefined) return;
    const record = {
      id: 'ECO-test',
      programId: program.id,
      fieldId: field.id,
      practice: program.practice,
      status: 'enrolled' as const,
      acres: field.acres,
      startedYearIndex: state.clock.yearIndex,
      startedDay: state.clock.day,
      permanenceYears: program.permanence_years,
    };
    const paper = verifyEcosystemCreditsFromState(state, {
      record,
      program,
      evidence: {
        fieldId: field.id,
        loggedActions: ['plant'],
        practice: program.practice,
      },
    });
    expect(paper.accepted).toBe(false);
    // A malformed evidence call is retryable and does not latch the year.
    expect(paper.record.status).toBe('enrolled');

    const operationsLog = [
      {
        id: 'LOG-1',
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        phase: state.clock.phase,
        actor: 'operator',
        action: 'plant',
        targetId: field.id,
        filedByAgent: true,
      },
    ];
    const withLog: FarmState = {
      ...state,
      extendedSystems: { ...state.extendedSystems, operationsLog },
    };
    const eligible = ecosystemFieldPracticeEligible(withLog, {
      fieldId: field.id,
      acres: field.acres,
      practice: program.practice,
      loggedActions: ['plant'],
    });
    expect(eligible.ok).toBe(true);
    const withInspection: FarmState = {
      ...withLog,
      workOrders: [
        ...withLog.workOrders,
        {
          id: 'WO-TP-F-001',
          operation: 'verify_field',
          fieldId: field.id,
          acres: field.acres,
          machineId: null,
          operatorId: null,
          priority: 1,
          createdTick: state.clock.ticks,
          dueDay: null,
          status: 'complete',
          progressPct: 100,
          totalDistanceKm: 0,
          remainingDistanceKm: 0,
          areaRateAcH: 10,
          startedTick: state.clock.ticks,
          lastProgressTick: state.clock.ticks,
          pausedReason: null,
          pausedDay: null,
          pausedYearIndex: null,
          effectData: { kind: 'verify_field', checkKind: 'dig_check' },
        } as unknown as FarmState['workOrders'][number],
      ],
      extendedSystems: {
        ...withLog.extendedSystems,
        verification: {
          outcomes: [
            {
              key: `WO-TP-F-001:dig_check:${state.clock.yearIndex}:${state.clock.day}`,
              workOrderId: 'WO-TP-F-001',
              checkKind: 'dig_check',
              finding: 'PASS',
              reasons: [],
              reworkHours: 0,
              yearIndex: state.clock.yearIndex,
              day: state.clock.day,
            },
          ],
        },
      },
    };
    const verified = verifyEcosystemCreditsFromState(withInspection, {
      record,
      program,
      evidence: {
        fieldId: field.id,
        loggedActions: ['plant'],
        practice: program.practice,
      },
    });
    expect(verified.accepted).toBe(true);
    expect(verified.record.status).toBe('verified');
  });

  test('practice evidence reuses verification outcome shape', () => {
    const outcome = evaluatePracticeEvidence({
      fieldId: 'f1',
      practice: 'cover_crop',
      requiredActions: ['plant'],
      filedActions: [{ action: 'plant', targetId: 'f1', filedByAgent: true }],
    });
    expect(outcome.finding).toBe('PASS');
  });
});
