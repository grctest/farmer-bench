import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun, createSession } from '../src/benchmark.ts';
import type {
  CertificationApplicationView,
  EcosystemDeskView,
  SalesCredentialsView,
  SessionView,
} from '../src/protocol.ts';
import { buildTurnContext } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#backlog-r20-agent2]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-r20-agent2',
    runRef,
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'local',
    seedVisible: false,
    day: 1,
    yearIndex: 0,
    horizonDays: 365,
    phase: 'morning',
    roundsLeft: 4,
    cashCents: 0,
    debtCents: 0,
    autonomyLabel: 'human',
    practice: false,
    resumable: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

async function contextFor(seed: string) {
  const run = await createRun({ seed });
  const session = createSession(run);
  return buildTurnContext({
    session,
    sessionView: sessionView('run-ref'),
    turnId: 'turn-1',
    round: 0,
    phase: 'morning',
  });
}

describe('round-20 typed community standing slice', () => {
  test('publishes typed aggregate standing and intake meter', async () => {
    const context = await contextFor('r20-community-standing');
    const standing = context.desks?.community?.standing;
    expect(standing).toBeDefined();
    expect(typeof standing?.averageStanding).toBe('number');
    expect(typeof standing?.band).toBe('string');
    expect(Array.isArray(standing?.complaintChain)).toBe(true);
    expect(typeof standing?.neighbourCount).toBe('number');
    expect(typeof standing?.donationCount).toBe('number');
    expect(standing?.donationRules).toBeDefined();
    expect(Array.isArray(standing?.donationRules?.kinds)).toBe(true);
    expect(typeof standing?.donationRules?.townMaxDistanceKm).toBe('number');
    expect(Array.isArray(standing?.standingLedger)).toBe(true);
    expect(Array.isArray(standing?.equipmentLoans)).toBe(true);
    expect('intakeRemainingUnits' in (standing ?? {})).toBe(true);
    expect('intake' in (standing ?? {})).toBe(true);
  });

  test('standing ledger rows match the declared shape', async () => {
    const context = await contextFor('r20-community-ledger');
    const standing = context.desks?.community?.standing;
    for (const row of standing?.standingLedger ?? []) {
      expect(typeof row.id).toBe('string');
      expect(typeof row.name).toBe('string');
      expect(typeof row.kind).toBe('string');
      expect(typeof row.standing).toBe('number');
      expect(typeof row.pricedStanding).toBe('number');
      expect(typeof row.donatedPoints).toBe('number');
      expect(typeof row.band).toBe('string');
      expect(typeof row.complaints).toBe('number');
      expect(typeof row.distanceKm).toBe('number');
    }
  });
});

describe('round-20 typed sales credentials and ecosystem slices', () => {
  test('declares the credentials slice members on the wire', async () => {
    expectTypeOf<SalesCredentialsView['certifications']>().toEqualTypeOf<
      readonly CertificationApplicationView[]
    >();
    expectTypeOf<NonNullable<SalesCredentialsView['honeyGrade']>>().toMatchTypeOf<{
      readonly grade: string;
      readonly moisturePct: number;
      readonly priceMultiplier: number;
      readonly issues: readonly string[];
    }>();
    const context = await contextFor('r20-sales-credentials');
    const credentials = context.desks?.sales?.credentials;
    // A fresh seed has no certification application or apiary yet; when the
    // engine publishes the slice it must carry every declared member.
    if (credentials === undefined) return;
    expect(Array.isArray(credentials.certifications)).toBe(true);
    expect(Array.isArray(credentials.identityPreserved)).toBe(true);
    expect(typeof credentials.honeySaleBlocked).toBe('boolean');
    expect(typeof credentials.honeyBuyerPremiumPct).toBe('number');
    expect(Array.isArray(credentials.honeyGrades)).toBe(true);
    for (const application of credentials.certifications) {
      expect(typeof application.id).toBe('string');
      expect(typeof application.certificationId).toBe('string');
      expect(typeof application.status).toBe('string');
      expect(typeof application.recordCount).toBe('number');
      expect(typeof application.recordsComplete).toBe('boolean');
      expect(Array.isArray(application.cropIds)).toBe(true);
    }
  });

  test('declares the ecosystem slice as a typed record list', async () => {
    expectTypeOf<EcosystemDeskView['verifiedCredits']>().toEqualTypeOf<number>();
    const context = await contextFor('r20-sales-ecosystem');
    const ecosystem = context.desks?.sales?.ecosystem;
    if (ecosystem === undefined) return;
    expect(Array.isArray(ecosystem.records)).toBe(true);
    expect(typeof ecosystem.verifiedCredits).toBe('number');
    for (const record of ecosystem.records) {
      expect(typeof record.id).toBe('string');
      expect(typeof record.programId).toBe('string');
      expect(typeof record.status).toBe('string');
      expect(typeof record.settlementQuoteCents).toBe('number');
      expect(typeof record.evidenceLogged).toBe('number');
      expect(typeof record.terms.practice).toBe('string');
    }
  });
});
