/** Defines work-order lifecycle state and operations for queueing and execution. */

import type { Simplify } from 'type-fest';
import { absoluteRunDay } from '../../core/calendar.ts';
import { FarmBenchError } from '../../core/errors.ts';
import { createId, nextSequenceNumber } from '../../core/ids.ts';
import type { FertilizerProductId } from '../fertilizer.ts';
import type { ManureApplicationMethod } from '../manure-application.ts';
import type { OperationPlan } from '../physics.ts';
import {
  clipMaskToPolygon,
  type FieldPolygon,
  type FieldPolygonPoint,
  rasterizePasses,
  rasterizePolygon,
  workedFraction,
} from '../spatial/coverage.ts';
import {
  createGridRef,
  DirtyChunks,
  type GridRef,
  gridGeometryFor,
} from '../spatial/grid.ts';
import type {
  GrowthStageAtApplication,
  VerifyCheckKind,
} from '../state/foundation-seams.ts';
import type { TransplantBatchState } from '../transplants.ts';
import type { ResumeConditions } from './carry-over.ts';

/** Highest work-order sequence retained by the live order list or its state counter. */
export function highestWorkOrderSequence(
  workOrders: readonly { readonly id: string }[],
): number {
  const canonicalHighWater = nextSequenceNumber('workOrder', workOrders) - 1;
  return workOrders.reduce((highest, order) => {
    const match = /^WO-(\d+)(?:-[A-Z]+)?$/.exec(order.id);
    if (match?.[1] === undefined) return highest;
    const sequence = Number(match[1]);
    return Number.isSafeInteger(sequence)
      ? Math.max(highest, sequence)
      : highest;
  }, canonicalHighWater);
}

/** Allocates the next persistent work-order ID sequence, including removed proposals. */
export function allocateWorkOrderId(
  workOrders: readonly { readonly id: string }[],
  previousSequence?: number,
): { readonly id: string; readonly sequence: number } {
  if (
    previousSequence !== undefined &&
    (!Number.isSafeInteger(previousSequence) || previousSequence < 0)
  ) {
    throw new RangeError(
      'work-order ID sequence must be a non-negative safe integer',
    );
  }
  const highWater = Math.max(
    highestWorkOrderSequence(workOrders),
    previousSequence ?? 0,
  );
  if (highWater >= Number.MAX_SAFE_INTEGER) {
    throw new RangeError('work-order ID sequence is exhausted');
  }
  const sequence = highWater + 1;
  return { id: createId('workOrder', sequence), sequence };
}

// @lat: [[scheduler#Work scheduling#Work orders]]
/** Shared work order operations constant used across work orders calculations. */
export const WORK_ORDER_OPERATIONS = [
  'till',
  'plant',
  'fertilize',
  'spray',
  'weed',
  'terminate_cover',
  'irrigate_run',
  'harvest',
  'unload_grain',
  'roll',
  'mulch',
  'stone_pick',
  'bale_straw',
  'haul',
  'transport_machine',
  'construct',
  'repair_tile',
  'custom_hire',
  'winterise_irrigation',
  'verify_field',
  'mow_forage',
  'rake_forage',
  'bale_forage',
  'milking',
  // Manual muster anchor: the herd-work session gates crew hours and settles
  // the order, so it binds an operator but no field machine.
  'herd_work',
  // Storage fill/draw vocabulary (GB-08). Reserved for a future queue-backed
  // path; today the synchronous storage tools reject capacity failures with an
  // actionable enabling tool instead of minting a work order they cannot settle.
  'store_grain',
  'draw_grain',
] as const;

/** Named work order operation variant used across work orders. */
export type WorkOrderOperation = (typeof WORK_ORDER_OPERATIONS)[number];

/**
 * Vocabulary operations that cannot be executed as a generic machine work
 * order. Each maps to the published tool that performs the work instead, so a
 * caller gets an actionable refusal rather than a dead-end proposal.
 */
export const NON_EXECUTABLE_WORK_ORDER_OPERATIONS: Readonly<
  Partial<Record<WorkOrderOperation, string>>
> = {
  store_grain: 'manage_storage',
  draw_grain: 'manage_storage',
  milking: 'manage_livestock action=collect',
  herd_work: 'manage_herd_work',
};

/** Cap on switch time a live order can accumulate before it is worked off. */
export const MAX_SWITCH_HOURS_PENDING = 8;

/** Stop cutoff carried on a spray ticket (T10): exceeding it means stop. */
export interface SprayStopRule {
  /** Stop when field wind exceeds this speed (kph). */
  readonly windKphMax?: number;
  /** Stop when observed rainfall exceeds this amount (mm). */
  readonly rainRisk?: number;
}

/** Operator read-back carried on a spray ticket (T10): confirmed + when/by. */
export interface SprayReadBack {
  readonly confirmed: boolean;
  readonly day?: number;
  readonly operatorId?: string;
}

/** Shared work order statuses constant used across work orders calculations. */
export const WORK_ORDER_STATUSES = [
  'proposed',
  'reserved',
  'queued',
  'active',
  'paused_weather',
  'paused_operator',
  'paused_zone_blocked',
  'complete',
  'cancelled',
  'failed',
] as const;

/** Named work order status variant used across work orders. */
export type WorkOrderStatus = (typeof WORK_ORDER_STATUSES)[number];

export const WORK_ORDER_DOMAINS = [
  'crop',
  'livestock',
  'apiary',
  'custom_hire',
] as const;

export type WorkOrderDomain = (typeof WORK_ORDER_DOMAINS)[number];

/** True when the order is deliberately performed by hand with no machine. */
export function isHandOnlyWorkOrder(order: {
  readonly operation: string;
  readonly configuredAttachmentId?: string;
}): boolean {
  return (
    order.configuredAttachmentId?.toLowerCase() === 'hand' &&
    (order.operation === 'weed' || order.operation === 'harvest')
  );
}

// @lat: [[crop-operations#Crop operations#Harvest losses and field history]]
/** Named work order effect data variant used across work orders. */
export type WorkOrderEffectData =
  | {
      readonly kind: 'plant_crop';
      readonly cropId: string;
      readonly seedUnits: number;
      readonly seedUnit: string;
      readonly populationFactor: number;
      /** Catalog component rows of a multi-species blend (e.g. cover mix 70/16/7). */
      readonly blendSeedRates?: readonly {
        readonly component: string;
        readonly quantity: number;
        readonly unit: string;
      }[];
      readonly planterDepthIn?: number;
      readonly targetPopulationPerAcre?: number;
      readonly replant?: boolean;
      readonly varietyId?: string;
      readonly varietyYieldFactor?: number;
      readonly varietyGddTarget?: number;
      /**
       * Variety trait tuple resolved from the run's loaded variety catalog at
       * booking. Owner: planting work order; Sync: crop-completion.resolveVarietyTraits.
       */
      readonly varietyTraits?: {
        readonly coldTolerance: number;
        readonly droughtTolerance: number;
        readonly diseaseResistance: number;
        readonly yieldPotentialFactor: number;
      };
      /** Foundation seams (02/09): lot identity, plate/meter, down-force, tender, physics. */
      readonly seedLotId?: string;
      /**
       * Establishment factor of the booked seed lot (germination, vigor,
       * purity, storage, age, farm-saved, contamination), captured before the
       * planting draw removes the lot from inventory. Owner: planting work
       * order; Sync: crop-completion.seedLotEstablishmentFactor.
       */
      readonly seedLotFactor?: number;
      /**
       * Snapshot of the planted seed lot taken at booking. Purpose: the seed
       * lot is consumed by planting, so identity-preservation gates need the
       * purity/trait/SKU evidence to survive past the inventory draw-down.
       * Owner: planting work order; Sync: copied from the seed lot at booking.
       */
      readonly seedLotSnapshot?: {
        readonly lotKey?: string;
        readonly purity?: number;
        readonly traitLicensed?: boolean;
        readonly certified?: boolean;
        readonly productId?: string;
        readonly approvedSkuId?: string;
        readonly stewardshipAuditPassed?: boolean;
        readonly refugeAcres?: number;
        readonly refugeTotalAcres?: number;
      };
      /** Seed settlement is deferred until a queued planting is dispatched. */
      readonly seedSettlementRequired?: boolean;
      readonly seedInventoryRequired?: boolean;
      readonly seedExpenseCents?: number;
      readonly seedFrostGated?: boolean;
      /** True after inventory and expense effects are booked exactly once. */
      readonly seedSettled?: boolean;
      readonly seedPlateId?: string;
      readonly meterSetting?: string;
      readonly downForcePsi?: number;
      readonly tenderCleanoutVerified?: boolean;
      readonly contractId?: string;
      readonly implementWeightKg?: number;
      readonly tyrePressureKpa?: number;
      readonly trafficLaneId?: string;
      readonly seedQuality?: number;
      readonly trafficOverride?: boolean;
      /** Original nursery batch retained for cancellation recovery. */
      readonly transplantBatchSnapshot?: TransplantBatchState;
      /** One-time nursery establishment effects for zone-scoped planting. */
      readonly transplantHealthFactor?: number;
      readonly transplantBonusPct?: number;
      /** Seeded frost-failure outcome resolved by the planting gate. */
      readonly frostStandFailed?: boolean;
      readonly failedStandRisk?: number;
      /** Seedbed multiplier actually applied at completion, for observability. */
      readonly seedbedFactorApplied?: number;
      /** Booking this planting fulfils; set by the enabling `plant_field` tool. */
      readonly bookingId?: string;
    }
  | {
      readonly kind: 'fertilize_soil';
      readonly productId: FertilizerProductId;
      readonly rateLbPerAcre: number;
      readonly prescriptionIds?: readonly string[];
      /** Foundation seam (03): split-N staging + spreader/incorporation. */
      readonly growthStageAtApplication?: GrowthStageAtApplication;
      readonly spreaderId?: string;
      readonly incorporationPlanned?: boolean;
      /**
       * Metered spreader uniformity (0.4..1) captured at booking; scales the
       * delivered rate so a worn spreader cannot settle the full plan.
       */
      readonly spreaderUniformityFactor?: number;
      /** Nitrogen timing inputs retained for completion settlement. */
      readonly nitrogenForm?: 'anhydrous' | 'urea' | 'uan' | 'manure';
      readonly nitrogenRetentionFactor?: number;
      readonly trafficOverride?: boolean;
    }
  | {
      readonly kind: 'harvest_crop';
      readonly cropId: string;
      /** Foundation seams (06/09): header + bounded combine settings. */
      readonly headerId?: string;
      /** Acknowledged wrong-header pass: prices the 18% field loss + dockage. */
      readonly headerMismatch?: boolean;
      /** Contractor combines bring their own machine; price settings loss too. */
      readonly contractorCombine?: boolean;
      readonly cylinderConcaveMm?: number;
      readonly fanRpm?: number;
      readonly groundSpeedKph?: number;
      readonly rotorSpeedRpm?: number;
      readonly sieveOpeningMm?: number;
      /** Forage use flag: prices an early cut with the forage premium/haircut. */
      readonly use?: 'grain' | 'forage';
      /** Foundation seam (06): rock-trap engagement; damage stays in crop protection. */
      readonly rockTrapEngaged?: boolean;
      /** Frost-harvest gate: explicit override + bounded quality risk. */
      readonly frostOverride?: boolean;
      readonly frostQualityRisk?: number;
      readonly trafficOverride?: boolean;
    }
  | {
      readonly kind: 'spray_field';
      readonly productId: string;
      readonly rateLPerAcre: number;
      /** Booking this application fulfils; set by the enabling `spray_field` tool. */
      readonly bookingId?: string;
      /** Foundation seam (04): setup, tank mixes, expired-stock override. */
      readonly nozzleId?: string;
      readonly pressurePsi?: number;
      readonly boomHeightM?: number;
      readonly tankMixIds?: readonly string[];
      readonly waterVolumeLPerAc?: number;
      readonly expiredStockOverride?: boolean;
      /**
       * Lot the booking actually drew expired stock from. Purpose: the
       * override is consent to one expired lot, not a blanket flag, so the
       * completion notice can name what was applied. Owner: the spray booking
       * gate; Sync: absent unless an expired lot was on the shelf.
       */
      readonly expiredStockLotId?: string;
      /** Sprayer hygiene: spraying across an unclean product changeover at risk. */
      readonly uncleanOverride?: boolean;
      /** T10 spray ticket (all optional): map/buffer/stop-rule/rate-card/read-back. */
      readonly mapRef?: string;
      readonly bufferM?: number;
      readonly stopRule?: SprayStopRule;
      readonly rateCardId?: string;
      readonly readBack?: SprayReadBack;
      readonly sprayerMachineId?: string;
      /**
       * Weighted unit value (cents/L) of the product lots on hand at booking.
       * Purpose: prices an over-application shortfall when completion has to
       * buy product the reservation did not cover. Owner: booking stamps it;
       * completion reads it only when no lot was actually consumed.
       */
      readonly sprayUnitValueCentsPerL?: number;
      /** Calibration-driven efficacy haircut stamped at completion. */
      readonly overapplyPct?: number;
      readonly overlapPct?: number;
      /**
       * Application efficacy 0..1 stamped at completion (`sprayCoverageEfficacy`).
       * Purpose: settlement and the disease-pressure model read the deposited
       * dose, so a weather-washed pass carries less control than a dry one.
       * Owner: crop-operations completion; Sync: absent on legacy orders means
       * a full pass.
       */
      readonly efficacyFactor?: number;
      readonly washoffFactor?: number;
      readonly trafficOverride?: boolean;
      /**
       * Phenological stage tag for the application (e.g. flowering / Feekes
       * 10.5.1). Read at harvest to tell a timed head fungicide from a
       * calendar spray; absent means no stage claim was booked.
       */
      readonly growthStageAtApplication?: string;
      /** Booking-time label policy persisted so activation re-checks the same mode. */
      readonly strict?: boolean;
      readonly labelPolicy?: 'standard' | 'strict';
      /** Idempotency marker: the zoned field settlement already ran for this order. */
      readonly spraySettled?: boolean;
    }
  | {
      readonly kind: 'irrigate_field';
      readonly mm: number;
      /** Foundation seam (05): peak-window weighting + uniformity. */
      readonly growthStage?: string;
      readonly uniformityPct?: number;
      readonly trafficOverride?: boolean;
    }
  | {
      readonly kind: 'till_soil';
      /** Catalog-bounded working depth in cm (0 < depthCm <= 20). */
      readonly depthCm: number;
      /** Catalog-bounded pass count (1 <= passes <= 3). */
      readonly passes: number;
      readonly trafficOverride?: boolean;
    }
  | {
      /** Deep-rip settings seam for tractor-mounted tillage implements. */
      readonly kind: 'deep_till';
      /** Validated shank reach in cm; only a deep pass reaches the compacted layer. */
      readonly workingDepthCm: number;
      /** Validated shank spacing in cm; tighter spacing raises draft and relief. */
      readonly shankSpacingCm: number;
      readonly passes: number;
      readonly trafficOverride?: boolean;
    }
  | {
      readonly kind: 'terminate_crop';
      readonly trafficOverride?: boolean;
      /**
       * Cover-biomass residue fate: `returned` (default) leaves the residue on
       * the surface; `removed` forfeits the nitrogen credit and weed-seedbank
       * suppression. Owner: engine cover termination.
       */
      readonly residueFate?: 'returned' | 'removed';
    }
  | {
      readonly kind: 'haul_grain';
      readonly lotId: string;
      readonly bushels: number;
      readonly dest: string;
      /** Truck trips for a multi-load haul; absent means one truckload. */
      readonly truckLoads?: number;
      /** Foundation seam (09/10): CDL exemption distance. */
      readonly cdlExemptMiles?: number;
      /**
       * Elevator queue wait quoted when the haul was booked (hours), and the
       * idle cost that wait prices. Purpose: the queue wait is a real time and
       * money cost — the booking charges it once at completion and keeps the
       * amount with the order so settlement cannot charge it twice.
       */
      readonly queueWaitHours?: number;
      readonly queueIdleCents?: number;
      readonly trafficOverride?: boolean;
    }
  | {
      readonly kind: 'lime_soil';
      readonly tonsPerAcre: number;
      /** Hopper loads required for the total prescribed application. */
      readonly hopperLoads?: number;
      /** Foundation seam (01): lime-capable spreader + incorporation flag. */
      readonly spreaderId?: string;
      readonly incorporationPlanned?: boolean;
      readonly trafficOverride?: boolean;
    }
  | {
      readonly kind: 'manure_soil';
      readonly speciesId: string;
      readonly head: number;
      readonly housing: 'confined' | 'range';
      readonly storageDays: number;
      readonly applicationMethod: ManureApplicationMethod;
      readonly groundFrozen?: boolean;
      readonly groundSaturated?: boolean;
      readonly snowCoverCm?: number;
      readonly distanceToWaterM?: number;
      readonly distanceToWellM?: number;
      readonly distanceToHouseM?: number;
      readonly hoursToIncorporation?: number;
      readonly workedFraction?: number;
    }
  | {
      readonly kind: 'repair_tile';
      readonly repairCostCents: number;
      /** Foundation seam (01/05/09): blowout repair tooling + parts. */
      readonly toolingId?: string;
      readonly partsStatus?: string;
      readonly trafficOverride?: boolean;
    }
  | {
      /**
       * Contractor tile-drainage installation. Purpose: the recorded hire
       * order must not read as a tillage pass to consumers filtering
       * `operation === 'till'` without checking the effect seam.
       */
      readonly kind: 'tile_install';
      /** Booking that commissioned the install, when settled from one. */
      readonly bookingId?: string;
      /** Locked price paid per acre, carried for the asset basis. */
      readonly ratePerAcreCents?: number;
    }
  | {
      readonly kind: 'winterise_irrigation';
      readonly trafficOverride?: boolean;
    }
  | {
      readonly kind: 'forage_field';
      readonly operation: 'mow_forage' | 'rake_forage' | 'bale_forage';
      readonly cropId: string;
      readonly storageId?: string;
      readonly trafficOverride?: boolean;
    }
  | {
      readonly kind: 'verify_field';
      readonly checkKind: VerifyCheckKind;
      readonly trafficOverride?: boolean;
    }
  | {
      readonly kind: 'construct_structure';
      readonly structureId: string;
      readonly conditionGain?: number;
      /**
       * Catalog id of the attachment this job was scoped to at booking.
       * Purpose: keeps catalog-distinct skid-loader attachments from being
       * work-interchangeable at activation. Owner: work-order domain; stamped
       * from the start_work_order args by the construct path. Sync: must match
       * an equipment catalog id and is enforced by `machineCapabilityVerdict`.
       */
      readonly requiredAttachmentId?: string;
      /**
       * Catalog `kind` required of the construct implement (e.g. `loader`).
       * Purpose: permits any attachment of the published kind when no single
       * id was requested. Owner: work-order domain; stamped at booking. Sync:
       * compared against the bound machine/attachment catalog row at dispatch.
       */
      readonly attachmentKind?: string;
      /** Loader construct sub-task priced against the bound attachment. */
      readonly subTask?: 'grade' | 'dig' | 'lift' | 'carry';
      /**
       * Loader attachment the job was booked against. Purpose: the binding
       * suitability/overload gate reads the attachment the caller scoped the
       * job to, never a fleet-wide capability. Owner: work-order domain;
       * stamped from `start_work_order` args by the construct path. Sync:
       * matches a catalog equipment id.
       */
      readonly attachmentId?: string;
      readonly trafficOverride?: boolean;
    }
  | {
      /**
       * Repair job bound to one registered infrastructure asset. Purpose: the
       * construct completion must restore the asset it names, and the asset id
       * is the claim key the tool surface validates against. Owner: work-order
       * domain; stamped from `start_work_order` args by the construct path.
       */
      readonly kind: 'construct_infrastructure';
      readonly assetId: string;
      readonly conditionGain?: number;
      readonly trafficOverride?: boolean;
    }
  | {
      readonly kind: 'herd_work';
      readonly herdId: string;
      readonly sessionId: string;
      readonly herdWorkKind: string;
      readonly trafficOverride?: boolean;
    };

/** Validation lists for foundation effect-data seams (chunks own the checks). */
export const FOUNDATION_EFFECT_WHITELISTS = {
  growthStages: ['pre_plant', 'side_dress', 'top_dress'] as const,
  verifyChecks: [
    'dig_check',
    'coverage_check',
    'loss_check',
    'stand_count',
    'spray_card',
    'feed_audit',
    'bin_probe',
    'calibration_check',
  ] as const,
  qualityGrades: ['standard', 'feed', 'malt', 'food'] as const,
  maxTankMixIds: 4,
  maxInstructionTextLength: 500,
} as const;

/** One zone slice of a multi-zone work order (work-order coverage owner, realism-only). */
export interface WorkOrderZone {
  readonly id: string;
  readonly acres: number;
}

/** One covered run rectangle on the abstract coverage grid (work-order coverage owner). */
export interface CoverageRun {
  readonly r0: number;
  readonly r1: number;
  readonly c0: number;
  readonly c1: number;
}

/** Which cap replaced the fine cell mask on the last advance. */
export type CoverageMaskDetail =
  | 'full'
  | 'run-cap'
  | 'cell-cap'
  | 'unsupported-resolution'
  | 'unavailable';

// @lat: [[spatial-internals#Spatial internals#Coverage masks]]
/** Acres-accurate coverage truth for a zoned order (work-order coverage owner). */
export interface WorkOrderCoverage {
  readonly cellM: number;
  readonly doneRuns: readonly CoverageRun[];
  readonly doneAcres: number;
  readonly dirtyChunks?: readonly number[];
  readonly polygon?: FieldPolygon;
  /**
   * Why the fine cell mask was or was not published. Purpose: the observation
   * and UI name the cap instead of guessing it from the run shape. Owner:
   * `advanceWorkOrder`; absent on orders persisted before this field existed.
   */
  readonly maskDetail?: CoverageMaskDetail;
}

export interface CoverageGeometryHint {
  readonly widthM: number;
  readonly lengthM: number;
}

export interface AdvanceCoverageOptions {
  readonly polygonCoverageMaskingEnabled?: boolean;
  readonly coverageGeometryFromFieldEnabled?: boolean;
  readonly geometry?: CoverageGeometryHint;
}

/** Structured work order state exchanged between work orders callers. */
export interface WorkOrderState {
  readonly id: string;
  readonly operation: WorkOrderOperation;
  readonly fieldId: string;
  readonly acres: number;
  readonly enterpriseId?: string;
  readonly domain?: WorkOrderDomain;
  /** Conservation practice this order evidences (e.g. EQIP `cover_crop`). */
  readonly practice?: string;
  /** REALISM (work-order coverage): single-zone scope; absent in `standard`. */
  readonly zoneId?: string;
  /** REALISM (work-order coverage): single-zone acres; absent in `standard`. */
  readonly zoneAcres?: number;
  /** REALISM (work-order coverage): ordered zone plan; absent in `standard`/legacy orders. */
  readonly zones?: readonly WorkOrderZone[];
  /** REALISM (work-order coverage): coverage truth; absent in `standard`/legacy orders. */
  readonly coverage?: WorkOrderCoverage;
  readonly persistCoverageDirtyChunks?: boolean;
  /** REALISM (work-order coverage): per-zone 0..100; absent in `standard`/legacy orders. */
  readonly zoneProgress?: Readonly<Record<string, number>>;
  /** REALISM (work-order coverage): idempotent per-zone commit bits; absent until first zone commit. */
  readonly committedZones?: readonly string[];
  readonly machineId: string | null;
  /**
   * Machine binding retained at completion. Purpose: the machinery tick must
   * still see the final progress tick's machine after `completeWorkOrder`
   * releases `machineId`, so wear/fuel/breakdown/calibration settle once.
   * Owner: the work-order domain; cleared by releasing the binding, never by
   * callers. Sync: only the completing transition writes it.
   */
  readonly lastMachineId?: string | null;
  /**
   * Operator binding retained at completion, so behind-the-machine
   * verification can grade the worker who actually did the work after
   * `completeWorkOrder` releases `operatorId`. Written only by the completing
   * transition.
   */
  readonly lastOperatorId?: string | null;
  /**
   * Tractor/payloader power unit behind a mounted implement, stamped at
   * activation so the power unit stays the fuel-paying machine and the tick
   * charges one diesel burn.
   */
  readonly powerUnitId?: string;
  readonly operatorId: string | null;
  /** Foundation seam (10): instruction wording + audit link, traceable without parsing. */
  readonly instructionText?: string;
  readonly instructionAuditId?: string;
  /** Foundation seam (09): bound attachment/header at activation time. */
  readonly configuredAttachmentId?: string;
  readonly configuredHeaderId?: string;
  /** Foundation seam (04): REI acknowledgement for entry inside the REI window. */
  readonly reiAcknowledgedBy?: string;
  /** State-derived PPE readiness of the bound operator at activation. */
  readonly ppeReady?: boolean;
  readonly priority: number;
  readonly createdTick: number;
  /** Crop-year day the order is due; absent when undated. */
  readonly dueDay: number | null;
  /**
   * Crop year the due day belongs to. The Night pass anchors this the first
   * time a dated order becomes overdue, so an absolute-day comparison keeps
   * working after the year boundary instead of resetting to day 1.
   */
  readonly dueYearIndex?: number | null;
  readonly status: WorkOrderStatus;
  readonly progressPct: number;
  readonly totalDistanceKm: number;
  readonly remainingDistanceKm: number;
  /**
   * Switch time charged by `configure_machine` to a live order. Purpose: keep
   * attach/header swaps off productive field hours. Owner: the work-order
   * domain; the scheduler debits it once as lateness. Sync: bounded by
   * `MAX_SWITCH_HOURS_PENDING` and cleared as it is consumed.
   */
  readonly switchHoursPending?: number;
  readonly areaRateAcH: number;
  readonly startedTick: number | null;
  readonly lastProgressTick: number | null;
  readonly lastProgressHours?: number;
  readonly pausedReason: string | null;
  readonly pausedDay: number | null;
  /** Crop year the pause began; always set alongside pausedDay. */
  readonly pausedYearIndex: number | null;
  /**
   * Overdue bumps consumed by the Night pass (absent means none). Caps the
   * per-night +1 overdue promotion at `OVERDUE_BUMP_CAP` so an order that
   * never dispatches stops growing in priority instead of dominating the
   * queue forever. Reset is unnecessary: the budget is lifetime per order.
   */
  readonly overdueBumps?: number;
  /** Published resume gates; absent when the order carries none. */
  readonly resumeConditions?: ResumeConditions;
  /** Set once the machine hold expired and the binding was released. */
  readonly stale?: boolean;
  readonly effectData?: WorkOrderEffectData;
  /** Operator forced work on an untrafficable field; extra fuel/wear is posted. */
  readonly trafficOverride?: boolean;
  /**
   * Terminal bookkeeping for a completed order whose crop settlement failed.
   * A completed order stays terminal; no illegal `complete -> failed` retry.
   */
  readonly settlementFailedReason?: string;
}

/** Structured create work order input exchanged between work orders callers. */
export interface CreateWorkOrderInput {
  readonly id: string;
  readonly operation: WorkOrderOperation;
  readonly fieldId: string;
  readonly acres: number;
  readonly plan: OperationPlan;
  readonly enterpriseId?: string;
  readonly domain?: WorkOrderDomain;
  readonly practice?: string;
  readonly priority?: number;
  readonly dueDay?: number | null;
  readonly dueYearIndex?: number | null;
  readonly createdTick: number;
  readonly machineId?: string | null;
  readonly operatorId?: string | null;
  readonly effectData?: WorkOrderEffectData;
  readonly trafficOverride?: boolean;
  /** REALISM (work-order coverage): single-zone scope. */
  readonly zoneId?: string;
  readonly zoneAcres?: number;
  /** REALISM (work-order coverage): ordered multi-zone plan (ids + acres). */
  readonly zones?: readonly WorkOrderZone[];
  /** REALISM (work-order coverage): coverage cell size in metres (default 10). */
  readonly cellM?: number;
  /**
   * REALISM (work-order coverage): optional field-shape polygon that clips the
   * progress mask. Supplying a complex polygon exposes the RLE run cap.
   */
  readonly coveragePolygon?: FieldPolygon;
  readonly persistCoverageDirtyChunks?: boolean;
}

const ALLOWED: Readonly<Record<WorkOrderStatus, readonly WorkOrderStatus[]>> = {
  proposed: ['reserved', 'queued', 'cancelled'],
  reserved: ['active', 'queued', 'cancelled'],
  queued: ['reserved', 'active', 'cancelled'],
  active: [
    'queued',
    'paused_weather',
    'paused_operator',
    'paused_zone_blocked',
    'complete',
    'cancelled',
    'failed',
  ],
  paused_weather: ['active', 'cancelled', 'failed'],
  paused_operator: ['active', 'cancelled', 'failed'],
  paused_zone_blocked: ['active', 'cancelled', 'failed'],
  complete: [],
  cancelled: [],
  failed: [],
};

/**
 * Legal next statuses for an order in `status`, derived from the single
 * `ALLOWED` transition table. Returned as a fresh array so callers cannot
 * mutate the shared table.
 */
export function allowedWorkOrderTransitions(
  status: WorkOrderStatus,
): readonly WorkOrderStatus[] {
  return [...ALLOWED[status]];
}

/** Authoritative terminal status set shared by observation, phase cleanup and helpers. */
export const TERMINAL_WORK_ORDER_STATUSES: ReadonlySet<WorkOrderStatus> =
  new Set(['complete', 'cancelled', 'failed']);

/** True when an order has reached a terminal status and can never transition again. */
export function isTerminalWorkOrderStatus(status: WorkOrderStatus): boolean {
  return TERMINAL_WORK_ORDER_STATUSES.has(status);
}

// @lat: [[weather#Weather and climate#Field weather#Per-field weather and soil settlement#Tile drainage, soil water, and pollination]]
/** Creates a proposed work order with the dispatch geometry frozen. */
export function createWorkOrder(input: CreateWorkOrderInput): WorkOrderState {
  if (input.acres <= 0) {
    throw new RangeError('work order acres must be positive');
  }
  if (!Number.isSafeInteger(input.createdTick) || input.createdTick < 0) {
    throw new RangeError('work order creation tick must be non-negative');
  }
  if (
    input.dueDay !== undefined &&
    input.dueDay !== null &&
    (!Number.isSafeInteger(input.dueDay) || input.dueDay < 1)
  ) {
    throw new RangeError('work order due day must be a positive day or null');
  }
  if (
    input.domain !== undefined &&
    !(WORK_ORDER_DOMAINS as readonly string[]).includes(input.domain)
  ) {
    throw new RangeError(`unknown work order domain: ${String(input.domain)}`);
  }
  if (input.enterpriseId !== undefined && input.enterpriseId.length === 0) {
    throw new RangeError('work order enterprise id must be non-empty');
  }
  const zones = normaliseZoneInput(input);
  const zoneProgress =
    zones === undefined
      ? undefined
      : Object.fromEntries(zones.map((zone) => [zone.id, 0]));
  const firstZone: WorkOrderZone | undefined =
    zones !== undefined && zones.length === 1 ? zones[0] : undefined;
  const resolvedZoneId: string | undefined = input.zoneId ?? firstZone?.id;
  const resolvedZoneAcres: number | undefined =
    input.zoneAcres ?? firstZone?.acres;
  return {
    id: input.id,
    operation: input.operation,
    fieldId: input.fieldId,
    acres: input.acres,
    enterpriseId: input.enterpriseId ?? input.domain ?? 'crop',
    domain: input.domain ?? 'crop',
    ...(input.practice === undefined || input.practice === ''
      ? {}
      : { practice: input.practice }),
    ...(zones === undefined ? {} : { zones }),
    ...(resolvedZoneId === undefined ? {} : { zoneId: resolvedZoneId }),
    ...(resolvedZoneAcres === undefined
      ? {}
      : { zoneAcres: resolvedZoneAcres }),
    ...(zones === undefined
      ? {}
      : {
          coverage: {
            cellM: input.cellM ?? 10,
            doneRuns: [],
            doneAcres: 0,
            ...(input.coveragePolygon === undefined
              ? {}
              : { polygon: input.coveragePolygon }),
          },
        }),
    ...(zoneProgress === undefined ? {} : { zoneProgress }),
    ...(input.persistCoverageDirtyChunks === true
      ? { persistCoverageDirtyChunks: true as const }
      : {}),
    machineId: input.machineId ?? null,
    operatorId: input.operatorId ?? null,
    priority: input.priority ?? 0,
    dueDay: input.dueDay ?? null,
    ...(input.dueYearIndex === undefined
      ? {}
      : { dueYearIndex: input.dueYearIndex }),
    createdTick: input.createdTick,
    status: 'proposed',
    progressPct: 0,
    totalDistanceKm: input.plan.distanceKm,
    remainingDistanceKm: input.plan.distanceKm,
    areaRateAcH: input.plan.areaRateAcH,
    startedTick: null,
    lastProgressTick: null,
    lastProgressHours: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    ...(input.effectData === undefined ? {} : { effectData: input.effectData }),
    ...(input.trafficOverride === true ||
    input.effectData?.trafficOverride === true
      ? { trafficOverride: true as const }
      : {}),
    ...(Number.isFinite(input.actualLoadT) && (input.actualLoadT as number) >= 0
      ? { actualLoadT: Math.min(1_000, input.actualLoadT as number) }
      : {}),
  };
}

/**
 * Normalises zone create input (work-order coverage, realism-only).
 *
 * Legacy orders omit every zone key and keep byte-identical behaviour.
 * A single `zoneId` becomes a one-entry `zones` plan; an explicit `zones`
 * list is validated (positive acres, sum <= order acres) and frozen in order.
 */
function normaliseZoneInput(
  input: CreateWorkOrderInput,
): WorkOrderZone[] | undefined {
  if (input.zones !== undefined) {
    if (input.zones.length === 0) {
      throw new RangeError('work order zones must be non-empty when supplied');
    }
    const seen = new Set<string>();
    let total = 0;
    for (const zone of input.zones) {
      if (zone.id.length === 0) {
        throw new RangeError('work order zone ids must be non-empty');
      }
      if (seen.has(zone.id)) {
        throw new RangeError(`duplicate work order zone: ${zone.id}`);
      }
      seen.add(zone.id);
      if (!Number.isFinite(zone.acres) || zone.acres <= 0) {
        throw new RangeError('work order zone acres must be positive');
      }
      total += zone.acres;
    }
    if (total - input.acres > 1e-9) {
      throw new RangeError('work order zone acres must not exceed order acres');
    }
    return input.zones.map((zone) => ({ id: zone.id, acres: zone.acres }));
  }
  if (input.zoneId !== undefined) {
    if (input.zoneId.length === 0) {
      throw new RangeError('work order zoneId must be non-empty');
    }
    const acres = input.zoneAcres ?? input.acres;
    if (!Number.isFinite(acres) || acres <= 0 || acres - input.acres > 1e-9) {
      throw new RangeError(
        'work order zone acres must be positive and <= order acres',
      );
    }
    return [{ id: input.zoneId, acres }];
  }
  return undefined;
}

/** Binds a machine and operator and moves a proposed order to reserved. */
export function reserveWorkOrder(
  order: WorkOrderState,
  machineId: string,
  operatorId: string,
): WorkOrderState {
  assertTransition(order, 'reserved');
  return {
    ...order,
    machineId,
    operatorId,
    status: 'reserved',
  };
}

// @lat: [[scheduler#Work scheduling#Activation parity]]
export interface ActivationCapabilityVerdict {
  readonly ok: boolean;
  readonly code: string;
}

export interface ActivateWorkOrderOptions {
  readonly capabilityVerdict?: ActivationCapabilityVerdict | undefined;
}

/** Starts a reserved or resumed order. */
export function activateWorkOrder(
  order: WorkOrderState,
  tick: number,
  options?: ActivateWorkOrderOptions,
): WorkOrderState {
  assertTransition(order, 'active');
  if (order.machineId === null || order.operatorId === null) {
    throw new FarmBenchError(
      'VALIDATION_ERROR',
      'active work order requires a machine and operator',
    );
  }
  const verdict = options?.capabilityVerdict;
  if (verdict !== undefined && !verdict.ok) {
    throw new FarmBenchError(
      'VALIDATION_ERROR',
      `active work order failed capability gate: ${verdict.code}`,
    );
  }
  return {
    ...order,
    status: 'active',
    startedTick: order.startedTick ?? tick,
    lastProgressTick: tick,
    lastProgressHours: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
  };
}

/** Starts a manual, machine-less order with an operator only. */
export function activateManualWorkOrder(
  order: WorkOrderState,
  operatorId: string,
  tick: number,
): WorkOrderState {
  assertTransition(order, 'active');
  return {
    ...order,
    status: 'active',
    operatorId,
    startedTick: order.startedTick ?? tick,
    lastProgressTick: tick,
    lastProgressHours: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
  };
}

/**
 * The one release transition.
 */
function withReleasedBindings(
  order: WorkOrderState,
  patch: Partial<WorkOrderState> & { readonly status: WorkOrderStatus },
): WorkOrderState {
  return { ...order, ...patch, machineId: null, operatorId: null };
}

/** Places an accepted order in the deterministic queue. */
export function queueWorkOrder(
  order: WorkOrderState,
  reason: string,
): WorkOrderState {
  assertTransition(order, 'queued');
  const releasing = order.status === 'active' || order.status === 'reserved';
  if (releasing) {
    return withReleasedBindings(order, {
      status: 'queued',
      pausedReason: reason,
    });
  }
  return {
    ...order,
    status: 'queued',
    machineId: null,
    pausedReason: reason,
  };
}

/**
 * Pauses an active order; weather and zone-blocked pauses release the
 * operator but keep the machine and all done coverage. Operator pauses keep
 * both bindings.
 */
export function pauseWorkOrder(
  order: WorkOrderState,
  kind: 'weather' | 'operator' | 'zone_blocked',
  reason: string,
  day: number,
  yearIndex: number,
): WorkOrderState {
  const status =
    kind === 'weather'
      ? 'paused_weather'
      : kind === 'zone_blocked'
        ? 'paused_zone_blocked'
        : 'paused_operator';
  assertTransition(order, status);
  return {
    ...order,
    status,
    operatorId:
      kind === 'weather' || kind === 'zone_blocked' ? null : order.operatorId,
    pausedReason: reason,
    pausedDay: day,
    pausedYearIndex: yearIndex,
  };
}

/** Resumes a paused order with the assigned operator. */
export function resumeWorkOrder(
  order: WorkOrderState,
  operatorId: string,
  tick: number,
): WorkOrderState {
  if (
    order.status !== 'paused_weather' &&
    order.status !== 'paused_operator' &&
    order.status !== 'paused_zone_blocked'
  ) {
    throw new FarmBenchError(
      'VALIDATION_ERROR',
      `cannot resume a ${order.status} work order`,
    );
  }
  if (order.machineId === null) {
    throw new TypeError('cannot resume a work order without a machine');
  }
  return {
    ...order,
    status: 'active',
    operatorId,
    lastProgressTick: tick,
    lastProgressHours: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
  };
}

/** Cancels an order and releases both bindings. */
export function cancelWorkOrder(
  order: WorkOrderState,
  reason: string,
): WorkOrderState {
  assertTransition(order, 'cancelled');
  return withReleasedBindings(order, {
    status: 'cancelled',
    pausedReason: reason,
  });
}

/** Marks an order failed and releases both bindings. */
export function failWorkOrder(
  order: WorkOrderState,
  reason: string,
): WorkOrderState {
  assertTransition(order, 'failed');
  return withReleasedBindings(order, {
    status: 'failed',
    pausedReason: reason,
  });
}

/** Acres → square metres (exact per international acre). */
const ACRES_TO_SQM = 4046.8564224;

// @lat: [[scheduler#Work scheduling#Coverage and zones]]
/**
 * Cell-mask caps: above either cap `advanceWorkOrder` falls back to the legacy
 * permille-band runs with a logged note. Progress math stays acres-exact either way.
 */
export const WORK_ORDER_MASK_CELL_CAP = 100_000;
// @lat: [[scheduler#Work scheduling#Coverage encoding and zone commits]]
/** Shared work order mask run cap constant used across work orders calculations. */
export const WORK_ORDER_MASK_RUN_CAP = 512;
/**
 * Square-root reference derived from `WORK_ORDER_MASK_CELL_CAP` for the legacy
 * permille-band column scale (bands use ≤100). Run validation applies the cell
 * cap directly, so stored runs with wider column coordinates remain valid.
 */
export const MAX_COVERAGE_COLS = Math.floor(
  Math.sqrt(WORK_ORDER_MASK_CELL_CAP),
);
/** Stable fallback note (asserted by tests via the advanceWorkOrder note callback). */
export const WORK_ORDER_MASK_FALLBACK_NOTE =
  '[work-orders] mask cap exceeded; falling back to permille bands';
/**
 * Mask/acres quantization note. This is a pure sanity check on the synthetic
 * mask rasterization (the mask area tracks acres within grid rounding); it is
 * never a cap fallback and must not reuse `WORK_ORDER_MASK_FALLBACK_NOTE`.
 */
export const WORK_ORDER_MASK_QUANTIZATION_NOTE =
  '[work-orders] coverage mask quantization drifted from worked acres';

/** Emits the §C fallback note through the caller-supplied sink.
 *
 * Engine code stays free of global I/O; callers decide whether to warn, log,
 * or collect the note as telemetry evidence.
 */
function noteMaskFallback(
  orderId: string,
  reason: string,
  onNote: ((message: string) => void) | undefined,
): void {
  onNote?.(`${WORK_ORDER_MASK_FALLBACK_NOTE}: ${orderId} (${reason})`);
}

function noteMaskQuantization(
  orderId: string,
  reason: string,
  onNote: ((message: string) => void) | undefined,
): void {
  onNote?.(`${WORK_ORDER_MASK_QUANTIZATION_NOTE}: ${orderId} (${reason})`);
}

/** Maximum permille band column count in a fallback run list. */
function maxPermilleBand(runs: readonly CoverageRun[]): number {
  let max = 0;
  for (const run of runs) {
    if (run.c1 > max) max = run.c1;
  }
  return max;
}

/**
 * Deterministic per-order grid for mask rasterization: square-field synthesis from
 * `order.acres` keeps `advanceWorkOrder` pure, and `null` means use the permille
 * fast path.
 */
export function coverageGridForOrder(
  order: Pick<WorkOrderState, 'fieldId' | 'acres' | 'coverage'>,
): GridRef | null;
export function coverageGridForOrder(
  order: Pick<WorkOrderState, 'fieldId' | 'acres' | 'coverage'>,
  geometry: { readonly widthM: number; readonly lengthM: number },
): GridRef | null;
export function coverageGridForOrder(
  order: Pick<WorkOrderState, 'fieldId' | 'acres' | 'coverage'>,
  widthM: number,
  lengthM: number,
): GridRef | null;
export function coverageGridForOrder(
  order: Pick<WorkOrderState, 'fieldId' | 'acres' | 'coverage'>,
  geometryOrWidthM?:
    | { readonly widthM: number; readonly lengthM: number }
    | number,
  lengthMArg?: number,
): GridRef | null {
  const cellM = order.coverage?.cellM ?? 10;
  if (cellM !== 1 && cellM !== 5 && cellM !== 10) return null;
  if (!Number.isFinite(order.acres) || order.acres <= 0) return null;
  const areaSqM = order.acres * ACRES_TO_SQM;
  if (!Number.isFinite(areaSqM) || areaSqM <= 0) return null;
  let widthM: number;
  let lengthM: number;
  if (geometryOrWidthM === undefined) {
    const sideM = Math.sqrt(areaSqM);
    if (!Number.isFinite(sideM) || sideM <= 0) return null;
    widthM = sideM;
    lengthM = sideM;
  } else if (typeof geometryOrWidthM === 'number') {
    widthM = geometryOrWidthM;
    lengthM = lengthMArg ?? Number.NaN;
  } else {
    widthM = geometryOrWidthM.widthM;
    lengthM = geometryOrWidthM.lengthM;
  }
  if (
    !Number.isFinite(widthM) ||
    widthM <= 0 ||
    !Number.isFinite(lengthM) ||
    lengthM <= 0
  )
    return null;
  const grid = createGridRef(order.fieldId, widthM, lengthM, cellM);
  if (grid.cells > WORK_ORDER_MASK_CELL_CAP) return null;
  return grid;
}

/**
 * Scales the real field width/length to an order-sized geometry hint so a
 * partial-acreage order keeps the field's aspect ratio while its mask area
 * still matches `orderAcres` within grid rounding.
 */
export function coverageGeometryForOrder(
  field: {
    readonly widthM: number;
    readonly lengthM: number;
    readonly acres: number;
  },
  orderAcres: number,
): { readonly widthM: number; readonly lengthM: number } | undefined {
  if (
    !Number.isFinite(field.widthM) ||
    field.widthM <= 0 ||
    !Number.isFinite(field.lengthM) ||
    field.lengthM <= 0 ||
    !Number.isFinite(field.acres) ||
    field.acres <= 0 ||
    !Number.isFinite(orderAcres) ||
    orderAcres <= 0
  ) {
    return undefined;
  }
  const scale = Math.min(1, Math.sqrt(orderAcres / field.acres));
  if (!Number.isFinite(scale) || scale <= 0) return undefined;
  return {
    widthM: field.widthM * scale,
    lengthM: field.lengthM * scale,
  };
}

/**
 * Finest published coverage resolution (1/5/10 m) at or above `preferred`
 * whose synthesized mask fits under `WORK_ORDER_MASK_CELL_CAP`.
 *
 * Work-order coverage follows the field's grid truth (1 m in `realism_v1`)
 * when the order's cell mask fits the cap, coarsening only as far as needed
 * so a mask renders as true runs instead of permille bands.
 */
export function defaultCoverageCellM(
  acres: number,
  preferred: 1 | 5 | 10 = 1,
): 1 | 5 | 10 {
  if (!Number.isFinite(acres) || acres <= 0) return preferred;
  const areaSqM = acres * ACRES_TO_SQM;
  const candidates: readonly (1 | 5 | 10)[] =
    preferred === 1 ? [1, 5, 10] : preferred === 5 ? [5, 10] : [10];
  for (const cellM of candidates) {
    const side = Math.ceil(Math.sqrt(areaSqM) / cellM);
    if (side * side <= WORK_ORDER_MASK_CELL_CAP) return cellM;
  }
  return candidates[candidates.length - 1] ?? 10;
}

/**
 * Column slices per zone (physics strip model: zones split width,
 * share length). Boundaries round deterministically; any headland
 * remainder (`sum(zones) < orderAcres`) leaves trailing columns unworked.
 */
export function coverageColumnSlices(
  grid: GridRef,
  zones: readonly WorkOrderZone[],
  orderAcres: number,
): Array<{ readonly c0: number; readonly c1: number }> {
  if (!(orderAcres > 0)) {
    return zones.map(() => ({ c0: 0, c1: 0 }));
  }
  const slices: Array<{ readonly c0: number; readonly c1: number }> = [];
  let acc = 0;
  let c0 = 0;
  for (const zone of zones) {
    acc += zone.acres;
    const endFrac = Math.min(1, acc / orderAcres);
    // Each slice starts where the previous one ended so adjacent zones can
    // never share a column (floor-start versus round-end used to overlap).
    const c1 = Math.min(
      grid.cols,
      Math.max(c0, Math.round(endFrac * grid.cols)),
    );
    slices.push({ c0, c1 });
    c0 = c1;
  }
  return slices;
}

/**
 * Rasterizes total zone progress into a worked mask via `coverage.ts`.
 * One `cellM`-wide pass per column up to that zone's `progressM`
 * (south-to-north), so `rasterizePasses` marks exactly the worked prefix.
 * Committed cells are never double-counted: the mask is a deterministic
 * function of total progress, recomputed (not appended) each advance.
 */
export function rasterizeOrderCoverage(
  grid: GridRef,
  zones: readonly WorkOrderZone[],
  zoneProgress: Readonly<Record<string, number>>,
  orderAcres: number,
): { readonly mask: Float32Array; readonly dirty: DirtyChunks } {
  const mask = new Float32Array(grid.cells);
  const dirty = new DirtyChunks(grid.chunks);
  const slices = coverageColumnSlices(grid, zones, orderAcres);
  zones.forEach((zone, index) => {
    const slice = slices[index];
    if (slice === undefined || slice.c1 <= slice.c0) return;
    const pct = Math.max(0, Math.min(100, zoneProgress[zone.id] ?? 0));
    if (!(pct > 0)) return;
    const progressM = (pct / 100) * grid.heightM;
    if (!(progressM > 0)) return;
    for (let col = slice.c0; col < slice.c1; col += 1) {
      rasterizePasses(
        grid,
        [
          {
            startM: col * grid.cellM,
            widthM: grid.cellM,
            progressM: 0,
            lengthM: progressM,
          },
        ],
        mask,
        dirty,
        true,
      );
    }
  });
  return { mask, dirty };
}

function zoneStepPolygon(
  grid: GridRef,
  zones: readonly WorkOrderZone[],
  zoneProgress: Readonly<Record<string, number>>,
  orderAcres: number,
): FieldPolygon {
  const slices = coverageColumnSlices(grid, zones, orderAcres);
  const tops = new Array<number>(grid.cols).fill(0);
  zones.forEach((zone, index) => {
    const slice = slices[index];
    if (slice === undefined || slice.c1 <= slice.c0) return;
    const pct = Math.max(0, Math.min(100, zoneProgress[zone.id] ?? 0));
    if (!(pct > 0)) return;
    const progressM = (pct / 100) * grid.heightM;
    const topM = Math.min(
      grid.heightM,
      Math.ceil(progressM / grid.cellM - 1e-9) * grid.cellM,
    );
    for (let col = slice.c0; col < slice.c1 && col < grid.cols; col += 1) {
      tops[col] = topM;
    }
  });
  const points: FieldPolygonPoint[] = [
    { xM: 0, yM: 0 },
    { xM: Math.min(grid.widthM, grid.cols * grid.cellM), yM: 0 },
  ];
  let right = grid.cols;
  while (right > 0) {
    const top = tops[right - 1] ?? 0;
    let left = right - 1;
    while (left > 0 && (tops[left - 1] ?? 0) === top) left -= 1;
    points.push({ xM: Math.min(grid.widthM, right * grid.cellM), yM: top });
    points.push({ xM: left * grid.cellM, yM: top });
    right = left;
  }
  return { points };
}

/** Encodes a worked mask into merged row runs (`r1/c1` exclusive). */
export function encodeMaskRuns(
  grid: GridRef,
  mask: Float32Array,
): CoverageRun[] {
  const runs: CoverageRun[] = [];
  for (let row = 0; row < grid.rows; row += 1) {
    let col = 0;
    while (col < grid.cols) {
      while (col < grid.cols && mask[row * grid.cols + col] !== 1) col += 1;
      if (col >= grid.cols) break;
      const start = col;
      while (col < grid.cols && mask[row * grid.cols + col] === 1) col += 1;
      runs.push({ r0: row, r1: row + 1, c0: start, c1: col });
    }
  }
  // Merge vertically adjacent rows with identical column spans.
  const merged: CoverageRun[] = [];
  for (const run of runs) {
    const prev = merged[merged.length - 1];
    if (
      prev !== undefined &&
      prev.r1 === run.r0 &&
      prev.c0 === run.c0 &&
      prev.c1 === run.c1
    ) {
      merged[merged.length - 1] = { ...prev, r1: run.r1 };
    } else {
      merged.push(run);
    }
  }
  return merged;
}

/** Legacy permille-band runs (fast path for `gridEnabled:false` / over-cap). */
export function permilleBandsForProgress(
  zones: readonly WorkOrderZone[],
  zoneProgress: Readonly<Record<string, number>>,
): CoverageRun[] {
  return zones
    .map((zone, index) => ({
      r0: index,
      r1: index + 1,
      c0: 0,
      c1: Math.round(zoneProgress[zone.id] ?? 0),
    }))
    .filter((run) => run.c1 > 0);
}

/**
 * Advances an active order by field hours and completes it at 100%. Legacy orders
 * keep the acres math bit-identically; zoned orders build true cell coverage, and
 * done coverage survives pause/resume so resume stays idempotent.
 */
export function advanceWorkOrder(
  order: WorkOrderState,
  hours: number,
  tick: number,
  onNote?: (message: string) => void,
  coverageDirtyChunks?:
    | boolean
    | {
        readonly persistDirtyChunks?: boolean;
        readonly persistCoverageDirtyChunks?: boolean;
      },
  coverageOptions?: AdvanceCoverageOptions,
): WorkOrderState {
  if (order.status !== 'active') {
    throw new FarmBenchError(
      'VALIDATION_ERROR',
      `cannot advance a ${order.status} work order`,
    );
  }
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError('work order hours must be non-negative');
  }
  if (order.zones === undefined || order.coverage === undefined) {
    const workedAcres = Math.min(
      order.acres * (1 - order.progressPct / 100),
      hours * order.areaRateAcH,
    );
    const progressPct = Math.min(
      100,
      order.progressPct + (workedAcres / order.acres) * 100,
    );
    const remainingDistanceKm = order.totalDistanceKm * (1 - progressPct / 100);
    const next: WorkOrderState = {
      ...order,
      progressPct,
      remainingDistanceKm,
      lastProgressTick: tick,
      lastProgressHours: hours,
    };
    return isOrderCoverageComplete(next) ? completeWorkOrder(next) : next;
  }
  let remainingAcres = hours * order.areaRateAcH;
  if (!(remainingAcres > 0)) {
    assertCoverageInvariants(order);
    return { ...order, lastProgressTick: tick, lastProgressHours: hours };
  }
  const zones = order.zones;
  const zoneProgress: Record<string, number> = {
    ...(order.zoneProgress ?? {}),
  };
  for (const zone of zones) {
    zoneProgress[zone.id] ??= 0;
  }
  let doneAcres = order.coverage.doneAcres;
  const orderRemaining = Math.max(0, order.acres - doneAcres);
  remainingAcres = Math.min(remainingAcres, orderRemaining);
  for (const zone of zones) {
    if (remainingAcres <= 0) break;
    const done = (zoneProgress[zone.id] ?? 0) / 100;
    const zoneRemaining = Math.max(0, zone.acres * (1 - done));
    if (zoneRemaining <= 0) continue;
    const fill = Math.min(zoneRemaining, remainingAcres);
    remainingAcres -= fill;
    doneAcres += fill;
    zoneProgress[zone.id] = Math.min(
      100,
      (zoneProgress[zone.id] ?? 0) + (fill / zone.acres) * 100,
    );
  }
  // Snap float residue at the boundary so a fully-worked order completes
  // exactly like the legacy path (1-zone ≡ legacy). A zone plan may cover less
  // than the order acres (trailing headland columns are not workable), so the
  // order is also complete once every zone is.
  if (
    order.acres - doneAcres < 1e-9 ||
    (zones.length > 0 &&
      zones.every((zone) => (zoneProgress[zone.id] ?? 0) >= 100))
  ) {
    doneAcres = order.acres;
    for (const zone of zones) zoneProgress[zone.id] = 100;
  }
  // True cell-mask feed (§C/C1): rasterize total progress through `coverage.ts` and
  // derive `doneRuns` from the worked mask. `doneAcres` stays acres-exact so 1-zone
  // ≡ legacy bit-identically; the mask is cross-checked via `workedFraction` within one-cell epsilon, and above the caps we keep the permille-band fast path (logged).
  let doneRuns: CoverageRun[] = permilleBandsForProgress(zones, zoneProgress);
  const persistDirty =
    order.persistCoverageDirtyChunks === true ||
    coverageDirtyChunks === true ||
    (typeof coverageDirtyChunks === 'object' &&
      (coverageDirtyChunks.persistDirtyChunks === true ||
        coverageDirtyChunks.persistCoverageDirtyChunks === true));
  let persistedDirtyChunks: readonly number[] | undefined;
  let polygon: FieldPolygon | undefined;
  const suppliedPolygon = order.coverage.polygon;
  const usePolygon =
    coverageOptions?.polygonCoverageMaskingEnabled === true ||
    suppliedPolygon !== undefined;
  const geometry = coverageOptions?.geometry;
  const useFieldGeometry =
    coverageOptions?.coverageGeometryFromFieldEnabled === true &&
    geometry !== undefined;
  const grid =
    useFieldGeometry && geometry !== undefined
      ? coverageGridForOrder(order, geometry)
      : coverageGridForOrder(order);
  let maskDetail: CoverageMaskDetail = 'unavailable';
  if (grid !== null) {
    let mask: Float32Array;
    let dirty: DirtyChunks;
    if (suppliedPolygon !== undefined) {
      // A caller-supplied field polygon clips the progress mask so progress
      // stays acres-driven while the polygon governs the field shape.
      const rasterized = rasterizeOrderCoverage(
        grid,
        zones,
        zoneProgress,
        order.acres,
      );
      mask = rasterized.mask;
      dirty = rasterized.dirty;
      clipMaskToPolygon(grid, suppliedPolygon, mask);
      polygon = suppliedPolygon;
    } else if (usePolygon) {
      polygon = zoneStepPolygon(grid, zones, zoneProgress, order.acres);
      mask = new Float32Array(grid.cells);
      dirty = new DirtyChunks(grid.chunks);
      rasterizePolygon(grid, polygon, mask, dirty);
    } else {
      const rasterized = rasterizeOrderCoverage(
        grid,
        zones,
        zoneProgress,
        order.acres,
      );
      mask = rasterized.mask;
      dirty = rasterized.dirty;
    }
    if (persistDirty) persistedDirtyChunks = dirty.dirtyList();
    // Sanity: mask-implied acres must track acres-exact progress within the
    // grid's ceil-rounding error plus one cell; acres math stays authoritative
    // either way. This is a quantization check, never a cap fallback.
    const impliedAcres = workedFraction(mask) * order.acres;
    const cellAcres = (grid.cellM * grid.cellM) / ACRES_TO_SQM;
    const gridAcres = grid.cols * grid.rows * cellAcres;
    const roundingSlack = Math.max(0, gridAcres - order.acres) + cellAcres;
    const tolerance = Math.max(
      cellAcres * 4,
      order.acres * 0.01,
      roundingSlack,
    );
    if (Math.abs(impliedAcres - doneAcres) > tolerance) {
      noteMaskQuantization(
        order.id,
        `mask ${impliedAcres.toFixed(3)} acres disagrees with ${doneAcres.toFixed(3)} worked acres`,
        onNote,
      );
    }
    const encoded = encodeMaskRuns(grid, mask);
    if (encoded.length > WORK_ORDER_MASK_RUN_CAP) {
      const bands = permilleBandsForProgress(zones, zoneProgress);
      noteMaskFallback(
        order.id,
        `run-cap ${WORK_ORDER_MASK_RUN_CAP} exceeded (${encoded.length} runs); permille bands max ${maxPermilleBand(bands)}`,
        onNote,
      );
      doneRuns = bands;
      maskDetail = 'run-cap';
    } else {
      doneRuns = encoded;
      maskDetail = 'full';
    }
  } else {
    const areaSqM = order.acres * ACRES_TO_SQM;
    const cellM = order.coverage.cellM;
    const cells =
      cellM === 1 || cellM === 5 || cellM === 10
        ? (() => {
            const sideM = Math.sqrt(areaSqM);
            const widthM =
              useFieldGeometry && geometry !== undefined
                ? geometry.widthM
                : sideM;
            const heightM =
              useFieldGeometry && geometry !== undefined
                ? geometry.lengthM
                : sideM;
            return gridGeometryFor(widthM, heightM, cellM).cells;
          })()
        : cellM > 0
          ? areaSqM / (cellM * cellM)
          : Number.POSITIVE_INFINITY;
    const bands = permilleBandsForProgress(zones, zoneProgress);
    // Persisted orders may carry a legacy resolution; the advance path stays
    // tolerant but never falls back silently.
    if (cellM !== 1 && cellM !== 5 && cellM !== 10) {
      noteMaskFallback(
        order.id,
        `unsupported-resolution cellM ${cellM}; permille bands max ${maxPermilleBand(bands)}`,
        onNote,
      );
      maskDetail = 'unsupported-resolution';
    } else if (cells > WORK_ORDER_MASK_CELL_CAP) {
      noteMaskFallback(
        order.id,
        `cell-cap ${WORK_ORDER_MASK_CELL_CAP} exceeded (${Math.round(cells)} cells); permille bands max ${maxPermilleBand(bands)}`,
        onNote,
      );
      maskDetail = 'cell-cap';
    }
    doneRuns = bands;
  }
  const progressPct = Math.min(100, (doneAcres / order.acres) * 100);
  const remainingDistanceKm = order.totalDistanceKm * (1 - progressPct / 100);
  const next: WorkOrderState = {
    ...order,
    coverage: {
      cellM: order.coverage.cellM,
      doneRuns: doneRuns.filter((run) => run.c1 > 0),
      doneAcres,
      maskDetail,
      ...(polygon === undefined ? {} : { polygon }),
      ...(persistedDirtyChunks === undefined
        ? {}
        : { dirtyChunks: persistedDirtyChunks }),
    },
    zoneProgress,
    progressPct,
    remainingDistanceKm,
    lastProgressTick: tick,
    lastProgressHours: hours,
  };
  assertCoverageInvariants(next);
  return isOrderCoverageComplete(next) ? completeWorkOrder(next) : next;
}

/** Coverage grid columns (per-mille bands per zone row). */
export const COVERAGE_GRID_COLS = 100;

/**
 * Share of the order's acres the persisted coverage mask worked (0..1).
 * Derived from the run list and the coverage resolution so an observability
 * read shows real per-cell coverage without shipping the full mask.
 */
export function coverageWorkedFraction(
  order: WorkOrderState,
): number | undefined {
  const coverage = order.coverage;
  if (coverage === undefined) return undefined;
  if (!(coverage.cellM > 0) || !(order.acres > 0)) return undefined;
  const totalCells =
    (order.acres * ACRES_TO_SQM) / (coverage.cellM * coverage.cellM);
  if (!(totalCells > 0)) return undefined;
  if (coverage.doneRuns.length === 0) return 0;
  let workedCells = 0;
  for (const run of coverage.doneRuns) {
    workedCells += Math.max(0, run.r1 - run.r0) * Math.max(0, run.c1 - run.c0);
  }
  return Math.max(0, Math.min(1, workedCells / totalCells));
}

/** Done acres: coverage truth when present, legacy pct-derived otherwise. */
export function doneAcresOf(order: WorkOrderState): number {
  if (order.coverage !== undefined) return order.coverage.doneAcres;
  return (order.progressPct / 100) * order.acres;
}

/** Derived progress invariant: `doneAcres / orderAcres * 100`. */
export function derivedProgressPct(order: WorkOrderState): number {
  if (order.coverage === undefined) return order.progressPct;
  return Math.min(100, (order.coverage.doneAcres / order.acres) * 100);
}

/** Per-zone 0..100 (0 when the zone is unknown). */
export function zoneProgressOf(order: WorkOrderState, zoneId: string): number {
  return order.zoneProgress?.[zoneId] ?? 0;
}

/** True when a zone reached 100%. */
export function isZoneComplete(order: WorkOrderState, zoneId: string): boolean {
  return zoneProgressOf(order, zoneId) >= 100;
}

/** True when the order's coverage reached its acres. */
export function isOrderCoverageComplete(order: WorkOrderState): boolean {
  if (order.coverage === undefined) return order.progressPct >= 100;
  return order.coverage.doneAcres >= order.acres - 1e-9;
}

/** Zones that completed between two order snapshots (ordered, deterministic). */
export function newlyCompletedZones(
  prev: WorkOrderState,
  next: WorkOrderState,
): string[] {
  const zones = next.zones ?? prev.zones ?? [];
  return zones
    .filter(
      (zone) => !isZoneComplete(prev, zone.id) && isZoneComplete(next, zone.id),
    )
    .map((zone) => zone.id);
}

/**
 * Idempotent zone commit: records the commit bit for a completed zone.
 * Re-committing returns the identical state (same reference when already
 * committed) so resume/replay can never double-apply.
 */
export function commitZone(
  order: WorkOrderState,
  zoneId: string,
): WorkOrderState {
  if (!isZoneComplete(order, zoneId)) {
    throw new TypeError(`cannot commit incomplete zone ${zoneId}`);
  }
  if (order.committedZones?.includes(zoneId) === true) return order;
  return {
    ...order,
    committedZones: [...(order.committedZones ?? []), zoneId],
  };
}

/** Presentation view for reporting (read-only; never mutates the order). */
export function workOrderCoverageView(order: WorkOrderState): {
  readonly zoneId: string | null;
  readonly zones: readonly WorkOrderZone[] | null;
  readonly zoneProgress: Readonly<Record<string, number>> | null;
  readonly doneAcres: number;
  readonly doneRuns: readonly CoverageRun[] | null;
  readonly committedZones: readonly string[];
  readonly mapNote: WorkOrderCoverageNote | undefined;
} {
  return {
    zoneId: order.zoneId ?? order.zones?.[0]?.id ?? null,
    zones: order.zones ?? null,
    zoneProgress: order.zoneProgress ?? null,
    doneAcres: doneAcresOf(order),
    doneRuns: order.coverage?.doneRuns ?? null,
    committedZones: order.committedZones ?? [],
    mapNote: workOrderCoverageNote(order),
  };
}

/** Bounded coverage map note: state, cap reason and cap value, never cells. */
export interface WorkOrderCoverageNote {
  readonly mapState: 'full' | 'simplified' | 'unavailable' | 'unknown';
  readonly reason?: 'run-cap' | 'cell-cap' | 'unsupported-resolution';
  readonly capValue?: number;
}

/**
 * Reads the persisted mask detail into one bounded note. The exact progress
 * percentage stays on `progressPct`; this note only explains the map.
 */
export function workOrderCoverageNote(
  order: WorkOrderState,
): WorkOrderCoverageNote | undefined {
  if (order.coverage === undefined) return undefined;
  if (order.coverage.maskDetail === undefined) return undefined;
  switch (order.coverage.maskDetail) {
    case 'full':
      return { mapState: 'full' };
    case 'run-cap':
      return {
        mapState: 'simplified',
        reason: 'run-cap',
        capValue: WORK_ORDER_MASK_RUN_CAP,
      };
    case 'cell-cap':
      return {
        mapState: 'simplified',
        reason: 'cell-cap',
        capValue: WORK_ORDER_MASK_CELL_CAP,
      };
    case 'unsupported-resolution':
      return { mapState: 'unavailable', reason: 'unsupported-resolution' };
    case 'unavailable':
      return { mapState: 'unavailable' };
    default:
      return { mapState: 'unknown' };
  }
}

/** Enforces `0<=pct<=100`, `doneAcres<=orderAcres`, runs sorted + non-overlapping. */
export function assertCoverageInvariants(order: WorkOrderState): void {
  if (order.coverage === undefined) return;
  const { cellM, doneAcres, doneRuns, maskDetail } = order.coverage;
  if (cellM !== 1 && cellM !== 5 && cellM !== 10) {
    throw new RangeError('coverage cellM must be 1, 5 or 10');
  }
  if (
    maskDetail !== undefined &&
    maskDetail !== 'full' &&
    maskDetail !== 'run-cap' &&
    maskDetail !== 'cell-cap' &&
    maskDetail !== 'unsupported-resolution' &&
    maskDetail !== 'unavailable'
  ) {
    throw new RangeError('coverage maskDetail is invalid');
  }
  if (
    !Number.isFinite(doneAcres) ||
    doneAcres < 0 ||
    doneAcres - order.acres > 1e-9
  ) {
    throw new RangeError('coverage doneAcres must be within [0, orderAcres]');
  }
  const derived = derivedProgressPct(order);
  if (Math.abs(derived - order.progressPct) > 1e-6 && order.acres > 0) {
    throw new RangeError('progressPct must equal doneAcres/orderAcres*100');
  }
  // Accepts legacy permille bands (r0=zone index, c1<=100) and true cell-mask runs
  // (global grid rows/cols up to WORK_ORDER_MASK_CELL_CAP). Ordering is lexicographic
  // (r0, c0); every run is checked against all earlier runs so a narrow run nested in a wider one cannot hide a later overlap, and the capped list bounds the check.
  if (doneRuns.length > WORK_ORDER_MASK_RUN_CAP) {
    throw new RangeError('coverage runs exceed the run cap');
  }
  let prevR0 = -1;
  let prevC0 = -1;
  let totalCells = 0;
  for (let index = 0; index < doneRuns.length; index += 1) {
    const run = doneRuns[index];
    if (run === undefined) continue;
    if (
      !Number.isInteger(run.r0) ||
      !Number.isInteger(run.r1) ||
      !Number.isInteger(run.c0) ||
      !Number.isInteger(run.c1) ||
      run.r0 < 0 ||
      run.r1 <= run.r0 ||
      run.c0 < 0 ||
      run.c1 <= run.c0 ||
      run.r1 > WORK_ORDER_MASK_CELL_CAP ||
      run.c1 > WORK_ORDER_MASK_CELL_CAP
    ) {
      throw new RangeError('coverage runs must be valid non-empty rectangles');
    }
    const runCells = (run.r1 - run.r0) * (run.c1 - run.c0);
    if (runCells > WORK_ORDER_MASK_CELL_CAP) {
      throw new RangeError('coverage run area exceeds the cell cap');
    }
    totalCells += runCells;
    if (totalCells > WORK_ORDER_MASK_CELL_CAP) {
      throw new RangeError('coverage runs exceed the cell cap');
    }
    const ordered = run.r0 > prevR0 || (run.r0 === prevR0 && run.c0 > prevC0);
    if (!ordered && prevR0 !== -1) {
      throw new RangeError('coverage runs must be sorted and non-overlapping');
    }
    for (let prior = 0; prior < index; prior += 1) {
      const earlier = doneRuns[prior];
      if (earlier === undefined) continue;
      const rowsOverlap = run.r0 < earlier.r1 && earlier.r0 < run.r1;
      const colsOverlap = run.c0 < earlier.c1 && earlier.c0 < run.c1;
      if (rowsOverlap && colsOverlap) {
        throw new RangeError(
          'coverage runs must be sorted and non-overlapping',
        );
      }
    }
    prevR0 = run.r0;
    prevC0 = run.c0;
  }
  for (const [zoneId, pct] of Object.entries(order.zoneProgress ?? {})) {
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
      throw new RangeError(`zone progress for ${zoneId} must be within 0..100`);
    }
  }
}

/** Completes a fully progressed order and releases both bindings. */
export function completeWorkOrder(order: WorkOrderState): WorkOrderState {
  if (order.status === 'complete') return order;
  if (order.progressPct < 100) {
    throw new FarmBenchError(
      'VALIDATION_ERROR',
      'cannot complete a work order below 100%',
    );
  }
  assertTransition(order, 'complete');
  return withReleasedBindings(order, {
    status: 'complete',
    lastMachineId: order.machineId,
    lastOperatorId: order.operatorId,
  });
}

/**
 * Completes a recorded-only service order in one call with no machine or
 * operator binding. Walks the legal proposed → queued → active → complete
 * edges so every status change still passes `assertTransition` and the
 * completion contract (`completeWorkOrder`).
 */
export function completeRecordedWorkOrder(
  order: WorkOrderState,
  tick: number,
): WorkOrderState {
  const queued = queueWorkOrder(order, 'recorded_service');
  assertTransition(queued, 'active');
  const active: WorkOrderState = {
    ...queued,
    status: 'active',
    startedTick: queued.startedTick ?? tick,
    lastProgressTick: tick,
    lastProgressHours: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
  };
  return completeWorkOrder({ ...active, progressPct: 100 });
}

function compareWorkOrderUrgency(
  left: WorkOrderState,
  right: WorkOrderState,
): number {
  if (left.priority !== right.priority) {
    return right.priority - left.priority;
  }
  const leftDue = absoluteDueDay(left) ?? Number.POSITIVE_INFINITY;
  const rightDue = absoluteDueDay(right) ?? Number.POSITIVE_INFINITY;
  if (leftDue !== rightDue) {
    return leftDue - rightDue;
  }
  if (left.createdTick !== right.createdTick) {
    return left.createdTick - right.createdTick;
  }
  return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
}

export function sortWorkOrders(
  orders: readonly WorkOrderState[],
): WorkOrderState[] {
  const urgent = [...orders].sort(compareWorkOrderUrgency);
  const byPriority = new Map<number, WorkOrderState[]>();
  for (const order of urgent) {
    const bucket = byPriority.get(order.priority);
    if (bucket === undefined) {
      byPriority.set(order.priority, [order]);
    } else {
      bucket.push(order);
    }
  }
  const result: WorkOrderState[] = [];
  for (const priority of [...byPriority.keys()].sort((a, b) => b - a)) {
    const bucket = byPriority.get(priority) ?? [];
    const byEnterprise = new Map<string, WorkOrderState[]>();
    const enterprises: string[] = [];
    for (const order of bucket) {
      const enterpriseId = order.enterpriseId ?? order.fieldId;
      let queue = byEnterprise.get(enterpriseId);
      if (queue === undefined) {
        queue = [];
        byEnterprise.set(enterpriseId, queue);
        enterprises.push(enterpriseId);
      }
      queue.push(order);
    }
    const cursors = new Map(enterprises.map((id) => [id, 0]));
    let remaining = bucket.length;
    while (remaining > 0) {
      for (const enterpriseId of enterprises) {
        if (remaining === 0) break;
        const queue = byEnterprise.get(enterpriseId) ?? [];
        const cursor = cursors.get(enterpriseId) ?? 0;
        const order = queue[cursor];
        if (order === undefined) continue;
        result.push(order);
        cursors.set(enterpriseId, cursor + 1);
        remaining -= 1;
      }
    }
  }
  return result;
}

/**
 * Absolute zero-based run day of an order's due date, when dated.
 *
 * An unanchored due date is treated as belonging to `fallbackYearIndex` (0 by
 * default for legacy callers). Callers that know the current crop year pass it
 * so an order created in year >= 1 without a stamped due year is not reported
 * as years overdue before the Night pass anchors it.
 */
export function absoluteDueDay(
  order: WorkOrderState,
  fallbackYearIndex = 0,
): number | null {
  if (order.dueDay == null) return null;
  return absoluteRunDay(order.dueYearIndex ?? fallbackYearIndex, order.dueDay);
}

/**
 * Stamps the pre-year-index coordinate convention onto legacy persisted work
 * orders.
 *
 * Orders saved before `pausedYearIndex` / `dueYearIndex` existed carry only a
 * crop-year day. The pre-year-index convention is crop year 0, so filling the
 * missing year index with 0 keeps their TTL / overdue aging on absolute run
 * days instead of restarting at the boundary. Returns the same array reference
 * when nothing changes.
 */
export function normaliseLegacyWorkOrderYears(
  orders: readonly WorkOrderState[],
): readonly WorkOrderState[] {
  let changed = false;
  const normalised = orders.map((order) => {
    const pausedMissing =
      order.pausedDay != null && order.pausedYearIndex == null;
    const dueMissing = order.dueDay != null && order.dueYearIndex == null;
    if (!pausedMissing && !dueMissing) return order;
    changed = true;
    return {
      ...order,
      ...(pausedMissing ? { pausedYearIndex: 0 } : {}),
      ...(dueMissing ? { dueYearIndex: 0 } : {}),
    };
  });
  return changed ? normalised : orders;
}

/** True when a dated order is past due and still unfinished. */
export function isOverdue(
  order: WorkOrderState,
  currentDay: number,
  currentYearIndex?: number,
): boolean {
  if (!Number.isSafeInteger(currentDay) || currentDay < 1) {
    throw new RangeError('current day must be a positive safe integer');
  }
  if (order.dueDay == null) return false;
  const overdue =
    currentYearIndex === undefined
      ? currentDay > order.dueDay
      : absoluteRunDay(currentYearIndex, currentDay) >
        (absoluteDueDay(order, currentYearIndex) as number);
  return overdue && !isTerminalWorkOrderStatus(order.status);
}

// @lat: [[scheduler#Work scheduling#Scheduling loop]]
/**
 * Preempts lower-priority active orders holding the incoming order's scarce
 * resource; the displaced order rejoins the queue with bindings released.
 */
export function preemptForHigherPriority(
  orders: readonly WorkOrderState[],
  incoming: Simplify<
    Pick<WorkOrderState, 'id' | 'priority'> & {
      readonly machineId?: string | null;
      readonly operatorId?: string | null;
    }
  >,
  currentDay: number,
  currentYearIndex: number,
  currentTick?: number,
): { readonly orders: WorkOrderState[]; readonly preemptedIds: string[] } {
  if (!Number.isSafeInteger(currentDay) || currentDay < 1) {
    throw new RangeError('current day must be a positive safe integer');
  }
  const machineId = incoming.machineId ?? null;
  const operatorId = incoming.operatorId ?? null;
  if (machineId === null && operatorId === null) {
    return { orders: [...orders], preemptedIds: [] };
  }
  const preemptedIds: string[] = [];
  const next = orders.map((order) => {
    const holdsResource =
      (machineId !== null && order.machineId === machineId) ||
      (operatorId !== null && order.operatorId === operatorId);
    if (
      order.status !== 'active' ||
      !holdsResource ||
      order.priority >= incoming.priority ||
      order.id === incoming.id ||
      (currentTick !== undefined && isStarvationProtected(order, currentTick))
    ) {
      return order;
    }
    preemptedIds.push(order.id);
    return {
      ...queueWorkOrder(
        order,
        `preempted by higher-priority order ${incoming.id} (day ${currentYearIndex}:${currentDay})`,
      ),
      stale: true,
    };
  });
  return { orders: next, preemptedIds };
}

/** Ticks a queued order has waited since creation (fairness queue age). */
export function queueWaitTicks(
  order: WorkOrderState,
  currentTick: number,
): number {
  if (!Number.isSafeInteger(currentTick) || currentTick < 0) {
    throw new RangeError('current tick must be a non-negative integer');
  }
  return Math.max(0, currentTick - order.createdTick);
}

/** Longest-waiting queued order for fairness rotation, if any. */
export function longestWaitingQueued(
  orders: readonly WorkOrderState[],
  currentTick: number,
): WorkOrderState | null {
  let longest: WorkOrderState | null = null;
  let longestWait = -1;
  for (const order of orders) {
    if (order.status !== 'queued') continue;
    const wait = queueWaitTicks(order, currentTick);
    if (
      wait > longestWait ||
      (wait === longestWait && longest !== null && order.id < longest.id)
    ) {
      longest = order;
      longestWait = wait;
    }
  }
  return longest;
}

export const STARVATION_WAIT_TICKS = 40;

/**
 * True once an order has waited at least `STARVATION_WAIT_TICKS`, which makes
 * it the queue's fairness escape candidate. Preemption must not undo a
 * starvation promotion in the same dispatch pass, so a protected holder keeps
 * its active slot instead of being pushed straight back to the queue.
 */
export function isStarvationProtected(
  order: WorkOrderState,
  currentTick: number,
): boolean {
  return queueWaitTicks(order, currentTick) >= STARVATION_WAIT_TICKS;
}

/**
 * Selects the next queued order for live dispatch.
 *
 * Strict priority wins until a queued order has waited `STARVATION_WAIT_TICKS`,
 * then the longest-waiting order anywhere in the queue dispatches first so a
 * continuously fed higher priority class cannot starve an enterprise.
 */
export function selectNextQueuedOrder(
  orders: readonly WorkOrderState[],
  currentTick: number,
): WorkOrderState | null {
  const queued = orders.filter((order) => order.status === 'queued');
  if (queued.length === 0) return null;
  const oldest = longestWaitingQueued(queued, currentTick);
  if (oldest !== null && isStarvationProtected(oldest, currentTick)) {
    return oldest;
  }
  const head = sortWorkOrders(queued)[0];
  if (head === undefined) return null;
  const topPriority = queued.filter(
    (order) =>
      order.priority === head.priority &&
      (order.enterpriseId ?? order.fieldId) ===
        (head.enterpriseId ?? head.fieldId),
  );
  return longestWaitingQueued(topPriority, currentTick) ?? head;
}

/**
 * Statuses whose order still holds a physical resource binding: the one authority
 * for slot occupancy shared by machine, attachment, operator and truck readers.
 */
export const RESOURCE_HOLDING_STATUSES = [
  'reserved',
  'active',
  'paused_weather',
  'paused_operator',
  'paused_zone_blocked',
] as const;

const RESOURCE_HOLDING: ReadonlySet<WorkOrderStatus> = new Set(
  RESOURCE_HOLDING_STATUSES,
);

// @lat: [[land-water#Land, leases, and water#Farm utilities#Infrastructure inventory and power]]
/** True when a status string still holds resource bindings. */
export function isResourceHoldingStatus(status: string): boolean {
  return RESOURCE_HOLDING.has(status as WorkOrderStatus);
}

/** True when the order still occupies its machine/attachment slot. */
export function orderHoldsMachine(order: WorkOrderState): boolean {
  return order.machineId !== null && RESOURCE_HOLDING.has(order.status);
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Labor]]
/**
 * True when the order still occupies its operator slot. Weather and
 * zone-blocked pauses release the operator (the machine stays on hold), so
 * only active, reserved and operator-paused orders hold a hand.
 */
export function orderHoldsOperator(order: WorkOrderState): boolean {
  return (
    order.operatorId !== null &&
    order.status !== 'paused_weather' &&
    order.status !== 'paused_zone_blocked' &&
    RESOURCE_HOLDING.has(order.status)
  );
}

/** Returns IDs of machines committed by active, reserved, or paused orders. */
export function boundMachineIds(orders: readonly WorkOrderState[]): string[] {
  return orders
    .filter(orderHoldsMachine)
    .map((order) => order.machineId as string);
}

/** Returns implement IDs committed by active, reserved, or paused orders. */
export function boundAttachmentIds(
  orders: readonly WorkOrderState[],
): string[] {
  return orders
    .filter(
      (order) =>
        order.configuredAttachmentId !== undefined &&
        RESOURCE_HOLDING.has(order.status),
    )
    .map((order) => order.configuredAttachmentId as string);
}

/** Returns IDs of operators committed by active, reserved, or agent-paused orders. */
export function boundOperatorIds(orders: readonly WorkOrderState[]): string[] {
  return orders
    .filter(orderHoldsOperator)
    .map((order) => order.operatorId as string);
}

/** Rejects work-order status changes that are not permitted by the lifecycle. */
function assertTransition(order: WorkOrderState, next: WorkOrderStatus): void {
  if (!ALLOWED[order.status].includes(next)) {
    throw new FarmBenchError(
      'LIMIT_REACHED',
      `invalid work order transition: ${order.status} -> ${next}`,
    );
  }
}
