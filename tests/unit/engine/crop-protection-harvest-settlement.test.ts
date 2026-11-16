/** Crop protection, harvest operations, settlement and markets: weed economics, resistance, harvest and sale. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  headerCompatibilityForCrop,
  resistanceFactorAfterSpray,
  scoutingVisibleResistance,
  sprayDriftExposureFactor,
  sprayerCoverageFactor,
  sprayerSetupOutOfBounds,
  subLabelRateOutcome,
  tankMixAntagonismEfficacyFactor,
  weedLadderCostOrdering,
  weedSeedBankEntryAfterControl,
  weedSeedReturnShare,
  weedToolEconomics,
} from '../../../src/farmbench/engine/application-constraints.ts';
import {
  diseaseWindowSprayValue,
  reiEntryOutcome,
  sprayCoverageEfficacy,
} from '../../../src/farmbench/engine/crop-interventions.ts';
import {
  binGradeAfterMixing,
  binMixingDockageCents,
  buildSettlementTicket,
  crackedGrainDockageCents,
  storageCarryVsSpot,
} from '../../../src/farmbench/engine/elevator.ts';
import {
  combineLossFromSettings,
  forageGradeAfterRain,
  foragePriceFactor,
  headerMismatchOutcome,
  rockIngestionOutcome,
} from '../../../src/farmbench/engine/harvest.ts';
import {
  contractCancelOutcome,
  contractRollOutcome,
  forceMajeureClaimStatus,
} from '../../../src/farmbench/engine/marketing-contracts.ts';

// @lat: [[unit-engine#Engine unit tests#weed ladder economics]]
describe('weed ladder economics', () => {
  test('ladder is a priced cost ordering: steel before chemistry', () => {
    expect(weedLadderCostOrdering()).toEqual(['weeder', 'hoe', 'herbicide']);
    const costs = weedLadderCostOrdering().map(
      (tool) => weedToolEconomics(tool).costCentsPerAcre,
    );
    expect(costs).toEqual(
      [...costs].sort((lowerCost, higherCost) => lowerCost - higherCost),
    );
    expect(weedToolEconomics('weeder').chemical).toBe(false);
    expect(weedToolEconomics('herbicide').chemical).toBe(true);
    expect(weedToolEconomics('herbicide').labourHoursPerAcre).toBeLessThan(
      weedToolEconomics('hoe').labourHoursPerAcre,
    );
  });
  test('blocking weeds bank seed; control returns less than cosmetic escapes', () => {
    const blockingControlled = weedSeedReturnShare({
      speciesId: 'thistle',
      efficacy: 1,
    });
    const cosmeticEscape = weedSeedReturnShare({
      speciesId: 'lambsquarters',
      efficacy: 0,
    });
    expect(blockingControlled).toBeLessThan(cosmeticEscape);
    const before = 40;
    const after = weedSeedBankEntryAfterControl({
      speciesId: 'dock',
      seedsPerSqM: before,
      efficacy: 1,
    });
    expect(after).toBeLessThan(before);
    const uncontrolled = weedSeedBankEntryAfterControl({
      speciesId: 'dock',
      seedsPerSqM: before,
      efficacy: 0,
    });
    expect(uncontrolled).toBeGreaterThanOrEqual(before - 1);
    expect(after).toBeLessThan(uncontrolled);
  });
});

// @lat: [[unit-engine#Engine unit tests#under-dose resistance growth]]
describe('under-dose resistance growth', () => {
  test('shaved rates and repeat modes grow a visible field factor', () => {
    const under = subLabelRateOutcome(1.0, 2.5);
    expect(under.underDosed).toBe(true);
    const grown = resistanceFactorAfterSpray(0, {
      underDosed: under.underDosed,
      sameModeStreak: 3,
      tankMixConflict: true,
    });
    const clean = resistanceFactorAfterSpray(0, {
      underDosed: false,
      sameModeStreak: 1,
      tankMixConflict: false,
    });
    expect(grown).toBeGreaterThan(clean);
    expect(grown).toBeGreaterThan(0);
    expect(scoutingVisibleResistance(0.2, grown)).toBeGreaterThan(0.2);
    expect(tankMixAntagonismEfficacyFactor(true)).toBeLessThan(1);
    expect(tankMixAntagonismEfficacyFactor(false)).toBe(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#spray-setup drift and efficacy]]
describe('spray-setup drift and efficacy', () => {
  test('in-range setup holds coverage; streaky setup loses it', () => {
    expect(sprayerCoverageFactor({ pressurePsi: 40 })).toBe(1);
    expect(
      sprayerCoverageFactor({ pressurePsi: 200, waterVolumeLPerAc: 10 }),
    ).toBeLessThan(1);
    expect(sprayerSetupOutOfBounds({ pressurePsi: 200 })).toBe(true);
    expect(sprayerSetupOutOfBounds({ pressurePsi: 40 })).toBe(false);
    // Metric alias resolves through the same envelope, not a second table.
    expect(sprayerSetupOutOfBounds({ pressureBar: 20 })).toBe(true);
    expect(sprayerCoverageFactor({ travelSpeedKph: 20 })).toBeLessThan(1);
    expect(sprayerSetupOutOfBounds({ travelSpeedKph: 20 })).toBe(true);
  });
  test('wind toward sensitive ground exposes the neighbour path', () => {
    const calm = sprayDriftExposureFactor({
      windKph: 2,
      boomHeightM: 0.5,
      towardSensitive: false,
    });
    const exposed = sprayDriftExposureFactor({
      windKph: 25,
      boomHeightM: 1.2,
      towardSensitive: true,
    });
    expect(calm).toBe(0);
    expect(exposed).toBeGreaterThan(0);
    const clean = sprayCoverageEfficacy({
      baseEfficacy: 0.9,
      setupFactor: 1,
      driftFactor: 0,
    });
    const streaky = sprayCoverageEfficacy({
      baseEfficacy: 0.9,
      setupFactor: 0.5,
      driftFactor: 0.6,
    });
    expect(streaky).toBeLessThan(clean);
  });
});

// @lat: [[unit-engine#Engine unit tests#REI poisoning gate]]
describe('REI poisoning gate', () => {
  test('quiet field needs nothing; early entry carries illness + record', () => {
    const quiet = reiEntryOutcome({
      entered: false,
      enteredDuringRei: true,
      overrideMode: 'blocked',
    });
    expect(quiet.consequence).toBeNull();
    const override = reiEntryOutcome({
      entered: true,
      enteredDuringRei: true,
      overrideMode: 'supervisor_override',
      acknowledgedBy: 'SUP-1',
    });
    expect(override.violation).toBe(false);
    expect(override.consequence?.noticeCode).toBe('REI_OVERRIDE_ILLNESS');
    const slipped = reiEntryOutcome({
      entered: true,
      enteredDuringRei: true,
      overrideMode: 'blocked',
    });
    expect(slipped.violation).toBe(true);
    expect(slipped.blocked).toBe(true);
    expect(slipped.consequence?.violationKind).toBe('spray_label');
    expect(() =>
      reiEntryOutcome({
        entered: true,
        enteredDuringRei: true,
        overrideMode: 'supervisor_override',
      }),
    ).toThrow(/supervisor/);
  });
});

// @lat: [[unit-engine#Engine unit tests#disease timing window]]
describe('disease timing window', () => {
  test('fungicide pays inside the window, wastes outside, stacks with variety', () => {
    const control = diseaseWindowSprayValue({
      sprayed: false,
      sprayedInsideWindow: false,
      varietyResistant: false,
      diseasePressure: 0.6,
    });
    const inside = diseaseWindowSprayValue({
      sprayed: true,
      sprayedInsideWindow: true,
      varietyResistant: false,
      diseasePressure: 0.6,
    });
    const wasted = diseaseWindowSprayValue({
      sprayed: true,
      sprayedInsideWindow: false,
      varietyResistant: false,
      diseasePressure: 0.6,
    });
    expect(inside.valueFactor).toBeGreaterThan(control.valueFactor);
    expect(inside.vsControlDelta).toBeGreaterThan(0);
    expect(wasted.valueFactor).toBe(control.valueFactor);
    expect(wasted.wastedPass).toBe(true);
    const resistant = diseaseWindowSprayValue({
      sprayed: false,
      sprayedInsideWindow: false,
      varietyResistant: true,
      diseasePressure: 0.6,
    });
    expect(resistant.controlFactor).toBeGreaterThan(control.controlFactor);
  });
});

// @lat: [[unit-engine#Engine unit tests#header mismatch dockage]]
describe('header mismatch dockage', () => {
  test('wrong header fails the scope gate and pays loss plus dockage', () => {
    const wrong = headerCompatibilityForCrop(
      ['soybean', 'winter_wheat', 'oats', 'barley', 'canola', 'dry_bean'],
      'corn',
      'grain_header_20ft',
    );
    expect(wrong.compatible).toBe(false);
    expect(wrong.code).toBe('IMPLEMENT_INCOMPATIBLE');
    const priced = headerMismatchOutcome(wrong.compatible, 500);
    const clean = headerMismatchOutcome(true, 500);
    expect(priced.lossPct).toBeGreaterThan(0);
    expect(priced.dockageCentsPerBu).toBeGreaterThan(0);
    expect(clean.lossPct).toBe(0);
    expect(clean.dockageCentsPerBu).toBe(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#combine tradeoff and rock trap]]
describe('combine tradeoff and rock trap', () => {
  test('speed loses grain, tight concave cracks it, aliases agree', () => {
    const fast = combineLossFromSettings({ groundSpeedKph: 11 });
    expect(fast.rotorLossPct).toBeGreaterThan(0);
    const tight = combineLossFromSettings({ cylinderConcaveMm: 1 });
    expect(tight.crackedGrainPct).toBeGreaterThan(0);
    const aliased = combineLossFromSettings({ concaveClearanceMm: 1 });
    expect(aliased.crackedGrainPct).toBe(tight.crackedGrainPct);
    expect(
      crackedGrainDockageCents(1000, 500, tight.crackedGrainPct),
    ).toBeGreaterThan(0);
  });
  test('rock without a trap bills damage plus downtime', () => {
    expect(
      rockIngestionOutcome({ trapEngaged: true, rockPresent: true }),
    ).toEqual({ damageCostCents: 0, downtimeDays: 0 });
    const open = rockIngestionOutcome({
      trapEngaged: false,
      rockPresent: true,
    });
    expect(open.damageCostCents).toBeGreaterThan(0);
    expect(open.downtimeDays).toBeGreaterThan(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#bin-mixing downgrade persists]]
describe('bin-mixing downgrade persists', () => {
  test('segregated bins hold grade; averaged bins downgrade and dock', () => {
    expect(binGradeAfterMixing('US No. 1', 1)).toBe('US No. 1');
    expect(binGradeAfterMixing('US No. 1', 5)).toBe('US No. 2');
    expect(binGradeAfterMixing('US No. 1', 8)).toBe('sample');
    expect(binMixingDockageCents(1000, 500, 1)).toBe(0);
    expect(binMixingDockageCents(1000, 500, 5)).toBeGreaterThan(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#forage timing value]]
describe('forage timing value', () => {
  test('early cut earns premium, late takes discount, rain loses grade', () => {
    const early = foragePriceFactor({ daysDelayed: 0, rainedOn: false });
    const late = foragePriceFactor({ daysDelayed: 20, rainedOn: false });
    const rained = foragePriceFactor({ daysDelayed: 0, rainedOn: true });
    expect(early).toBeGreaterThan(1);
    expect(late).toBeLessThan(1);
    expect(rained).toBeLessThan(early);
    expect(forageGradeAfterRain('US No. 1', true)).toBe('US No. 2');
    expect(forageGradeAfterRain('US No. 1', false)).toBe('US No. 1');
  });
});

// @lat: [[unit-engine#Engine unit tests#contract roll and cancel math]]
describe('contract roll and cancel math', () => {
  test('roll captures spread minus carry; cancel buys back at spot', () => {
    const roll = contractRollOutcome({
      quantity: 1000,
      oldPriceCentsPerUnit: 500,
      newPriceCentsPerUnit: 520,
    });
    expect(roll.priceDeltaCents).toBe(20_000);
    expect(roll.feeCents).toBeGreaterThan(0);
    expect(roll.netCents).toBe(roll.priceDeltaCents - roll.feeCents);
    const cancel = contractCancelOutcome({
      quantity: 1000,
      contractPriceCentsPerUnit: 500,
      spotPriceCentsPerUnit: 600,
    });
    expect(cancel.buybackCents).toBeGreaterThan(1000 * 500);
    expect(cancel.netCents).toBeLessThan(0);
  });
  test('force majeure needs evidence or breach fees apply', () => {
    expect(
      forceMajeureClaimStatus({
        filed: true,
        inspectorSignoff: true,
        weatherRecord: false,
      }).code,
    ).toBe('ACT_OF_GOD');
    expect(
      forceMajeureClaimStatus({
        filed: true,
        inspectorSignoff: false,
        weatherRecord: true,
      }).granted,
    ).toBe(true);
    expect(
      forceMajeureClaimStatus({
        filed: true,
        inspectorSignoff: false,
        weatherRecord: false,
      }).code,
    ).toBe('EVIDENCE_MISSING');
    expect(
      forceMajeureClaimStatus({
        filed: false,
        inspectorSignoff: true,
        weatherRecord: true,
      }).code,
    ).toBe('NOT_FILED');
  });
});

// @lat: [[unit-engine#Engine unit tests#visible settlement ticket]]
describe('visible settlement ticket', () => {
  test('every deduction is a named line and the lines sum to the net', () => {
    const ticket = buildSettlementTicket({
      quantityBu: 1000,
      priceCentsPerBu: 500,
      shrinkQuantityBu: 20,
      dryingFeeCents: 8000,
      gradeDiscountCents: 5000,
      crackedDockageCents: 1000,
      mixingDockageCents: 2000,
      mycotoxinDockageCents: 0,
      queueCostCents: 450,
    });
    const labels = ticket.lines.map((line) => line.label);
    for (const label of [
      'gross',
      'moisture_shrink',
      'drying_charge',
      'grade_discount',
      'cracked_grain_dockage',
      'bin_mixing_dockage',
      'queue_idle',
    ]) {
      expect(labels).toContain(label);
    }
    const sum = ticket.lines.reduce(
      (total, line) => total + line.amountCents,
      0,
    );
    expect(sum).toBe(ticket.netCents);
    expect(ticket.grossCents + ticket.deductionsCents).toBe(ticket.netCents);
    for (const line of ticket.lines) {
      expect(Number.isSafeInteger(line.amountCents)).toBe(true);
    }
  });
  test('wet grain nets less than identical dry grain; carry decision is explicit', () => {
    const dry = buildSettlementTicket({
      quantityBu: 1000,
      priceCentsPerBu: 500,
    });
    const wet = buildSettlementTicket({
      quantityBu: 1000,
      priceCentsPerBu: 500,
      shrinkQuantityBu: 30,
      dryingFeeCents: 9000,
    });
    expect(wet.netCents).toBeLessThan(dry.netCents);
    const carry = storageCarryVsSpot({
      quantityBu: 1000,
      spotPriceCentsPerBu: 500,
      forwardPriceCentsPerBu: 560,
      storageCostCentsPerBu: 10,
      shrinkCents: 5000,
    });
    expect(carry.spotNetCents).toBe(500_000);
    expect(carry.carryPremiumCents).toBe(
      carry.carryNetCents - carry.spotNetCents,
    );
    expect(['carry', 'sell_spot']).toContain(carry.decision);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(binGradeAfterMixing).not.toBeAny();
expectTypeOf(binMixingDockageCents).not.toBeAny();
expectTypeOf(buildSettlementTicket).not.toBeAny();
expectTypeOf(combineLossFromSettings).not.toBeAny();
expectTypeOf(contractCancelOutcome).not.toBeAny();
expectTypeOf(contractRollOutcome).not.toBeAny();
expectTypeOf(crackedGrainDockageCents).not.toBeAny();
expectTypeOf(diseaseWindowSprayValue).not.toBeAny();
expectTypeOf(forageGradeAfterRain).not.toBeAny();
expectTypeOf(foragePriceFactor).not.toBeAny();
expectTypeOf(forceMajeureClaimStatus).not.toBeAny();
expectTypeOf(headerCompatibilityForCrop).not.toBeAny();
expectTypeOf(headerMismatchOutcome).not.toBeAny();
expectTypeOf(reiEntryOutcome).not.toBeAny();
expectTypeOf(resistanceFactorAfterSpray).not.toBeAny();
expectTypeOf(rockIngestionOutcome).not.toBeAny();
expectTypeOf(scoutingVisibleResistance).not.toBeAny();
expectTypeOf(sprayCoverageEfficacy).not.toBeAny();
expectTypeOf(sprayDriftExposureFactor).not.toBeAny();
expectTypeOf(sprayerCoverageFactor).not.toBeAny();
expectTypeOf(sprayerSetupOutOfBounds).not.toBeAny();
expectTypeOf(storageCarryVsSpot).not.toBeAny();
expectTypeOf(subLabelRateOutcome).not.toBeAny();
expectTypeOf(tankMixAntagonismEfficacyFactor).not.toBeAny();
expectTypeOf(weedLadderCostOrdering).not.toBeAny();
expectTypeOf(weedSeedBankEntryAfterControl).not.toBeAny();
expectTypeOf(weedSeedReturnShare).not.toBeAny();
expectTypeOf(weedToolEconomics).not.toBeAny();
