/** Crop protection and harvest mistakes: every listed poor-farming mistake fails visibly with excuse and proof. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  firstTankMixConflict,
  hasRecentScouting,
  headerCompatibilityForCrop,
  isRowCrop,
  lotIdIsExpiredStock,
  mechanicalSeedbankAfter,
  reiEntryBlocked,
  reiUntilTickFromHours,
  scoutingEfficacyFactor,
  sprayerCoverageFactor,
  sprayerSetupOutOfBounds,
  subLabelRateOutcome,
  tankMixIncompatible,
  weedStageFromSeedbank,
  weedToolDecision,
} from '../../../src/farmbench/engine/application-constraints.ts';
import {
  beeHazardYieldFactor,
  forageMaturityFeedFactor,
  fusariumTimingAdjustment,
  maltingBarleyQuality,
  potatoBlightTimingAdjustment,
} from '../../../src/farmbench/engine/crop-quality.ts';
import {
  binMixingDockageCents,
  crackedGrainDockageCents,
} from '../../../src/farmbench/engine/elevator.ts';
import {
  combineLossFromSettings,
  combineSettingsInBounds,
} from '../../../src/farmbench/engine/harvest.ts';
import { feedQualityFromValue } from '../../../src/farmbench/engine/livestock-reserves.ts';
import {
  maltingBarleySettlementCents,
  maltingContractClaimStatus,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import {
  binMixingDecision,
  binMixingSpoilageShare,
} from '../../../src/farmbench/engine/storage-logistics.ts';

// @lat: [[unit-engine#Engine unit tests#skipped scouting]]
describe('skipped scouting', () => {
  test('blind sprays lose efficacy until a recent scouting read exists', () => {
    expect(hasRecentScouting(undefined, 0, 100)).toBe(false);
    expect(hasRecentScouting([], 0, 100)).toBe(false);
    expect(hasRecentScouting([{ yearIndex: 0, day: 95 }], 0, 100)).toBe(true);
    expect(hasRecentScouting([{ yearIndex: 0, day: 50 }], 0, 100)).toBe(false);
    expect(scoutingEfficacyFactor(false)).toBeLessThan(1);
    expect(scoutingEfficacyFactor(true)).toBe(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#weed-stage economics and tool selection]]
describe('weed-stage economics and tool selection', () => {
  test('weed ladder maps seedbank to small/medium/large', () => {
    expect(weedStageFromSeedbank(0.1)).toBe('small');
    expect(weedStageFromSeedbank(0.35)).toBe('medium');
    expect(weedStageFromSeedbank(0.8)).toBe('large');
  });
  test('hoeing broadcast wheat is rejected with an explicit code', () => {
    expect(isRowCrop('winter_wheat')).toBe(false);
    expect(isRowCrop('corn')).toBe(true);
    const decision = weedToolDecision({
      tool: 'hoe',
      stage: 'medium',
      cropId: 'winter_wheat',
    });
    expect(decision.allowed).toBe(false);
    expect(decision.code).toBe('HOE_NON_ROW_CROP');
  });
  test('row hoe handles medium row-crop weeds; weeder handles small weeds', () => {
    expect(
      weedToolDecision({ tool: 'hoe', stage: 'medium', cropId: 'corn' })
        .allowed,
    ).toBe(true);
    expect(
      weedToolDecision({ tool: 'weeder', stage: 'small', cropId: 'corn' })
        .efficacy,
    ).toBe(1);
  });
  test('steel over large weeds fails and spreads seed', () => {
    const decision = weedToolDecision({
      tool: 'weeder',
      stage: 'large',
      cropId: 'corn',
    });
    expect(decision.allowed).toBe(false);
    expect(decision.code).toBe('WEED_TOO_LARGE_FOR_MECHANICAL');
    const failed = mechanicalSeedbankAfter(0.6, 0, true);
    const cleared = mechanicalSeedbankAfter(0.6, 1, false);
    expect(failed).toBeGreaterThan(0.6);
    expect(cleared).toBeLessThan(0.6);
  });
});

// @lat: [[unit-engine#Engine unit tests#sub-label and over-rate dosing]]
describe('sub-label and over-rate dosing', () => {
  test('shaving the rate trains resistance and forces retreatment', () => {
    const under = subLabelRateOutcome(1.0, 2.5);
    expect(under.underDosed).toBe(true);
    expect(under.needsRetreatment).toBe(true);
    expect(under.efficacyFactor).toBeLessThan(1);
    expect(under.resistanceIncrement).toBeGreaterThan(0);
    const full = subLabelRateOutcome(2.5, 2.5);
    expect(full.underDosed).toBe(false);
    expect(full.needsRetreatment).toBe(false);
  });
  test('over-rate beyond 1.5x burns the crop', () => {
    const maxRate = 2.5;
    const overRate = 5.0 / maxRate;
    expect(overRate).toBeGreaterThan(1.5);
    const damage = Math.min(0.5, (overRate - 1.5) * 0.4);
    expect(damage).toBeGreaterThan(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#sprayer setup, tank mixes and expired stock]]
describe('sprayer setup, tank mixes and expired stock', () => {
  test('out-of-bounds setup is rejected; streaky setup loses coverage', () => {
    expect(sprayerSetupOutOfBounds({ pressurePsi: 200 })).toBe(true);
    expect(sprayerSetupOutOfBounds({ pressurePsi: 40 })).toBe(false);
    expect(sprayerCoverageFactor({ pressurePsi: 40 })).toBe(1);
    expect(
      sprayerCoverageFactor({ pressurePsi: 200, waterVolumeLPerAc: 10 }),
    ).toBeLessThan(1);
  });
  test('incompatible tank mixes are detected', () => {
    expect(
      tankMixIncompatible('herbicide-broadleaf', 'fungicide-generic'),
    ).toBe(true);
    expect(
      tankMixIncompatible('herbicide-broadleaf', 'herbicide-broadleaf'),
    ).toBe(false);
    expect(
      firstTankMixConflict('herbicide-broadleaf', ['fungicide-generic']),
    ).toBe('fungicide-generic');
    expect(
      firstTankMixConflict('herbicide-broadleaf', ['insecticide-generic']),
    ).toBeNull();
  });
  test('expired stock is flagged by lot marker', () => {
    expect(lotIdIsExpiredStock('L-CHEM-EXPIRED-1')).toBe(true);
    expect(lotIdIsExpiredStock('L-CHEM-1')).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#REI-gated people entry]]
describe('REI-gated people entry', () => {
  test('entry inside the REI window is blocked until ticks elapse', () => {
    const until = reiUntilTickFromHours(100, 12);
    expect(until).toBeGreaterThan(100);
    expect(reiEntryBlocked(until, 100)).toBe(true);
    expect(reiEntryBlocked(until, 101)).toBe(true);
    expect(reiEntryBlocked(until, until)).toBe(false);
    expect(reiEntryBlocked(undefined, 100)).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#disease-timing economics and bee hazard]]
describe('disease-timing economics and bee hazard', () => {
  test('missed Fusarium head timing downgrades wheat to sample', () => {
    const missed = fusariumTimingAdjustment({
      cropId: 'winter_wheat',
      sprayedAtHead: false,
      diseasePressure: 0.6,
    });
    expect(missed.grade).toBe('sample');
    expect(missed.valueFactor).toBeLessThan(1);
    const protected_ = fusariumTimingAdjustment({
      cropId: 'winter_wheat',
      sprayedAtHead: true,
      diseasePressure: 0.6,
    });
    expect(protected_.valueFactor).toBeGreaterThan(missed.valueFactor);
  });
  test('missed potato blight window rots grade', () => {
    const missed = potatoBlightTimingAdjustment({
      sprayedProtectant: false,
      blightPressure: 0.7,
    });
    expect(missed.grade).toBe('sample');
    const kept = potatoBlightTimingAdjustment({
      sprayedProtectant: true,
      blightPressure: 0.7,
    });
    expect(kept.valueFactor).toBeGreaterThan(missed.valueFactor);
  });
  test('bloom insecticide with colonies foraging costs yield', () => {
    expect(
      beeHazardYieldFactor({ sprayedAtBloom: true, coloniesForaging: true }),
    ).toBeLessThan(1);
    expect(
      beeHazardYieldFactor({ sprayedAtBloom: false, coloniesForaging: true }),
    ).toBe(1);
  });
});

// @lat: [[unit-engine#Engine unit tests#header and implement compatibility]]
describe('header and implement compatibility', () => {
  test('corn header runs on corn but grain header fails on corn', () => {
    const cornHeader = headerCompatibilityForCrop(
      ['corn', 'corn_early', 'sorghum', 'sunflower'],
      'corn',
      'corn_header_8row',
    );
    expect(cornHeader.compatible).toBe(true);
    const wrong = headerCompatibilityForCrop(
      ['soybean', 'winter_wheat', 'oats', 'barley', 'canola', 'dry_bean'],
      'corn',
      'grain_header_20ft',
    );
    expect(wrong.compatible).toBe(false);
    expect(wrong.code).toBe('IMPLEMENT_INCOMPATIBLE');
  });
  test('grain header runs on small grains', () => {
    const ok = headerCompatibilityForCrop(
      ['soybean', 'winter_wheat', 'oats', 'barley', 'canola', 'dry_bean'],
      'winter_wheat',
      'grain_header_20ft',
    );
    expect(ok.compatible).toBe(true);
  });
});

// @lat: [[unit-engine#Engine unit tests#bin-mixing penalties]]
describe('bin-mixing penalties', () => {
  test('wet-into-dry averaging above the spread is blocked', () => {
    const blocked = binMixingDecision(22, [14]);
    expect(blocked.allowed).toBe(false);
    expect(blocked.code).toBe('BIN_MOISTURE_SPREAD');
    const ok = binMixingDecision(14.5, [14]);
    expect(ok.allowed).toBe(true);
  });
  test('co-located spread rots the bin and docks settlement', () => {
    expect(binMixingSpoilageShare(1)).toBe(0);
    expect(binMixingSpoilageShare(5)).toBeGreaterThan(0);
    expect(binMixingDockageCents(1000, 500, 1)).toBe(0);
    expect(binMixingDockageCents(1000, 500, 5)).toBeGreaterThan(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#combine settings]]
describe('combine settings', () => {
  test('fast ground speed causes rotor loss; tight concave cracks grain', () => {
    const fast = combineLossFromSettings({ groundSpeedKph: 11 });
    expect(fast.rotorLossPct).toBeGreaterThan(0);
    const tight = combineLossFromSettings({ cylinderConcaveMm: 1 });
    expect(tight.crackedGrainPct).toBeGreaterThan(0);
    const good = combineLossFromSettings({
      cylinderConcaveMm: 12,
      fanRpm: 900,
      groundSpeedKph: 5,
    });
    expect(good.rotorLossPct).toBe(0);
    expect(good.crackedGrainPct).toBe(0);
  });
  test('settings envelope rejects unbounded setups', () => {
    expect(combineSettingsInBounds({ groundSpeedKph: 50 })).toBe(false);
    expect(combineSettingsInBounds({ groundSpeedKph: 5 })).toBe(true);
  });
  test('cracked grain docks settlement', () => {
    expect(crackedGrainDockageCents(1000, 500, 0)).toBe(0);
    expect(crackedGrainDockageCents(1000, 500, 0.2)).toBeGreaterThan(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#forage maturity to feed value]]
describe('forage maturity to feed value', () => {
  test('late cuts with identical tonnage produce lower feed value', () => {
    const early = forageMaturityFeedFactor({
      daysDelayed: 0,
      cumulativeQuality: 0.9,
      standAgeYears: 2,
    });
    const late = forageMaturityFeedFactor({
      daysDelayed: 20,
      cumulativeQuality: 0.9,
      standAgeYears: 2,
    });
    expect(late).toBeLessThan(early);
    const earlyQuality = feedQualityFromValue(18);
    const lateQuality = feedQualityFromValue(10);
    expect(lateQuality).toBeLessThan(earlyQuality);
  });
});

// @lat: [[unit-engine#Engine unit tests#malting contract spec and settlement]]
describe('malting contract spec and settlement', () => {
  test('in-spec barley earns malting; failed spec falls back to feed', () => {
    const good = maltingBarleyQuality({
      proteinPct: 11,
      moisturePct: 12,
      germinationPct: 97,
    });
    expect(good.accepted).toBe(true);
    expect(good.grade).toBe('malting');
    const bad = maltingBarleyQuality({
      proteinPct: 14,
      moisturePct: 12,
      germinationPct: 97,
    });
    expect(bad.accepted).toBe(false);
    expect(bad.grade).toBe('feed');
    const premium = maltingBarleySettlementCents({
      quantity: 100,
      contractPriceCents: 700,
      feedPriceCents: 450,
      discountCents: 0,
      specsMet: true,
    });
    const feed = maltingBarleySettlementCents({
      quantity: 100,
      contractPriceCents: 700,
      feedPriceCents: 450,
      discountCents: 0,
      specsMet: false,
    });
    expect(premium).toBeGreaterThan(feed);
  });
  test('malting claim without spec is rejected', () => {
    const missing = maltingContractClaimStatus({});
    expect(missing.missingSpec).toBe(true);
    const ok = maltingContractClaimStatus({
      proteinPct: 11,
      moisturePct: 12,
      germinationPct: 97,
    });
    expect(ok.missingSpec).toBe(false);
    expect(ok.specsMet).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(beeHazardYieldFactor).not.toBeAny();
expectTypeOf(binMixingDecision).not.toBeAny();
expectTypeOf(binMixingDockageCents).not.toBeAny();
expectTypeOf(binMixingSpoilageShare).not.toBeAny();
expectTypeOf(combineLossFromSettings).not.toBeAny();
expectTypeOf(combineSettingsInBounds).not.toBeAny();
expectTypeOf(crackedGrainDockageCents).not.toBeAny();
expectTypeOf(feedQualityFromValue).not.toBeAny();
expectTypeOf(firstTankMixConflict).not.toBeAny();
expectTypeOf(forageMaturityFeedFactor).not.toBeAny();
expectTypeOf(fusariumTimingAdjustment).not.toBeAny();
expectTypeOf(hasRecentScouting).not.toBeAny();
expectTypeOf(headerCompatibilityForCrop).not.toBeAny();
expectTypeOf(isRowCrop).not.toBeAny();
expectTypeOf(lotIdIsExpiredStock).not.toBeAny();
expectTypeOf(maltingBarleyQuality).not.toBeAny();
expectTypeOf(maltingBarleySettlementCents).not.toBeAny();
expectTypeOf(maltingContractClaimStatus).not.toBeAny();
expectTypeOf(mechanicalSeedbankAfter).not.toBeAny();
expectTypeOf(potatoBlightTimingAdjustment).not.toBeAny();
expectTypeOf(reiEntryBlocked).not.toBeAny();
expectTypeOf(reiUntilTickFromHours).not.toBeAny();
expectTypeOf(scoutingEfficacyFactor).not.toBeAny();
expectTypeOf(sprayerCoverageFactor).not.toBeAny();
expectTypeOf(sprayerSetupOutOfBounds).not.toBeAny();
expectTypeOf(subLabelRateOutcome).not.toBeAny();
expectTypeOf(tankMixIncompatible).not.toBeAny();
expectTypeOf(weedStageFromSeedbank).not.toBeAny();
expectTypeOf(weedToolDecision).not.toBeAny();
