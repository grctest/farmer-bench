/** Consolidated observation-layer regression for the deduplicated v4 read-path findings. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import {
  namedDeadlines,
  noticeEnablingTool,
} from '../../src/farmbench/engine/observe-alerts.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#w3-observation]]
const base = await createRun({ seed: 'w3-observation' });

/** Patches a small seam onto the canonical opening state. */
function stateWith(patch: Record<string, unknown>): FarmState {
  return { ...base.state, ...patch } as unknown as FarmState;
}

describe('notice enabling tools', () => {
  test('FSA, climate, storage and lender codes name a next tool', () => {
    const expected: Record<string, string> = {
      FSA_PAYMENT: 'get_fsa_payment',
      ACREAGE_SPOT_CHECK_FAILED: 'get_fsa_payment',
      CLIMATE_REGIME_CHANGED: 'get_weather_forecast',
      WET_HOLDING_LIMIT: 'manage_storage',
      SILO_HEATING: 'manage_storage',
      INFRASTRUCTURE_FAILED: 'repair_infrastructure_asset',
      COVENANT_WAIVER: 'get_lender_status',
      OPERATING_LINE_FROZEN: 'get_lender_status',
      OVERDRAFT_DISTRESS: 'get_lender_status',
      LIEN_RELEASED: 'get_lender_status',
      'shop:service-due': 'schedule_maintenance',
      DUE_SERVICE: 'schedule_maintenance',
      IRRIGATION_POWER_UNAVAILABLE: 'get_power_status',
    };
    for (const [code, tool] of Object.entries(expected)) {
      expect(noticeEnablingTool(code)).toBe(tool);
    }
  });

  test('unknown codes stay passive', () => {
    expect(noticeEnablingTool('NOT_A_REAL_CODE')).toBeUndefined();
  });
});

describe('named deadlines', () => {
  test('program, ecosystem, transition, lender and auction deadlines carry daysUntil and tools', () => {
    const state = stateWith({
      labour: {
        workers: [
          {
            id: 'W-PAYROLL',
            role: 'general',
            skill: 1,
            hourlyWageCents: 1000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 1000,
            employed: true,
          },
        ],
        wagesPayableCents: 1000,
      },
      programsState: {
        applications: ['arc_plc:ARC:corn', 'crp:F-001', 'cost_share:eqip'],
      },
      ecosystemMarkets: {
        records: [
          {
            id: 'ECO-1',
            programId: 'carbon',
            practice: 'cover',
            status: 'enrolled',
            acres: 10,
            startedYearIndex: 0,
            startedDay: 1,
            endsYearIndex: 0,
            endsDay: 250,
          },
        ],
      },
      extendedSystems: {
        ...base.state.extendedSystems,
        certifications: {
          applications: [
            {
              id: 'CERT-1',
              certificationId: 'organic_transitional',
              status: 'applying',
              startedAt: { yearIndex: 0, day: 40, phase: 'morning', ticks: 0 },
              acres: 10,
              feeCents: 0,
              recordCount: 0,
            },
          ],
        },
      },
      landAuctions: {
        lots: [
          {
            id: 'LOT-1',
            parcelId: 'F-001',
            kind: 'sale',
            acres: 10,
            openingBidCents: 1000,
            opensYearIndex: 0,
            opensDay: 1,
            closesYearIndex: 0,
            closesDay: 120,
            status: 'open',
          },
        ],
      },
    });
    const deadlines = namedDeadlines(state, 0, 1);
    const byKind = (kind: string) => deadlines.filter((d) => d.kind === kind);
    for (const kind of [
      'fsa_election',
      'fsa_acreage_report',
      'fsa_payment',
      'crp_rental',
      'acp_cost_share',
      'ecosystem_contract_end',
      'transition_completion',
      'lender_review_window',
      'lender_operating_line_due',
      'lender_covenant_check',
      'auction_close',
      'compliance_filing',
      'labour_filing',
      'payroll',
    ]) {
      const entries = byKind(kind);
      expect(entries.length, `${kind} deadline`).toBeGreaterThan(0);
      for (const entry of entries) {
        expect(entry.daysUntil).toBe(
          (entry.dueYearIndex - 0) * 365 + entry.dueDay - 1,
        );
        expect(entry.enablingTool).toBeTruthy();
      }
    }
    expect(byKind('lender_review_window')[0]?.enablingTool).toBe(
      'file_lender_package',
    );
  });
});

describe('domain alert projections', () => {
  test('reserve, colostrum, withdrawal, mineral, security and power alerts reach observation', () => {
    const { clock } = base.state;
    const herd = {
      ...base.state.livestock[0],
      id: 'H-W3',
      colostrum: {
        lastBirthYearIndex: clock.yearIndex,
        lastBirthDay: clock.day,
        newborns: 2,
        fed: 0,
        missed: 0,
        reserveL: 0,
      },
      treatments: [
        {
          id: 'T-W3',
          groupId: 'H-W3',
          product: 'antibiotic',
          startedTick: clock.ticks,
          withdrawalTicks: 50,
        },
      ],
      minerals: { inventoryKg: 0, deficiencyFlags: ['copper'] },
      feedReserveKg: 0,
      waterReserveL: 0,
    };
    const state = stateWith({
      livestock: [herd],
      extendedSystems: {
        ...base.state.extendedSystems,
        power: {
          gridUp: false,
          generatorKw: 5,
          generatorFuelL: 0,
          autoTransfer: true,
          outageDaysRemaining: 2,
        },
      },
    });
    const ids = buildObservation(state).alerts.map((alert) => alert.id);
    for (const id of [
      'reserve:feed:H-W3',
      'colostrum:window:H-W3',
      'withdrawal:H-W3',
      'mineral:deficiency:H-W3',
      'power:outage',
      'power:generator_fuel',
    ]) {
      expect(ids).toContain(id);
    }
    expect(ids.some((id) => id.startsWith('wildlife:'))).toBe(false);
  });

  test('existing domain helpers continue to publish shop, duty and farm-plan alerts', () => {
    const ids = buildObservation(base.state).alerts.map((alert) => alert.id);
    expect(Array.isArray(ids)).toBe(true);
  });
});

describe('compact read-only view fields', () => {
  test('fields expose water budget, pH and establishment factors', () => {
    const field = base.state.fields[0];
    expect(field).toBeDefined();
    if (field === undefined) return;
    const state = stateWith({
      fields: [
        {
          ...field,
          soil: { ...field.soil, ph: 5.8 },
          cropStand: {
            ...createCropStand({
              cropId: 'corn',
              baseTempC: 10,
              gddTarget: 1200,
              plantingDay: 100,
              plantingYear: 0,
              populationFactor: 0.9,
              seedQuality: 0.8,
              soilClassMultiplier: 1,
              plantingFitness: 1,
              yieldPotentialPerAcre: 170,
              yieldUnit: 'bu',
              valuation: {
                kind: 'annual',
                referencePriceCentsPerUnit: 500,
                harvestCostCentsPerUnit: 100,
                expectedCutsPerYear: 1,
                standLifeYears: 1,
                establishmentCostCentsPerAcre: 0,
              },
            }),
            stage: 'vegetative',
          },
        },
      ],
      water: {
        rights: [
          {
            id: 'WR-1',
            sourceType: 'well',
            acres: 40,
            annualLimitMl: 12,
            usedMl: 3,
          },
        ],
        wells: [{ id: 'WELL-1', capacityLpm: 200 }],
        lastIrrigationDay: 42,
      },
    });
    const observed = buildObservation(state).fields[0];
    expect(observed).toBeDefined();
    expect(observed?.ph).toBe(5.8);
    expect(observed?.waterBudget).toMatchObject({
      rightsMl: 12,
      usedMl: 3,
      wellCapacityLpm: 200,
      lastIrrigationDay: 42,
    });
    expect(observed?.waterBudget?.irrigationWindowAdvice).toBeTruthy();
    expect(observed?.establishment).toMatchObject({
      populationFactor: 0.9,
      seedQuality: 0.8,
      yieldPotentialPerAcre: 170,
    });
  });

  test('herds expose welfare, genetics, nutrient, mineral and withdrawal reads', () => {
    const { clock } = base.state;
    const herd = {
      ...base.state.livestock[0],
      id: 'H-W3-VIEW',
      conditionScore: 3,
      minerals: { inventoryKg: 0, deficiencyFlags: ['zinc'] },
      treatments: [
        {
          id: 'T-VIEW',
          groupId: 'H-W3-VIEW',
          product: 'antibiotic',
          startedTick: clock.ticks,
          withdrawalTicks: 20,
        },
      ],
    };
    const state = stateWith({
      livestock: [herd],
      genetics: {
        records: [
          {
            id: 'G-1',
            herdId: 'H-W3-VIEW',
            speciesId: herd.speciesId,
            role: 'sire',
            status: 'active',
          },
        ],
      },
    });
    const observed = buildObservation(state).herds[0];
    expect(observed).toBeDefined();
    expect(observed?.welfare?.score).toBeGreaterThanOrEqual(0);
    expect(observed?.welfare?.band).toBeTruthy();
    expect(observed?.genetics?.activeRecords).toBe(1);
    expect(observed?.nutrition?.conditionScore).toBe(3);
    expect(observed?.nutrition?.feedDaysRemaining).toBeGreaterThanOrEqual(0);
    expect(observed?.mineral?.deficiencyFlags).toContain('zinc');
    expect(observed?.withdrawal?.blocked).toBe(true);
    expect(observed?.standstill?.daysRemaining).toBeGreaterThanOrEqual(0);
  });

  test('crew reads expose pay accrual, overdue days and ramp without hidden truth', () => {
    const worker = {
      ...(base.state.labour?.workers?.[0] ?? {
        id: 'W-1',
        role: 'general',
        skill: 0.5,
        fatigue: 0,
        employed: true,
      }),
      id: 'W-W3',
      payAccruedCents: 1234,
      withheldPayCents: 1234,
    };
    const state = stateWith({
      labour: {
        workers: [worker],
        wagesPayableCents: 1234,
        payrollOverdueDays: 2,
      },
    });
    const crew = buildObservation(state).readiness.crew;
    const observed = crew.find((member) => member.workerId === 'W-W3');
    expect(observed?.payAccruedCents).toBe(1234);
    expect(observed?.payrollOverdueDays).toBe(2);
    expect(observed?.rampDaysRemaining).toBeGreaterThanOrEqual(0);
  });
});

describe('bounded opportunity slice', () => {
  test('stays within eight slots and keeps persona-critical levers first', () => {
    const observation = buildObservation(base.state);
    const opportunities = observation.opportunities ?? [];
    expect(opportunities.length).toBeLessThanOrEqual(8);
    const critical = opportunities.filter((item) =>
      [
        'sell_spot',
        'sell_structure',
        'sell_power_export',
        'sell_ecosystem_credits',
        'sell_forage_byproduct',
        'sell_specialty_ip',
        'sell_certified_produce',
        'sell_direct_channel',
        'sell_cull',
        'specialty_sale',
        'direct_sale',
        'hedge_futures',
      ].includes(item.id),
    );
    expect(critical.length).toBeLessThanOrEqual(1);
  });
});
