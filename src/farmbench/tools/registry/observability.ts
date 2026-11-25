/** reporting: paginated zone/grid/herd observability + NAV report tools.
 *
 * Surface-only except `variable_rate_apply` (§I VRA mutation), which persists
 * approved per-zone plans so per-zone `fertilise_field` can consume them.
 * All lists paginate with cursor/limit capped at 25 items. Standard shapes
 * are untouched: new tools are additive and existing tools keep legacy
 * defaults when new params are omitted.
 */

import { barleyProteinPctFromNitrogen } from '../../engine/crop-nutrients.ts';
import {
  describeManagementZoneSeam,
  stripGuideText,
  ZONE_GDD_TARGETS,
  ZONE_SAFE_MOISTURE_PCT,
} from '../../engine/crop-zones.ts';
import {
  aerationEquilibriumMoisturePct,
  preSaleStorageRiskView,
  SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
} from '../../engine/drying.ts';
import { dairyPerCow } from '../../engine/livestock-cohorts.ts';
import {
  isPerennialCropId,
  PERENNIAL_PROFILES,
} from '../../engine/perennial-blocks.ts';
import {
  computeDetailedNav,
  forcedLiquidationBreakdown,
  reconcileNavBreakdown,
  type NavBreakdown,
} from '../../engine/scoring.ts';
import {
  dailyDenitrificationLossKgHa,
  phosphorusPotassiumRunoffKgHa,
  soilTrafficabilityReason,
  waterFilledPoreSpace,
} from '../../engine/soil.ts';
import { kgHaToLbAc } from '../../engine/soil-variable-rate.ts';
import {
  formatSprayStopRule,
  sprayStopBreach,
  weatherForSprayStop,
} from '../../engine/spray-ticket-terms.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  effectiveDrainageCoefficientMmPerDay,
  tileBlowoutProbability,
  waterwaySedimentLossForField,
} from '../../engine/tile-drainage.ts';
import {
  crustingEmergenceLossFraction,
  REPLANT_TRIGGERS,
  replantFeasible,
  replantTriggered,
} from '../../engine/timing-curves.ts';
import {
  dailyWeather,
  fieldWeatherProfileForField,
  weatherForField,
} from '../../engine/weather.ts';
import { assessWorkWindow } from '../../engine/work-windows.ts';
import {
  buildZoneAlerts,
  lotNavLines,
  OBS_ERRORS,
  paginate,
  pagingError,
  sensorScopeNote,
  zoneGrowingLines,
} from '../../engine/zone-observability.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationContext,
} from '../registry-types.ts';
import { observeToolEntries } from './observe.ts';
import {
  aquacultureForField,
  establishmentBlockFor,
  irrigationWindowForField,
  predictedHarvestMoistureFor,
  w3ReadToolEntries,
  waterBudgetFor,
} from './w3-read-tools.ts';

const soilReportTool = observeToolEntries.find(
  (entry) => entry.tool.name === 'get_soil_report',
)?.tool;

/** Read cursor limit. */
function readCursorLimit(input: Record<string, unknown>): {
  cursor: number;
  limit: number;
} {
  const cursor =
    typeof input['cursor'] === 'number'
      ? input['cursor']
      : typeof input['offset'] === 'number'
        ? (input['offset'] as number)
        : 0;
  const limit =
    typeof input['limit'] === 'number' ? (input['limit'] as number) : 25;
  return { cursor, limit };
}

/** Field list. */
function fieldList(state: FarmState, input: Record<string, unknown>) {
  const rawIds = input['field_ids'] ?? input['fieldIds'];
  const ids: string[] = Array.isArray(rawIds)
    ? rawIds.filter((v): v is string => typeof v === 'string')
    : [];
  const single = stringArgAny(input, 'fieldId', 'field_id');
  const wanted =
    ids.length > 0 ? ids : single.length > 0 ? [single] : undefined;
  return wanted === undefined
    ? state.fields
    : state.fields.filter((field) => wanted.includes(field.id));
}

const getStorageStatus: OrderedToolDefinition = {
  order: 1.4,
  tool: {
    name: 'get_storage_status',
    domain: 'observe',
    action: 'get_storage_status',
    phase: '*',
    description:
      'Read-only per-lot grain storage risk: moisture, wet-holding clock, mycotoxin index, silo heating, next-day spoilage and sample-grade suspicion, plus aeration equilibrium moisture from today’s weather.',
    readOnly: true,
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const lotId = stringArgAny(input, 'lotId', 'lot_id');
      const lots =
        lotId.length > 0
          ? state.inventory.filter((lot) => lot.id === lotId)
          : state.inventory;
      if (lotId.length > 0 && lots.length === 0) {
        return { state, code: 'UNKNOWN_LOT', data: { lotId } };
      }
      let airTemperatureC = 20;
      let relativeHumidityPct = 65;
      try {
        const weather = dailyWeather(
          context?.seed ?? 'farmbench',
          state.clock.day,
        );
        airTemperatureC = (weather.tMinC + weather.tMaxC) / 2;
        relativeHumidityPct = weather.relativeHumidityPct;
      } catch {
        airTemperatureC = 20;
        relativeHumidityPct = 65;
      }
      const requestedTemperature = input['grainTemperatureC'];
      if (
        typeof requestedTemperature === 'number' &&
        Number.isFinite(requestedTemperature)
      ) {
        airTemperatureC = Math.min(60, Math.max(-40, requestedTemperature));
      }
      const equilibriumMoisturePct = aerationEquilibriumMoisturePct(
        airTemperatureC,
        relativeHumidityPct,
      );
      return {
        state,
        code: 'OK',
        data: {
          airTemperatureC,
          relativeHumidityPct,
          equilibriumMoisturePct,
          mycotoxinSampleGradeThreshold: SAMPLE_GRADE_MYCOTOXIN_THRESHOLD,
          lots: preSaleStorageRiskView(lots, airTemperatureC).map((lot) => ({
            ...lot,
            equilibriumMoisturePct:
              lot.moisturePct === null ? null : equilibriumMoisturePct,
          })),
        },
      };
    },
  },
};

const getFieldStatus: OrderedToolDefinition = {
  order: 1.5,
  tool: {
    name: 'get_field_status',
    domain: 'observe',
    action: 'get_field_status',
    phase: '*',
    description:
      'Paginated field status with per-zone soil/stand/prescription summary plus establishment factors, water budget/irrigation window, seven-day predicted harvest moisture and pond view when present. Accepts field_ids[]; include_zones adds zone rows. Cursor pages at 25 items; sensor-covered zones note tighter reads.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const err = pagingError(
        input['cursor'] ?? input['offset'],
        input['limit'],
      );
      if (err !== null) {
        return {
          state,
          code: err === 'BATCH_TOO_LARGE' ? 'BATCH_TOO_LARGE' : err,
          data: {
            reason:
              err === 'BATCH_TOO_LARGE'
                ? 'limit must be <= 25 items per call'
                : 'cursor/limit must be non-negative safe integers',
          },
        };
      }
      const { cursor, limit } = readCursorLimit(input);
      const includeZones = input['include_zones'] !== false;
      const fields = fieldList(state, input);
      const water = waterBudgetFor(state);
      if (
        (input['field_ids'] !== undefined ||
          input['fieldIds'] !== undefined ||
          stringArgAny(input, 'fieldId', 'field_id').length > 0) &&
        fields.length === 0
      ) {
        return { state, code: 'UNKNOWN_ID', data: { fields: [] } };
      }
      const described = describeManagementZoneSeam(state);
      const rows = fields.map((field) => {
        const detail = described.fields.find(
          (candidateField) => candidateField.fieldId === field.id,
        );
        const zones = includeZones
          ? detail?.zones.map((zone) => ({
              zoneId: zone.id,
              acres: zone.acres,
              cropId: zone.cropId,
              yieldPotentialPct: zone.yieldPotentialPct,
            }))
          : undefined;
        const prescriptions = includeZones
          ? (
              (field.prescriptions ?? []) as readonly {
                readonly id: string;
                readonly zoneId: string;
                readonly productId: string;
                readonly ratePerAcre: number;
                readonly status: string;
              }[]
            ).map((prescription) => ({ ...prescription }))
          : undefined;
        const sensors = ((
          state.extendedSystems?.infoNetwork as
            | { sensors?: readonly { fieldId: string | null }[] }
            | undefined
        )?.sensors ?? []) as readonly { fieldId: string | null }[];
        return {
          fieldId: field.id,
          acres: field.acres,
          trafficable: field.trafficable,
          soilWaterMm: Math.round(field.soil.waterMm * 10) / 10,
          soilTempC: Math.round(field.soil.temperatureC * 10) / 10,
          soil: {
            texture: field.soil.texture,
            organicMatterPct:
              Math.round(field.soil.organicMatterPct * 100) / 100,
            nitrogenKgHa: Math.round(field.soil.nitrogenKgHa * 10) / 10,
            phosphorusKgHa: Math.round(field.soil.phosphorusKgHa * 10) / 10,
            potassiumKgHa: Math.round(field.soil.potassiumKgHa * 10) / 10,
            ph: Math.round(field.soil.ph * 10) / 10,
          },
          soilClass: field.soilClass,
          drainage: field.drainage === undefined ? null : { ...field.drainage },
          waterFilledPoreSpace:
            Math.round(waterFilledPoreSpace(field.soil) * 1000) / 1000,
          trafficabilityReason: soilTrafficabilityReason(field.soil),
          stoneLoad: field.stoneLoad ?? 0,
          compaction: field.compaction ?? 0,
          limeStatus: field.lime?.status ?? 'none',
          rainMmLast24h:
            (field as { rainMmLast24h?: number }).rainMmLast24h ?? 0,
          rainMmLast48h:
            (field as { rainMmLast48h?: number }).rainMmLast48h ?? 0,
          seasonPrecipMm:
            (field as { seasonPrecipMm?: number }).seasonPrecipMm ?? 0,
          tileInstalled: field.drainage?.tileInstalled ?? false,
          tileBlowout: field.drainage?.tileBlowout ?? false,
          tileConditionPct: Math.round(
            (field.drainage?.tileCondition ?? 1) * 100,
          ),
          effectiveDrainageMmPerDay:
            field.drainage === undefined
              ? 0
              : Math.round(
                  effectiveDrainageCoefficientMmPerDay(field.drainage) * 10,
                ) / 10,
          waterwayConditionPct: Math.round(
            (field.drainage?.waterwayCondition ?? 1) * 100,
          ),
          erosionLossKgHa: field.erosionLossKgHa ?? 0,
          soilLostKgHa: field.cropStand?.soilLostKgHa ?? 0,
          crustLossPct: field.cropStand?.crustLossPct ?? 0,
          emergedPlantsPerAcre: field.cropStand?.emergedPlantsPerAcre ?? null,
          replantRecommended: field.cropStand?.replantRecommended ?? false,
          leafWetnessHours: field.cropStand?.leafWetnessHours ?? null,
          infectionPressure: field.cropStand?.infectionPressure ?? null,
          hailDamagePct: field.cropStand?.hailDamagePct ?? null,
          frostDamagePct: field.cropStand?.frostDamagePct ?? null,
          floweringHotDays: field.cropStand?.floweringHotDays ?? null,
          predictedFloweringDay: field.cropStand?.predictedFloweringDay ?? null,
          waterStressKyStage: field.cropStand?.waterStressKyStage ?? null,
          etDeficitFactor: field.cropStand?.etDeficitFactor ?? null,
          weedSeedbank: field.weedSeedbank ?? null,
          herbicideCarryover: field.herbicideCarryover ?? null,
          sprayApplications: field.sprayApplications ?? 0,
          rei: field.rei === undefined ? null : { ...field.rei },
          tillageSystem: field.tillageSystem ?? null,
          gddAccrued: Math.round(field.gddAccrued),
          crop: field.cropStand
            ? { id: field.cropStand.cropId, stage: field.cropStand.stage }
            : null,
          blightPressure: field.cropQuality?.blightPressure ?? null,
          cropQuality:
            field.cropQuality === undefined ? null : { ...field.cropQuality },
          fieldHistory: (field.fieldHistory ?? []).slice(-4).map((entry) => ({
            cropId: entry.cropId,
            yearIndex: entry.yearIndex,
            ...(entry.yieldPerAcre === undefined
              ? {}
              : { yieldPerAcre: entry.yieldPerAcre }),
          })),
          plowRequiredNext: field.plowRequiredNext === true,
          zoneCount: detail?.zoneCount ?? 0,
          headlandAcres:
            Math.round(
              Math.max(
                0,
                field.acres -
                  (detail?.zones.reduce((sum, zone) => sum + zone.acres, 0) ??
                    0),
              ) * 100,
            ) / 100,
          ...(zones === undefined ? {} : { zones }),
          ...(prescriptions === undefined ? {} : { prescriptions }),
          sensor: sensorScopeNote(sensors, field.id).note,
          waterBudget: water,
          irrigationWindow: irrigationWindowForField(field),
          ...(() => {
            const establishment = establishmentBlockFor(
              field,
              context?.catalog,
            );
            return establishment === null ? {} : { establishment };
          })(),
          ...(() => {
            const predicted = predictedHarvestMoistureFor(
              state,
              field,
              context,
            );
            return predicted === null
              ? {}
              : { predictedHarvestMoisture: predicted };
          })(),
          ...(() => {
            const pond = aquacultureForField(state, field);
            return pond === null ? {} : { aquaculture: pond };
          })(),
        };
      });
      const page = paginate(rows, cursor, limit);
      return {
        state,
        code: 'OK',
        data: {
          fields: page.rows,
          total: page.total,
          nextCursor: page.nextCursor,
        },
      };
    },
  },
};

const getZoneDetail: OrderedToolDefinition = {
  order: 1.6,
  tool: {
    name: 'get_zone_detail',
    domain: 'observe',
    action: 'get_zone_detail',
    phase: '*',
    description:
      'Paginated per-zone detail: soil/stand/prescription/progress plus sensor scope. zoneId required; fieldId scopes the lookup. Cells page at 25.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const err = pagingError(
        input['cursor'] ?? input['offset'],
        input['limit'],
      );
      if (err !== null) {
        return {
          state,
          code: err === 'BATCH_TOO_LARGE' ? 'BATCH_TOO_LARGE' : err,
          data: { reason: 'cursor/limit invalid or limit > 25' },
        };
      }
      const { cursor, limit } = readCursorLimit(input);
      const zoneId = stringArgAny(input, 'zoneId', 'zone_id');
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      if (zoneId.length === 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: 'zoneId', reason: 'zoneId is required' },
        };
      }
      const fields =
        fieldId.length > 0
          ? state.fields.filter((field) => field.id === fieldId)
          : state.fields;
      if (fieldId.length > 0 && fields.length === 0) {
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      }
      for (const field of fields) {
        const zones = (field.zones ?? field.managementZones ?? []) as readonly {
          readonly id: string;
          readonly acres: number;
          readonly cropId?: string;
          readonly yieldPotentialPct?: number;
          readonly pestLevel?: number;
          readonly diseaseLevel?: number;
          readonly lastScoutedYearIndex?: number;
          readonly lastScoutedDay?: number;
          readonly progress?: Readonly<Record<string, number>>;
        }[];
        const zone = zones.find((zone) => zone.id === zoneId);
        if (zone === undefined) continue;
        const prescriptions = (
          (field.prescriptions ?? []) as readonly {
            readonly id: string;
            readonly zoneId: string;
            readonly productId: string;
            readonly ratePerAcre: number;
            readonly status: string;
          }[]
        ).filter((prescription) => prescription.zoneId === zoneId);
        const gridRef = field.gridRef as
          | {
              readonly widthCells: number;
              readonly heightCells: number;
              readonly cellM: number;
            }
          | undefined;
        const totalCells =
          gridRef !== undefined
            ? gridRef.widthCells * gridRef.heightCells
            : Math.max(1, Math.round(zone.acres * 2));
        const cells = Array.from({ length: totalCells }, (_, cellIndex) => ({
          cellIdx: cellIndex,
          zoneId,
        }));
        const page = paginate(cells, cursor, limit);
        const sensors = ((
          state.extendedSystems?.infoNetwork as
            | { sensors?: readonly { fieldId: string | null }[] }
            | undefined
        )?.sensors ?? []) as readonly { fieldId: string | null }[];
        return {
          state,
          code: 'OK',
          data: {
            fieldId: field.id,
            zoneId: zone.id,
            acres: zone.acres,
            cropId: zone.cropId ?? field.cropStand?.cropId ?? null,
            stage: field.cropStand?.stage ?? null,
            yieldPotentialPct: zone.yieldPotentialPct ?? 100,
            pestLevel: zone.pestLevel ?? null,
            diseaseLevel: zone.diseaseLevel ?? null,
            lastScouted:
              zone.lastScoutedDay !== undefined
                ? {
                    yearIndex: zone.lastScoutedYearIndex ?? 0,
                    day: zone.lastScoutedDay,
                  }
                : null,
            progress: zone.progress ?? {},
            prescriptions,
            grid:
              gridRef === undefined
                ? null
                : {
                    cellM: gridRef.cellM,
                    widthCells: gridRef.widthCells,
                    heightCells: gridRef.heightCells,
                    totalCells,
                  },
            cells: page.rows,
            cellsTotal: page.total,
            nextCursor: page.nextCursor,
            sensor: sensorScopeNote(sensors, field.id, zoneId).note,
          },
        };
      }
      return {
        state,
        code: OBS_ERRORS.zoneNotFound,
        data: { zoneId, ...(fieldId.length > 0 ? { fieldId } : {}) },
      };
    },
  },
};

/** Optional live-grid summary; null for standard/direct calls without a world. */
import { variableRateApply } from './observability-variable-rate.ts';

/**
 * Every scored NAV bucket, named explicitly. Neutral (zero) buckets are kept
 * so a run without automation/sensors/water rights still reconciles to the
 * same total as computeNav; no bucket is invented without a live mechanic in
 * NavBreakdown.
 */
function navComponents(nav: NavBreakdown): Record<string, number> {
  return {
    cash: nav.cash,
    inventory: nav.inventory,
    machinery: nav.machinery,
    structures: nav.structures,
    livestock: nav.livestock,
    apiary: nav.apiary,
    growingCrops: nav.growingCrops,
    perennialStands: nav.perennialStands,
    land: nav.land,
    receivables: nav.receivables,
    prepaidExpenses: nav.prepaidExpenses,
    coopEquity: nav.coopEquity,
    automationAssets: nav.automationAssets ?? 0,
    sensors: nav.sensors ?? 0,
    waterRights: nav.waterRights ?? 0,
    margin: nav.margin ?? 0,
    ecosystemCredits: nav.ecosystemCredits ?? nav.ecosystemCreditsNavCents ?? 0,
    environmentalQuality: nav.environmentalQuality ?? 0,
    landEnterpriseReceivable: nav.landEnterpriseReceivable ?? 0,
    leaseRentLiability: nav.leaseRentLiability ?? 0,
    termLoanDebt: nav.termLoanDebt,
    debt: nav.debt,
    obligations: nav.obligations,
  };
}

/** One labelled NAV basis with a reconciled, named-component breakdown. */
function navBasisSection(nav: NavBreakdown, basis: 'holding' | 'forced') {
  return {
    basis,
    totalCents: nav.total,
    components: navComponents(nav),
    reconciliation: reconcileNavBreakdown(nav),
  };
}

const getNavBreakdown: OrderedToolDefinition = {
  order: 6.6,
  tool: {
    name: 'get_nav_breakdown',
    domain: 'observe',
    action: 'get_nav_breakdown',
    phase: '*',
    description:
      'NAV with holding and forced-liquidation bases, named reconciled buckets, and per-zone/per-lot/per-head lines. Basis sections are always present; list sections page at 25 and reconcile to computeNav.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const err = pagingError(
        input['cursor'] ?? input['offset'],
        input['limit'],
      );
      if (err !== null) {
        return {
          state,
          code: err === 'BATCH_TOO_LARGE' ? 'BATCH_TOO_LARGE' : err,
          data: { reason: 'cursor/limit invalid or limit > 25' },
        };
      }
      const { cursor, limit } = readCursorLimit(input);
      const section =
        typeof input['section'] === 'string' ? input['section'] : 'all';
      const nav = computeDetailedNav(state);
      const forcedNav = forcedLiquidationBreakdown(state);
      const zones =
        section === 'all' || section === 'zones'
          ? paginate(zoneGrowingLines(state).lines, cursor, limit)
          : null;
      const lots =
        section === 'all' || section === 'lots'
          ? paginate(lotNavLines(state).lines, cursor, limit)
          : null;
      return {
        state,
        code: 'OK',
        data: {
          basis: 'holding',
          totalCents: nav.total,
          components: navComponents(nav),
          reconciliation: reconcileNavBreakdown(nav),
          holding: navBasisSection(nav, 'holding'),
          forced: navBasisSection(forcedNav, 'forced'),
          ...(zones === null
            ? {}
            : {
                zones: zones.rows,
                zonesTotal: zones.total,
                zonesNextCursor: zones.nextCursor,
              }),
          ...(lots === null
            ? {}
            : {
                lots: lots.rows,
                lotsTotal: lots.total,
                lotsNextCursor: lots.nextCursor,
              }),
          ...(section === 'all' || section === 'heads'
            ? (() => {
                const heads = paginate(nav.headLines, cursor, limit);
                return {
                  heads: heads.rows,
                  headsTotal: heads.total,
                  headsNextCursor: heads.nextCursor,
                };
              })()
            : {}),
        },
      };
    },
  },
};

const getZoneAlerts: OrderedToolDefinition = {
  order: 4.5,
  tool: {
    name: 'get_zone_alerts',
    domain: 'observe',
    action: 'get_zone_alerts',
    phase: '*',
    description:
      'Briefing deltas ZONE_COMPLETE / ZONE_STRESS_ALERT / PEN_HEALTH_ALERT / WITHDRAWAL_ACTIVE with cause chains. Paginated at 25.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const err = pagingError(
        input['cursor'] ?? input['offset'],
        input['limit'],
      );
      if (err !== null) {
        return {
          state,
          code: err === 'BATCH_TOO_LARGE' ? 'BATCH_TOO_LARGE' : err,
          data: { reason: 'cursor/limit invalid or limit > 25' },
        };
      }
      const { cursor, limit } = readCursorLimit(input);
      const type =
        typeof input['type'] === 'string' ? input['type'] : undefined;
      const all = buildZoneAlerts(state).filter(
        (alert) => type === undefined || alert.type === type,
      );
      const page = paginate(all, cursor, limit);
      return {
        state,
        code: 'OK',
        data: {
          alerts: page.rows,
          total: page.total,
          nextCursor: page.nextCursor,
        },
      };
    },
  },
};

const milkTest: OrderedToolDefinition = {
  order: 81.5,
  tool: {
    name: 'milk_test',
    domain: 'livestock',
    action: 'milk_test',
    phase: '*',
    description:
      'Lab milk quality per cow plus tank aggregate: fat, protein, SCC, residue. Treated/withdrawal cows are reported dumped per head; tank sums saleable cows only.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const herdId = stringArgAny(input, 'herdId', 'herd_id');
      const herd =
        herdId.length > 0
          ? state.livestock.find((herd) => herd.id === herdId)
          : (state.livestock.find((herd) => herd.speciesId === 'dairy_cow') ??
            state.livestock[0]);
      if (herd === undefined) {
        return { state, code: 'UNKNOWN_ID', data: { herdId } };
      }
      if (herd.speciesId !== 'dairy_cow') {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { herdId: herd.id, reason: 'milk_test applies to dairy_cow' },
        };
      }
      const individuals = (herd.individuals ?? []) as readonly {
        readonly id: string;
        readonly cohortId?: string;
        readonly lactationDay?: number;
        readonly milkLbDay?: number;
        readonly scc?: number;
        readonly status?: string;
      }[];
      const perCow =
        individuals.length > 0
          ? dairyPerCow(
              individuals.map((animal) => ({
                id: animal.id,
                herdId: herd.id,
                ...(animal.cohortId === undefined
                  ? {}
                  : { cohortId: animal.cohortId }),
                ...(animal.lactationDay === undefined
                  ? {}
                  : { lactationDay: animal.lactationDay }),
                ...(animal.milkLbDay === undefined
                  ? {}
                  : { milkLbDay: animal.milkLbDay }),
                ...(animal.scc === undefined ? {} : { scc: animal.scc }),
                status: (animal.status ?? 'active') as
                  | 'active'
                  | 'sold'
                  | 'dead'
                  | 'culled',
              })),
              { currentTick: state.clock.ticks },
            )
          : null;
      const err = pagingError(
        input['cursor'] ?? input['offset'],
        input['limit'],
      );
      if (err !== null) {
        return {
          state,
          code: err === 'BATCH_TOO_LARGE' ? 'BATCH_TOO_LARGE' : err,
          data: { reason: 'cursor/limit invalid or limit > 25' },
        };
      }
      const { cursor, limit } = readCursorLimit(input);
      const cows =
        perCow !== null ? paginate(perCow.cows, cursor, limit) : null;
      return {
        state,
        code: 'OK',
        data: {
          herdId: herd.id,
          bulkScc: herd.scc ?? null,
          milkFatPct: herd.milkFatPct ?? null,
          milkProteinPct: herd.milkProteinPct ?? null,
          ...(perCow === null
            ? {
                basis: 'herd aggregate (no per-head table)',
                tankLbDay: null,
                dumpedLbDay: null,
              }
            : {
                basis: 'per-cow + tank aggregate of saleable cows',
                tankLbDay: perCow.tankLbDay,
                dumpedLbDay: perCow.dumpedLbDay,
                cows: cows?.rows,
                cowsTotal: cows?.total,
                nextCursor: cows?.nextCursor,
              }),
        },
      };
    },
  },
};

const getCropGuide: OrderedToolDefinition = {
  order: 7.5,
  tool: {
    name: 'get_crop_guide',
    domain: 'observe',
    action: 'get_crop_guide',
    phase: '*',
    description:
      'Reference bulletin: stages, GDD targets, planting windows, intercrop strip options and zone harvest thresholds. Mechanics only, no agronomic judgment.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const crop = stringArgAny(input, 'crop', 'cropId', 'crop_id') || 'corn';
      void context;
      const gddTarget = ZONE_GDD_TARGETS[crop] ?? null;
      const strips = state.fields.flatMap((field) =>
        (
          (field.zones ?? []) as readonly {
            readonly id: string;
            readonly acres: number;
            readonly cropId?: string;
            readonly stripWidthM?: number;
            readonly companionZoneId?: string;
            readonly cropStand?: { readonly cropId: string };
          }[]
        ).map((zone) => ({
          id: zone.id,
          acres: zone.acres,
          stripWidthM: zone.stripWidthM,
          cropStand: zone.cropStand,
          cropId: zone.cropId,
          companionZoneId: zone.companionZoneId,
        })),
      );
      return {
        state,
        code: 'OK',
        data: {
          crop,
          gddTarget,
          ...(isPerennialCropId(crop)
            ? {
                perennial: {
                  cropId: crop,
                  ...PERENNIAL_PROFILES[crop],
                  noMonetizationPath:
                    PERENNIAL_PROFILES[crop].bearingAgeYears > 1,
                  enablingTool: 'get_perennial_profiles',
                },
              }
            : {}),
          bulletin: {
            stages: [
              'planted',
              'emergence',
              'vegetative',
              'flowering',
              'grain_fill',
              'mature',
            ],
            intercrop:
              'strip intercrop: 2–6 adjacent zones with companion links; manage/spray/harvest each zone separately; true within-row mixing is not modeled',
            strips:
              strips.length > 0
                ? stripGuideText(
                    strips.map((strip) => ({
                      id: strip.id,
                      acres: strip.acres,
                      ...(strip.stripWidthM === undefined
                        ? {}
                        : { stripWidthM: strip.stripWidthM }),
                      ...(strip.cropStand === undefined
                        ? {}
                        : { cropStand: strip.cropStand as never }),
                      ...(strip.cropId === undefined
                        ? {}
                        : { cropId: strip.cropId }),
                      ...(strip.companionZoneId === undefined
                        ? {}
                        : { companionZoneId: strip.companionZoneId }),
                    })),
                  )
                : null,
            zonePlanting:
              'zone tools accept zoneId; plant/harvest/terminate/replant each zone separately with its own acres. ' +
              'Whole-field verbs on heterogeneous fields book and fan out per zone with per-zone outcome lines plus a MIXED_FIELD_USE_ZONE_TOOL notice (never a refusal). ' +
              '2-zone rotation demo: plant Z-01 to corn and Z-02 to soybean, manage/spray each strip separately, harvest two lots. ' +
              'Failed stands need terminate/replant per zone; neighbors keep growing.',
            lotsAndMarkets:
              'harvest returns one lot per zone (L-{field}-{zone}-{crop}) with per-zone grade/moisture/dock; sell_spot and haul accept lotId for separate sales. ' +
              'Zone yields aggregate for field-level insurance; price per lot for marketing.',
            thresholds: {
              zoneHarvest:
                'mature stage; PHI cleared; failed stands need terminate/replant (ZONE_FAILED)',
              moisture: `safe storage ≤ ${ZONE_SAFE_MOISTURE_PCT}%; high-moisture lots dock 6% (sample 12%)`,
              replant:
                'refused only when remaining GDD cannot finish the crop before frost',
            },
            options: [
              'single-zone whole field',
              '2-zone intercrop strips',
              'variable-rate per zone via variable_rate_apply + fertilise_field',
            ],
          },
        },
      };
    },
  },
};

const getMaltingNGuidance: OrderedToolDefinition = {
  order: 7.6,
  tool: {
    name: 'get_malting_n_guidance',
    domain: 'observe',
    action: 'get_malting_n_guidance',
    phase: '*',
    readOnly: true,
    description:
      'Malting-barley N guidance: published protein response surface, the N-rate band hitting the 9–12.5% protein spec, timing uplifts and germination derived from a real seed lot record. Read-only; no rate is applied.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const timing =
        input['nitrogenTiming'] === 'top_dress' ||
        input['nitrogenTiming'] === 'side_dress'
          ? (input['nitrogenTiming'] as 'top_dress' | 'side_dress')
          : 'pre_plant';
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field =
        fieldId.length > 0
          ? state.fields.find((candidate) => candidate.id === fieldId)
          : undefined;
      const supplied = numberArg(input, 'soilNSupplyLbAc', Number.NaN);
      const soilNSupplyLbAc = Number.isFinite(supplied)
        ? supplied
        : field === undefined
          ? 20
          : Math.round(kgHaToLbAc(field.soil.nitrogenKgHa) * 10) / 10;
      const proteinAt = (rate: number) =>
        barleyProteinPctFromNitrogen({
          nitrogenRateLbAc: rate,
          nitrogenTiming: timing,
          soilNSupplyLbAc,
        });
      const responseSurface = Array.from({ length: 11 }, (_, index) => {
        const rate = index * 20;
        return { nitrogenRateLbAc: rate, proteinPct: proteinAt(rate) };
      });
      const inBand: number[] = [];
      for (let rate = 0; rate <= 400; rate += 1) {
        const protein = proteinAt(rate);
        if (protein >= 9 && protein <= 12.5) inBand.push(rate);
      }
      const seedLotId = stringArgAny(input, 'seedLotId', 'lotId', 'seedLotKey');
      const seedLot =
        (seedLotId.length > 0
          ? state.inventory.find(
              (lot) =>
                lot.id === seedLotId || lot.seedLot?.lotKey === seedLotId,
            )?.seedLot
          : state.inventory.find(
              (lot) => lot.seedLot?.germinationPct !== undefined,
            )?.seedLot) ?? undefined;
      const storageFactor =
        seedLot?.storageCondition === 'uncontrolled'
          ? 0.95
          : seedLot?.storageCondition === 'ambient_shed'
            ? 0.98
            : 1;
      const germinationPct =
        seedLot?.germinationPct === undefined
          ? null
          : Math.round(seedLot.germinationPct * storageFactor * 100) / 100;
      return {
        state,
        code: 'OK',
        data: {
          crop: 'barley',
          targetProteinPct: [9, 12.5],
          nitrogenTiming: timing,
          soilNSupplyLbAc,
          responseSurface,
          rateBandLbAc:
            inBand.length > 0
              ? { min: inBand[0], max: inBand[inBand.length - 1] }
              : null,
          timingUplifts: {
            pre_plant: 1,
            side_dress: 1.2,
            top_dress: 1.6,
          },
          germinationPct,
          seedLotKey: seedLot?.lotKey ?? null,
          enablingTool: germinationPct === null ? 'order_input' : null,
        },
      };
    },
  },
};

const getSoilStatus: OrderedToolDefinition = {
  order: 1.8,
  tool: {
    name: 'get_soil_status',
    domain: 'observe',
    action: 'get_soil_report',
    phase: '*',
    description:
      'Alias of get_soil_report: soil-test history, completed results and a low-confidence texture prior. Accepts the same fieldId/field_id argument.',
    invoke: (state, args, context) =>
      soilReportTool === undefined
        ? {
            state,
            code: 'TOOL_NOT_AVAILABLE',
            data: { reason: 'get_soil_report is not registered' },
          }
        : soilReportTool.invoke(state, args, context),
  },
};

/** Current-day weather for a read, when the run seed is available. */
function weatherForRead(
  state: FarmState,
  context: ToolInvocationContext | undefined,
): ReturnType<typeof dailyWeather> | undefined {
  if (context?.seed === undefined) return undefined;
  try {
    return dailyWeather(context.seed, state.clock.day);
  } catch {
    return undefined;
  }
}

/** Single field for a field-scoped read, or the first field as a default. */
function readField(
  state: FarmState,
  fieldId: string,
): FarmState['fields'][number] | undefined {
  return fieldId.length === 0
    ? state.fields[0]
    : state.fields.find((field) => field.id === fieldId);
}

const getFieldMicroclimate: OrderedToolDefinition = {
  order: 1.9,
  tool: {
    name: 'get_field_microclimate',
    domain: 'observe',
    action: 'get_field_microclimate',
    phase: '*',
    readOnly: true,
    description:
      'Return each field persisted microclimate profile, resolved location and local weather (rain/temperature/wind) versus the regional signal, plus the smoke/lightning work-window verdict. Accepts fieldId/field_id.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const fields =
        fieldId.length === 0 ? state.fields : fieldList(state, input);
      if (fieldId.length > 0 && fields.length === 0) {
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      }
      const regional = weatherForRead(state, context);
      const workWindow = assessWorkWindow(
        state,
        state.fields.some((field) => field.trafficable),
      );
      const rows = fields.map((field) => {
        const profile = fieldWeatherProfileForField(field);
        const local =
          context?.seed === undefined
            ? undefined
            : weatherForField({
                seed: context.seed,
                ...(state.climate === undefined
                  ? {}
                  : { climate: state.climate }),
                yearIndex: state.clock.yearIndex,
                day: state.clock.day,
                fieldId: field.id,
                profile,
              });
        return {
          fieldId: field.id,
          profile,
          rainMmLast24h:
            (field as { rainMmLast24h?: number }).rainMmLast24h ?? 0,
          rainMmLast48h:
            (field as { rainMmLast48h?: number }).rainMmLast48h ?? 0,
          seasonPrecipMm:
            (field as { seasonPrecipMm?: number }).seasonPrecipMm ?? 0,
          localWeather:
            local === undefined
              ? null
              : {
                  tMinC: local.tMinC,
                  tMaxC: local.tMaxC,
                  precipMm: local.precipMm,
                  windMs: local.windMs,
                },
          regionalPrecipMm: regional?.precipMm ?? null,
          workWindow: {
            spray: {
              status: workWindow.spray.status,
              code: workWindow.spray.code,
            },
            outdoor: {
              status: workWindow.outdoor.status,
              code: workWindow.outdoor.code,
            },
          },
          enablingTool: 'manage_work_windows',
        };
      });
      return { state, code: 'OK', data: { microclimates: rows } };
    },
  },
};

const getDrainageRisk: OrderedToolDefinition = {
  order: 1.91,
  tool: {
    name: 'get_drainage_risk',
    domain: 'observe',
    action: 'get_drainage_risk',
    phase: '*',
    readOnly: true,
    description:
      'Return water-filled pore space, ponding, tile condition/blowout, effective drainage, waterway condition, blowout probability and waterway sediment loss for a field. Accepts fieldId/field_id.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field = readField(state, fieldId);
      if (field === undefined)
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      const wx = weatherForRead(state, context);
      const drainage = field.drainage;
      const wfps = waterFilledPoreSpace(field.soil);
      const rainMm = wx?.precipMm ?? 0;
      const blowoutProbability =
        drainage?.tileInstalled === true
          ? tileBlowoutProbability({
              rainMm,
              slopePct: 0,
              ...(drainage.tileCondition === undefined
                ? {}
                : { tileCondition: drainage.tileCondition }),
              ...(drainage.outletBlocked === undefined
                ? {}
                : { outletBlocked: drainage.outletBlocked }),
            })
          : 0;
      const sedimentLossKgHa =
        drainage === undefined
          ? 0
          : waterwaySedimentLossForField({
              field: drainage,
              runoffMm: rainMm,
              slopePct: 0,
            });
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          waterFilledPoreSpace: Math.round(wfps * 1000) / 1000,
          pondDepthMm: Math.round(Math.max(0, wfps - 0.85) * 100) / 10,
          tileInstalled: drainage?.tileInstalled ?? false,
          tileBlowout: drainage?.tileBlowout ?? false,
          tileConditionPct: Math.round((drainage?.tileCondition ?? 1) * 100),
          effectiveDrainageMmPerDay:
            drainage === undefined
              ? 0
              : Math.round(
                  effectiveDrainageCoefficientMmPerDay(drainage) * 10,
                ) / 10,
          waterwayConditionPct: Math.round(
            (drainage?.waterwayCondition ?? 1) * 100,
          ),
          blowoutProbability: Math.round(blowoutProbability * 1000) / 1000,
          sedimentLossKgHa,
          trafficabilityReason: soilTrafficabilityReason(field.soil),
          enablingTool:
            drainage?.tileInstalled === true ? 'repair_tile' : 'install_tile',
        },
      };
    },
  },
};

const getErosionStatus: OrderedToolDefinition = {
  order: 1.92,
  tool: {
    name: 'get_erosion_status',
    domain: 'observe',
    action: 'get_erosion_status',
    phase: '*',
    readOnly: true,
    description:
      'Return season soil loss, phosphorus/potassium runoff and waterway sediment for a field, with the cover-management lever. Accepts fieldId/field_id.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field = readField(state, fieldId);
      if (field === undefined)
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      const wx = weatherForRead(state, context);
      const runoff = phosphorusPotassiumRunoffKgHa({
        phosphorusKgHa: field.soil.phosphorusKgHa,
        potassiumKgHa: field.soil.potassiumKgHa,
        precipMm: wx?.precipMm ?? 0,
        slopePct: 0,
        coverPct: (field.residueKgHa ?? 0) > 0 ? 60 : 0,
      });
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          erosionLossKgHa: field.erosionLossKgHa ?? 0,
          soilLostKgHa: field.cropStand?.soilLostKgHa ?? 0,
          runoffPKgHa: Math.round(runoff.phosphorusKgHa * 100) / 100,
          runoffKKgHa: Math.round(runoff.potassiumKgHa * 100) / 100,
          waterwayConditionPct: Math.round(
            (field.drainage?.waterwayCondition ?? 1) * 100,
          ),
          enablingTool: 'get_soil_report',
        },
      };
    },
  },
};

const getNutrientStatus: OrderedToolDefinition = {
  order: 1.93,
  tool: {
    name: 'get_nutrient_status',
    domain: 'observe',
    action: 'get_nutrient_status',
    phase: '*',
    readOnly: true,
    description:
      'Return soil N/P/K pools, pH and lime status, and sufficiency rows for a field. Accepts fieldId/field_id and optional growthStageAtApplication.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field = readField(state, fieldId);
      if (field === undefined)
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      const growthStage =
        typeof input['growthStageAtApplication'] === 'string'
          ? input['growthStageAtApplication']
          : null;
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          soil: {
            nitrogenKgHa: field.soil.nitrogenKgHa,
            phosphorusKgHa: field.soil.phosphorusKgHa,
            potassiumKgHa: field.soil.potassiumKgHa,
            ph: field.soil.ph,
          },
          limeStatus: field.lime?.status ?? 'none',
          stoneLoad: field.stoneLoad ?? 0,
          compaction: field.compaction ?? 0,
          growthStageAtApplication: growthStage,
          sufficiency: {
            nitrogen: 'see get_corn_mrtn_n_rate_band for a calibrated band',
            phosphorus:
              field.soil.phosphorusKgHa >= 12 ? 'excessive' : 'adequate',
            potassium:
              field.soil.potassiumKgHa >= 90 ? 'excessive' : 'adequate',
          },
          enablingTool: 'fertilise_field',
        },
      };
    },
  },
};

const getNitrogenBalance: OrderedToolDefinition = {
  order: 1.94,
  tool: {
    name: 'get_nitrogen_balance',
    domain: 'observe',
    action: 'get_nitrogen_balance',
    phase: '*',
    readOnly: true,
    description:
      'Return a field current-day nitrogen balance: soil nitrate pool, mineralization and denitrification fluxes, and the water-filled pore space gate. Accepts fieldId/field_id.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field = readField(state, fieldId);
      if (field === undefined)
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      const wfps = waterFilledPoreSpace(field.soil);
      const nitrate = field.soil.nitrateNitrogenKgHa ?? field.soil.nitrogenKgHa;
      const denitrification = dailyDenitrificationLossKgHa({
        nitrateNitrogenKgHa: Math.max(0, nitrate),
        soilTemperatureC: field.soil.temperatureC,
        waterFilledPoreSpace: wfps,
      });
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          soilNitrateKgHa: nitrate,
          waterFilledPoreSpace: Math.round(wfps * 1000) / 1000,
          denitrificationKgHaToday: Math.round(denitrification * 1000) / 1000,
          anaerobicGateOpen: wfps > 0.6,
          seasonPrecipMm:
            (field as { seasonPrecipMm?: number }).seasonPrecipMm ?? 0,
          enablingTool: 'get_nutrient_status',
        },
      };
    },
  },
};

const getReplantAdvice: OrderedToolDefinition = {
  order: 1.95,
  tool: {
    name: 'get_replant_advice',
    domain: 'observe',
    action: 'get_replant_advice',
    phase: '*',
    readOnly: true,
    description:
      'Return crusting emergence loss, population versus replant trigger and season feasibility for a stand. Accepts fieldId/field_id, crop and plantingDay.',
    invoke: (state, args) => {
      const input = asRecord(args);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field = readField(state, fieldId);
      if (field === undefined)
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      const stand = field.cropStand;
      const cropArg =
        stringArgAny(input, 'crop', 'cropId', 'crop_id') || stand?.cropId;
      const cropId = cropArg as keyof typeof REPLANT_TRIGGERS;
      const supported = Object.hasOwn(REPLANT_TRIGGERS, cropId);
      const plantingDayRaw = numberArg(input, 'plantingDay', NaN);
      const plantingDay = Number.isFinite(plantingDayRaw)
        ? plantingDayRaw
        : (stand?.plantingDay ?? NaN);
      const plants = stand?.emergedPlantsPerAcre;
      const trigger =
        supported && Number.isFinite(plants ?? NaN)
          ? replantTriggered(cropId, plants as number, plantingDay)
          : false;
      const crustLoss = crustingEmergenceLossFraction(
        (field as { rainMmLast48h?: number }).rainMmLast48h ??
          stand?.crustRain48hMm ??
          0,
        field.soil.texture,
      );
      const feasible =
        stand === undefined
          ? false
          : replantFeasible({
              remainingSeasonGdd: Math.max(0, 365 - state.clock.day) * 12,
              cropGddToMaturity: stand.gddTarget,
            });
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          cropId: supported ? cropId : null,
          plantingDay: Number.isFinite(plantingDay) ? plantingDay : null,
          emergedPlantsPerAcre: plants ?? null,
          targetPlantsPerAcre: supported
            ? REPLANT_TRIGGERS[cropId].targetPlantsPerAcre
            : null,
          crustLossPct:
            stand?.crustLossPct ?? Math.round(crustLoss * 1000) / 10,
          replantRecommended:
            stand?.replantRecommended ?? (trigger && feasible),
          replantFeasible: feasible,
          enablingTool: 'plant',
        },
      };
    },
  },
};

const getSprayStopStatus: OrderedToolDefinition = {
  order: 1.96,
  tool: {
    name: 'get_spray_stop_status',
    domain: 'observe',
    action: 'get_spray_stop_status',
    phase: '*',
    readOnly: true,
    description:
      'Return the work-window verdict and a spray stop-rule breach check for a field. Accepts fieldId/field_id and an optional stopRule with windKphMax/rainRisk.',
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field = readField(state, fieldId);
      if (field === undefined)
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      const workWindow = assessWorkWindow(state, field.trafficable);
      const raw = input['stopRule'] ?? input['stop_rule'];
      const rule =
        raw !== null && typeof raw === 'object'
          ? (raw as Record<string, unknown>)
          : undefined;
      const stopRule = {
        ...(typeof rule?.['windKphMax'] === 'number'
          ? { windKphMax: rule['windKphMax'] }
          : {}),
        ...(typeof rule?.['rainRisk'] === 'number'
          ? { rainRisk: rule['rainRisk'] }
          : {}),
      };
      const breach =
        context?.seed === undefined
          ? { breached: false, reasons: [] as readonly string[] }
          : sprayStopBreach({
              effectData: { stopRule } as never,
              weather: weatherForSprayStop({
                seed: context.seed,
                fieldId: field.id,
                day: state.clock.day,
              }),
            });
      return {
        state,
        code: 'OK',
        data: {
          fieldId: field.id,
          workWindow: {
            spray: {
              status: workWindow.spray.status,
              code: workWindow.spray.code,
              enablingTool: workWindow.spray.enablingTool,
            },
          },
          stopRule: formatSprayStopRule(stopRule as never),
          breach,
          enablingTool: breach.breached ? 'manage_work_windows' : 'spray_field',
        },
      };
    },
  },
};

// @lat: [[tool-catalog#Tool catalog#Observation and memory]]
/** Shared observability tool entries constant used across observability calculations. */
export const observabilityToolEntries: readonly OrderedToolDefinition[] = [
  getStorageStatus,
  getFieldStatus,
  getSoilStatus,
  getZoneDetail,
  variableRateApply,
  getNavBreakdown,
  getZoneAlerts,
  milkTest,
  getCropGuide,
  getMaltingNGuidance,
  getFieldMicroclimate,
  getDrainageRisk,
  getErosionStatus,
  getNutrientStatus,
  getNitrogenBalance,
  getReplantAdvice,
  getSprayStopStatus,
  ...w3ReadToolEntries,
];
