/**
 * Zone request parsing + planning for work-order creates (work-order coverage, 03).
 *
 * Accepts `zoneId | zones[] | acres` on any operation-work-order create:
 * - `zoneId: string` (+ optional `zoneAcres | zone_acres`) scopes one zone.
 * - `zones: Array<string | { id, acres? }>` scopes an ordered multi-zone plan.
 * - otherwise the legacy `acres` (default whole field) path is untouched.
 *
 * Zone acres resolve from explicit input first, then `field.zones`
 * (field zones, realism) or `field.managementZones` (legacy). Sums over
 * `field.acres` are rejected with CAPACITY_EXCEEDED, matching the legacy
 * over-acres rule; unknown ids report UNKNOWN_ZONE.
 */
import {
  type FieldGeometry,
  type OperationPhysics,
  type OperationPlan,
  planMultiZoneOperation,
  planOperation,
} from '../engine/physics.ts';
import { stringArgAny } from './registry-types.ts';

// @lat: [[tool-plumbing#Tool plumbing#Work-order variants]]
/** Structured zone acres like exchanged between registry work order zones callers. */
export interface ZoneAcresLike {
  readonly id: string;
  readonly acres: number;
}

/** Structured zone field like exchanged between registry work order zones callers. */
export interface ZoneFieldLike {
  readonly acres: number;
  readonly zones?: readonly ZoneAcresLike[];
  readonly managementZones?: readonly ZoneAcresLike[];
}

/** Structured resolved zone request exchanged between registry work order zones callers. */
export interface ResolvedZoneRequest {
  readonly acres: number;
  readonly zoneId?: string;
  readonly zoneAcres?: number;
  readonly zones?: readonly ZoneAcresLike[];
  readonly error?: { readonly code: string; readonly data: unknown };
}

/** Resolve zone request. */
export function resolveZoneRequest(
  field: ZoneFieldLike,
  input: Record<string, unknown>,
  fallbackAcres: number,
): ResolvedZoneRequest {
  const lookupAcres = (id: string): number | null => {
    const fromZones = field.zones?.find((zone) => zone.id === id)?.acres;
    if (typeof fromZones === 'number') return fromZones;
    const fromMgmt = field.managementZones?.find(
      (zone) => zone.id === id,
    )?.acres;
    if (typeof fromMgmt === 'number') return fromMgmt;
    return null;
  };
  const rawZones = input['zones'] ?? input['zoneIds'] ?? input['zone_ids'];
  const rawZoneId = stringArgAny(input, 'zoneId', 'zone_id');
  if (rawZones !== undefined && rawZones !== null) {
    if (!Array.isArray(rawZones) || rawZones.length === 0) {
      return {
        acres: fallbackAcres,
        error: {
          code: 'VALIDATION_ERROR',
          data: { field: 'zones', reason: 'zones must be a non-empty array' },
        },
      };
    }
    const zones: { id: string; acres: number }[] = [];
    for (const entry of rawZones) {
      if (typeof entry === 'string') {
        const acres = lookupAcres(entry);
        if (acres === null) {
          return {
            acres: fallbackAcres,
            error: {
              code: 'UNKNOWN_ZONE',
              data: { zoneId: entry },
            },
          };
        }
        zones.push({ id: entry, acres });
      } else if (entry !== null && typeof entry === 'object') {
        const record = entry as Record<string, unknown>;
        const id = typeof record['id'] === 'string' ? record['id'] : '';
        const explicit =
          typeof record['acres'] === 'number'
            ? record['acres']
            : typeof record['zoneAcres'] === 'number'
              ? (record['zoneAcres'] as number)
              : null;
        const acres = explicit ?? (id.length > 0 ? lookupAcres(id) : null);
        if (
          id.length === 0 ||
          acres === null ||
          !Number.isFinite(acres) ||
          acres <= 0
        ) {
          return {
            acres: fallbackAcres,
            error: {
              code: 'VALIDATION_ERROR',
              data: {
                field: 'zones',
                reason: 'each zone needs an id and positive acres',
              },
            },
          };
        }
        zones.push({ id, acres });
      } else {
        return {
          acres: fallbackAcres,
          error: {
            code: 'VALIDATION_ERROR',
            data: {
              field: 'zones',
              reason: 'each zone needs an id and positive acres',
            },
          },
        };
      }
    }
    const total = zones.reduce((sum, zone) => sum + zone.acres, 0);
    if (total - field.acres > 1e-9) {
      return {
        acres: total,
        error: {
          code: 'CAPACITY_EXCEEDED',
          data: { acres: total, fieldAcres: field.acres },
        },
      };
    }
    const only: { id: string; acres: number } | undefined =
      zones.length === 1 ? zones[0] : undefined;
    return {
      acres: total,
      zones,
      ...(only === undefined ? {} : { zoneId: only.id, zoneAcres: only.acres }),
    };
  }
  if (rawZoneId.length > 0) {
    const explicitRaw = input['zoneAcres'] ?? input['zone_acres'];
    const explicit =
      typeof explicitRaw === 'number' &&
      Number.isFinite(explicitRaw) &&
      explicitRaw > 0
        ? explicitRaw
        : null;
    const lookedUp = lookupAcres(rawZoneId);
    if (lookedUp === null && explicit === null) {
      return {
        acres: fallbackAcres,
        error: {
          code: 'UNKNOWN_ZONE',
          data: { zoneId: rawZoneId, fieldAcres: field.acres },
        },
      };
    }
    const acres = explicit ?? lookedUp ?? fallbackAcres;
    if (!Number.isFinite(acres) || acres <= 0 || acres - field.acres > 1e-9) {
      return {
        acres,
        error: {
          code:
            acres - field.acres > 1e-9 ? 'CAPACITY_EXCEEDED' : 'UNKNOWN_ZONE',
          data: { zoneId: rawZoneId, acres, fieldAcres: field.acres },
        },
      };
    }
    return {
      acres,
      zoneId: rawZoneId,
      zoneAcres: acres,
      zones: [{ id: rawZoneId, acres }],
    };
  }
  return { acres: fallbackAcres };
}

/** Finite-number fallback for the legacy `acres` input beside zone keys. */
export function numericFallback(raw: unknown, fallback: number): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : fallback;
}

/**
 * Resolves order acres from zone keys with the legacy `acres` fallback.
 * Returns the error result when zone validation fails.
 */
export function acresForZoneCreate(
  field: ZoneFieldLike,
  input: Record<string, unknown>,
): ResolvedZoneRequest {
  return resolveZoneRequest(
    field,
    input,
    numericFallback(input['acres'], field.acres),
  );
}

/** Structured zone plan result exchanged between registry work order zones callers. */
export interface ZonePlanResult {
  readonly plan: OperationPlan;
  readonly cellM: 1 | 5 | 10;
}

/**
 * Builds the dispatch plan for a resolved zone request. Legacy orders keep
 * the whole-field plan bit-identically; zoned orders cover summed zone
 * geometry at the same implement rate, so 1-zone plans match legacy exactly.
 */
export function planForZoneRequest(
  fieldGeometry: FieldGeometry,
  request: ResolvedZoneRequest,
  implement: OperationPhysics,
  input: Record<string, unknown>,
): ZonePlanResult {
  const basePlan = planOperation(fieldGeometry, implement);
  const plan =
    request.zones === undefined
      ? basePlan
      : (() => {
          const multi = planMultiZoneOperation(
            fieldGeometry,
            request.zones.map((zone) => zone.acres),
            implement,
          );
          return {
            ...basePlan,
            distanceKm: multi.distanceKm,
            timeHours: multi.timeHours,
          };
        })();
  const cellMRaw = input['cellM'] ?? input['cell_m'];
  const cellM: 1 | 5 | 10 =
    cellMRaw === 1 || cellMRaw === 5 || cellMRaw === 10 ? cellMRaw : 10;
  return { plan, cellM };
}
