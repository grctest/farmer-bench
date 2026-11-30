/**
 * Farm shop: parts inventory, bounded bay capacity and repair jobs.
 * All state is optional; absent seams leave repair and upkeep paths unchanged.
 */
// @lat: [[machinery-labor#Shop, parts and preventive maintenance]]
import type { SimClock } from './clock.ts';
import { addInfoDays } from './info-state.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import {
  fullConditionValueCents,
  isPeakRepairSeason,
  machineHoursUntilService,
  readyTickAfterDays,
  repairDowntimeDays,
  repairMachine,
  repairQuoteCents,
} from './machinery.ts';
import type { FarmState } from './state/types.ts';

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

/** One on-hand or inbound parts line. */
export interface PartsLine {
  readonly partId: ShopPartId;
  readonly quantity: number;
  readonly arrivesDay: number | null;
  readonly arrivesYearIndex?: number | undefined;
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
      readonly data: { readonly id: string; readonly costCents: number };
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

function withShop(state: FarmState, shop: ShopState): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, shop },
  };
}

// @lat: [[machinery-labor#Shop, parts and preventive maintenance]]
export function upgradeShopBayHours(
  state: FarmState,
  requestedHours: number,
): ShopResult {
  if (!Number.isSafeInteger(requestedHours) || requestedHours <= 0) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  const shop = shopFor(state);
  const next = shop.bayHours + requestedHours;
  if (!Number.isSafeInteger(next) || next > MAX_SHOP_BAY_HOURS) {
    return { ok: false, state, code: 'VALIDATION_ERROR' };
  }
  return {
    ok: true,
    state: withShop(state, { ...shop, bayHours: next }),
    data: { id: 'shop-bay-hours', costCents: 0 },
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
  if (!Number.isFinite(quantity) || Math.floor(quantity) < 1) {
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
  const costCents = profile.costCents * Math.floor(quantity);
  if (state.finance.cashCents < costCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const parts = [...shop.parts];
  const index = parts.findIndex((line) => line.partId === partId);
  const arrival = addInfoDays(
    { yearIndex: clock.yearIndex, day: clock.day },
    profile.leadDays,
  );
  if (index >= 0) {
    const line = parts[index];
    if (line === undefined) return { ok: false, state, code: 'NOT_FOUND' };
    parts[index] = {
      ...line,
      quantity: line.quantity + Math.floor(quantity),
      arrivesDay: line.arrivesDay ?? arrival.day,
      arrivesYearIndex: line.arrivesYearIndex ?? arrival.yearIndex,
    };
  } else {
    parts.push({
      partId: partId as ShopPartId,
      quantity: Math.floor(quantity),
      arrivesDay: arrival.day,
      arrivesYearIndex: arrival.yearIndex,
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
  return arrivalOrdinal > now ? 0 : line.quantity;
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
}

/** Maintenance due: machines past service plus infrastructure inspections. */
export function maintenanceDue(
  state: FarmState,
): readonly MaintenanceDueItem[] {
  const items: MaintenanceDueItem[] = [];
  for (const machine of state.machinery.machines) {
    const remaining = machineHoursUntilService(machine);
    items.push({
      id: `machine:${machine.machineId}`,
      kind: 'machine',
      label: `${machine.machineId} service`,
      overdue: remaining <= 0,
      hoursUntilService: remaining,
      dueInHours: remaining,
    });
  }
  for (const asset of state.extendedSystems?.infrastructure?.assets ?? []) {
    items.push({
      id: `infrastructure:${asset.id}`,
      kind: 'infrastructure',
      label: `${asset.id} inspection`,
      overdue: asset.dueDay < state.clock.day,
      hoursUntilService: null,
      dueInHours: null,
    });
  }
  return items;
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
  const partsInStock = onHandParts(state, partId) > 0;
  const peakSeason = isPeakRepairSeason(clock.day);
  const days = repairDowntimeDays({
    conditionGain: Math.max(1, appliedGain),
    express,
    partsInStock,
    peakSeason,
    vendor: 'yard',
  });
  const quoteCents =
    appliedGain > 0
      ? repairQuoteCents(fullConditionValueCents(machine), appliedGain, express)
      : 0;
  if (state.finance.cashCents < quoteCents) {
    return { ok: false, state, code: 'INSUFFICIENT_FUNDS' };
  }
  const lines = shop.parts.map((line) =>
    line.partId === partId ? { ...line, quantity: line.quantity - 1 } : line,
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
    id: `JOB-${clock.yearIndex}-${clock.day}-${shop.jobs.length}`,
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
  const machines = state.machinery.machines.map((candidate) =>
    candidate.machineId === machineId
      ? {
          ...candidate,
          outOfService: true,
          readyTick,
          repairTimeDays: days,
          partsStatus: partsInStock ? 'in_stock' : 'ordered',
          workshopJobId: record.id,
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
        jobs: [...shop.jobs, record],
      }),
      machinery: { ...paid.machinery, machines },
    },
    data: { id: record.id, costCents: quoteCents },
  };
}

/** Completes a ready job, applying the real machine repair. */
export function completeRepairJob(
  state: FarmState,
  jobId: string,
  clock: SimClock,
): ShopResult {
  const shop = shopFor(state);
  const index = shop.jobs.findIndex((job) => job.id === jobId);
  const job = shop.jobs[index];
  if (job === undefined) return { ok: false, state, code: 'NOT_FOUND' };
  if (job.complete) return { ok: false, state, code: 'ALREADY_CONTAINED' };
  const readyOrdinal = (job.readyYearIndex ?? 0) * 365 + job.readyDay;
  if (clock.yearIndex * 365 + clock.day < readyOrdinal) {
    return { ok: false, state, code: 'NOT_READY' };
  }
  const jobs = [...shop.jobs];
  jobs[index] = { ...job, complete: true };
  const machines = state.machinery.machines.map((machine) => {
    if (machine.machineId !== job.machineId) return machine;
    const repaired = repairMachine(machine, job.conditionGain ?? 20, 0).machine;
    return {
      ...repaired,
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
  return {
    ok: true,
    state: {
      ...withShop(state, { ...shop, jobs }),
      machinery: { ...state.machinery, machines },
    },
    data: { id: jobId, costCents: 0 },
  };
}

/** Alerts for overdue maintenance and ready or stalled jobs. */
export function shopAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
}[] {
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
  }[] = [];
  for (const item of maintenanceDue(state).filter((entry) => entry.overdue)) {
    alerts.push({
      id: `shop:due:${item.id}`,
      kind: 'event',
      message: `${item.label} is overdue`,
      severity: 'medium',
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
        });
      }
    }
  }
  return alerts;
}
