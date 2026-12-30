/**
 * WP-EN03 frost-hardiness authority: one published table
 * (`FROST_CROP_HARDINESS_C`) resolves a crop id to one threshold for the
 * harvest gate, the planting/protection gates and the stand-kill path.
 */
import { describe, expect, test } from 'bun:test';
import {
  evaluateCropKillGates,
  hardinessThresholdC,
} from '../../../src/farmbench/engine/crop-kill-gates.ts';
import {
  DEFAULT_FROST_HARDINESS_C,
  FROST_CROP_HARDINESS_C,
  FROST_HARDINESS_PROVISIONAL_CROP_IDS,
  FROST_TENDER_CROPS,
  frostHardinessForCrop,
  frostHardinessIsProvisional,
  frostProtectionEligibility,
  isFrostTenderCrop,
} from '../../../src/farmbench/engine/water-rights.ts';
import {
  frostHarvestGate,
  FROST_CROP_HARDINESS_C as WEATHER_FROST_CROP_HARDINESS_C,
} from '../../../src/farmbench/engine/weather.ts';

// @lat: [[unit-engine#Engine unit tests#frost-hardiness-authority]]
const LISTED_CROP_IDS = Object.keys(FROST_CROP_HARDINESS_C);
const UNLISTED_CROP_ID = 'unlisted_test_crop';

describe('one hardiness table for every frost path', () => {
  test('the water-rights table is the weather table, not a copy', () => {
    expect(FROST_CROP_HARDINESS_C).toBe(WEATHER_FROST_CROP_HARDINESS_C);
  });

  test('the tender list is exactly the table key set', () => {
    expect(FROST_TENDER_CROPS).toEqual(LISTED_CROP_IDS);
    for (const cropId of LISTED_CROP_IDS) {
      expect(isFrostTenderCrop(cropId)).toBe(true);
    }
    expect(isFrostTenderCrop(UNLISTED_CROP_ID)).toBe(false);
  });

  test('the kill path reads the same value as the table for every listed crop', () => {
    for (const cropId of LISTED_CROP_IDS) {
      expect(hardinessThresholdC(cropId)).toBe(
        FROST_CROP_HARDINESS_C[cropId] as number,
      );
      expect(frostHardinessForCrop(cropId)).toBe(
        FROST_CROP_HARDINESS_C[cropId] as number,
      );
    }
  });

  test('the harvest gate triggers at each crop hardiness, not a flat 2 C', () => {
    for (const cropId of LISTED_CROP_IDS) {
      const hardinessC = FROST_CROP_HARDINESS_C[cropId] as number;
      expect(
        frostHarvestGate({ cropId, forecastMinC: hardinessC - 0.1 }).gated,
      ).toBe(true);
      expect(
        frostHarvestGate({ cropId, forecastMinC: hardinessC + 0.1 }).gated,
      ).toBe(false);
    }
  });
});

describe('a -1 C forecast is damaging in both frost paths', () => {
  test('pumpkin is harvest-gated and killed at -1 C', () => {
    const harvest = frostHarvestGate({ cropId: 'pumpkin', forecastMinC: -1 });
    expect(harvest.gated).toBe(true);
    expect(harvest.requiresOverride).toBe(true);
    const kill = evaluateCropKillGates({
      stage: 'emergence',
      cropId: 'pumpkin',
      frostMinC: -1,
    });
    expect(kill.gradedFrostFactor).toBe(0);
    expect(kill.killCause).toBe('frost');
  });

  test('sunflower shares its ornamental sibling row and -1 C is damaging', () => {
    // The audit row: oilseed sunflower was omitted while sunflower_flowers
    // was listed. Both now resolve through the same table.
    expect(isFrostTenderCrop('sunflower')).toBe(true);
    expect(isFrostTenderCrop('sunflower_flowers')).toBe(true);
    expect(
      frostHarvestGate({ cropId: 'sunflower', forecastMinC: -1 }).gated,
    ).toBe(true);
    const kill = evaluateCropKillGates({
      stage: 'flowering',
      cropId: 'sunflower',
      frostMinC: -1,
    });
    expect(kill.gradedFrostFactor).toBeLessThan(1);
  });

  test('+3 C is ungated in the harvest gate and not a kill', () => {
    const harvest = frostHarvestGate({ cropId: 'pumpkin', forecastMinC: 3 });
    expect(harvest.gated).toBe(false);
    expect(harvest.qualityRisk).toBe(0);
    const kill = evaluateCropKillGates({
      stage: 'emergence',
      cropId: 'pumpkin',
      frostMinC: 3,
    });
    expect(kill.gradedFrostFactor).toBe(1);
    expect(kill.killCause).toBeNull();
  });

  test('hardy crops are gated later than tender ones', () => {
    expect(frostHarvestGate({ cropId: 'oats', forecastMinC: -4 }).gated).toBe(
      false,
    );
    expect(frostHarvestGate({ cropId: 'oats', forecastMinC: -6 }).gated).toBe(
      true,
    );
    expect(
      frostHarvestGate({ cropId: 'strawberry', forecastMinC: -1 }).gated,
    ).toBe(true);
  });
});

describe('a crop missing from the table keeps the documented default', () => {
  test('the default is published and used by the kill path', () => {
    expect(DEFAULT_FROST_HARDINESS_C).toBe(0);
    expect(hardinessThresholdC(UNLISTED_CROP_ID)).toBe(
      DEFAULT_FROST_HARDINESS_C,
    );
    expect(
      frostHarvestGate({ cropId: UNLISTED_CROP_ID, forecastMinC: -1 }).gated,
    ).toBe(false);
    const graded = evaluateCropKillGates({
      stage: 'emergence',
      cropId: UNLISTED_CROP_ID,
      frostMinC: -1,
    });
    expect(graded.gradedFrostFactor).toBeLessThan(1);
    const killed = evaluateCropKillGates({
      stage: 'emergence',
      cropId: UNLISTED_CROP_ID,
      frostMinC: -3,
    });
    expect(killed.killCause).toBe('frost');
  });
});

describe('provisional hardiness stays disclosed', () => {
  test('every provisional id is a real table entry and sunflower is not provisional', () => {
    for (const cropId of FROST_HARDINESS_PROVISIONAL_CROP_IDS) {
      expect(FROST_CROP_HARDINESS_C[cropId]).toBeDefined();
      expect(frostHardinessIsProvisional(cropId)).toBe(true);
    }
    expect(frostHardinessIsProvisional('sunflower')).toBe(false);
    expect(frostHardinessIsProvisional('pumpkin')).toBe(false);
  });
});

describe('planting and paid protection read the same table', () => {
  test('a listed crop is protection-eligible at its hardiness, an unlisted one is not', () => {
    const eligible = frostProtectionEligibility({
      cropId: 'sunflower',
      forecastMinC: -1,
    });
    expect(eligible.eligible).toBe(true);
    if (eligible.eligible) {
      expect(eligible.thresholdC).toBe(
        FROST_CROP_HARDINESS_C['sunflower'] as number,
      );
    }
    expect(
      frostProtectionEligibility({
        cropId: UNLISTED_CROP_ID,
        forecastMinC: -5,
      }),
    ).toMatchObject({ eligible: false, code: 'CROP_NOT_FROST_TENDER' });
  });
});
