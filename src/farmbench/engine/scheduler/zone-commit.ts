/**
 * Idempotent per-zone completion: a zone commits
 * `factor^(zoneAcres/orderAcres)` of the legacy multiplier, composing
 * order-independently to exactly the legacy result at 100%; gated ops record
 * coverage but apply no agronomic effect. Re-commits return identical state.
 */
import type { SimClock } from '../clock.ts';
import {
  compactionAfterPass,
  machinePhysicsForOrder,
} from '../crop-operations.ts';
import type { FarmState } from '../state/types.ts';
import {
  commitZone,
  isZoneComplete,
  type WorkOrderState,
} from './work-orders.ts';

/**
 * Shared zone committable ops constant used across zone commit calculations.
 * `weed` is deliberately absent: the whole-field completion (`operation ===
 * 'weed'` in crop-operations) owns the mechanical seedbank reduction, so a
 * zone commit must not also apply it (which would double-halve the seedbank).
 * `roll` is deliberately absent: rolling is one uniform whole-field pass whose
 * agronomic settlement (crust break, emergence recovery, yield potential) is
 * single-use per stand and gated on the post-sowing window, so a zoned roll
 * settles whole-field through `applyFieldOperationCompletion` instead of a
 * per-zone commit that would drop the stand effect while still stamping
 * `lastRollDay`.
 */
export const ZONE_COMMITTABLE_OPS = [
  'till',
  'mulch',
  'stone_pick',
  'bale_straw',
] as const;

/** Named zone committable op variant used across zone commit. */
export type ZoneCommittableOp = (typeof ZONE_COMMITTABLE_OPS)[number];

/** True when C owns the per-zone field effect for this operation. */
export function isZoneCommittableOp(operation: string): boolean {
  return (ZONE_COMMITTABLE_OPS as readonly string[]).includes(operation);
}

/** Proportional factor so per-zone commits compose to the legacy multiplier. */
export function zoneFactor(legacyFactor: number, fraction: number): number {
  if (legacyFactor <= 0) return legacyFactor;
  return legacyFactor ** fraction;
}

/** Structured zone commit result exchanged between zone commit callers. */
export interface ZoneCommitResult {
  readonly state: FarmState;
  readonly order: WorkOrderState;
  readonly committed: boolean;
  readonly event: {
    readonly type: 'emit';
    readonly code: 'ZONE_COMPLETE';
    readonly message: string;
  } | null;
}

// @lat: [[engine-support#Engine support utilities#Zone commits and spatial health]]
/**
 * Commits one completed zone: stamps the idempotent bit and, for
 * C-owned ops, applies the proportional field effect. D/E-gated ops only
 * record the bit. Unknown fields leave state unchanged (bit still commits).
 */
export function applyZoneCompletion(
  state: FarmState,
  order: WorkOrderState,
  zoneId: string,
  completedClock: SimClock,
): ZoneCommitResult {
  if (!isZoneComplete(order, zoneId)) {
    throw new TypeError(`cannot commit incomplete zone ${zoneId}`);
  }
  if (order.committedZones?.includes(zoneId) === true) {
    return { state, order, committed: false, event: null };
  }
  const zone = order.zones?.find((candidate) => candidate.id === zoneId);
  const fraction =
    zone !== undefined && order.acres > 0 ? zone.acres / order.acres : 1;
  let next = state;
  if (isZoneCommittableOp(order.operation)) {
    next = applyProportionalFieldEffect(next, order, fraction, completedClock);
  }
  const event = {
    type: 'emit' as const,
    code: 'ZONE_COMPLETE' as const,
    message: `${order.id} zone ${zoneId} complete`,
  };
  return {
    state: next,
    order: commitZone(order, zoneId),
    committed: true,
    event,
  };
}

/** Field-level proportional interim for C-owned tillage/residue ops. */
function applyProportionalFieldEffect(
  state: FarmState,
  order: WorkOrderState,
  fraction: number,
  completedClock: SimClock,
): FarmState {
  const fieldIndex = state.fields.findIndex(
    (field) => field.id === order.fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined) return state;
  // Zones may leave a headland remainder unplanned. Normalising each zone's
  // share by the covered fraction keeps committing every zone equal to the
  // legacy whole-field multiplier even when the zones do not sum to acres.
  const coveredAcres = (order.zones ?? []).reduce(
    (total, zone) => total + zone.acres,
    0,
  );
  const coveredFraction =
    order.acres > 0 ? Math.min(1, coveredAcres / order.acres) : 1;
  const effectiveFraction =
    coveredFraction > 0 ? Math.min(1, fraction / coveredFraction) : fraction;
  const fields = [...state.fields];
  switch (order.operation) {
    case 'till': {
      const incorporatesLime =
        field.lime?.status === 'applied_pending_incorporation';
      const finalZone =
        (order.committedZones?.length ?? 0) + 1 >= (order.zones?.length ?? 1);
      const tillField = {
        ...field,
        residueKgHa:
          (field.residueKgHa ?? 0) * zoneFactor(0.5, effectiveFraction),
        weedSeedbank:
          (field.weedSeedbank ?? 0.15) * zoneFactor(0.9, effectiveFraction),
        phosphorusStratification:
          (field.phosphorusStratification ?? 0.2) *
          zoneFactor(0.7, effectiveFraction),
        lastTillageYearIndex: completedClock.yearIndex,
        lastTillageDay: completedClock.day,
        ...(incorporatesLime
          ? {
              // pH credit composes across zones to the whole-field 20% step;
              // the lime lifecycle only flips on the final zone so a partial
              // till cannot consume the pending application.
              soil: {
                ...field.soil,
                ph:
                  Math.round(
                    Math.max(
                      4.5,
                      Math.min(
                        8.5,
                        6.8 -
                          (6.8 - field.soil.ph) *
                            zoneFactor(0.8, effectiveFraction),
                      ),
                    ) * 1000,
                  ) / 1000,
              },
              ...(finalZone
                ? { lime: { ...field.lime, status: 'incorporated' as const } }
                : {}),
            }
          : {}),
      };
      if (finalZone) {
        // Zoned till settles per zone and never runs the whole-field
        // `applyFieldOperationCompletion` till branch; charge the resolved
        // implement's pass compaction once at field level on the last zone.
        const physics = machinePhysicsForOrder(state, order);
        const { wetBase, uplift } = compactionAfterPass({
          soil: field.soil,
          compaction: field.compaction ?? 0,
          physics,
        });
        const compacted = Math.min(1, wetBase + uplift);
        fields[fieldIndex] = { ...tillField, compaction: compacted };
      } else {
        fields[fieldIndex] = tillField;
      }
      return { ...state, fields };
    }
    case 'mulch': {
      fields[fieldIndex] = {
        ...field,
        residueKgHa:
          (field.residueKgHa ?? 0) * zoneFactor(0.6, effectiveFraction),
        lastMulchYearIndex: completedClock.yearIndex,
        lastMulchDay: completedClock.day,
      };
      return { ...state, fields };
    }
    case 'weed': {
      fields[fieldIndex] = {
        ...field,
        weedSeedbank:
          (field.weedSeedbank ?? 0.15) * zoneFactor(0.5, effectiveFraction),
      };
      return { ...state, fields };
    }
    case 'stone_pick': {
      // Stone classes are integral: only the final zone drops a class, so
      // partial commits never over-pick. Idempotent via the commit bit.
      const isFinal =
        (order.committedZones?.length ?? 0) + 1 >= (order.zones?.length ?? 1);
      if (!isFinal) return state;
      fields[fieldIndex] = {
        ...field,
        stoneLoad: Math.max(0, Math.min(3, field.stoneLoad ?? 0) - 1),
      };
      return { ...state, fields };
    }
    case 'bale_straw': {
      // Baling removes all residue: only the final zone bales.
      const isFinal =
        (order.committedZones?.length ?? 0) + 1 >= (order.zones?.length ?? 1);
      if (!isFinal) return state;
      fields[fieldIndex] = { ...field, residueKgHa: 0 };
      return { ...state, fields };
    }
    default: {
      throw new RangeError(
        `unsupported zone operation: ${String(order.operation)}`,
      );
    }
  }
}
