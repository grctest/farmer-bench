import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  aidRequiredDocuments,
  DISASTER_AID_DOCUMENT_IDS,
  DISASTER_AID_POOLS_CENTS,
  disasterAidPoolRemaining,
  disasterAidStatus,
  disasterRecoveryCapCents,
  disasterRecoveryKey,
  disasterRecoveryPaidCents,
  evaluateDisasterAid,
  insuredRecoveryCentsForEvent,
  REQUIRED_AID_DOCUMENTS,
  recordAidFiling,
} from '../src/farmbench/engine/disaster-aid.ts';
import { disasterRecoveryView } from '../src/farmbench/engine/disaster-recovery-view.ts';
import {
  createInsurancePolicy,
  PREVENTED_PLANTING_KIND,
  settleDuePreventedPlanting,
} from '../src/farmbench/engine/insurance-engine.ts';
import { accountBalanceCents } from '../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#disaster-aid-cap]]
const catalog = await loadCatalogBundle();
const ACRES = 10;

/** Event-linked, filed feed-aid state with a known field id. */
function filedState(eventId = 'drought') {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('no test field');
  const withEvent: FarmState = {
    ...base,
    events: [
      ...base.events,
      {
        id: `EV-${eventId}`,
        eventId,
        name: eventId,
        day: base.clock.day,
        yearIndex: base.clock.yearIndex,
        phase: 'morning',
        startTick: 0,
        expiresAtTick: 10_000,
        severity: 'medium',
        affectedSystems: ['agronomy'],
      } as FarmState['events'][number],
    ],
  };
  const filed = recordAidFiling(withEvent, {
    eventId,
    yearIndex: base.clock.yearIndex,
    lossDay: base.clock.day,
    acres: ACRES,
    documents: [...DISASTER_AID_DOCUMENT_IDS],
  });
  return { state: filed, fieldId: field.id, year: base.clock.yearIndex };
}

/** Settled policy whose reported loss falls inside the filed event window. */
function settledPolicy(
  state: FarmState,
  fieldId: string,
  settledCents: number,
  overrides: Record<string, unknown> = {},
) {
  const policy = createInsurancePolicy({
    policyId: 'POL-CAP',
    coverageLevel: 0.8,
    unitStructure: 'basic',
    fields: [fieldId],
    insuredAcres: ACRES,
    aph: 180,
    projectedPriceCents: 460,
    premiumRate: 0.05,
    subsidyPct: 0.6,
  });
  return {
    ...policy,
    settledYear: state.clock.yearIndex,
    settledCents,
    claimYearIndex: state.clock.yearIndex,
    claimLossDay: state.clock.day,
    ...overrides,
  };
}

/** Engine decision for the filed feed claim against a given pool. */
function decide(state: FarmState, eventId = 'drought') {
  return evaluateDisasterAid(
    state,
    {
      kind: 'feed',
      eventId,
      lossDay: state.clock.day,
      reportedDay: state.clock.day + 5,
      acres: ACRES,
      maxAcres: ACRES,
      filedDocuments: [...DISASTER_AID_DOCUMENT_IDS],
      requiredDocuments: aidRequiredDocuments('feed'),
    },
    DISASTER_AID_POOLS_CENTS.feed,
  );
}

describe('disaster-aid shared recovery cap', () => {
  test('settled indemnity is attributed only to its event, field and year', () => {
    const { state, fieldId, year } = filedState();
    const insured: FarmState = {
      ...state,
      insurance: {
        policies: [settledPolicy(state, fieldId, 120_000)],
      },
    };
    expect(
      insuredRecoveryCentsForEvent(insured, 'drought', fieldId, year),
    ).toBe(120_000);
    expect(disasterRecoveryPaidCents(insured, 'drought', fieldId, year)).toBe(
      120_000,
    );
    expect(disasterRecoveryPaidCents(insured, 'flood', fieldId, year)).toBe(0);
    expect(
      disasterRecoveryPaidCents(insured, 'drought', 'field-other', year),
    ).toBe(0);
    expect(
      disasterRecoveryPaidCents(insured, 'drought', fieldId, year + 1),
    ).toBe(0);
  });

  test('aid and insurance share one per-event/field/year ceiling', () => {
    const { state, fieldId, year } = filedState();
    const cap = disasterRecoveryCapCents(ACRES);
    expect(cap).toBe(ACRES * 12_000);

    const exhausted: FarmState = {
      ...state,
      insurance: {
        policies: [settledPolicy(state, fieldId, cap)],
      },
    };
    expect(decide(exhausted).code).toBe('RECOVERY_CAP_EXCEEDED');

    const partial: FarmState = {
      ...state,
      insurance: {
        policies: [settledPolicy(state, fieldId, 50_000)],
      },
      programsState: {
        applications: state.programsState?.applications ?? [],
        funds: {
          ...(state.programsState?.funds ?? {}),
          [disasterRecoveryKey('drought', undefined, year)]: 20_000,
        },
      },
    };
    const decision = decide(partial);
    expect(decision.code).toBe('OK');
    expect(decision.priorRecoveryCents).toBe(20_000);
    expect(decision.paymentCents).toBe(cap - 70_000);
  });

  test('status is derived from filed documents and the persisted pool', () => {
    const { state, year } = filedState();
    const unfiled: FarmState = {
      ...state,
      events: [
        ...state.events,
        {
          ...state.events[state.events.length - 1],
          id: 'EV-FLOOD',
          eventId: 'flood',
        } as FarmState['events'][number],
      ],
    };
    const before = disasterAidStatus(unfiled, 'feed');
    expect(before.events.map((row) => row.eventId)).toEqual([
      'drought',
      'flood',
    ]);
    // An active event with no filing still advertises its required documents
    // and notice deadline so a caller can file before it expires.
    const unfiledFlood = before.events.find((row) => row.eventId === 'flood');
    expect(unfiledFlood?.documents).toEqual([]);
    expect(unfiledFlood?.missingDocuments).toEqual([
      'feed_inventory',
      'loss_evidence',
    ]);
    expect(unfiledFlood?.daysToNoticeDeadline).toBeGreaterThan(0);
    expect(unfiledFlood?.claimed).toBe(false);
    expect(before.poolRemainingCents).toBe(
      disasterAidPoolRemaining(unfiled, 'feed'),
    );
    expect(before.poolRemainingCents).toBe(DISASTER_AID_POOLS_CENTS.feed);

    const afterFiling = disasterAidStatus(
      {
        ...state,
        programsState: {
          applications: state.programsState?.applications ?? [],
          funds: {
            feed_disaster: 1_234,
            [`disaster_recovery:drought:farm:${year}`]: 5_000,
          },
        },
      },
      'feed',
    );
    expect(afterFiling.events).toHaveLength(1);
    expect(afterFiling.events[0]?.documents).toEqual([
      ...DISASTER_AID_DOCUMENT_IDS,
    ]);
    expect(afterFiling.events[0]?.poolRemainingCents).toBe(1_234);
    expect(afterFiling.events[0]?.priorRecoveryCents).toBe(5_000);
    expect(afterFiling.events[0]?.recoveryCapCents).toBe(
      disasterRecoveryCapCents(ACRES),
    );
  });

  test('tool paths refuse an event whose indemnity exhausts the cap', () => {
    const { state, fieldId } = filedState();
    const cap = disasterRecoveryCapCents(ACRES);
    const insured: FarmState = {
      ...state,
      insurance: {
        policies: [settledPolicy(state, fieldId, cap)],
      },
    };
    const claim = findTool('claim_disaster_aid')?.invoke(insured, {
      kind: 'feed',
      eventId: 'drought',
      lossDay: insured.clock.day,
      acres: ACRES,
      filedDocuments: [...DISASTER_AID_DOCUMENT_IDS],
    });
    expect(claim?.code).toBe('CLAIM_DENIED');

    const grant = findTool('apply_grant')?.invoke(insured, {
      programId: 'livestock_indemnity',
      eventId: 'drought',
      fieldId,
      acres: ACRES,
      filedDocuments: ['livestock_inventory', 'loss_evidence'],
    });
    expect(grant?.code).toBe('CLAIM_DENIED');
    expect(grant?.data).toMatchObject({
      priorRecoveryCents: cap,
      recoveryCapCents: cap,
    });
  });
});

describe('disaster recovery projection', () => {
  test('projects the shared ceiling, posted sources and remaining room', () => {
    const { state, fieldId, year } = filedState();
    const insured: FarmState = {
      ...state,
      insurance: {
        policies: [settledPolicy(state, fieldId, 50_000)],
      },
      programsState: {
        applications: state.programsState?.applications ?? [],
        funds: {
          ...(state.programsState?.funds ?? {}),
          [disasterRecoveryKey('drought', undefined, year)]: 20_000,
        },
      },
    };
    const view = disasterRecoveryView(insured);
    const event = view.events.find((entry) => entry.eventId === 'drought');
    expect(event?.filed).toBe(true);
    expect(event?.missingDocuments).toEqual([]);
    expect(event?.recovery?.ceilingCents).toBe(disasterRecoveryCapCents(ACRES));
    expect(event?.recovery?.postedCents).toBe(70_000);
    expect(event?.recovery?.remainingCents).toBe(
      disasterRecoveryCapCents(ACRES) - 70_000,
    );
    expect(event?.recovery?.sources).toEqual([
      {
        source: 'aid',
        postedCents: 20_000,
        enablingTool: 'claim_disaster_aid',
      },
      {
        source: 'insurance',
        postedCents: 50_000,
        enablingTool: 'file_insurance_claim',
      },
    ]);
  });

  test('reads zero room once the ceiling is reached', () => {
    const { state, fieldId } = filedState();
    const exhausted: FarmState = {
      ...state,
      insurance: {
        policies: [
          settledPolicy(state, fieldId, disasterRecoveryCapCents(ACRES)),
        ],
      },
    };
    const event = disasterRecoveryView(exhausted).events.find(
      (entry) => entry.eventId === 'drought',
    );
    expect(event?.recovery?.remainingCents).toBe(0);
  });

  test('an unfiled event names the missing documents and has no ledger', () => {
    const { state } = filedState();
    const event = state.events[state.events.length - 1];
    if (event === undefined) throw new Error('no test event');
    const unfiled: FarmState = {
      ...state,
      extendedSystems: {
        ...(state.extendedSystems ?? {}),
        aidFilings: [],
      } as NonNullable<FarmState['extendedSystems']>,
      events: [event],
    };
    const view = disasterRecoveryView(unfiled);
    const row = view.events.find((entry) => entry.eventId === 'drought');
    expect(row?.filed).toBe(false);
    expect(row?.documents).toBeUndefined();
    expect(row?.recovery).toBeUndefined();
    expect(row?.missingDocuments).toEqual([...REQUIRED_AID_DOCUMENTS]);
  });

  test('the response recap is advisory and scores incidents without a grade', () => {
    const { state } = filedState();
    const withIncident: FarmState = {
      ...state,
      extendedSystems: {
        ...(state.extendedSystems ?? {}),
        incidents: [
          {
            id: 'INC-1',
            kind: 'flood',
            openedYearIndex: state.clock.yearIndex,
            openedDay: state.clock.day,
            status: 'open',
            actions: [
              {
                action: 'sandbag',
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
                costCents: 2_500,
              },
            ],
            lossPosted: false,
          },
        ],
      },
    };
    const view = disasterRecoveryView(withIncident);
    expect(view.response.advisory).toBe(true);
    expect(view.response.gradePublished).toBe(true);
    expect(view.response.grade).toEqual({
      letter: 'F',
      words: 'No incident contained',
    });
    const incident = view.response.incidents[0];
    expect(incident?.responseScore).toBe(33);
    expect(incident?.crewCostCents).toBe(2_500);
    expect(incident?.remainingActions).toEqual(['move_machinery', 'pump']);
    expect(incident?.actionLabels).toContainEqual({
      id: 'move_machinery',
      label: 'Move machinery to high ground',
    });
    expect(incident?.postedLossCents).toBe(0);
  });

  test('names what it does not publish and the aid pools it does', () => {
    const view = disasterRecoveryView(filedState().state);
    expect(view.enablingTool).toBe('get_disaster_aid_status');
    expect(view.aid.map((row) => row.kind)).toEqual(['feed', 'grazing']);
    expect(view.aid[0]?.maxAcres).toBeGreaterThan(0);
    expect(view.aid[0]?.filedEvents).toBe(1);
    const fields = view.unpublished.map((entry) => entry.field);
    expect(fields).toContain('Damage receipt');
    expect(fields).not.toContain('Response grade');
    expect(fields).toContain('Field-scoped recovery');
  });
});

/** Ten-acre farm at day 90 with an active flood and an insured corn policy. */
function floodCampaignState() {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('no test field');
  const acres = 10;
  const day = 90;
  const ticks = (day - 1) * 4;
  const yearIndex = base.clock.yearIndex;
  const policy = {
    ...createInsurancePolicy({
      policyId: 'POL-PP',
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
  const state: FarmState = {
    ...base,
    clock: { ...base.clock, day, ticks },
    fields: [{ ...field, acres }],
    insurance: { policies: [policy] },
    programsState: {
      applications: [
        `acreage_report:${yearIndex}:corn:${acres}`,
        // The policy was sold inside the RMA sales-closing window, so the
        // coverage-void gate must see the timely compliance filing.
        `filed:insurance_sales_closing:${yearIndex}:1`,
      ],
      funds: {},
    },
    events: [
      ...base.events,
      {
        id: `EV-FLOOD-${day}`,
        eventId: 'flood',
        name: 'Flood',
        day,
        yearIndex,
        phase: 'morning',
        startTick: ticks,
        expiresAtTick: ticks + 400,
        severity: 'high',
        affectedSystems: ['agronomy'],
      } as FarmState['events'][number],
    ],
  };
  return { state, fieldId: field.id, yearIndex, acres, day };
}

/** Files the kind-specific feed documents through the public tool. */
function fileFeedDocuments(state: FarmState) {
  const tool = findTool('file_disaster_aid_documents');
  if (tool === undefined) throw new Error('missing file tool');
  return tool.invoke(state, {
    eventId: 'flood',
    lossDay: 90,
    acres: 10,
    kind: 'feed',
    documents: ['feed_inventory', 'loss_evidence'],
  });
}

describe('prevented-planting shared recovery cap', () => {
  test('prevented planting cannot stack on top of paid aid for the same event', () => {
    const { state } = floodCampaignState();
    const filed = fileFeedDocuments(state);
    expect(filed.code).toBe('OK');
    const claim = findTool('claim_disaster_aid')?.invoke(filed.state, {
      kind: 'feed',
      eventId: 'flood',
      acres: 10,
    });
    expect(claim?.code).toBe('OK');
    expect(claim?.data).toMatchObject({ paymentCents: 120_000 });
    const pp = findTool('claim_prevented_planting')?.invoke(
      claim?.state ?? filed.state,
      {
        policyId: 'POL-PP',
        eventId: 'flood',
        acres: 10,
      },
    );
    expect(pp?.code).toBe('CLAIM_DENIED');
    expect(pp?.data).toMatchObject({ code: 'RECOVERY_CAP_EXCEEDED' });
  });

  test('prevented planting clamps to the cap and blocks a later aid claim', () => {
    const { state } = floodCampaignState();
    const filed = fileFeedDocuments(state);
    const pp = findTool('claim_prevented_planting')?.invoke(filed.state, {
      policyId: 'POL-PP',
      eventId: 'flood',
      acres: 10,
    });
    expect(pp?.code).toBe('OK');
    expect(pp?.data).toMatchObject({
      indemnityCents: 120_000,
      recoveryCapCents: 120_000,
      priorRecoveryCents: 0,
    });
    const claim = findTool('claim_disaster_aid')?.invoke(
      pp?.state ?? filed.state,
      {
        kind: 'feed',
        eventId: 'flood',
        acres: 10,
      },
    );
    expect(claim?.code).toBe('CLAIM_DENIED');
  });

  test('settlement re-checks the cap when insurance recovery lands first', () => {
    const { state, fieldId, yearIndex } = floodCampaignState();
    const filed = fileFeedDocuments(state);
    const pp = findTool('claim_prevented_planting')?.invoke(filed.state, {
      policyId: 'POL-PP',
      eventId: 'flood',
      acres: 10,
    });
    expect(pp?.code).toBe('OK');
    const ppState = pp?.state ?? filed.state;
    const item = ppState.scheduled.find(
      (scheduled) => scheduled.kind === PREVENTED_PLANTING_KIND,
    );
    if (item === undefined) throw new Error('missing scheduled item');
    const settledPolicy = {
      ...createInsurancePolicy({
        policyId: 'POL-INS',
        coverageLevel: 0.8,
        unitStructure: 'basic',
        fields: [fieldId],
        insuredAcres: 10,
        aph: 180,
        projectedPriceCents: 460,
        premiumRate: 0.05,
        subsidyPct: 0.6,
        cropId: 'corn',
      }),
      settledYear: yearIndex,
      settledCents: 50_000,
      claimYearIndex: yearIndex,
      claimLossDay: 90,
      claimReportedDay: 91,
      claimNoticeMet: true,
      claimDocumentsComplete: true,
    };
    const withInsurance: FarmState = {
      ...ppState,
      insurance: {
        policies: [...(ppState.insurance?.policies ?? []), settledPolicy],
      },
    };
    const dueClock = {
      ...withInsurance.clock,
      day: item.dueDay,
      ticks: yearIndex * 1460 + (item.dueDay - 1) * 4 + 3,
    };
    const incomeBefore = accountBalanceCents(
      withInsurance.ledger,
      'other_income',
    );
    const settled = settleDuePreventedPlanting(
      { ...withInsurance, clock: dueClock },
      dueClock,
    );
    expect(
      accountBalanceCents(settled.ledger, 'other_income') - incomeBefore,
    ).toBe(70_000);
  });
});

describe('disaster-aid document authority', () => {
  test('evaluateDisasterAid derives required documents from the aid kind', () => {
    const { state, yearIndex } = floodCampaignState();
    const noDocs = recordAidFiling(state, {
      eventId: 'flood',
      yearIndex,
      lossDay: 90,
      filedDay: 90,
      acres: 10,
      documents: [],
    });
    const decision = evaluateDisasterAid(
      noDocs,
      {
        kind: 'feed',
        eventId: 'flood',
        lossDay: 90,
        reportedDay: 90,
        acres: 10,
        filedDocuments: [],
        requiredDocuments: [],
      },
      DISASTER_AID_POOLS_CENTS.feed,
    );
    expect(decision.code).toBe('MISSING_DOCUMENT');
  });

  test('the filing tool accepts the kind-specific pair the status readout publishes', () => {
    const { state } = floodCampaignState();
    const status = findTool('get_disaster_aid_status')?.invoke(state, {
      kind: 'feed',
    });
    const required = (status?.data as { requiredDocuments?: string[] })
      ?.requiredDocuments;
    expect(required).toEqual(['feed_inventory', 'loss_evidence']);
    const filed = findTool('file_disaster_aid_documents')?.invoke(state, {
      eventId: 'flood',
      lossDay: 90,
      acres: 10,
      kind: 'feed',
      documents: required,
    });
    expect(filed?.code).toBe('OK');
  });
});
