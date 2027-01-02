/** V3 owned-file regressions for leases, land enterprises, automation and crew. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { uniform } from '../../../src/farmbench/core/rng.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import {
  createEventSystem,
  GRID_OUTAGE_ANNUAL_PROBABILITY,
} from '../../../src/farmbench/engine/events.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  advanceLandEnterpriseNight,
  enrollLandEnterprise,
  honourLandEnterpriseDuty,
  publishedLandEnterpriseBands,
} from '../../../src/farmbench/engine/land-enterprises.ts';
import {
  createLeaseAgreement,
  leaseAuctionReserveCentsPerAcre,
  renewLeasesOnNoticeDay,
  settleDueCropShare,
} from '../../../src/farmbench/engine/lease-engine.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  rollWorkerReliabilityNight,
  specialtySkillFactor,
} from '../../../src/farmbench/engine/task-assignments.ts';
import { delegationQuality } from '../../../src/farmbench/engine/worker-performance.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#v3-owned-fixes]]
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function rentDebits(state: FarmState): number {
  return (
    state.ledger.accounts.find((account) => account.accountId === 'rent')
      ?.debitsCents ?? 0
  );
}

describe('v3 lease settlement fixes', () => {
  test('trigger-flex arguments are schema-valid and the bonus settles at night', async () => {
    const session = createSession(await createRun({ seed: 'v3-flex-trigger' }));
    const created = await invokeTool(session, 'create_lease', {
      leaseId: 'FLX',
      parcelId: 'hill_quarter_160',
      annualRentCentsPerAcre: 1000,
      structure: 'flex',
    });
    expect(created.ok).toBe(true);
    const scheduled = await invokeTool(session, 'settle_crop_share', {
      leaseId: 'FLX',
      revenueCents: 300000,
      triggerCents: 200000,
      bonusSharePct: 50,
    });
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) throw new TypeError('trigger-flex call rejected');
    const data = scheduled.data as { landlordCents: number };
    const agreement = session.run.state.leases?.agreements.find(
      (candidate) => candidate.leaseId === 'FLX',
    );
    // create_lease charges the same soil/cycle reserve the rent auction gates
    // on, so a C-class hill quarter is no longer flattened to the band floor.
    expect(agreement?.annualRentCents ?? 0).toBe(
      leaseAuctionReserveCentsPerAcre({
        purchasePriceCentsPerAcre: 340_000,
        soilClass: 'C',
        commodityCycleIndex: 1,
      }) * 160,
    );
    expect(data.landlordCents).toBe(agreement?.annualRentCents ?? 0);
    const state = session.run.state;
    const before = rentDebits(state);
    const settled = settleDueCropShare(state, state.clock);
    expect(rentDebits(settled) - before).toBe(data.landlordCents);
    expect(
      settled.notices.some((notice) => notice.code === 'CROP_SHARE_SETTLED'),
    ).toBe(true);
  });

  test('a share cannot be scheduled against a fixed lease', async () => {
    const session = createSession(await createRun({ seed: 'v3-fixed-share' }));
    const scheduled = await invokeTool(session, 'settle_crop_share', {
      leaseId: 'home_place_40',
      bushels: 100,
      priceCentsPerUnit: 500,
    });
    expect(scheduled.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.scheduled).toHaveLength(0);
  });

  test('an AUM grazing lease materialises a grazable field and parcel', async () => {
    const session = createSession(
      await createRun({ seed: 'v3-grazing-asset' }),
    );
    const fieldsBefore = session.run.state.fields.length;
    const leased = await invokeTool(session, 'lease_pasture', {
      animalUnitMonths: 100,
      rateCentsPerAum: 5000,
    });
    expect(leased.ok).toBe(true);
    if (!leased.ok) throw new TypeError('grazing lease rejected');
    const state = session.run.state;
    const data = leased.data as { pastureFieldId: string; leaseId: string };
    const field = state.fields.find(
      (entry) => entry.id === data.pastureFieldId,
    );
    expect(state.fields.length).toBe(fieldsBefore + 1);
    // One AUM carries the beef species sustainable-stocking footprint
    // (1 / 2 AU/ha x 2.471 acres/ha = 1.2355 acres), rounded up to whole
    // field acres (100 AUM -> 124 acres).
    expect(field?.pastureAcres).toBe(124);
    expect(field?.forageKgHa).toBeGreaterThan(0);
    const agreement = state.leases?.agreements.find(
      (entry) => entry.leaseId === data.leaseId,
    );
    expect(agreement?.basis).toBe('per_aum');
    expect(agreement?.animalUnitMonths).toBe(100);
    expect(agreement?.parcelId).toBeDefined();
  });

  test('renewal notice stays inside the crop year', () => {
    const state = base();
    const withLease: FarmState = {
      ...state,
      leases: {
        agreements: [
          createLeaseAgreement({
            leaseId: 'RENEW',
            acres: 40,
            annualRentCentsPerAcre: 1000,
            parcelId: 'home_place_40',
          }),
        ],
      },
    };
    const renewed = renewLeasesOnNoticeDay(withLease, {
      ...withLease.clock,
      day: 185,
    });
    const agreement = renewed.leases?.agreements[0];
    expect(agreement?.noticeDay).toBe(185);
    expect(agreement?.renewalDay).toBe(185);
    expect(agreement?.noticeYearIndex).toBe(1);
  });
});

describe('v3 conservation and event night fixes', () => {
  test('published bands expose the clawback share', () => {
    const bands = publishedLandEnterpriseBands();
    expect(bands.map((band) => band.id)).toContain('conservation_easement');
    expect(bands[0]?.earlyExitClawbackShare).toBe(0.2);
  });

  test('an unhonoured duty is clawed back once at night', () => {
    const enrolled = enrollLandEnterprise(
      base(),
      'F-001',
      'conservation_easement',
      10,
      base().clock,
    );
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) throw new TypeError('enroll failed');
    const before = enrolled.state.finance.cashCents;
    const clock = {
      ...enrolled.state.clock,
      day: 121,
      phase: 'night' as const,
    };
    const breached = advanceLandEnterpriseNight(enrolled.state, clock);
    expect(breached.finance.cashCents).toBeLessThan(before);
    expect(
      breached.extendedSystems?.landEnterprises?.enrollments[0]?.duties[0]
        ?.breached,
    ).toBe(true);
    expect(advanceLandEnterpriseNight(breached, clock).finance.cashCents).toBe(
      breached.finance.cashCents,
    );
  });

  test('an honoured duty avoids the clawback', () => {
    const enrolled = enrollLandEnterprise(
      base(),
      'F-001',
      'conservation_easement',
      10,
      base().clock,
    );
    expect(enrolled.ok).toBe(true);
    if (!enrolled.ok) throw new TypeError('enroll failed');
    const id = enrolled.data.enrollment.id;
    const honoured = honourLandEnterpriseDuty(
      enrolled.state,
      id,
      'Easement Stewardship',
      { ...enrolled.state.clock, day: 119 },
    );
    expect(honoured.ok).toBe(true);
    if (!honoured.ok) throw new TypeError('honour failed');
    const night = advanceLandEnterpriseNight(honoured.state, {
      ...honoured.state.clock,
      day: 121,
      phase: 'night',
    });
    expect(night.finance.cashCents).toBe(honoured.state.finance.cashCents);
  });

  test('a catalogued theft posts one event but no duplicate event loss', () => {
    const state = base();
    const seed = 'v3-theft-once';
    const theftDay =
      1 + Math.floor(uniform(seed, 'events', 0, 'theft-day', 0) * 365);
    const system = createEventSystem({
      events: [
        {
          id: 'theft',
          name: 'Fuel and supply theft',
          annual_probability: 1,
          duration_ticks: 1,
          severity: 'low',
          affected_systems: ['finance'],
        },
      ],
    } as never);
    const next = system.run(state, {
      completedClock: { ...state.clock, day: theftDay, phase: 'night' },
      seed,
    });
    expect(
      next.events.filter((event) => event.eventId === 'theft'),
    ).toHaveLength(1);
    expect(next.ledger.postings.length).toBe(state.ledger.postings.length);
  });

  test('an exogenous grid outage is reported on a seeded night', () => {
    let seed = 'v3-outage-0';
    for (let index = 0; index < 40; index += 1) {
      const candidate = `v3-outage-${index}`;
      if (
        uniform(candidate, 'events', 0, 'grid-outage-roll', 0) <
        GRID_OUTAGE_ANNUAL_PROBABILITY
      ) {
        seed = candidate;
        break;
      }
    }
    const day =
      1 + Math.floor(uniform(seed, 'events', 0, 'grid-outage-day', 0) * 365);
    const state = base();
    const system = createEventSystem(catalog.events);
    const next = system.run(state, {
      completedClock: { ...state.clock, day, phase: 'night' },
      seed,
    });
    expect(next.extendedSystems?.power?.gridUp).toBe(false);
    expect(
      next.notices.some((notice) => notice.code === 'GRID_OUTAGE_REPORTED'),
    ).toBe(true);
  });
});

describe('v3 automation and crew fixes', () => {
  test('a stale irrigation proposal is cancelled and power gates the timer', () => {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const dry: FarmState = {
      ...state,
      fields: state.fields.map((entry) =>
        entry.id === field.id
          ? {
              ...entry,
              soil: {
                ...entry.soil,
                waterMm: entry.soil.wiltingPointMm,
              },
            }
          : entry,
      ),
      automation: {
        rules: [
          {
            id: 'TIMER',
            kind: 'irrigation_timer',
            enabled: true,
            fieldId: field.id,
            createdYearIndex: state.clock.yearIndex,
            createdDay: state.clock.day,
            triggerPct: 40,
            amount: 6,
          },
        ],
      },
      workOrders: [
        createWorkOrder({
          id: 'WO-STALE',
          operation: 'irrigate_run',
          fieldId: field.id,
          acres: field.acres,
          plan: {
            implementWidthM: 6,
            speedKmh: 6,
            baseEfficiency: 0.8,
            fieldAreaM2: 1000,
            passes: 1,
            distanceKm: 1,
            hours: 1,
          } as never,
          createdTick: 0,
          dueDay: null,
          effectData: { kind: 'irrigate_field', mm: 6 },
        }),
      ],
      clock: { ...state.clock, ticks: 120, phase: 'night' },
    };
    const first = runNightAutomations(dry, dry.clock);
    expect(
      first.state.workOrders.find((order) => order.id === 'WO-STALE')?.status,
    ).toBe('cancelled');
    expect(
      first.state.workOrders.some((order) => order.id.startsWith('WO-AUTO-')),
    ).toBe(true);
    const unpowered: FarmState = {
      ...dry,
      workOrders: [],
      extendedSystems: {
        ...dry.extendedSystems,
        power: {
          gridUp: false,
          generatorKw: 0,
          generatorFuelL: 0,
          autoTransfer: true,
          outageDaysRemaining: 3,
        },
      },
    };
    const second = runNightAutomations(unpowered, unpowered.clock);
    expect(second.state.workOrders).toHaveLength(0);
    expect(
      second.state.notices.some(
        (notice) => notice.code === 'IRRIGATION_POWER_UNAVAILABLE',
      ),
    ).toBe(true);
  });

  test('attendance rolls into reliability and specialty changes work quality', () => {
    const state: FarmState = {
      ...base(),
      workerSeams: [
        {
          workerId: 'W-1',
          reliabilityScore: 0.9,
          noShowProb: 0.1,
          specialty: 'stockperson',
        },
      ],
      extendedSystems: {
        ...base().extendedSystems,
        standingDuties: {
          duties: [],
          completions: [
            {
              id: 'C-1',
              dutyId: 'D-1',
              workerId: 'W-1',
              yearIndex: base().clock.yearIndex,
              day: base().clock.day,
              status: 'no_show',
            },
          ],
        },
      },
    };
    const rolled = rollWorkerReliabilityNight(state);
    expect(rolled.workerSeams?.[0]?.reliabilityScore).toBeLessThan(0.9);
    expect(rolled.workerSeams?.[0]?.noShowProb).toBeGreaterThan(0.1);
    expect(
      specialtySkillFactor(state.workerSeams?.[0], 'night_check'),
    ).toBeGreaterThan(1);
    expect(
      specialtySkillFactor(state.workerSeams?.[0], 'spray_guard'),
    ).toBeLessThan(1);
  });

  test('delegation quality distinguishes manager reviews from auto-verification', () => {
    const state = base();
    const task = {
      id: 'T-1',
      kind: 'water_round' as const,
      status: 'verified' as const,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      reviewState: 'reviewed_ok' as const,
      reviewSource: 'auto' as const,
    };
    const autoOnly = delegationQuality({
      ...state,
      taskAssignments: [task],
    });
    const managed = delegationQuality({
      ...state,
      taskAssignments: [{ ...task, reviewSource: 'manager' }],
    });
    expect(autoOnly).toBeLessThanOrEqual(0.6);
    expect(managed).toBeGreaterThan(autoOnly);
  });
});
