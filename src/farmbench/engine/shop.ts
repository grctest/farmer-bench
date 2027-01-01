/**
 * Farm shop: parts inventory, bounded bay capacity and repair jobs.
 * All state is optional; absent seams leave repair and upkeep paths unchanged.
 */
import type { SimClock } from './clock.ts';
import { BASE_POOL_CREW_DAYS } from './contractor-capacity.ts';
import { addInfoDays } from './info-state.ts';
import { infrastructureOverdueDays } from './infrastructure-service.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import {
  dealerRepairQuoteCents,
  isPeakRepairSeason,
  MACHINE_SERVICE_DISTANCE_KM,
  machineHoursUntilService,
  pausedWorkOrderIdsForMachine,
  readyTickAfterDays,
  repairDowntimeDays,
  repairMachine,
} from './machinery.ts';
import { operatorCanResumeRepair } from './machinery-system.ts';
import { resumeWorkOrder } from './scheduler/work-orders.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[machinery-labor#Machinery, labor, and stores#Shop, parts and preventive maintenance]]
/** Published common parts with provisional cost and lead-time bands. */
export const SHOP_PARTS = {
  oil_filter: { label: 'Oil filter', costCents: 2_500, leadDays: 2 },
  drive_belt: { label: 'Drive belt', costCents: 4_000, leadDays: 3 },
  hydraulic_hose: { label: 'Hydraulic hose', costCents: 3_200, leadDays: 2 },
  bearing: { label: 'Bearing', costCents: 5_500, leadDays: 5 },
  shear_pin: { label: 'Shear pin', costCents: 800, leadDays: 1 },
} as const;

/** One part id. */
export type ShopPartId = keyof typeof SHOP_PARTS;

/** Bounds on retained shop records. */
export const MAX_PARTS_LINES = 12;
export const MAX_REPAIR_JOBS = 12;
export const DEFAULT_SHOP_BAY_HOURS = 16;
export const MAX_SHOP_BAY_HOURS = 64;

/** Price per added bay hour: a paid capacity expansion, never a free toggle. */
export const SHOP_BAY_HOUR_UPGRADE_CENTS = 5_000;

/** Share of a not-ready job's quote refunded when the agent cancels it. */
export const SHOP_CANCEL_REFUND_SHARE = 0.5;

/** One on-hand or inbound parts line. */
export interface PartsLine {
  readonly partId: ShopPartId;
  /** Total quantity owned: delivered plus inbound batches. */
  readonly quantity: number;
  readonly arrivesDay: number | null;
  readonly arrivesYearIndex?: number | undefined;
  /**
   * Quantity already delivered while a later reorder is still inbound. Absent
   * on legacy rows, where an arrival in the past means the whole line is on hand.
   */
  readonly deliveredQuantity?: number | undefined;
}

/** One open shop repair job. */
export interface RepairJobRecord {
  readonly id: string;
  readonly machineId: string;
  readonly openedYearIndex: number;
  readonly openedDay: number;
  readonly readyYearIndex: number;
  readonly readyDay: number;
  readonly quoteCents: number;
  readonly labourHours: number;
  readonly conditionGain: number;
  readonly kind: 'repair' | 'service';
  readonly partId?: ShopPartId | undefined;
  readonly complete: boolean;
}

/** Optional shop seam. */
export interface ShopState {
  readonly parts: readonly PartsLine[];
  readonly jobs: readonly RepairJobRecord[];
  readonly bayHours: number;
}

/** Augmentation: shop state is optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly shop?: ShopState;
  }
}

/** Result of a shop action. */
export type ShopResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly id: string;
        readonly costCents: number;
        readonly replacementCover?: ReplacementCoverQuote;
        readonly readyDay?: number;
        readonly readyYearIndex?: number;
        readonly downtimeDays?: number;
        readonly refundCents?: number;
      };
    }
  | { readonly ok: false; readonly state: FarmState; readonly code: string };

/** Returns the shop seam, or an empty shape for reads. */
export function shopFor(state: FarmState): ShopState {
  const shop = state.extendedSystems?.shop;
  if (shop === undefined) {
    return {
      parts: [],
      jobs: [],
      bayHours: DEFAULT_SHOP_BAY_HOURS,
    };
  }
  return {
    ...shop,
    bayHours: Math.max(0, Math.min(MAX_SHOP_BAY_HOURS, shop.bayHours)),
  };
}

/** Keeps the job ledger within its cap, dropping the oldest completed rows. */
function boundedShopJobs(
  jobs: readonly RepairJobRecord[],
): readonly RepairJobRecord[] {
  if (jobs.length <= MAX_REPAIR_JOBS) return jobs;
  const excess = jobs.length - MAX_REPAIR_JOBS;
  const completed = jobs.filter((job) => job.complete);
  if (completed.length < excess) {
    throw new RangeError('shop repair jobs exceed their cap');
  }
  const dropped = new Set(completed.slice(0, excess).map((job) => job.id));
  return jobs.filter((job) => !dropped.has(job.id));
}

/** Next job sequence that cannot collide with a retained record. */
function nextShopJobSequence(jobs: readonly RepairJobRecord[]): number {
  return jobs.reduce((sequence, job) => {
    const suffix = Number(job.id.slice(job.id.lastIndexOf('-') + 1));
    return Number.isSafeInteger(suffix)
      ? Math.max(sequence, suffix + 1)
      : sequence;
  }, 0);
}

function withShop(state: FarmState, shop: ShopState): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, shop },
  };
}

export function upgradeShopBayHours(
  state: FarmState,
  requestedHours: number,
  clock: SimClock = state.clock,
): ShopResult {
  if (!Number.isSafeInteger(requestedHours) || requestedHours <= 0) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const shop = shopFor(state);
  const next = shop.bayHours + requestedHours;
  if (!Number.isSafeInteger(next) || next > MAX_SHOP_BAY_HOURS) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const costCents = requestedHours * SHOP_BAY_HOUR_UPGRADE_CENTS;
  if (state.finance.cashCents < costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  return {
    ok: true,
    state: withShop(pay(state, clock, costCents, 'Shop bay hours upgrade'), {
      ...shop,
      bayHours: next,
    }),
    data: { id: 'shop-bay-hours', costCents },
  };
}

function pay(
  state: FarmState,
  clock: SimClock,
  costCents: number,
  memo: string,
): FarmState {
  if (costCents <= 0) return state;
  const ledger = postLedgerEntry(state.ledger, clock, memo, [
    { accountId: 'repairs', direction: 'debit', amountCents: costCents },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Orders parts; on-hand stock is immediate, otherwise they arrive on a lead time. */
export function orderParts(
  state: FarmState,
  partId: string,
  quantity: number,
  clock: SimClock,
): ShopResult {
  if (!Object.hasOwn(SHOP_PARTS, partId)) {
    return { ok: false, state, code: 'UNKNOWN_PRODUCT' };
  }
  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const shop = shopFor(state);
  if (
    !shop.parts.some((line) => line.partId === partId) &&
    shop.parts.length >= MAX_PARTS_LINES
  ) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const profile = SHOP_PARTS[partId as ShopPartId];
  const costCents = profile.costCents * quantity;
  if (state.finance.cashCents < costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const parts = [...shop.parts];
  const index = parts.findIndex((line) => line.partId === partId);
  const arrival = addInfoDays(
    { yearIndex: clock.yearIndex, day: clock.day },
    profile.leadDays,
  );
  // A reorder never inherits a past arrival day: delivered stock stays on
  // hand, while the newly ordered quantity waits out a fresh lead time.
  const deliveredNow = onHandParts(state, partId as ShopPartId);
  if (index >= 0) {
    const line = parts[index];
    if (line === undefined) return { ok: false, state, code: 'NOT_FOUND' };
    parts[index] = {
      ...line,
      quantity: line.quantity + quantity,
      arrivesDay: arrival.day,
      arrivesYearIndex: arrival.yearIndex,
      deliveredQuantity: deliveredNow,
    };
  } else {
    parts.push({
      partId: partId as ShopPartId,
      quantity,
      arrivesDay: arrival.day,
      arrivesYearIndex: arrival.yearIndex,
      deliveredQuantity: 0,
    });
  }
  return {
    ok: true,
    state: withShop(pay(state, clock, costCents, `Parts: ${partId}`), {
      ...shop,
      parts,
    }),
    data: { id: partId, costCents },
  };
}

/** On-hand quantity available now (arrivals still in transit are excluded). */
export function onHandParts(state: FarmState, partId: ShopPartId): number {
  const line = shopFor(state).parts.find((item) => item.partId === partId);
  if (line === undefined) return 0;
  if (line.arrivesDay === null) return line.quantity;
  const arrivalOrdinal = (line.arrivesYearIndex ?? 0) * 365 + line.arrivesDay;
  const now = state.clock.yearIndex * 365 + state.clock.day;
  return arrivalOrdinal > now
    ? Math.max(0, line.deliveredQuantity ?? 0)
    : line.quantity;
}

/**
 * Consumes one on-hand shop part for a yard repair when no `spare-parts`
 * inventory lot is held. The part was paid for at purchase, so the repair's
 * cash charge is labour only.
 */
export function consumeShopPart(state: FarmState):
  | {
      readonly shop: ShopState;
      readonly partId: ShopPartId;
      readonly partCostCents: number;
    }
  | undefined {
  const shop = shopFor(state);
  const partId = (Object.keys(SHOP_PARTS) as ShopPartId[]).find(
    (candidate) => onHandParts(state, candidate) >= 1,
  );
  if (partId === undefined) return undefined;
  const parts = shop.parts.map((line) =>
    line.partId === partId
      ? {
          ...line,
          quantity: line.quantity - 1,
          ...(line.deliveredQuantity === undefined
            ? {}
            : {
                deliveredQuantity: Math.max(0, line.deliveredQuantity - 1),
              }),
        }
      : line,
  );
  return {
    shop: { ...shop, parts },
    partId,
    partCostCents: SHOP_PARTS[partId].costCents,
  };
}

/** One maintenance-due line with the exact hours remaining before service. */
export interface MaintenanceDueItem {
  readonly id: string;
  readonly kind: 'machine' | 'infrastructure';
  readonly label: string;
  readonly overdue: boolean;
  /** Operating hours before the next service; null for dated inspections. */
  readonly hoursUntilService: number | null;
  /** Alias consumed by upkeep/status readers that name the countdown dueInHours. */
  readonly dueInHours: number | null;
  /**
   * Road kilometres before the next service (`MACHINE_SERVICE_DISTANCE_KM`
   * minus `odometerKm`); null for dated inspections. Disclosed alongside the
   * hour clock so the machinery view reads both service clocks together.
   */
  readonly kmUntilService: number | null;
  /** Distance-clock alias of `kmUntilService` for status readers. */
  readonly dueInKm: number | null;
}

/**
 * Maintenance due: machines past service (100-hour or 500-km clock) plus
 * infrastructure inspections. Either clock at zero marks the line overdue.
 */
export function maintenanceDue(
  state: FarmState,
): readonly MaintenanceDueItem[] {
  const items: MaintenanceDueItem[] = [];
  for (const machine of state.machinery.machines) {
    const remaining = machineHoursUntilService(machine);
    const odometer = machine.odometerKm ?? 0;
    const kmRemaining =
      machine.odometerKm === undefined
        ? MACHINE_SERVICE_DISTANCE_KM
        : Math.max(0, MACHINE_SERVICE_DISTANCE_KM - odometer);
    items.push({
      id: `machine:${machine.machineId}`,
      kind: 'machine',
      label: `${machine.machineId} service`,
      overdue: remaining <= 0 || kmRemaining <= 0,
      hoursUntilService: remaining,
      dueInHours: remaining,
      kmUntilService: kmRemaining,
      dueInKm: kmRemaining,
    });
  }
  for (const asset of state.extendedSystems?.infrastructure?.assets ?? []) {
    items.push({
      id: `infrastructure:${asset.id}`,
      kind: 'infrastructure',
      label: `${asset.id} inspection`,
      overdue: infrastructureOverdueDays(state, asset) > 0,
      hoursUntilService: null,
      dueInHours: null,
      kmUntilService: null,
      dueInKm: null,
    });
  }
  return items;
}

/** Work-order ids a shop job should resume when it completes. */
function shopResumeWorkOrderIds(state: FarmState, machineId: string): string[] {
  const ids = new Set(
    pausedWorkOrderIdsForMachine(state.workOrders, machineId),
  );
  for (const order of state.workOrders) {
    if (
      order.machineId === machineId &&
      (order.status === 'active' || order.status === 'reserved')
    ) {
      ids.add(order.id);
    }
  }
  return [...ids];
}

/** Opens a repair job; bay capacity and parts availability bound throughput. */
export function openRepairJob(
  state: FarmState,
  machineId: string,
  partId: ShopPartId,
  clock: SimClock,
  kind: 'repair' | 'service' = 'repair',
  express = false,
): ShopResult {
  const machine = state.machinery.machines.find(
    (item) => item.machineId === machineId,
  );
  if (machine === undefined) return { ok: false, state, code: 'UNKNOWN_ID' };
  const shop = shopFor(state);
  // One open job per machine: a second job would overwrite the machine's
  // downtime fields and could not be completed independently.
  if (
    machine.outOfService === true ||
    shop.jobs.some((job) => !job.complete && job.machineId === machineId)
  ) {
    return { ok: false, state, code: 'JOB_ALREADY_OPEN' };
  }
  if (shop.jobs.filter((job) => !job.complete).length >= MAX_REPAIR_JOBS) {
    return { ok: false, state, code: 'RECORD_CAP_EXCEEDED' };
  }
  const labourHours = 4;
  const bookedHours = shop.jobs
    .filter((job) => !job.complete)
    .reduce((sum, job) => sum + job.labourHours, 0);
  if (bookedHours + labourHours > shop.bayHours) {
    return { ok: false, state, code: 'CAPACITY_EXCEEDED' };
  }
  if (onHandParts(state, partId) < 1) {
    return { ok: false, state, code: 'INSUFFICIENT_INVENTORY' };
  }
  const appliedGain = Math.min(20, Math.max(0, 100 - machine.condition));
  const peakSeason = isPeakRepairSeason(clock.day);
  const days = repairDowntimeDays({
    conditionGain: Math.max(1, appliedGain),
    express,
    partsInStock: true,
    peakSeason,
    vendor: 'yard',
  });
  const quoteCents =
    appliedGain > 0 ? dealerRepairQuoteCents(machine, appliedGain, express) : 0;
  if (state.finance.cashCents < quoteCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const lines = shop.parts.map((line) =>
    line.partId === partId
      ? {
          ...line,
          quantity: line.quantity - 1,
          ...(line.deliveredQuantity === undefined
            ? {}
            : {
                deliveredQuantity: Math.max(0, line.deliveredQuantity - 1),
              }),
        }
      : line,
  );
  const ready = addInfoDays(
    { yearIndex: clock.yearIndex, day: clock.day },
    Math.max(0, days),
  );
  const jobKind =
    kind === 'service' || machineHoursUntilService(machine) <= 0
      ? 'service'
      : 'repair';
  const record: RepairJobRecord = {
    id: `JOB-${clock.yearIndex}-${clock.day}-${nextShopJobSequence(shop.jobs)}`,
    machineId,
    openedYearIndex: clock.yearIndex,
    openedDay: clock.day,
    readyYearIndex: ready.yearIndex,
    readyDay: ready.day,
    quoteCents,
    labourHours,
    conditionGain: appliedGain,
    kind: jobKind,
    partId,
    complete: false,
  };
  const readyTick = readyTickAfterDays(clock.ticks, days);
  const resumeWorkOrderIds = shopResumeWorkOrderIds(state, machineId);
  const machines = state.machinery.machines.map((candidate) =>
    candidate.machineId === machineId
      ? {
          ...candidate,
          outOfService: true,
          readyTick,
          repairTimeDays: days,
          // The on-hand gate above guarantees the part is in stock at open.
          partsStatus: 'in_stock',
          workshopJobId: record.id,
          repairResumeWorkOrderIds: resumeWorkOrderIds,
        }
      : candidate,
  );
  const paid = pay(state, clock, quoteCents, `Repair job: ${machineId}`);
  return {
    ok: true,
    state: {
      ...withShop(paid, {
        ...shop,
        parts: lines,
        jobs: boundedShopJobs([...shop.jobs, record]),
      }),
      machinery: { ...paid.machinery, machines },
    },
    data: {
      id: record.id,
      costCents: quoteCents,
      readyDay: record.readyDay,
      readyYearIndex: record.readyYearIndex,
      downtimeDays: days,
      replacementCover: quoteRepairReplacementCover({
        downtimeDays: days,
        acres: state.workOrders
          .filter(
            (order) =>
              order.machineId === machineId &&
              (order.status === 'active' || order.status === 'reserved'),
          )
          .reduce(
            (sum, order) =>
              sum +
              (Number.isFinite(order.acres) ? Math.max(0, order.acres) : 0),
            0,
          ),
        poolCrewDays: replacementPoolCrewDays(state),
        bookedCrewDays: 0,
        clock,
      }),
    },
  };
}

/** Completes a ready job, applying the real machine repair. */
export function completeRepairJob(
  state: FarmState,
  jobId: string,
  clock: SimClock,
): ShopResult {
  const shop = shopFor(state);
  const index = shop.jobs.findIndex((entry) => entry.id === jobId);
  const job = shop.jobs[index];
  if (job === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  if (job.complete) return { ok: false, state, code: 'ALREADY_CONTAINED' };
  const readyOrdinal = (job.readyYearIndex ?? 0) * 365 + job.readyDay;
  if (clock.yearIndex * 365 + clock.day < readyOrdinal) {
    return { ok: false, state, code: 'NOT_READY' };
  }
  const jobs = [...shop.jobs];
  jobs[index] = { ...job, complete: true };
  // A machine with another still-open job (pre-guard saved state) stays down
  // until the last job completes; completing one job must not clear its
  // downtime while another is pending.
  const otherOpenJob = jobs.some(
    (entry) =>
      entry.id !== jobId &&
      !entry.complete &&
      entry.machineId === job.machineId,
  );
  const resumeIds = new Set<string>();
  const machines = state.machinery.machines.map((machine) => {
    if (machine.machineId !== job.machineId) return machine;
    if (!otherOpenJob) {
      for (const id of machine.repairResumeWorkOrderIds ?? []) {
        resumeIds.add(id);
      }
    }
    const repaired = repairMachine(machine, job.conditionGain ?? 20, 0).machine;
    if (otherOpenJob) {
      return {
        ...repaired,
        outOfService: machine.outOfService ?? true,
        readyTick: machine.readyTick ?? 0,
      };
    }
    const {
      readyTick: _readyTick,
      partsStatus: _partsStatus,
      workshopJobId: _workshopJobId,
      repairTimeDays: _repairTimeDays,
      repairVendor: _repairVendor,
      repairResumeWorkOrderIds: _resume,
      expressRequested: _express,
      breakdownRepairCents: _breakdownRepairCents,
      ...rest
    } = repaired;
    return {
      ...rest,
      outOfService: false,
      readyTick: 0,
      ...(job.kind === 'service'
        ? {
            lastServiceEngineHours: machine.engineHours ?? 0,
            odometerKm: 0,
            maintenanceScheduled: false,
          }
        : {}),
    };
  });
  // Resume the orders the shop job paused, gated on operator availability and
  // field trafficability exactly as the direct repair completion path does.
  const workOrders =
    resumeIds.size === 0
      ? state.workOrders
      : state.workOrders.map((order) => {
          if (!resumeIds.has(order.id)) return order;
          if (order.status !== 'paused_operator') return order;
          if (order.machineId === null || order.operatorId === null) {
            return order;
          }
          if (!operatorCanResumeRepair(state, order.operatorId)) return order;
          const field = state.fields.find(
            (candidate) => candidate.id === order.fieldId,
          );
          if (field !== undefined && field.trafficable === false) return order;
          return resumeWorkOrder(order, order.operatorId, clock.ticks);
        });
  return {
    ok: true,
    state: {
      ...withShop(state, { ...shop, jobs }),
      machinery: { ...state.machinery, machines },
      workOrders,
    },
    data: { id: jobId, costCents: 0 },
  };
}

/**
 * Cancels an open, not-ready shop job. The machine returns to service when no
 * other job is open, and a partial refund posts once.
 */
export function cancelRepairJob(
  state: FarmState,
  jobId: string,
  clock: SimClock,
): ShopResult {
  const shop = shopFor(state);
  const index = shop.jobs.findIndex((entry) => entry.id === jobId);
  const job = shop.jobs[index];
  if (job === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  if (job.complete) return { ok: false, state, code: 'ALREADY_CONTAINED' };
  const readyOrdinal = (job.readyYearIndex ?? 0) * 365 + job.readyDay;
  if (clock.yearIndex * 365 + clock.day >= readyOrdinal) {
    return { ok: false, state, code: 'PRECONDITION_FAILED' };
  }
  const jobs = [...shop.jobs];
  jobs[index] = { ...job, complete: true };
  const refundCents = Math.max(
    0,
    Math.round((job.quoteCents ?? 0) * SHOP_CANCEL_REFUND_SHARE),
  );
  const otherOpenJob = jobs.some(
    (entry) =>
      entry.id !== jobId &&
      !entry.complete &&
      entry.machineId === job.machineId,
  );
  const machines = state.machinery.machines.map((machine) => {
    if (machine.machineId !== job.machineId || otherOpenJob) return machine;
    const {
      readyTick: _readyTick,
      partsStatus: _partsStatus,
      workshopJobId: _workshopJobId,
      repairTimeDays: _repairTimeDays,
      repairVendor: _repairVendor,
      repairResumeWorkOrderIds: _resume,
      expressRequested: _express,
      breakdownRepairCents: _breakdownRepairCents,
      ...rest
    } = machine;
    return { ...rest, outOfService: false };
  });
  const ledger =
    refundCents > 0
      ? postLedgerEntry(state.ledger, clock, `Cancelled shop job ${jobId}`, [
          {
            accountId: 'repairs',
            direction: 'credit',
            amountCents: refundCents,
          },
          { accountId: 'cash', direction: 'debit', amountCents: refundCents },
        ])
      : state.ledger;
  const settledState =
    refundCents > 0
      ? {
          ...state,
          ledger,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        }
      : state;
  return {
    ok: true,
    state: {
      ...withShop(settledState, { ...shop, jobs }),
      machinery: { ...settledState.machinery, machines },
    },
    data: { id: jobId, costCents: 0, refundCents },
  };
}

/** Alerts for overdue maintenance and ready or stalled jobs. */
export function shopAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly replacementCover?: ReplacementCoverQuote;
  readonly enablingTool?: string;
}[] {
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    replacementCover?: ReplacementCoverQuote;
    enablingTool?: string;
  }[] = [];
  for (const item of maintenanceDue(state).filter((entry) => entry.overdue)) {
    alerts.push({
      id: `shop:due:${item.id}`,
      kind: 'event',
      message: `${item.label} is overdue`,
      severity: 'medium',
      enablingTool:
        item.kind === 'infrastructure'
          ? 'inspect_infrastructure_asset'
          : 'schedule_maintenance',
    });
  }
  const nowOrdinal = state.clock.yearIndex * 365 + state.clock.day;
  for (const job of shopFor(state).jobs) {
    if (
      !job.complete &&
      (job.readyYearIndex ?? 0) * 365 + job.readyDay <= nowOrdinal
    ) {
      alerts.push({
        id: `shop:ready:${job.id}`,
        kind: 'event',
        message: `Repair job ${job.id} is ready`,
        severity: 'low',
        enablingTool: 'manage_shop',
      });
    }
    if (job.complete && job.kind !== 'service') {
      const machine = state.machinery.machines.find(
        (candidate) => candidate.machineId === job.machineId,
      );
      if (machine !== undefined && machineHoursUntilService(machine) <= 0) {
        alerts.push({
          id: `shop:service-due:${job.machineId}`,
          kind: 'event',
          message: `${job.machineId} is due for service — use schedule_maintenance`,
          severity: 'low',
          enablingTool: 'schedule_maintenance',
        });
      }
    }
  }
  for (const machine of state.machinery.machines) {
    if (machine.outOfService !== true) continue;
    const downtimeDays =
      Number.isSafeInteger(machine.repairTimeDays) &&
      (machine.repairTimeDays as number) > 0
        ? Math.min(
            CUSTOM_HIRE_REPLACEMENT_MAX_DAYS,
            machine.repairTimeDays as number,
          )
        : 1;
    const acres = state.workOrders
      .filter(
        (order) =>
          order.machineId === machine.machineId &&
          (order.status === 'active' || order.status === 'reserved'),
      )
      .reduce(
        (sum, order) =>
          sum + (Number.isFinite(order.acres) ? Math.max(0, order.acres) : 0),
        0,
      );
    const replacementCover = quoteRepairReplacementCover({
      downtimeDays,
      acres,
      poolCrewDays: replacementPoolCrewDays(state),
      bookedCrewDays: 0,
      clock: state.clock,
    });
    alerts.push({
      id: `shop:replacement:${machine.machineId}`,
      kind: 'event',
      message:
        `Replacement cover for ${machine.machineId}: ${replacementCover.feeCents}c ` +
        `for a ${replacementCover.coverDays}-day window until day ${replacementCover.readyDay} ` +
        `(ready year ${replacementCover.readyYearIndex}); ${replacementCover.reason}`,
      severity: 'low',
      replacementCover,
      enablingTool: 'manage_shop',
    });
  }
  return alerts;
}

/* ---------------- Custom-hire replacement (shop + work-orders seam) ----------------
 *
 * Paid replacement cover while an owned machine sits out of service: a flat fee
 * scaled by the repair lead-time window and the forage/specialty acres at risk,
 * gated on real contractor availability and crew-day capacity. Completing the
 * window is recorded-only: no lots or inventory are minted.
 */

/** Per-day custom-hire replacement fee (integer cents, provisional). */
export const CUSTOM_HIRE_REPLACEMENT_FEE_CENTS_PER_DAY = 8_500;
/** Cap on billable replacement cover days per booking. */
export const CUSTOM_HIRE_REPLACEMENT_MAX_DAYS = 14;
/** Per-acre pass-through while the replacement covers the window. */
export const CUSTOM_HIRE_REPLACEMENT_CENTS_PER_ACRE = 900;

/** Availability-gated replacement quote exchanged with shop callers. */
export interface CustomHireReplacementQuote {
  readonly feeCents: number;
  readonly coverDays: number;
  readonly readyDay: number;
  readonly readyYearIndex: number;
  readonly available: boolean;
  readonly reason: string;
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Machinery wear]]
/**
 * Quotes paid replacement cover for an out-of-service machine. Fee is
 * integer cents (`coverDays * per-day fee + acres * per-acre`), timing comes
 * from the repair lead-time basis, and availability requires both a live
 * contractor pool signal and enough free crew-days. Pure — posts nothing.
 */
function quoteCustomHireReplacement(input: {
  readonly downtimeDays: number;
  readonly acres: number;
  readonly poolCrewDays: number;
  readonly bookedCrewDays: number;
  readonly requestedCrewDays?: number;
  readonly clock: SimClock;
}): CustomHireReplacementQuote {
  const downtime =
    Number.isSafeInteger(input.downtimeDays) && input.downtimeDays > 0
      ? Math.min(CUSTOM_HIRE_REPLACEMENT_MAX_DAYS, input.downtimeDays)
      : 1;
  const acres =
    Number.isFinite(input.acres) && input.acres > 0
      ? Math.min(640, input.acres)
      : 0;
  const pool =
    Number.isFinite(input.poolCrewDays) && input.poolCrewDays > 0
      ? input.poolCrewDays
      : 0;
  const booked =
    Number.isFinite(input.bookedCrewDays) && input.bookedCrewDays >= 0
      ? input.bookedCrewDays
      : pool;
  const requested =
    Number.isSafeInteger(input.requestedCrewDays) &&
    (input.requestedCrewDays as number) > 0
      ? (input.requestedCrewDays as number)
      : 1;
  const freeCrewDays = Math.max(0, pool - booked);
  const available = pool > 0 && freeCrewDays >= requested;
  const feeCents =
    downtime * CUSTOM_HIRE_REPLACEMENT_FEE_CENTS_PER_DAY +
    Math.round(acres * CUSTOM_HIRE_REPLACEMENT_CENTS_PER_ACRE);
  const ready = addInfoDays(
    { yearIndex: input.clock.yearIndex, day: input.clock.day },
    downtime,
  );
  return {
    feeCents,
    coverDays: downtime,
    readyDay: ready.day,
    readyYearIndex: ready.yearIndex,
    available,
    reason: available
      ? 'replacement cover quoted at real cost; completes the window recorded-only'
      : 'no contractor crew-days free for the repair window',
  };
}

// @lat: [[scheduler#Work scheduling#Work orders]]
export function customHireWindowAvailable(input: {
  readonly poolCrewDays: number;
  readonly bookedCrewDays: number;
  readonly requestedCrewDays?: number;
}): { readonly available: boolean; readonly freeCrewDays: number } {
  const pool =
    Number.isFinite(input.poolCrewDays) && input.poolCrewDays > 0
      ? input.poolCrewDays
      : 0;
  const booked =
    Number.isFinite(input.bookedCrewDays) && input.bookedCrewDays >= 0
      ? input.bookedCrewDays
      : pool;
  const requested =
    Number.isSafeInteger(input.requestedCrewDays) &&
    (input.requestedCrewDays as number) > 0
      ? (input.requestedCrewDays as number)
      : 1;
  const freeCrewDays = Math.max(0, Math.floor(pool - booked));
  return { available: pool > 0 && freeCrewDays >= requested, freeCrewDays };
}

/** Replacement-cover quote with its capacity window and enabling tool. */
export interface ReplacementCoverQuote extends CustomHireReplacementQuote {
  readonly windowAvailable: boolean;
  readonly freeCrewDays: number;
  readonly enablingTool: 'manage_shop';
}

/**
 * Combines the priced replacement quote with the physical window check so a
 * repair decision sees the cost and the real cover window together. Pure.
 */
function quoteRepairReplacementCover(input: {
  readonly downtimeDays: number;
  readonly acres: number;
  readonly poolCrewDays: number;
  readonly bookedCrewDays: number;
  readonly requestedCrewDays?: number;
  readonly clock: SimClock;
}): ReplacementCoverQuote {
  const window = customHireWindowAvailable({
    poolCrewDays: input.poolCrewDays,
    bookedCrewDays: input.bookedCrewDays,
    ...(input.requestedCrewDays === undefined
      ? {}
      : { requestedCrewDays: input.requestedCrewDays }),
  });
  const quote = quoteCustomHireReplacement(input);
  return {
    ...quote,
    windowAvailable: window.available,
    freeCrewDays: window.freeCrewDays,
    enablingTool: 'manage_shop',
  };
}

/** Crew-day pool signal from the farm's published regional capacity reading. */
function replacementPoolCrewDays(state: FarmState): number {
  const pct =
    Number.isFinite(state.contractorCapacityPct) &&
    (state.contractorCapacityPct as number) >= 0
      ? Math.min(100, state.contractorCapacityPct as number)
      : 100;
  return Math.round(
    (BASE_POOL_CREW_DAYS.combine_harvest * Math.max(0, pct)) / 100,
  );
}
