/** Agent-readiness v6 regression coverage for the pure tenant farmer (PTF-01..PTF-11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  clockAtTick,
  type SimClock,
} from '../../../src/farmbench/engine/clock.ts';
import { farmAcreageForAid } from '../../../src/farmbench/engine/disaster-aid.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import type { FinanceNightContext } from '../../../src/farmbench/engine/finance/night-context.ts';
import { leaseRentNight } from '../../../src/farmbench/engine/finance/obligations-night.ts';
import {
  applyPendingLeaseRenewals,
  createLeaseAgreement,
  renewLeasesOnNoticeDay,
} from '../../../src/farmbench/engine/lease-engine.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { fieldDecisionProjection } from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#pure-tenant-farmer-v6]]
const catalog = await loadCatalogBundle();

function clockAt(yearIndex: number, day: number): SimClock {
  return clockAtTick(yearIndex * 1460 + (day - 1) * 4);
}

async function sessionAtDay(seed: string, day: number): Promise<ToolSession> {
  const run = await createRun({ seed });
  return createSession({
    ...run,
    state: { ...run.state, clock: clockAtTick((day - 1) * 4) },
  });
}

function nightContext(state: FarmState): FinanceNightContext {
  return {
    clock: state.clock,
    seed: 'pure-tenant-v6',
    inspectionProbability: 0,
  };
}

function schemaProperties(name: string): readonly string[] {
  const schema = exportToolSchemas().find((entry) => entry.name === name);
  const properties =
    (schema?.inputSchema as { properties?: Record<string, unknown> })
      ?.properties ?? {};
  return Object.keys(properties);
}

describe('PTF-01 a terminated lease releases possession', () => {
  test('terminate_lease retires the leased parcel and field and leaves the state valid', async () => {
    const session = await sessionAtDay('ptf01', 2);
    const created = await invokeTool(session, 'create_lease', {
      parcelId: 'hill_quarter_160',
    });
    expect(created.code).toBe('OK');
    const leaseId = created.data.leaseId as string;
    const fieldId = created.data.fieldId as string;
    expect(session.run.state.fields.some((field) => field.id === fieldId)).toBe(
      true,
    );

    expect(
      (await invokeTool(session, 'give_lease_notice', { leaseId })).code,
    ).toBe('OK');
    const terminated = await invokeTool(session, 'terminate_lease', {
      leaseId,
    });
    expect(terminated.code).toBe('OK');
    const state = session.run.state;
    expect(state.fields.some((field) => field.id === fieldId)).toBe(false);
    expect(
      state.land.parcels.some(
        (parcel) => parcel.parcelId === 'hill_quarter_160',
      ),
    ).toBe(false);
    expect(
      state.leases?.agreements.find((entry) => entry.leaseId === leaseId)
        ?.terminated,
    ).toBe(true);
    // The retired acreage carries no rent obligation and no illegal state.
    const rentNight = leaseRentNight(state, nightContext(state));
    expect(accountBalanceCents(rentNight.ledger, 'rent')).toBe(
      accountBalanceCents(state.ledger, 'rent'),
    );
    assertStateInvariants(state);
  });
});

describe('PTF-02 a mid-season lease still pays its first installment', () => {
  test('create_lease on day 2 backfills the day-1 installment exactly once', async () => {
    const session = await sessionAtDay('ptf02', 2);
    const created = await invokeTool(session, 'create_lease', {
      parcelId: 'hill_quarter_160',
    });
    expect(created.code).toBe('OK');
    const lease = session.run.state.leases?.agreements.find(
      (entry) => entry.leaseId === created.data.leaseId,
    );
    if (lease === undefined) throw new Error('missing created lease');
    expect(lease.createdDay).toBe(2);
    const [first, second] = lease.installments;
    const chargedForLease = (state: FarmState): number =>
      state.ledger.postings
        .filter((posting) => posting.memo.includes(lease.leaseId))
        .flatMap((posting) => posting.entries)
        .filter(
          (entry) => entry.accountId === 'rent' && entry.direction === 'debit',
        )
        .reduce((total, entry) => total + entry.amountCents, 0);

    const firstNight = leaseRentNight(
      session.run.state,
      nightContext(session.run.state),
    );
    expect(chargedForLease(firstNight)).toBe(first);
    const replay = leaseRentNight(firstNight, nightContext(firstNight));
    expect(chargedForLease(replay)).toBe(first);

    const day215: FarmState = { ...replay, clock: clockAt(0, 215) };
    const secondNight = leaseRentNight(day215, nightContext(day215));
    expect(chargedForLease(secondNight)).toBe(first + second);
  });
});

describe('PTF-03 decide_rent_renegotiation is reachable', () => {
  test('request then decide with requestId and decision applies the quoted rent', async () => {
    const session = await sessionAtDay('ptf03', 100);
    const requested = await invokeTool(session, 'request_rent_renegotiation', {
      leaseId: 'home_place_40',
    });
    expect(requested.code).toBe('OK');
    const requestId = (requested.data.request as { id: string }).id;

    const decided = await invokeTool(session, 'decide_rent_renegotiation', {
      requestId,
      decision: 'accept',
    });
    expect(decided.code).toBe('OK');
    expect(decided.data.status).toBe('accepted');
    const offer = decided.data.offer as { fairAnnualRentCents: number };
    const after = session.run.state.leases?.agreements[0];
    expect(after?.annualRentCents).toBe(offer.fairAnnualRentCents);
    expect(after?.installments).toEqual([
      Math.floor((after?.annualRentCents ?? 0) / 2),
      Math.ceil((after?.annualRentCents ?? 0) / 2),
    ]);

    const again = await invokeTool(session, 'decide_rent_renegotiation', {
      requestId,
      decision: 'accept',
    });
    expect(again.code).not.toBe('OK');
    const unknown = await invokeTool(session, 'decide_rent_renegotiation', {
      requestId: 'RENEG-DOES-NOT-EXIST',
      decision: 'accept',
    });
    expect(unknown.code).not.toBe('OK');
  });
});

describe('PTF-04/PTF-05/PTF-09 provider schemas expose the lease arguments', () => {
  test('create_lease exposes structure and lease_pasture exposes the bound field', () => {
    const createKeys = schemaProperties('create_lease');
    expect(createKeys).toContain('structure');
    expect(createKeys).toContain('landlord_id');
    const pastureKeys = schemaProperties('lease_pasture');
    expect(pastureKeys).toContain('fieldId');
    expect(pastureKeys).toContain('parcelId');
    const decideKeys = schemaProperties('decide_rent_renegotiation');
    expect(decideKeys).toContain('requestId');
    expect(decideKeys).toContain('decision');
  });

  test('the boundary validator accepts the documented lease arguments and rejects unknown ones', () => {
    const accepted: readonly [string, Record<string, unknown>][] = [
      [
        'create_lease',
        { parcelId: 'hill_quarter_160', structure: 'flex', landlordId: 'l' },
      ],
      [
        'lease_pasture',
        {
          fieldId: 'F-001',
          parcelId: 'F-001',
          acres: 10,
          rateCentsPerAcre: 1000,
        },
      ],
      ['decide_rent_renegotiation', { requestId: 'r', decision: 'accept' }],
      ['request_rent_renegotiation', { leaseId: 'home_place_40' }],
      ['terminate_lease', { leaseId: 'home_place_40' }],
      ['give_lease_notice', { leaseId: 'home_place_40' }],
    ];
    for (const [name, args] of accepted) {
      const tool = findTool(name);
      if (tool === undefined) throw new Error(`missing tool ${name}`);
      expect(validateToolArgs(tool, args).ok).toBe(true);
    }
    const createLease = findTool('create_lease');
    if (createLease === undefined) throw new Error('missing create_lease');
    expect(
      validateToolArgs(createLease, { parcelId: 'x', bogusKey: 1 }).ok,
    ).toBe(false);
  });

  test('create_lease honours a crop-share structure end to end', async () => {
    const session = await sessionAtDay('ptf04', 2);
    const created = await invokeTool(session, 'create_lease', {
      parcelId: 'hill_quarter_160',
      structure: 'crop_share',
    });
    expect(created.code).toBe('OK');
    expect(created.data.structure).toBe('crop_share');
    const invalid = await invokeTool(session, 'create_lease', {
      parcelId: 'dads_place_240',
      structure: 'bogus',
    });
    expect(invalid.code).toBe('VALIDATION_ERROR');
  });
});

describe('PTF-06 a day-185 renewal defers the new rent to the next term', () => {
  test('day 215 bills the signed installment and the new rent starts next day 1', () => {
    const base = buildStartingState(catalog);
    const noticeState: FarmState = {
      ...base,
      clock: clockAt(0, 185),
    };
    const renewed = renewLeasesOnNoticeDay(noticeState, noticeState.clock);
    const renewedLease = renewed.leases?.agreements[0];
    expect(renewedLease?.annualRentCents).toBe(108_000);
    expect(renewedLease?.installments).toEqual([54_000, 54_000]);
    expect(renewedLease?.pendingRenewalAnnualRentCents).toBeGreaterThan(
      108_000,
    );

    const day215: FarmState = { ...renewed, clock: clockAt(0, 215) };
    const before = accountBalanceCents(day215.ledger, 'rent');
    const settledDay215 = leaseRentNight(day215, nightContext(day215));
    expect(accountBalanceCents(settledDay215.ledger, 'rent') - before).toBe(
      54_000,
    );

    const nextDay1: FarmState = { ...settledDay215, clock: clockAt(1, 1) };
    const rolled = applyPendingLeaseRenewals(nextDay1, nextDay1.clock);
    const nextTermLease = rolled.leases?.agreements[0];
    expect(nextTermLease?.annualRentCents).toBe(
      renewedLease?.pendingRenewalAnnualRentCents,
    );
    expect(nextTermLease?.pendingRenewalAnnualRentCents).toBeUndefined();
    expect(nextTermLease?.installments).toEqual([
      Math.floor((nextTermLease?.annualRentCents ?? 0) / 2),
      Math.ceil((nextTermLease?.annualRentCents ?? 0) / 2),
    ]);
  });
});

describe('PTF-07 pasture acres are not double-counted in the aid cap', () => {
  test('a grazing field contributes its acreage once and a subset never inflates it', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const grazing: FarmState = {
      ...base,
      fields: [{ ...field, id: 'F-GRAZE', acres: 40, pastureAcres: 40 }],
    };
    expect(farmAcreageForAid(grazing)).toBe(40);
    const mixed: FarmState = {
      ...base,
      fields: [{ ...field, acres: 40, pastureAcres: 10 }],
    };
    expect(farmAcreageForAid(mixed)).toBe(40);
    const fiveFields: FarmState = {
      ...base,
      fields: [
        { ...field, id: 'F-A', acres: 40, pastureAcres: 40 },
        { ...field, id: 'F-B', acres: 20 },
      ],
    };
    expect(farmAcreageForAid(fiveFields)).toBe(60);
  });
});

describe('PTF-08 a leased field carries its parcel features', () => {
  test('leasing an irrigated parcel exposes the pivot water service on the field', async () => {
    const session = await sessionAtDay('ptf08', 2);
    const created = await invokeTool(session, 'create_lease', {
      parcelId: 'irrigated_120',
    });
    expect(created.code).toBe('OK');
    const field = session.run.state.fields.find(
      (candidate) => candidate.id === created.data.fieldId,
    );
    if (field === undefined) throw new Error('missing materialized field');
    expect(field.parcelFeatures).toEqual(['irrigation_pivot']);
    const projection = fieldDecisionProjection(field, session.run.state);
    expect(projection.waterService.sourceId).not.toBe('none');
    expect(projection.waterService.annualLimitMl).toBeGreaterThan(0);
    expect(projection.waterService.nextRejectionCode).not.toBe(
      'NO_WATER_RIGHT',
    );
  });
});

describe('PTF-10 cash-rent leases need a positive rent', () => {
  test('a zero-rent fixed lease is refused but a crop-share agreement may record none', () => {
    expect(() =>
      createLeaseAgreement({
        leaseId: 'LEASE-FREE',
        acres: 40,
        annualRentCentsPerAcre: 0,
      }),
    ).toThrow();
    const share = createLeaseAgreement({
      leaseId: 'LEASE-SHARE-FREE',
      acres: 40,
      annualRentCentsPerAcre: 0,
      structure: 'crop_share',
    });
    expect(share.annualRentCents).toBe(0);
  });
});

describe('PTF-11 the lease readout reconciles per-acre rent', () => {
  test('opening lease exposes an effective per-acre rate and the catalog discount', async () => {
    const session = await sessionAtDay('ptf11', 1);
    const status = await invokeTool(session, 'get_lease_status', {});
    expect(status.code).toBe('OK');
    const leases = status.data.leases as readonly Record<string, unknown>[];
    const lease = leases[0];
    if (lease === undefined) throw new Error('missing opening lease');
    expect(lease['annualRentCents']).toBe(
      (lease['annualRentCentsPerAcre'] as number) * (lease['acres'] as number),
    );
    expect(lease['catalogAnnualRentCentsPerAcre']).toBe(22_500);
    expect(lease['rentDiscountFactor'] as number).toBeCloseTo(0.12, 5);
  });
});
