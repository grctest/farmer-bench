/** Acceptance regressions for caller-proof manure/setback gates and graded-lot spoilage. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  MANURE_PROFILES,
  manureVarianceActive,
} from '../../src/farmbench/engine/manure-application.ts';
import {
  applyFinishedCompost,
  manureAlerts,
} from '../../src/farmbench/engine/manure-storage.ts';
import { advancePostharvestNight } from '../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  gradedLotSaleGate,
  isGradedLotId,
} from '../../src/farmbench/engine/value-added-processing.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { withManureSpreader } from '../helpers/manure-spreader.ts';

// @lat: [[unit-engine#Engine unit tests#Manure fix acceptance]]
const catalog = await loadCatalogBundle();

/** Herd whose liquid manure is subject to the calibrated winter rule. */
function dairyHerd(): HerdState {
  return {
    id: 'H-DAIRY',
    speciesId: 'dairy_cow',
    head: 100,
    valueCents: 10_000_000,
    feedReserveKg: 5_000,
    feedReserveValueCents: 100_000,
    waterReserveL: 5_000,
    healthPct: 100,
    productUnits: 0,
    manureKg: 5_000,
    housing: 'confined',
  };
}

/** Session on a winter day with a liquid CFO above 500 AU. */
async function winterSession(seed: string, withVariance: boolean) {
  const session = createSession(await createRun({ seed }));
  const state = session.run.state;
  session.run = {
    ...session.run,
    state: withManureSpreader({
      ...state,
      clock: clockAtTick((0 * 365 + 350 - 1) * 4),
      livestock: [dairyHerd()],
      fields: state.fields.map((field) => ({
        ...field,
        soil: { ...field.soil, temperatureC: -1 },
        distanceToWaterM: 10,
        distanceToWellM: 10,
        distanceToHouseM: 10,
      })),
      extendedSystems: {
        ...state.extendedSystems,
        compliance: {
          ...state.extendedSystems?.compliance,
          filings: state.extendedSystems?.compliance?.filings ?? 0,
          manureFacilities: [
            {
              instanceId: 'MF-DAIRY',
              facilityId: 'facility_dairy_freestall_large',
            },
            {
              instanceId: 'MF-SWINE',
              facilityId: 'facility_swine_finisher_commercial',
            },
          ],
          manureApplicationRecords:
            state.extendedSystems?.compliance?.manureApplicationRecords ?? [],
        },
        ...(withVariance
          ? {
              manureVariances: [
                {
                  id: 'VAR-TEST',
                  issuedYearIndex: state.clock.yearIndex,
                  issuedDay: 1,
                  kind: 'emergency_dnr_variance' as const,
                },
              ],
            }
          : {}),
      },
    }),
  };
  return session;
}

describe('manure fixes: setback and winter gates are state-derived', () => {
  test('a state-issued variance is the only recognised exemption', () => {
    const base = buildStartingState(catalog);
    expect(manureVarianceActive(base, base.clock.yearIndex)).toBe(false);
    const issued: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        manureVariances: [
          {
            id: 'VAR-1',
            issuedYearIndex: base.clock.yearIndex,
            issuedDay: 1,
            kind: 'emergency_dnr_variance',
          },
        ],
      },
    };
    expect(manureVarianceActive(issued, issued.clock.yearIndex)).toBe(true);
    expect(manureVarianceActive(issued, issued.clock.yearIndex + 1)).toBe(
      false,
    );
  });

  test('caller variance and setback flags are ignored and echoed', async () => {
    const session = await winterSession('winter-caller-flags', false);
    const result = await invokeTool(session, 'apply_manure', {
      herdId: 'H-DAIRY',
      fieldId: session.run.state.fields[0]?.id ?? 'F-001',
      manureKg: 1_000,
      acres: 1,
      applicationMethod: 'immediate_incorporation',
      emergencyDnrVariance: true,
      waterClass: 'high_quality',
      incorporatedWithin24hSameDate: true,
      permanentVegetatedBufferFt: 100,
      animalUnitCapacity: 1,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      ignoredArgs: string[];
      warnings?: string[];
      efficacyFactor: number;
    };
    expect(data.ignoredArgs).toEqual(
      expect.arrayContaining([
        'animalUnitCapacity',
        'emergencyDnrVariance',
        'waterClass',
        'incorporatedWithin24hSameDate',
        'permanentVegetatedBufferFt',
      ]),
    );
    expect((data.warnings ?? []).some((w) => w.startsWith('winter_rule'))).toBe(
      true,
    );
    expect(data.efficacyFactor).toBeLessThan(1);
    expect(winterSession).toBeDefined();
  });

  test('a recorded variance lifts the winter efficacy cut', async () => {
    const session = await winterSession('winter-issued-variance', true);
    const result = await invokeTool(session, 'apply_manure', {
      herdId: 'H-DAIRY',
      fieldId: session.run.state.fields[0]?.id ?? 'F-001',
      manureKg: 1_000,
      acres: 1,
      applicationMethod: 'immediate_incorporation',
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      warnings?: string[];
      winterRuleAssessment?: { emergencyVariance: boolean };
    };
    expect((data.warnings ?? []).some((w) => w.startsWith('winter_rule'))).toBe(
      false,
    );
    expect(data.winterRuleAssessment?.emergencyVariance).toBe(true);
    expect(MANURE_PROFILES.dairy_liquid_slurry).toBeDefined();
  });
});

describe('manure fixes: compost feedstock and shared gates', () => {
  test('finished compost uses its feedstock species and honours a setback breach', async () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const stage = (speciesId: string): FarmState => ({
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              distanceToWaterM: 0,
              distanceToWellM: 0,
              distanceToHouseM: 0,
            }
          : candidate,
      ),
      extendedSystems: {
        ...base.extendedSystems,
        manureStorage: {
          facilities: [],
          hauls: [],
          windrows: [
            {
              id: 'COMPOST-SPECIES',
              facilityId: 'MF-ANY',
              builtYearIndex: base.clock.yearIndex,
              builtDay: base.clock.day - 70,
              feedstockKg: 10_000,
              turnCount: 3,
              temperatureC: 50,
              cured: true,
              lastTurnDay: base.clock.day - 10,
              feedstockSpeciesId: speciesId,
              finishedKg: 5_500,
              lostKg: 4_500,
            },
          ],
        },
      },
    });
    const dairy = applyFinishedCompost(
      stage('dairy_cow'),
      'COMPOST-SPECIES',
      field.id,
      base.clock,
    );
    const beef = applyFinishedCompost(
      stage('beef_cow_calf'),
      'COMPOST-SPECIES',
      field.id,
      base.clock,
    );
    expect(dairy.ok).toBe(true);
    expect(beef.ok).toBe(true);
    if (!dairy.ok || !beef.ok) throw new TypeError('compost apply failed');
    const dairyN = (
      dairy.data.nutrients as { nitrogenKgHa?: number } | undefined
    )?.nitrogenKgHa;
    const beefN = (beef.data.nutrients as { nitrogenKgHa?: number } | undefined)
      ?.nitrogenKgHa;
    expect(dairyN).toBeDefined();
    expect(beefN).toBeDefined();
    expect(dairyN).not.toBe(beefN);
    expect(dairy.data.efficacyFactor).toBeLessThanOrEqual(0.5);
    expect(dairy.data.finishedKg).toBe(5_500);
    expect(dairy.data.lostKg).toBe(4_500);
    const violations =
      dairy.state.extendedSystems?.compliance?.violations ?? [];
    expect(violations.some((row) => row.kind === 'manure_runoff')).toBe(true);
    expect(manureAlerts(stage('dairy_cow'))).toBeDefined();
  });
});

describe('manure fixes: graded-lot shelf life', () => {
  test('a dated graded lot is haircut once and blocked at sale', async () => {
    const base = buildStartingState(catalog);
    const gradedId = 'LOT-HELD-GRADED';
    const staged: FarmState = {
      ...base,
      inventory: [
        {
          id: gradedId,
          productId: 'potato',
          quantity: 100,
          unit: 'kg',
          valueCents: 100_000,
          grade: 'A',
          gradedAtYearIndex: base.clock.yearIndex,
          gradedAtDay: base.clock.day,
          gradedShelfLifeDays: 7,
          gradedSpoiled: false,
        } as FarmState['inventory'][number],
        ...base.inventory,
      ],
    };
    expect(isGradedLotId(gradedId)).toBe(true);
    const later = { ...base.clock, day: base.clock.day + 7 };
    const spoiled = advancePostharvestNight(staged, later);
    expect(
      spoiled.inventory.find((lot) => lot.id === gradedId)?.valueCents,
    ).toBe(40_000);
    const writeDowns = spoiled.ledger.postings.filter((posting) =>
      posting.memo.includes('shelf-life write-down'),
    );
    expect(writeDowns).toHaveLength(1);
    const twice = advancePostharvestNight(spoiled, later);
    expect(twice.ledger.postings).toHaveLength(spoiled.ledger.postings.length);
    const spoiledLot = twice.inventory.find((lot) => lot.id === gradedId);
    if (spoiledLot === undefined) throw new TypeError('graded lot disappeared');
    const blocked = gradedLotSaleGate(twice, spoiledLot, later);
    expect(blocked).toBe('EXPIRED_PRODUCT');
  });
});
