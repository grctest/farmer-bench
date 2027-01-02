/** Read-only v4 read-tool surface: labels, lime, populations, food safety,
 *  mineral/copper risk, lifecycle duties and field-status projections.
 *
 *  Everything here is derived from catalog or state truth through existing
 *  engine helpers; no hidden outcome is previewed and no state is mutated.
 */
import {
  seedPopulationBandFor,
  seedPopulationForCrop,
} from '../../catalog/seed-populations.ts';
import {
  fishPondFieldBuildBlock,
  fishPondForField,
  fishPondStatus,
  POND_CAPITAL_CENTS_PER_ACRE,
  POND_WATER_L_PER_ACRE_DAY,
} from '../../engine/animal-enterprises.ts';
import {
  CROP_PROTECTION_LABELS,
  CROP_STAGE_LADDER,
  protectionProductLabel,
} from '../../engine/application-constraints.ts';
import { chainAuditReport } from '../../engine/chain-audit.ts';
import { effectiveGradeForLot } from '../../engine/drying.ts';
import {
  apiarySaleBlocked,
  herdWithdrawalActive,
  herdWithdrawalTicksRemaining,
  honeyResidueViolationActive,
  lotFoodSafetySaleBlock,
  lotHoldActive,
  lotWithdrawalProbe,
  RESIDUE_TEST_FEE_CENTS,
  RESIDUE_TEST_FINE_CENTS,
  RESIDUE_TESTED_PRODUCTS,
  residueTestRequired,
  traceabilityComplete,
  traceabilityLotId,
  traceabilityRemediationTool,
} from '../../engine/food-safety.ts';
import {
  calibratedFieldDrydownRate,
  estimateCalibratedHarvestMoisturePct,
} from '../../engine/harvest-moisture.ts';
import {
  AQUACULTURE_SEASON_CHAIN,
  chainDutyDueDay,
  chainSeasonStage,
  chainTimeCostMinutes,
  LIFECYCLE_CHAINS,
} from '../../engine/lifecycle-chains.ts';
import { checkLivestockSaleAllowed } from '../../engine/livestock-health.ts';
import {
  assessCopperRisk,
  dailyForageAllowanceKgPerHead,
  deficiencySeverity,
  mineralStatus,
} from '../../engine/livestock-nutrition.ts';
import { soilTestResultAvailable } from '../../engine/soil-test.ts';
import {
  LIME_BUFFER_PH_BAND,
  LIME_TARGET_PH_BAND,
  limeRecommendationsByZone,
  type ManagementZone,
} from '../../engine/soil-variable-rate.ts';
import { REI_OVERRIDE_MODES } from '../../engine/state/foundation-seams.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  finishedGoodSaleGate,
  finishedGoodSaleRefusal,
} from '../../engine/value-added-processing.ts';
import {
  irrigationWindowAdvice,
  normalisedWaterForYear,
} from '../../engine/water-rights.ts';
import { weatherForRunDay } from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationContext,
} from '../registry-types.ts';

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems]]
/** Farm-level water budget repeated on a field row for IW-06. */
export function waterBudgetFor(state: FarmState) {
  const water = normalisedWaterForYear(
    state.water,
    state.clock.yearIndex,
    state.clock.day,
  );
  const rights = water.rights ?? [];
  const wells = water.wells ?? [];
  return {
    rightsMl: rights.reduce((sum, right) => sum + right.annualLimitMl, 0),
    usedMl: rights.reduce((sum, right) => sum + right.usedMl, 0),
    wellCapacityLpm: wells.reduce((sum, well) => sum + well.capacityLpm, 0),
    lastIrrigationYearIndex: water.lastIrrigationYearIndex ?? null,
    lastIrrigationDay: water.lastIrrigationDay ?? null,
    crossLink: 'get_water_status',
  };
}

/** Settled establishment factors for a field row (SB-04). */
export function establishmentBlockFor(
  field: FarmState['fields'][number],
  catalog: ToolInvocationContext['catalog'],
) {
  const stand = field.cropStand;
  if (stand === undefined) return null;
  const crop = catalog?.crops.crops.find((entry) => entry.id === stand.cropId);
  return {
    cropId: stand.cropId,
    populationFactor: stand.populationFactor,
    seedQuality: stand.seedQuality,
    yieldPotentialPerAcre: stand.yieldPotentialPerAcre,
    yieldUnit: stand.yieldUnit,
    emergedPlantsPerAcre: stand.emergedPlantsPerAcre ?? null,
    targetPlantsPerAcre: stand.targetPlantsPerAcre ?? null,
    establishmentBonusPct: field.establishmentBonusPct ?? 0,
    seedPopulationBand:
      crop === undefined ? null : seedPopulationForCrop(crop).band,
    basis: 'settled crop stand',
  };
}

/** Pond read for a field row (F2 aquaculture). */
export function aquacultureForField(
  state: FarmState,
  field: FarmState['fields'][number],
) {
  const pond = fishPondForField(state, field.id);
  if (pond !== undefined) return fishPondStatus(pond, state.clock);
  // Pre-build siting preview: publish the water demand and whether a metered
  // source exists before capital is committed. No hidden outcome is revealed.
  const water = state.water;
  const meteredSources =
    (water?.wells?.length ?? 0) + (water?.rights?.length ?? 0);
  const buildBlock = fishPondFieldBuildBlock(state, field);
  const capitalCents = Math.round(field.acres * POND_CAPITAL_CENTS_PER_ACRE);
  const blocker =
    buildBlock ??
    (state.finance.cashCents < capitalCents
      ? {
          reason: 'insufficient cash for pond capital',
          enablingTool: 'borrow_operating_line',
        }
      : null);
  return {
    fieldId: field.id,
    pondBuildable: blocker === null && field.acres > 0,
    ...(blocker === null ? {} : { pondBuildBlocker: blocker }),
    capitalCents,
    acresAvailable: field.acres,
    waterLPerAcreDay: POND_WATER_L_PER_ACRE_DAY,
    waterLPerDay: field.acres * POND_WATER_L_PER_ACRE_DAY,
    meteredWaterSources: meteredSources,
    seasonStartDay: AQUACULTURE_SEASON_CHAIN.seasonStartDay,
    seasonEndDay: AQUACULTURE_SEASON_CHAIN.seasonEndDay,
    basis: 'field and metered water sources; no pond has been built',
  };
}

/** Seven-day standing-moisture estimate from catalog and generated weather (D-01). */
export function predictedHarvestMoistureFor(
  state: FarmState,
  field: FarmState['fields'][number],
  context: ToolInvocationContext | undefined,
) {
  const stand = field.cropStand;
  if (stand === undefined || context?.seed === undefined) return null;
  const profile = context.catalog?.grainHandling.profiles.find(
    (entry) =>
      entry.crop_id === stand.cropId ||
      (stand.cropId === 'corn_early' && entry.crop_id === 'corn'),
  );
  if (profile === undefined) return null;
  if (profile.handling_class === 'produce') {
    // Fruit water is catalog-derived, not a field-drydown forecast. Publishing
    // the typical and ideal bands lets an agent see the immature-grade risk
    // before booking hand labour.
    const typical = profile.typical_harvest_moisture_pct;
    const ideal = profile.ideal_harvest_moisture_pct;
    if (typical === null && ideal === null) return null;
    return {
      pct:
        typical === null
          ? (ideal as { min: number; max: number }).max
          : (typical.min + typical.max) / 2,
      horizonDays: 7,
      basis: 'catalog produce fruit-water profile (no field drydown)',
      enablingTool: 'harvest_field',
      idealBandPct: ideal,
      maturityBandPct: profile.maturity_moisture_pct,
    };
  }
  if (
    profile.handling_class !== 'grain' &&
    profile.handling_class !== 'oilseed'
  ) {
    return null;
  }
  const maturity = profile.maturity_moisture_pct;
  const drydown = profile.field_drydown_rate_pct_per_day;
  const rewet = profile.field_rewet_pct_per_mm;
  if (maturity === null || drydown === null || rewet === null) return null;
  let weatherDays: ReturnType<typeof weatherForRunDay>[];
  try {
    const firstOrdinal = state.clock.yearIndex * 365 + (state.clock.day - 1);
    weatherDays = Array.from({ length: 7 }, (_, index) => {
      const absoluteDay = firstOrdinal + index;
      const yearIndex = Math.floor(absoluteDay / 365);
      const day = (absoluteDay % 365) + 1;
      return weatherForRunDay({
        seed: context.seed as string,
        climate: state.climate,
        yearIndex,
        day,
      });
    });
  } catch {
    return null;
  }
  const humidity = weatherDays.map((day) => day.relativeHumidityPct);
  const calibrated = calibratedFieldDrydownRate(
    stand.cropId,
    weatherDays,
    humidity,
  );
  const pct = estimateCalibratedHarvestMoisturePct({
    cropId: stand.cropId,
    baseDrydownRatePctPerDay: (drydown.min + drydown.max) / 2,
    ...(calibrated === undefined
      ? {}
      : { calibratedDrydownRatePctPerDay: calibrated }),
    maturityMoisturePct: (maturity.min + maturity.max) / 2,
    rewetPctPerMm: rewet,
    baseTemperatureC: stand.baseTempC,
    weatherDays,
    relativeHumidityPct: humidity,
  });
  return {
    pct,
    horizonDays: weatherDays.length,
    basis: 'catalog grain-handling profile plus generated weather',
    enablingTool: 'harvest_field',
  };
}

/** Per-field irrigation window advice for a field row (IW-06). */
export function irrigationWindowForField(field: FarmState['fields'][number]) {
  return irrigationWindowAdvice(
    field.cropStand?.cropId,
    field.cropStand?.stage,
  );
}

const cropProtectionLabelTool: OrderedToolDefinition = {
  order: 1.97,
  tool: {
    name: 'get_crop_protection_label',
    domain: 'observe',
    action: 'get_crop_protection_label',
    phase: '*',
    readOnly: true,
    description:
      'Publish the engine crop-protection label table (rate in L/ac, PHI, wind, buffer, stage, per-product REI), the crop stage ladder and REI entry modes. Optional productId scopes one product; no application is made.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const productId = stringArgAny(input, 'productId', 'product_id');
      if (
        productId.length > 0 &&
        !Object.hasOwn(CROP_PROTECTION_LABELS, productId)
      ) {
        return { state, code: 'UNKNOWN_ID', data: { productId } };
      }
      const labels = Object.entries(CROP_PROTECTION_LABELS)
        .filter(([id]) => productId.length === 0 || id === productId)
        .map(([id, label]) => ({
          productId: id,
          rateUnit: 'L/ac' as const,
          ...label,
          productLabel: protectionProductLabel(id, label),
        }));
      return {
        state,
        code: 'OK',
        data: {
          labels,
          stageLadder: [...CROP_STAGE_LADDER],
          reiModes: [...REI_OVERRIDE_MODES],
          basis:
            'provisional engine label magnitudes in application-constraints.ts',
          enablingTool: 'spray_field',
        },
      };
    },
  },
};

const recommendLimeTool: OrderedToolDefinition = {
  order: 1.98,
  tool: {
    name: 'recommend_lime',
    domain: 'observe',
    action: 'recommend_lime',
    phase: '*',
    readOnly: true,
    description:
      'Per-zone lime recommendation in t/ac from measured field or completed soil-test pH and a caller targetPh (4.5-8.5), optional bufferPh (0-8). Without a completed soil test the basis is the field scalar and precisionAdvised is false (run soil_test first). Read-only, no work order or stock debit.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        fieldId: { type: 'string' },
        field_id: { type: 'string' },
        targetPh: {
          type: 'number',
          minimum: LIME_TARGET_PH_BAND.min,
          maximum: LIME_TARGET_PH_BAND.max,
        },
        target_ph: {
          type: 'number',
          minimum: LIME_TARGET_PH_BAND.min,
          maximum: LIME_TARGET_PH_BAND.max,
        },
        bufferPh: {
          type: 'number',
          minimum: LIME_BUFFER_PH_BAND.min,
          maximum: LIME_BUFFER_PH_BAND.max,
        },
        buffer_ph: {
          type: 'number',
          minimum: LIME_BUFFER_PH_BAND.min,
          maximum: LIME_BUFFER_PH_BAND.max,
        },
      },
    },
    invoke: (state, args) => {
      const input = asRecord(args);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field =
        fieldId.length === 0
          ? state.fields[0]
          : state.fields.find((candidate) => candidate.id === fieldId);
      if (field === undefined) {
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      }
      const targetPh = numberArg(
        input,
        'targetPh',
        numberArg(input, 'target_ph', Number.NaN),
      );
      if (
        !Number.isFinite(targetPh) ||
        targetPh < LIME_TARGET_PH_BAND.min ||
        targetPh > LIME_TARGET_PH_BAND.max
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'targetPh',
            reason: `targetPh must be a finite number within ${LIME_TARGET_PH_BAND.min}-${LIME_TARGET_PH_BAND.max}`,
            acceptedBand: LIME_TARGET_PH_BAND,
          },
        };
      }
      const suppliedBuffer = numberArg(
        input,
        'bufferPh',
        numberArg(input, 'buffer_ph', Number.NaN),
      );
      if (
        Number.isFinite(suppliedBuffer) &&
        (suppliedBuffer < LIME_BUFFER_PH_BAND.min ||
          suppliedBuffer > LIME_BUFFER_PH_BAND.max)
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            field: 'bufferPh',
            reason: `bufferPh must be within ${LIME_BUFFER_PH_BAND.min}-${LIME_BUFFER_PH_BAND.max}`,
            acceptedBand: LIME_BUFFER_PH_BAND,
          },
        };
      }
      const bufferPh = Number.isFinite(suppliedBuffer)
        ? suppliedBuffer
        : undefined;
      const tests = (field.soilTests ?? []).filter((test) =>
        soilTestResultAvailable(test, state.clock),
      );
      const measured = tests.flatMap((test) =>
        test.composites.map(
          (composite, index): ManagementZone => ({
            id: `${test.id}-${composite.compositeIndex ?? index}`,
            acres: composite.areaAcres,
            sampleCount: 1,
            phosphorusKgHa: field.soil.phosphorusKgHa,
            potassiumKgHa: field.soil.potassiumKgHa,
            ph: composite.analytes.ph,
            organicMatterPct: composite.analytes.organicMatterPct,
          }),
        ),
      );
      const fieldFallback: ManagementZone = {
        id: field.id,
        acres: field.acres,
        sampleCount: 1,
        phosphorusKgHa: field.soil.phosphorusKgHa,
        potassiumKgHa: field.soil.potassiumKgHa,
        ph: field.soil.ph,
        organicMatterPct: field.soil.organicMatterPct,
      };
      const zones = measured.length > 0 ? measured : [fieldFallback];
      const recommendation = limeRecommendationsByZone({
        zones,
        targetPh,
        ...(bufferPh === undefined ? {} : { bufferPh }),
      });
      const precisionAdvised = measured.length > 0;
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          targetPh,
          bufferPh: bufferPh ?? null,
          basis: precisionAdvised
            ? 'completed soil-test composites'
            : 'field soil pH (no completed soil test)',
          precisionAdvised,
          ...recommendation,
          // Without a completed test the next step is to sample, not to
          // apply a field-scalar rate (F-LP-03).
          enablingTool: precisionAdvised ? 'apply_lime' : 'soil_test',
          applyEnablingTool: 'apply_lime',
        },
      };
    },
  },
};

const seedPopulationGuideTool: OrderedToolDefinition = {
  order: 1.99,
  tool: {
    name: 'get_seed_population_guide',
    domain: 'observe',
    action: 'get_seed_population_guide',
    phase: '*',
    readOnly: true,
    description:
      'Published catalog seed-population bands, planted/final-stand counts and acceptance for one crop or all crops. Provisional guardrails, not a calibrated optimum; no depth or downforce table is published.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const cropId = stringArgAny(input, 'cropId', 'crop', 'crop_id');
      const crops = context?.catalog?.crops.crops ?? [];
      if (crops.length === 0) {
        return {
          state,
          code: 'TOOL_NOT_AVAILABLE',
          data: { reason: 'crop catalog is unavailable in this run' },
        };
      }
      const selected =
        cropId.length === 0
          ? crops
          : crops.filter((crop) => crop.id === cropId);
      if (selected.length === 0) {
        return { state, code: 'UNKNOWN_ID', data: { cropId } };
      }
      return {
        state,
        code: 'OK',
        data: {
          crops: selected.map((crop) => {
            const result = seedPopulationForCrop(crop);
            return {
              cropId: crop.id,
              band: seedPopulationBandFor(crop.id),
              plantedSeedsPerAcre: result.plantedSeedsPerAcre,
              finalStandSeedsPerAcre: result.finalStandSeedsPerAcre,
              accepted: result.accepted,
              unresolved: result.unresolved,
            };
          }),
          basis:
            'provisional catalog seed counts (estimate, low confidence): acceptance guardrail only',
          enablingTool: 'plant_field',
        },
      };
    },
  },
};

const foodSafetyStatusTool: OrderedToolDefinition = {
  order: 2.0,
  tool: {
    name: 'get_food_safety_status',
    domain: 'observe',
    action: 'get_food_safety_status',
    phase: '*',
    readOnly: true,
    description:
      'Current herd withdrawal/treatment countdowns, lot lineage and sale holds, and honey withdrawal for residue-tested products. Also lists grain-lot grade and pre-harvest-interval (PHI) status so crop downgrades are visible without a full inventory dump. Reports present state only; no seeded residue outcome is previewed.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const herdId = stringArgAny(input, 'herdId', 'herd_id');
      const herds = state.livestock.filter(
        (herd) => herdId.length === 0 || herd.id === herdId,
      );
      if (herdId.length > 0 && herds.length === 0) {
        return { state, code: 'UNKNOWN_ID', data: { herdId } };
      }
      const ticks = state.clock.ticks;
      const residueLots = state.inventory.filter((lot) =>
        residueTestRequired(lot.productId),
      );
      const grainLots = state.inventory.filter(
        (lot) => !residueTestRequired(lot.productId) && lot.quantity > 0,
      );
      const apiaryBlocked = apiarySaleBlocked(state, 'honey_extracted');
      return {
        state,
        code: 'OK',
        data: {
          herds: herds.map((herd) => {
            const eligibility = checkLivestockSaleAllowed(
              herd.id,
              herd.treatments ?? [],
              ticks,
            );
            const withdrawalActive = herdWithdrawalActive(herd, ticks);
            const withdrawalTicksRemaining = herdWithdrawalTicksRemaining(
              herd,
              ticks,
            );
            return {
              herdId: herd.id,
              speciesId: herd.speciesId,
              head: herd.head,
              withdrawal: {
                active: withdrawalActive,
                ticksRemaining: withdrawalTicksRemaining,
                blockingTreatmentId: eligibility.blockingTreatmentId,
                treatments: (herd.treatments ?? []).map((treatment) => ({
                  id: treatment.id,
                  product: treatment.product,
                  startedTick: treatment.startedTick,
                  withdrawalTicks: treatment.withdrawalTicks,
                  ticksRemaining: Math.max(
                    0,
                    treatment.startedTick + treatment.withdrawalTicks - ticks,
                  ),
                })),
              },
              enablingTool: withdrawalActive
                ? 'manage_livestock action=treat'
                : 'get_herd_status',
            };
          }),
          lots: residueLots.map((lot) => {
            const traceable = traceabilityComplete(lot);
            const hold = lot as typeof lot & { lotHoldUntilTick?: number };
            const probe = lotWithdrawalProbe(
              state.livestock,
              lot,
              ticks,
              state.inventory,
            );
            // A processed finished good reads the live settlement gate
            // (`finishedGoodSaleGate`): expiry and source-herd withdrawal are
            // part of the block, so the readout agrees with sell_product.
            const finishedGood = lot.productId.startsWith('processed_');
            const saleBlock = finishedGood
              ? finishedGoodSaleGate(state, lot, state.clock)
              : lotFoodSafetySaleBlock({
                  productId: lot.productId,
                  withdrawalActive: probe.withdrawalActive,
                  traceable,
                });
            return {
              lotId: lot.id,
              productId: lot.productId,
              residueTestRequired: true,
              traceable,
              traceabilityLotId: traceabilityLotId(lot),
              holdActive: lotHoldActive(hold, ticks),
              holdUntilTick: hold.lotHoldUntilTick ?? null,
              saleBlock,
              enablingTool: finishedGood
                ? (finishedGoodSaleRefusal(saleBlock, lot.id)?.enablingTool ??
                  'sell_product')
                : saleBlock === 'TRACEABILITY_INCOMPLETE'
                  ? traceabilityRemediationTool(lot.productId)
                  : saleBlock === 'WITHDRAWAL_ACTIVE'
                    ? 'get_food_safety_status'
                    : 'sell_product',
            };
          }),
          grainLots: grainLots.map((lot) => {
            const harvestReport = (
              lot as {
                readonly harvestReport?: { readonly phiViolated?: unknown };
              }
            ).harvestReport;
            const phiViolated = harvestReport?.phiViolated === true;
            const grade = effectiveGradeForLot(lot);
            return {
              lotId: lot.id,
              productId: lot.productId,
              grade,
              persistedGrade: lot.grade ?? null,
              phiViolated,
              traceable: traceabilityComplete(lot),
              traceabilityLotId: traceabilityLotId(lot),
              enablingTool: 'sell_product',
            };
          }),
          apiary: {
            withdrawalActive: apiaryBlocked,
            colonies: state.apiary.length,
            enablingTool: !apiaryBlocked
              ? 'manage_bees'
              : honeyResidueViolationActive(state)
                ? 'clear_honey_residue'
                : 'manage_bees',
          },
          residueTestedProducts: [...RESIDUE_TESTED_PRODUCTS].sort(),
          residueTestFeeCents: RESIDUE_TEST_FEE_CENTS,
          residueTestFineCents: RESIDUE_TEST_FINE_CENTS,
          basis:
            'present withdrawal, lineage and hold state; no outcome preview',
        },
      };
    },
  },
};

const assessMineralStatusTool: OrderedToolDefinition = {
  order: 2.01,
  tool: {
    name: 'assess_mineral_status',
    domain: 'observe',
    action: 'assess_mineral_status',
    phase: '*',
    readOnly: true,
    description:
      'Read herd mineral inventory, daily need and cover, plus caller-reported deficiency flags marked as reported (not a diagnosis). Dry run; no supplement is consumed.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const herdId = stringArgAny(input, 'herdId', 'herd_id');
      const herd =
        herdId.length === 0
          ? state.livestock[0]
          : state.livestock.find((candidate) => candidate.id === herdId);
      if (herd === undefined) {
        return { state, code: 'UNKNOWN_ID', data: { herdId } };
      }
      const status = mineralStatus(herd, state.clock);
      return {
        state,
        code: 'OK',
        data: {
          herdId: herd.id,
          speciesId: herd.speciesId,
          head: herd.head,
          inventoryKg: status.inventoryKg,
          dailyNeedKg: status.dailyNeedKg,
          coverDays:
            status.dailyNeedKg > 0
              ? Math.round((status.inventoryKg / status.dailyNeedKg) * 100) /
                100
              : null,
          daysSinceSupplemented: status.daysSinceSupplemented,
          reportedDeficiencyFlags: status.deficiencyFlags,
          severityFromReportedFlags: deficiencySeverity(status.deficiencyFlags),
          dailyForageAllowanceKgPerHead: dailyForageAllowanceKgPerHead(
            herd.speciesId,
          ),
          conditionScore: herd.conditionScore ?? null,
          dryRun: true,
          enablingTool: 'manage_livestock',
          basis: 'mineralState flags are caller-reported, not diagnosed',
        },
      };
    },
  },
};

const assessCopperRiskTool: OrderedToolDefinition = {
  order: 2.02,
  tool: {
    name: 'assess_copper_risk',
    domain: 'observe',
    action: 'assess_copper_risk',
    phase: '*',
    readOnly: true,
    description:
      'Dry-run copper-toxicity assessment for a named herd, product and quantity using the pure livestock-nutrition curve. Species and head come from state; no lot is consumed.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        herdId: { type: 'string' },
        herd_id: { type: 'string' },
        productId: { type: 'string' },
        product_id: { type: 'string' },
        quantityKg: { type: 'number', exclusiveMinimum: 0 },
        quantity_kg: { type: 'number', exclusiveMinimum: 0 },
      },
    },
    invoke: (state, args) => {
      const input = asRecord(args);
      const herdId = stringArgAny(input, 'herdId', 'herd_id');
      const productId = stringArgAny(input, 'productId', 'product_id');
      const quantityKg = numberArg(input, 'quantityKg', Number.NaN);
      if (
        productId.length === 0 ||
        !Number.isFinite(quantityKg) ||
        quantityKg <= 0
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            reason: 'herdId, productId and positive quantityKg are required',
          },
        };
      }
      const herd = state.livestock.find((candidate) => candidate.id === herdId);
      if (herd === undefined) {
        return { state, code: 'UNKNOWN_ID', data: { herdId } };
      }
      const assessment = assessCopperRisk({
        speciesId: herd.speciesId,
        productId,
        quantityKg,
        head: herd.head,
      });
      return {
        state,
        code: 'OK',
        data: {
          herdId: herd.id,
          speciesId: herd.speciesId,
          head: herd.head,
          productId,
          quantityKg,
          assessment,
          dryRun: true,
          mutatesState: false,
          basis: 'provisional livestock-nutrition copper curve',
          enablingTool: assessment.poisoned ? 'manage_livestock' : null,
        },
      };
    },
  },
};

const lifecycleDutiesTool: OrderedToolDefinition = {
  order: 2.03,
  tool: {
    name: 'get_lifecycle_duties',
    domain: 'observe',
    action: 'get_lifecycle_duties',
    phase: '*',
    readOnly: true,
    description:
      'Published lifecycle chains and every duty with due window, operator minutes, enabling tools and consequence. Includes the separate aquaculture season chain marked as not yet catalog-published.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        chainId: { type: 'string' },
        chain_id: { type: 'string' },
      },
    },
    invoke: (state, args) => {
      const input = asRecord(args);
      const chainId = stringArgAny(input, 'chainId', 'chain_id');
      const chains = [...LIFECYCLE_CHAINS, AQUACULTURE_SEASON_CHAIN];
      const selected =
        chainId.length === 0
          ? chains
          : chains.filter((chain) => chain.id === chainId);
      if (selected.length === 0) {
        return { state, code: 'UNKNOWN_ID', data: { chainId } };
      }
      const audit = chainAuditReport(state);
      const auditRows = new Map(
        audit.rows.map((row) => [`${row.chainId}:${row.dutyId}`, row]),
      );
      const duties = selected.flatMap((chain) =>
        chain.duties.map((duty) => ({ chain, duty })),
      );
      return {
        state,
        code: 'OK',
        data: {
          chains: selected.map((chain) => ({
            chainId: chain.id,
            title: chain.title,
            seasonStartDay: chain.seasonStartDay,
            seasonEndDay: chain.seasonEndDay,
            seasonStage: chainSeasonStage(chain, state.clock.day),
            totalMinutes: chainTimeCostMinutes(chain),
            catalogPublished: chain.id !== AQUACULTURE_SEASON_CHAIN.id,
          })),
          duties: duties.map(({ chain, duty }) => {
            const auditRow = auditRows.get(`${chain.id}:${duty.id}`);
            const latestRecord = audit.records
              .slice()
              .reverse()
              .find(
                (record) =>
                  record.chainId === chain.id &&
                  record.dutyId === duty.id &&
                  record.yearIndex === state.clock.yearIndex,
              );
            return {
              chainId: chain.id,
              id: duty.id,
              title: duty.title,
              minutes: duty.timeCostMinutes,
              tools: [...duty.toolNames],
              consequence: duty.consequence,
              status: auditRow?.status ?? 'not_audited',
              dueDay: chainDutyDueDay(chain, duty),
              yearIndex: latestRecord?.yearIndex ?? null,
              lastDay: latestRecord?.day ?? null,
              enablingTool: duty.toolNames[0] ?? 'file_log_entry',
            };
          }),
          enablingTool: 'file_log_entry',
        },
      };
    },
  },
};

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems#Information, advice, and read-only diagnostics]]
/** New read-only tool entries spread into the observability fragment. */
export const w3ReadToolEntries: readonly OrderedToolDefinition[] = [
  cropProtectionLabelTool,
  recommendLimeTool,
  seedPopulationGuideTool,
  foodSafetyStatusTool,
  assessMineralStatusTool,
  assessCopperRiskTool,
  lifecycleDutiesTool,
];
