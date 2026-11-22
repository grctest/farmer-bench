/** Defines agent tools for field operations and crop work-order management. */
import { compareCodeUnits } from '../../core/canonical.ts';
import { uniform } from '../../core/rng.ts';
import {
  fieldPestQuality,
  pestPressureComponents,
} from '../../engine/agronomy.ts';
import {
  BENEFICIAL_PROFILES,
  beneficialFieldFactor,
  beneficialSuppression,
  isBeneficialId,
  releaseBeneficials,
} from '../../engine/beneficials.ts';
import { clockAtTick } from '../../engine/clock.ts';
import { recordViolation } from '../../engine/compliance.ts';
import {
  cropPlanBudget,
  latestCropPlan,
  recordCropPlan,
} from '../../engine/crop-plan.ts';
import { isEventActive } from '../../engine/events.ts';
import { scoutingSensorMultiplier } from '../../engine/info-sensors.ts';
import { infoDate } from '../../engine/info-state.ts';
import { scoutingSubscriptionMultiplier } from '../../engine/info-subscriptions.ts';
import { failedInfrastructureKinds } from '../../engine/infrastructure-assets.ts';
import { postLedgerEntry } from '../../engine/ledger.ts';
import {
  leafWetnessHours,
  PEST_PROFILES,
  pestDegreeDaysForDay,
  pestTreatmentDecision,
} from '../../engine/pests.ts';
import type { WorkOrderState } from '../../engine/scheduler/work-orders.ts';
import {
  applyNutrientFlux,
  type SoilState,
  soilTestPpmToKgHa,
} from '../../engine/soil.ts';
import {
  createSoilTestRecord,
  soilTestNitrateCredit,
} from '../../engine/soil-test.ts';
import {
  persistVariableRateToField,
  prescriptionRatesByZone,
} from '../../engine/soil-variable-rate.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  DEFAULT_TILE_SYSTEM,
  installTile,
  type TileSystem,
  tileInstallationCostCents,
  validateTileSystem,
} from '../../engine/tile-drainage.ts';
import { isTillageSystem } from '../../engine/tillage-policy.ts';
import {
  checkIrrigationFeasibility,
  fieldWaterSetbackCheck,
  irrigationWindowAdvice,
  walkPivotInspection,
} from '../../engine/water-rights.ts';
import { fieldWeather, weatherForRunDay } from '../../engine/weather.ts';
import type { OrderedToolDefinition } from '../registry-types.ts';
import { asRecord, numberArg, stringArgAny } from '../registry-types.ts';
import { createHarvestWorkOrder } from '../registry-work-order-harvest.ts';
import { createLimeWorkOrder } from '../registry-work-order-lime.ts';
import { createPlantingWorkOrder } from '../registry-work-order-planting.ts';
import {
  createFertilizerWorkOrder,
  createIrrigateWorkOrder,
  createSprayWorkOrder,
  createTerminateWorkOrder,
  createWinteriseIrrigationWorkOrder,
} from '../registry-work-orders.ts';

declare module '../../engine/state/field-state.ts' {
  interface ScoutingObservationState {
    readonly treatment?: {
      readonly treat: boolean;
      readonly economicThreshold: number;
      readonly currentPressure: number;
      readonly profileId: string;
    } | null;
  }
}

/** How long a scouting threshold decision stays valid for spray gating. */
const SPRAY_SCOUT_FRESHNESS_DAYS = 45;

/** Resistance level above which another chemistry pass is refused. */
const SPRAY_RESISTANCE_GATE = 0.9;

/** Refuses sprays contradicted by fresh scouting or extreme resistance. */
function sprayThresholdBlock(
  state: FarmState,
  fieldId: string,
): { readonly code: string; readonly data: Record<string, unknown> } | null {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined || field.cropStand === undefined) return null;
  const now = state.clock.yearIndex * 365 + state.clock.day;
  const latest = (field.scoutingHistory ?? []).find(
    (entry) => now - (entry.yearIndex * 365 + entry.day) >= 0,
  );
  if (latest !== undefined) {
    const age = now - (latest.yearIndex * 365 + latest.day);
    if (age <= SPRAY_SCOUT_FRESHNESS_DAYS) {
      const treatment = latest.treatment;
      if (treatment !== undefined && treatment !== null && !treatment.treat) {
        return {
          code: 'BELOW_ACTION_THRESHOLD',
          data: {
            fieldId,
            enablingTool: 'scout_field',
            scoutedDay: latest.day,
            reason:
              'most recent scouting is below the economic treatment threshold',
          },
        };
      }
    }
  }
  const resistance = Math.min(1, (field.sprayApplications ?? 0) * 0.05);
  if (resistance >= SPRAY_RESISTANCE_GATE) {
    return {
      code: 'RESISTANCE_LIMIT',
      data: {
        fieldId,
        enablingTool: 'scout_field',
        resistance,
        reason: 'same-mode resistance too high for another spray pass',
      },
    };
  }
  return null;
}

// @lat: [[tool-catalog#Tool catalog#Field and animals]]
// @lat: [[tool-domains#Tool domains#Registry groups]]
/** Shared field work tool entries constant used across field work calculations. */
export const fieldWorkToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 11,
    tool: {
      name: 'plant_field',
      domain: 'field_work',
      action: 'plant',
      phase: '*',
      description:
        'Create a full-field planting work order. seed_units is total seed in the first catalog rate unit. Pass both machine_id and operator to activate it; without both it stays proposed and the scheduler never runs it. Hiring crew does not remove the operator requirement. A field carrying a perennial block is occupied and cannot be planted to an annual crop.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        if (field?.perennialBlock !== undefined) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              fieldId,
              reason: 'BLOCK_FIELD_OCCUPIED',
              enablingTool: 'remove_perennial_block',
            },
          };
        }
        return createPlantingWorkOrder(state, args, context);
      },
    },
  },
  {
    order: 15,
    tool: {
      name: 'spray_field',
      domain: 'field_work',
      action: 'spray',
      phase: 'M/A/E',
      description:
        'Create a crop-protection spray work order. Requires product_id (crop_protection, per L) in inventory and rate_l_ac; operator needs sprayer_applicator cert at activation. Fresh scouting below the economic threshold or extreme same-mode resistance refuses the booking (re-scout with scout_field). Optional setup: nozzleId, pressurePsi (15-120), boomHeightM (0.3-1.5), waterVolumeLPerAc (20-400), tankMixIds (max 4 compatible only), expiredStockOverride. Optional ticket: mapRef, bufferM (>=0), stopRule {windKphMax, rainRisk}, rateCardId, readBack {confirmed, day, operatorId}. Under-rate trains resistance; streaky setup loses efficacy. Pass machine_id and operator to activate; otherwise the order stays proposed. Hiring crew does not remove the operator requirement.',
      invoke: (state, args, context) => {
        const fieldId = stringArgAny(asRecord(args), 'fieldId', 'field_id');
        const blocked = sprayThresholdBlock(state, fieldId);
        if (blocked !== null) {
          return { state, code: blocked.code, data: blocked.data };
        }
        return createSprayWorkOrder(state, args, context);
      },
    },
  },
  {
    order: 15.1,
    tool: {
      name: 'irrigate_field',
      domain: 'field_work',
      action: 'irrigate',
      phase: 'M/A/E',
      description:
        'Create an irrigation work order applying mm (or depthMm/depth_mm) of water (max 100 mm per order). Requires a water right covering the acres and available well capacity; pumping posts an electricity expense. Pass machine_id and operator to activate; otherwise the order stays proposed. Hiring crew does not remove the operator requirement.',
      invoke: (state, args, context) => {
        const created = createIrrigateWorkOrder(state, args);
        if (created.code !== 'OK') return created;
        const order = created.data as WorkOrderState;
        const field = created.state.fields.find(
          (candidate) => candidate.id === order.fieldId,
        );
        const effectData = order.effectData;
        if (field === undefined || effectData?.kind !== 'irrigate_field') {
          return created;
        }
        const failedAssets = failedInfrastructureKinds(state, field.id);
        if (failedAssets.includes('well') || failedAssets.includes('pump')) {
          return {
            state,
            code: 'IRRIGATION_ASSET_FAILED',
            data: { fieldId: field.id, failedAssets },
          };
        }
        const features = context?.catalog?.parcels.parcels.find(
          (parcel) => parcel.id === field.parcelId,
        )?.features;
        const feasibility = checkIrrigationFeasibility({
          ...(created.state.water === undefined
            ? {}
            : { water: created.state.water }),
          field,
          mm: effectData.mm,
          acres: order.acres,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          ...(features === undefined ? {} : { parcelFeatures: features }),
        });
        if (!feasibility.ok) {
          return {
            state,
            code: feasibility.code,
            data: feasibility.data,
          };
        }
        // Setback/runoff routing at order time: wellhead/ditch breaches ride
        // as warnings; the completion discounts the pass and repeats escalate
        // through the neighbour-complaint path like manure runoff does.
        const setback = fieldWaterSetbackCheck({
          ...(field.distanceToWaterM === undefined
            ? {}
            : { distanceToWaterM: field.distanceToWaterM }),
          ...(field.distanceToWellM === undefined
            ? {}
            : { distanceToWellM: field.distanceToWellM }),
          ...(field.distanceToHouseM === undefined
            ? {}
            : { distanceToHouseM: field.distanceToHouseM }),
          mm: effectData.mm,
        });
        // Repeat offenders are counted from their own order history: each
        // prior completed pass is re-checked against today's setbacks, so a
        // field habitually watered into the ditch escalates to a formal
        // neighbour complaint instead of collecting warnings forever.
        const priorSetbackBreaches = setback.breach
          ? created.state.workOrders.filter(
              (order) =>
                order.fieldId === field.id &&
                order.status === 'complete' &&
                order.effectData?.kind === 'irrigate_field' &&
                fieldWaterSetbackCheck({
                  ...(field.distanceToWaterM === undefined
                    ? {}
                    : { distanceToWaterM: field.distanceToWaterM }),
                  ...(field.distanceToWellM === undefined
                    ? {}
                    : { distanceToWellM: field.distanceToWellM }),
                  ...(field.distanceToHouseM === undefined
                    ? {}
                    : { distanceToHouseM: field.distanceToHouseM }),
                  mm: order.effectData.mm,
                }).breach,
            ).length
          : 0;
        const escalated = setback.breach && priorSetbackBreaches >= 3;
        const escalatedState = escalated
          ? recordViolation(created.state, {
              kind: 'community_complaint',
              fieldId: field.id,
            })
          : created.state;
        const orderWarnings = [
          ...setback.warnings,
          ...(escalated
            ? ['repeat_runoff:escalated_to_neighbour_complaint']
            : []),
        ];
        return {
          ...created,
          state: { ...escalatedState, water: feasibility.water },
          data: {
            ...asRecord(created.data),
            ...(orderWarnings.length === 0 ? {} : { warnings: orderWarnings }),
            ...(setback.breach ? { setbackBreach: true } : {}),
          },
        };
      },
    },
  },
  {
    order: 15.15,
    tool: {
      name: 'winterise_irrigation',
      domain: 'field_work',
      action: 'winterise',
      phase: 'M/A/E',
      description:
        'Winterise a field irrigation system ahead of the hard-freeze deadline (day 280). Skipping it risks a seeded burst-pipe/pump failure and repair cost on the Night tick.',
      invoke: (state, args) => createWinteriseIrrigationWorkOrder(state, args),
    },
  },
  {
    order: 15.16,
    tool: {
      name: 'inspect_pivot',
      domain: 'field_work',
      action: 'inspect',
      phase: '*',
      description:
        'Walk the pivot and read nozzle/uniformity state. Reports clogged nozzles and the under-watered share; optional uniformity_pct records a metered reading, service clears clogs.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        const uniformityRaw = input['uniformityPct'] ?? input['uniformity_pct'];
        if (
          uniformityRaw !== undefined &&
          (typeof uniformityRaw !== 'number' ||
            !Number.isFinite(uniformityRaw) ||
            uniformityRaw < 0 ||
            uniformityRaw > 100)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'uniformity_pct',
              reason: 'uniformity must be within 0-100',
            },
          };
        }
        const service = input['service'] === true;
        const metered =
          typeof uniformityRaw === 'number'
            ? uniformityRaw
            : field.pivotUniformityPct;
        const finding = walkPivotInspection(metered);
        // Servicing a clogged pivot clears it to a maintained 95; a metered
        // reading is otherwise recorded as the pivot's tracked state.
        const serviced = service && finding.clogged;
        const tracked = serviced ? 95 : metered;
        const next =
          tracked === undefined || tracked === field.pivotUniformityPct
            ? state
            : {
                ...state,
                fields: state.fields.map((candidate) =>
                  candidate.id === fieldId
                    ? { ...candidate, pivotUniformityPct: tracked }
                    : candidate,
                ),
              };
        return {
          state: next,
          code: 'OK',
          data: {
            fieldId,
            ...(tracked === undefined ? {} : { uniformityPct: tracked }),
            clogged: serviced ? false : finding.clogged,
            underWateredShare: serviced ? 0 : finding.underWateredShare,
            recommendation: serviced
              ? 'nozzles cleaned/replaced: uniformity restored to 95'
              : finding.recommendation,
            ...(serviced ? { serviced: true } : {}),
          },
        };
      },
    },
  },
  {
    order: 15.2,
    tool: {
      name: 'terminate_crop',
      domain: 'field_work',
      action: 'terminate',
      phase: 'M/A/E',
      description:
        'Terminate the standing crop/cover on a field (e.g. failed stand or cover mix) so it can be replanted. Pass machine_id and operator to activate; otherwise the order stays proposed. Hiring crew does not remove the operator requirement.',
      invoke: (state, args) => createTerminateWorkOrder(state, args),
    },
  },
  {
    order: 16,
    tool: {
      name: 'fertilise_field',
      domain: 'field_work',
      action: 'fertilize',
      phase: 'M/A/E',
      description:
        'Create a fertilizer work order using product_id and rate_lb_ac. Product must already be in inventory; acres defaults to the whole field. Fertilizer catalog units are on the named nutrient basis (N, P2O5, or K2O). Pass machine_id and operator to activate; otherwise the order stays proposed. Hiring crew does not remove the operator requirement.',
      invoke: (state, args, context) =>
        createFertilizerWorkOrder(state, args, context),
    },
  },
  {
    order: 16.5,
    tool: {
      name: 'apply_lime',
      domain: 'field_work',
      action: 'lime',
      phase: 'M/A/E',
      description:
        'Create a lime work order using tonsPerAcre of soil-amendment lime (product_id defaults to lime). Lime must already be in inventory; raises pH toward neutral.',
      invoke: (state, args, context) =>
        createLimeWorkOrder(state, args, context),
    },
  },
  {
    order: 17,
    tool: {
      name: 'harvest_field',
      domain: 'field_work',
      action: 'harvest',
      phase: '*',
      description:
        'Create a full-field harvest work order for a mature crop. Optional: headerId (must scope the crop), combine settings cylinderConcaveMm (0-30), fanRpm (400-1500), groundSpeedKph (2-12), rotorSpeedRpm, sieveOpeningMm; bad settings cause rotor loss and cracked-grain dockage. Pass machine_id and operator to activate; otherwise the order stays proposed. Hiring crew does not remove the operator requirement.',
      invoke: (state, args, context) =>
        createHarvestWorkOrder(state, args, context),
    },
  },
  {
    order: 17.5,
    tool: {
      name: 'scout_field',
      domain: 'field_work',
      action: 'scout',
      phase: '*',
      description:
        'Scout pest pressure (weeds/insects/disease) with a provisional economic threshold: treat when expected yield loss exceeds ~15% and no recent control is active. Optional zoneId scopes the read to one zone (ZONE_NOT_FOUND when unknown); sensors tighten only covered zones.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        // REALISM: I — additive zone scoping (read-only; mechanics unchanged).
        const zoneId = stringArgAny(input, 'zoneId', 'zone_id');
        const zones = (field.zones ?? []) as readonly {
          readonly id: string;
          readonly pestLevel?: number;
          readonly diseaseLevel?: number;
        }[];
        if (zoneId.length > 0 && !zones.some((zone) => zone.id === zoneId)) {
          return { state, code: 'ZONE_NOT_FOUND', data: { fieldId, zoneId } };
        }
        const stand = field.cropStand;
        if (stand === undefined) {
          return {
            state,
            code: 'NO_CROP',
            data: { fieldId, reason: 'nothing to scout on bare ground' },
          };
        }
        const daysPlanted =
          (state.clock.yearIndex - stand.plantingYear) * 365 +
          (state.clock.day - stand.plantingDay);
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const treated = state.workOrders.some(
          (order) =>
            order.fieldId === fieldId &&
            (order.operation === 'spray' || order.operation === 'weed') &&
            order.status === 'complete',
        );
        const outbreak = isEventActive(
          state.events,
          'pest_outbreak',
          state.clock.ticks,
        );
        const components = pestPressureComponents(
          seed,
          state.clock.day,
          fieldId,
          stand.cropId,
          Math.max(0, daysPlanted),
        );
        const profile = pestProfileForCrop(stand.cropId, components);
        const quality = fieldPestQuality(
          seed,
          state.clock.day,
          fieldId,
          stand.cropId,
          Math.max(0, daysPlanted),
          treated,
          false,
          outbreak,
          false,
          Math.min(0.5, (field.sprayApplications ?? 0) * 0.05),
          field.weedSeedbank ?? 0,
          beneficialFieldFactor(
            field,
            state.clock,
            profile === undefined ? undefined : profile.id,
          ),
        );
        const expectedLoss = Math.round((1 - quality) * 100);
        const weather = fieldWeather(
          weatherForRunDay({
            seed,
            climate: state.climate,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
          }),
          seed,
          fieldId,
          state.clock.day,
        );
        const epidemiology =
          profile === undefined
            ? undefined
            : pestEpidemiologyAdvice({
                profile,
                fieldId,
                cropId: stand.cropId,
                stand,
                weather,
                quality,
                ...(context?.catalog === undefined
                  ? {}
                  : { catalog: context.catalog }),
              });
        const scoutSeed = context?.seed ?? 'farmbench';
        const infoNetwork = state.extendedSystems?.infoNetwork;
        const current = infoDate(state.clock.yearIndex, state.clock.day);
        const noiseMultiplier = Math.max(
          0.15,
          Math.min(
            1,
            scoutingSensorMultiplier(
              infoNetwork?.sensors,
              'pest',
              fieldId,
              current,
            ) *
              scoutingSubscriptionMultiplier(
                infoNetwork?.subscriptionRecords,
                'pest',
                current,
              ),
          ),
        );
        const noiseFor = (key: string) =>
          1 +
          (uniform(
            scoutSeed,
            'agronomy.pest',
            state.clock.day,
            `${fieldId}:${key}`,
            0,
          ) *
            2 -
            1) *
            0.12 *
            noiseMultiplier;
        const observed = {
          weeds: Math.min(1, Math.max(0, components.weeds * noiseFor('weeds'))),
          insects: Math.min(
            1,
            Math.max(0, components.insects * noiseFor('insects')),
          ),
          disease: Math.min(
            1,
            Math.max(0, components.disease * noiseFor('disease')),
          ),
        };
        const observedQuality = Math.min(
          1,
          Math.max(0, quality * noiseFor('quality')),
        );
        const cureBlightPressure = field.cropQuality?.blightPressure;
        const observedBlightPressure =
          cureBlightPressure === undefined
            ? null
            : Math.round(
                Math.min(
                  1,
                  Math.max(0, cureBlightPressure * noiseFor('blight')),
                ) * 1000,
              ) / 1000;
        const observationId = `SCOUT-${fieldId}-${state.clock.yearIndex}-${state.clock.day}`;
        const scoutingEntry = {
          id: observationId,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          pressure:
            Math.round(
              Math.max(
                components.weeds,
                components.insects,
                components.disease,
              ) * 1000,
            ) / 1000,
          uncertainty: 0.08,
          source: 'walk' as const,
          treatment:
            epidemiology === undefined
              ? null
              : {
                  treat: epidemiology.treatment.treat,
                  economicThreshold: epidemiology.treatment.economicThreshold,
                  currentPressure: epidemiology.treatment.currentPressure,
                  profileId: epidemiology.profileId,
                },
        };
        const scoutedState = {
          ...state,
          fields: state.fields.map((candidate) =>
            candidate.id === fieldId
              ? {
                  ...candidate,
                  scoutingHistory: [
                    scoutingEntry,
                    ...(candidate.scoutingHistory ?? []),
                  ].slice(0, 12),
                }
              : candidate,
          ),
        };
        return {
          state: scoutedState,
          code: 'OK',
          data: {
            fieldId,
            ...(zoneId.length === 0 ? {} : { zoneId }),
            cropId: stand.cropId,
            stage: stand.stage,
            noiseMultiplier,
            weeds: Math.round(observed.weeds * 100) / 100,
            insects: Math.round(observed.insects * 100) / 100,
            disease: Math.round(observed.disease * 100) / 100,
            blightPressure: observedBlightPressure,
            blightPressureSource:
              cureBlightPressure === undefined ? null : 'blight_cure_model',
            pestQuality: Math.round(observedQuality * 1000) / 1000,
            expectedLossPct: Math.round((1 - observedQuality) * 100),
            recentlyTreated: treated,
            outbreakActive: outbreak,
            // the applied water-value weight at this stage,
            // so the same mm can be aimed at the peak window.
            irrigation: irrigationWindowAdvice(stand.cropId, stand.stage),
            ...(epidemiology === undefined ? {} : { epidemiology }),
            advice:
              epidemiology?.treatment.treat === true && !treated
                ? 'above economic threshold: treatment is expected to pay'
                : expectedLoss >= 15 && !treated
                  ? 'above threshold: spray or mechanical weeding pays'
                  : expectedLoss >= 15
                    ? 'above threshold but recently treated: re-scout before retreating (resistance)'
                    : 'below threshold: hold and re-scout',
          },
        };
      },
    },
  },
  {
    order: 18,
    tool: {
      name: 'soil_test',
      domain: 'field_work',
      action: 'soil_test',
      phase: '*',
      description:
        'Submit a routine soil test (pH, P/K, nitrate-N, ammonium-N, and organic matter). sampling_mode may be standard or precision_grid (2.5-acre cells); each composite costs $15 and returns seeded results after 1-3 business days. Optional zoneId scopes the read to one zone (validated, echoed; fee + lab delay unchanged).',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        if (fieldId === '') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'field_id',
              reason: 'field id is required',
            },
          };
        }
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        if (field === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'field_id',
              reason: 'field does not exist',
            },
          };
        }
        // REALISM: I — additive zone scoping (fee + lab delay unchanged).
        const soilZoneId = stringArgAny(input, 'zoneId', 'zone_id');
        if (
          soilZoneId.length > 0 &&
          !((field.zones ?? []) as readonly { id: string }[]).some(
            (zone) => zone.id === soilZoneId,
          )
        ) {
          return {
            state,
            code: 'ZONE_NOT_FOUND',
            data: { fieldId, zoneId: soilZoneId },
          };
        }
        if (context?.seed === undefined || context.seed.length === 0) {
          throw new TypeError('soil_test requires the run seed');
        }
        const requestedMode =
          input['samplingMode'] !== undefined
            ? input['samplingMode']
            : input['sampling_mode'];
        const samplingMode =
          requestedMode === undefined ? 'standard' : requestedMode;
        if (samplingMode !== 'standard' && samplingMode !== 'precision_grid') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'sampling_mode',
              reason: 'sampling mode must be standard or precision_grid',
            },
          };
        }
        const testId = `ST-${field.id}-${state.clock.yearIndex}-${state.clock.day}-${(field.soilTests?.length ?? 0) + 1}`;
        const test = createSoilTestRecord({
          id: testId,
          fieldId: field.id,
          acres: field.acres,
          soil: field.soil,
          clock: state.clock,
          seed: context.seed,
          samplingMode,
          widthM: field.widthM,
          lengthM: field.lengthM,
          samplingConditions: soilTestSamplingConditions(
            state,
            field.id,
            field.soil,
            context.seed,
          ),
        });
        if (state.finance.cashCents < test.costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              requiredCents: test.costCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          'Soil testing',
          [
            {
              accountId: 'professional_fees',
              direction: 'debit',
              amountCents: test.costCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: test.costCents,
            },
          ],
        );
        const zonePlan =
          samplingMode === 'precision_grid'
            ? precisionGridPrescription(test, field)
            : undefined;
        const replay = (field.soilTests ?? []).some(
          (existing) => existing.id === testId,
        );
        const nitrateCredit = replay
          ? null
          : soilTestNitrateCredit(
              test,
              state.clock,
              field.cropStand !== undefined,
            );
        const creditedKgHa =
          nitrateCredit === undefined || nitrateCredit === null
            ? 0
            : Math.round(nitrateCredit.creditedKgHa * 1000) / 1000;
        return {
          state: {
            ...state,
            finance: {
              ...state.finance,
              cashCents: state.finance.cashCents - test.costCents,
            },
            ledger,
            fields: state.fields.map((candidate) =>
              candidate.id === field.id
                ? {
                    ...candidate,
                    soil:
                      creditedKgHa > 0
                        ? applyNutrientFlux(candidate.soil, {
                            applied: { nitrogenKgHa: creditedKgHa },
                            cropUptake: {},
                            losses: {},
                          })
                        : candidate.soil,
                    soilTests: [...(candidate.soilTests ?? []), test],
                    ...(zonePlan === undefined
                      ? {}
                      : {
                          managementZones: zonePlan.zones,
                          prescriptions: zonePlan.prescriptions,
                        }),
                  }
                : candidate,
            ),
          },
          code: 'OK',
          data: {
            testId,
            fieldId,
            ...(soilZoneId.length === 0 ? {} : { zoneId: soilZoneId }),
            samplingMode: test.samplingMode,
            compositeCount: test.composites.length,
            compositeAreasAcres: test.composites.map(
              (composite) => composite.areaAcres,
            ),
            coresPerComposite: test.coresPerComposite,
            costCents: test.costCents,
            turnaroundBusinessDays: test.turnaroundBusinessDays,
            availableAt: { ...test.availableAt },
            uncertaintyMultiplier: test.uncertaintyMultiplier,
            appliedNitrateCreditKgHa: creditedKgHa,
            invalidatedAnalytes: [...(test.invalidatedAnalytes ?? [])],
            warnings: (test.warnings ?? []).map((warning) => ({
              ...warning,
              invalidatedAnalytes: [...warning.invalidatedAnalytes],
            })),
            ...(zonePlan === undefined
              ? {}
              : {
                  managementZones: zonePlan.zones,
                  prescriptions: zonePlan.prescriptions,
                  variableRate: zonePlan.variableRate,
                  ratesByZone: zonePlan.ratesByZone,
                }),
          },
        };
      },
    },
  },
  {
    order: 19,
    tool: {
      name: 'install_tile',
      domain: 'field_work',
      action: 'install_tile',
      phase: '*',
      description:
        'Install subsurface tile drainage on a field at catalog cost; drained fields reopen sooner when saturated.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        if (fieldId === '') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'field_id', reason: 'field id is required' },
          };
        }
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        if (field === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'field_id', reason: 'field does not exist' },
          };
        }
        if (field.drainage?.tileInstalled === true) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { fieldId, reason: 'field is already tiled' },
          };
        }
        if (field.soil.temperatureC <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { fieldId, reason: 'frozen ground cannot be trenched' },
          };
        }
        const system: TileSystem = {
          spacingM: numberArg(input, 'spacingM', DEFAULT_TILE_SYSTEM.spacingM),
          depthM: numberArg(input, 'depthM', DEFAULT_TILE_SYSTEM.depthM),
          drainageCoefficientMmPerDay: numberArg(
            input,
            'drainageCoefficientMmPerDay',
            DEFAULT_TILE_SYSTEM.drainageCoefficientMmPerDay,
          ),
          installCostCentsPerAcre: DEFAULT_TILE_SYSTEM.installCostCentsPerAcre,
        };
        try {
          validateTileSystem(system);
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: error instanceof Error ? error.message : String(error),
            },
          };
        }
        const wetSpotFraction = numberArg(input, 'wetSpotFraction', 0);
        const waterwayFraction = numberArg(input, 'waterwayFraction', 0);
        const tileCondition = numberArg(input, 'tileCondition', 1);
        const waterwayCondition = numberArg(input, 'waterwayCondition', 1);
        for (const [label, value] of [
          ['wetSpotFraction', wetSpotFraction],
          ['waterwayFraction', waterwayFraction],
          ['tileCondition', tileCondition],
          ['waterwayCondition', waterwayCondition],
        ] as const) {
          if (!Number.isFinite(value) || value < 0 || value > 1) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { field: label, reason: 'fraction must be within 0-1' },
            };
          }
        }
        const costCents = tileInstallationCostCents(field.acres, system);
        if (state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              requiredCents: costCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          'Tile installation',
          [
            {
              accountId: 'structures',
              direction: 'debit',
              amountCents: costCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: costCents },
          ],
        );
        return {
          state: {
            ...state,
            finance: {
              ...state.finance,
              cashCents: state.finance.cashCents - costCents,
            },
            ledger,
            fields: state.fields.map((candidate) =>
              candidate.id === field.id
                ? {
                    ...candidate,
                    drainage: installTile(
                      {
                        acres: field.acres,
                        tileInstalled: false,
                        tile: null,
                        wetSpotFraction,
                        waterwayFraction,
                        tileCondition,
                        waterwayCondition,
                      },
                      system,
                    ),
                  }
                : candidate,
            ),
          },
          code: 'OK',
          data: {
            fieldId,
            costCents,
            system,
            tileCondition,
            waterwayCondition,
          },
        };
      },
    },
  },
  {
    order: 24,
    tool: {
      name: 'manage_pasture',
      domain: 'field_work',
      action: 'pasture',
      phase: 'M/A/E',
      description:
        'Assign acres to pasture (action=assign), read standing forage (status), or cut hay/silage (action=cut, forage=hay|silage). Pasture is grazed by ruminant herds in the livestock tick.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const field = state.fields.find(
          (candidate) => candidate.id === fieldId,
        );
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        const action = (
          stringArgAny(input, 'action') || 'status'
        ).toLowerCase();
        if (action === 'status') {
          return {
            state,
            code: 'OK',
            data: {
              fieldId,
              pastureAcres: field.pastureAcres ?? 0,
              forageKgHa: field.forageKgHa ?? 0,
              forageKg: (field.forageKgHa ?? 0) * (field.pastureAcres ?? 0),
            },
          };
        }
        if (action === 'assign') {
          if (field.energyUse !== undefined) {
            return { state, code: 'FIELD_IS_ENERGY_SITE', data: { fieldId } };
          }
          const acres = numberArg(input, 'acres', field.acres);
          if (!Number.isFinite(acres) || acres <= 0 || acres > field.acres) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { acres, fieldAcres: field.acres },
            };
          }
          const failedAssets = failedInfrastructureKinds(state, fieldId);
          if (failedAssets.includes('fence') || failedAssets.includes('gate')) {
            return {
              state,
              code: 'PASTURE_ASSET_FAILED',
              data: { fieldId, failedAssets },
            };
          }
          if (field.cropStand !== undefined) {
            return {
              state,
              code: 'FIELD_HAS_CROP',
              data: { fieldId },
            };
          }
          return {
            state: {
              ...state,
              fields: state.fields.map((candidate) =>
                candidate.id === fieldId
                  ? {
                      ...candidate,
                      pastureAcres: acres,
                      forageKgHa: candidate.forageKgHa ?? 1_500,
                    }
                  : candidate,
              ),
            },
            code: 'OK',
            data: {
              fieldId,
              pastureAcres: acres,
              forageKgHa: field.forageKgHa ?? 1_500,
            },
          };
        }
        if (action === 'cut') {
          const forage = (stringArgAny(input, 'forage') || 'hay').toLowerCase();
          if (forage !== 'hay' && forage !== 'silage') {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { forage, allowed: ['hay', 'silage'] },
            };
          }
          const pastureAcres = field.pastureAcres ?? 0;
          const standingKgHa = field.forageKgHa ?? 0;
          const harvestedKg = Math.floor(standingKgHa * pastureAcres * 0.8);
          if (pastureAcres <= 0 || harvestedKg < 100) {
            return {
              state,
              code: 'INSUFFICIENT_FORAGE',
              data: { fieldId, pastureAcres, standingKgHa },
            };
          }
          const price =
            context?.catalog?.products.products.find(
              (product) => product.id === forage,
            )?.base_price.amount_cents ?? (forage === 'hay' ? 18 : 6);
          // Late cuts trade tonnage for stemmy low-feed-value hay: identical
          // tonnage cut late is worth less per kg through feedQualityFromValue.
          const cutDelayDays = Math.max(0, state.clock.day - 170);
          const maturityFactor = Math.max(
            0.55,
            Math.min(1, 1 - cutDelayDays * 0.004),
          );
          const lot = {
            id: `L-PASTURE-${state.clock.yearIndex}-${state.clock.day}-${state.inventory.length + 1}`,
            productId: forage,
            quantity: harvestedKg,
            unit: 'kg',
            valueCents: Math.round(harvestedKg * price * maturityFactor),
          };
          return {
            state: {
              ...state,
              inventory: [...state.inventory, lot],
              fields: state.fields.map((candidate) =>
                candidate.id === fieldId
                  ? {
                      ...candidate,
                      forageKgHa: standingKgHa * 0.2,
                      lastForageCutYearIndex: state.clock.yearIndex,
                      lastForageCutDay: state.clock.day,
                    }
                  : candidate,
              ),
            },
            code: 'OK',
            data: {
              fieldId,
              forage,
              harvestedKg,
              valueCents: lot.valueCents,
              lotId: lot.id,
              maturityFactor: Math.round(maturityFactor * 1000) / 1000,
              cutDay: state.clock.day,
            },
          };
        }
        return { state, code: 'VALIDATION_ERROR', data: { action } };
      },
    },
  },
  {
    order: 24.5,
    tool: {
      name: 'set_tillage_system',
      domain: 'field_work',
      action: 'set_tillage_system',
      phase: 'M/A/E',
      description:
        'Record a whole-field tillage strategy (no_till, strip_till, reduced, conventional, ridge) that shapes residue, compaction and erosion on later till passes.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const system = stringArgAny(input, 'tillageSystem', 'system');
        if (!isTillageSystem(system)) {
          return { state, code: 'VALIDATION_ERROR', data: { system } };
        }
        const index = state.fields.findIndex((field) => field.id === fieldId);
        const field = state.fields[index];
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        const fields = [...state.fields];
        fields[index] = { ...field, tillageSystem: system };
        return {
          state: { ...state, fields },
          code: 'OK',
          data: { fieldId, system },
        };
      },
    },
  },
  {
    order: 24.6,
    tool: {
      name: 'release_beneficials',
      domain: 'field_work',
      action: 'release_beneficials',
      phase: 'M/A/E',
      description:
        'Buy and release beneficial insects on a field for bounded, time-limited suppression of named pest guilds. Returns cost, release id and damage factor.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const beneficialId = stringArgAny(
          input,
          'beneficialId',
          'beneficial_id',
        );
        if (!isBeneficialId(beneficialId)) {
          return { state, code: 'UNKNOWN_PRODUCT', data: { beneficialId } };
        }
        const result = releaseBeneficials(
          state,
          fieldId,
          beneficialId,
          state.clock,
        );
        const releasedField = result.ok
          ? result.state.fields.find((field) => field.id === fieldId)
          : undefined;
        const targetPest = BENEFICIAL_PROFILES[beneficialId]?.targetPestIds[0];
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: {
                fieldId,
                beneficialId,
                costCents: result.costCents,
                ...(releasedField === undefined || targetPest === undefined
                  ? {}
                  : {
                      suppression: beneficialSuppression(
                        releasedField,
                        targetPest,
                        state.clock,
                      ),
                    }),
              },
            }
          : { state, code: result.code, data: { fieldId, beneficialId } };
      },
    },
  },
  {
    order: 24.7,
    tool: {
      name: 'record_crop_plan',
      domain: 'field_work',
      action: 'record_crop_plan',
      phase: 'M/A/E',
      description:
        'Record an agent-authored crop plan and enterprise budget for a field. All figures are supplied by the caller; no hidden yields or prices are revealed.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const num = (key: string) =>
          typeof input[key] === 'number' ? (input[key] as number) : 0;
        const result = recordCropPlan(
          state,
          {
            fieldId: stringArgAny(input, 'fieldId', 'field_id'),
            cropId: stringArgAny(input, 'cropId', 'crop_id', 'crop'),
            plannedAcres: num('plannedAcres'),
            targetYieldBuPerAcre: num('targetYieldBuPerAcre'),
            seedCostCentsPerAcre: num('seedCostCentsPerAcre'),
            fertilizerCostCentsPerAcre: num('fertilizerCostCentsPerAcre'),
            chemicalCostCentsPerAcre: num('chemicalCostCentsPerAcre'),
            expectedPriceCentsPerBu: num('expectedPriceCentsPerBu'),
            ...(stringArgAny(input, 'notes').length === 0
              ? {}
              : { notes: stringArgAny(input, 'notes') }),
          },
          state.clock,
        );
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: { plan: result.plan, budget: cropPlanBudget(result.plan) },
            }
          : { state, code: result.code, data: {} };
      },
    },
  },
  {
    order: 24.8,
    tool: {
      name: 'get_field_budget',
      domain: 'field_work',
      action: 'get_field_budget',
      phase: '*',
      description:
        'Return the most recent agent-authored crop plan and its computed budget for a field; returns no plan when none was recorded.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const plan = latestCropPlan(state, fieldId);
        return {
          state,
          code: 'OK',
          data: {
            fieldId,
            ...(plan === undefined
              ? { plan: null }
              : { plan, budget: cropPlanBudget(plan) }),
          },
        };
      },
    },
  },
];

/** Builds management zones and P/K prescriptions from grid soil samples. */
function precisionGridPrescription(
  test: ReturnType<typeof createSoilTestRecord>,
  field: FarmState['fields'][number],
) {
  const bulkDensityKgM3 =
    (test.bulkDensityGcm3 ?? field.soil.bulkDensityGcm3) * 1_000;
  const samples = test.composites.map((composite, index) => ({
    id: `S${index + 1}`,
    phosphorusKgHa: soilTestPpmToKgHa(
      composite.analytes.phosphorusPpm,
      test.sampleDepthCm,
      bulkDensityKgM3,
    ),
    potassiumKgHa: soilTestPpmToKgHa(
      composite.analytes.potassiumPpm,
      test.sampleDepthCm,
      bulkDensityKgM3,
    ),
    ph: composite.analytes.ph,
    organicMatterPct: composite.analytes.organicMatterPct,
  }));
  const persisted = persistVariableRateToField(
    field,
    {
      samples,
      maxZones: 3,
      nutrients: ['phosphorus', 'potassium'],
      ...(field.soilClass === undefined ? {} : { soilClass: field.soilClass }),
    },
    'standard',
  );
  const phosphorus = persisted.variableRate['phosphorus'];
  const potassium = persisted.variableRate['potassium'];
  return {
    zones: persisted.field.managementZones ?? [],
    prescriptions: persisted.field.prescriptions ?? [],
    variableRate: persisted.variableRate,
    ratesByZone: {
      phosphorus:
        phosphorus === undefined
          ? {}
          : prescriptionRatesByZone(phosphorus.prescription),
      potassium:
        potassium === undefined
          ? {}
          : prescriptionRatesByZone(potassium.prescription),
    },
  };
}

/** Chooses the most economically relevant pest profile for a crop. */
function pestProfileForCrop(
  cropId: string,
  components: {
    readonly weeds: number;
    readonly insects: number;
    readonly disease: number;
  },
) {
  const candidates = Object.values(PEST_PROFILES).filter(
    (profile) => profile.cropIds?.includes(cropId) ?? false,
  );
  if (candidates.length === 0) return undefined;
  const pressureFor = (kind: string): number =>
    kind === 'disease'
      ? components.disease
      : kind === 'insect'
        ? components.insects
        : components.weeds;
  return [...candidates].sort(
    (left, right) =>
      pressureFor(right.kind) - pressureFor(left.kind) ||
      compareCodeUnits(left.id, right.id),
  )[0];
}

/** Degree-day, leaf-wetness and treatment-economics block for scouting. */
function pestEpidemiologyAdvice(input: {
  readonly profile: (typeof PEST_PROFILES)[string];
  readonly fieldId: string;
  readonly cropId: string;
  readonly stand: {
    readonly stage: string;
    readonly gddAccrued: number;
  };
  readonly weather: ReturnType<typeof fieldWeather>;
  readonly quality: number;
  readonly catalog?: {
    crops: {
      crops: readonly {
        id: string;
        yield_ceiling: { quantity: number } | null;
        base_price: { amount_cents: number } | null;
      }[];
    };
  };
}) {
  const crop = input.catalog?.crops.crops.find(
    (candidate) => candidate.id === input.cropId,
  );
  const cropValueCentsPerAcre =
    crop === undefined ||
    crop.yield_ceiling === null ||
    crop.base_price === null
      ? 0
      : crop.yield_ceiling.quantity * crop.base_price.amount_cents;
  const leafWetness = leafWetnessHours({
    precipMm: input.weather.precipMm,
    tMinC: input.weather.tMinC,
    tMaxC: input.weather.tMaxC,
  });
  const degreeDays = pestDegreeDaysForDay(
    input.profile.baseTempC,
    input.profile.upperTempC,
    input.weather.tMinC,
    input.weather.tMaxC,
  );
  const pressure = Math.max(0, Math.min(1, 1 - input.quality));
  const stageSusceptible =
    input.profile.susceptibleStages === undefined ||
    input.profile.susceptibleStages.includes(input.stand.stage);
  const treatment = pestTreatmentDecision({
    profile: input.profile,
    pressure,
    cropValueCentsPerAcre,
    stageSusceptible,
  });
  return {
    profileId: input.profile.id,
    profileName: input.profile.name,
    kind: input.profile.kind,
    accumulatedDegreeDays: Math.round(input.stand.gddAccrued),
    todayDegreeDays: Math.round(degreeDays * 10) / 10,
    leafWetnessHours: Math.round(leafWetness * 10) / 10,
    actionThreshold: input.profile.actionThreshold,
    economicThreshold: treatment.economicThreshold,
    treatment,
  };
}

/** Soil test sampling conditions. */
function soilTestSamplingConditions(
  state: FarmState,
  fieldId: string,
  soil: SoilState,
  seed: string,
) {
  const currentAbsoluteDay = state.clock.yearIndex * 365 + state.clock.day - 1;
  const firstHistoryDay = Math.max(0, currentAbsoluteDay - 7);
  let precipitationPastSevenDaysMm = 0;
  for (
    let absoluteDay = firstHistoryDay;
    absoluteDay < currentAbsoluteDay;
    absoluteDay += 1
  ) {
    const day = (absoluteDay % 365) + 1;
    precipitationPastSevenDaysMm += fieldWeather(
      weatherForRunDay({
        seed,
        climate: state.climate,
        yearIndex: Math.floor(absoluteDay / 365),
        day,
      }),
      seed,
      fieldId,
      day,
    ).precipMm;
  }
  const daysSinceFertilizerApplication = state.workOrders
    .filter(
      (order) =>
        order.fieldId === fieldId &&
        order.operation === 'fertilize' &&
        order.status === 'complete' &&
        order.lastProgressTick !== null &&
        order.effectData?.kind === 'fertilize_soil',
    )
    .map((order) => {
      if (order.lastProgressTick === null) {
        throw new TypeError(
          `completed fertilizer work order ${order.id} has no application tick`,
        );
      }
      const appliedAt = clockAtTick(order.lastProgressTick);
      return (
        currentAbsoluteDay - (appliedAt.yearIndex * 365 + appliedAt.day - 1)
      );
    })
    .filter((days) => days >= 0)
    .sort((left, right) => left - right)[0];
  const daysSinceManureApplication = (
    state.extendedSystems?.compliance?.manureApplicationRecords ?? []
  )
    .filter((application) => application.fieldId === fieldId)
    .map((application) => {
      const appliedAt = application.appliedAt;
      return (
        currentAbsoluteDay - (appliedAt.yearIndex * 365 + appliedAt.day - 1)
      );
    })
    .filter((days) => days >= 0)
    .sort((left, right) => left - right)[0];
  return {
    daysSinceFertilizerApplication: daysSinceFertilizerApplication ?? null,
    daysSinceManureApplication: daysSinceManureApplication ?? null,
    waterContentFraction: soil.waterMm / 1_000,
    saturationFraction: soil.saturation,
    precipitationPastSevenDaysMm,
    precipitationHistoryDays: currentAbsoluteDay - firstHistoryDay,
  };
}
