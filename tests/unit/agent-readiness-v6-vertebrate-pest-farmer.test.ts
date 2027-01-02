/** v6 vertebrate-pest-farmer remediation regressions (M-62-1, VP-62-1..7). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { pestCropValueCentsPerAcre } from '../../src/farmbench/engine/pests.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  WILDLIFE_CONTROLS,
  WILDLIFE_IDS,
  wildlifeFieldFactor,
  wildlifeObservedDamageBreakdown,
  wildlifeTreatmentDecision,
} from '../../src/farmbench/engine/wildlife.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { MAX_OWNER_WORK_HOURS_PER_DAY } from '../../src/farmbench/tools/registry/info-common.ts';

const catalog = await loadCatalogBundle();

function catalogValue(cropId: string): number | undefined {
  return pestCropValueCentsPerAcre(
    catalog.crops.crops.find((crop) => crop.id === cropId),
  );
}

/** A session with a planted field at a fixed run day. */
async function wildlifeSession(seed: string, day: number, cropId = 'corn') {
  const run = await createRun({ seed, catalog });
  const stand = createCropStand({
    cropId,
    baseTempC: 10,
    upperTempC: 30,
    gddTarget: 1000,
    plantingDay: 1,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 200,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 500,
      harvestCostCentsPerUnit: 100,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
  return createSession({
    ...run,
    state: {
      ...run.state,
      clock: {
        yearIndex: 0,
        day,
        phase: 'morning' as const,
        ticks: (day - 1) * 4,
      },
      fields: run.state.fields.map((field) =>
        field.id === 'F-001' ? { ...field, cropStand: stand } : field,
      ),
    },
  });
}

/** Writes a fresh observation onto F-001 with exact values. */
function seedObservation(
  session: Awaited<ReturnType<typeof wildlifeSession>>,
  values: Record<string, number>,
) {
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      fields: session.run.state.fields.map((field) =>
        field.id === 'F-001'
          ? {
              ...field,
              wildlife: {
                controls: field.wildlife?.controls ?? [],
                observations: [
                  {
                    id: 'WS-SEED',
                    yearIndex: session.run.state.clock.yearIndex,
                    day: session.run.state.clock.day,
                    values,
                  },
                ],
              },
            }
          : field,
      ),
    },
  };
}

function advanceDays(
  session: Awaited<ReturnType<typeof wildlifeSession>>,
  days: number,
) {
  const day = session.run.state.clock.day + days;
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: {
        ...session.run.state.clock,
        day,
        ticks: (day - 1) * 4,
      },
    },
  };
}

describe('v6 vertebrate-pest-farmer', () => {
  test('M-62-1: status exposes the named species damage share driving the factor', async () => {
    const session = await wildlifeSession('v6-m621', 200);
    const scouted = await invokeTool(session, 'scout_wildlife', {
      fieldId: 'F-001',
    });
    expect(scouted.code).toBe('OK');
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const breakdown = wildlifeObservedDamageBreakdown(
      field,
      session.run.state.clock,
    );
    expect(breakdown.species.length).toBeGreaterThan(0);
    expect(breakdown.totalDamageShare).toBeGreaterThan(0);
    expect(
      breakdown.species.every((row) => WILDLIFE_IDS.includes(row.speciesId)),
    ).toBe(true);
    const status = await invokeTool(session, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    const data = status.data as Record<string, unknown>;
    // The advisory factor is derived from the fresh noisy sighting, never
    // from the hidden seeded draw the settlement applies.
    expect(data['fieldDamageFactor']).toBe(breakdown.factor);
    expect(data['damageShare']).toBe(breakdown.totalDamageShare);
    expect(data['damageBreakdown']).toEqual(breakdown.species);
    // The driving species' share falls when its control is installed.
    const topSpecies = [...breakdown.species].sort(
      (left, right) => right.damageShare - left.damageShare,
    )[0];
    if (topSpecies === undefined) throw new TypeError('no species row');
    const controlId = (
      Object.entries(WILDLIFE_CONTROLS) as readonly [
        keyof typeof WILDLIFE_CONTROLS,
        (typeof WILDLIFE_CONTROLS)[keyof typeof WILDLIFE_CONTROLS],
      ][]
    ).find(([, control]) =>
      (control.targetIds as readonly string[]).includes(topSpecies.speciesId),
    )?.[0];
    if (controlId === undefined) throw new TypeError('no targeting control');
    const installed = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId,
      advisory_only: true,
    });
    expect(installed.code).toBe('OK');
    const after = await invokeTool(session, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    const afterData = after.data as Record<string, unknown>;
    expect(afterData['damageShare'] as number).toBeLessThan(
      breakdown.totalDamageShare,
    );
    expect(
      (afterData['fieldDamageFactor'] as number) >= 1 - 0.18 - Number.EPSILON,
    ).toBe(true);
  });

  test('VP-62-1: advisory_only and enforce_payback booleans are honoured and echoed', async () => {
    const session = await wildlifeSession('v6-vp621', 110);
    seedObservation(session, {
      deer: 0,
      goose: 0,
      crow: 0,
      vole: 0,
      rabbit: 0,
    });
    const refused = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'deer_fence',
    });
    expect(refused.code).toBe('BELOW_ECONOMIC_THRESHOLD');

    const advisory = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'deer_fence',
      advisory_only: true,
    });
    expect(advisory.code).toBe('OK');
    const advisoryData = advisory.data as Record<string, unknown>;
    expect(advisoryData['advisoryOnly']).toBe(true);
    expect(advisoryData['enforcePayback']).toBe(false);
    expect(advisoryData['economicPaybackAdvisoryOnly']).toBe(true);

    const noEnforce = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'repellent',
      enforce_payback: false,
    });
    expect(noEnforce.code).toBe('OK');
    const noEnforceData = noEnforce.data as Record<string, unknown>;
    expect(noEnforceData['enforcePayback']).toBe(false);
    expect(noEnforceData['advisoryOnly']).toBe(false);
  });

  test('VP-62-2: stale status omits recommendations and never leaks hidden pressure', async () => {
    const session = await wildlifeSession('v6-vp622', 200);
    seedObservation(session, {
      deer: 0.4,
      goose: 0,
      crow: 0,
      vole: 0,
      rabbit: 0,
    });
    advanceDays(session, 31);
    const status = await invokeTool(session, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    expect(status.code).toBe('OK');
    const data = status.data as Record<string, unknown>;
    expect(data['observedPressure']).toBeNull();
    expect(data['staleObservation']).toBe(true);
    expect(data['recommendations']).toBeUndefined();
    expect(data['staleRecommendations']).toMatchObject({
      reason: 'stale-sighting',
      enablingTool: 'scout_wildlife',
    });
  });

  test('VP-62-3: payback prices the field crop catalog value and labels the fallback', async () => {
    const values = { deer: 0.8, goose: 0, crow: 0, vole: 0, rabbit: 0 };
    const cornSession = await wildlifeSession('v6-vp623', 200, 'corn');
    seedObservation(cornSession, values);
    const wheatSession = await wildlifeSession(
      'v6-vp623-wheat',
      200,
      'winter_wheat',
    );
    seedObservation(wheatSession, values);
    const cornStatus = await invokeTool(cornSession, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    const wheatStatus = await invokeTool(wheatSession, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    const cornData = cornStatus.data as Record<string, unknown>;
    const wheatData = wheatStatus.data as Record<string, unknown>;
    expect(cornData['cropValueCentsPerAcre']).toBe(catalogValue('corn'));
    expect(cornData['cropValueBasis']).toBe('catalog');
    expect(wheatData['cropValueCentsPerAcre']).toBe(
      catalogValue('winter_wheat'),
    );
    const cornDeer = (
      cornData['recommendations'] as readonly {
        controlId: string;
        economicThreshold: number;
      }[]
    ).find((row) => row.controlId === 'deer_fence');
    const wheatDeer = (
      wheatData['recommendations'] as readonly {
        controlId: string;
        economicThreshold: number;
      }[]
    ).find((row) => row.controlId === 'deer_fence');
    expect(cornDeer?.economicThreshold).not.toBe(wheatDeer?.economicThreshold);
    const expected = wildlifeTreatmentDecision(
      WILDLIFE_CONTROLS.deer_fence,
      0.8,
      catalogValue('corn'),
      values,
      undefined,
      'corn',
    );
    expect(cornDeer?.economicThreshold).toBe(expected.economicThreshold);

    // A field with no planted crop falls back to the labeled provisional value.
    const fallbackSession = await wildlifeSession('v6-vp623-fallback', 200);
    fallbackSession.run = {
      ...fallbackSession.run,
      state: {
        ...fallbackSession.run.state,
        fields: fallbackSession.run.state.fields.map((field) => {
          if (field.id !== 'F-001') return field;
          const { cropStand: _cropStand, ...rest } = field;
          return rest;
        }),
      },
    };
    const fallback = await invokeTool(fallbackSession, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    const fallbackData = fallback.data as Record<string, unknown>;
    expect(fallbackData['cropValueBasis']).toBe('provisional_flat_proxy');
    expect(fallbackData['cropValueCentsPerAcre']).toBe(100_000);
  });

  test('VP-62-4: scouting charges owner hours, gates on the ceiling and echoes noise aliases', async () => {
    const session = await wildlifeSession('v6-vp624', 200);
    const scouted = await invokeTool(session, 'scout_wildlife', {
      fieldId: 'F-001',
      noise_multiplier: 1.5,
    });
    expect(scouted.code).toBe('OK');
    const data = scouted.data as Record<string, unknown>;
    expect(data['ownerHours'] as number).toBeGreaterThan(0);
    expect(data['noiseMultiplier']).toBe(1.5);
    expect(data['ignoredArgs']).toBeUndefined();

    const capped = await wildlifeSession('v6-vp624b', 200);
    const wellbeing = capped.run.state.extendedSystems?.wellbeing;
    capped.run = {
      ...capped.run,
      state: {
        ...capped.run.state,
        extendedSystems: {
          ...capped.run.state.extendedSystems,
          wellbeing: {
            ...(wellbeing ?? {}),
            workedHoursToday: MAX_OWNER_WORK_HOURS_PER_DAY,
          } as NonNullable<typeof wellbeing>,
        },
      } as FarmState['extendedSystems'],
    };
    const refused = await invokeTool(capped, 'scout_wildlife', {
      fieldId: 'F-001',
    });
    expect(refused.code).toBe('NO_OPERATOR');
  });

  test('VP-62-5: install response keeps controlId as the profile id and reports recordId', async () => {
    const session = await wildlifeSession('v6-vp625', 200);
    seedObservation(session, {
      deer: 0.9,
      goose: 0,
      crow: 0,
      vole: 0,
      rabbit: 0,
    });
    const installed = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'deer_fence',
      advisory_only: true,
    });
    expect(installed.code).toBe('OK');
    const data = installed.data as Record<string, unknown>;
    expect(data['controlId']).toBe('deer_fence');
    expect(data['recordId']).toMatch(/^WC-\d{3}$/);
    const status = await invokeTool(session, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    const controls = (
      status.data as {
        controls: readonly { id: string; controlId: string }[];
      }
    ).controls;
    expect(controls[0]).toMatchObject({
      id: data['recordId'],
      controlId: 'deer_fence',
    });
  });

  test('VP-62-6: pruned wildlife ids are not reissued and invariants reject duplicates', async () => {
    const session = await wildlifeSession('v6-vp626', 200);
    const first = await invokeTool(session, 'scout_wildlife', {
      fieldId: 'F-001',
    });
    expect(first.code).toBe('OK');
    const firstField = session.run.state.fields.find(
      (candidate) => candidate.id === 'F-001',
    );
    expect(firstField?.wildlife?.observations.at(-1)?.id).toBe('WS-001');
    advanceDays(session, 31);
    const second = await invokeTool(session, 'scout_wildlife', {
      fieldId: 'F-001',
    });
    expect(second.code).toBe('OK');
    const secondField = session.run.state.fields.find(
      (candidate) => candidate.id === 'F-001',
    );
    expect(secondField?.wildlife?.observations.length).toBe(1);
    expect(secondField?.wildlife?.observations[0]?.id).toBe('WS-002');
    expect(session.run.state.wildlifeObservationSequence).toBe(2);

    const field = secondField;
    if (field === undefined || field.wildlife === undefined) {
      throw new TypeError('no wildlife field');
    }
    const duplicate = {
      ...session.run.state,
      fields: [...session.run.state.fields, { ...field, id: 'F-002' }],
    };
    expect(() => assertStateInvariants(duplicate)).toThrow();
  });

  test('VP-62-7: the four-control cap binds and expired slots reopen', async () => {
    const session = await wildlifeSession('v6-vp627', 200);
    const controlIds = Object.keys(
      WILDLIFE_CONTROLS,
    ) as (keyof typeof WILDLIFE_CONTROLS)[];
    expect(controlIds.length).toBeGreaterThan(4);
    const firstFour = controlIds.slice(0, 4);
    for (const controlId of firstFour) {
      const installed = await invokeTool(session, 'install_wildlife_control', {
        fieldId: 'F-001',
        controlId,
        advisory_only: true,
      });
      expect(installed.code).toBe('OK');
    }
    const overCap = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: controlIds[4],
      advisory_only: true,
    });
    expect(overCap.code).toBe('RECORD_CAP_EXCEEDED');
    const duplicate = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'deer_fence',
      advisory_only: true,
    });
    expect(duplicate.code).toBe('DUPLICATE_CONTROL');
    const status = await invokeTool(session, 'get_wildlife_status', {
      fieldId: 'F-001',
    });
    expect(
      (status.data as { controls: readonly unknown[] }).controls.length,
    ).toBe(4);
    advanceDays(session, 31);
    const reinstalled = await invokeTool(session, 'install_wildlife_control', {
      fieldId: 'F-001',
      controlId: 'repellent',
      advisory_only: true,
    });
    expect(reinstalled.code).toBe('OK');
  });

  test('VP-62-3: a higher crop value lowers the payback pressure threshold', () => {
    const cheap = wildlifeTreatmentDecision(
      WILDLIFE_CONTROLS.deer_fence,
      0.4,
      catalogValue('winter_wheat'),
    );
    const expensive = wildlifeTreatmentDecision(
      WILDLIFE_CONTROLS.deer_fence,
      0.4,
      catalogValue('corn'),
    );
    expect(expensive.economicThreshold).toBeLessThan(cheap.economicThreshold);
    expect(expensive.preventableLossCentsPerAcre).toBeGreaterThan(
      cheap.preventableLossCentsPerAcre,
    );
  });
});
