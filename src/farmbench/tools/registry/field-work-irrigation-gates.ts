/**
 * Shared irrigation order-time gates.
 */
import {
  recordNeighbourComplaint,
  waterSetbackGate,
} from '../../engine/community.ts';
import { recordViolation } from '../../engine/compliance.ts';
import { failedInfrastructureKinds } from '../../engine/infrastructure-assets.ts';
import type { WorkOrderState } from '../../engine/scheduler/work-orders.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  checkIrrigationFeasibility,
  droughtSeverityForState,
  fieldWaterSetbackCheck,
  parcelSupportsIrrigation,
} from '../../engine/water-rights.ts';
import type {
  ToolInvocationContext,
  ToolInvocationResult,
} from '../registry-types.ts';
import { asRecord } from '../registry-types.ts';

// @lat: [[land-water#Land, leases, and water#Water rights]]
/**
 * Validates a freshly created irrigation work order against field gates.
 * Purpose: keeps noisy sensor and expansion paths from bypassing the physical
 * irrigation checks. Owner: field-work tool registry. Sync: returns the created
 * order unchanged on success and mirrors `irrigate_field` rejection codes.
 */
export function assertIrrigationOrderGates(
  state: FarmState,
  created: ToolInvocationResult,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  if (created.code !== 'OK' && created.code !== 'QUEUED') return created;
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
    const failedAssetIds = (state.extendedSystems?.infrastructure?.assets ?? [])
      .filter(
        (asset) =>
          asset.failed === true &&
          (asset.kind === 'well' || asset.kind === 'pump') &&
          (asset.fieldId === field.id || asset.fieldId === undefined),
      )
      .map((asset) => asset.id);
    return {
      state,
      code: 'IRRIGATION_ASSET_FAILED',
      data: {
        fieldId: field.id,
        failedAssets,
        failedAssetIds,
        enablingTool: 'repair_infrastructure_asset',
      },
    };
  }
  const features =
    context?.catalog?.parcels.parcels.find(
      (parcel) => parcel.id === field.parcelId,
    )?.features ?? field.parcelFeatures;
  if (features !== undefined && !parcelSupportsIrrigation(features)) {
    return {
      state,
      code: 'NO_IRRIGATION_SYSTEM',
      data: {
        fieldId: field.id,
        parcelId: field.parcelId,
        features: [...features],
        reason:
          'this parcel has no irrigation system (irrigation_pivot or home_yard); the parcel feature is immutable',
      },
    };
  }
  const feasibility = checkIrrigationFeasibility({
    ...(created.state.water === undefined
      ? {}
      : { water: created.state.water }),
    field,
    mm: effectData.mm,
    acres: order.acres,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    droughtSeverity: droughtSeverityForState(state),
    ...(features === undefined ? {} : { parcelFeatures: features }),
  });
  if (!feasibility.ok) {
    return { state, code: feasibility.code, data: feasibility.data };
  }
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
  const priorSetbackBreaches = setback.breach
    ? created.state.workOrders.filter(
        (candidate) =>
          candidate.fieldId === field.id &&
          candidate.status === 'complete' &&
          candidate.effectData?.kind === 'irrigate_field' &&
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
            mm: candidate.effectData.mm,
          }).breach,
      ).length
    : 0;
  const distancesUnknown =
    field.distanceToWellM === undefined &&
    field.distanceToWaterM === undefined &&
    field.distanceToHouseM === undefined;
  const escalated = setback.breach && priorSetbackBreaches >= 3;
  const escalatedState = escalated
    ? recordViolation(created.state, {
        kind: 'community_complaint',
        fieldId: field.id,
      })
    : created.state;
  const waterSetback = waterSetbackGate(escalatedState, field.id);
  const neighbourComplained =
    escalated && waterSetback.violation && waterSetback.neighbourId !== null
      ? recordNeighbourComplaint(
          escalatedState,
          waterSetback.neighbourId,
          escalatedState.clock,
          { kind: 'runoff', magnitude: 1, source: 'causal' },
        )
      : escalatedState;
  const orderWarnings = [
    ...(distancesUnknown ? ['setback_unknown:state_distances_required'] : []),
    ...setback.warnings,
    ...(escalated ? ['repeat_runoff:escalated_to_neighbour_complaint'] : []),
  ];
  return {
    ...created,
    state: { ...neighbourComplained, water: feasibility.water },
    data: {
      ...asRecord(created.data),
      ...(orderWarnings.length === 0 ? {} : { warnings: orderWarnings }),
      ...(setback.breach ? { setbackBreach: true } : {}),
      ...(distancesUnknown ? { setbackUnknown: true } : {}),
    },
  };
}
