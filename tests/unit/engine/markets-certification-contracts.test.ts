/** Markets, certification and contracts: labels, premiums, direct channels, defaults and appeals. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  applicationViolationReasons,
  CROP_PROTECTION_LABELS,
  CROP_STAGE_LADDER,
  plantBackMet,
  protectionProductLabel,
} from '../../../src/farmbench/engine/application-constraints.ts';
import {
  type CertificationDefinition,
  certificationExpectedRecords,
  certificationPremiumPct,
  certificationRecordsComplete,
  certificationStatus,
  createCertificationApplication,
  recordCertificationPractice,
  resolveCertificationSale,
} from '../../../src/farmbench/engine/certifications.ts';
import { recordViolation } from '../../../src/farmbench/engine/compliance.ts';
import {
  directCapacityRemaining,
  directLabourCostCents,
  directSalePriceCents,
} from '../../../src/farmbench/engine/direct-channels.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  herdWithdrawalActive,
  matchingWithdrawalActive,
  residueTestOutcome,
  traceabilityComplete,
} from '../../../src/farmbench/engine/food-safety.ts';
import {
  sellerShortfallKey,
  settleDueForwardContracts,
  signForwardContract,
} from '../../../src/farmbench/engine/marketing-contracts.ts';
import {
  advanceWeedSeedbank,
  decayHerbicideCarryover,
  erosionLossKgHaPerYear,
  updatePhosphorusStratification,
} from '../../../src/farmbench/engine/soil.ts';
import type { CertificationState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const ORGANIC: CertificationDefinition = {
  id: 'organic',
  name: 'USDA Organic',
  category: 'organic',
  transition_years: 3,
  audit_probability_pct: 100,
  premium_pct: 18,
  fee_cents_per_acre: 3000,
  annual_record_requirement: 1,
  crop_ids: ['*'],
  description: 'test',
};

/** Clock at. */
function clockAt(yearIndex: number, day = 100) {
  return {
    yearIndex,
    day,
    phase: 'morning' as const,
    ticks: yearIndex * 1460 + day * 4,
  };
}

// @lat: [[unit-engine#Engine unit tests#label wiring]]
describe('label wiring', () => {
  test('the full label checker reports every cut, not just the first', () => {
    const label = protectionProductLabel(
      'herbicide-broadleaf',
      CROP_PROTECTION_LABELS['herbicide-broadleaf'] ?? {
        maxRateLPerAcre: 2.5,
        phiDays: 30,
        maxWindMs: 4.5,
        bloomRestricted: true,
      },
    );
    const reasons = applicationViolationReasons(label, {
      windMph: 30,
      inversion: true,
      hoursSinceRain: 0,
      temperatureF: 100,
      day: 100,
      cropStage: 'grain_fill',
      stageLadder: CROP_STAGE_LADDER,
      bloomActive: true,
      coloniesForaging: true,
      applicatorCertified: false,
      rateLbPerAcre: 9,
      annualAppliedLbPerAcre: 100,
      plantBackElapsedDays: 0,
      distanceToSensitiveM: 1,
    });
    expect(reasons).toContain('WIND_SPEED');
    expect(reasons).toContain('INVERSION');
    expect(reasons).toContain('RAINFAST');
    expect(reasons).toContain('TEMPERATURE');
    expect(reasons).toContain('MAX_RATE');
    expect(reasons).toContain('ANNUAL_RATE');
    expect(reasons).toContain('STAGE_CUTOFF');
    expect(reasons).toContain('PLANT_BACK');
    expect(reasons).toContain('POLLINATOR');
    expect(reasons).toContain('BUFFER');
  });

  test('plant-back helper treats a missing interval as unsatisfied', () => {
    expect(plantBackMet(undefined, 14)).toBe(false);
    expect(plantBackMet(13, 14)).toBe(false);
    expect(plantBackMet(14, 14)).toBe(true);
  });

  test('over-rate spray is allowed but recorded for inspection', async () => {
    const run = await createRun({ seed: 'stream-b-label' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    const machine = session.run.state.machinery.machines[0];
    if (field === undefined || machine === undefined)
      throw new Error('fixture');
    const order = await invokeTool(session, 'order_input', {
      product: 'herbicide-broadleaf',
      quantity: 200,
    });
    expect(['OK', 'PARTIAL_FILL']).toContain(order.code);
    await invokeTool(session, 'advance_one_day');
    const spray = await invokeTool(session, 'spray_field', {
      field_id: field.id,
      product_id: 'herbicide-broadleaf',
      rate_l_ac: 4,
      machine_id: machine.machineId,
      operator: 'W-owner',
    });
    expect(spray.code === 'OK' || spray.code === 'QUEUED').toBe(true);
    const violations =
      session.run.state.extendedSystems?.compliance?.violations ?? [];
    expect(violations.some((entry) => entry.kind === 'spray_label')).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#certification transition, premium and anti-greenwash]]
describe('certification transition, premium and anti-greenwash', () => {
  test('transition gates the premium and records gate audit expectations', () => {
    const start = createCertificationApplication({
      id: 'CERT-1',
      definition: ORGANIC,
      clock: clockAt(0),
      acres: 40,
    });
    expect(start.feeCents).toBe(120_000);
    expect(certificationStatus(start, ORGANIC, clockAt(2))).toBe('applying');
    expect(certificationStatus(start, ORGANIC, clockAt(3))).toBe('certified');
    expect(
      certificationPremiumPct(
        { applications: [start] },
        [ORGANIC],
        'corn',
        clockAt(3),
      ),
    ).toBe(18);
    expect(certificationRecordsComplete(start, ORGANIC, clockAt(3))).toBe(
      false,
    );
    expect(certificationExpectedRecords(start, ORGANIC, clockAt(3))).toBe(4);
    let withRecord: CertificationState = { applications: [start] };
    for (let yearIndex = 0; yearIndex <= 3; yearIndex += 1) {
      withRecord = recordCertificationPractice(withRecord, start.id, {
        kind: 'field_work',
        fieldId: 'F-001',
        day: 60,
        yearIndex,
      });
    }
    expect(
      certificationRecordsComplete(
        withRecord.applications[0] as typeof start,
        ORGANIC,
        clockAt(3),
      ),
    ).toBe(true);
  });

  test('a recordless claim caught by a 100% audit loses the premium and suspends', async () => {
    const run = await createRun({ seed: 'stream-b-greenwash' });
    const application = createCertificationApplication({
      id: 'CERT-GREEN',
      definition: ORGANIC,
      clock: clockAt(0),
      acres: 40,
    });
    const loaded = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        certifications: { applications: [application] },
      },
      clock: clockAt(3),
    };
    const outcome = resolveCertificationSale({
      state: loaded,
      definitions: [ORGANIC],
      cropId: 'corn',
      seed: 'stream-b-greenwash',
      clock: clockAt(3),
      recordViolation,
    });
    expect(outcome.fraudCaught).toBe(true);
    expect(outcome.premiumPct).toBe(0);
    expect(outcome.suspendedApplicationIds).toEqual(['CERT-GREEN']);
    const status =
      outcome.state.extendedSystems?.certifications?.applications[0]?.status;
    expect(status).toBe('suspended');
    const violations =
      outcome.state.extendedSystems?.compliance?.violations ?? [];
    expect(
      violations.some((entry) => entry.kind === 'certification_fraud'),
    ).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#direct channels and residues]]
describe('direct channels and residues', () => {
  test('direct pricing scales with standing and labour costs by minutes', () => {
    expect(directSalePriceCents(1000, 20, 100)).toBe(1200);
    expect(directSalePriceCents(1000, 20, 50)).toBe(1100);
    expect(directLabourCostCents(2, 10)).toBe(600);
    expect(directCapacityRemaining(100, 30)).toBe(70);
  });

  test('food-hub sale requires a certification before it will buy', async () => {
    const run = await createRun({ seed: 'stream-b-direct' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-CORN-TEST',
            productId: 'corn',
            quantity: 100,
            unit: 'bu',
            valueCents: 50_000,
            grade: 'US No. 1',
          },
        ],
      },
    };
    const blocked = await invokeTool(session, 'sell_direct', {
      channel: 'food_hub',
      crop: 'corn',
      quantity: 10,
    });
    expect(blocked.code).toBe('CERTIFICATION_REQUIRED');
    const direct = await invokeTool(session, 'sell_direct', {
      channel: 'direct_csa',
      crop: 'corn',
      quantity: 10,
    });
    expect(direct.code).toBe('OK');
  });

  test('withdrawal raises residue risk and traceability needs a lot id', () => {
    const early = { id: 'H-1', speciesId: 'layer', head: 10, valueCents: 1 };
    expect(herdWithdrawalActive(early, 100)).toBe(false);
    const treated = {
      ...early,
      treatments: [
        {
          id: 'T-1',
          groupId: 'H-1',
          product: 'antibiotic',
          startedTick: 90,
          withdrawalTicks: 20,
        },
      ],
    };
    expect(herdWithdrawalActive(treated, 100)).toBe(true);
    expect(matchingWithdrawalActive([treated], 'eggs', 100)).toBe(true);
    expect(matchingWithdrawalActive([treated], 'wool', 100)).toBe(false);
    expect(
      traceabilityComplete({
        id: '',
        productId: 'eggs',
        quantity: 1,
        unit: 'egg',
        valueCents: 1,
      }),
    ).toBe(false);
    expect(
      traceabilityComplete({
        id: 'L-1',
        productId: 'eggs',
        quantity: 1,
        unit: 'egg',
        valueCents: 1,
      }),
    ).toBe(false);
    expect(
      traceabilityComplete({
        id: 'L-1',
        productId: 'eggs',
        quantity: 1,
        unit: 'egg',
        valueCents: 1,
        seedLotId: 'SEED-1',
      }),
    ).toBe(true);
    let failed = false;
    for (let index = 0; index < 50 && !failed; index += 1) {
      const result = residueTestOutcome({
        seed: `residue-seed-${index}`,
        productId: 'eggs',
        lotId: 'L-1',
        clock: clockAt(0, 100),
        withdrawalActive: true,
      });
      if (!result.passed) {
        failed = true;
        expect(result.reason).toBe('RESIDUE');
        expect(result.fineCents).toBeGreaterThan(0);
      }
    }
    expect(failed).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#contract default standing and appeal gate]]
describe('contract default standing and appeal gate', () => {
  test('a seller shortfall books a buyback without blacklisting the buyer', async () => {
    const run = await createRun({ seed: 'stream-b-default' });
    const signed = signForwardContract(run.state, {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 100,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: run.state.clock.day,
      deliverySlot: 'evening',
    });
    expect(signed.code).toBe('OK');
    const market = signed.state.market;
    const contract = market?.contracts?.[0];
    if (market === undefined || contract === undefined) {
      throw new Error('missing contract');
    }
    const due = {
      ...signed.state,
      market: {
        ...market,
        contracts: [
          {
            ...contract,
            deliveryDay: run.state.clock.day,
            deliverySlot: 'evening' as const,
          },
        ],
      },
    };
    const settled = settleDueForwardContracts(due, {
      ...run.state.clock,
      phase: 'evening',
    });
    // A seller-side shortfall is the farm's own failure: it books the buyback
    // and `seller_shortfall:` marker, and deliberately leaves the buyer
    // unblacklisted so the same buyer can be signed again immediately.
    expect(settled.programsState?.applications ?? []).toContain(
      sellerShortfallKey(contract.id),
    );
    expect(
      (settled.programsState?.applications ?? []).some((entry) =>
        entry.startsWith('buyer_default:'),
      ),
    ).toBe(false);
    expect(
      settled.extendedSystems?.marketSalePaths?.defaults ?? 0,
    ).toBeLessThan(1);
    expect(
      settled.extendedSystems?.marketSalePaths?.blacklistedBuyers ?? [],
    ).not.toContain('spot_elevator');
    expect(settled.market?.contracts?.[0]?.status).toBe('defaulted');
    expect(settled.market?.contracts?.[0]?.shortfallQuantity).toBe(100);
    const again = signForwardContract(settled, {
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 10,
      unit: 'bu',
      basePriceCentsPerUnit: 500,
      deliveryDay: settled.clock.day,
      deliverySlot: 'evening',
    });
    expect(again.code).toBe('OK');
  });
});

// @lat: [[unit-engine#Engine unit tests#soil memory helpers]]
describe('soil memory helpers', () => {
  test('cover and residue cut erosion; escapes raise and control lowers seedbank', () => {
    const bare = erosionLossKgHaPerYear({
      slopePct: 6,
      annualRainMm: 900,
      coverPct: 0,
      residueKgHa: 0,
    });
    const covered = erosionLossKgHaPerYear({
      slopePct: 6,
      annualRainMm: 900,
      coverPct: 0.8,
      residueKgHa: 3000,
    });
    expect(covered).toBeLessThan(bare);
    const escaped = advanceWeedSeedbank({
      current: 0.2,
      escaped: true,
      controlled: false,
      coverCrop: false,
    });
    const controlled = advanceWeedSeedbank({
      current: 0.2,
      escaped: true,
      controlled: true,
      coverCrop: false,
    });
    expect(escaped).toBeGreaterThan(0.2);
    expect(controlled).toBeLessThan(escaped);
  });

  test('carryover decays and tillage mixes down stratification', () => {
    expect(decayHerbicideCarryover(0.5, 3)).toBeLessThan(0.5);
    expect(
      updatePhosphorusStratification({
        current: 0.5,
        surfaceApplied: false,
        tillage: true,
      }),
    ).toBeLessThan(0.5);
    expect(
      updatePhosphorusStratification({
        current: 0.5,
        surfaceApplied: true,
        tillage: false,
      }),
    ).toBeGreaterThan(0.5);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CROP_PROTECTION_LABELS).not.toBeAny();
expectTypeOf(CROP_STAGE_LADDER).not.toBeAny();
expectTypeOf(advanceWeedSeedbank).not.toBeAny();
expectTypeOf(applicationViolationReasons).not.toBeAny();
expectTypeOf(certificationExpectedRecords).not.toBeAny();
expectTypeOf(certificationPremiumPct).not.toBeAny();
expectTypeOf(certificationRecordsComplete).not.toBeAny();
expectTypeOf(certificationStatus).not.toBeAny();
expectTypeOf(createCertificationApplication).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(decayHerbicideCarryover).not.toBeAny();
expectTypeOf(directCapacityRemaining).not.toBeAny();
expectTypeOf(directLabourCostCents).not.toBeAny();
expectTypeOf(directSalePriceCents).not.toBeAny();
expectTypeOf(erosionLossKgHaPerYear).not.toBeAny();
expectTypeOf(herdWithdrawalActive).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(matchingWithdrawalActive).not.toBeAny();
expectTypeOf(plantBackMet).not.toBeAny();
expectTypeOf(protectionProductLabel).not.toBeAny();
expectTypeOf(recordCertificationPractice).not.toBeAny();
expectTypeOf(recordViolation).not.toBeAny();
expectTypeOf(residueTestOutcome).not.toBeAny();
expectTypeOf(resolveCertificationSale).not.toBeAny();
expectTypeOf(settleDueForwardContracts).not.toBeAny();
expectTypeOf(signForwardContract).not.toBeAny();
expectTypeOf(traceabilityComplete).not.toBeAny();
expectTypeOf(updatePhosphorusStratification).not.toBeAny();
