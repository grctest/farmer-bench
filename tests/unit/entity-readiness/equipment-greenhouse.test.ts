/** Acceptance tests for the greenhouse equipment-readiness fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { fieldPestQuality } from '../../../src/farmbench/engine/agronomy.ts';
import {
  BENEFICIAL_PROFILES,
  MAX_BENEFICIAL_RELEASES_PER_FIELD,
} from '../../../src/farmbench/engine/beneficials.ts';
import { zoneHarvestYieldPerAcre } from '../../../src/farmbench/engine/crop-zones.ts';
import {
  advanceGreenhouseNight,
  disableGreenhouseClimate,
  enableGreenhouseClimate,
  GREENHOUSE_BENEFICIAL_RELEASE_OWNER_HOURS,
  GREENHOUSE_SCOUT_OWNER_HOURS,
  greenhouseAlerts,
  greenhouseDiseaseFactor,
  greenhouseDiseaseFactorForDay,
  greenhouseFor,
  greenhouseFrostBufferC,
  greenhouseSettlementDiseaseFactor,
  releaseGreenhouseBeneficials,
  STICKY_PEST_ALERT_THRESHOLD,
  scoutGreenhouse,
  serviceGreenhouseClimate,
  setGreenhouseClimate,
} from '../../../src/farmbench/engine/greenhouse-climate.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  type CropStand,
  createCropStand,
} from '../../../src/farmbench/engine/phenology.ts';
import { visibleProfitOpportunities } from '../../../src/farmbench/engine/profit-opportunities.ts';
import {
  buildProtectedStructure,
  protectedYieldFactor,
} from '../../../src/farmbench/engine/protected-cultivation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  raiseTransplants,
  transplantBenchCapacityCells,
  useTransplantBatch,
} from '../../../src/farmbench/engine/transplants.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { fallbackArgKeysFor } from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { cropAnimalExpansionToolEntries } from '../../../src/farmbench/tools/registry/crop-animal-expansion.ts';
import { greenhouseToolEntries } from '../../../src/farmbench/tools/registry/greenhouse.ts';
import { repairStructureToolEntries } from '../../../src/farmbench/tools/registry/machinery-repair.ts';
import { structuresToolEntries } from '../../../src/farmbench/tools/registry/structures.ts';
import { TOOL_REGISTRY } from '../../../src/farmbench/tools/registry.ts';
import type { OrderedToolDefinition } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-greenhouse]]
const SEED = 'equipment-greenhouse';

async function base(): Promise<FarmState> {
  const state = buildStartingState(await loadCatalogBundle());
  return { ...state, finance: { ...state.finance, cashCents: 100_000_000 } };
}

function firstFieldId(state: FarmState): string {
  const id = state.fields[0]?.id;
  if (id === undefined) throw new TypeError('missing field');
  return id;
}

function buildGreenhouse(state: FarmState): {
  readonly state: FarmState;
  readonly fieldId: string;
  readonly structureId: string;
} {
  const fieldId = firstFieldId(state);
  const built = buildProtectedStructure(
    state,
    fieldId,
    'greenhouse',
    state.clock,
  );
  if (!built.ok) throw new TypeError('build failed');
  const structureId =
    built.state.extendedSystems?.protectedStructures?.at(-1)?.id;
  if (structureId === undefined) throw new TypeError('missing structure id');
  return { state: built.state, fieldId, structureId };
}

function enable(state: FarmState, fieldId: string): FarmState {
  const result = enableGreenhouseClimate(state, fieldId, state.clock);
  if (!result.ok) throw new TypeError('enable failed');
  return result.state;
}

function findTool(
  entries: readonly OrderedToolDefinition[],
  name: string,
): OrderedToolDefinition {
  const entry = entries.find((item) => item.tool.name === name);
  if (entry === undefined) throw new TypeError(`missing tool ${name}`);
  return entry;
}

function invoke(
  entry: OrderedToolDefinition,
  state: FarmState,
  args: Record<string, unknown>,
) {
  return entry.tool.invoke(state, args, { seed: SEED });
}

/** Engine results use `ok` on success and `code` on failure. */
function resultCode(result: object): string {
  const code = (result as { code?: unknown }).code;
  return typeof code === 'string' ? code : 'OK';
}

describe('GH-01 disposal clears every protected-structure seam', () => {
  test('selling a greenhouse removes cover, climate, NAV asset and energy', async () => {
    const built = buildGreenhouse(await base());
    const enabledState = enable(built.state, built.fieldId);
    const sale = invoke(
      findTool(structuresToolEntries, 'sell_structure'),
      enabledState,
      {
        structureId: built.structureId,
      },
    );
    expect(sale.code).toBe('OK');
    const field = sale.state.fields.find((item) => item.id === built.fieldId);
    expect(field?.protectedStructure).toBeUndefined();
    expect(field?.greenhouseClimate).toBeUndefined();
    expect(protectedYieldFactor(field ?? built.state.fields[0]!)).toBe(1);
    expect(sale.state.extendedSystems?.protectedStructures ?? []).toHaveLength(
      0,
    );
    expect(
      sale.state.ledger.postings.filter((posting) =>
        posting.memo.startsWith('Structure sale '),
      ),
    ).toHaveLength(1);
    expect(() => assertStateInvariants(sale.state)).not.toThrow();
  });

  test('disable action stops the climate loop and keeps the cover', async () => {
    const built = buildGreenhouse(await base());
    const enabledState = enable(built.state, built.fieldId);
    const result = disableGreenhouseClimate(enabledState, built.fieldId);
    expect(result.ok).toBe(true);
    expect(greenhouseFor(result.state, built.fieldId)).toBeUndefined();
    expect(
      result.state.extendedSystems?.protectedStructures ?? [],
    ).toHaveLength(1);
    expect(
      result.state.fields.find((item) => item.id === built.fieldId)
        ?.protectedStructure,
    ).toBeDefined();
  });

  test('in-use and unknown sales still fail without mutating the seams', async () => {
    const built = buildGreenhouse(await base());
    const occupied: FarmState = {
      ...built.state,
      inventory: [
        {
          id: 'L-occupied',
          productId: 'corn',
          quantity: 1,
          unit: 'bu',
          storageStructureId: built.structureId,
        } as unknown as FarmState['inventory'][number],
      ],
    };
    const sale = findTool(structuresToolEntries, 'sell_structure');
    expect(
      invoke(sale, occupied, { structureId: built.structureId }).code,
    ).toBe('PRECONDITION_FAILED');
    expect(invoke(sale, occupied, { structureId: 'PROTECTED-NOPE' }).code).toBe(
      'UNKNOWN_STRUCTURE',
    );
  });

  test('an orphaned climate seam fails invariants', async () => {
    const built = buildGreenhouse(await base());
    const enabledState = enable(built.state, built.fieldId);
    const orphaned: FarmState = {
      ...enabledState,
      fields: enabledState.fields.map((field) => {
        if (field.id !== built.fieldId) return field;
        const { protectedStructure: _cover, ...withoutCover } = field;
        void _cover;
        return withoutCover;
      }),
    };
    expect(() => assertStateInvariants(orphaned)).toThrow(
      /no owning structure/,
    );
  });
});

describe('GH-02 controller fault and recovery', () => {
  test('a faulted heater rejects heat, drifts humidity and is serviced once', async () => {
    const built = buildGreenhouse(await base());
    const enabledState = enable(built.state, built.fieldId);
    const untilDay =
      enabledState.clock.yearIndex * 365 + enabledState.clock.day + 5;
    const faulted: FarmState = {
      ...enabledState,
      fields: enabledState.fields.map((field) =>
        field.id === built.fieldId
          ? {
              ...field,
              greenhouseClimate: {
                ...field.greenhouseClimate!,
                fault: { kind: 'heater' as const, untilDay },
              },
            }
          : field,
      ),
    };
    expect(
      resultCode(setGreenhouseClimate(faulted, built.fieldId, 'heat', 22)),
    ).toBe('CONTROLLER_FAULT');
    const alerts = greenhouseAlerts(faulted);
    const faultAlert = alerts.find(
      (alert) => alert.id === `greenhouse:fault:${built.fieldId}`,
    );
    expect(faultAlert?.enablingTool).toBe('manage_greenhouse action=service');
    const night = advanceGreenhouseNight(faulted, faulted.clock, SEED);
    expect(greenhouseFor(night, built.fieldId)?.humidityPct).toBeGreaterThan(
      greenhouseFor(faulted, built.fieldId)?.humidityPct ?? 0,
    );
    const serviced = serviceGreenhouseClimate(
      faulted,
      built.fieldId,
      faulted.clock,
    );
    expect(serviced.ok).toBe(true);
    expect(greenhouseFor(serviced.state, built.fieldId)?.fault).toBeUndefined();
    expect(
      serviced.state.ledger.postings.filter((posting) =>
        posting.memo.startsWith('Greenhouse controller service'),
      ),
    ).toHaveLength(1);
    expect(
      resultCode(
        serviceGreenhouseClimate(serviced.state, built.fieldId, faulted.clock),
      ),
    ).toBe('ALREADY_SERVICED');
  });

  test('a healthy controller accepts all modes and an unknown fault fails closed', async () => {
    const built = buildGreenhouse(await base());
    const enabledState = enable(built.state, built.fieldId);
    for (const mode of ['vent', 'heat', 'closed'] as const) {
      expect(
        setGreenhouseClimate(enabledState, built.fieldId, mode, 20).ok,
      ).toBe(true);
    }
    expect(
      resultCode(
        serviceGreenhouseClimate(
          enabledState,
          built.fieldId,
          enabledState.clock,
        ),
      ),
    ).toBe('NO_FAULT');
    const invalid: FarmState = {
      ...enabledState,
      fields: enabledState.fields.map((field) =>
        field.id === built.fieldId
          ? {
              ...field,
              greenhouseClimate: {
                ...field.greenhouseClimate!,
                fault: { kind: 'unknown', untilDay: 999 } as never,
              },
            }
          : field,
      ),
    };
    expect(() => assertStateInvariants(invalid)).toThrow(/controller fault/);
  });
});

describe('GH-03 beneficial release gates', () => {
  function cropped(
    state: FarmState,
    cropId: string,
    fieldId: string,
  ): FarmState {
    return {
      ...state,
      fields: state.fields.map((field) =>
        field.id === fieldId
          ? {
              ...field,
              cropStand: {
                cropId,
              } as unknown as FarmState['fields'][number]['cropStand'],
            }
          : field,
      ),
    } as FarmState;
  }

  test('a crop-relevant species is paid, counted and capped', async () => {
    const built = buildGreenhouse(await base());
    const withCrop = cropped(
      enable(built.state, built.fieldId),
      'soybean',
      built.fieldId,
    );
    const tool = findTool(greenhouseToolEntries, 'manage_greenhouse');
    const first = invoke(tool, withCrop, {
      action: 'beneficials',
      fieldId: built.fieldId,
      beneficialId: 'lady_beetle',
    });
    expect(first.code).toBe('OK');
    expect(greenhouseFor(first.state, built.fieldId)?.beneficialReleases).toBe(
      1,
    );
    const capped = Array.from({
      length: MAX_BENEFICIAL_RELEASES_PER_FIELD,
    }).reduce<FarmState>((state) => {
      const released = releaseGreenhouseBeneficials(state, built.fieldId);
      if (!released.ok) throw new TypeError('release failed');
      return released.state;
    }, withCrop);
    expect(greenhouseFor(capped, built.fieldId)?.beneficialReleases).toBe(
      MAX_BENEFICIAL_RELEASES_PER_FIELD,
    );
    expect(
      resultCode(releaseGreenhouseBeneficials(capped, built.fieldId)),
    ).toBe('RECORD_CAP_EXCEEDED');
  });

  test('bare field, invalid id and irrelevant guild are rejected', async () => {
    const built = buildGreenhouse(await base());
    const tool = findTool(greenhouseToolEntries, 'manage_greenhouse');
    const bare = enable(built.state, built.fieldId);
    expect(
      invoke(tool, bare, { action: 'beneficials', fieldId: built.fieldId })
        .code,
    ).toBe('NO_ACTIVE_CROP');
    const croppedState = cropped(bare, 'soybean', built.fieldId);
    expect(
      invoke(tool, croppedState, {
        action: 'beneficials',
        fieldId: built.fieldId,
        beneficialId: 'dragonfly',
      }).code,
    ).toBe('VALIDATION_ERROR');
    expect(
      invoke(tool, croppedState, {
        action: 'beneficials',
        fieldId: built.fieldId,
        beneficialId: 'parasitic_wasp',
      }).code,
    ).toBe('INCOMPATIBLE_BENEFICIAL');
  });
});

describe('GH-12 greenhouse stands and valuation terms', () => {
  function withStand(
    state: FarmState,
    fieldId: string,
    stand: FarmState['fields'][number]['cropStand'],
  ): FarmState {
    return {
      ...state,
      fields: state.fields.map((field) =>
        field.id === fieldId
          ? { ...field, ...(stand === undefined ? {} : { cropStand: stand }) }
          : field,
      ),
    };
  }

  function soybeanStand() {
    return createCropStand({
      cropId: 'soybean',
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 50,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 1000,
        harvestCostCentsPerUnit: 100,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    });
  }

  test('a valued soybean stand in a greenhouse field prices into NAV', async () => {
    const built = buildGreenhouse(await base());
    const stand = {
      ...soybeanStand(),
      gddAccrued: 500,
      biologicalYieldPerAcre: 25,
    };
    const state = withStand(
      enable(built.state, built.fieldId),
      built.fieldId,
      stand,
    );
    expect(computeNav(state).growingCrops).toBeGreaterThan(0);
  });

  test('a legacy soybean stand with no valuation terms is refused at zero', async () => {
    const built = buildGreenhouse(await base());
    const { valuation: _omitted, ...unvalued } = {
      ...soybeanStand(),
      gddAccrued: 500,
      biologicalYieldPerAcre: 25,
    };
    void _omitted;
    const state = withStand(
      enable(built.state, built.fieldId),
      built.fieldId,
      unvalued,
    );
    expect(() => computeNav(state)).not.toThrow();
    expect(computeNav(state).growingCrops).toBe(0);
  });
});

describe('GH-04 sticky-card scouting is consumed', () => {
  test('a high count raises a pest alert with an enabling tool', async () => {
    const built = buildGreenhouse(await base());
    const scouted: FarmState = {
      ...enable(built.state, built.fieldId),
      fields: enable(built.state, built.fieldId).fields.map((field) =>
        field.id === built.fieldId
          ? {
              ...field,
              greenhouseClimate: {
                ...field.greenhouseClimate!,
                stickyCount: STICKY_PEST_ALERT_THRESHOLD,
              },
            }
          : field,
      ),
    };
    const alert = greenhouseAlerts(scouted).find(
      (item) => item.id === `greenhouse:pest:${built.fieldId}`,
    );
    expect(alert?.enablingTool).toBe('manage_greenhouse action=scout');
    const status = invoke(
      findTool(greenhouseToolEntries, 'manage_greenhouse'),
      scouted,
      { action: 'status' },
    );
    const row = (status.data as { fields: readonly { nextTool?: string }[] })
      .fields[0];
    expect(row?.nextTool).toBe('manage_greenhouse action=scout');
  });

  test('missing seam, cooldown and zero count fail closed', async () => {
    const built = buildGreenhouse(await base());
    const enabledState = enable(built.state, built.fieldId);
    expect(
      resultCode(
        scoutGreenhouse(built.state, built.fieldId, built.state.clock, SEED),
      ),
    ).toBe('NOT_FOUND');
    // The first scout after enable is allowed immediately; a second scout on
    // the same day hits the three-day sticky-card cooldown (F-09).
    const firstScout = scoutGreenhouse(
      enabledState,
      built.fieldId,
      enabledState.clock,
      SEED,
    );
    expect(firstScout.ok).toBe(true);
    expect(
      resultCode(
        scoutGreenhouse(
          firstScout.state,
          built.fieldId,
          firstScout.state.clock,
          SEED,
        ),
      ),
    ).toBe('ENABLING_TOOL_REQUIRED');
    const noPest: FarmState = {
      ...enabledState,
      fields: enabledState.fields.map((field) =>
        field.id === built.fieldId
          ? {
              ...field,
              greenhouseClimate: {
                ...field.greenhouseClimate!,
                stickyCount: 0,
              },
            }
          : field,
      ),
    };
    expect(
      greenhouseAlerts(noPest).some(
        (alert) => alert.id === `greenhouse:pest:${built.fieldId}`,
      ),
    ).toBe(false);
  });
});

describe('GH-05 weather and degree-hours reach settlement', () => {
  test('a cold heating night with accumulated degree-hours lowers quality', async () => {
    const day = 40;
    const climate = {
      mode: 'heat' as const,
      setpointC: 26,
      humidityPct: 60,
      degreeHours: 600,
      beneficialReleases: 0,
    };
    const warm = greenhouseSettlementDiseaseFactor(SEED, day, {
      ...climate,
      degreeHours: 0,
    });
    const cold = greenhouseSettlementDiseaseFactor(SEED, day, climate);
    expect(cold).toBeGreaterThan(warm);
    const args = [
      SEED,
      day,
      'F-001',
      'soybean',
      60,
      false,
      false,
      false,
      false,
      0,
      0,
      1,
      1,
    ] as const;
    expect(fieldPestQuality(...args, cold)).toBeLessThanOrEqual(
      fieldPestQuality(...args, warm),
    );
  });

  test('ventilated low-degree-hour seam takes no cold-night penalty', () => {
    const climate = {
      mode: 'vent' as const,
      setpointC: 18,
      humidityPct: 60,
      degreeHours: 0,
      beneficialReleases: 0,
    };
    expect(greenhouseSettlementDiseaseFactor(SEED, 40, climate)).toBeCloseTo(
      greenhouseDiseaseFactorForDay(SEED, 40, climate),
    );
    expect(greenhouseDiseaseFactor({ humidityPct: 60 })).toBe(1);
  });
});

describe('GH-06 observation and opportunity completeness', () => {
  test('a bare protected structure advertises the enabling tool', async () => {
    const built = buildGreenhouse(await base());
    const opportunity = visibleProfitOpportunities(built.state).find(
      (item) => item.id === 'greenhouse',
    );
    expect(opportunity?.tool).toBe('manage_greenhouse');
    expect(opportunity?.enablingTool).toBe('manage_greenhouse action=enable');
  });

  test('a climate-bearing field row publishes setpoints, pressure and next tool', async () => {
    const built = buildGreenhouse(await base());
    const enabledState = enable(built.state, built.fieldId);
    const observed = buildObservation(enabledState, { navCents: 0 });
    const row = observed.fields.find((item) => item.id === built.fieldId);
    expect(row?.greenhouse?.setpointC).toBe(18);
    expect(row?.greenhouse?.targetHumidityPct).toBe(70);
    expect(row?.greenhouse?.degreeHours).toBe(0);
    expect(row?.greenhouse?.stickyCount).toBe(0);
    expect(row?.greenhouse?.diseaseFactor).toBe(1);
    expect(row?.greenhouse?.enablingTool).toBe(
      'manage_greenhouse action=climate',
    );
  });

  test('a bare field publishes neither opportunity nor greenhouse row', async () => {
    const bare = await base();
    expect(
      visibleProfitOpportunities(bare).some((item) => item.id === 'greenhouse'),
    ).toBe(false);
    const observation = buildObservation(bare, { navCents: 0 });
    expect(
      observation.fields.every((item) => item.greenhouse === undefined),
    ).toBe(true);
  });
});

describe('GH-07 structure repair discovery', () => {
  test('the structure-only alias exists and advertises protected cultivation', () => {
    expect(repairStructureToolEntries).toHaveLength(1);
    const entry = repairStructureToolEntries[0]?.tool;
    expect(entry?.name).toBe('repair_structure');
    expect(entry?.description).toContain('greenhouse');
    expect(entry?.description).toContain('high tunnel');
  });
});

describe('GH-08 monotonic protected-structure ids', () => {
  test('build, sell, rebuild yields distinct ids and memos', async () => {
    const first = buildGreenhouse(await base());
    const sale = invoke(
      findTool(structuresToolEntries, 'sell_structure'),
      first.state,
      {
        structureId: first.structureId,
      },
    );
    expect(sale.code).toBe('OK');
    const second = buildGreenhouse(sale.state);
    expect(second.structureId).not.toBe(first.structureId);
    const memos = second.state.ledger.postings
      .filter((posting) => posting.memo.includes('PROTECTED-'))
      .map((posting) => posting.memo);
    expect(new Set(memos).size).toBe(memos.length);
    expect(() => assertStateInvariants(second.state)).not.toThrow();
  });

  test('a forged duplicate id fails invariants', async () => {
    const built = buildGreenhouse(await base());
    const duplicate: FarmState = {
      ...built.state,
      extendedSystems: {
        ...built.state.extendedSystems,
        protectedStructures: [
          ...(built.state.extendedSystems?.protectedStructures ?? []),
          ...(built.state.extendedSystems?.protectedStructures ?? []),
        ],
      },
    };
    expect(() => assertStateInvariants(duplicate)).toThrow(/must be unique/);
  });
});

describe('GH-10 state-derived structure resale', () => {
  test('a damaged protected structure resells for less and ignores caller price', async () => {
    const built = buildGreenhouse(await base());
    const sound = invoke(
      findTool(structuresToolEntries, 'sell_structure'),
      built.state,
      {
        structureId: built.structureId,
      },
    );
    const damaged: FarmState = {
      ...built.state,
      structures: built.state.structures.map((structure) =>
        structure.id === built.structureId
          ? { ...structure, condition: 40, resaleValueCents: 4_000_000 }
          : structure,
      ),
    };
    const cheap = invoke(
      findTool(structuresToolEntries, 'sell_structure'),
      damaged,
      {
        structureId: built.structureId,
        priceCents: 999_999_999,
      },
    );
    const soundProceeds = (sound.data as { proceedsCents: number })
      .proceedsCents;
    const cheapProceeds = (cheap.data as { proceedsCents: number })
      .proceedsCents;
    expect(cheapProceeds).toBeLessThan(soundProceeds);
    expect(
      (cheap.data as { ignoredArgs: readonly string[] }).ignoredArgs,
    ).toContain('priceCents');
  });
});

describe('GH-11 fallback schema matches the handler', () => {
  test('verb alias is expressible and reaches the handler', async () => {
    expect(fallbackArgKeysFor('manage_greenhouse')).toContain('verb');
    const built = buildGreenhouse(await base());
    const result = invoke(
      findTool(greenhouseToolEntries, 'manage_greenhouse'),
      built.state,
      {
        verb: 'enable',
        fieldId: built.fieldId,
      },
    );
    expect(result.code).toBe('OK');
    expect(greenhouseFor(result.state, built.fieldId)?.mode).toBe('closed');
  });

  test('unknown keys and out-of-range setpoints fail before mutation', async () => {
    const tool = TOOL_REGISTRY.find(
      (item) => item.name === 'manage_greenhouse',
    );
    if (tool === undefined) throw new TypeError('missing registry tool');
    const { validationInputSchema: _openSchema, ...closedTool } = tool;
    void _openSchema;
    expect(
      validateToolArgs(closedTool, { action: 'status', bogusKey: 1 }).ok,
    ).toBe(false);
    const built = buildGreenhouse(await base());
    const enabledState = enable(built.state, built.fieldId);
    expect(
      resultCode(setGreenhouseClimate(enabledState, built.fieldId, 'heat', 99)),
    ).toBe('VALIDATION_ERROR');
    expect(
      resultCode(
        setGreenhouseClimate(enabledState, built.fieldId, 'heat', 20, 2),
      ),
    ).toBe('VALIDATION_ERROR');
  });
});

describe('GH-09 transplant bonus is not banked on a proposed order', () => {
  function raiseBatch(state: FarmState, fieldId: string) {
    const raised = raiseTransplants(state, fieldId, 'potato', 100, state.clock);
    if (!raised.ok) throw new TypeError('raise failed');
    const batch = raised.state.extendedSystems?.transplants?.batches?.at(-1);
    if (batch === undefined) throw new TypeError('missing batch');
    const ready: FarmState = {
      ...raised.state,
      clock: {
        ...raised.state.clock,
        yearIndex: batch.readyYearIndex,
        day: batch.readyDay,
      },
    };
    return { state: ready, batchId: batch.id };
  }

  test('the batch bonus applies exactly once through the engine helper', async () => {
    const built = buildGreenhouse(await base());
    const raised = raiseBatch(built.state, built.fieldId);
    const used = useTransplantBatch(
      raised.state,
      built.fieldId,
      raised.batchId,
      raised.state.clock,
      SEED,
    );
    if (!used.ok) throw new TypeError('use failed');
    expect(used.state.fields[0]?.transplantBonusPct ?? 0).toBeGreaterThan(0);
    expect(
      resultCode(
        useTransplantBatch(
          used.state,
          built.fieldId,
          raised.batchId,
          built.state.clock,
          SEED,
        ),
      ),
    ).toBe('UNKNOWN_ID');
  });

  test('a rejected planting order leaves the batch intact and banks no bonus', async () => {
    const built = buildGreenhouse(await base());
    const raised = raiseBatch(built.state, built.fieldId);
    const blocked: FarmState = {
      ...raised.state,
      workOrders: [
        ...raised.state.workOrders,
        {
          id: 'WO-pending-greenhouse',
          fieldId: built.fieldId,
          operation: 'plant',
          status: 'proposed',
          effectData: { kind: 'plant_crop', cropId: 'tomato' },
        } as FarmState['workOrders'][number],
      ],
    };
    const result = invoke(
      findTool(cropAnimalExpansionToolEntries, 'plant_transplants'),
      blocked,
      { fieldId: built.fieldId, batchId: raised.batchId },
    );
    expect(result.code).not.toBe('OK');
    expect(
      result.state.extendedSystems?.transplants?.batches ?? [],
    ).toHaveLength(
      raised.state.extendedSystems?.transplants?.batches?.length ?? 0,
    );
    expect(result.state.fields[0]?.transplantBonusPct).toBeUndefined();
  });
});

describe('GH-13 entity-readiness implementations', () => {
  test('F-01 zoned harvest applies the protected yield lift', async () => {
    const built = buildGreenhouse(await base());
    const field = built.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const factor = protectedYieldFactor(field);
    expect(factor).toBeGreaterThan(1);
    const stand = {
      cropId: 'pumpkin',
      biologicalYieldPerAcre: 10_000,
    } as unknown as CropStand;
    const baseYield = zoneHarvestYieldPerAcre(stand).harvestedYieldPerAcre;
    const lifted = zoneHarvestYieldPerAcre(stand, {
      protectedYieldFactor: factor,
    }).harvestedYieldPerAcre;
    expect(lifted).toBeGreaterThan(baseYield);
    expect(lifted / baseYield).toBeCloseTo(factor, 1);
  });

  test('F-02 humid cover raises sticky-card pressure', async () => {
    const built = buildGreenhouse(await base());
    const enabled = enable(built.state, built.fieldId);
    const withHumidity = (humidityPct: number): FarmState => ({
      ...enabled,
      fields: enabled.fields.map((field) =>
        field.id === built.fieldId
          ? {
              ...field,
              greenhouseClimate: {
                ...field.greenhouseClimate!,
                humidityPct,
                degreeHours: 0,
              },
            }
          : field,
      ),
    });
    const dry = scoutGreenhouse(
      withHumidity(65),
      built.fieldId,
      enabled.clock,
      SEED,
    );
    const humid = scoutGreenhouse(
      withHumidity(98),
      built.fieldId,
      enabled.clock,
      SEED,
    );
    expect(dry.ok && humid.ok).toBe(true);
    if (dry.ok && humid.ok) {
      expect(
        greenhouseFor(humid.state, built.fieldId)?.stickyCount ?? 0,
      ).toBeGreaterThan(
        greenhouseFor(dry.state, built.fieldId)?.stickyCount ?? 0,
      );
    }
  });

  test('F-03 repair_structure restores a damaged cover without a construct order', async () => {
    const built = buildGreenhouse(await base());
    const damaged: FarmState = {
      ...built.state,
      structures: built.state.structures.map((item) =>
        item.id === built.structureId ? { ...item, condition: 60 } : item,
      ),
    };
    const result = invoke(
      findTool(repairStructureToolEntries, 'repair_structure'),
      damaged,
      { structureId: built.structureId, conditionGain: 20 },
    );
    expect(result.code).toBe('OK');
    const repaired = result.state.structures.find(
      (item) => item.id === built.structureId,
    );
    expect(repaired?.condition ?? 0).toBeGreaterThan(60);
  });

  test('F-05 changing mode keeps a stored humidity target', async () => {
    const built = buildGreenhouse(await base());
    const enabled = enable(built.state, built.fieldId);
    const tool = findTool(greenhouseToolEntries, 'manage_greenhouse');
    const set = invoke(tool, enabled, {
      action: 'climate',
      fieldId: built.fieldId,
      mode: 'heat',
      setpointC: 20,
      targetHumidityPct: 60,
    });
    expect(set.code).toBe('OK');
    const changed = invoke(tool, set.state, {
      action: 'climate',
      fieldId: built.fieldId,
      mode: 'vent',
      setpointC: 18,
    });
    expect(changed.code).toBe('OK');
    expect(greenhouseFor(changed.state, built.fieldId)?.targetHumidityPct).toBe(
      60,
    );
  });

  test('F-04 a heater fault removes the frost buffer on a heated cover', async () => {
    const built = buildGreenhouse(await base());
    const enabled = enable(built.state, built.fieldId);
    const field = enabled.fields.find((item) => item.id === built.fieldId);
    if (field === undefined || field.greenhouseClimate === undefined) {
      throw new TypeError('missing greenhouse');
    }
    const ordinal = 10;
    expect(greenhouseFrostBufferC(field, ordinal)).toBeGreaterThan(0);
    const faulted: FarmState['fields'][number] = {
      ...field,
      greenhouseClimate: {
        ...field.greenhouseClimate,
        mode: 'heat',
        fault: { kind: 'heater', untilDay: ordinal + 3 },
      },
    };
    expect(greenhouseFrostBufferC(faulted, ordinal)).toBe(0);
    expect(greenhouseFrostBufferC(faulted, ordinal + 5)).toBeGreaterThan(0);
    const vented: FarmState['fields'][number] = {
      ...faulted,
      greenhouseClimate: {
        ...faulted.greenhouseClimate!,
        mode: 'vent',
      },
    };
    expect(greenhouseFrostBufferC(vented, ordinal)).toBeGreaterThan(0);
  });

  test('F-06 owner hours are charged and under-cover release prices covered acres', async () => {
    const built = buildGreenhouse(await base());
    const cropped: FarmState = {
      ...enable(built.state, built.fieldId),
      fields: enable(built.state, built.fieldId).fields.map((field) =>
        field.id === built.fieldId
          ? {
              ...field,
              cropStand: {
                cropId: 'soybean',
              } as unknown as FarmState['fields'][number]['cropStand'],
            }
          : field,
      ),
    };
    const before = cropped.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
    const tool = findTool(greenhouseToolEntries, 'manage_greenhouse');
    const scouted = invoke(tool, cropped, {
      action: 'scout',
      fieldId: built.fieldId,
    });
    expect(scouted.code).toBe('OK');
    expect(
      (scouted.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0) -
        before,
    ).toBeCloseTo(GREENHOUSE_SCOUT_OWNER_HOURS, 5);
    const hoursAfterScout =
      scouted.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
    const released = invoke(tool, scouted.state, {
      action: 'beneficials',
      fieldId: built.fieldId,
      beneficialId: 'lady_beetle',
    });
    expect(released.code).toBe('OK');
    expect(
      (released.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0) -
        hoursAfterScout,
    ).toBeCloseTo(GREENHOUSE_BENEFICIAL_RELEASE_OWNER_HOURS, 5);
    const paidCents = (released.data as { costCents?: number }).costCents ?? 0;
    expect(paidCents).toBe(
      Math.max(
        1,
        Math.round(1 * BENEFICIAL_PROFILES.lady_beetle.costCentsPerAcre),
      ),
    );
    expect(paidCents).toBeLessThan(
      Math.round(40 * BENEFICIAL_PROFILES.lady_beetle.costCentsPerAcre),
    );
  });

  test('F-07 transplant bench scales with covered acres and refuses overflow', async () => {
    const built = buildGreenhouse(await base());
    const field = built.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    expect(transplantBenchCapacityCells(field)).toBe(100_000);
    const ok = raiseTransplants(
      built.state,
      built.fieldId,
      'pumpkin',
      100_000,
      built.state.clock,
    );
    expect(ok.ok).toBe(true);
    const over = raiseTransplants(
      built.state,
      built.fieldId,
      'pumpkin',
      100_001,
      built.state.clock,
    );
    expect(over.ok).toBe(false);
    if (!over.ok) expect(over.code).toBe('BENCH_CAPACITY_EXCEEDED');
    if (field.protectedStructure === undefined) {
      throw new TypeError('missing protected structure');
    }
    const widened = {
      ...field,
      protectedStructure: {
        ...field.protectedStructure,
        coveredAcres: 2,
      },
    };
    expect(transplantBenchCapacityCells(widened)).toBe(200_000);
  });

  test('F-08 status publishes the nightly energy rate', async () => {
    const built = buildGreenhouse(await base());
    const enabled = enable(built.state, built.fieldId);
    const status = invoke(
      findTool(greenhouseToolEntries, 'manage_greenhouse'),
      enabled,
      { action: 'status' },
    );
    expect(status.code).toBe('OK');
    const row = (
      status.data as {
        fields: readonly {
          energyRateCentsPerNight?: number | null;
          transplantBenchCells?: number;
        }[];
      }
    ).fields[0];
    expect(row?.energyRateCentsPerNight ?? 0).toBeGreaterThan(0);
    expect(row?.transplantBenchCells).toBe(100_000);
  });

  test('F-11 manage_greenhouse advertises a closed schema', () => {
    const tool = TOOL_REGISTRY.find(
      (item) => item.name === 'manage_greenhouse',
    );
    if (tool === undefined) throw new TypeError('missing registry tool');
    const schema = (
      tool as unknown as {
        inputSchema?: {
          additionalProperties?: boolean;
          properties?: Record<string, unknown>;
        };
      }
    ).inputSchema;
    expect(schema?.additionalProperties).toBe(false);
    expect(Object.keys(schema?.properties ?? {})).not.toContain('buffer');
    const { validationInputSchema: _openSchema, ...closedTool } = tool;
    void _openSchema;
    expect(
      validateToolArgs(closedTool, {
        action: 'climate',
        fieldId: 'F-001',
        mode: 'heat',
        setpointC: 20,
      }).ok,
    ).toBe(true);
  });
});
