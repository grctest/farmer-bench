/**
 * Paused-order carry-over across ticks and days.
 *
 * A paused order is persistent state, not a daily plan: nothing is cleared at
 * the start of planning, the machine stays committed to it (for a limited
 * hold), the operator goes home each night, and every resume is re-validated
 * against the agronomic window and the order's own `resume_conditions`. Orders
 * that sit too long are released, and orders whose window has closed are
 * auto-cancelled with `WEATHER_WINDOW_CLOSED` so a paused order can never
 * execute a stale instruction.
 */
import { absoluteRunDay, PHASES_PER_DAY } from '../../core/calendar.ts';
import { uniqueNoticeId } from '../../core/ids.ts';
import type { SimClock } from '../clock.ts';
import {
  hasUnharvestedHistoryMarker,
  plowObligationFromHistory,
  unharvestedHistoryMarkers,
} from '../field-history.ts';
import { postLedgerEntry } from '../ledger.ts';
import type { FarmState } from '../state/types.ts';
import { restoreTransplantBatchAfterAbandonedPlanting } from '../transplants.ts';
import type { WorkOrderState } from './work-orders.ts';
import {
  absoluteDueDay,
  cancelWorkOrder,
  isOverdue,
  sortWorkOrders,
} from './work-orders.ts';

// @lat: [[scheduler#Work scheduling#Carry-over and resume]]
/**
 * Named field-history markers carried across a crop-year rollover. They are
 * derived from persisted history rows only, so a replay cannot mint or lose a
 * marker and a paused order never becomes a hidden state store.
 */
export function carryOverFieldMarkers(
  field: FarmState['fields'][number],
  currentYearIndex: number,
): {
  readonly unharvested: readonly string[];
  readonly pumpkinUnharvested: boolean;
  readonly dryBeanUnharvested: boolean;
  readonly plowDue: ReturnType<typeof plowObligationFromHistory>;
  readonly fieldId: string;
} {
  return {
    fieldId: field.id,
    unharvested: unharvestedHistoryMarkers(
      field.fieldHistory,
      currentYearIndex,
    ),
    pumpkinUnharvested: hasUnharvestedHistoryMarker(
      field.fieldHistory,
      'pumpkin',
      currentYearIndex,
    ),
    dryBeanUnharvested: hasUnharvestedHistoryMarker(
      field.fieldHistory,
      'dry_bean',
      currentYearIndex,
    ),
    plowDue: plowObligationFromHistory(
      field.fieldHistory,
      currentYearIndex,
      field.plowRequiredNext,
    ),
  };
}

/**
 * Hold a paused follower-planting order while its field still carries an
 * unmet root-crop plow obligation. The decision is advisory to the resume
 * path; it posts nothing and the inversion pass is the only clearing action.
 */
export function plowObligationResumeDecision(
  order: WorkOrderState,
  field: FarmState['fields'][number],
  currentYearIndex: number,
): ResumeDecision | null {
  if (order.operation !== 'plant' || !isPaused(order)) return null;
  const plow = carryOverFieldMarkers(field, currentYearIndex).plowDue;
  if (plow === null) return null;
  return {
    action: 'hold',
    code: 'FIELD_NOT_TRAFFICABLE',
    reason: `${field.id} still carries ${plow.marker} from ${plow.cropId}; book the inversion pass with start_work_order before the follower is planted`,
    enablingTool: 'start_work_order',
  };
}

/** Days a machine stays committed to a paused order before it goes stale. */
export const MACHINE_HOLD_DAYS = 5;

/** Hard cap: an order paused at or beyond this age is auto-cancelled. */
export const AUTO_CANCEL_PAUSED_DAYS = 21;

/**
 * The single auto-cancel threshold comparator.
 *
 * Both the night stale-cancel path and `autoResumeDecision` call this helper,
 * so a pause of exactly `AUTO_CANCEL_PAUSED_DAYS` days is always cancelled and
 * the read and mutating paths can never disagree by a day.
 */
export function isPastAutoCancelThreshold(daysPaused: number): boolean {
  return daysPaused >= AUTO_CANCEL_PAUSED_DAYS;
}

/**
 * Hard cap: an order this many days past its due day is auto-cancelled by
 * the Night pass. Mirrors `AUTO_CANCEL_PAUSED_DAYS` so stalled queued work
 * cannot sit in the queue forever behind a permanent bump.
 */
export const OVERDUE_AUTO_CANCEL_DAYS = 21;

/**
 * Bump budget: the Night pass raises an overdue order's priority by one per
 * night only while fewer than this many overdue bumps have been applied. The
 * bump is a visibility boost, not a runaway — once the budget is spent the
 * order keeps its (elevated) priority until it dispatches or the
 * `OVERDUE_AUTO_CANCEL_DAYS` horizon cancels it.
 */
export const OVERDUE_BUMP_CAP = 7;

/**
 * The published, closed set of resume gates an order may carry.
 *
 * Keys are snake_case exactly as published in rule 5; anything outside
 * this set is rejected rather than silently ignored.
 */
export interface ResumeConditions {
  readonly min_soil_temp?: number;
  readonly max_soil_moisture?: number;
  readonly wind_below?: number;
  readonly no_rain_next_ticks?: number;
  readonly smoke_index_max?: number;
  readonly lightning_clear?: boolean;
}

/** Observed field conditions checked against an order's resume gates. */
export interface ObservedConditions {
  readonly soilTempC: number;
  readonly soilMoistureMm: number;
  readonly windMps: number;
  readonly rainNextTicks: number;
  readonly smokeIndex?: number;
  readonly lightningWindow?: boolean;
}

const RESUME_CONDITION_KEYS = [
  'min_soil_temp',
  'max_soil_moisture',
  'wind_below',
  'no_rain_next_ticks',
  'smoke_index_max',
  'lightning_clear',
] as const;

/** Validates and normalises a resume-conditions object from tool input. */
export function parseResumeConditions(input: unknown): ResumeConditions {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('resume conditions must be an object');
  }
  const record = input as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (!(RESUME_CONDITION_KEYS as readonly string[]).includes(key)) {
      throw new RangeError(`unsupported resume condition: ${key}`);
    }
  }
  const parsed: Record<string, number | boolean> = {};
  for (const key of RESUME_CONDITION_KEYS) {
    const value = record[key];
    if (value === undefined) continue;
    if (key === 'lightning_clear') {
      if (typeof value !== 'boolean') {
        throw new RangeError(
          'resume condition lightning_clear must be a boolean',
        );
      }
    } else if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new RangeError(`resume condition ${key} must be a finite number`);
    } else {
      const inRange =
        key === 'min_soil_temp'
          ? value >= -50 && value <= 50
          : key === 'max_soil_moisture'
            ? value >= 0 && value <= 1000
            : key === 'wind_below'
              ? value >= 0 && value <= 100
              : key === 'no_rain_next_ticks'
                ? value >= 0 && value <= 365
                : key === 'smoke_index_max'
                  ? value >= 0 && value <= 100
                  : true;
      if (!inRange) {
        throw new RangeError(
          `resume condition ${key} is outside its valid range`,
        );
      }
    }
    parsed[key] = value;
  }
  return parsed as ResumeConditions;
}

/** Attaches resume gates to a work order, replacing any previous gates. */
export function setResumeConditions(
  order: WorkOrderState,
  input: unknown,
): WorkOrderState {
  return { ...order, resumeConditions: parseResumeConditions(input) };
}

/** Removes resume gates from a work order. */
export function clearResumeConditions(order: WorkOrderState): WorkOrderState {
  if (order.resumeConditions === undefined) return order;
  const next = { ...order };
  delete (next as { resumeConditions?: ResumeConditions }).resumeConditions;
  return next;
}

/**
 * Reports whether every attached resume gate is satisfied.
 *
 * An order without gates is only limited by its window and bindings, so it
 * always passes.
 */
export function resumeConditionsMet(
  order: WorkOrderState,
  observed: ObservedConditions,
): boolean {
  const conditions = order.resumeConditions;
  if (conditions === undefined) return true;
  requireObserved(observed);
  if (
    conditions.min_soil_temp !== undefined &&
    observed.soilTempC < conditions.min_soil_temp
  ) {
    return false;
  }
  if (
    conditions.max_soil_moisture !== undefined &&
    observed.soilMoistureMm > conditions.max_soil_moisture
  ) {
    return false;
  }
  if (
    conditions.wind_below !== undefined &&
    observed.windMps >= conditions.wind_below
  ) {
    return false;
  }
  if (
    conditions.no_rain_next_ticks !== undefined &&
    observed.rainNextTicks > conditions.no_rain_next_ticks
  ) {
    return false;
  }
  if (
    conditions.smoke_index_max !== undefined &&
    (observed.smokeIndex ?? 0) > conditions.smoke_index_max
  ) {
    return false;
  }
  if (
    conditions.lightning_clear === true &&
    (observed.lightningWindow ?? false)
  ) {
    return false;
  }
  return true;
}

/** Pause kinds accepted by `pauseWorkOrder` and published by pause tools. */
export type PausedKind = 'weather' | 'operator' | 'zone_blocked';
const WEATHER_PAUSE_TERMS = [
  'weather',
  'storm',
  'rain',
  'snow',
  'hail',
  'frost',
  'blizzard',
  'wind',
  'flood',
  'drought',
  'heat',
  'ice',
] as const;

const ZONE_PAUSE_TERMS = [
  'zone',
  'blocked',
  'access',
  'locked',
  'fenced',
  'gate',
] as const;

/** True when a tool-supplied pause kind is one of the published three. */
export function isPausedKind(value: unknown): value is PausedKind {
  return (
    typeof value === 'string' &&
    (value === 'weather' || value === 'operator' || value === 'zone_blocked')
  );
}

/**
 * Maps a caller's pause reason to a pause kind.
 *
 * Weather and zone terms select the auto-resumable pause classes; every other
 * reason (including `machine breakdown` and `machine refuel`) stays an
 * operator pause so existing recovery paths keep working. Pause tools use this
 * instead of passing the literal `'operator'`.
 */
export function pausedKindForReason(reason: string | undefined): PausedKind {
  const normalised = (reason ?? '').trim().toLowerCase();
  if (WEATHER_PAUSE_TERMS.some((term) => normalised.includes(term))) {
    return 'weather';
  }
  if (ZONE_PAUSE_TERMS.some((term) => normalised.includes(term))) {
    return 'zone_blocked';
  }
  return 'operator';
}

/** True for any paused status (weather, operator, or zone-blocked). */
export function isPaused(order: WorkOrderState): boolean {
  return (
    order.status === 'paused_weather' ||
    order.status === 'paused_operator' ||
    order.status === 'paused_zone_blocked'
  );
}

/** Pausable order kinds sharing one cancel-instead-of-complete path. */
export type PausableCancelKind = 'plant' | 'harvest' | 'zone_commit' | 'other';

/**
 * Classifies an order for the shared cancel-parity path. Planting, harvest
 * and zone-commit (zoned) orders all route through `autoResumeDecision` +
 * `isPastAutoCancelThreshold`; the kind only labels the cancellation while
 * the cap and the cancel-instead-of-complete rule stay identical.
 */
export function cancelParityKindForOrder(
  order: WorkOrderState,
): PausableCancelKind {
  if (order.operation === 'plant') return 'plant';
  if (order.operation === 'harvest') return 'harvest';
  if (order.zoneId !== undefined || order.zones !== undefined) {
    return 'zone_commit';
  }
  return 'other';
}

/**
 * True for every pausable kind: parity means no kind completes or backfills
 * coverage past the cap — planting, harvest and zone-commit all cancel.
 */
export function isPausableCancelKind(kind: PausableCancelKind): boolean {
  return (
    kind === 'plant' ||
    kind === 'harvest' ||
    kind === 'zone_commit' ||
    kind === 'other'
  );
}

/**
 * Returns how many days an order has been paused (0 when not paused).
 *
 * With `currentYearIndex` supplied the age crosses year boundaries using
 * absolute run days. The two-argument form keeps the legacy same-crop-year
 * subtraction for callers/tests that do not know the current year.
 */
export function pausedDays(
  order: WorkOrderState,
  currentDay: number,
  currentYearIndex?: number,
): number {
  if (!Number.isSafeInteger(currentDay) || currentDay < 0) {
    throw new RangeError('current day must be a non-negative safe integer');
  }
  // Legacy/restored orders may carry an absent year index with a set day;
  // treat it like the two-argument same-crop-year form instead of yielding NaN.
  if (order.pausedDay == null) return 0;
  if (order.pausedYearIndex == null || currentYearIndex === undefined) {
    return Math.max(0, currentDay - order.pausedDay);
  }
  return Math.max(
    0,
    absoluteRunDay(currentYearIndex, currentDay) -
      absoluteRunDay(order.pausedYearIndex, order.pausedDay),
  );
}

/** Reports whether a paused order has passed the machine-hold window. */
export function isStale(
  order: WorkOrderState,
  currentDay: number,
  currentYearIndex?: number,
): boolean {
  if (!isPaused(order)) {
    return false;
  }
  return pausedDays(order, currentDay, currentYearIndex) > MACHINE_HOLD_DAYS;
}

/**
 * Releases the machine of an order whose hold has expired.
 *
 * The order stays paused (it is still the agent's to resume) but loses its
 * machine binding, so resuming it requires a compatible free machine again.
 */
export function releaseStaleMachine(
  order: WorkOrderState,
  currentDay: number,
  currentYearIndex?: number,
): WorkOrderState {
  if (
    !isStale(order, currentDay, currentYearIndex) ||
    order.machineId === null
  ) {
    return order;
  }
  return { ...order, machineId: null, stale: true };
}

/**
 * Re-binds a stale paused order to a free compatible machine.
 *
 * `releaseStaleMachine` drops the binding once the hold expires; this is the
 * way back — a stale, machine-less pause claims a free machine so
 * `resumeWorkOrder` can proceed. Returns the order unchanged when it is not
 * a stale machine-less pause (nothing to hand over).
 */
export function reassignStaleMachine(
  order: WorkOrderState,
  machineId: string,
  currentDay: number,
  currentYearIndex?: number,
): WorkOrderState {
  if (!isPaused(order)) {
    throw new TypeError(`cannot reassign a ${order.status} work order`);
  }
  if (machineId.length === 0) {
    throw new RangeError('machine id must be non-empty');
  }
  if (
    !isStale(order, currentDay, currentYearIndex) ||
    order.machineId !== null
  ) {
    return order;
  }
  return { ...order, machineId, stale: true };
}

/**
 * Carry-over bookkeeping for an owner pause while the owner is unavailable.
 *
 * Keeps the original pause stamp so the auto-cancel TTL keeps ageing; only a
 * recovered owner clears the exhausted reason. Returns the same reference when
 * nothing changes, so a Night pass over an exhausted owner writes nothing.
 */
export function carryOverOwnerPause(
  order: WorkOrderState,
  ownerUnavailable: boolean,
): WorkOrderState {
  if (
    order.operatorId !== 'W-owner' ||
    order.status !== 'paused_operator' ||
    order.pausedReason !== 'operator_exhausted'
  ) {
    return order;
  }
  return ownerUnavailable
    ? order
    : { ...order, pausedReason: 'owner recovered' };
}

/**
 * Releases the operator of a paused order at day close.
 *
 * People go home: a weather pause never keeps an operator bound overnight,
 * while machine bindings persist until the hold expires.
 */
export function nightlyOperatorRelease(order: WorkOrderState): WorkOrderState {
  if (!isPaused(order)) {
    return order;
  }
  if (order.operatorId === null) return order;
  return { ...order, operatorId: null };
}

/** Sets an explicit priority; resume order follows priority, age, then id. */
export function reorderWorkOrder(
  order: WorkOrderState,
  priority: number,
): WorkOrderState {
  if (!Number.isSafeInteger(priority)) {
    throw new RangeError('priority must be a safe integer');
  }
  if (priority === order.priority) return order;
  return { ...order, priority };
}

/** Ranks paused orders for automatic resumption: priority, age, then id. */
export function sortPausedOrdersForResume(
  orders: readonly WorkOrderState[],
): WorkOrderState[] {
  return sortWorkOrders(orders.filter((order) => isPaused(order)));
}

/**
 * Returns the first forecast tick at which the order's gates are satisfied.
 *
 * `null` means the supplied forecast never clears the order, which is what the
 * briefing reports as "no predicted clear tick".
 */
export function predictedClearTick(
  order: WorkOrderState,
  forecast: readonly {
    readonly tick: number;
    readonly observed: ObservedConditions;
  }[],
): number | null {
  const ordered = [...forecast].sort((left, right) => left.tick - right.tick);
  for (const entry of ordered) {
    if (!Number.isSafeInteger(entry.tick) || entry.tick < 0) {
      throw new RangeError('forecast ticks must be non-negative safe integers');
    }
    if (resumeConditionsMet(order, entry.observed)) return entry.tick;
  }
  return null;
}

/**
 * Whole days an order is past its due day (0 when undated or not yet due).
 *
 * Pure; the Night pass uses it for both the bump budget and the
 * auto-cancel horizon.
 */
export function overdueDays(
  order: WorkOrderState,
  currentDay: number,
  currentYearIndex?: number,
): number {
  if (!Number.isSafeInteger(currentDay) || currentDay < 1) {
    throw new RangeError('current day must be a positive safe integer');
  }
  if (order.dueDay === null) return 0;
  if (currentYearIndex === undefined) {
    return Math.max(0, currentDay - order.dueDay);
  }
  const due = absoluteDueDay(order);
  if (due === null) return 0;
  return Math.max(0, absoluteRunDay(currentYearIndex, currentDay) - due);
}

/**
 * True when a non-terminal dated order is overdue and has aged past the
 * auto-cancel horizon. Terminal orders are never due for cancellation.
 */
export function overdueCancelDue(
  order: WorkOrderState,
  currentDay: number,
  currentYearIndex?: number,
): boolean {
  return (
    isOverdue(order, currentDay, currentYearIndex) &&
    overdueDays(order, currentDay, currentYearIndex) > OVERDUE_AUTO_CANCEL_DAYS
  );
}

/**
 * True while a dated order's agronomic window is still open, compared on
 * absolute run days so it cannot re-open after the year boundary.
 */
export function resumeWindowOpen(
  order: WorkOrderState,
  currentDay: number,
  currentYearIndex?: number,
): boolean {
  if (order.dueDay === null) return true;
  if (currentYearIndex === undefined) return currentDay <= order.dueDay;
  const due = absoluteDueDay(order);
  if (due === null) return true;
  return absoluteRunDay(currentYearIndex, currentDay) <= due;
}

/** Outcome of re-validating a paused order before it may resume. */
export type ResumeDecision =
  | { readonly action: 'resume' }
  | {
      readonly action: 'hold';
      readonly code:
        | 'WORK_ORDER_PAUSED'
        | 'NO_OPERATOR'
        | 'FIELD_NOT_TRAFFICABLE'
        | 'SMOKE_RESTRICTED'
        | 'LIGHTNING_WINDOW';
      readonly reason: string;
      readonly enablingTool?: string;
      readonly restartDelayHours?: number;
      readonly resumeAfterTick?: number;
    }
  | {
      readonly action: 'cancel';
      readonly code: 'WEATHER_WINDOW_CLOSED';
      readonly reason: string;
      /** Cost already spent on the order, booked on cancellation. */
      readonly sunkCostCents: number;
    };

/** Everything re-validation needs to decide whether a paused order may resume. */
export interface ResumeDecisionContext {
  readonly currentDay: number;
  readonly currentTick?: number;
  /** Crop year of `currentDay`; required to age pauses across boundaries. */
  readonly currentYearIndex?: number;
  /** Whether the agronomic window is still open. */
  readonly windowOpen: boolean;
  /**
   * Field behind the order, when the caller has resolved it. Supplying it lets
   * a paused follower plant with an open plow duty be held instead of resumed.
   */
  readonly field?: FarmState['fields'][number];
  readonly operatorAvailable: boolean;
  /** Field conditions, checked only when the order carries gates. */
  readonly observed?: ObservedConditions;
  /** Pause kind that deliberately permits an automatic operator-pause resume. */
  readonly allowOperatorResume?: boolean;
  /**
   * Pausable kind for the shared cancel-parity path. Planting, harvest and
   * zone-commit orders share the cancel-instead-of-complete rule; when
   * absent it is derived from the order. Per-kind handling labels the
   * cancellation only — the cap never differs by kind.
   */
  readonly cancelKind?: PausableCancelKind;
  /** Unit cost of the work already committed, used for the sunk-cost booking. */
  readonly sunkCostPerAcre?: number;
  /** Cached-seam work-window verdict for outdoor crew work. */
  readonly workWindow?: {
    readonly code: string;
    readonly enablingTool: string;
    readonly restartDelayHours: number;
  };
}

/**
 * Re-validates a paused order before any automatic or agent resume.
 *
 * Order matters: the 21-day cap and a closed window cancel the order (booking
 * the sunk cost), an operator pause is never auto-resumed, unmet gates and a
 * missing operator hold it, and only then does it resume.
 *
 * Late-start invariant: a replanted stand persists its late start in
 * `plantingDay`/`plantingYear`, and the yield/settlement scar flows through
 * the persisted `plantingFitness` and the remaining GDD window. No separate
 * day/GDD debit object is persisted or posted because canonical spec 24
 * section 7 prices lateness solely through `plantingFitness` (a second debit
 * would double-count), so the scar survives replay and rollover through
 * persisted state alone.
 */
export function autoResumeDecision(
  order: WorkOrderState,
  context: ResumeDecisionContext,
): ResumeDecision {
  if (!isPaused(order)) {
    throw new TypeError(`cannot re-validate a ${order.status} work order`);
  }
  const sunkCostCents = Math.max(
    0,
    Math.round(order.acres * (context.sunkCostPerAcre ?? 0)),
  );
  const daysPaused = pausedDays(
    order,
    context.currentDay,
    context.currentYearIndex,
  );
  // Single cancel path: planting, harvest and zone-commit orders share this
  // cap check, so no kind completes or backfills coverage past the cap.
  const cancelKind = context.cancelKind ?? cancelParityKindForOrder(order);

  if (
    isPastAutoCancelThreshold(daysPaused) &&
    isPausableCancelKind(cancelKind)
  ) {
    return {
      action: 'cancel',
      code: 'WEATHER_WINDOW_CLOSED',
      reason: `paused ${daysPaused} days, past the ${AUTO_CANCEL_PAUSED_DAYS}-day cap`,
      sunkCostCents,
    };
  }
  const restartDelayHours = context.workWindow?.restartDelayHours ?? 0;
  const resumeAfterTick =
    context.currentTick !== undefined && restartDelayHours > 0
      ? context.currentTick +
        Math.ceil((restartDelayHours / 24) * PHASES_PER_DAY)
      : undefined;
  if (
    context.workWindow !== undefined &&
    context.workWindow.code !== 'OK' &&
    (context.workWindow.code === 'SMOKE_RESTRICTED' ||
      context.workWindow.code === 'LIGHTNING_WINDOW' ||
      context.workWindow.code === 'TRAFFICABILITY')
  ) {
    return {
      action: 'hold',
      code:
        context.workWindow.code === 'LIGHTNING_WINDOW'
          ? 'LIGHTNING_WINDOW'
          : context.workWindow.code === 'TRAFFICABILITY'
            ? 'FIELD_NOT_TRAFFICABLE'
            : 'SMOKE_RESTRICTED',
      reason: `work window closed: ${context.workWindow.code}`,
      enablingTool: context.workWindow.enablingTool,
      restartDelayHours,
      ...(resumeAfterTick === undefined ? {} : { resumeAfterTick }),
    };
  }
  if (!context.windowOpen) {
    return {
      action: 'cancel',
      code: 'WEATHER_WINDOW_CLOSED',
      reason: 'agronomic window closed while the order was paused',
      sunkCostCents,
    };
  }
  if (context.field !== undefined && context.currentYearIndex !== undefined) {
    const plowHold = plowObligationResumeDecision(
      order,
      context.field,
      context.currentYearIndex,
    );
    if (plowHold !== null) return plowHold;
  }
  if (
    order.status === 'paused_operator' &&
    context.allowOperatorResume !== true
  ) {
    return {
      action: 'hold',
      code: 'WORK_ORDER_PAUSED',
      reason: 'operator pauses are never resumed automatically',
    };
  }
  if (order.resumeConditions !== undefined && context.observed === undefined) {
    return {
      action: 'hold',
      code: 'FIELD_NOT_TRAFFICABLE',
      reason: 'observed conditions are required to re-validate resume gates',
    };
  }
  if (
    context.observed !== undefined &&
    !resumeConditionsMet(order, context.observed)
  ) {
    return {
      action: 'hold',
      code: 'FIELD_NOT_TRAFFICABLE',
      reason: 'resume conditions are not met',
    };
  }
  if (!context.operatorAvailable) {
    return {
      action: 'hold',
      code: 'NO_OPERATOR',
      reason: 'no certified operator is free',
    };
  }
  return { action: 'resume' };
}

/**
 * Applies a `cancel` resume decision to state.
 *
 * The order is terminal-cancelled, the reason becomes an agent-visible notice,
 * and any priced sunk cost is booked (`losses` debit / `cash` credit) with a
 * deterministic notice id. Zero-cost decisions leave the ledger untouched so
 * standard/no-op runs stay bit-identical.
 */
export function applyResumeCancel(
  state: FarmState,
  order: WorkOrderState,
  reason: string,
  clock: SimClock,
  sunkCostCents: number,
): FarmState {
  const cancelled = cancelWorkOrder(order, reason);
  const cleanedState = restoreTransplantBatchAfterAbandonedPlanting(
    state,
    order,
  );
  const cost = Math.max(0, Math.round(sunkCostCents));
  const ledger =
    cost > 0
      ? postLedgerEntry(
          state.ledger,
          clock,
          `${order.id} cancelled: ${reason}`,
          [
            { accountId: 'losses', direction: 'debit', amountCents: cost },
            { accountId: 'cash', direction: 'credit', amountCents: cost },
          ],
        )
      : state.ledger;
  return {
    ...cleanedState,
    ledger,
    workOrders: cleanedState.workOrders.map((candidate) =>
      candidate.id === order.id ? cancelled : candidate,
    ),
    notices: [
      ...cleanedState.notices,
      {
        id: uniqueNoticeId(
          `RESUME-CANCEL-${clock.yearIndex}-${clock.day}-${order.id}`,
          cleanedState.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'WEATHER_WINDOW_CLOSED',
        message: `${order.id} auto-cancelled: ${reason}`,
      },
    ],
  };
}

/** Resumes every eligible order in the published resume order. */
export function autoResumePlan(
  orders: readonly WorkOrderState[],
  contextFor: (order: WorkOrderState) => ResumeDecisionContext,
): { readonly order: WorkOrderState; readonly decision: ResumeDecision }[] {
  return sortPausedOrdersForResume(orders).map((order) => ({
    order,
    decision: autoResumeDecision(order, contextFor(order)),
  }));
}

/** Telemetry the Morning briefing logs for paused-order management. */
export interface ResumeTelemetry {
  readonly resumeCount: number;
  readonly idleWhilePausedHours: number;
  readonly priorityOverrides: number;
  /** Paused orders the night re-validation marked eligible to resume. */
  readonly plannedResumes?: number;
}

/** Extended-systems augmentation for resume telemetry (additive, optional). */
declare module '../state/types.ts' {
  interface ExtendedSystemsState {
    readonly resumeTelemetry?: ResumeTelemetry;
  }
}

/** Starts an empty telemetry accumulator. */
export function createResumeTelemetry(): ResumeTelemetry {
  return { resumeCount: 0, idleWhilePausedHours: 0, priorityOverrides: 0 };
}

/** Records a completed automatic or agent resume. */
export function recordResume(
  telemetry: ResumeTelemetry,
  order: WorkOrderState,
): ResumeTelemetry {
  if (order.status !== 'active') {
    throw new TypeError('only an active order counts as a resume');
  }
  return { ...telemetry, resumeCount: telemetry.resumeCount + 1 };
}

/** Records hours an order spent paused while its machine stayed bound. */
export function recordIdlePausedHours(
  telemetry: ResumeTelemetry,
  hours: number,
): ResumeTelemetry {
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError('idle hours must be finite and non-negative');
  }
  return {
    ...telemetry,
    idleWhilePausedHours: telemetry.idleWhilePausedHours + hours,
  };
}

/** Records an explicit priority override made by the agent. */
export function recordPriorityOverride(
  telemetry: ResumeTelemetry,
  order: WorkOrderState,
  previousPriority: number,
): ResumeTelemetry {
  if (order.priority === previousPriority) return telemetry;
  return { ...telemetry, priorityOverrides: telemetry.priorityOverrides + 1 };
}

/** Require observed. */
function requireObserved(observed: ObservedConditions): void {
  const values = [
    observed.soilTempC,
    observed.soilMoistureMm,
    observed.windMps,
    observed.rainNextTicks,
  ];
  if (values.some((value) => !Number.isFinite(value))) {
    throw new RangeError('observed conditions must be finite');
  }
  if (
    observed.smokeIndex !== undefined &&
    !Number.isFinite(observed.smokeIndex)
  ) {
    throw new RangeError('observed smoke index must be finite');
  }
}
