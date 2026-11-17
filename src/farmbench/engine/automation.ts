/** Executes standing Night rules against existing engine seams. */
import {
  AUTOMATION_ASSET_PROFILES,
  assetForRule,
  useAutomationAsset,
} from './automation-assets.ts';
import type { SimClock } from './clock.ts';
import { advanceInfrastructureNight } from './infrastructure-assets.ts';
import { planOperation } from './physics.ts';
import { advancePowerNight, powerAvailable } from './power-system.ts';
import { advanceProtectedNight } from './protected-cultivation.ts';
import { createWorkOrder } from './scheduler/work-orders.ts';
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
    advanceProtectedNight(
      advancePowerNight(advanceInfrastructureNight(state, clock, seed)),
    ),
    clock,
  );
  const rules = state.automation?.rules ?? [];
  if (rules.length === 0) return { state: next, executions: [] };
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
        reason: 'irrigate_proposed',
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
    executions.push({
      ruleId: rule.id,
      kind: rule.kind,
      applied: true,
      reason: `asset_executed:${asset.kind}:${profile?.labourHoursStillRequiredPerDay ?? 0}h_hands_required`,
    });
  }
  return { state: next, executions };
}
