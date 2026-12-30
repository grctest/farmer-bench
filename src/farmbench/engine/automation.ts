/** Executes standing Night rules against existing engine seams. */
import { PHASES_PER_DAY } from '../core/calendar.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import {
  AUTOMATION_ASSET_PROFILES,
  type AutomationAssetState,
  assetForRule,
  assetsForRuleKind,
  automationLabourHoursForState,
  automationLoadKw,
  automationLoadWithinBackup,
  boundAssetIdsForRules,
  chargeAutomationAnnualMaintenance,
  useAutomationAsset,
} from './automation-assets.ts';
import {
  type AutomationEffectNote,
  type AutomationEffectResult,
  applyAutomationEffect,
} from './automation-effects.ts';
import type { SimClock } from './clock.ts';
import { DIRECT_LABOUR_CENTS_PER_HOUR } from './direct-channels.ts';
import { advanceInfrastructureNight } from './infrastructure-assets.ts';
import { workerAvailable } from './labor.ts';
import { FIELD_WORK_MIN_SKILL } from './labour-ramp.ts';
import { accountBalanceCents, payOrAccrue, postLedgerEntry } from './ledger.ts';
import { planOperation } from './physics.ts';
import { advancePowerNight, powerAvailable } from './power-system.ts';
import { advanceProtectedNight } from './protected-cultivation.ts';
import { autoActivateIrrigationEnabled } from './run-config.ts';
import { isPastAutoCancelThreshold } from './scheduler/carry-over.ts';
import {
  activateWorkOrder,
  boundOperatorIds,
  cancelWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from './scheduler/work-orders.ts';
import { runoffForField, waterStress } from './soil.ts';
import type { FarmState } from './state/types.ts';
import { drainageNightEffects } from './tile-drainage.ts';
import {
  collectionMissed,
  SPILL_REPORT_THRESHOLD_QUANTITY,
  spillHoursElapsed,
  spillReportable,
  spillResponseMet,
  WASTE_COLLECTION_INTERVAL_DAYS,
  WASTE_DUTY_KINDS,
  WASTE_INSPECTION_SAMPLE_SIZE,
  type WasteDutyKind,
  wasteInspectionOutcome,
} from './waste-system.ts';
import { controlledDrainageRetention } from './water-operations.ts';
import { dailyWeather, weatherForStateRead } from './weather.ts';
import { WORKER_SPECIALTIES } from './workforce.ts';

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly lastAutomationNight?: {
      readonly yearIndex: number;
      readonly day: number;
      readonly executions: readonly AutomationExecution[];
    };
  }
}

declare module './state/record-state.ts' {
  interface NoticeState {
    readonly enablingTool?: string;
    readonly activationTargetId?: string;
    readonly fieldId?: string;
  }
}

export interface AutomationExecution {
  readonly ruleId: string;
  readonly kind: string;
  readonly applied: boolean;
  readonly reason: string;
  readonly enablingTool?: 'activate_work_order';
  readonly activationTargetId?: string;
  readonly fieldId?: string;
}

function freeQualifiedIrrigationOperator(state: FarmState): string | undefined {
  const bound = new Set(boundOperatorIds(state.workOrders));
  const candidates = [
    'W-owner',
    ...(state.labour?.workers ?? [])
      .filter((worker) => worker.employed)
      .map((worker) => worker.id),
  ];
  return candidates.find((operatorId) => {
    if (bound.has(operatorId)) return false;
    if (operatorId === 'W-owner') {
      return (state.extendedSystems?.wellbeing?.fatigue ?? 0) < 90;
    }
    const worker = state.labour?.workers.find(
      (candidate) => candidate.id === operatorId,
    );
    if (worker === undefined || !workerAvailable(worker, 1)) return false;
    const seam = state.workerSeams?.find(
      (entry) => entry.workerId === operatorId,
    );
    return (
      (seam?.specialty === undefined ||
        seam.specialty === 'machine_operator') &&
      worker.skill >=
        Math.max(
          FIELD_WORK_MIN_SKILL,
          WORKER_SPECIALTIES.machine_operator.minSkill,
        )
    );
  });
}

/**
 * Real pivot machine able to work one field's irrigation order, if any.
 * Purpose: auto-activation must bind a dispatchable machine, never the
 * automation asset id (which the scheduler pauses as unavailable in the same
 * tick). Owner: automation Night loop; Sync: the installed-field stamp is the
 * same one the scheduler capability gate reads.
 */
function irrigationPivotFor(
  state: FarmState,
  fieldId: string,
): FarmState['machinery']['machines'][number] | undefined {
  const claimed = new Set(
    state.workOrders
      .filter(
        (order) =>
          order.machineId !== null &&
          (order.status === 'active' ||
            order.status === 'queued' ||
            order.status === 'reserved'),
      )
      .map((order) => order.machineId as string),
  );
  return state.machinery.machines.find(
    (machine) =>
      machine.equipmentId === 'irrigation_pivot' &&
      machine.outOfService !== true &&
      machine.condition > 0 &&
      (machine.installedFieldId === undefined ||
        machine.installedFieldId === fieldId) &&
      !claimed.has(machine.machineId),
  );
}

/** Effect notes that report a deliberate no-op rather than real work. */
const NO_OP_EFFECT_CODES: ReadonlySet<string> = new Set([
  'AUTOMATION_NO_FEED',
  'AUTOMATION_FEED_HELD',
  'AUTOMATION_NO_HERD',
  'AUTOMATION_NO_PIVOT',
  'AUTOMATION_NO_CASH',
  'AUTOMATION_NO_DRYER',
  'AUTOMATION_NO_DRYER_FUEL',
  'AUTOMATION_DRYER_UNSERVICED',
  'AUTOMATION_NO_MANURE_STORAGE',
  'AUTOMATION_VENTILATION_IDLE',
  'AUTOMATION_SECURITY_MONITORED',
  'AUTOMATION_GENERATOR_READY',
]);

/** Appends a bounded, uniquely identified notice to a state. */
function appendAutomationNotice(
  state: FarmState,
  clock: SimClock,
  code: string,
  message: string,
  idPrefix: string,
  enablingTool?: string,
): FarmState {
  return {
    ...state,
    notices: [
      ...state.notices,
      {
        id: uniqueNoticeId(
          `${idPrefix}-${clock.yearIndex}-${clock.day}`,
          state.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code,
        message,
        ...(enablingTool === undefined ? {} : { enablingTool }),
      },
    ],
  };
}

/**
 * Turns one asset effect into bounded notices. The asset id is part of the
 * id prefix so two same-kind assets cannot collide and crash the Night tick.
 */
function applyAssetEffect(
  effectState: FarmState,
  effect: AutomationEffectResult,
  clock: SimClock,
  assetId: string,
): FarmState {
  let next = effectState;
  for (const note of effect.notes) {
    next = appendAutomationNotice(
      next,
      clock,
      note.code,
      note.message,
      `NOTICE-AUTO-EFFECT-${assetId}-${note.code}`,
      note.enablingTool,
    );
  }
  return next;
}

/**
 * Runs one asset for the Night, charging wear only when it did real work.
 *
 * The effect is evaluated first: an idle feeder with no herd/feed, an empty
 * collector or a dry pivot produces no notes (or only a no-op note), and an
 * idle asset keeps its condition for the next night.
 */
function executeAutomationAsset(
  state: FarmState,
  asset: AutomationAssetState,
  clock: SimClock,
  seed?: string,
): {
  readonly state: FarmState;
  readonly notes: readonly AutomationEffectNote[];
  readonly didWork: boolean;
} {
  const effect = applyAutomationEffect(
    state,
    asset.kind,
    clock,
    asset.linkedId,
    seed,
  );
  let next = applyAssetEffect(effect.state, effect, clock, asset.id);
  const carriedOutage =
    asset.kind === 'generator_auto_transfer' &&
    state.extendedSystems?.power?.gridUp === false;
  const monitoredCamera =
    asset.kind === 'security_camera' && powerAvailable(state);
  const didWork =
    effect.state !== state ||
    effect.notes.some(
      (note) =>
        !NO_OP_EFFECT_CODES.has(note.code) ||
        (note.code === 'AUTOMATION_GENERATOR_READY' && carriedOutage) ||
        (note.code === 'AUTOMATION_SECURITY_MONITORED' && monitoredCamera),
    );
  if (didWork) {
    const worn = useAutomationAsset(next, asset.id);
    if (worn !== undefined) next = worn.state;
  }
  return { state: next, notes: effect.notes, didWork };
}

/**
 * Books the still-required human hours of the installed automation fleet at
 * the published direct-labour rate. Purpose: make the profile labour saving a
 * real Night cost rather than an inert readout. Owner: automation Night loop;
 * Sync: hours come only from `automationLabourHoursForState`, so a profile edit
 * changes charge, notice and status together. No assets means no posting.
 */
function chargeAutomationLabourNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const labour = automationLabourHoursForState(state);
  if (labour.assetCount === 0 || labour.hoursStillRequiredPerDay <= 0) {
    return state;
  }
  const costCents = Math.round(
    labour.hoursStillRequiredPerDay * DIRECT_LABOUR_CENTS_PER_HOUR,
  );
  if (costCents <= 0) return state;
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    'Automation labour upkeep',
    [
      // Direct labour is an expense: debit the labour account, never the
      // custom-work income account that this upkeep does not earn.
      { accountId: 'labor', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
    // One charge per farm day: a replayed Night must not post the upkeep twice.
    `automation-labour-upkeep:${clock.yearIndex}:${clock.day}`,
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    notices: [
      ...state.notices,
      {
        id: uniqueNoticeId(
          `NOTICE-AUTOMATION-LABOUR-${clock.yearIndex}-${clock.day}`,
          state.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'AUTOMATION_LABOUR_UPKEEP',
        message: `Automation saved ${labour.netHoursSavedPerDay}h and still requires ${labour.hoursStillRequiredPerDay}h of hands (${costCents}c)`,
      },
    ],
  };
}

// @lat: [[environmental-systems#Environmental systems#Weather, physics and reachability]]
export interface DrainageContainmentInput {
  readonly yardRunoffTowardDitch?: boolean;
  readonly contained?: boolean;
  readonly useRunoffAuthority?: boolean;
}

/**
 * Applies the published drainage Night seam once per field: nightly pond depth
 * from live weather, plus the annual maintenance charge and condition decay on
 * the first night of the crop year. No field means no posting and no notice.
 */
function advanceDrainageNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
  containment?: DrainageContainmentInput,
): FarmState {
  if (clock.phase !== 'night') return state;
  // Share the run's regime-aware weather resolution instead of the raw
  // 'normal'-regime path, so drainage sees the same rain as agronomy.
  const weather =
    weatherForStateRead({
      seed,
      climate: state.climate,
      yearIndex: clock.yearIndex,
      day: clock.day,
    }) ?? dailyWeather(seed, clock.day);
  let annualMaintenanceCents = 0;
  let changed = false;
  const routedFieldIds: string[] = [];
  const fields = state.fields.map((field) => {
    if (field.drainage === undefined) return field;
    const runoffAuthority =
      containment?.useRunoffAuthority === true
        ? runoffForField({ field, precipMm: weather.precipMm })
        : undefined;
    const runoffNutrientLossKgHa =
      runoffAuthority === undefined
        ? undefined
        : runoffAuthority.phosphorusKgHa + runoffAuthority.potassiumKgHa;
    const drainageRetentionFactor = controlledDrainageRetention(
      field.drainage,
      clock.day,
      {
        waterMm: field.soil.waterMm + weather.precipMm,
        fieldCapacityMm: field.soil.fieldCapacityMm,
      },
    );
    const effects = drainageNightEffects(field.drainage, {
      waterMm: field.soil.waterMm,
      fieldCapacityMm: field.soil.fieldCapacityMm,
      runoffMm: weather.precipMm,
      infiltrationMmPerDay:
        field.drainage.tile?.drainageCoefficientMmPerDay ?? 0,
      rainMm: weather.precipMm,
      yardRunoffTowardDitch: containment?.yardRunoffTowardDitch ?? false,
      contained: containment?.contained ?? true,
      drainageRetentionFactor,
      currentDay: clock.day,
      ...(runoffNutrientLossKgHa === undefined
        ? {}
        : { runoffNutrientLossKgHa }),
      years: clock.day === 1 ? 1 : 0,
    });
    changed = true;
    annualMaintenanceCents += effects.annualMaintenanceCents;
    if (effects.yardRunoff.routedToDitch) routedFieldIds.push(field.id);
    // The day-1 charge buys the maintenance visit only; the annual wear from
    // roots, silt and traffic must persist instead of being cancelled by the
    // same upkeep add-back.
    return {
      ...field,
      drainage: effects.decayed,
    };
  });
  if (!changed) return state;
  let next: FarmState = { ...state, fields };
  if (clock.day === 1 && annualMaintenanceCents > 0) {
    const ledger = postLedgerEntry(
      next.ledger,
      clock,
      'Drainage annual maintenance',
      [
        {
          accountId: 'utilities',
          direction: 'debit',
          amountCents: annualMaintenanceCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: annualMaintenanceCents,
        },
      ],
    );
    next = {
      ...next,
      ledger,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      notices: [
        ...next.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-DRAINAGE-MAINTENANCE-${clock.yearIndex}`,
            next.notices,
          ),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'DRAINAGE_MAINTENANCE',
          message: `Tile and waterway maintenance charged (${annualMaintenanceCents}c)`,
        },
      ],
    };
  }
  if (routedFieldIds.length > 0) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        ...routedFieldIds.map((fieldId) => ({
          id: uniqueNoticeId(
            `NOTICE-YARD-RUNOFF-${fieldId}-${clock.yearIndex}-${clock.day}`,
            next.notices,
          ),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'YARD_RUNOFF_TO_DITCH',
          message: `Yard runoff routed to ditch on ${fieldId}; contain the yard`,
        })),
      ],
    };
  }
  return next;
}

/**
 * Runs the published waste-inspection seam from state-derived duties, misses
 * and uncontained spills. A liability is posted only when the seeded sample
 * finds a real miss or spill; absent waste state is a strict no-op.
 */
function advanceWasteInspectionNight(
  state: FarmState,
  clock: SimClock,
  seed: string,
): FarmState {
  if (clock.phase !== 'night') return state;
  const waste = state.extendedSystems?.waste;
  if (waste === undefined) return state;
  const spills = waste.spills ?? [];
  const uncontained = spills.filter((spill) => spill.containedAt === undefined);
  const lastCollectionDay = waste.lastCollectionDay;
  const lastCollectionYearIndex = waste.lastCollectionYearIndex;
  const collectionOverdue =
    lastCollectionDay !== undefined &&
    lastCollectionYearIndex !== undefined &&
    collectionMissed(
      clock.day,
      lastCollectionDay + WASTE_COLLECTION_INTERVAL_DAYS,
      clock.yearIndex,
      lastCollectionYearIndex,
    );
  // Reportability and response hours are state-derived: a recorded spill whose
  // quantity crosses the published threshold must be reported, and containment
  // inside the published window is the only way to meet that duty.
  const reportable = uncontained.filter((spill) =>
    spillReportable(spill.quantity, SPILL_REPORT_THRESHOLD_QUANTITY),
  );
  const lateResponse = uncontained.some((spill) => {
    if (spill.containedAt === undefined) {
      return !spillResponseMet(spillHoursElapsed(spill.recordedAt, clock));
    }
    return !spillResponseMet(
      spillHoursElapsed(spill.recordedAt, spill.containedAt),
    );
  });
  const missed: WasteDutyKind[] = [];
  if (collectionOverdue) missed.push('container_return');
  if (uncontained.length > 0) missed.push('spill_cleanup');
  const spillSize = uncontained.reduce(
    (total, spill) => total + Math.max(0, spill.quantity),
    0,
  );
  if (missed.length === 0 && spillSize === 0) return state;
  const outcome = wasteInspectionOutcome({
    duties: WASTE_DUTY_KINDS,
    missed,
    seed,
    day: clock.day,
    sampleSize: WASTE_INSPECTION_SAMPLE_SIZE,
    spillSize,
  });
  const fineCents = outcome.liabilityCents;
  let next = state;
  if (fineCents > 0) {
    const ledger = payOrAccrue(
      next.ledger,
      clock,
      'Waste inspection liability',
      'fines',
      fineCents,
    );
    next = {
      ...next,
      ledger,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    };
  }
  return {
    ...next,
    notices: [
      ...next.notices,
      {
        id: uniqueNoticeId(
          `NOTICE-WASTE-INSPECTION-${clock.yearIndex}-${clock.day}`,
          next.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'WASTE_INSPECTION',
        message:
          `Waste inspection sampled ${outcome.sampled.length} duties; ` +
          `${outcome.missedInSample} missed, standing ${outcome.standingHit}, ` +
          `liability ${fineCents}c (reportable ${reportable.length}, late response ${lateResponse})`,
      },
    ],
  };
}

/** Applies enabled Night rules, returning the next state and execution log. */
// @lat: [[scheduler#Work scheduling#Standing night automations]]
// @lat: [[land-water#Land, leases, and water#Drainage]]
export function runNightAutomations(
  state: FarmState,
  clock: SimClock,
  seed: string = 'farmbench',
  containment?: DrainageContainmentInput,
): {
  readonly state: FarmState;
  readonly executions: readonly AutomationExecution[];
} {
  let next = advanceInfrastructureNight(state, clock, seed);
  next = advanceDrainageNight(next, clock, seed, containment);
  next = advanceWasteInspectionNight(next, clock, seed);
  next = chargeAutomationAnnualMaintenance(next, clock);
  next = chargeAutomationLabourNight(next, clock);
  const rules = state.automation?.rules ?? [];
  const executions: AutomationExecution[] = [];
  const wornAssets = new Set<string>();
  // One power-failure notice per Night covers every rule/asset it disabled
  // (GAT-12); each failure still appears in the execution log.
  let powerNoticeEmitted = false;
  for (const rule of rules) {
    if (!rule.enabled) continue;
    if (rule.kind === 'irrigation_timer') {
      const controller = assetForRule(
        next,
        rule.kind,
        rule.fieldId,
        rule.assetId,
      );
      if (controller !== undefined && !wornAssets.has(controller.id)) {
        if (powerAvailable(next) && automationLoadWithinBackup(next)) {
          const tuned = executeAutomationAsset(next, controller, clock, seed);
          next = tuned.state;
          wornAssets.add(controller.id);
          executions.push({
            ruleId: `asset:${controller.id}`,
            kind: controller.kind,
            applied: tuned.didWork,
            reason: `asset_executed:${controller.kind}`,
          });
        }
      }
      const field = next.fields.find(
        (candidate) => candidate.id === rule.fieldId,
      );
      if (field === undefined) {
        executions.push({
          ruleId: rule.id,
          kind: rule.kind,
          applied: false,
          reason: 'field_missing',
        });
        continue;
      }
      const threshold = rule.triggerPct ?? 40;
      const moisturePct = (1 - waterStress(field.soil)) * 100;
      if (moisturePct >= threshold) {
        executions.push({
          ruleId: rule.id,
          kind: rule.kind,
          applied: false,
          reason: 'above_threshold',
        });
        continue;
      }
      const stale = next.workOrders.filter(
        (workOrder) =>
          workOrder.fieldId === field.id &&
          workOrder.operation === 'irrigate_run' &&
          workOrder.status === 'proposed' &&
          isPastAutoCancelThreshold(
            Math.floor((clock.ticks - workOrder.createdTick) / PHASES_PER_DAY),
          ),
      );
      if (stale.length > 0) {
        const staleIds = new Set(stale.map((workOrder) => workOrder.id));
        next = {
          ...next,
          workOrders: next.workOrders.map((workOrder) =>
            staleIds.has(workOrder.id)
              ? cancelWorkOrder(workOrder, 'automation_stale')
              : workOrder,
          ),
        };
        executions.push({
          ruleId: rule.id,
          kind: rule.kind,
          applied: false,
          reason: 'automation_stale',
        });
      }
      if (!powerAvailable(next)) {
        executions.push({
          ruleId: rule.id,
          kind: rule.kind,
          applied: false,
          reason: 'power_unavailable',
        });
        next = {
          ...next,
          notices: [
            ...next.notices,
            {
              id: uniqueNoticeId(
                `IRRIGATION_POWER_UNAVAILABLE-${rule.id}-${clock.yearIndex}`,
                next.notices,
              ),
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'IRRIGATION_POWER_UNAVAILABLE',
              message:
                'Irrigation automation skipped: power unavailable; install or refuel a generator with buy_automation',
              enablingTool: 'buy_automation',
            },
          ],
        };
        continue;
      }
      const pending = next.workOrders.some(
        (workOrder) =>
          workOrder.fieldId === field.id &&
          workOrder.operation === 'irrigate_run' &&
          (workOrder.status === 'proposed' ||
            workOrder.status === 'queued' ||
            workOrder.status === 'active'),
      );
      if (pending) {
        executions.push({
          ruleId: rule.id,
          kind: rule.kind,
          applied: false,
          reason: 'already_scheduled',
        });
        continue;
      }
      const plan = planOperation(
        {
          acres: field.acres,
          widthM: field.widthM,
          lengthM: field.lengthM,
        },
        {
          implementWidthM: 6,
          speedKmh: 6,
          baseEfficiency: 0.8,
        },
      );
      const order = createWorkOrder({
        id: `WO-AUTO-${rule.id}-${clock.yearIndex}-${clock.day}`,
        operation: 'irrigate_run',
        fieldId: field.id,
        acres: field.acres,
        plan,
        createdTick: clock.ticks,
        dueDay: null,
        effectData: { kind: 'irrigate_field', mm: rule.amount ?? 6 },
      });
      const canAutoActivate =
        autoActivateIrrigationEnabled(state.runConfig) &&
        controller !== undefined &&
        powerAvailable(next) &&
        automationLoadWithinBackup(next);
      const pivot = canAutoActivate
        ? irrigationPivotFor(next, field.id)
        : undefined;
      const operatorId =
        pivot === undefined ? undefined : freeQualifiedIrrigationOperator(next);
      const activated =
        pivot !== undefined && operatorId !== undefined
          ? activateWorkOrder(
              reserveWorkOrder(order, pivot.machineId, operatorId),
              clock.ticks,
            )
          : undefined;
      next = {
        ...next,
        workOrders: [...next.workOrders, activated ?? order],
      };
      executions.push({
        ruleId: rule.id,
        kind: rule.kind,
        applied: true,
        reason:
          activated === undefined
            ? `needs_activation: ${order.id} is proposed; ${
                pivot === undefined
                  ? `no free irrigation pivot machine is available for ${field.id}; buy_machine a pivot (or configure an existing irrigation pivot), then call `
                  : 'no qualified operator is free; call '
              }activate_work_order with machine_id and operator. An irrigation_controller tuning the pivot is a separate asset effect and does not deliver field water`
            : `auto_activated: ${activated.id} is active on ${activated.machineId} with ${activated.operatorId}`,
        enablingTool: 'activate_work_order',
        activationTargetId: activated?.id ?? order.id,
        fieldId: field.id,
      });
      continue;
    }
    // Non-irrigation intents (including `set_milking`) execute only when a
    // serviced capital asset is installed and power reaches it. An exact
    // `assetId` binding selects that asset rather than the first same-kind one.
    const asset = assetForRule(
      next,
      rule.kind,
      rule.herdId ?? rule.fieldId,
      rule.assetId,
    );
    if (asset === undefined) {
      executions.push({
        ruleId: rule.id,
        kind: rule.kind,
        applied: false,
        reason: 'no_execution_seam',
      });
      const matchingAssets = assetsForRuleKind(next, rule.kind);
      const wornKindAssets = (
        next.extendedSystems?.automationAssets?.assets ?? []
      ).filter(
        (asset) =>
          AUTOMATION_ASSET_PROFILES[asset.kind]?.ruleKind === rule.kind &&
          asset.conditionPct <= 0,
      );
      next = appendAutomationNotice(
        next,
        clock,
        'AUTOMATION_RULE_ADVISORY',
        matchingAssets.length > 0
          ? `Rule ${rule.id} (${rule.kind}) is advisory: ${matchingAssets.length} serviced asset(s) share it (${matchingAssets.map((item) => item.id).join(', ')}) but none is bound unambiguously. Call set_automation with assetId and a distinct ruleId to bind one.`
          : wornKindAssets.length > 0
            ? `Rule ${rule.id} (${rule.kind}) is advisory: the matching asset is worn out (0%). Service it with service_automation to execute the rule.`
            : `Rule ${rule.id} (${rule.kind}) is advisory: no serviced asset enables it. Buy and service the matching asset with buy_automation to execute it.`,
        `AUTOMATION-ADVISORY-${rule.id}`,
      );
      continue;
    }
    if (!powerAvailable(next) || !automationLoadWithinBackup(next)) {
      executions.push({
        ruleId: rule.id,
        kind: rule.kind,
        applied: false,
        reason: 'power_unavailable',
      });
      if (!powerNoticeEmitted) {
        powerNoticeEmitted = true;
        next = appendAutomationNotice(
          next,
          clock,
          'POWER_UNAVAILABLE',
          `Rule ${rule.id} (${rule.kind}) could not run: power unavailable or backup load ${automationLoadKw(next)} kW exceeds capacity. Refuel the generator or buy_automation.`,
          `POWER-UNAVAILABLE-RULE-${rule.id}`,
          'refuel_generator',
        );
      }
      continue;
    }
    const profile = AUTOMATION_ASSET_PROFILES[asset.kind];
    if (wornAssets.has(asset.id)) {
      executions.push({
        ruleId: rule.id,
        kind: rule.kind,
        applied: false,
        reason: `asset_already_executed_tonight:${asset.id}`,
      });
      continue;
    }
    const outcome = executeAutomationAsset(next, asset, clock, seed);
    next = outcome.state;
    wornAssets.add(asset.id);
    executions.push({
      ruleId: rule.id,
      kind: rule.kind,
      applied: outcome.didWork,
      reason: `asset_executed:${asset.kind}:${profile?.labourHoursStillRequiredPerDay ?? 0}h_hands_required`,
    });
  }
  // Capital assets are continuous once enabled, not unconditional: the rule layer
  // is authoritative for which asset runs. An enabled explicit or legacy-kind rule
  // binds exactly one asset; an unbound asset stays idle and reports why in the execution log. `set_milking` reaches the robotic milker through this same path.
  const assets = next.extendedSystems?.automationAssets?.assets ?? [];
  const boundAssetIds = boundAssetIdsForRules(next);
  for (const asset of assets) {
    if (wornAssets.has(asset.id)) continue;
    if (!boundAssetIds.has(asset.id)) {
      executions.push({
        ruleId: `asset:${asset.id}`,
        kind: asset.kind,
        applied: false,
        reason: 'no_enabled_rule',
      });
      continue;
    }
    if (!powerAvailable(next) || !automationLoadWithinBackup(next)) {
      executions.push({
        ruleId: `asset:${asset.id}`,
        kind: asset.kind,
        applied: false,
        reason: 'power_unavailable',
      });
      if (!powerNoticeEmitted) {
        powerNoticeEmitted = true;
        next = appendAutomationNotice(
          next,
          clock,
          'POWER_UNAVAILABLE',
          `Asset ${asset.id} (${asset.kind}) had no usable power: refuel_generator or buy_automation can restore it.`,
          `POWER-UNAVAILABLE-ASSET-${asset.id}`,
          'refuel_generator',
        );
      }
      continue;
    }
    const outcome = executeAutomationAsset(next, asset, clock, seed);
    next = outcome.state;
    wornAssets.add(asset.id);
    executions.push({
      ruleId: `asset:${asset.id}`,
      kind: asset.kind,
      applied: outcome.didWork,
      reason: `asset_executed:${asset.kind}`,
    });
  }
  if (
    (next.extendedSystems?.protectedStructures?.length ?? 0) > 0 &&
    !next.ledger.postings.some(
      (posting) =>
        posting.day === clock.day &&
        posting.phase === clock.phase &&
        posting.memo.includes('Protected-structure energy'),
    )
  ) {
    // Bill against the completed Night clock but keep the advanced clock:
    // advanceProtectedNight returns the state it was handed, so a bare
    // `{ ...next, clock }` call would rewind the simulation to Night.
    const tickedClock = next.clock;
    next = {
      ...advanceProtectedNight({ ...next, clock }),
      clock: tickedClock,
    };
  }
  // The outage advances after rule evaluation so every reported night is seen
  // as down by consumers; fuel is charged for the night actually carried.
  next = advancePowerNight(next);
  // Record the Night's executions even without a power seam: default farms
  // have no power state, and dropping the log there hides what actually ran.
  if (executions.length > 0) {
    next = {
      ...next,
      extendedSystems: {
        ...next.extendedSystems,
        lastAutomationNight: {
          yearIndex: clock.yearIndex,
          day: clock.day,
          executions,
        },
      },
    };
  }
  return { state: next, executions };
}
