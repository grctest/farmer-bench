/** Implements crop, field, and fertilizer work-order creation and activation. */
import { firstTankMixConflict } from '../engine/application-constraints.ts';
import { MIN_BALE_RESIDUE_KG_HA } from '../engine/crop-operations.ts';
import { isHeterogeneousField } from '../engine/crop-zones.ts';
import { applyEffects } from '../engine/effects.ts';
import { isFertilizerProductId } from '../engine/fertilizer.ts';
import { cornNitrogenRecommendation } from '../engine/nutrient-recommendations.ts';
import {
  isFertilizerProductExpired,
  isSplitNStage,
  isTopDressPastCutoff,
  mixingPadSpillOutcome,
  type SplitNStage,
  spreaderUniformityOutcome,
} from '../engine/nutrient-timing.ts';
import { DEFAULT_CAPACITY_RESOURCES } from '../engine/scheduler/capacity.ts';
import {
  createWorkOrder,
  FOUNDATION_EFFECT_WHITELISTS,
  WORK_ORDER_OPERATIONS,
  type WorkOrderEffectData,
} from '../engine/scheduler/work-orders.ts';
import { prescriptionRatePerAcre } from '../engine/soil.ts';
import {
  extractSprayTicketFields,
  sprayTicketEffectFields,
} from '../engine/spray-ticket-terms.ts';
import type { FarmState } from '../engine/state/types.ts';
import {
  appendInstructionAudit,
  nextAuditId,
  scoreWorkInstruction,
} from '../engine/task-assignments.ts';
import {
  hasIrrigationSystem,
  winterisationStatus,
} from '../engine/water-rights.ts';
import { mixedFieldNotice } from '../engine/zone-fanout.ts';
import {
  asRecord,
  numberArg,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from './registry-types.ts';
import { activateOperationWorkOrder } from './registry-work-order-activation.ts';
import { createZonedTerminateWorkOrder } from './registry-work-order-terminate.ts';
import {
  acresForZoneCreate,
  planForZoneRequest,
} from './registry-work-order-zones.ts';
import {
  applySprayLabelChecks,
  checkZoneSprayBlocks,
} from './work-order-label-checks.ts';

export type { ResolvedZoneRequest } from './registry-work-order-zones.ts';
export { activateOperationWorkOrder };

/** Initializes operation work order from the supplied inputs, applying required defaults. */
export function createOperationWorkOrder(
  state: FarmState,
  operation: string,
  args: unknown,
  effectData?: WorkOrderEffectData,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
  }
  if (!WORK_ORDER_OPERATIONS.includes(operation as never)) {
    return { state, code: 'VALIDATION_ERROR', data: { operation } };
  }
  if (operation === 'spray' && effectData === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        reason:
          'spray requires its crop-protection tool (spray_field with product_id + rate_l_ac)',
      },
    };
  }
  if (
    (operation === 'plant' || operation === 'harvest') &&
    effectData === undefined
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: `${operation} requires its crop-specific tool` },
    };
  }
  if (
    (operation === 'fertilize' &&
      effectData?.kind !== 'fertilize_soil' &&
      effectData?.kind !== 'lime_soil') ||
    ((effectData?.kind === 'fertilize_soil' ||
      effectData?.kind === 'lime_soil') &&
      operation !== 'fertilize')
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        reason: 'fertilize requires a fertilizer or lime application plan',
      },
    };
  }
  if (operation === 'bale_straw' && effectData?.kind !== 'haul_grain') {
    // Baling needs balable surface residue; the completion handler converts
    // residue mass into straw-bedding inventory.
    const residueKgHa = field.residueKgHa ?? 0;
    if (residueKgHa < MIN_BALE_RESIDUE_KG_HA) {
      return {
        state,
        code: 'NO_RESIDUE',
        data: {
          fieldId,
          residueKgHa,
          minimumKgHa: MIN_BALE_RESIDUE_KG_HA,
        },
      };
    }
  }
  // REALISM (work-order coverage): zoneId/zones[] scope the order; legacy `acres` is
  // untouched when no zone keys are present.
  const zoneRequest = acresForZoneCreate(field, input);
  if (zoneRequest.error !== undefined) {
    return {
      state,
      code: zoneRequest.error.code,
      data: zoneRequest.error.data,
    };
  }
  const acres = zoneRequest.acres;
  if (acres <= 0 || acres > field.acres) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: { acres, fieldAcres: field.acres },
    };
  }
  const implement = {
    implementWidthM: numberArg(input, 'implementWidthM', 6),
    speedKmh: numberArg(input, 'speedKmh', 6),
    baseEfficiency: 0.8,
  };
  const { plan, cellM } = planForZoneRequest(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    zoneRequest,
    implement,
    input,
  );
  let configuredAttachmentId: string | undefined;
  let configuredHeaderId: string | undefined;
  let reiAcknowledgedBy: string | undefined;
  if (operation === 'weed') {
    const rawTool = stringArgAny(input, 'tool', 'implementId', 'implement_id');
    if (rawTool.length > 0) {
      configuredAttachmentId = rawTool;
    }
  }
  if (operation === 'harvest') {
    const rawHeader = stringArgAny(input, 'headerId', 'header_id', 'header');
    if (rawHeader.length > 0) configuredHeaderId = rawHeader;
    if (
      effectData?.kind === 'harvest_crop' &&
      effectData.headerId !== undefined
    ) {
      configuredHeaderId = effectData.headerId;
    }
  }
  const rawReiAck = stringArgAny(
    input,
    'reiAcknowledgedBy',
    'rei_acknowledged_by',
  );
  if (rawReiAck.length > 0) reiAcknowledgedBy = rawReiAck;
  // Instruction audit trail (10 B10.1/B10.5): an explicit instruction wording
  // is scored and linked to the order so vague orders are traceable to
  // outcomes without parsing free text. Absent wording leaves legacy flows
  // untouched.
  const rawInstruction =
    typeof input.instructionText === 'string'
      ? input.instructionText.trim()
      : typeof input.instruction === 'string'
        ? input.instruction.trim()
        : '';
  if (
    rawInstruction.length >
    FOUNDATION_EFFECT_WHITELISTS.maxInstructionTextLength
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'instructionText',
        reason: `max ${FOUNDATION_EFFECT_WHITELISTS.maxInstructionTextLength} chars`,
      },
    };
  }
  const order = createWorkOrder({
    id: `WO-${String(state.workOrders.length + 1).padStart(3, '0')}`,
    operation:
      operation as import('../engine/scheduler/work-orders.ts').WorkOrderOperation,
    fieldId,
    acres,
    plan,
    createdTick: state.clock.ticks,
    ...(effectData === undefined ? {} : { effectData }),
    ...(zoneRequest.zoneId === undefined ? {} : { zoneId: zoneRequest.zoneId }),
    ...(zoneRequest.zoneAcres === undefined
      ? {}
      : { zoneAcres: zoneRequest.zoneAcres }),
    ...(zoneRequest.zones === undefined ? {} : { zones: zoneRequest.zones }),
    ...(zoneRequest.zones === undefined ? {} : { cellM }),
  });
  const withSeams = {
    ...order,
    ...(configuredAttachmentId === undefined ? {} : { configuredAttachmentId }),
    ...(configuredHeaderId === undefined ? {} : { configuredHeaderId }),
    ...(reiAcknowledgedBy === undefined ? {} : { reiAcknowledgedBy }),
    ...(rawInstruction.length === 0
      ? {}
      : {
          instructionText: rawInstruction,
          instructionAuditId: nextAuditId(state),
        }),
  };
  const withAudit =
    rawInstruction.length === 0
      ? state
      : appendInstructionAudit(state, {
          id: withSeams.instructionAuditId ?? nextAuditId(state),
          instructionText: rawInstruction,
          workOrderId: order.id,
          issuedYearIndex: state.clock.yearIndex,
          issuedDay: state.clock.day,
          vagueFlag: scoreWorkInstruction(rawInstruction).quality === 'vague',
        });
  return {
    state: { ...withAudit, workOrders: [...withAudit.workOrders, withSeams] },
    code: 'OK',
    data: withSeams,
  };
}

/** Creates a fertilizer work order backed by delivered product inventory. */
export function createFertilizerWorkOrder(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
  }

  const productId = stringArgAny(input, 'productId', 'product_id', 'product');
  const product = context?.catalog?.products.products.find(
    (candidate) => candidate.id === productId,
  );
  if (product === undefined) {
    return {
      state,
      code: 'UNKNOWN_ID',
      data: { productId, catalogAvailable: context?.catalog !== undefined },
    };
  }
  if (
    product.category !== 'fertilizer' ||
    product.base_price.unit !== 'lb' ||
    !isFertilizerProductId(productId)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        productId,
        reason:
          'fertilizer applications require a supported nutrient-basis product priced per lb',
      },
    };
  }

  const requestedRate = input.rateLbPerAcre ?? input.rate_lb_ac;
  const hasRequestedRate =
    input.rateLbPerAcre !== undefined || input.rate_lb_ac !== undefined;
  if (
    hasRequestedRate &&
    (typeof requestedRate !== 'number' ||
      !Number.isFinite(requestedRate) ||
      requestedRate <= 0)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { field: 'rate_lb_ac', reason: 'rate must be finite and positive' },
    };
  }
  const plannedPrescriptions = (field.prescriptions ?? []).filter(
    (line) => line.productId === productId && line.status === 'planned',
  );
  const prescriptionRate = prescriptionRatePerAcre({
    prescriptions: plannedPrescriptions,
    zones: field.managementZones,
    productId,
  });
  const rateValue =
    typeof requestedRate === 'number' ? requestedRate : prescriptionRate;
  if (
    rateValue === null ||
    rateValue === undefined ||
    !Number.isFinite(rateValue) ||
    rateValue <= 0
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'rate_lb_ac',
        reason:
          'rate must be finite and positive, or a planned zone prescription must exist',
      },
    };
  }
  const prescriptionIds =
    typeof requestedRate === 'number'
      ? []
      : plannedPrescriptions.map((line) => line.id);

  // Split-N staging seam: tag the growth stage so settling can reward genuine
  // splits and discount same-stage doubles through leaching/availability.
  const growthStageRaw =
    input.growthStageAtApplication ?? input.growth_stage ?? input.growthStage;
  let growthStageAtApplication: SplitNStage | undefined;
  if (growthStageRaw !== undefined) {
    if (!isSplitNStage(growthStageRaw)) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          field: 'growth_stage',
          reason: 'growth stage must be pre_plant, side_dress or top_dress',
        },
      };
    }
    growthStageAtApplication = growthStageRaw;
  }
  // Top-dress cut-off gate: dressing past the crop-stage cut-off burns leaves
  // for a bonus that never arrives. In realism_v1 a zone-targeted order defers
  // to the per-zone gate below (same thresholds, per-zone lines); every other
  // order keeps this field-level refusal untouched.
  const earlyZones = acresForZoneCreate(field, input);
  const realismZoned =
    state.runConfig?.rulesetId === 'realism_v1' &&
    earlyZones.error === undefined &&
    earlyZones.zones !== undefined;
  if (
    !realismZoned &&
    growthStageAtApplication !== undefined &&
    isTopDressPastCutoff(
      field.cropStand?.cropId,
      growthStageAtApplication,
      field.cropStand?.stage,
    )
  ) {
    return {
      state,
      code: 'TOP_DRESS_CUTOFF',
      data: {
        fieldId,
        cropId: field.cropStand?.cropId,
        stage: field.cropStand?.stage,
        reason: 'top-dress past the crop-stage cut-off is blocked',
      },
    };
  }
  // Expired-product block: expired stock is a label violation, never "use it up".
  const expiredStockRaw =
    input.expiredStock ?? input.expired_stock ?? input.expired;
  const expiryDayRaw = input.expiryDay ?? input.expiry_day;
  const expiredOverrideRaw = input.expiredOverride ?? input.expired_override;
  const expiredCheck = isFertilizerProductExpired({
    ...(typeof expiredStockRaw === 'boolean'
      ? { expiredStock: expiredStockRaw }
      : {}),
    ...(typeof expiryDayRaw === 'number' ? { expiryDay: expiryDayRaw } : {}),
    currentDay: state.clock.day,
    ...(typeof expiredOverrideRaw === 'boolean'
      ? { expiredOverride: expiredOverrideRaw }
      : {}),
  });
  if (expiredCheck.blocked) {
    return {
      state,
      code: 'EXPIRED_PRODUCT',
      data: {
        productId,
        reason: 'expired fertilizer must be disposed of legally, never applied',
      },
    };
  }
  // Spreader uniformity: the record carries the actual metered rate, and the
  // worn spreader cannot silently deliver the plan.
  const spreaderIdRaw = stringArgAny(input, 'spreaderId', 'spreader_id');
  const uniformityRaw = input.uniformityPct ?? input.uniformity_pct;
  const wornRaw = input.wornSpreader ?? input.worn_spreader;
  const calibrationRaw = input.calibrationDaysAgo ?? input.calibration_days_ago;
  const spreaderOutcome = spreaderUniformityOutcome({
    plannedRateLbPerAcre: rateValue,
    ...(typeof uniformityRaw === 'number'
      ? { uniformityPct: uniformityRaw }
      : {}),
    ...(typeof wornRaw === 'boolean' ? { wornSpreader: wornRaw } : {}),
    ...(typeof calibrationRaw === 'number'
      ? { calibrationDaysAgo: calibrationRaw }
      : {}),
  });
  const incorporationRaw =
    input.incorporationPlanned ?? input.incorporation_planned;
  const incorporationPlanned =
    typeof incorporationRaw === 'boolean' ? incorporationRaw : undefined;
  // Mixing-pad spill: an uncontained spill posts cleanup instead of washing
  // toward the wellhead.
  const spillRaw = input.spillKg ?? input.spill_kg;
  const containedRaw = input.mixingPadContained ?? input.contained;
  const wellheadRaw = input.nearWellhead ?? input.near_wellhead;
  const spillOutcome = mixingPadSpillOutcome({
    spillKg: typeof spillRaw === 'number' ? spillRaw : 0,
    contained: typeof containedRaw === 'boolean' ? containedRaw : true,
    ...(typeof wellheadRaw === 'boolean' ? { nearWellhead: wellheadRaw } : {}),
  });
  // Split staging warnings from completed-order history on this field.
  const priorStages = state.workOrders
    .filter(
      (order) =>
        order.fieldId === fieldId &&
        order.status === 'complete' &&
        order.effectData?.kind === 'fertilize_soil' &&
        order.effectData.growthStageAtApplication !== undefined,
    )
    .map(
      (order) =>
        (order.effectData as { growthStageAtApplication?: SplitNStage })
          .growthStageAtApplication as SplitNStage,
    );
  const stagingWarnings: string[] = [];
  let splitNote: string | undefined;
  if (growthStageAtApplication !== undefined && priorStages.length > 0) {
    const distinct = new Set([...priorStages, growthStageAtApplication]);
    if (distinct.size < 2) {
      stagingWarnings.push('same_stage_split:second_layer_discounted');
    } else {
      splitNote = 'genuine_split:second_layer_counts_fully';
    }
  } else if (growthStageAtApplication === undefined && priorStages.length > 0) {
    stagingWarnings.push('single_pass_upfront:leaching_before_peak_demand');
  }
  // Corn-on-corn uplift at order time: warn when the second corn is budgeted
  // at the corn-after-soy rate.
  const cornWarnings: string[] = [];
  const currentCropId = field.cropStand?.cropId;
  const lastCropId = field.fieldHistory?.at(-1)?.cropId;
  if (
    (currentCropId === 'corn' || currentCropId === 'corn_early') &&
    lastCropId === 'corn' &&
    productId === 'fertilizer-n'
  ) {
    const recommendation = cornNitrogenRecommendation({
      previousCropId: 'corn',
    });
    if (
      recommendation !== null &&
      rateValue < recommendation.bandMinimumLbNPerAcre
    ) {
      cornWarnings.push(
        `corn_on_corn_underfed:rate_${rateValue}_below_band_min_${recommendation.bandMinimumLbNPerAcre}`,
      );
    }
  }

  const acresValue = input.acres;
  if (acresValue !== undefined && typeof acresValue !== 'number') {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { field: 'acres', reason: 'acres must be a number' },
    };
  }
  // REALISM (work-order coverage): zoneId/zones[] scope inventory reservation to zone acres.
  // Resolved once above for the §E zone-targeting probe; reused here verbatim.
  const fertilizerZones = earlyZones;
  if (fertilizerZones.error !== undefined) {
    return {
      state,
      code: fertilizerZones.error.code,
      data: fertilizerZones.error.data,
    };
  }
  const acres = fertilizerZones.acres;
  if (
    typeof acres !== 'number' ||
    !Number.isFinite(acres) ||
    acres <= 0 ||
    acres > field.acres
  ) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: { acres, fieldAcres: field.acres },
    };
  }
  // REALISM (Phase 2 §E): a zone-targeted top-dress in realism_v1 is cut off
  // per zone, not by the field roll-up — a late zone blocks even when the
  // field mean still looks eligible. Whole-field and `standard` orders keep
  // the field-level check above untouched. (The field-level refusal is
  // deferred to this gate for zone-targeted realism_v1 orders only.)
  if (realismZoned && growthStageAtApplication !== undefined) {
    const pastCutoffZones = (fertilizerZones.zones ?? []).flatMap((target) => {
      // Per-zone stands land with the D-track contract fold-in (RFC 0003);
      // until then the stage is the field stand while the crop scopes per
      // zone via zone.cropId (heterogeneous fields).
      const zone = field.zones?.find((candidate) => candidate.id === target.id);
      const cropId = zone?.cropId ?? field.cropStand?.cropId;
      const stage = field.cropStand?.stage;
      if (!isTopDressPastCutoff(cropId, growthStageAtApplication, stage)) {
        return [];
      }
      return [{ zoneId: target.id, cropId, stage }];
    });
    if (pastCutoffZones.length > 0) {
      return {
        state,
        code: 'TOP_DRESS_CUTOFF',
        data: {
          fieldId,
          cropId: field.cropStand?.cropId,
          stage: field.cropStand?.stage,
          zones: pastCutoffZones,
          reason: 'top-dress past the crop-stage cut-off is blocked per zone',
        },
      };
    }
  }
  const requestedQuantityLb = rateValue * acres;
  if (!Number.isFinite(requestedQuantityLb) || requestedQuantityLb <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { rateLbPerAcre: rateValue, acres },
    };
  }

  const reservedQuantityLb = state.workOrders.reduce((total, order) => {
    if (
      order.status === 'complete' ||
      order.status === 'cancelled' ||
      order.status === 'failed' ||
      order.effectData?.kind !== 'fertilize_soil' ||
      order.effectData.productId !== productId
    ) {
      return total;
    }
    return total + order.acres * order.effectData.rateLbPerAcre;
  }, 0);
  const availableQuantityLb = state.inventory
    .filter((lot) => lot.productId === productId && lot.unit === 'lb')
    .reduce((total, lot) => total + lot.quantity, 0);
  if (reservedQuantityLb + requestedQuantityLb > availableQuantityLb + 1e-9) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: {
        productId,
        requestedQuantityLb,
        reservedQuantityLb,
        availableQuantityLb,
      },
    };
  }

  const created = createOperationWorkOrder(
    state,
    'fertilize',
    { ...input, acres },
    {
      kind: 'fertilize_soil',
      productId,
      rateLbPerAcre: rateValue,
      ...(prescriptionIds.length === 0 ? {} : { prescriptionIds }),
      ...(growthStageAtApplication === undefined
        ? {}
        : { growthStageAtApplication }),
      ...(spreaderIdRaw.length === 0 ? {} : { spreaderId: spreaderIdRaw }),
      ...(incorporationPlanned === undefined ? {} : { incorporationPlanned }),
    },
  );
  if (created.code !== 'OK') return created;
  const warnings = [
    ...spreaderOutcome.warnings,
    ...spillOutcome.warnings,
    ...stagingWarnings,
    ...cornWarnings,
  ];
  // An uncontained mixing-pad spill posts cleanup at mixing time: the pad is
  // where the spill happened, not the field. Any metered spill also joins
  // the waste-spill record like waste/oil/chemical spills, linked to this
  // order, and the audit note carries the metered actual-vs-planned gap.
  let spilledState = created.state;
  if (spillOutcome.cleanupCostCents > 0) {
    spilledState = applyEffects(created.state, [
      {
        type: 'post',
        memo: 'Fertilizer mixing-pad spill cleanup',
        entries: [
          {
            accountId: 'professional_fees',
            direction: 'debit',
            amountCents: spillOutcome.cleanupCostCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: spillOutcome.cleanupCostCents,
          },
        ],
      },
    ]);
  }
  const spillKg =
    typeof spillRaw === 'number' && spillRaw > 0 ? spillRaw : null;
  const priorSpills = spilledState.extendedSystems?.waste?.spills ?? [];
  const spillRecord =
    spillKg === null
      ? null
      : {
          id: `SP-${String(priorSpills.length + 1).padStart(4, '0')}`,
          material: `fertilizer:${productId}`,
          quantity: spillKg,
          unit: 'kg',
          fieldId,
          recordedAt: { ...spilledState.clock },
          ...(spillOutcome.contained
            ? { containedAt: { ...spilledState.clock } }
            : {}),
          reportingThresholdStatus: 'unconfigured' as const,
        };
  if (spillRecord !== null) {
    const waste = spilledState.extendedSystems?.waste;
    spilledState = {
      ...spilledState,
      extendedSystems: {
        ...spilledState.extendedSystems,
        waste: { ...waste, spills: [...priorSpills, spillRecord] },
      },
    };
  }
  // Recorded audit note: what the spreader metered against the plan, plus
  // the spill when one was metered. Warnings stay as-is; this is the book.
  // REALISM (D): whole-field rate on heterogeneous zones books with a
  // MIXED_FIELD notice; per-zone E outcomes land at ZONE_COMPLETE. Standard untouched.
  const fertHetero =
    fertilizerZones.zones === undefined &&
    (field.zones as readonly { id: string }[] | undefined) !== undefined &&
    isHeterogeneousField(field.zones as never);
  const rateGapLbPerAcre =
    Math.round((spreaderOutcome.actualRateLbPerAcre - rateValue) * 1000) / 1000;
  const auditNote =
    spillKg === null && rateGapLbPerAcre === 0
      ? null
      : `spreader audit: planned ${rateValue} lb/ac, metered actual ${spreaderOutcome.actualRateLbPerAcre} lb/ac` +
        (spillKg === null
          ? ''
          : `; mixing-pad spill ${spillKg} kg ${spillOutcome.contained ? 'contained' : 'uncontained'}`);
  return {
    ...created,
    state: spilledState,
    data: {
      ...asRecord(created.data),
      rateSource: typeof requestedRate === 'number' ? 'manual' : 'prescription',
      effectiveRateLbPerAcre: rateValue,
      ...(prescriptionIds.length === 0 ? {} : { prescriptionIds }),
      ...(growthStageAtApplication === undefined
        ? {}
        : { growthStageAtApplication }),
      plannedRateLbPerAcre: rateValue,
      actualRateLbPerAcre: spreaderOutcome.actualRateLbPerAcre,
      uniformityFactor:
        Math.round(spreaderOutcome.uniformityFactor * 1000) / 1000,
      ...(spillOutcome.cleanupCostCents === 0
        ? {}
        : { spillCleanupCents: spillOutcome.cleanupCostCents }),
      ...(spillRecord === null ? {} : { spill: spillRecord }),
      ...(auditNote === null ? {} : { auditNote }),
      ...(splitNote === undefined ? {} : { splitNote }),
      ...(warnings.length > 0 ? { warnings } : {}),
      ...(fertHetero
        ? {
            notices: [
              mixedFieldNotice(
                fieldId,
                'fertilize',
                (field.zones as never[]).map((z: never) => ({
                  zoneId: (z as { id: string }).id,
                  ok: true,
                })),
              ),
            ],
          }
        : {}),
    },
  };
}

/** Creates a lime work order backed by delivered lime inventory (tons). */
export function createLimeWorkOrder(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
  }
  const productId =
    stringArgAny(input, 'productId', 'product_id', 'product') || 'lime';
  const product = context?.catalog?.products.products.find(
    (candidate) => candidate.id === productId,
  );
  if (
    product === undefined ||
    product.category !== 'soil_amendment' ||
    product.base_price.unit !== 't'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        productId,
        reason: 'liming requires a soil-amendment product priced per ton',
      },
    };
  }
  const rateValue =
    input.tonsPerAcre ??
    input.rateTonsPerAcre ??
    input.rate_t_ac ??
    input.tons_per_acre;
  if (
    typeof rateValue !== 'number' ||
    !Number.isFinite(rateValue) ||
    rateValue <= 0 ||
    rateValue > 10
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'tonsPerAcre',
        reason: 'rate must be within (0, 10] t/ac',
      },
    };
  }
  // REALISM (work-order coverage): zoneId/zones[] scope lime to zone acres.
  const limeZones = acresForZoneCreate(field, input);
  if (limeZones.error !== undefined) {
    return { state, code: limeZones.error.code, data: limeZones.error.data };
  }
  const acres = limeZones.acres;
  if (
    typeof acres !== 'number' ||
    !Number.isFinite(acres) ||
    acres <= 0 ||
    acres > field.acres
  ) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: { acres, fieldAcres: field.acres },
    };
  }
  const requestedTons = rateValue * acres;
  const availableTons = state.inventory
    .filter((lot) => lot.productId === productId && lot.unit === 't')
    .reduce((total, lot) => total + lot.quantity, 0);
  if (requestedTons > availableTons + 1e-9) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: { productId, requestedTons, availableTons },
    };
  }
  // Lime-capable spreader: booking the load on the wrong machine hires the
  // emergency custom run at peak rates — confirm capability up front.
  const limeCapableRaw =
    input.spreaderLimeCapable ?? input.spreader_lime_capable;
  if (limeCapableRaw === false) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'spreaderId',
        reason: 'liming requires a lime-capable spreader',
      },
    };
  }
  const limeSpreaderId = stringArgAny(input, 'spreaderId', 'spreader_id');
  const limeIncorporationRaw =
    input.incorporationPlanned ?? input.incorporation_planned;
  // lime-capable spreader gate against the equipment catalog.
  // A spreaderId naming a non-spreader (or unknown machine) is rejected with
  // a dedicated code; omitting it keeps the explicitly provisional legacy
  // path (full pH credit without a capability check, pending external review)
  // and ships a logged warning on the order so the gap stays auditable.
  if (limeSpreaderId.length > 0) {
    const machine = state.machinery.machines.find(
      (candidate) =>
        candidate.machineId === limeSpreaderId ||
        candidate.equipmentId === limeSpreaderId,
    );
    const catalogMachine = context?.catalog?.equipment.machines.find(
      (candidate) =>
        candidate.id === (machine?.equipmentId ?? limeSpreaderId) ||
        candidate.id === limeSpreaderId,
    );
    const kind = catalogMachine?.kind;
    const haystack =
      `${machine?.equipmentId ?? ''} ${machine?.machineId ?? ''} ${limeSpreaderId}`.toLowerCase();
    const looksCapable =
      kind === 'spreader' ||
      (kind === undefined &&
        (haystack.includes('lime') || haystack.includes('spread')));
    if (machine === undefined && catalogMachine === undefined) {
      return {
        state,
        code: 'LIME_SPREADER_INCOMPATIBLE',
        data: {
          spreaderId: limeSpreaderId,
          reason: 'unknown spreader machine',
        },
      };
    }
    if (!looksCapable) {
      return {
        state,
        code: 'LIME_SPREADER_INCOMPATIBLE',
        data: {
          spreaderId: limeSpreaderId,
          reason: 'lime requires a lime-capable spreader (kind spreader)',
        },
      };
    }
  }
  const limeOrder = createOperationWorkOrder(
    state,
    'fertilize',
    { ...input, acres },
    {
      kind: 'lime_soil',
      tonsPerAcre: rateValue,
      ...(limeSpreaderId.length === 0 ? {} : { spreaderId: limeSpreaderId }),
      ...(typeof limeIncorporationRaw !== 'boolean'
        ? {}
        : { incorporationPlanned: limeIncorporationRaw }),
    },
  );
  if (limeOrder.code !== 'OK' || limeSpreaderId.length > 0) return limeOrder;
  return {
    ...limeOrder,
    data: {
      ...asRecord(limeOrder.data),
      warnings: [
        'lime_spreader_unspecified:legacy_full_credit_provisional_pending_M9_09',
      ],
    },
  };
}

/** Creates a crop-protection spray work order backed by delivered inventory. */
export function createSprayWorkOrder(
  state: FarmState,
  args: unknown,
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
  }
  const productId = stringArgAny(input, 'productId', 'product_id', 'product');
  const product = context?.catalog?.products.products.find(
    (candidate) => candidate.id === productId,
  );
  if (product === undefined) {
    return { state, code: 'UNKNOWN_ID', data: { productId } };
  }
  if (
    product.category !== 'crop_protection' ||
    product.base_price.unit !== 'L'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        productId,
        reason: 'spray requires a crop-protection product priced per L',
      },
    };
  }
  const rateValue = input.rateLPerAcre ?? input.rate_l_ac ?? input.rate;
  if (
    typeof rateValue !== 'number' ||
    !Number.isFinite(rateValue) ||
    rateValue <= 0
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { field: 'rate_l_ac', reason: 'rate must be finite and positive' },
    };
  }
  // REALISM (work-order coverage): zoneId/zones[] scope spray to zone acres.
  const sprayZones = acresForZoneCreate(field, input);
  if (sprayZones.error !== undefined) {
    return { state, code: sprayZones.error.code, data: sprayZones.error.data };
  }
  const acres = sprayZones.acres;
  if (
    typeof acres !== 'number' ||
    !Number.isFinite(acres) ||
    acres <= 0 ||
    acres > field.acres
  ) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: { acres, fieldAcres: field.acres },
    };
  }
  const nozzleId =
    input.nozzleId !== undefined ? String(input.nozzleId) : undefined;
  const pressurePsi = input.pressurePsi ?? input.pressure_psi ?? input.pressure;
  const boomHeightM =
    input.boomHeightM ?? input.boom_height_m ?? input.boomHeight;
  const waterVolumeLPerAc =
    input.waterVolumeLPerAc ??
    input.water_volume_l_ac ??
    input.waterVolume ??
    input.water_volume;
  const rawTankMix =
    input.tankMixIds ?? input.tank_mix_ids ?? input.tankMix ?? input.tank_mix;
  const tankMixIds =
    rawTankMix === undefined
      ? undefined
      : Array.isArray(rawTankMix)
        ? rawTankMix.map((entry) => String(entry))
        : [String(rawTankMix)];
  const expiredStockOverride =
    input.expiredStockOverride === true ||
    input.expired_stock_override === true;
  // T10 spray ticket (all optional): blank tickets book and run untouched.
  const ticketParsed = extractSprayTicketFields(input);
  if (ticketParsed.error !== undefined) return { state, ...ticketParsed.error };
  for (const [label, value, min, max] of [
    ['pressurePsi', pressurePsi, 15, 120],
    ['boomHeightM', boomHeightM, 0.3, 1.5],
    ['waterVolumeLPerAc', waterVolumeLPerAc, 20, 400],
  ] as const) {
    if (
      value !== undefined &&
      (typeof value !== 'number' || !Number.isFinite(value))
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: { field: label, reason: 'sprayer setup must be finite' },
      };
    }
    if (typeof value === 'number' && (value < min || value > max)) {
      return {
        state,
        code: 'SPRAYER_SETUP_OUT_OF_BOUNDS',
        data: { field: label, value, min, max },
      };
    }
  }
  if (tankMixIds !== undefined) {
    if (tankMixIds.length > 4) {
      return {
        state,
        code: 'TANK_MIX_TOO_LARGE',
        data: { tankMixIds, max: 4 },
      };
    }
    const conflict = firstTankMixConflict(productId, tankMixIds);
    if (conflict !== null) {
      return {
        state,
        code: 'TANK_MIX_INCOMPATIBLE',
        data: { productId, tankMixIds, conflict },
      };
    }
  }
  const requestedL = rateValue * acres;
  const matchingLots = state.inventory.filter(
    (lot) => lot.productId === productId && lot.unit === 'L',
  );
  const availableL = matchingLots.reduce(
    (total, lot) => total + lot.quantity,
    0,
  );
  if (requestedL > availableL + 1e-9) {
    return {
      state,
      code: 'INSUFFICIENT_INVENTORY',
      data: { productId, requestedL, availableL },
    };
  }
  const expiredLot = matchingLots.find((lot) =>
    lot.id.toUpperCase().includes('EXPIRED'),
  );
  if (expiredLot !== undefined && !expiredStockOverride) {
    return {
      state,
      code: 'EXPIRED_STOCK',
      data: {
        productId,
        lotId: expiredLot.id,
        reason: 'expired product stock requires supervisor override',
      },
    };
  }
  // Operator certification is enforced at activation (sprayer_applicator);
  // creation only reserves inventory so scouting can precede the hire.
  // REALISM (Phase 2 §E): a zone-targeted spray in realism_v1 refuses on
  // legal-mirror cuts per zone (PHI/REI/plant-back/setback). Off-label
  // rates stay on the BOOK path below (priced per zone at commit); the
  // `standard` and whole-field paths below are untouched.
  if (
    state.runConfig?.rulesetId === 'realism_v1' &&
    sprayZones.zones !== undefined
  ) {
    const harvestDayRaw = input.harvestDay ?? input.harvest_day;
    const hoursSinceApplicationRaw =
      input.hoursSinceApplication ?? input.hours_since_application;
    const plantBackElapsedRaw =
      input.plantBackElapsedDays ?? input.plant_back_elapsed_days;
    const distanceToSensitiveRaw =
      input.distanceToSensitiveM ?? input.distance_to_sensitive_m;
    const zoneBlocks = checkZoneSprayBlocks({
      state,
      field,
      productId,
      rateLPerAcre: rateValue,
      targetZoneIds: sprayZones.zones.map((zone) => zone.id),
      seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
      operatorId: stringArgAny(input, 'operatorId', 'operator', 'operator_id'),
      legal: {
        ...(typeof harvestDayRaw !== 'number'
          ? {}
          : { harvestDay: harvestDayRaw }),
        ...(typeof hoursSinceApplicationRaw !== 'number'
          ? {}
          : { hoursSinceApplication: hoursSinceApplicationRaw }),
        ...(typeof plantBackElapsedRaw !== 'number'
          ? {}
          : { plantBackElapsedDays: plantBackElapsedRaw }),
        ...(typeof distanceToSensitiveRaw !== 'number'
          ? {}
          : { distanceToSensitiveM: distanceToSensitiveRaw }),
      },
    });
    if (zoneBlocks.blocks.length > 0) {
      return {
        state,
        code: 'LABEL_VIOLATION',
        data: {
          productId,
          fieldId,
          blocks: zoneBlocks.blocks.map((block) => ({ ...block })),
        },
      };
    }
  }
  // Label compliance is evaluated here but recorded, never blocking: every
  // cut logs a violation for the Night inspection lottery.
  const labelChecks = applySprayLabelChecks({
    state,
    field,
    productId,
    rateLPerAcre: rateValue,
    seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
    operatorId: stringArgAny(input, 'operatorId', 'operator', 'operator_id'),
    setup: {
      ...(nozzleId === undefined ? {} : { nozzleId }),
      ...(typeof pressurePsi !== 'number' ? {} : { pressurePsi }),
      ...(typeof boomHeightM !== 'number' ? {} : { boomHeightM }),
      ...(typeof waterVolumeLPerAc !== 'number' ? {} : { waterVolumeLPerAc }),
      ...(tankMixIds === undefined ? {} : { tankMixIds }),
      ...(expiredStockOverride ? { expiredStockOverride: true } : {}),
    },
  });
  const flagged = labelChecks.state;
  const warnings = labelChecks.warnings;
  const created = createOperationWorkOrder(
    flagged,
    'spray',
    { ...input, acres },
    {
      kind: 'spray_field',
      productId,
      rateLPerAcre: rateValue,
      ...(nozzleId === undefined ? {} : { nozzleId }),
      ...(typeof pressurePsi !== 'number' ? {} : { pressurePsi }),
      ...(typeof boomHeightM !== 'number' ? {} : { boomHeightM }),
      ...(tankMixIds === undefined ? {} : { tankMixIds }),
      ...(typeof waterVolumeLPerAc !== 'number' ? {} : { waterVolumeLPerAc }),
      ...(expiredStockOverride ? { expiredStockOverride: true } : {}),
      ...sprayTicketEffectFields(ticketParsed.ticket),
    },
  );
  if (created.code !== 'OK' && created.code !== 'QUEUED') return created;
  // REALISM (D): one rate across heterogeneous zones — notice on the booked
  // order, per-zone E deposit/damage at commit. Standard untouched.
  const sprayHetero =
    sprayZones.zones === undefined &&
    (field.zones as readonly { id: string }[] | undefined) !== undefined &&
    isHeterogeneousField(field.zones as never);
  return {
    ...created,
    data: {
      ...asRecord(created.data),
      ...(warnings.length > 0 ? { warnings } : {}),
      ...(sprayHetero
        ? {
            notices: [
              mixedFieldNotice(
                fieldId,
                'spray',
                (field.zones as never[]).map((z: never) => ({
                  zoneId: (z as { id: string }).id,
                  ok: true,
                })),
              ),
            ],
          }
        : {}),
    },
  };
}

/** Creates an irrigation work order that adds soil water on completion. */
export function createIrrigateWorkOrder(
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
  }
  const mmValue = input.mm ?? input.depthMm ?? input.depth_mm;
  if (
    typeof mmValue !== 'number' ||
    !Number.isFinite(mmValue) ||
    mmValue <= 0 ||
    mmValue > 100
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'mm',
        reason: 'irrigation depth must be within (0, 100] mm',
      },
    };
  }
  // REALISM (work-order coverage): zoneId/zones[] scope irrigation to zone acres.
  const irrigateZones = acresForZoneCreate(field, input);
  if (irrigateZones.error !== undefined) {
    return {
      state,
      code: irrigateZones.error.code,
      data: irrigateZones.error.data,
    };
  }
  const acres = irrigateZones.acres;
  if (
    typeof acres !== 'number' ||
    !Number.isFinite(acres) ||
    acres <= 0 ||
    acres > field.acres
  ) {
    return {
      state,
      code: 'CAPACITY_EXCEEDED',
      data: { acres, fieldAcres: field.acres },
    };
  }
  // Pivot uniformity + peak-window staging ride the effect seam so completion
  // can weight the pass and the walk-the-pivot check has something to find.
  const uniformityRaw = input.uniformityPct ?? input.uniformity_pct;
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
  const irrigationStageRaw = input.growthStage ?? input.growth_stage;
  if (
    irrigationStageRaw !== undefined &&
    typeof irrigationStageRaw !== 'string'
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { field: 'growth_stage', reason: 'growth stage must be a string' },
    };
  }
  return createOperationWorkOrder(
    state,
    'irrigate_run',
    { ...input, acres },
    {
      kind: 'irrigate_field',
      mm: mmValue,
      ...(typeof uniformityRaw !== 'number'
        ? {}
        : { uniformityPct: uniformityRaw }),
      ...(typeof irrigationStageRaw !== 'string'
        ? {}
        : { growthStage: irrigationStageRaw }),
    },
  );
}

/** Creates an irrigation winterisation work order ahead of the hard-freeze deadline. */
export function createWinteriseIrrigationWorkOrder(
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
  }
  // Nothing to winterise on dryland: no right on record and no tracked pivot.
  if (
    !hasIrrigationSystem({
      ...(state.water === undefined ? {} : { water: state.water }),
      fieldId,
      ...(field.pivotUniformityPct === undefined
        ? {}
        : { pivotUniformityPct: field.pivotUniformityPct }),
    })
  ) {
    return {
      state,
      code: 'NO_IRRIGATION_SYSTEM',
      data: { fieldId, reason: 'field has no irrigation system to winterise' },
    };
  }
  const created = createOperationWorkOrder(
    state,
    'winterise_irrigation',
    { ...input, fieldId, acres: field.acres },
    { kind: 'winterise_irrigation' },
  );
  if (created.code !== 'OK') return created;
  // Doing the work before the deadline stands the Night burst-pipe check
  // down; booking it late still counts once it completes.
  const status = winterisationStatus({
    ...(field.winterisedYearIndex === undefined
      ? {}
      : { winterisedYearIndex: field.winterisedYearIndex }),
    ...(field.winterisedDay === undefined
      ? {}
      : { winterisedDay: field.winterisedDay }),
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
  });
  return {
    ...created,
    data: {
      ...asRecord(created.data),
      dueDay: status.dueDay,
      ...(status.winterised ? { alreadyWinterised: true } : {}),
      ...(status.overdue
        ? {
            warnings: ['winterisation_overdue:complete_before_the_next_freeze'],
          }
        : {}),
    },
  };
}

/** Creates a terminate-cover/crop work order that clears the field stand. */
export function createTerminateWorkOrder(
  state: FarmState,
  args: unknown,
): ToolInvocationResult {
  const input = asRecord(args);
  const fieldId = stringArgAny(input, 'fieldId', 'field_id');
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) {
    return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
  }
  // REALISM (D): zoned fields terminate per zone — whole-field verbs fan out
  // with a MIXED_FIELD notice (route-and-price), never refused. `standard`
  // (no `zones` key) keeps the legacy path untouched.
  const fieldZones = field.zones as
    | readonly { id: string; acres: number; cropStand?: unknown }[]
    | undefined;
  if (fieldZones !== undefined && fieldZones.length > 0) {
    return createZonedTerminateWorkOrder(
      state,
      input,
      field,
      fieldZones as never,
    );
  }
  if (field.cropStand === undefined) {
    return { state, code: 'NO_CROP', data: { fieldId } };
  }
  return createOperationWorkOrder(
    state,
    'terminate_cover',
    { ...input, fieldId, acres: field.acres },
    { kind: 'terminate_crop' },
  );
}

/** Adds scheduling details to a successful crop-work proposal when resources are specified. */
export function maybeActivateCropWorkOrder(
  state: FarmState,
  args: unknown,
  context: ToolInvocationContext | undefined,
  proposed: ToolInvocationResult,
): ToolInvocationResult {
  if (proposed.code !== 'OK') {
    return proposed;
  }
  const input = asRecord(args);
  const machineId = stringArgAny(input, 'machineId', 'machine_id');
  const operatorId = stringArgAny(
    input,
    'operatorId',
    'operator',
    'operator_id',
  );
  if (machineId.length === 0 && operatorId.length === 0) {
    return proposed;
  }
  if (machineId.length === 0 || operatorId.length === 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { fields: ['machine_id', 'operator'] },
    };
  }
  const order = proposed.state.workOrders.at(-1);
  if (order === undefined) {
    throw new TypeError('crop work order proposal was not persisted');
  }
  const activated = activateOperationWorkOrder(
    proposed.state,
    { id: order.id, machineId, operatorId },
    context?.capacityResources ?? DEFAULT_CAPACITY_RESOURCES,
    context?.catalog?.equipment
      ? { equipment: context.catalog.equipment }
      : undefined,
  );
  return activated.code === 'OK' ? activated : { ...activated, state };
}

export { createHarvestWorkOrder } from './registry-work-order-harvest.ts';

/** Activates an operation's queued work order when its prerequisites are satisfied. */

export { createPlantingWorkOrder } from './registry-work-order-planting.ts';
