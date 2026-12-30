/**
 * Fixed-seed engine probe for prompt 60 (warm-winter vernalization farmer),
 * stage 3 development gate: do vernalizationProgress / vernalizationSatisfied
 * actually block jointing and heading (stage advance and harvest readiness)
 * rather than only annotating the stand?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/warm-winter-vernalization-farmer/probes/probe-03-development-gate.seed1.ts
 */
import {
  advanceAllZones,
  buildStripField,
  harvestZone,
  isZoneHarvestReady,
  isZoneMature,
  plantZone,
  type ZoneWithCrop,
} from '../../../../src/farmbench/engine/crop-zones.ts';
import {
  VERNALIZATION_REQUIRED_CHILLING_HOURS,
  stageForStandGdd,
  stageHoldForStand,
  vernalizationProgress,
  vernalizationSatisfied,
} from '../../../../src/farmbench/engine/phenology.ts';

const out: Record<string, unknown> = { seed: '1' };

// ---------------------------------------------------------------- 1. pure gate
out.pure = {
  requiredHours: VERNALIZATION_REQUIRED_CHILLING_HOURS,
  progress: {
    '0 h': vernalizationProgress(0, 600),
    '300 h': vernalizationProgress(300, 600),
    '599 h': vernalizationProgress(599, 600),
    '600 h': vernalizationProgress(600, 600),
    '900 h (clamped)': vernalizationProgress(900, 600),
  },
  satisfied: {
    '599 h': vernalizationSatisfied(599, 600),
    '600 h': vernalizationSatisfied(600, 600),
    'undefined': vernalizationSatisfied(undefined, 600),
  },
  stageGateAt960GddOf1000: {
    '599 h -> held': stageForStandGdd(
      { vernalizationIncluded: true, vernalizationHours: 599 },
      960,
      1000,
      600,
    ),
    '600 h -> mature': stageForStandGdd(
      { vernalizationIncluded: true, vernalizationHours: 600 },
      960,
      1000,
      600,
    ),
    'day-neutral stand unaffected': stageForStandGdd(
      { vernalizationIncluded: false },
      960,
      1000,
      600,
    ),
  },
  stageHoldAt960GddOf1000: {
    unsatisfied: stageHoldForStand(
      { vernalizationIncluded: true, vernalizationHours: 300 },
      960,
      1000,
      600,
    ),
    satisfied: stageHoldForStand(
      { vernalizationIncluded: true, vernalizationHours: 600 },
      960,
      1000,
      600,
    ) ?? null,
  },
};

// ---------------------------------------------------------------- 2. zoned engine walk
function firstZone(zones: readonly ZoneWithCrop[]): ZoneWithCrop {
  const zone = zones[0];
  if (zone === undefined) throw new Error('expected a zone');
  return zone;
}

let { zones } = buildStripField({
  fieldId: 'F-WW1',
  fieldAcres: 80,
  strips: [{ acres: 40 }, { acres: 40 }],
});
zones = plantZone(zones, {
  fieldId: 'F-WW1',
  zoneId: 'Z-01',
  cropId: 'winter_wheat',
  day: 250,
  yearIndex: 0,
  zoneAcres: 40,
  soilTempC: 12,
  catalogMaxYield: 100,
  yieldUnit: 'bu',
});
let day = 250;

// 100 warm Nights at 10 C soil: only the 15% warm-night share accrues.
for (let i = 0; i < 100; i += 1) {
  day += 1;
  zones = advanceAllZones(zones, {
    day,
    yearIndex: 0,
    phase: 'night',
    tMinC: 8,
    tMaxC: 20,
    soilTempC: 10,
  });
}
const warm = firstZone(zones);
const warmHarvestBlocked = (() => {
  try {
    harvestZone(zones, {
      fieldId: 'F-WW1',
      zoneId: 'Z-01',
      day,
      yearIndex: 0,
      referencePriceCentsPerUnit: 600,
    });
    return null;
  } catch (error) {
    return String(error);
  }
})();
out.afterWarmNights = {
  day,
  vernalizationHours: warm.cropStand?.vernalizationHours ?? 0,
  stage: warm.cropStand?.stage,
  gddAccrued: warm.cropStand?.gddAccrued,
  isZoneMature: isZoneMature(warm),
  isZoneHarvestReady: isZoneHarvestReady(warm, day, 0),
  harvestZoneThrows: warmHarvestBlocked,
};

// Ten cold Nights release the stand (>= 600 h), then warm days drive GDD.
for (let i = 0; i < 10; i += 1) {
  day += 1;
  zones = advanceAllZones(zones, {
    day,
    yearIndex: 0,
    phase: 'night',
    tMinC: -5,
    tMaxC: 5,
    soilTempC: -2,
  });
}
const released = firstZone(zones);
const coldNightsEndDay = day;
let matureGuard = 0;
while (matureGuard < 500 && !isZoneMature(firstZone(zones))) {
  matureGuard += 1;
  day = (day % 365) + 1;
  zones = advanceAllZones(zones, {
    day,
    yearIndex: 0,
    phase: 'night',
    tMinC: 10,
    tMaxC: 25,
    soilTempC: 15,
  });
}
const head = firstZone(zones);
const harvested = (() => {
  try {
    const result = harvestZone(zones, {
      fieldId: 'F-WW1',
      zoneId: 'Z-01',
      day,
      yearIndex: 0,
      referencePriceCentsPerUnit: 600,
    });
    return {
      lotProductId: result.lot.productId,
      lotQuantity: result.lot.quantity,
      lotValueCents: result.lot.valueCents,
    };
  } catch (error) {
    return { error: String(error) };
  }
})();
out.afterColdNightsAndWarmDays = {
  afterColdNights: {
    day: coldNightsEndDay,
    vernalizationHours: released.cropStand?.vernalizationHours ?? 0,
    stage: released.cropStand?.stage,
  },
  matured: {
    day,
    matureGuardTicks: matureGuard,
    vernalizationHours: head.cropStand?.vernalizationHours ?? 0,
    stage: head.cropStand?.stage,
    gddAccrued: head.cropStand?.gddAccrued,
    isZoneMature: isZoneMature(head),
    isZoneHarvestReady: isZoneHarvestReady(head, day, 0),
  },
  harvested,
};

// ---------------------------------------------------------------- 3. unsatisfied stand at high GDD cannot harvest
{
  const zone = firstZone(zones);
  const stand = zone.cropStand;
  if (stand === undefined) throw new Error('missing stand');
  const stalled: ZoneWithCrop = {
    ...zone,
    cropStand: {
      ...stand,
      stage: 'vegetative',
      gddAccrued: stand.gddTarget * 0.96,
      vernalizationHours: 100,
    },
  };
  const blocked = (() => {
    try {
      harvestZone([stalled], {
        fieldId: 'F-WW1',
        zoneId: 'Z-01',
        day: 120,
        yearIndex: 0,
        referencePriceCentsPerUnit: 600,
      });
      return null;
    } catch (error) {
      return String(error);
    }
  })();
  out.stalledAt96PctGdd = {
    isZoneMature: isZoneMature(stalled),
    harvestZoneThrows: blocked,
  };
}

console.log(JSON.stringify(out, null, 2));
