/**
 * Batch slice 15: land-enterprise duty timing and status acres, ecosystem
 * cancellation reporting, FSA duplicate/benchmark notices, and proof-of-loss
 * document canonicalisation.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  ecosystemEnrollmentRecordForSeason,
  verifyEcosystemCredits,
} from '../../../src/farmbench/engine/ecosystem-markets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  advanceLandEnterpriseNight,
  enrollLandEnterprise,
  honourLandEnterpriseDuty,
  landEnterpriseStatusView,
} from '../../../src/farmbench/engine/land-enterprises.ts';
import {
  acreageReportKey,
  FSA_PAYMENT_DAY,
  postFsaArcPlc,
  programDocsClosedKey,
} from '../../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-15]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function fieldAcres(state: FarmState): number {
  return state.fields.find((field) => field.id === FIELD)?.acres ?? 0;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code: string; state: FarmState; data: unknown } {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: 'enh-slice-15', catalog }) as {
    code: string;
    state: FarmState;
    data: unknown;
  };
}

describe('land-enterprise duty deadline', () => {
  test('a late enrollment is not breached before it can honour its duty', () => {
    const base = buildStartingState(catalog);
    const lateClock = { ...base.clock, day: 200 };
    const enrolled = enrollLandEnterprise(
      base,
      FIELD,
      'conservation_easement',
      10,
      lateClock,
    );
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) throw new TypeError('enroll failed');
    const enrollment = enrolled.data.enrollment;
    const duty = enrollment.duties[0];
    expect(duty).toBeDefined();
    if (duty === undefined) throw new TypeError('missing duty');
    expect(duty.dueDay).toBeGreaterThan(200);
    const honoured = honourLandEnterpriseDuty(
      enrolled.state,
      enrollment.id,
      duty.code,
      { ...lateClock, day: 201 },
    );
    expect(honoured.ok).toBe(true);
    const breached = advanceLandEnterpriseNight(enrolled.state, {
      ...lateClock,
      day: 201,
      phase: 'night',
    });
    expect(
      breached.notices.some(
        (notice) => notice.code === 'LAND_ENTERPRISE_BREACH',
      ),
    ).toBe(false);
  });

  test('an on-time enrollment still breaches after the published due day', () => {
    const base = buildStartingState(catalog);
    const enrolled = enrollLandEnterprise(
      base,
      FIELD,
      'conservation_easement',
      10,
      base.clock,
    );
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) throw new TypeError('enroll failed');
    const breached = advanceLandEnterpriseNight(enrolled.state, {
      ...base.clock,
      day: 121,
      phase: 'night',
    });
    expect(
      breached.notices.some(
        (notice) => notice.code === 'LAND_ENTERPRISE_BREACH',
      ),
    ).toBe(true);
  });
});

describe('land-enterprise status acres', () => {
  test('a hunting lease leaves the field croppable', () => {
    const base = buildStartingState(catalog);
    const acres = fieldAcres(base);
    const leased = enrollLandEnterprise(
      base,
      FIELD,
      'hunting_lease',
      10,
      base.clock,
    );
    expect(leased.ok).toBe(true);
    if (!leased.ok) throw new TypeError('lease failed');
    const view = landEnterpriseStatusView(leased.state);
    const row = view.enrolledAcresByField[0];
    expect(row?.enrolledAcres).toBe(10);
    expect(row?.croppableAcres).toBe(acres);
  });

  test('a conservation easement still removes the enrolled acres', () => {
    const base = buildStartingState(catalog);
    const acres = fieldAcres(base);
    const enrolled = enrollLandEnterprise(
      base,
      FIELD,
      'conservation_easement',
      10,
      base.clock,
    );
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) throw new TypeError('enroll failed');
    const view = landEnterpriseStatusView(enrolled.state);
    const row = view.enrolledAcresByField[0];
    expect(row?.croppableAcres).toBe(acres - 10);
  });
});

async function verifiedSession(seed: string, yearIndex = 2) {
  const program = catalog.ecosystemMarkets?.programs.find(
    (candidate) => candidate.id === 'eco-carbon-cover',
  );
  if (program === undefined) throw new TypeError('missing eco-carbon-cover');
  const record = verifyEcosystemCredits({
    record: ecosystemEnrollmentRecordForSeason({
      id: `ECO-${seed}`,
      program,
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 100,
      yearIndex: 0,
      day: 1,
    }),
    program,
    yearIndex: 0,
    day: 200,
    practiceVerified: true,
  });
  const run = await createRun({ seed });
  // A clawback recovers an already-settled payment; mark the credit settled so
  // the reversal path is exercised on real, paid proceeds.
  const settled = { ...record, settledYearIndex: 0, settledDay: 200 };
  const state: FarmState = {
    ...run.state,
    clock: clockAtTick(yearIndex * 1460),
    // The scenario is advanced to the requested year; keep the active regime valid.
    ...(run.state.climate?.regime === undefined
      ? {}
      : {
          climate: {
            ...run.state.climate,
            regime: {
              ...run.state.climate.regime,
              endsYearIndex: yearIndex,
              endsDay: 365,
            },
          },
        }),
    ecosystemMarkets: { records: [settled] },
  };
  return { record: settled, session: createSession({ ...run, state }) };
}

describe('ecosystem cancellation reporting', () => {
  test('a cancellation with no breach or reversal reports the persisted status', async () => {
    // Hold past the catalog 10-year permanence obligation so no breach applies.
    const { record, session } = await verifiedSession('slice-15-eco-none', 10);
    const result = await invokeTool(session, 'cancel_ecosystem_enrollment', {
      recordId: record.id,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      cancelled: boolean;
      recordStatus: string;
      clawbackCents: number;
    };
    expect(data.cancelled).toBe(false);
    expect(data.recordStatus).toBe('verified');
    expect(data.clawbackCents).toBe(0);
    expect(session.run.state.ecosystemMarkets?.records?.[0]?.status).toBe(
      'verified',
    );
  });

  test('a reversal cancellation reports cancelled and persists it', async () => {
    const { record, session } = await verifiedSession('slice-15-eco-reversal');
    const result = await invokeTool(session, 'cancel_ecosystem_enrollment', {
      recordId: record.id,
      reversalPct: 50,
    });
    expect(result.code).toBe('OK');
    const data = result.data as { cancelled: boolean; clawbackCents: number };
    expect(data.cancelled).toBe(true);
    expect(data.clawbackCents).toBeGreaterThan(0);
    expect(session.run.state.ecosystemMarkets?.records?.[0]?.status).toBe(
      'cancelled',
    );
  });
});

describe('FSA settlement notices', () => {
  test('a duplicate crop-year claim reports already paid instead of staying silent', () => {
    const base = buildStartingState(catalog);
    const yearIndex = base.clock.yearIndex;
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: FSA_PAYMENT_DAY },
      programsState: {
        applications: ['arc_plc:PLC:corn', `fsa_paid:${yearIndex}:corn`],
        funds: {},
      },
    };
    const next = postFsaArcPlc(state, state.clock);
    expect(
      next.notices.some((notice) => notice.code === 'FSA_ALREADY_PAID'),
    ).toBe(true);
  });

  test('an ARC election without a benchmark explains the zero payment', () => {
    const base = buildStartingState(catalog);
    const yearIndex = base.clock.yearIndex;
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, day: FSA_PAYMENT_DAY },
      programsState: {
        applications: [
          'arc_plc:ARC:corn',
          acreageReportKey({ yearIndex, crop: 'corn', filedAcres: 20 }),
          `fsa_acreage_day:${yearIndex}:corn:1`,
          programDocsClosedKey('arc_plc', yearIndex),
        ],
        funds: {},
      },
    };
    const next = postFsaArcPlc(state, state.clock);
    expect(
      next.notices.some((notice) => notice.code === 'FSA_BENCHMARK_MISSING'),
    ).toBe(true);
    expect(next.notices.some((notice) => notice.code === 'FSA_PAYMENT')).toBe(
      false,
    );

    const funded = postFsaArcPlc(
      {
        ...state,
        market: { pricesCents: { corn: 1 } },
        programsState: {
          applications: state.programsState?.applications ?? [],
          funds: { fsa_arc_benchmark_corn: 79_560 },
        },
      },
      state.clock,
    );
    expect(funded.notices.some((notice) => notice.code === 'FSA_PAYMENT')).toBe(
      true,
    );
    expect(
      funded.notices.some((notice) => notice.code === 'FSA_BENCHMARK_MISSING'),
    ).toBe(false);
  });
});

describe('program document closure authority', () => {
  test('a caller cannot self-attest an FSA closure without a filed report', () => {
    const state = buildStartingState(catalog);
    const result = invoke('close_program_documents', state, {
      programId: 'fsa',
      requiredDocuments: ['acreage_report'],
      documents: ['acreage_report'],
    });
    expect(result.code).toBe('MISSING_DOCUMENT');
    const applications = result.state.programsState?.applications ?? [];
    expect(
      applications.some((entry) => entry.startsWith('program_docs_closed:')),
    ).toBe(false);
  });

  test('a known program ignores caller required documents', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      programsState: {
        applications: [
          ...(base.programsState?.applications ?? []),
          acreageReportKey({
            yearIndex: base.clock.yearIndex,
            crop: 'corn',
            filedAcres: 20,
          }),
        ],
        funds: base.programsState?.funds ?? {},
      },
    };
    const result = invoke('close_program_documents', state, {
      programId: 'arc_plc',
      requiredDocuments: ['x'],
      documents: ['acreage_report'],
    });
    expect(result.code).toBe('OK');
    expect((result.data as { required: string[] }).required).toEqual([
      'acreage_report',
    ]);
  });

  test('an FSA closure with a filed report still records the marker', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      programsState: {
        applications: [
          ...(base.programsState?.applications ?? []),
          acreageReportKey({
            yearIndex: base.clock.yearIndex,
            crop: 'corn',
            filedAcres: 20,
          }),
        ],
        funds: base.programsState?.funds ?? {},
      },
    };
    const result = invoke('close_program_documents', state, {
      programId: 'fsa',
      requiredDocuments: ['acreage_report'],
      documents: ['acreage_report'],
    });
    expect(result.code).toBe('OK');
    expect(result.state.programsState?.applications).toContain(
      programDocsClosedKey('fsa', base.clock.yearIndex),
    );
  });
});

describe('proof-of-loss document canonicalisation', () => {
  test('an underscore proof id is not treated as a crop proof by closure', () => {
    const state = buildStartingState(catalog);
    const result = invoke('close_program_documents', state, {
      requiredDocuments: ['proof_of_loss_corn'],
      documents: ['proof_of_loss_corn'],
    });
    // Parity with `proofOfLossCrop`: the underscore form names no crop, so it
    // closes as an ordinary document instead of masquerading as a corn proof.
    expect(result.code).toBe('OK');
    expect(
      result.state.programsState?.applications.some((entry) =>
        entry.endsWith(':custom'),
      ),
    ).toBe(true);
  });

  test('canonical proof ids stay guarded and arbitrary documents need state backing', () => {
    const state = buildStartingState(catalog);
    const canonical = invoke('close_program_documents', state, {
      requiredDocuments: ['proof_of_loss:corn'],
      documents: ['proof_of_loss:corn'],
    });
    expect(canonical.code).toBe('NO_LOSS_RECORD');
    const plain = invoke('close_program_documents', state, {
      requiredDocuments: ['x'],
      documents: ['x'],
    });
    expect(plain.code).toBe('DOCUMENT_UNBACKED');
  });

  test('legacy crop:proof_of_loss ids follow the same event guard', () => {
    const state = buildStartingState(catalog);
    const blocked = invoke('close_program_documents', state, {
      requiredDocuments: ['corn:proof_of_loss'],
      documents: ['corn:proof_of_loss'],
    });
    expect(blocked.code).toBe('NO_LOSS_RECORD');
  });

  test('a recorded field event and filed acreage still allow the crop proof', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      events: [
        {
          id: 'EV-FLOOD',
          eventId: 'flood',
          name: 'Flood',
          day: base.clock.day,
          yearIndex: base.clock.yearIndex,
          phase: base.clock.phase,
          startTick: base.clock.ticks,
          expiresAtTick: base.clock.ticks + 40,
          severity: 'high',
          affectedSystems: ['fields'],
        },
      ],
      programsState: {
        applications: [
          ...(base.programsState?.applications ?? []),
          acreageReportKey({
            yearIndex: base.clock.yearIndex,
            crop: 'corn',
            filedAcres: 40,
          }),
        ],
        funds: base.programsState?.funds ?? {},
      },
    };
    const accepted = invoke('close_program_documents', state, {
      requiredDocuments: ['proof_of_loss:corn'],
      documents: ['proof_of_loss:corn'],
    });
    expect(accepted.code).toBe('OK');
  });
});
