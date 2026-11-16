/**
 * D-owned zoned terminate/replant booking (route-and-price law).
 *
 * Whole-field `terminate_crop` on heterogeneous fields books one order
 * covering each standing zone with a `MIXED_FIELD_USE_ZONE_TOOL` notice —
 * never refused. Zone-scoped verbs enforce per-zone gates. `standard`
 * (no `zones` key) never reaches this module.
 */
import type { FarmState } from '../engine/state/types.ts';
import {
  headlineSkips,
  mixedFieldNotice,
  parseZoneScope,
  type ZoneOutcomeLine,
} from '../engine/zone-fanout.ts';
import {
  asRecord,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from './registry-types.ts';
import {
  createOperationWorkOrder,
  maybeActivateCropWorkOrder,
} from './registry-work-orders.ts';

interface ZoneLike {
  readonly id: string;
  readonly acres: number;
  readonly cropStand?: { readonly cropId: string } | undefined;
}

// @lat: [[tool-plumbing#Tool plumbing#Work-order variants]]
/** Books a zone-scoped or fanned-out terminate order. */
export function createZonedTerminateWorkOrder(
  state: FarmState,
  input: Record<string, unknown>,
  field: FarmState['fields'][number],
  fieldZones: readonly ZoneLike[],
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const fieldId = field.id;
  const scope = parseZoneScope(
    fieldZones as readonly { id: string; acres: number }[],
    input,
  );
  if (scope.error !== undefined) {
    return { state, code: scope.error.code, data: scope.error.data };
  }
  const lines: ZoneOutcomeLine[] = scope.zoneIds.map((zoneId) => {
    const zone = fieldZones.find((fieldZone) => fieldZone.id === zoneId);
    if (zone === undefined) {
      return {
        zoneId,
        ok: false,
        code: 'ZONE_NOT_FOUND',
        detail: `zone ${zoneId} not found`,
      };
    }
    if (zone.cropStand === undefined) {
      return {
        zoneId,
        ok: false,
        code: 'ZONE_NOT_MATURE',
        detail: `zone ${zoneId} has no standing crop`,
      };
    }
    return { zoneId, ok: true };
  });
  if (scope.mode === 'zoned') {
    const blocked = lines.find((line) => !line.ok);
    if (blocked !== undefined) {
      return {
        state,
        code: blocked.code ?? 'ZONE_NOT_FOUND',
        data: { fieldId, zoneId: blocked.zoneId, detail: blocked.detail },
      };
    }
  }
  const ordered = headlineSkips(lines);
  const standing = ordered.filter((line) => line.ok).map((line) => line.zoneId);
  const bookedIds = standing.length > 0 ? standing : [...scope.zoneIds];
  const booked = fieldZones.filter((zone) => bookedIds.includes(zone.id));
  const bookedAcres = booked.reduce((sum, zone) => sum + zone.acres, 0);
  if (!(bookedAcres > 0)) {
    return { state, code: 'NO_CROP', data: { fieldId } };
  }
  const zoneArg =
    booked.length === 1
      ? { zoneId: booked[0]?.id, zoneAcres: booked[0]?.acres }
      : { zones: booked.map((zone) => ({ id: zone.id, acres: zone.acres })) };
  const proposed = createOperationWorkOrder(
    state,
    'terminate_cover',
    { ...input, fieldId, acres: bookedAcres, ...zoneArg },
    { kind: 'terminate_crop' },
  );
  if (proposed.code !== 'OK') return proposed;
  const result = maybeActivateCropWorkOrder(state, input, context, proposed);
  if (result.code !== 'OK' && result.code !== 'QUEUED') return result;
  const hetero =
    fieldZones.filter((fieldZone) => fieldZone.cropStand !== undefined).length >
      1 || ordered.some((line) => !line.ok);
  const notice =
    scope.mode === 'whole' && hetero
      ? [mixedFieldNotice(fieldId, 'terminate', ordered)]
      : [];
  return {
    ...result,
    data: {
      ...asRecord(result.data),
      zoneResults: ordered,
      ...(notice.length > 0 ? { notices: notice } : {}),
    },
  };
}
