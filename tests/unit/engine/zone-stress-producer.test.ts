/**
 * ZO-H2: the per-zone stress channels have a live producer in the agronomy
 * zone tick, and a stressed zone reaches the critical wake-worthy alert with an
 * enabling tool.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { advanceZoneTick } from '../../../src/farmbench/engine/crop-zones.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { ZONE_STRESS_CRITICAL_LEVEL } from '../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';
import { buildZoneAlerts } from '../../../src/farmbench/engine/zone-observability.ts';

// @lat: [[unit-engine#Engine unit tests#zone stress producer]]
const catalog = await loadCatalogBundle();

function zonedStand() {
  return {
    ...createCropStand({
      cropId: 'corn',
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 150,
      yieldUnit: 'bu',
    }),
    stage: 'vegetative' as const,
  };
}

describe('ZO-H2 zone stress producer', () => {
  test('the zone tick seeds stress from its own pest quality and never lowers a reading', () => {
    const zone = {
      id: 'Z-STRESS',
      acres: 5,
      cropStand: zonedStand(),
      pestLevel: 0.95,
    };
    const advanced = advanceZoneTick(zone, {
      day: 100,
      yearIndex: 0,
      phase: 'morning',
      tMinC: 12,
      tMaxC: 26,
      quality: { pestQuality: 0.1 },
    });
    // A persisted scouted level above the seeded stress wins.
    expect(advanced.pestLevel).toBe(0.95);
    const fresh = advanceZoneTick(
      { id: 'Z-FRESH', acres: 5, cropStand: zonedStand() },
      {
        day: 100,
        yearIndex: 0,
        phase: 'morning',
        tMinC: 12,
        tMaxC: 26,
        quality: { pestQuality: 0.1 },
      },
    );
    expect(fresh.pestLevel).toBeCloseTo(0.9, 6);
    expect(fresh.diseaseLevel).toBeCloseTo(0.9, 6);
  });

  test('a critical zone raises the wake-worthy stress alert with an enabling tool', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const stressed = {
      ...base,
      fields: [
        {
          ...field,
          zones: [
            {
              id: 'Z-STRESS',
              acres: 5,
              pestLevel: ZONE_STRESS_CRITICAL_LEVEL,
            },
          ],
        },
      ] as typeof base.fields,
    };
    const alert = buildZoneAlerts(stressed).find(
      (candidate) => candidate.id === `ZONE_STRESS_ALERT:${field.id}:Z-STRESS`,
    );
    expect(alert).toBeDefined();
    expect(alert?.severity).toBe('critical');
    expect(alert?.enablingTool).toBe('scout_field');
  });
});
