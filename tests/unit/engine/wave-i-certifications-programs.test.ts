/** Wave I agent-readiness fixes: certifications, programs, ecosystem, upkeep and ancillary income. */
import { describe, expect, test } from 'bun:test';
import { loadCertificationCatalog } from '../../../src/farmbench/catalog/certifications.ts';
import { loadEcosystemMarketCatalog } from '../../../src/farmbench/catalog/ecosystem-markets.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  eqipCoverCropRateCentsPerAcre,
  fsaElectionDeadlineFor,
} from '../../../src/farmbench/engine/calibrated-finance.ts';
import {
  auditCertificationsNight,
  certificationDaysRemaining,
  certificationStatus,
  certificationUnreachableThisRun,
  createCertificationApplication,
  ORGANIC_TRANSITIONAL_DEFINITION,
  resolveCertificationSale,
} from '../../../src/farmbench/engine/certifications.ts';
import { executeCommand } from '../../../src/farmbench/engine/commands.ts';
import {
  recordViolation,
  sweepComplianceFilings,
} from '../../../src/farmbench/engine/compliance.ts';
import { dryGrainLot } from '../../../src/farmbench/engine/drying.ts';
import {
  ecosystemEnrollmentRecord,
  expireEcosystemRecordsForState,
  verifyEcosystemCreditsForYear,
} from '../../../src/farmbench/engine/ecosystem-markets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  acreageReportKey,
  FSA_ENROLMENT_DEADLINE_DAY,
  fsaPlantedAcresForCrop,
  normalizeProgramId,
  postFsaArcPlc,
  programDocsClosedKey,
  programStackingAllowed,
  programStackingConflict,
} from '../../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const clock = { yearIndex: 0, day: 1, phase: 'morning' as const, ticks: 0 };

// @lat: [[unit-engine#Engine unit tests#wave I certification and program fixes]]
describe('wave I certification and program fixes', () => {
  test('organic has a reachable one-season transitional profile', async () => {
    const catalog = await loadCertificationCatalog();
    const organic = catalog.certifications.find(
      (candidate) => candidate.id === 'organic',
    );
    expect(organic).toBeDefined();
    expect(certificationUnreachableThisRun(organic!, clock)).toBe(true);
    const transitional = ORGANIC_TRANSITIONAL_DEFINITION;
    expect(transitional.transition_years).toBe(0);
    expect(transitional.premium_pct).toBeLessThan(organic!.premium_pct);
    expect(transitional.annual_record_requirement).toBeGreaterThan(
      organic!.annual_record_requirement,
    );
    expect(certificationUnreachableThisRun(transitional, clock)).toBe(false);
    const application = createCertificationApplication({
      id: 'CERT-T1',
      definition: transitional,
      clock,
      acres: 1,
    });
    expect(certificationStatus(application, transitional, clock)).toBe(
      'certified',
    );
    expect(certificationDaysRemaining(application, transitional, clock)).toBe(
      0,
    );
  });

  test('a sale without certification records pays no premium and surfaces the gap', async () => {
    const run = await createRun({ seed: 'wave-i-records' });
    const definition = ORGANIC_TRANSITIONAL_DEFINITION;
    const application = createCertificationApplication({
      id: 'CERT-T2',
      definition,
      clock: run.state.clock,
      acres: 1,
    });
    const state: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        certifications: { applications: [application] },
      },
    };
    const outcome = resolveCertificationSale({
      state,
      definitions: [definition],
      cropId: 'corn',
      seed: 'wave-i-records',
      clock: run.state.clock,
      recordViolation,
    });
    expect(outcome.premiumPct).toBe(0);
    expect(outcome.recordsIncompleteApplicationIds).toContain('CERT-T2');
    const auditClock = {
      ...run.state.clock,
      day: run.state.clock.day + 4,
      ticks: run.state.clock.ticks + 16,
    };
    const audited = auditCertificationsNight({
      state: { ...outcome.state, clock: auditClock },
      definitions: [definition],
      seed: 'wave-i-records',
      clock: auditClock,
      recordViolation,
    });
    expect(audited.auditedApplicationIds).toContain('CERT-T2');
    expect(
      audited.state.programsState?.applications.some((entry) =>
        entry.startsWith('certification_audited:'),
      ),
    ).toBe(true);
  });

  test('ARC/PLC stacking uses real election keys and the day-30 deadline', async () => {
    expect(normalizeProgramId('arc_plc:ARC:corn')).toBe('arc');
    expect(normalizeProgramId('arc_plc:PLC:corn')).toBe('plc');
    expect(
      programStackingConflict('arc_plc:ARC:corn', 'arc_plc:PLC:corn'),
    ).toBe(true);
    expect(
      programStackingConflict('arc_plc:ARC:corn', 'arc_plc:ARC:soybean'),
    ).toBe(false);
    expect(programStackingConflict('eqip', 'crp')).toBe(true);
    expect(programStackingAllowed(['arc_plc:ARC:corn', 'eqip'])).toBe(true);

    const run = await createRun({ seed: 'wave-i-stack' });
    const session = createSession(run);
    const first = await invokeTool(session, 'apply_grant', {
      programId: 'arc_plc',
      answers: { election: 'PLC', crop: 'corn', filedAcres: 40 },
    });
    expect(first.code).toBe('OK');
    const conflict = await invokeTool(session, 'apply_grant', {
      programId: 'arc_plc',
      answers: { election: 'ARC', crop: 'corn' },
    });
    expect(conflict.code).toBe('PROGRAM_CONFLICT');

    const lateRun = await createRun({ seed: 'wave-i-late' });
    const late = createSession({
      ...lateRun,
      state: {
        ...lateRun.state,
        clock: { ...lateRun.state.clock, day: FSA_ENROLMENT_DEADLINE_DAY + 1 },
      },
    });
    const rejected = await invokeTool(late, 'apply_grant', {
      programId: 'arc_plc',
      answers: { election: 'PLC', crop: 'corn' },
    });
    expect(rejected.code).toBe('DEADLINE_PASSED');
    expect((rejected.data as { deadlineDay: number }).deadlineDay).toBe(
      fsaElectionDeadlineFor(FSA_ENROLMENT_DEADLINE_DAY + 1),
    );
    expect((rejected.data as { windowClosed: boolean }).windowClosed).toBe(
      true,
    );
  });

  test('FSA payment relies on planted history after harvest', async () => {
    const run = await createRun({ seed: 'wave-i-harvest' });
    const field = run.state.fields[0];
    expect(field).toBeDefined();
    const state: FarmState = {
      ...run.state,
      clock: { ...run.state.clock, day: 215 },
      market: { pricesCents: { corn: 300 } },
      fields: run.state.fields.map(({ cropStand: _stand, ...candidate }) => ({
        ...candidate,
        fieldHistory: [{ cropId: 'corn', yearIndex: 0, yieldPerAcre: 180 }],
      })),
      programsState: {
        applications: [
          'arc_plc:PLC:corn',
          acreageReportKey({
            yearIndex: 0,
            crop: 'corn',
            filedAcres: field!.acres,
          }),
          programDocsClosedKey('arc_plc', 0),
        ],
        funds: {},
      },
    };
    const evidence = fsaPlantedAcresForCrop(state, 'corn', 0);
    expect(evidence.source).toBe('field_history');
    expect(evidence.acres).toBe(field!.acres);
    const paid = postFsaArcPlc(state, state.clock);
    expect(
      paid.notices.some(
        (notice) => notice.code === 'ACREAGE_SPOT_CHECK_FAILED',
      ),
    ).toBe(false);
    expect(paid.notices.some((notice) => notice.code === 'FSA_PAYMENT')).toBe(
      true,
    );
  });

  test('EQIP routes through the extended gate and discloses cost-share math', async () => {
    const run = await createRun({ seed: 'wave-i-eqip' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('starting state has no field');
    const practice = 'cover_crop';
    const acres = Math.min(10, field.acres);
    const order = createWorkOrder({
      id: 'WO-EQIP-COVER',
      operation: 'till',
      practice,
      fieldId: field.id,
      acres: 1,
      plan: {
        passes: 1,
        distanceKm: 1,
        fieldEfficiency: 1,
        areaRateHaH: 1,
        areaRateAcH: 1,
        timeHours: 1,
      },
      createdTick: 0,
    });
    const workedState: FarmState = {
      ...run.state,
      workOrders: [{ ...order, status: 'complete' as const, progressPct: 100 }],
      programsState: { applications: [], funds: {} },
    };
    const workFirstSession = createSession({
      ...run,
      state: workedState,
    });
    const early = await invokeTool(workFirstSession, 'apply_grant', {
      programId: 'eqip',
      fieldId: field.id,
      practice,
      acres,
      practiceStarted: true,
    });
    expect(early.code).toBe('PRACTICE_BEFORE_APPROVAL');
    const retroactive = await invokeTool(
      workFirstSession,
      'apply_eqip_preapproval',
      { fieldId: field.id, practice },
    );
    expect(retroactive.code).toBe('PRACTICE_BEFORE_APPROVAL');

    const session = createSession({
      ...run,
      state: {
        ...run.state,
        programsState: { applications: [], funds: {} },
      },
    });
    const preapproval = await invokeTool(session, 'apply_eqip_preapproval', {
      fieldId: field.id,
      practice,
    });
    expect(preapproval.code).toBe('OK');
    const approvedSession = createSession({
      ...run,
      state: { ...session.run.state, workOrders: workedState.workOrders },
    });
    const approved = await invokeTool(approvedSession, 'apply_grant', {
      programId: 'eqip',
      fieldId: field.id,
      practice,
      acres,
      practiceStarted: true,
      approved: true,
    });
    expect(approved.code).toBe('OK');
    const rate = eqipCoverCropRateCentsPerAcre();
    const eligibleCostCents = Math.round(acres * rate);
    expect(approved.data).toMatchObject({
      costSharePct: 50,
      rateCentsPerAcre: rate,
      eligibleCostCents,
      advertisedPaymentCents: eligibleCostCents,
      paymentCents: Math.round(Math.min(eligibleCostCents * 0.5, acres * rate)),
    });

    const conflictRun = await createRun({ seed: 'wave-i-eqip-conflict' });
    const conflictSession = createSession({
      ...conflictRun,
      state: {
        ...conflictRun.state,
        programsState: {
          applications: ['crp'],
          funds: conflictRun.state.programsState?.funds ?? {},
        },
      },
    });
    const blocked = await invokeTool(conflictSession, 'apply_grant', {
      programId: 'eqip',
      acres: 10,
    });
    expect(blocked.code).toBe('PROGRAM_CONFLICT');
  });

  test('named deadlines are published with enabling tools', async () => {
    const run = await createRun({ seed: 'wave-i-deadlines' });
    const session = createSession(run);
    const result = await invokeTool(session, 'get_upcoming_obligations', {
      horizonDays: 365,
    });
    expect(result.code).toBe('OK');
    expect(
      (result.data as { deadlines: readonly unknown[] }).deadlines,
    ).toContainEqual({
      id: 'fsa_election',
      dueDay: FSA_ENROLMENT_DEADLINE_DAY,
      enablingTool: 'apply_grant',
    });
  });
});

// @lat: [[unit-engine#Engine unit tests#wave I ecosystem and finance tool fixes]]
describe('wave I ecosystem and finance tool fixes', () => {
  test('cancelling an ecosystem enrollment posts a real permanence clawback', async () => {
    const catalog = await loadEcosystemMarketCatalog();
    const program = catalog.programs.find(
      (candidate) => candidate.id === 'eco-carbon-cover',
    );
    expect(program).toBeDefined();
    const enrollment = ecosystemEnrollmentRecord({
      id: 'ECO-W1',
      program: program!,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 100,
      yearIndex: 0,
      day: 1,
    });
    const verified = verifyEcosystemCreditsForYear({
      record: enrollment,
      program: program!,
      yearIndex: 0,
      day: 200,
      practiceVerified: true,
      evidence: {
        fieldId: 'F-001',
        loggedActions: ['cover_crop_seeded'],
        practice: 'cover_crop',
      },
    });
    expect(verified.status).toBe('verified');
    expect(verified.creditsIssued).toBeCloseTo(35, 5);
    const duplicate = verifyEcosystemCreditsForYear({
      record: verified,
      program: program!,
      yearIndex: 0,
      day: 300,
      practiceVerified: true,
      evidence: {
        fieldId: 'F-001',
        loggedActions: ['cover_crop_seeded'],
        practice: 'cover_crop',
      },
    });
    expect(duplicate.creditsIssued).toBe(verified.creditsIssued);

    const run = await createRun({ seed: 'wave-i-clawback' });
    const state: FarmState = {
      ...run.state,
      ecosystemMarkets: {
        records: [{ ...verified, settledYearIndex: 0, settledDay: 200 }],
      },
    };
    const session = createSession({ ...run, state });
    const before = state.finance.cashCents;
    const cancelled = await invokeTool(session, 'cancel_ecosystem_enrollment', {
      recordId: 'ECO-W1',
    });
    expect(cancelled.code).toBe('OK');
    const cancelData = cancelled.data as {
      clawbackCents: number;
      reason: string;
    };
    expect(cancelData.clawbackCents).toBeGreaterThan(0);
    expect(cancelData.reason).toBe('permanence_breach');
    expect(session.run.state.finance.cashCents).toBeLessThan(before);
    expect(
      accountBalanceCents(session.run.state.ledger, 'fines'),
    ).toBeGreaterThan(0);
    expect(session.run.state.ecosystemMarkets?.records?.[0]?.status).toBe(
      'cancelled',
    );
  });

  test('bulk ecosystem expiry reaches state through the night hook', async () => {
    const catalog = await loadEcosystemMarketCatalog();
    const program = catalog.programs.find(
      (candidate) => candidate.id === 'eco-carbon-cover',
    );
    expect(program).toBeDefined();
    const expired = ecosystemEnrollmentRecord({
      id: 'ECO-W2',
      program: program!,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 10,
      yearIndex: 0,
      day: 1,
    });
    const run = await createRun({ seed: 'wave-i-expiry' });
    const state: FarmState = {
      ...run.state,
      ecosystemMarkets: { records: [expired] },
    };
    const next = expireEcosystemRecordsForState(state, {
      ...run.state.clock,
      yearIndex: program!.contract_years,
      day: 1,
    });
    expect(next.ecosystemMarkets?.records?.[0]?.status).toBe('expired');
    expect(
      next.notices.some((notice) => notice.code === 'ECOSYSTEM_RECORD_EXPIRED'),
    ).toBe(true);
    const swept = sweepComplianceFilings(
      state,
      {
        ...run.state.clock,
        yearIndex: program!.contract_years,
        day: 1,
      },
      false,
    );
    expect(swept.ecosystemMarkets?.records?.[0]?.status).toBe('expired');
  });

  test('complete_upkeep clears the item and posts its real cost', async () => {
    const run = await createRun({ seed: 'wave-i-upkeep' });
    const state: FarmState = {
      ...run.state,
      upkeep: {
        items: [
          {
            id: 'UPKEEP-W1',
            kind: 'service',
            category: 'machinery',
            hours: 2,
            materialsCostCents: 5_000,
            debtPoints: 5,
            consequenceIfDeferred: 'breakdown',
            dueStartDay: 1,
            dueEndDay: 100,
            status: 'deferred',
            deferredFromDay: 10,
          },
        ],
      },
    };
    const session = createSession({ ...run, state });
    const before = state.finance.cashCents;
    const done = await invokeTool(session, 'complete_upkeep', {
      itemId: 'UPKEEP-W1',
    });
    expect(done.code).toBe('OK');
    expect((done.data as { costCents: number }).costCents).toBeGreaterThan(
      5_000,
    );
    expect(session.run.state.upkeep?.items[0]?.status).toBe('done');
    expect(session.run.state.finance.cashCents).toBeLessThan(before);
  });

  test('custom work validates offers, clients, owner hours and late liability', async () => {
    const run = await createRun({ seed: 'wave-i-custom' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field for work evidence');
    const machineId =
      run.state.machinery.machines[0]?.machineId ?? 'combine_class7';
    const proposed = createWorkOrder({
      id: 'WO-ANC-EVIDENCE',
      operation: 'harvest',
      fieldId: field.id,
      acres: field.acres,
      createdTick: run.state.clock.ticks,
      machineId,
      effectData: { kind: 'harvest_crop', cropId: 'corn' },
      plan: {
        passes: 1,
        distanceKm: 1,
        fieldEfficiency: 1,
        areaRateHaH: 1,
        areaRateAcH: 1,
        timeHours: 1,
      },
    });
    const evidence = {
      ...proposed,
      status: 'complete' as const,
      progressPct: 100,
      lastProgressHours: 1,
      lastProgressTick: run.state.clock.ticks,
    };
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        workOrders: [...run.state.workOrders, evidence],
      },
    });
    const posted = await invokeTool(session, 'post_custom_offer', {
      offerId: 'OFFER-W1',
      rateCents: 1_000,
      units: 2,
      licenceRequired: false,
    });
    expect(posted.code).toBe('OK');
    const settled = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'OFFER-W1',
    });
    expect(settled.code).toBe('OK');
    expect((settled.data as { recordedCents: number }).recordedCents).toBe(
      2_000,
    );

    const bogusClient = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'OFFER-W1',
      daysLate: 2,
      clientId: 'not-a-neighbour',
    });
    expect(bogusClient.code).toBe('UNKNOWN_NEIGHBOUR');
    const late = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'OFFER-W1',
      daysLate: 2,
      clientId: 'neighbour:neighbour-hansen',
    });
    expect(late.code).toBe('OK');
    expect((late.data as { liabilityCents: number }).liabilityCents).toBe(900);
    expect(accountBalanceCents(session.run.state.ledger, 'losses')).toBe(900);
    const conflict = await invokeTool(session, 'record_ancillary_income', {
      offerId: 'OFFER-W1',
      ownerHours: 20,
    });
    expect(conflict.code).toBe('CAPACITY_EXCEEDED');
  });
});

// @lat: [[unit-engine#Engine unit tests#wave I engine wiring fixes]]
describe('wave I engine wiring fixes', () => {
  test('drying regrades a high-moisture lot for direct engine callers', () => {
    const lot = {
      id: 'LOT-W1',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
      moisturePct: 20,
      grade: 'high moisture',
    };
    expect(dryGrainLot(lot, 15, 8).lot.grade).toBe('US No. 1');
    expect(dryGrainLot(lot, 17, 8).lot.grade).toBe('US No. 3');
    expect(dryGrainLot(lot, 20, 8).lot.grade).toBe('high moisture');
  });

  test('a completed command writes an agent-independent operations-log entry', async () => {
    const catalog = await loadCatalogBundle();
    const state = buildStartingState(catalog);
    const execution = executeCommand(
      {
        name: 'recordable_work',
        parse: (raw) => Number(raw),
        plan: (_state, input) => ({ effects: [], data: input }),
      },
      1,
      state,
    );
    const log = execution.state.extendedSystems?.operationsLog ?? [];
    expect(log.length).toBe(
      (state.extendedSystems?.operationsLog?.length ?? 0) + 1,
    );
    expect(log.at(-1)?.action).toBe('recordable_work');
    expect(log.at(-1)?.filedByAgent).toBe(false);
  });
});
