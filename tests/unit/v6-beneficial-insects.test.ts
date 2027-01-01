/** v6 beneficial-insects-farmer regression suite (BI-01 … BI-09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  createAgronomySystem,
  fieldPestQuality,
} from '../../src/farmbench/engine/agronomy.ts';
import {
  beneficialInputProductId,
  releaseBeneficials,
} from '../../src/farmbench/engine/beneficials.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { createFlowerCuttingState } from '../../src/farmbench/engine/flower-contract.ts';
import {
  activeGreenhouseBeneficialReleases,
  releaseGreenhouseBeneficials,
} from '../../src/farmbench/engine/greenhouse-climate.ts';
import { PEST_PROFILES } from '../../src/farmbench/engine/pests.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { opportunityAvailabilityReport } from '../../src/farmbench/engine/profit-opportunities.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertHistoryAndGradedLots } from '../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../src/farmbench/engine/tick.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'v6-beneficial-insects';

function stand(cropId: string) {
  const cropRow = catalog.crops.crops.find((item) => item.id === cropId);
  const cutting = cropRow?.cutting;
  const base = createCropStand({
    cropId,
    baseTempC: 10,
    gddTarget: 1200,
    plantingDay: 60,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 50,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual' as const,
      referencePriceCentsPerUnit: 1000,
      harvestCostCentsPerUnit: 100,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
  return {
    ...base,
    ...(cutting === undefined
      ? {}
      : {
          flowerCutting: createFlowerCuttingState({
            expectedCutsPerYear: cutting.expected_cuts_per_year,
            windows: structuredClone(cutting.windows),
            yearIndex: 0,
            day: 100,
          }),
        }),
    stage: 'vegetative' as const,
    gddAccrued: 150,
  };
}

function withStand(
  state: FarmState,
  cropId: string,
  patch: Partial<FarmState['fields'][number]> = {},
): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  return {
    ...state,
    fields: [
      { ...field, cropStand: stand(cropId), ...patch },
      ...state.fields.slice(1),
    ],
  };
}

describe('BI-03 whole-field settlement credits every pressured guild', () => {
  test('a release for any pressured guild lowers the pest quality', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const atNight: FarmState = {
      ...base,
      clock: { ...base.clock, day: 100, phase: 'night' },
    };
    const control = runTick(
      atNight,
      [createAgronomySystem(10)],
      { seed: SEED },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    const released = releaseBeneficials(
      atNight,
      'F-001',
      'lady_beetle',
      atNight.clock,
    );
    expect(released.ok).toBe(true);
    if (!released.ok) return;
    const withRelease = runTick(
      released.state,
      [createAgronomySystem(10)],
      { seed: SEED },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    const controlRecord = control.fields[0]?.cropStand?.qualityHistory.at(-1);
    const releasedRecord =
      withRelease.fields[0]?.cropStand?.qualityHistory.at(-1);
    expect(controlRecord?.pestQuality).toBeDefined();
    expect(releasedRecord?.pestQuality ?? 0).toBeGreaterThan(
      controlRecord?.pestQuality ?? 0,
    );
  }, 30_000);

  test('a release for the settled guild lowers the pest quality', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const atNight: FarmState = {
      ...base,
      clock: { ...base.clock, day: 100, phase: 'night' },
      fields: base.fields.map((field) =>
        field.id === 'F-001' && field.cropStand !== undefined
          ? {
              ...field,
              cropStand: { ...field.cropStand, stage: 'grain_fill' as const },
            }
          : field,
      ),
    };
    const control = runTick(
      atNight,
      [createAgronomySystem(10)],
      { seed: SEED },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    const released = releaseBeneficials(
      atNight,
      'F-001',
      'predatory_mite',
      atNight.clock,
    );
    if (!released.ok) throw new Error(released.code);
    const next = runTick(
      released.state,
      [createAgronomySystem(10)],
      { seed: SEED },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    const controlQuality =
      control.fields[0]?.cropStand?.qualityHistory.at(-1)?.pestQuality ?? 0;
    const releasedQuality =
      next.fields[0]?.cropStand?.qualityHistory.at(-1)?.pestQuality ?? 0;
    expect(releasedQuality).toBeGreaterThan(controlQuality);
  }, 30_000);
});

describe('BI-01 lot-backed release writes down inventory instead of double-charging', () => {
  test('consuming one lot unit reduces quantity and valueCents proportionally', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const productId = beneficialInputProductId('lady_beetle');
    const state: FarmState = {
      ...base,
      inventory: [
        {
          id: 'LOT-BEN-1',
          productId,
          quantity: 2,
          unit: 'each',
          valueCents: 3600,
        },
      ],
    };
    const result = releaseBeneficials(
      state,
      'F-001',
      'lady_beetle',
      state.clock,
      {
        lotId: 'LOT-BEN-1',
      },
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const lot = result.state.inventory.find((item) => item.id === 'LOT-BEN-1');
    expect(lot?.quantity).toBe(1);
    expect(lot?.valueCents).toBe(1800);
    // The release was priced at 40 acres × 1,800¢; the lot paid 1,800¢ of it.
    const fullCost = 40 * 1800;
    expect(result.costCents).toBe(fullCost);
    expect(result.state.finance.cashCents).toBe(
      state.finance.cashCents - (fullCost - 1800),
    );
  });

  test('the last lot unit zeroes value so a depleted lot carries no NAV', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const productId = beneficialInputProductId('lady_beetle');
    const state: FarmState = {
      ...base,
      inventory: [
        {
          id: 'LOT-BEN-LAST',
          productId,
          quantity: 1,
          unit: 'each',
          valueCents: 1800,
        },
      ],
    };
    const result = releaseBeneficials(
      state,
      'F-001',
      'lady_beetle',
      state.clock,
      {
        lotId: 'LOT-BEN-LAST',
      },
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const lot = result.state.inventory.find(
      (item) => item.id === 'LOT-BEN-LAST',
    );
    expect(lot?.quantity).toBe(0);
    expect(lot?.valueCents).toBe(0);
    expect(() => assertHistoryAndGradedLots(result.state)).not.toThrow();
  });

  test('a mismatched or missing lot is refused without mutating inventory', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const state: FarmState = {
      ...base,
      inventory: [
        {
          id: 'LOT-BEN-1',
          productId: beneficialInputProductId('lady_beetle'),
          quantity: 2,
          unit: 'each',
          valueCents: 3600,
        },
      ],
    };
    const missing = releaseBeneficials(
      state,
      'F-001',
      'lady_beetle',
      state.clock,
      {
        lotId: 'LOT-NOPE',
      },
    );
    expect(missing).toEqual({ ok: false, code: 'INSUFFICIENT_INVENTORY' });
    // A different product's lot is refused and left untouched.
    const mismatched: FarmState = {
      ...state,
      inventory: [
        {
          id: 'LOT-OTHER',
          productId: beneficialInputProductId('lacewing'),
          quantity: 2,
          unit: 'each',
          valueCents: 4000,
        },
      ],
    };
    expect(
      releaseBeneficials(mismatched, 'F-001', 'lady_beetle', mismatched.clock, {
        lotId: 'LOT-OTHER',
      }),
    ).toEqual({ ok: false, code: 'INSUFFICIENT_INVENTORY' });
    // An empty lot is refused without touching its value.
    const lot = state.inventory[0];
    if (lot === undefined) throw new Error('missing lot');
    const empty: FarmState = {
      ...state,
      inventory: [{ ...lot, quantity: 0, valueCents: 0 }],
    };
    expect(
      releaseBeneficials(empty, 'F-001', 'lady_beetle', empty.clock, {
        lotId: 'LOT-BEN-1',
      }),
    ).toEqual({ ok: false, code: 'INSUFFICIENT_INVENTORY' });
    expect(mismatched.inventory[0]?.valueCents).toBe(4000);
  });

  test('a zero-quantity beneficial lot must carry zero value', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      inventory: [
        {
          id: 'LOT-BEN-EMPTY',
          productId: 'beneficial:lady_beetle',
          quantity: 0,
          unit: 'each',
          valueCents: 1800,
        },
      ],
    };
    expect(() => assertHistoryAndGradedLots(state)).toThrow(
      /carries value with no units left/,
    );
  });
});

describe('BI-02 protected crops have beneficial targets', () => {
  test('manage_greenhouse action=beneficials succeeds on protected cut flowers', () => {
    const base = withStand(buildStartingState(catalog), 'cut_flowers', {
      protectedStructure: {
        kind: 'greenhouse',
        installedYearIndex: 0,
        installedDay: 1,
      },
    });
    const tool = findTool('manage_greenhouse');
    if (tool === undefined) throw new Error('missing manage_greenhouse');
    const enabled = tool.invoke(
      base,
      { action: 'enable', fieldId: 'F-001' },
      { seed: SEED, catalog },
    );
    expect(enabled.code).toBe('OK');
    const cashBefore = enabled.state.finance.cashCents;
    const released = tool.invoke(
      enabled.state,
      {
        action: 'beneficials',
        fieldId: 'F-001',
        beneficialId: 'predatory_mite',
      },
      { seed: SEED, catalog },
    );
    expect(released.code).toBe('OK');
    expect(released.state.finance.cashCents).toBeLessThan(cashBefore);
  });

  test('a crop with no targeted guild is still refused before charging', async () => {
    const run = await createRun({ seed: 'v6-bi02-neg' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const prepared: FarmState = {
      ...run.state,
      fields: [
        {
          ...field,
          protectedStructure: {
            kind: 'greenhouse',
            installedYearIndex: run.state.clock.yearIndex,
            installedDay: run.state.clock.day,
          },
          cropStand: stand('winter_wheat'),
        } as typeof field,
        ...run.state.fields.slice(1),
      ],
    };
    const session = createSession({ ...run, state: prepared });
    await invokeTool(session, 'manage_greenhouse', {
      action: 'enable',
      fieldId: field.id,
    });
    const cashBefore = session.run.state.finance.cashCents;
    const refused = await invokeTool(session, 'manage_greenhouse', {
      action: 'beneficials',
      fieldId: field.id,
      beneficialId: 'predatory_mite',
    });
    expect(refused.code).toBe('INCOMPATIBLE_BENEFICIAL');
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
  });
});

describe('BI-04 release pricing scales to protected cover', () => {
  test('a 1-acre greenhouse on 40 acres is charged one covered acre', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = withStand(base, 'soybean', {
      acres: 40,
      protectedStructure: {
        kind: 'greenhouse',
        installedYearIndex: base.clock.yearIndex,
        installedDay: base.clock.day,
      },
    });
    const result = releaseBeneficials(
      state,
      field.id,
      'lady_beetle',
      state.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    // 1 covered acre × 1,800¢/acre, not 40 × 1,800.
    expect(result.costCents).toBe(1800);
  });

  test('the greenhouse disease penalty scales to the covered share in settlement', () => {
    const base: FarmState = {
      ...withStand(buildStartingState(catalog), 'soybean'),
      clock: {
        ...buildStartingState(catalog).clock,
        day: 100,
        phase: 'night',
      },
    };
    const evaluate = (state: FarmState) =>
      runTick(state, [createAgronomySystem(10)], { seed: SEED }, undefined, {
        allowPartialSystems: true,
        validate: false,
      }).fields[0]?.cropStand?.qualityHistory.at(-1)?.pestQuality ?? 0;
    const control = evaluate(base);
    const wide = base.fields.map((field) => ({ ...field, acres: 40 }));
    const first = wide[0];
    if (first === undefined) throw new Error('missing field');
    const humid: FarmState = {
      ...base,
      fields: [
        {
          ...first,
          protectedStructure: {
            kind: 'greenhouse',
            installedYearIndex: 0,
            installedDay: 1,
          },
          greenhouseClimate: {
            mode: 'closed',
            setpointC: 18,
            humidityPct: 98,
            degreeHours: 0,
            stickyCount: 0,
            lastScoutDay: 100,
            beneficialReleases: 0,
            beneficialReleaseRecords: [],
          },
        },
        ...wide.slice(1),
      ] as FarmState['fields'],
    };
    const protectedQuality = evaluate(humid);
    expect(protectedQuality).toBeLessThan(control);
    // The 1-acre cover of 40 must not divide the whole field by the full factor.
    expect(protectedQuality).toBeGreaterThan(control * 0.7);
  }, 30_000);
});

describe('BI-05 greenhouse release records winter-kill at the year boundary', () => {
  const climate = {
    mode: 'closed' as const,
    setpointC: 18,
    humidityPct: 70,
    degreeHours: 0,
    stickyCount: 0,
    lastScoutDay: 1,
    beneficialReleases: 0,
    beneficialReleaseRecords: [] as readonly {
      readonly releasedOrdinal: number;
      readonly expiresOrdinal: number;
    }[],
  };

  test('a release expires inside the same year and carries across days', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 100 },
      fields: [
        { ...field, greenhouseClimate: climate },
        ...base.fields.slice(1),
      ],
    };
    const released = releaseGreenhouseBeneficials(state, field.id);
    expect(released.ok).toBe(true);
    if (!released.ok) return;
    const nextClimate = released.state.fields.find(
      (item) => item.id === field.id,
    )?.greenhouseClimate;
    if (nextClimate === undefined) throw new Error('missing climate');
    expect(
      activeGreenhouseBeneficialReleases(nextClimate, {
        ...state.clock,
        day: 128,
      }),
    ).toHaveLength(1);
    expect(
      activeGreenhouseBeneficialReleases(nextClimate, {
        ...state.clock,
        day: 129,
      }),
    ).toHaveLength(0);
  });

  test("a December release is inactive on New Year's Day", () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 365 },
      fields: [
        { ...field, greenhouseClimate: climate },
        ...base.fields.slice(1),
      ],
    };
    const released = releaseGreenhouseBeneficials(state, field.id);
    expect(released.ok).toBe(true);
    if (!released.ok) return;
    const nextClimate = released.state.fields.find(
      (item) => item.id === field.id,
    )?.greenhouseClimate;
    if (nextClimate === undefined) throw new Error('missing climate');
    expect(
      activeGreenhouseBeneficialReleases(nextClimate, {
        ...state.clock,
        yearIndex: 1,
        day: 1,
      }),
    ).toHaveLength(0);
  });
});

describe('BI-06 release ids are not recycled after pruning', () => {
  test('a second-season release gets a fresh id after the first is pruned', () => {
    const base = withStand(buildStartingState(catalog), 'soybean');
    const first = releaseBeneficials(base, 'F-001', 'lady_beetle', {
      yearIndex: 0,
      day: 1,
      ticks: 1,
      phase: 'morning',
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.releaseId).toBe('BEN-001');
    const second = releaseBeneficials(first.state, 'F-001', 'lady_beetle', {
      yearIndex: 1,
      day: 1,
      ticks: 1461,
      phase: 'morning',
    });
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.releaseId).toBe('BEN-002');
    expect(second.state.beneficialReleaseSequence).toBe(2);
  });
});

describe('BI-07 no-release quality is bit-identical', () => {
  test('factor 1 short-circuits instead of round-tripping through 1 - (1 - q)', () => {
    const quality = fieldPestQuality(
      'v6-bi07',
      100,
      'F-001',
      'potato',
      50,
      false,
      false,
      false,
      false,
      0,
      0,
      1,
      1,
      1,
      1,
      PEST_PROFILES.potato_late_blight,
      'vegetative',
      { pressureOverride: { weeds: 0.1, insects: 0.1, disease: 0.1 } },
    );
    expect(quality).toBe(0.9);
  });
});

describe('BI-09 beneficials opportunity requires a field with a target guild', () => {
  test('the opening state does not advertise beneficials under strict availability', () => {
    const opening = buildStartingState(catalog);
    const report = opportunityAvailabilityReport(opening, {
      strictAvailability: true,
    });
    expect(report.find((row) => row.id === 'beneficials')?.available).toBe(
      false,
    );
  });

  test('a planted soybean field with cash advertises beneficials', () => {
    const planted = withStand(buildStartingState(catalog), 'soybean');
    const report = opportunityAvailabilityReport(planted, {
      strictAvailability: true,
    });
    expect(report.find((row) => row.id === 'beneficials')?.available).toBe(
      true,
    );
  });
});

describe('BI-08 production REI activation goes through reiEntryOutcome', () => {
  test('REI blocking and supervisor override stay intact in the dispatcher', async () => {
    const session = createSession(await createRun({ seed: 'v6-bi08' }));
    const machineId = 'row_crop_tractor_150';
    const configured = await invokeTool(session, 'configure_machine', {
      machineId,
      attachmentId: 'chisel_plow_12ft',
      operation: 'till',
    });
    expect(configured.code).toBe('OK');
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const worker = session.run.state.labour?.workers.find(
      (candidate) => candidate.employed,
    );
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: [
          {
            ...field,
            rei: {
              untilTick: session.run.state.clock.ticks + 2,
              untilDay: session.run.state.clock.day,
              untilYearIndex: session.run.state.clock.yearIndex,
            },
          },
          ...session.run.state.fields.slice(1),
        ],
      },
    };
    const proposed = await invokeTool(session, 'start_work_order', {
      fieldId: field.id,
      operation: 'till',
    });
    expect(proposed.code).toBe('OK');
    const blocked = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: worker?.id ?? 'W-owner',
    });
    expect(blocked.code).toBe('SAFETY_BLOCK');
    const ack = worker?.id ?? 'W-owner';
    const violationsBefore =
      session.run.state.extendedSystems?.compliance?.violations?.length ?? 0;
    const overridden = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: ack,
      supervisorOverride: true,
      reiAcknowledgedBy: ack,
    });
    expect(overridden.code).toBe('OK');
    expect(
      session.run.state.extendedSystems?.compliance?.violations?.length ?? 0,
    ).toBeGreaterThan(violationsBefore);
    expect(
      session.run.state.notices.some(
        (notice) => notice.code === 'REI_OVERRIDE_ILLNESS',
      ),
    ).toBe(true);
    expect(session.run.state.workOrders[0]).toMatchObject({
      reiAcknowledgedBy: ack,
    });
  });
});
