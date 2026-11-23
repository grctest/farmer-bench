/** Executes standing Night rules against existing engine seams. */
import { PHASES_PER_DAY } from '../core/calendar.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import {
  AUTOMATION_ASSET_PROFILES,
  assetForRule,
  useAutomationAsset,
} from './automation-assets.ts';
import { applyAutomationEffect } from './automation-effects.ts';
import type { SimClock } from './clock.ts';
import { advanceInfrastructureNight } from './infrastructure-assets.ts';
import { planOperation } from './physics.ts';
import { advancePowerNight, powerAvailable } from './power-system.ts';
import { advanceProtectedNight } from './protected-cultivation.ts';
import { AUTO_CANCEL_PAUSED_DAYS } from './scheduler/carry-over.ts';
import { cancelWorkOrder, createWorkOrder } from './scheduler/work-orders.ts';
import { waterStress } from './soil.ts';
import type { FarmState } from './state/types.ts';
import { advanceSuccessionNight } from './succession.ts';

/** One rule execution outcome, retained as a short notice. */
export interface AutomationExecution {
  readonly ruleId: string;
  readonly kind: string;
  readonly applied: boolean;
  readonly reason: string;
}

/** Applies one asset effect and turns its notes into bounded notices. */
function applyAssetEffect(
  state: FarmState,
  kind: Parameters<typeof applyAutomationEffect>[1],
  clock: SimClock,
  linkedId?: string,
): FarmState {
  const effect = applyAutomationEffect(state, kind, clock, linkedId);
  let next = effect.state;
  for (const note of effect.notes) {
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: `NOTICE-AUTO-EFFECT-${clock.yearIndex}-${clock.day}-${kind}-${note.code}`,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: note.code,
          message: note.message,
        },
      ],
    };
  }
  return next;
}

/** Applies enabled Night rules, returning the next state and execution log. */
// @lat: [[scheduler#Work scheduling#Standing night automations]]
export function runNightAutomations(
  state: FarmState,
  clock: SimClock,
  seed?: string,
): {
  readonly state: FarmState;
  readonly executions: readonly AutomationExecution[];
} {
  let next = advanceSuccessionNight(
    advanceInfrastructureNight(state, clock, seed),
    clock,
  );
  const rules = state.automation?.rules ?? [];
  const executions: AutomationExecution[] = [];
  const wornAssets = new Set<string>();
  for (const rule of rules) {
    if (!rule.enabled) continue;
    if (rule.kind === 'irrigation_timer') {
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
      const ttlTicks = AUTO_CANCEL_PAUSED_DAYS * PHASES_PER_DAY;
      const stale = next.workOrders.filter(
        (order) =>
          order.fieldId === field.id &&
          order.operation === 'irrigate_run' &&
          order.status === 'proposed' &&
          clock.ticks - order.createdTick >= ttlTicks,
      );
      if (stale.length > 0) {
        const staleIds = new Set(stale.map((order) => order.id));
        next = {
          ...next,
          workOrders: next.workOrders.map((order) =>
            staleIds.has(order.id)
              ? cancelWorkOrder(order, 'automation_stale')
              : order,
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
            },
          ],
        };
        continue;
      }
      const pending = next.workOrders.some(
        (order) =>
          order.fieldId === field.id &&
          order.operation === 'irrigate_run' &&
          (order.status === 'proposed' ||
            order.status === 'queued' ||
            order.status === 'active'),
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
      next = { ...next, workOrders: [...next.workOrders, order] };
      executions.push({
        ruleId: rule.id,
        kind: rule.kind,
        applied: true,
        reason: `needs_activation: ${order.id} is proposed; call activate_work_order with machine_id and operator`,
      });
      continue;
    }
    // Non-irrigation intents execute only when a serviced capital asset is
    // installed and power reaches it. Without an asset the rule stays a
    // placeholder; without power it is a priced failure, not free behaviour.
    const asset = assetForRule(next, rule.kind, rule.herdId ?? rule.fieldId);
    if (asset === undefined) {
      executions.push({
        ruleId: rule.id,
        kind: rule.kind,
        applied: false,
        reason: 'no_execution_seam',
      });
      continue;
    }
    if (!powerAvailable(next)) {
      executions.push({
        ruleId: rule.id,
        kind: rule.kind,
        applied: false,
        reason: 'power_unavailable',
      });
      continue;
    }
    const profile = AUTOMATION_ASSET_PROFILES[asset.kind];
    if (wornAssets.has(asset.id)) {
      executions.push({
        ruleId: rule.id,
        kind: rule.kind,
        applied: true,
        reason: `asset_executed:${asset.kind}:shared_rule_asset`,
      });
      continue;
    }
    const used = useAutomationAsset(next, asset.id);
    if (used === undefined) {
      executions.push({
        ruleId: rule.id,
        kind: rule.kind,
        applied: false,
        reason: 'no_execution_seam',
      });
      continue;
    }
    next = used.state;
    wornAssets.add(asset.id);
    next = applyAssetEffect(next, asset.kind, clock, asset.linkedId);
    executions.push({
      ruleId: rule.id,
      kind: rule.kind,
      applied: true,
      reason: `asset_executed:${asset.kind}:${profile?.labourHoursStillRequiredPerDay ?? 0}h_hands_required`,
    });
  }
  // Continuous automation: a serviced, powered asset acts every Night even
  // without a standing rule (robotic milker, scrapers, ventilation, feeders,
  // collectors). Rules remain the explicit intent layer for scheduled or
  // conditional work such as the irrigation timer.
  const assets = next.extendedSystems?.automationAssets?.assets ?? [];
  for (const asset of assets) {
    if (wornAssets.has(asset.id)) continue;
    if (!powerAvailable(next)) {
      executions.push({
        ruleId: `asset:${asset.id}`,
        kind: asset.kind,
        applied: false,
        reason: 'power_unavailable',
      });
      continue;
    }
    const used = useAutomationAsset(next, asset.id);
    if (used === undefined) continue;
    next = used.state;
    wornAssets.add(asset.id);
    next = applyAssetEffect(next, asset.kind, clock, asset.linkedId);
    executions.push({
      ruleId: `asset:${asset.id}`,
      kind: asset.kind,
      applied: true,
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
    next = advanceProtectedNight({ ...next, clock });
  }
  // The outage advances after rule evaluation so every reported night is seen
  // as down by consumers; fuel is charged for the night actually carried.
  next = advancePowerNight(next);
  return { state: next, executions };
}
