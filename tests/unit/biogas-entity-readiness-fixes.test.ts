/** Biogas digester entity-readiness fixes (F-BG-01..07) regression coverage. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import {
  DIGESTATE_KG_PER_HEAD_PER_SEASON,
  DIGESTATE_PRODUCT_ID,
  DIGESTER_ANNUAL_REVENUE_CENTS,
  ENERGY_SETTLEMENT_DAYS,
} from '../../src/farmbench/engine/diversified-enterprises.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const seed = 'biogas-entity-readiness-fixes';
const baseRun = await createRun({ seed });

function sessionAt(yearIndex: number, day: number) {
  const ticks = (yearIndex * 365 + (day - 1)) * 4;
  return createSession({
    ...baseRun,
    state: {
      ...baseRun.state,
      clock: clockAtTick(ticks),
    },
  });
}

/** Builds a qualifying herd with ample feedstock and returns the session. */
async function qualifyingSession(day: number) {
  const session = sessionAt(0, day);
  const bought = await invokeTool(session, 'buy_livestock', {
    species: 'sheep',
    head: 40,
  });
  if (bought.code !== 'OK') {
    throw new Error(`sheep purchase failed: ${bought.code}`);
  }
  session.run.state = {
    ...session.run.state,
    livestock: session.run.state.livestock.map((herd) => ({
      ...herd,
      manureKg: 100_000,
    })),
  };
  return session;
}

async function settledSession() {
  const session = await qualifyingSession(ENERGY_SETTLEMENT_DAYS);
  expect((await invokeTool(session, 'build_digester', {})).code).toBe('OK');
  expect((await invokeTool(session, 'settle_biogas_revenue', {})).code).toBe(
    'OK',
  );
  return session;
}

function moveTo(
  session: Awaited<ReturnType<typeof settledSession>>,
  year: number,
  day: number,
) {
  session.run.state = {
    ...session.run.state,
    clock: clockAtTick((year * 365 + (day - 1)) * 4),
  };
}

interface StatusView {
  digesterStatus?: {
    enablingTool?: string | null;
    settlementDueDay?: number;
    digestateLots?: { lotId: string; quantityKg: number }[];
  };
}

interface ObservationView {
  diversified?: {
    digesterStatus?: {
      enablingTool?: string | null;
      digestateLots?: { lotId: string; quantityKg: number }[];
    };
  };
  alerts?: { id: string; enablingTool?: string }[];
}

describe('biogas entity readiness fixes', () => {
  test('F-BG-04: enablingTool is build_digester once the 100-head gate is met', async () => {
    const short = sessionAt(0, 1);
    const shortStatus = await invokeTool(short, 'get_enterprise_status', {});
    expect((shortStatus.data as StatusView).digesterStatus?.enablingTool).toBe(
      'buy_livestock',
    );

    const ready = sessionAt(0, 1);
    ready.run.state = {
      ...ready.run.state,
      livestock: ready.run.state.livestock.map((herd) => ({
        ...herd,
        head: 150,
      })),
    };
    const readyStatus = await invokeTool(ready, 'get_enterprise_status', {});
    expect((readyStatus.data as StatusView).digesterStatus?.enablingTool).toBe(
      'build_digester',
    );
  });

  test('F-BG-02: digestate runs the shared setback gate and records a violation', async () => {
    const session = await settledSession();
    moveTo(session, 1, 100);
    // A field inside the 30 m water setback triggers the same half-dose check.
    session.run.state = {
      ...session.run.state,
      fields: session.run.state.fields.map((field) => ({
        ...field,
        distanceToWaterM: 5,
      })),
    };
    const applied = await invokeTool(session, 'apply_digestate', {
      fieldId: 'F-001',
    });
    expect(applied.code).toBe('OK');
    const data = applied.data as Record<string, unknown>;
    expect(data['setbackBreach']).toBe(true);
    expect(Number(data['efficacyFactor'])).toBe(0.5);
    const violations =
      session.run.state.extendedSystems?.compliance?.violations ?? [];
    expect(
      violations.some((violation) => violation.kind === 'manure_runoff'),
    ).toBe(true);
  });

  test('F-BG-02: outside the winter window and setbacks applies full nitrogen and no violation', async () => {
    const session = await settledSession();
    moveTo(session, 1, 100);
    const before =
      session.run.state.extendedSystems?.compliance?.violations?.length ?? 0;
    const applied = await invokeTool(session, 'apply_digestate', {
      fieldId: 'F-001',
    });
    expect(applied.code).toBe('OK');
    const data = applied.data as Record<string, unknown>;
    expect(data['winterProhibited']).toBe(false);
    expect(data['setbackBreach']).toBe(false);
    expect(Number(data['efficacyFactor'])).toBe(1);
    expect(Number(data['nitrogenKgHa'])).toBeGreaterThan(10);
    const after =
      session.run.state.extendedSystems?.compliance?.violations?.length ?? 0;
    expect(after).toBe(before);
  });

  test('F-BG-02: a caller-supplied exemption flag cannot open the winter gate', async () => {
    const session = await settledSession();
    // Day 365 is inside the winter spreading window.
    const applied = await invokeTool(session, 'apply_digestate', {
      fieldId: 'F-001',
      emergencyDnrVariance: true,
      waterClass: 'high_quality',
    });
    // Either the unknown args are rejected or ignored; neither opens the gate.
    if (applied.code === 'OK') {
      const data = applied.data as Record<string, unknown>;
      expect(data['winterProhibited']).toBe(true);
      expect(Number(data['efficacyFactor'])).toBe(0.5);
    } else {
      expect(applied.code).toBe('VALIDATION_ERROR');
    }
  });

  test('F-BG-03: observation surfaces apply_digestate as the next enabling tool', async () => {
    const session = await settledSession();
    const status = await invokeTool(session, 'get_enterprise_status', {});
    const digesterStatus = (status.data as StatusView).digesterStatus;
    expect(digesterStatus?.enablingTool).toBe('apply_digestate');
    expect((digesterStatus?.digestateLots ?? []).length).toBeGreaterThan(0);

    const obs = await invokeTool(session, 'get_observation', {});
    const obsView = obs.data as ObservationView;
    expect(obsView.diversified?.digesterStatus?.enablingTool).toBe(
      'apply_digestate',
    );
    const alert = (obsView.alerts ?? []).find(
      (row) => row.id === 'digester:digestate:apply',
    );
    expect(alert?.enablingTool).toBe('apply_digestate');
  });

  test('F-BG-05: settlementDueDay matches the enforced due day', async () => {
    const session = await qualifyingSession(1);
    await invokeTool(session, 'build_digester', {});
    const status = await invokeTool(session, 'get_enterprise_status', {});
    expect((status.data as StatusView).digesterStatus?.settlementDueDay).toBe(
      ENERGY_SETTLEMENT_DAYS,
    );
    const refused = await invokeTool(session, 'settle_biogas_revenue', {});
    expect(refused.code).toBe('NOT_DUE');
  });

  test('F-BG-06: empty apply_digestate is a VALIDATION_ERROR naming field_id', async () => {
    const session = await settledSession();
    const empty = await invokeTool(session, 'apply_digestate', {});
    expect(empty.code).toBe('VALIDATION_ERROR');
    const issues =
      ((empty.data as Record<string, unknown>)['issues'] as
        | { message?: string }[]
        | undefined) ?? [];
    expect(
      issues.some((issue) => issue.message?.includes('field_id') === true),
    ).toBe(true);
  });

  test('F-BG-06: settle_biogas_revenue echoes ignored caller amounts', async () => {
    const session = await qualifyingSession(ENERGY_SETTLEMENT_DAYS);
    await invokeTool(session, 'build_digester', {});
    const settled = await invokeTool(session, 'settle_biogas_revenue', {
      amountCents: 99_999_999,
    });
    expect(settled.code).toBe('OK');
    const data = settled.data as Record<string, unknown>;
    expect(data['revenueCents']).toBe(DIGESTER_ANNUAL_REVENUE_CENTS);
    expect(data['ignoredArgs']).toEqual(['amountCents']);
  });

  test('F-BG-07: retiring a digester writes off stranded digestate', async () => {
    const session = await settledSession();
    const head = session.run.state.livestock.reduce(
      (total, herd) => total + herd.head,
      0,
    );
    const expectedKg = head * DIGESTATE_KG_PER_HEAD_PER_SEASON;
    const retired = await invokeTool(session, 'retire_enterprise', {
      target: 'digester',
    });
    expect(retired.code).toBe('OK');
    expect(
      (retired.data as Record<string, unknown>)['strandedDigestateKg'],
    ).toBe(expectedKg);
    const remaining = session.run.state.inventory.filter(
      (lot) => lot.productId === DIGESTATE_PRODUCT_ID && lot.quantity > 0,
    );
    expect(remaining).toEqual([]);
  });
});
