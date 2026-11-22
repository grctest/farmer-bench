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
import { dairyPerCow } from '../../engine/livestock-cohorts.ts';
import {
  isPerennialCropId,
  PERENNIAL_PROFILES,
} from '../../engine/perennial-blocks.ts';
import { computeDetailedNav } from '../../engine/scoring.ts';
import { kgHaToLbAc } from '../../engine/soil-variable-rate.ts';
import {
  gridEntryFor,
  gridMoistureMean,
  zoneStripsForField,
} from '../../engine/spatial/grid-tick.ts';
import { cachedZoneMean } from '../../engine/spatial/parallel/rollup-cache.ts';
import type { ZoneApplicationLogEntry } from '../../engine/spatial-nutrients-spray-health.ts';
import type { FarmState } from '../../engine/state/types.ts';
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

/** All zone ids on a field, across the realism and management-zone seams. */
function fieldZoneIds(field: FarmState['fields'][number]): readonly string[] {
  const realism = (field.zones ?? []).map((zone) => zone.id);
  const managed = (field.managementZones ?? []).map((zone) => zone.id);
  return [...new Set([...realism, ...managed])];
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

const getFieldStatus: OrderedToolDefinition = {
  order: 1.5,
  tool: {
    name: 'get_field_status',
    domain: 'observe',
    action: 'get_field_status',
    phase: '*',
    description:
      'Paginated field status with per-zone soil/stand/prescription summary. Accepts field_ids[]; include_zones adds zone rows. Cursor pages at 25 items; sensor-covered zones note tighter reads.',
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
            organicMatterPct: Math.round(field.soil.organicMatterPct * 100) / 100,
            nitrogenKgHa: Math.round(field.soil.nitrogenKgHa * 10) / 10,
            phosphorusKgHa: Math.round(field.soil.phosphorusKgHa * 10) / 10,
            potassiumKgHa: Math.round(field.soil.potassiumKgHa * 10) / 10,
            ph: Math.round(field.soil.ph * 10) / 10,
          },
          soilClass: field.soilClass,
          drainage: field.drainage === undefined ? null : { ...field.drainage },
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
function liveGridSummary(
  field: FarmState['fields'][number],
  context: ToolInvocationContext | undefined,
): unknown {
  if (
    context?.gridWorld === undefined ||
    context.seed === undefined ||
    context.rollupCache === undefined
  ) {
    return null;
  }
  const entry = gridEntryFor(context.seed, field.id, context.gridWorld);
  if (entry === undefined) return null;
  const zones = (field.zones ?? []).map((zone) => ({
    id: zone.id,
    acres: zone.acres,
  }));
  const strips = zoneStripsForField(entry.field, field.acres, zones);
  const zoneMoistureMm = Object.fromEntries(
    zones.map((zone) => [
      zone.id,
      cachedZoneMean(
        context.rollupCache as NonNullable<typeof context.rollupCache>,
        entry.field,
        'moistureMm',
        zone.id,
        strips[zone.id] ?? [],
      ),
    ]),
  );
  return {
    cellM: entry.cellM,
    checksum: entry.checksum,
    moistureMm: gridMoistureMean(context.seed, field.id, context.gridWorld),
    zoneMoistureMm,
  };
}

const getGridStatus: OrderedToolDefinition = {
  order: 1.7,
  tool: {
    name: 'get_grid_status',
    domain: 'observe',
    action: 'get_grid_status',
    phase: '*',
    description:
      'Grid geometry + work-order coverage per field, paginated. Never dumps the full raster; cells page at 25 with dirty-zone highlights.',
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
          data: { reason: 'cursor/limit invalid or limit > 25' },
        };
      }
      const { cursor, limit } = readCursorLimit(input);
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const fields =
        fieldId.length > 0
          ? state.fields.filter((field) => field.id === fieldId)
          : state.fields;
      if (fields.length === 0) {
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      }
      const rows = fields.map((field) => {
        const gridRef = field.gridRef as
          | {
              readonly cellM: number;
              readonly widthCells: number;
              readonly heightCells: number;
              readonly chunkCells: number;
            }
          | undefined;
        const orders = state.workOrders.filter(
          (workOrder) => workOrder.fieldId === field.id,
        );
        const dirtyZones = [
          ...new Set(
            orders.flatMap((order) => {
              const zoneProgress = order.zoneProgress;
              return zoneProgress === undefined
                ? []
                : Object.entries(zoneProgress)
                    .filter(
                      ([, progressPct]) => progressPct > 0 && progressPct < 100,
                    )
                    .map(([zoneId]) => zoneId);
            }),
          ),
        ];
        return {
          fieldId: field.id,
          grid: gridRef ?? null,
          liveGrid: liveGridSummary(field, context),
          activeOrders: orders
            .filter(
              (workOrder) =>
                workOrder.status !== 'complete' &&
                workOrder.status !== 'cancelled',
            )
            .map((workOrder) => ({
              id: workOrder.id,
              operation: workOrder.operation,
              status: workOrder.status,
              progressPct: workOrder.progressPct,
            })),
          dirtyZones,
        };
      });
      const page = paginate(rows, cursor, limit);
      return {
        state,
        code: 'OK',
        data: {
          grids: page.rows,
          total: page.total,
          nextCursor: page.nextCursor,
        },
      };
    },
  },
};

const variableRateApply: OrderedToolDefinition = {
  order: 16.6,
  tool: {
    name: 'variable_rate_apply',
    domain: 'field_work',
    action: 'variable_rate',
    phase: 'M/A/E',
    description:
      'Persist approved per-zone rates as VRA plans feeding per-zone fertilise_field. zoneRates[] capped at 25; idempotent replay; every applied rate is audited in zoneApplicationLogs[].',
    invoke: (state, args) => {
      const input = asRecord(args);
      const raw = input['zoneRates'] ?? input['zone_rates'] ?? input['items'];
      if (!Array.isArray(raw) || raw.length === 0) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: 'zoneRates', reason: 'zoneRates[] is required' },
        };
      }
      if (raw.length > 25) {
        return {
          state,
          code: 'BATCH_TOO_LARGE',
          data: { count: raw.length, max: 25 },
        };
      }
      const fieldId = stringArgAny(input, 'fieldId', 'field_id');
      const field =
        fieldId.length > 0
          ? state.fields.find((field) => field.id === fieldId)
          : undefined;
      if (fieldId.length > 0 && field === undefined) {
        return { state, code: 'UNKNOWN_ID', data: { fieldId } };
      }
      const results: unknown[] = [];
      // Approved per-zone plans collected for the mutation pass below.
      const approved: {
        fieldId: string;
        zoneId: string;
        productId: string;
        ratePerAcre: number;
        prescriptionIds: string[];
      }[] = [];
      for (const entry of raw) {
        const rec =
          entry !== null && typeof entry === 'object'
            ? (entry as Record<string, unknown>)
            : {};
        const zoneId =
          typeof rec['zoneId'] === 'string'
            ? rec['zoneId']
            : typeof rec['zone_id'] === 'string'
              ? (rec['zone_id'] as string)
              : '';
        const productId =
          typeof rec['productId'] === 'string'
            ? rec['productId']
            : typeof rec['product_id'] === 'string'
              ? (rec['product_id'] as string)
              : typeof rec['product'] === 'string'
                ? (rec['product'] as string)
                : '';
        const rate =
          typeof rec['ratePerAcre'] === 'number'
            ? rec['ratePerAcre']
            : typeof rec['rate_lb_ac'] === 'number'
              ? (rec['rate_lb_ac'] as number)
              : Number.NaN;
        const scopeField =
          field ??
          state.fields.find((candidateField) =>
            fieldZoneIds(candidateField).includes(zoneId),
          );
        if (zoneId.length === 0 || scopeField === undefined) {
          results.push({
            ok: false,
            code: OBS_ERRORS.zoneNotFound,
            zoneId,
            reason: 'zone does not exist on the scoped field',
          });
          continue;
        }
        const zoneKnown = fieldZoneIds(scopeField).includes(zoneId);
        if (!zoneKnown) {
          results.push({
            ok: false,
            code: OBS_ERRORS.zoneNotFound,
            zoneId,
            fieldId: scopeField.id,
          });
          continue;
        }
        if (productId.length === 0 || !Number.isFinite(rate) || rate <= 0) {
          results.push({
            ok: false,
            code: 'VALIDATION_ERROR',
            zoneId,
            reason: 'productId and positive ratePerAcre required',
          });
          continue;
        }
        const planned = (
          (scopeField.prescriptions ?? []) as readonly {
            id: string;
            zoneId: string;
            productId: string;
          }[]
        ).filter(
          (prescription) =>
            prescription.zoneId === zoneId &&
            prescription.productId === productId,
        );
        approved.push({
          fieldId: scopeField.id,
          zoneId,
          productId,
          ratePerAcre: rate,
          prescriptionIds: planned.map((plan) => plan.id),
        });
        results.push({
          ok: true,
          code: 'OK',
          fieldId: scopeField.id,
          zoneId,
          productId,
          ratePerAcre: rate,
          prescriptionIds: planned.map((plan) => plan.id),
          note:
            planned.length > 0
              ? 'matches planned E prescription; apply via fertilise_field for this zone'
              : 'ad-hoc zone rate; no planned prescription matched',
        });
      }
      const failed = results.filter(
        (result) => (result as { ok?: boolean }).ok === false,
      ).length;
      if (approved.length === 0) {
        return {
          state,
          code: 'OK',
          data: { results, summary: { ok: results.length - failed, failed } },
        };
      }
      // §I VRA mutation: persist approved plans + audit log, idempotently.
      // Deterministic ids keyed by (field, zone, product) make replay a no-op:
      // same rate/day reuses the prescription + log line instead of duplicating.
      const { yearIndex, day } = state.clock;
      const nextFields = state.fields.map((candidate) => {
        const mine = approved.filter(
          (candidateField) => candidateField.fieldId === candidate.id,
        );
        if (mine.length === 0) return candidate;
        // Invariant-safe: prescriptions key to managementZones, so mirror
        // realism zones when the legacy mirror is absent.
        const zonesForMirror = (candidate.zones ?? []) as readonly {
          readonly id: string;
          readonly acres: number;
          readonly cropId?: string;
          readonly yieldPotentialPct?: number;
        }[];
        const managementZones =
          candidate.managementZones !== undefined &&
          candidate.managementZones.length > 0
            ? candidate.managementZones
            : zonesForMirror.map((mirrorZone) => ({
                id: mirrorZone.id,
                acres: mirrorZone.acres,
                ...(mirrorZone.cropId === undefined
                  ? {}
                  : { cropId: mirrorZone.cropId }),
                ...(mirrorZone.yieldPotentialPct === undefined
                  ? {}
                  : { yieldPotentialPct: mirrorZone.yieldPotentialPct }),
              }));
        const prescriptions = [...(candidate.prescriptions ?? [])];
        const logs: Record<string, readonly ZoneApplicationLogEntry[]> = {};
        for (const [zoneId, entries] of Object.entries(
          candidate.zoneApplicationLogs ?? {},
        )) {
          logs[zoneId] = [...entries];
        }
        for (const plan of mine) {
          const workOrderId = `VRA-${candidate.id}-${yearIndex}-${day}-${plan.zoneId}-${plan.productId}`;
          const existingIdx = prescriptions.findIndex(
            (prescription) =>
              prescription.zoneId === plan.zoneId &&
              prescription.productId === plan.productId,
          );
          if (existingIdx >= 0) {
            const existing = prescriptions[existingIdx] as {
              readonly id: string;
              readonly zoneId: string;
              readonly productId: string;
              readonly ratePerAcre: number;
              readonly unit: string;
              readonly status: 'planned' | 'applied' | 'failed';
              readonly appliedYearIndex?: number;
              readonly appliedDay?: number;
            };
            const sameDayApplied =
              existing.status === 'applied' &&
              existing.appliedYearIndex === yearIndex &&
              existing.appliedDay === day &&
              existing.ratePerAcre === plan.ratePerAcre;
            if (!sameDayApplied) {
              prescriptions[existingIdx] = {
                ...existing,
                ratePerAcre: plan.ratePerAcre,
                unit: 'lb/ac',
                status: 'applied',
                appliedYearIndex: yearIndex,
                appliedDay: day,
              };
            }
          } else if (
            !prescriptions.some(
              (prescription) =>
                prescription.id === `RX-VRA-${plan.zoneId}-${plan.productId}`,
            )
          ) {
            prescriptions.push({
              id: `RX-VRA-${plan.zoneId}-${plan.productId}`,
              zoneId: plan.zoneId,
              productId: plan.productId,
              ratePerAcre: plan.ratePerAcre,
              unit: 'lb/ac',
              status: 'applied',
              appliedYearIndex: yearIndex,
              appliedDay: day,
            });
          }
          const prior = (logs[plan.zoneId] ?? []) as readonly {
            readonly workOrderId: string;
            readonly ratePerAcre: number;
          }[];
          const replay = prior.some(
            (line) =>
              line.workOrderId === workOrderId &&
              line.ratePerAcre === plan.ratePerAcre,
          );
          if (!replay) {
            const entry: ZoneApplicationLogEntry = {
              zoneId: plan.zoneId,
              fieldId: candidate.id,
              workOrderId,
              productId: plan.productId,
              kind: 'fertilizer',
              ratePerAcre: plan.ratePerAcre,
              rateUnit: 'lb/ac',
              yearIndex,
              day,
            };
            logs[plan.zoneId] = [...(logs[plan.zoneId] ?? []), entry];
          }
        }
        for (const plan of mine) {
          const line = prescriptions.find(
            (prescription) =>
              prescription.zoneId === plan.zoneId &&
              prescription.productId === plan.productId,
          );
          if (line !== undefined) plan.prescriptionIds = [line.id];
        }
        return {
          ...candidate,
          managementZones: managementZones.map((managementZone) => ({
            ...managementZone,
          })),
          prescriptions,
          zoneApplicationLogs: logs,
        };
      });
      const applicationLog = approved.map((plan) => ({
        fieldId: plan.fieldId,
        zoneId: plan.zoneId,
        workOrderId: `VRA-${plan.fieldId}-${yearIndex}-${day}-${plan.zoneId}-${plan.productId}`,
        productId: plan.productId,
        kind: 'fertilizer' as const,
        ratePerAcre: plan.ratePerAcre,
        rateUnit: 'lb/ac',
        yearIndex,
        day,
      }));
      const enriched = (results as Record<string, unknown>[]).map((row) => {
        if ((row as { ok?: boolean }).ok !== true) return row;
        const match = approved.find(
          (candidateField) =>
            candidateField.zoneId === (row as { zoneId?: string }).zoneId &&
            candidateField.productId ===
              (row as { productId?: string }).productId,
        );
        if (match === undefined) return row;
        return { ...row, prescriptionIds: match.prescriptionIds };
      });
      return {
        state: { ...state, fields: nextFields },
        code: 'OK',
        data: {
          results: enriched,
          summary: { ok: enriched.length - failed, failed },
          mutated: true,
          applicationLog,
        },
      };
    },
  },
};

const getNavBreakdown: OrderedToolDefinition = {
  order: 6.6,
  tool: {
    name: 'get_nav_breakdown',
    domain: 'observe',
    action: 'get_nav_breakdown',
    phase: '*',
    description:
      'NAV with per-zone growing-crop, per-lot and per-head/cohort lines. Sections page at 25; totals reconcile to computeNav.',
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
          totalCents: nav.total,
          components: {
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
            debt: nav.debt,
            obligations: nav.obligations,
          },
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

// @lat: [[tool-catalog#Tool catalog#Observation and memory]]
/** Shared observability tool entries constant used across observability calculations. */
export const observabilityToolEntries: readonly OrderedToolDefinition[] = [
  getFieldStatus,
  getSoilStatus,
  getZoneDetail,
  getGridStatus,
  variableRateApply,
  getNavBreakdown,
  getZoneAlerts,
  milkTest,
  getCropGuide,
  getMaltingNGuidance,
];
