/** D-owned whole-field fan-out (route-and-price law): whole-field verbs on heterogeneous fields BOOK and fan out per zone, never refused. `MIXED_FIELD_USE_ZONE_TOOL` is a notice on the booked order with per-zone outcome lines head-lining skips; `standard` (no `zones` key) never reaches this module. */
import {
  isZoneHarvestReady,
  validateZonePlant,
  type ZoneWithCrop,
} from './crop-zones.ts';
import {
  croppingAcresForLandEnterprise,
  croppingAcresZoneIds,
} from './land-enterprises.ts';
import type { FarmState } from './state/types.ts';

export interface CroppingAcresField {
  readonly acres: number;
  readonly enrolledAcres?: number;
}

export type CroppingAcreGateResult =
  | {
      readonly ok: true;
      readonly croppingAcres: number;
      readonly requestedAcres: number;
    }
  | {
      readonly ok: false;
      readonly code: 'ACRES_EXCEED_CROPPABLE';
      readonly croppingAcres: number;
      readonly requestedAcres: number;
      readonly enablingTool: 'terminate_land_enterprise';
      readonly detail: string;
    };

export function rejectOversizedCroppingOrder(
  field: CroppingAcresField,
  requestedAcres: number,
  verb: 'plant' | 'harvest',
): CroppingAcreGateResult {
  const croppingAcres = croppingAcresForLandEnterprise(field);
  if (
    !Number.isFinite(requestedAcres) ||
    requestedAcres <= 0 ||
    requestedAcres > croppingAcres
  ) {
    return {
      ok: false,
      code: 'ACRES_EXCEED_CROPPABLE',
      croppingAcres,
      requestedAcres,
      enablingTool: 'terminate_land_enterprise',
      detail: `${verb} order requests ${requestedAcres} acres but only ${croppingAcres} are croppable`,
    };
  }
  return { ok: true, croppingAcres, requestedAcres };
}

export function zonesWithinCroppingAcres(
  zones: readonly ZoneWithCrop[],
  field: CroppingAcresField,
): readonly string[] {
  return croppingAcresZoneIds(zones, field);
}

/** Structured zone scope exchanged between zone fanout callers. */
export interface ZoneScope {
  readonly mode: 'whole' | 'zoned';
  readonly zoneIds: readonly string[];
  readonly error?: { readonly code: string; readonly data: unknown };
}

function lookupAcres(
  zones: readonly ZoneWithCrop[],
  id: string,
): number | null {
  return zones.find((zone) => zone.id === id)?.acres ?? null;
}

// @lat: [[engine-support#Engine support utilities#Zones and spatial readers]]
/**
 * Parses `zoneId | zones[] | zone_ids[]` scope; absent keys and explicit
 * `scope: "all"` both address the whole enterprise field (Batch 7).
 */
export function parseZoneScope(
  fieldZones: readonly ZoneWithCrop[],
  input: Record<string, unknown>,
): ZoneScope {
  if (input['scope'] === 'all') {
    return { mode: 'whole', zoneIds: fieldZones.map((zone) => zone.id) };
  }
  const rawZones = input['zones'] ?? input['zoneIds'] ?? input['zone_ids'];
  const rawZoneId =
    typeof input['zoneId'] === 'string'
      ? input['zoneId']
      : typeof input['zone_id'] === 'string'
        ? input['zone_id']
        : '';
  if (rawZones !== undefined && rawZones !== null) {
    if (!Array.isArray(rawZones) || rawZones.length === 0) {
      return {
        mode: 'zoned',
        zoneIds: [],
        error: {
          code: 'VALIDATION_ERROR',
          data: { field: 'zones', reason: 'zones must be a non-empty array' },
        },
      };
    }
    const ids: string[] = [];
    for (const entry of rawZones) {
      const id =
        typeof entry === 'string'
          ? entry
          : entry !== null && typeof entry === 'object'
            ? String((entry as Record<string, unknown>)['id'] ?? '')
            : '';
      if (id.length === 0 || lookupAcres(fieldZones, id) === null) {
        return {
          mode: 'zoned',
          zoneIds: [],
          error: { code: 'ZONE_NOT_FOUND', data: { zoneId: id } },
        };
      }
      ids.push(id);
    }
    return { mode: 'zoned', zoneIds: [...new Set(ids)] };
  }
  if (rawZoneId.length > 0) {
    if (lookupAcres(fieldZones, rawZoneId) === null) {
      return {
        mode: 'zoned',
        zoneIds: [],
        error: { code: 'ZONE_NOT_FOUND', data: { zoneId: rawZoneId } },
      };
    }
    return { mode: 'zoned', zoneIds: [rawZoneId] };
  }
  return { mode: 'whole', zoneIds: fieldZones.map((zone) => zone.id) };
}

/** Structured zone outcome line exchanged between zone fanout callers. */
export interface ZoneOutcomeLine {
  readonly zoneId: string;
  readonly ok: boolean;
  readonly code?: string;
  readonly detail?: string;
}

/** Notice attached to booked fan-out orders (never a refusal). */
export function mixedFieldNotice(
  fieldId: string,
  verb: string,
  lines: readonly ZoneOutcomeLine[],
): { readonly code: 'MIXED_FIELD_USE_ZONE_TOOL'; readonly message: string } {
  const skipped = lines.filter((line) => !line.ok);
  const headlined =
    skipped.length > 0
      ? `skipped ${skipped.map((skippedZone) => `${skippedZone.zoneId}(${skippedZone.code ?? 'SKIP'})`).join(', ')}; `
      : '';
  return {
    code: 'MIXED_FIELD_USE_ZONE_TOOL',
    message: `${headlined}${verb} fanned out per zone on heterogeneous field ${fieldId}`,
  };
}

/**
 * Persists the mixed-field notice into `state.notices` so later reads
 * (`get_notices`) can recover which zones were skipped and why. The id is
 * stable per field/verb/clock tick, so a retried booking in the same phase
 * does not duplicate the notice.
 */
export function appendMixedFieldNotice(
  state: FarmState,
  fieldId: string,
  verb: 'plant' | 'harvest',
  lines: readonly ZoneOutcomeLine[],
): FarmState {
  const notice = mixedFieldNotice(fieldId, verb, lines);
  const id = `NOTICE-MIXED-FIELD-${verb.toUpperCase()}-${fieldId}-${state.clock.yearIndex}-${state.clock.day}-${state.clock.phase}`;
  if (state.notices.some((existing) => existing.id === id)) return state;
  return {
    ...state,
    notices: [
      ...state.notices,
      {
        id,
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        code: notice.code,
        message: notice.message,
        enablingTool: 'get_zone_detail',
      },
    ],
  };
}

/** Sorts outcome lines so skips head-line (never silently partial). */ export function headlineSkips(
  lines: readonly ZoneOutcomeLine[],
): ZoneOutcomeLine[] {
  return [...lines].sort(
    (firstLine, secondLine) => Number(firstLine.ok) - Number(secondLine.ok),
  );
}

/** Structured plant fanout input exchanged between zone fanout callers. */
export interface PlantFanoutInput {
  readonly cropId: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly soilTempC: number;
  readonly catalogMaxYield: number;
  readonly yieldPotentialPct?: number;
  readonly populationFactor?: number;
  readonly targetPopulationPerAcre?: number;
  readonly planterDepthIn?: number;
  readonly downForcePsi?: number;
  readonly rowSpacingM?: number;
  readonly plantBackUntilDay?: number;
  readonly plantBackUntilYear?: number;
  readonly croppingAcresField?: CroppingAcresField;
  /** Replace an active zone stand whose `replantRecommended` trigger fired. */
  readonly replant?: boolean;
}

/** Splits zones into plantable vs skipped (per-zone `validateZonePlant`). */
export function planPlantFanout(
  zones: readonly ZoneWithCrop[],
  targetIds: readonly string[],
  input: PlantFanoutInput,
): readonly ZoneOutcomeLine[] {
  if (input.croppingAcresField !== undefined) {
    const requestedAcres = targetIds.reduce(
      (total, id) => total + (lookupAcres(zones, id) ?? 0),
      0,
    );
    const gate = rejectOversizedCroppingOrder(
      input.croppingAcresField,
      requestedAcres,
      'plant',
    );
    if (!gate.ok) {
      return [...new Set(targetIds)].map((zoneId) => ({
        zoneId,
        ok: false,
        code: gate.code,
        detail: gate.detail,
      }));
    }
  }
  return [...new Set(targetIds)].map((zoneId) => {
    const zone = zones.find((zone) => zone.id === zoneId);
    if (zone === undefined) {
      return {
        zoneId,
        ok: false,
        code: 'ZONE_NOT_FOUND',
        detail: `zone ${zoneId} not found`,
      };
    }
    const result = validateZonePlant(zones, {
      fieldId: 'fanout',
      zoneId,
      cropId: input.cropId,
      day: input.day,
      yearIndex: input.yearIndex,
      zoneAcres: zone.acres,
      soilTempC: input.soilTempC,
      catalogMaxYield: input.catalogMaxYield,
      ...(input.yieldPotentialPct === undefined
        ? {}
        : { yieldPotentialPct: input.yieldPotentialPct }),
      ...(input.populationFactor === undefined
        ? {}
        : { populationFactor: input.populationFactor }),
      ...(input.targetPopulationPerAcre === undefined
        ? {}
        : { targetPopulationPerAcre: input.targetPopulationPerAcre }),
      ...(input.planterDepthIn === undefined
        ? {}
        : { planterDepthIn: input.planterDepthIn }),
      ...(input.downForcePsi === undefined
        ? {}
        : { downForcePsi: input.downForcePsi }),
      ...(input.rowSpacingM === undefined
        ? {}
        : { rowSpacingM: input.rowSpacingM }),
      ...(input.plantBackUntilDay === undefined
        ? {}
        : { plantBackUntilDay: input.plantBackUntilDay }),
      ...(input.plantBackUntilYear === undefined
        ? {}
        : { plantBackUntilYear: input.plantBackUntilYear }),
      ...(input.replant === true ? { replant: true } : {}),
    });
    if ((result as { error?: string }).error !== undefined) {
      const err = result as { error: string; detail: string };
      return { zoneId, ok: false, code: err.error, detail: err.detail };
    }
    return { zoneId, ok: true };
  });
}

/** Splits zones into harvestable (mature/unblocked) vs skipped. */
export function planHarvestFanout(
  zones: readonly ZoneWithCrop[],
  targetIds: readonly string[],
  day: number,
  yearIndex: number,
  croppingAcresField?: CroppingAcresField,
  zoneTrafficable?: (zone: ZoneWithCrop) => boolean,
): readonly ZoneOutcomeLine[] {
  if (croppingAcresField !== undefined) {
    const requestedAcres = targetIds.reduce(
      (total, id) => total + (lookupAcres(zones, id) ?? 0),
      0,
    );
    const gate = rejectOversizedCroppingOrder(
      croppingAcresField,
      requestedAcres,
      'harvest',
    );
    if (!gate.ok) {
      return [...new Set(targetIds)].map((zoneId) => ({
        zoneId,
        ok: false,
        code: gate.code,
        detail: gate.detail,
      }));
    }
  }
  return [...new Set(targetIds)].map((zoneId) => {
    const zone = zones.find((zone) => zone.id === zoneId);
    if (zone === undefined) {
      return {
        zoneId,
        ok: false,
        code: 'ZONE_NOT_FOUND',
        detail: `zone ${zoneId} not found`,
      };
    }
    const stand = zone.cropStand;
    if (
      stand === undefined ||
      zone.standStatus === 'fallow' ||
      zone.standStatus === 'terminated'
    ) {
      return {
        zoneId,
        ok: false,
        code: 'ZONE_NOT_MATURE',
        detail: `zone ${zoneId} has no standing crop`,
      };
    }
    if (stand.stage === 'failed' || zone.standStatus === 'failed') {
      return {
        zoneId,
        ok: false,
        code: 'ZONE_FAILED',
        detail: `zone ${zoneId} stand failed; terminate or replant first`,
      };
    }
    if (!isZoneHarvestReady(zone, day, yearIndex)) {
      return {
        zoneId,
        ok: false,
        code: 'ZONE_NOT_MATURE',
        detail: `zone ${zoneId} stage ${stand.stage} gdd ${Math.round(stand.gddAccrued)}/${stand.gddTarget}`,
      };
    }
    // Per-zone trafficability: a wet or frozen strip is skipped on its own
    // soil reading, so a dry neighbour still cuts the same day.
    if (zoneTrafficable !== undefined && !zoneTrafficable(zone)) {
      return {
        zoneId,
        ok: false,
        code: 'FIELD_NOT_TRAFFICABLE',
        detail: `zone ${zoneId} is not trafficable on its own soil; wait for it to dry or use trafficOverride`,
      };
    }
    // A zone inside a pre-harvest interval harvests with a sample-grade
    // downgrade and a spray_label violation (matching the whole-field path),
    // so it is not a hard fan-out block.
    return { zoneId, ok: true };
  });
}
