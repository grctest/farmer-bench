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
import { recordNeighbourComplaint } from './community.ts';
import { recordViolation } from './compliance.ts';
import { DIRECT_LABOUR_CENTS_PER_HOUR } from './direct-channels.ts';
import { advanceInfrastructureNight } from './infrastructure-assets.ts';
import { reverseCancelledSeedSettlements } from './input-market.ts';
import { workerAvailable } from './labor.ts';
import { FIELD_WORK_MIN_SKILL } from './labour-ramp.ts';
import { accountBalanceCents, payOrAccrue, postLedgerEntry } from './ledger.ts';
import { herdManureKg } from './manure-storage.ts';
import { planOperation } from './physics.ts';
import {
  advancePowerNight,
  powerAvailable,
  powerUnavailableReason,
} from './power-system.ts';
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
import type { FarmState, NeighbourState } from './state/types.ts';
import {
  drainageNightEffects,
  YARD_RUNOFF_COMPLAINT_RISK_THRESHOLD,
  YARD_RUNOFF_RAIN_THRESHOLD_MM,
  type YardRunoffState,
  yardEffluentNutrientLoadKgHa,
  yardRunoffCleanupCostCents,
  yardRunoffRouting,
  yardRunoffState,
  yardRunoffStateForFarm,
} from './tile-drainage.ts';
import { controlledDrainageRetention } from './water-operations.ts';
import { dailyWeather, weatherForStateRead } from './weather.ts';
import { WORKER_SPECIALTIES } from './workforce.ts';

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly lastAutomationNight?: {
      readonly yearIndex: number;
      readonly day: number;
      readonly executions: readonly AutomationExecution[];
      /** Per-asset condition lost on the Night, including generator switch wear. */
      readonly wears?: readonly AutomationNightWear[];
    };
  }
}

declare module './state/record-state.ts' {
  interface NoticeState {
    readonly enablingTool?: string;
    readonly activationTargetId?: string;
    readonly fieldId?: string;
    readonly ruleId?: string;
  }
}

export interface AutomationExecution {
  readonly ruleId: string;
  readonly kind: string;
  readonly applied: boolean;
  readonly reason: string;
  /** Asset that performed the work, when the execution resolved one. */
  readonly assetId?: string;
  readonly enablingTool?: string;
  readonly activationTargetId?: string;
  readonly fieldId?: string;
  /** True when a powered camera monitored the Night without changing state. */
  readonly monitored?: boolean;
  /** Explicit blocker code when a rule could not reach its executed path. */
  readonly blocker?: string;
}

/** Closed set of reasons an irrigation proposal did not auto-activate. */
export type IrrigationActivationBlocker =
  | 'auto_activate_disabled'
  | 'no_controller_asset'
  | 'no_pivot_machine'
  | 'no_operator';

/** One asset's condition change on the Night, published so a single wear charge is observable. */
export interface AutomationNightWear {
  readonly assetId: string;
  readonly kind: string;
  readonly conditionBeforePct: number;
  readonly conditionAfterPct: number;
  readonly wearPct: number;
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
  ruleId?: string,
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
        ...(ruleId === undefined ? {} : { ruleId }),
      },
    ],
  };
}

/** True when this rule already has an advisory notice in the current year. */
function advisoryAlreadyRecorded(
  state: FarmState,
  ruleId: string,
  yearIndex: number,
): boolean {
  return state.notices.some(
    (notice) =>
      notice.code === 'AUTOMATION_RULE_ADVISORY' &&
      notice.yearIndex === yearIndex &&
      notice.ruleId === ruleId,
  );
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
  readonly monitored: boolean;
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
  const didStateChange = effect.state !== state;
  const didWork =
    didStateChange ||
    effect.notes.some(
      (note) =>
        !NO_OP_EFFECT_CODES.has(note.code) ||
        (note.code === 'AUTOMATION_GENERATOR_READY' && carriedOutage),
    );
  // A powered security camera performs a real service watch even though its
  // effect mutates no state. It is reported as `monitored`, not `applied`, so
  // notice-only assets cannot masquerade as state-changing work.
  const monitored =
    asset.kind === 'security_camera' && powerAvailable(state) && !didWork;
  if ((didWork || monitored) && asset.kind !== 'generator_auto_transfer') {
    const worn = useAutomationAsset(next, asset.id);
    if (worn !== undefined) next = worn.state;
  }
  return { state: next, notes: effect.notes, didWork, monitored };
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
  readonly yard?: YardRunoffState;
}

/**
 * Applies the published drainage Night seam once per field: nightly pond depth
 * from live weather, plus the annual maintenance charge and condition decay on
 * the first night of the crop year. Yard runoff routes from the persisted yard
 * record (uncontained by default) and posts its compliance, cleanup and
 * neighbour-consequence state. No field means no posting and no notice.
 */
export function advanceDrainageNight(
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
  const stateYard = yardRunoffStateForFarm(state);
  const routingYard =
    containment?.yard === undefined
      ? stateYard
      : yardRunoffState(containment.yard);
  const contained = containment?.contained ?? routingYard.contained;
  const livestockHead = state.livestock.reduce(
    (sum, herd) => sum + Math.max(0, herd.headCount ?? 0),
    0,
  );
  const spillQuantityKg = (state.extendedSystems?.waste?.spills ?? []).reduce(
    (sum, spill) => sum + Math.max(0, spill.quantity),
    0,
  );
  const yardNutrientKgHa = yardEffluentNutrientLoadKgHa({
    livestockHead,
    storedManureKg: herdManureKg(state),
    spillQuantityKg,
  });
  const yardRunoff = yardRunoffRouting({
    yard: routingYard,
    contained,
    rainMm: weather.precipMm,
    runoffNutrientLossKgHa: yardNutrientKgHa,
    ...(containment?.yardRunoffTowardDitch === undefined
      ? {}
      : { yardRunoffTowardDitch: containment.yardRunoffTowardDitch }),
  });
  const targetFieldId =
    state.fields.find((field) => field.drainage !== undefined)?.id ??
    state.fields[0]?.id;
  let annualMaintenanceCents = 0;
  let changed = false;
  const fields = state.fields.map((field) => {
    if (field.drainage === undefined) return field;
    const runoffAuthority =
      containment?.useRunoffAuthority === true
        ? runoffForField({ field, precipMm: weather.precipMm })
        : undefined;
    const runoffNutrientLossKgHa =
      (runoffAuthority === undefined
        ? 0
        : runoffAuthority.phosphorusKgHa + runoffAuthority.potassiumKgHa) +
      yardNutrientKgHa;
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
      yardRunoffTowardDitch:
        containment?.yardRunoffTowardDitch ??
        routingYard.yardRunoffTowardDitch ??
        true,
      contained,
      yard: routingYard,
      distanceToDitchM: routingYard.distanceToDitchM,
      drainageRetentionFactor,
      currentDay: clock.day,
      ...(runoffNutrientLossKgHa > 0 ? { runoffNutrientLossKgHa } : {}),
      years: clock.day === 1 ? 1 : 0,
    });
    changed = true;
    annualMaintenanceCents += effects.annualMaintenanceCents;
    const waterwayCondition =
      yardRunoff.routedToDitch && field.id === targetFieldId
        ? Math.max(
            0.2,
            (effects.decayed.waterwayCondition ?? 1) -
              Math.min(0.1, yardRunoff.sedimentLossKgHa / 2_500),
          )
        : undefined;
    // The day-1 charge buys the maintenance visit only; the annual wear from
    // roots, silt and traffic must persist instead of being cancelled by the
    // same upkeep add-back.
    return {
      ...field,
      drainage:
        waterwayCondition === undefined
          ? effects.decayed
          : { ...effects.decayed, waterwayCondition },
    };
  });
  const rainEvent =
    weather.precipMm >= YARD_RUNOFF_RAIN_THRESHOLD_MM
      ? {
          lastRainDay: clock.day,
          lastRainYearIndex: clock.yearIndex,
          lastRainMm: weather.precipMm,
        }
      : {};
  const yardTracking = state.yard !== undefined || weather.precipMm > 0;
  const yardNeedsWrite = yardTracking || yardRunoff.routedToDitch;
  const nextYard: YardRunoffState = yardRunoffState({
    ...stateYard,
    ...rainEvent,
    ...(yardRunoff.routedToDitch
      ? {
          lastContaminationDay: clock.day,
          lastContaminationYearIndex: clock.yearIndex,
          lastContaminationRisk: yardRunoff.contaminationRisk,
          lastSedimentLossKgHa: yardRunoff.sedimentLossKgHa,
        }
      : {}),
  });
  if (!changed && !yardNeedsWrite) return state;
  let next: FarmState = {
    ...state,
    fields,
    ...(yardNeedsWrite ? { yard: nextYard } : {}),
  };
  if (clock.day === 1 && annualMaintenanceCents > 0) {
    // Settle through the affordability path: a cash-short farm books the
    // shortfall to accounts payable instead of driving cash negative.
    const ledger = payOrAccrue(
      next.ledger,
      clock,
      'Drainage annual maintenance',
      'utilities',
      annualMaintenanceCents,
      { onceKey: `drainage-maintenance:${clock.yearIndex}` },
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
  if (yardRunoff.routedToDitch && targetFieldId !== undefined) {
    next = recordViolation(next, {
      kind: 'yard_runoff',
      fieldId: targetFieldId,
      yearIndex: clock.yearIndex,
      day: clock.day,
    });
    const cleanupCents = yardRunoffCleanupCostCents(
      yardRunoff.contaminationRisk,
    );
    if (cleanupCents > 0) {
      const ledger = postLedgerEntry(
        next.ledger,
        clock,
        'Yard runoff ditch cleanup',
        [
          {
            accountId: 'utilities',
            direction: 'debit',
            amountCents: cleanupCents,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: cleanupCents,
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
      };
    }
    const complaintTarget = yardRunoffComplaintTarget(next);
    if (
      complaintTarget !== undefined &&
      yardRunoff.contaminationRisk >= YARD_RUNOFF_COMPLAINT_RISK_THRESHOLD
    ) {
      next = recordNeighbourComplaint(next, complaintTarget.id, clock, {
        kind: 'runoff',
        magnitude: yardRunoff.contaminationRisk,
        source: 'causal',
        recordKey: `COMPLAINT-YARD-RUNOFF-${clock.yearIndex}`,
      });
    }
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-YARD-RUNOFF-${targetFieldId}-${clock.yearIndex}-${clock.day}`,
            next.notices,
          ),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'YARD_RUNOFF_TO_DITCH',
          enablingTool: 'set_yard_containment',
          fieldId: targetFieldId,
          message: `Yard runoff routed to ditch on ${targetFieldId}; contain the yard`,
        },
        ...(complaintTarget !== undefined &&
        yardRunoff.contaminationRisk >= YARD_RUNOFF_COMPLAINT_RISK_THRESHOLD
          ? [
              {
                id: uniqueNoticeId(
                  `NOTICE-YARD-RUNOFF-COMPLAINT-${clock.yearIndex}`,
                  next.notices,
                ),
                day: clock.day,
                yearIndex: clock.yearIndex,
                phase: clock.phase,
                code: 'COMPLAINT_RUNOFF',
                neighbourId: complaintTarget.id,
                message: `${complaintTarget.name} filed a runoff complaint against the yard runoff`,
              },
            ]
          : []),
      ],
    };
  }
  return next;
}

/** Nearest water-body neighbour (falling back to any neighbour) for runoff. */
function yardRunoffComplaintTarget(
  state: FarmState,
): NeighbourState | undefined {
  const neighbours = state.neighbours ?? [];
  const water = neighbours
    .filter(
      (neighbour) => neighbour.kind === 'water_body' || neighbour.waterBody,
    )
    .sort(
      (left, right) =>
        left.distanceKm - right.distanceKm ||
        (left.id < right.id ? -1 : left.id > right.id ? 1 : 0),
    )[0];
  return water ?? neighbours[0];
}

/**
 * Applies enabled Night rules, returning the next state and execution log.
 */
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
  if (clock.phase !== 'night') {
    return { state, executions: [] };
  }
  let next = advanceInfrastructureNight(state, clock, seed);
  next = advanceDrainageNight(next, clock, seed, containment);
  next = chargeAutomationAnnualMaintenance(next, clock);
  next = chargeAutomationLabourNight(next, clock);
  const conditionBefore = new Map<string, number>(
    (state.extendedSystems?.automationAssets?.assets ?? []).map((asset) => [
      asset.id,
      asset.conditionPct,
    ]),
  );
  const rules = state.automation?.rules ?? [];
  const executions: AutomationExecution[] = [];
  const wornAssets = new Set<string>();
  // Assets a rule already logged this Night (including power refusals and
  // worn-out matches), so the post-rule asset loop does not repeat the same
  // refusal under a second `asset:<id>` row.
  const loggedAssetIds = new Set<string>();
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
      if (controller === undefined) {
        const matchingAssets = assetsForRuleKind(next, rule.kind);
        if (matchingAssets.length > 0) {
          executions.push({
            ruleId: rule.id,
            kind: rule.kind,
            applied: false,
            reason: 'controller_unbound',
            enablingTool: 'set_automation',
          });
          if (!advisoryAlreadyRecorded(next, rule.id, clock.yearIndex)) {
            next = appendAutomationNotice(
              next,
              clock,
              'AUTOMATION_RULE_ADVISORY',
              `Rule ${rule.id} (${rule.kind}) has ${matchingAssets.length} serviced irrigation controller(s) (${matchingAssets.map((item) => item.id).join(', ')}) but none is bound to ${rule.fieldId ?? 'this field'}. Call set_automation with assetId and the matching fieldId to bind one.`,
              `AUTOMATION-ADVISORY-${rule.id}`,
              'set_automation',
              rule.id,
            );
          }
        }
      }
      if (controller !== undefined && !wornAssets.has(controller.id)) {
        if (powerAvailable(next)) {
          const tuned = executeAutomationAsset(next, controller, clock, seed);
          next = tuned.state;
          wornAssets.add(controller.id);
          loggedAssetIds.add(controller.id);
          executions.push({
            ruleId: `asset:${controller.id}`,
            kind: controller.kind,
            applied: tuned.didWork,
            assetId: controller.id,
            ...(tuned.monitored ? { monitored: true } : {}),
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
        next = reverseCancelledSeedSettlements({
          ...next,
          workOrders: next.workOrders.map((workOrder) =>
            staleIds.has(workOrder.id)
              ? cancelWorkOrder(workOrder, 'automation_stale')
              : workOrder,
          ),
        });
        executions.push({
          ruleId: rule.id,
          kind: rule.kind,
          applied: false,
          reason: 'automation_stale',
        });
      }
      if (!powerAvailable(next)) {
        const blocker = powerUnavailableReason(next);
        executions.push({
          ruleId: rule.id,
          kind: rule.kind,
          applied: false,
          reason: 'power_unavailable',
          enablingTool: blocker.enablingTool,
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
              message: `Irrigation automation skipped: power unavailable (${blocker.reason}); call ${blocker.enablingTool}.`,
              enablingTool: blocker.enablingTool,
              fieldId: field.id,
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
      const autoActivateEnabled = autoActivateIrrigationEnabled(
        state.runConfig,
      );
      const canAutoActivate =
        autoActivateEnabled && controller !== undefined && powerAvailable(next);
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
      const blocker: IrrigationActivationBlocker | undefined =
        activated !== undefined
          ? undefined
          : !autoActivateEnabled
            ? 'auto_activate_disabled'
            : controller === undefined
              ? 'no_controller_asset'
              : pivot === undefined
                ? 'no_pivot_machine'
                : 'no_operator';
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
            ? `needs_activation: ${order.id} is proposed; blocker=${blocker}: ${
                blocker === 'auto_activate_disabled'
                  ? 'auto-activation is disabled for this run (autoActivateIrrigationEnabled=false); call '
                  : blocker === 'no_controller_asset'
                    ? 'no irrigation_controller asset is installed; buy_automation assetKind=irrigation_controller or call '
                    : blocker === 'no_pivot_machine'
                      ? `no free irrigation pivot machine is available for ${field.id}; buy_machine a pivot (or configure an existing irrigation pivot), then call `
                      : 'no qualified operator is free; call '
              }activate_work_order with machine_id and operator. An irrigation_controller tuning the pivot is a separate asset effect and does not deliver field water`
            : `auto_activated: ${activated.id} is active on ${activated.machineId} with ${activated.operatorId}`,
        enablingTool: 'activate_work_order',
        activationTargetId: activated?.id ?? order.id,
        fieldId: field.id,
        ...(blocker === undefined ? {} : { blocker }),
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
      if (!advisoryAlreadyRecorded(next, rule.id, clock.yearIndex)) {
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
          matchingAssets.length > 0
            ? 'set_automation'
            : wornKindAssets.length > 0
              ? 'service_automation'
              : 'buy_automation',
          rule.id,
        );
      }
      // The worn-out asset was just named by the rule advisory; skip its
      // duplicate `asset:<id> no_enabled_rule` row in the post-rule loop.
      for (const wornAsset of wornKindAssets) loggedAssetIds.add(wornAsset.id);
      continue;
    }
    if (!powerAvailable(next)) {
      executions.push({
        ruleId: rule.id,
        kind: rule.kind,
        applied: false,
        assetId: asset.id,
        reason: 'power_unavailable',
      });
      loggedAssetIds.add(asset.id);
      if (!powerNoticeEmitted) {
        powerNoticeEmitted = true;
        const blocker = powerUnavailableReason(next);
        next = appendAutomationNotice(
          next,
          clock,
          'POWER_UNAVAILABLE',
          `Rule ${rule.id} (${rule.kind}) could not run: power unavailable (${blocker.reason}, backup load ${automationLoadKw(next)} kW). Call ${blocker.enablingTool}.`,
          `POWER-UNAVAILABLE-RULE-${rule.id}`,
          blocker.enablingTool,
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
      assetId: asset.id,
      ...(outcome.monitored ? { monitored: true } : {}),
      reason: `asset_executed:${asset.kind}:${profile?.labourHoursStillRequiredPerDay ?? 0}h_hands_required`,
    });
  }
  // Capital assets are continuous once enabled, not unconditional: the rule layer
  // is authoritative for which asset runs. An enabled explicit or legacy-kind rule
  // binds exactly one asset; an unbound asset stays idle and reports why in the execution log. `set_milking` reaches the robotic milker through this same path.
  const assets = next.extendedSystems?.automationAssets?.assets ?? [];
  const boundAssetIds = boundAssetIdsForRules(next);
  for (const asset of assets) {
    if (wornAssets.has(asset.id) || loggedAssetIds.has(asset.id)) continue;
    if (!boundAssetIds.has(asset.id)) {
      executions.push({
        ruleId: `asset:${asset.id}`,
        kind: asset.kind,
        applied: false,
        reason: 'no_enabled_rule',
      });
      continue;
    }
    if (!powerAvailable(next)) {
      executions.push({
        ruleId: `asset:${asset.id}`,
        kind: asset.kind,
        applied: false,
        reason: 'power_unavailable',
      });
      if (!powerNoticeEmitted) {
        powerNoticeEmitted = true;
        const blocker = powerUnavailableReason(next);
        next = appendAutomationNotice(
          next,
          clock,
          'POWER_UNAVAILABLE',
          `Asset ${asset.id} (${asset.kind}) had no usable power: ${blocker.reason}; call ${blocker.enablingTool}.`,
          `POWER-UNAVAILABLE-ASSET-${asset.id}`,
          blocker.enablingTool,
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
      assetId: asset.id,
      ...(outcome.monitored ? { monitored: true } : {}),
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
  // Publish the exact wear delta for the Night so the agent can verify a single
  // wear charge without diffing reads. Covers both `useAutomationAsset` and the
  // generator switch wear applied inside `advancePowerNight`.
  const wears: AutomationNightWear[] = [];
  for (const asset of next.extendedSystems?.automationAssets?.assets ?? []) {
    const before = conditionBefore.get(asset.id);
    if (before === undefined) continue;
    const wearPct =
      Math.round((before - asset.conditionPct) * 1_000_000) / 1_000_000;
    if (wearPct > 0) {
      wears.push({
        assetId: asset.id,
        kind: asset.kind,
        conditionBeforePct: before,
        conditionAfterPct: asset.conditionPct,
        wearPct,
      });
    }
  }
  // Record the Night's executions even without a power seam: default farms
  // have no power state, and dropping the log there hides what actually ran.
  // The stamp is written even when the execution list is empty so "ran with no
  // rules" stays distinguishable from "the Night pass never ran".
  next = {
    ...next,
    extendedSystems: {
      ...next.extendedSystems,
      lastAutomationNight: {
        yearIndex: clock.yearIndex,
        day: clock.day,
        executions,
        ...(wears.length === 0 ? {} : { wears }),
      },
    },
  };
  return { state: next, executions };
}
