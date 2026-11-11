/** Defines work-order lifecycle state and operations for queueing and execution. */

import type { FertilizerProductId } from '../fertilizer.ts';
import type { OperationPlan } from '../physics.ts';
import type {
  GrowthStageAtApplication,
  VerifyCheckKind,
} from '../state/foundation-seams.ts';
import type { ResumeConditions } from './carry-over.ts';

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
  'custom_hire',
  'winterise_irrigation',
  'verify_field',
] as const;

export type WorkOrderOperation = (typeof WORK_ORDER_OPERATIONS)[number];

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

export type WorkOrderStatus = (typeof WORK_ORDER_STATUSES)[number];

export type WorkOrderEffectData =
  | {
      readonly kind: 'plant_crop';
      readonly cropId: string;
      readonly seedUnits: number;
      readonly seedUnit: string;
      readonly populationFactor: number;
      readonly planterDepthIn?: number;
      readonly targetPopulationPerAcre?: number;
      readonly replant?: boolean;
      readonly varietyId?: string;
      readonly varietyYieldFactor?: number;
      readonly varietyGddTarget?: number;
      /** Foundation seams (02/09): lot identity, plate/meter, down-force, tender, physics. */
      readonly seedLotId?: string;
      readonly seedPlateId?: string;
      readonly meterSetting?: string;
      readonly downForcePsi?: number;
      readonly tenderCleanoutVerified?: boolean;
      readonly contractId?: string;
      readonly finalPlantingOverride?: boolean;
      readonly implementWeightKg?: number;
      readonly tyrePressureKpa?: number;
      readonly trafficLaneId?: string;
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
    }
  | {
      readonly kind: 'harvest_crop';
      readonly cropId: string;
      /** Foundation seams (06/09): header + bounded combine settings. */
      readonly headerId?: string;
      readonly cylinderConcaveMm?: number;
      readonly fanRpm?: number;
      readonly groundSpeedKph?: number;
      readonly rotorSpeedRpm?: number;
      readonly sieveOpeningMm?: number;
      readonly maturityAtCut?: number;
      /** Foundation seam (06): rock-trap engagement; damage stays in crop protection. */
      readonly rockTrapEngaged?: boolean;
      /** Frost-harvest gate: explicit override + bounded quality risk. */
      readonly frostOverride?: boolean;
      readonly frostQualityRisk?: number;
    }
  | {
      readonly kind: 'spray_field';
      readonly productId: string;
      readonly rateLPerAcre: number;
      /** Foundation seam (04): setup, tank mixes, expired-stock override. */
      readonly nozzleId?: string;
      readonly pressurePsi?: number;
      readonly boomHeightM?: number;
      readonly tankMixIds?: readonly string[];
      readonly waterVolumeLPerAc?: number;
      readonly expiredStockOverride?: boolean;
      /** T10 spray ticket (all optional): map/buffer/stop-rule/rate-card/read-back. */
      readonly mapRef?: string;
      readonly bufferM?: number;
      readonly stopRule?: SprayStopRule;
      readonly rateCardId?: string;
      readonly readBack?: SprayReadBack;
    }
  | {
      readonly kind: 'irrigate_field';
      readonly mm: number;
      /** Foundation seam (05): peak-window weighting + uniformity. */
      readonly growthStage?: string;
      readonly uniformityPct?: number;
    }
  | { readonly kind: 'terminate_crop' }
  | {
      readonly kind: 'haul_grain';
      readonly lotId: string;
      readonly bushels: number;
      readonly dest: string;
      /** Foundation seam (09/10): CDL exemption distance. */
      readonly cdlExemptMiles?: number;
    }
  | {
      readonly kind: 'lime_soil';
      readonly tonsPerAcre: number;
      /** Foundation seam (01): lime-capable spreader + incorporation flag. */
      readonly spreaderId?: string;
      readonly incorporationPlanned?: boolean;
    }
  | {
      readonly kind: 'repair_tile';
      readonly repairCostCents: number;
      /** Foundation seam (01/05/09): blowout repair tooling + parts. */
      readonly toolingId?: string;
      readonly partsStatus?: string;
    }
  | { readonly kind: 'winterise_irrigation' }
  | {
      readonly kind: 'verify_field';
      readonly checkKind: VerifyCheckKind;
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

/** Acres-accurate coverage truth for a zoned order (work-order coverage owner). */
export interface WorkOrderCoverage {
  readonly cellM: number;
  readonly doneRuns: readonly CoverageRun[];
  readonly doneAcres: number;
}

export interface WorkOrderState {
  readonly id: string;
  readonly operation: WorkOrderOperation;
  readonly fieldId: string;
  readonly acres: number;
  /** REALISM (work-order coverage): single-zone scope; absent in `standard`. */
  readonly zoneId?: string;
  /** REALISM (work-order coverage): single-zone acres; absent in `standard`. */
  readonly zoneAcres?: number;
  /** REALISM (work-order coverage): ordered zone plan; absent in `standard`/legacy orders. */
  readonly zones?: readonly WorkOrderZone[];
  /** REALISM (work-order coverage): coverage truth; absent in `standard`/legacy orders. */
  readonly coverage?: WorkOrderCoverage;
  /** REALISM (work-order coverage): per-zone 0..100; absent in `standard`/legacy orders. */
  readonly zoneProgress?: Readonly<Record<string, number>>;
  /** REALISM (work-order coverage): idempotent per-zone commit bits; absent until first zone commit. */
  readonly committedZones?: readonly string[];
  readonly machineId: string | null;
  readonly operatorId: string | null;
  /** Foundation seam (10): instruction wording + audit link, traceable without parsing. */
  readonly instructionText?: string;
  readonly instructionAuditId?: string;
  /** Foundation seam (09): bound attachment/header at activation time. */
  readonly configuredAttachmentId?: string;
  readonly configuredHeaderId?: string;
  /** Foundation seam (04): REI acknowledgement for entry inside the REI window. */
  readonly reiAcknowledgedBy?: string;
  readonly priority: number;
  readonly createdTick: number;
  /** Absolute crop-year day the order is due; absent when undated. */
  readonly dueDay: number | null;
  readonly status: WorkOrderStatus;
  readonly progressPct: number;
  readonly totalDistanceKm: number;
  readonly remainingDistanceKm: number;
  readonly areaRateAcH: number;
  readonly startedTick: number | null;
  readonly lastProgressTick: number | null;
  readonly lastProgressHours?: number;
  readonly pausedReason: string | null;
  readonly pausedDay: number | null;
  /** Published resume gates; absent when the order carries none. */
  readonly resumeConditions?: ResumeConditions;
  /** Set once the machine hold expired and the binding was released. */
  readonly stale?: boolean;
  readonly effectData?: WorkOrderEffectData;
}

export interface CreateWorkOrderInput {
  readonly id: string;
  readonly operation: WorkOrderOperation;
  readonly fieldId: string;
  readonly acres: number;
  readonly plan: OperationPlan;
  readonly priority?: number;
  readonly dueDay?: number | null;
  readonly createdTick: number;
  readonly machineId?: string | null;
  readonly operatorId?: string | null;
  readonly effectData?: WorkOrderEffectData;
  /** REALISM (work-order coverage): single-zone scope. */
  readonly zoneId?: string;
  readonly zoneAcres?: number;
  /** REALISM (work-order coverage): ordered multi-zone plan (ids + acres). */
  readonly zones?: readonly WorkOrderZone[];
  /** REALISM (work-order coverage): coverage cell size in metres (default 10). */
  readonly cellM?: number;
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
          },
        }),
    ...(zoneProgress === undefined ? {} : { zoneProgress }),
    machineId: input.machineId ?? null,
    operatorId: input.operatorId ?? null,
    priority: input.priority ?? 0,
    dueDay: input.dueDay ?? null,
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
    ...(input.effectData === undefined ? {} : { effectData: input.effectData }),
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

/** Starts a reserved or resumed order. */
export function activateWorkOrder(
  order: WorkOrderState,
  tick: number,
): WorkOrderState {
  assertTransition(order, 'active');
  if (order.machineId === null || order.operatorId === null) {
    throw new TypeError('active work order requires a machine and operator');
  }
  return {
    ...order,
    status: 'active',
    startedTick: order.startedTick ?? tick,
    lastProgressTick: tick,
    lastProgressHours: 0,
    pausedReason: null,
    pausedDay: null,
  };
}

/** Places an accepted order in the deterministic queue. */
export function queueWorkOrder(
  order: WorkOrderState,
  reason: string,
): WorkOrderState {
  assertTransition(order, 'queued');
  return {
    ...order,
    status: 'queued',
    machineId: null,
    operatorId: null,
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
    throw new TypeError(`cannot resume a ${order.status} work order`);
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
  };
}

/** Cancels an order and releases both bindings. */
export function cancelWorkOrder(
  order: WorkOrderState,
  reason: string,
): WorkOrderState {
  assertTransition(order, 'cancelled');
  return {
    ...order,
    status: 'cancelled',
    machineId: null,
    operatorId: null,
    pausedReason: reason,
  };
}

/** Marks an order failed and releases both bindings. */
export function failWorkOrder(
  order: WorkOrderState,
  reason: string,
): WorkOrderState {
  assertTransition(order, 'failed');
  return {
    ...order,
    status: 'failed',
    machineId: null,
    operatorId: null,
    pausedReason: reason,
  };
}

/**
 * Advances an active order by field hours and completes it at 100%.
 *
 * Legacy orders (no `zones`/`coverage`) use the original acres-math
 * bit-identically. Zoned orders derive `progressPct = doneAcres/orderAcres*100`
 * from coverage truth: `hours × areaRate` fills the earliest incomplete zone
 * first, appends/extends that zone's `doneRuns` rectangle, and updates
 * `doneAcres`/`zoneProgress`. `remainingDistanceKm` is derived from uncovered
 * work in both paths. Done coverage survives pause/resume untouched.
 */
export function advanceWorkOrder(
  order: WorkOrderState,
  hours: number,
  tick: number,
): WorkOrderState {
  if (order.status !== 'active') {
    throw new TypeError(`cannot advance a ${order.status} work order`);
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
    return progressPct >= 100 ? completeWorkOrder(next) : next;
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
  const applied = remainingAcres;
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
  void applied;
  // Snap float residue at the boundary so a fully-worked order completes
  // exactly like the legacy path (1-zone ≡ legacy).
  if (order.acres - doneAcres < 1e-9) {
    doneAcres = order.acres;
    for (const zone of zones) zoneProgress[zone.id] = 100;
  }
  const doneRuns: CoverageRun[] = zones.map((zone, index) => ({
    r0: index,
    r1: index + 1,
    c0: 0,
    c1: Math.round(zoneProgress[zone.id] ?? 0),
  }));
  const progressPct = Math.min(100, (doneAcres / order.acres) * 100);
  const remainingDistanceKm = order.totalDistanceKm * (1 - progressPct / 100);
  const next: WorkOrderState = {
    ...order,
    coverage: {
      cellM: order.coverage.cellM,
      doneRuns: doneRuns.filter((run) => run.c1 > 0),
      doneAcres,
    },
    zoneProgress,
    progressPct,
    remainingDistanceKm,
    lastProgressTick: tick,
    lastProgressHours: hours,
  };
  assertCoverageInvariants(next);
  return progressPct >= 100 ? completeWorkOrder(next) : next;
}

/** Coverage grid columns (per-mille bands per zone row). */
export const COVERAGE_GRID_COLS = 100;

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
} {
  return {
    zoneId: order.zoneId ?? order.zones?.[0]?.id ?? null,
    zones: order.zones ?? null,
    zoneProgress: order.zoneProgress ?? null,
    doneAcres: doneAcresOf(order),
    doneRuns: order.coverage?.doneRuns ?? null,
    committedZones: order.committedZones ?? [],
  };
}

/** Enforces `0<=pct<=100`, `doneAcres<=orderAcres`, runs sorted + non-overlapping. */
export function assertCoverageInvariants(order: WorkOrderState): void {
  if (order.coverage === undefined) return;
  const { doneAcres, doneRuns } = order.coverage;
  if (
    !Number.isFinite(doneAcres) ||
    doneAcres < 0 ||
    doneAcres - order.acres > 1e-9
  ) {
    throw new RangeError('coverage doneAcres must be within [0, orderAcres]');
  }
  const derived = (doneAcres / order.acres) * 100;
  if (Math.abs(derived - order.progressPct) > 1e-6 && order.acres > 0) {
    throw new RangeError('progressPct must equal doneAcres/orderAcres*100');
  }
  let prevKey = -1;
  for (const run of doneRuns) {
    if (
      !Number.isInteger(run.r0) ||
      !Number.isInteger(run.r1) ||
      !Number.isInteger(run.c0) ||
      !Number.isInteger(run.c1) ||
      run.r0 < 0 ||
      run.r1 <= run.r0 ||
      run.c0 < 0 ||
      run.c1 <= run.c0 ||
      run.c1 > COVERAGE_GRID_COLS
    ) {
      throw new RangeError('coverage runs must be valid non-empty rectangles');
    }
    const key = run.r0 * COVERAGE_GRID_COLS + run.c0;
    if (key <= prevKey) {
      throw new RangeError('coverage runs must be sorted and non-overlapping');
    }
    prevKey = key;
  }
  for (const [zoneId, pct] of Object.entries(order.zoneProgress ?? {})) {
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
      throw new RangeError(`zone progress for ${zoneId} must be within 0..100`);
    }
  }
}

/** Completes a fully progressed order and releases both bindings. */
export function completeWorkOrder(order: WorkOrderState): WorkOrderState {
  if (order.progressPct < 100) {
    throw new TypeError('cannot complete a work order below 100%');
  }
  if (order.status === 'complete') return order;
  assertTransition(order, 'complete');
  return {
    ...order,
    status: 'complete',
    machineId: null,
    operatorId: null,
  };
}

/** Orders eligible work deterministically: priority, due day, creation tick, then id. */
export function sortWorkOrders(
  orders: readonly WorkOrderState[],
): WorkOrderState[] {
  return [...orders].sort((left, right) => {
    if (left.priority !== right.priority) {
      return right.priority - left.priority;
    }
    const leftDue = left.dueDay ?? Number.POSITIVE_INFINITY;
    const rightDue = right.dueDay ?? Number.POSITIVE_INFINITY;
    if (leftDue !== rightDue) {
      return leftDue - rightDue;
    }
    if (left.createdTick !== right.createdTick) {
      return left.createdTick - right.createdTick;
    }
    return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
  });
}

const TERMINAL_ORDER_STATUSES: ReadonlySet<WorkOrderStatus> = new Set([
  'complete',
  'cancelled',
  'failed',
]);

/** True when a dated order is past due and still unfinished. */
export function isOverdue(order: WorkOrderState, currentDay: number): boolean {
  if (!Number.isSafeInteger(currentDay) || currentDay < 1) {
    throw new RangeError('current day must be a positive safe integer');
  }
  return (
    order.dueDay !== null &&
    currentDay > order.dueDay &&
    !TERMINAL_ORDER_STATUSES.has(order.status)
  );
}

/**
 * Preempts lower-priority active orders holding the incoming order's
 * machine: preempted orders pause with the machine released for immediate
 * reassignment and are marked stale, so resuming them follows the same
 * free-machine path as hold expiry. Operator pauses never auto-resume.
 */
export function preemptForHigherPriority(
  orders: readonly WorkOrderState[],
  incoming: Pick<WorkOrderState, 'id' | 'priority' | 'machineId'>,
  currentDay: number,
): { readonly orders: WorkOrderState[]; readonly preemptedIds: string[] } {
  if (!Number.isSafeInteger(currentDay) || currentDay < 1) {
    throw new RangeError('current day must be a positive safe integer');
  }
  if (incoming.machineId === null) {
    return { orders: [...orders], preemptedIds: [] };
  }
  const preemptedIds: string[] = [];
  const next = orders.map((order) => {
    if (
      order.status !== 'active' ||
      order.machineId === null ||
      order.machineId !== incoming.machineId ||
      order.priority >= incoming.priority ||
      order.id === incoming.id
    ) {
      return order;
    }
    preemptedIds.push(order.id);
    return {
      ...order,
      status: 'paused_operator' as const,
      pausedReason: `preempted by higher-priority order ${incoming.id}`,
      pausedDay: currentDay,
      machineId: null,
      operatorId: null,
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

/**
 * Selects the next queued order for live dispatch.
 *
 * Strict priority still wins, but within the highest-priority class the
 * longest-waiting order rotates first so equal-priority work cannot starve
 * behind newer orders with earlier due dates.
 */
export function selectNextQueuedOrder(
  orders: readonly WorkOrderState[],
  currentTick: number,
): WorkOrderState | null {
  const queued = orders.filter((order) => order.status === 'queued');
  if (queued.length === 0) return null;
  const head = sortWorkOrders(queued)[0];
  if (head === undefined) return null;
  const topPriority = queued.filter(
    (order) => order.priority === head.priority,
  );
  return longestWaitingQueued(topPriority, currentTick) ?? head;
}

/** Returns IDs of machines committed by active, reserved, or paused orders. */
export function boundMachineIds(orders: readonly WorkOrderState[]): string[] {
  return orders
    .filter(
      (order) =>
        order.machineId !== null &&
        (order.status === 'reserved' ||
          order.status === 'active' ||
          order.status === 'paused_weather' ||
          order.status === 'paused_operator' ||
          order.status === 'paused_zone_blocked'),
    )
    .map((order) => order.machineId as string);
}

/** Returns IDs of operators committed by active, reserved, or agent-paused orders. */
export function boundOperatorIds(orders: readonly WorkOrderState[]): string[] {
  return orders
    .filter(
      (order) =>
        order.operatorId !== null &&
        (order.status === 'reserved' ||
          order.status === 'active' ||
          order.status === 'paused_operator'),
    )
    .map((order) => order.operatorId as string);
}

/** Rejects work-order status changes that are not permitted by the lifecycle. */
function assertTransition(order: WorkOrderState, next: WorkOrderStatus): void {
  if (!ALLOWED[order.status].includes(next)) {
    throw new TypeError(
      `invalid work order transition: ${order.status} -> ${next}`,
    );
  }
}
