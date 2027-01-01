/** Tools for whole-farm plans, budgets and variance. */
import {
  farmPlanAlerts,
  farmPlanBudget,
  farmPlanVariance,
  latestFarmPlan,
  recordFarmPlan,
} from '../../engine/farm-plan.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[runner-scripts#Scripted runs and runners#Whole-farm planning and budgeting]]
/** Tool entries for the whole-farm planning surface. */
export const farmPlanToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 97.1,
    tool: {
      name: 'record_farm_plan',
      domain: 'finance',
      action: 'record_farm_plan',
      phase: 'M/A/E',
      description:
        'File a caller-supplied whole-farm plan with revenue, expense, capital and acreage assumptions. Pass amend:true to re-baseline the current year with a supersedes link. Returns a transparent budget; never reveals hidden yields or prices. The plan is a financial record only: it never creates, queues or prioritizes work orders — use plant_field, manage_herd_work or start_work_order to seed the shared scheduler queue.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const acreageByEnterprise: Record<string, number> = {};
        const enterprises = input['acreageByEnterprise'];
        if (typeof enterprises === 'object' && enterprises !== null) {
          for (const [key, value] of Object.entries(enterprises)) {
            if (typeof value === 'number' && Number.isFinite(value)) {
              acreageByEnterprise[key] = value;
            }
          }
        }
        const result = recordFarmPlan(
          state,
          {
            plannedRevenueCents: numberArg(input, 'plannedRevenueCents', 0),
            plannedExpenseCents: numberArg(input, 'plannedExpenseCents', 0),
            capitalIntentCents: numberArg(input, 'capitalIntentCents', 0),
            acreageByEnterprise,
            amend: input['amend'] === true,
            note: stringArgAny(input, 'note'),
          },
          state.clock,
        );
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: { plan: result.data.plan, budget: result.data.budget },
            }
          : { state, code: result.code, data: {} };
      },
    },
  },
  {
    order: 97.2,
    tool: {
      name: 'get_farm_plan_variance',
      domain: 'finance',
      action: 'get_farm_plan_variance',
      phase: '*',
      readOnly: true,
      description:
        'Compare a filed plan with realised ledger revenue, expenses, obligations and equity. Pass planId for a specific revision, otherwise the latest plan for the current year. Read-only.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const requested = stringArgAny(input, 'planId');
        const plans = state.extendedSystems?.farmPlan?.plans ?? [];
        const plan =
          (requested === ''
            ? undefined
            : plans.find((entry) => entry.id === requested)) ??
          latestFarmPlan(state);
        if (plan === undefined) {
          return {
            state,
            code: 'NOT_FOUND',
            data: { planId: requested },
          };
        }
        const variance = farmPlanVariance(state, plan.id);
        return {
          state,
          code: 'OK',
          data: {
            plan,
            budget: farmPlanBudget(plan),
            variance,
          },
        };
      },
    },
  },
  {
    order: 97.3,
    tool: {
      name: 'get_farm_plan_status',
      domain: 'finance',
      action: 'get_farm_plan_status',
      phase: '*',
      readOnly: true,
      description:
        'Report filed whole-farm plans and whether the current year has one. Read-only.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          plans: state.extendedSystems?.farmPlan?.plans ?? [],
          current: latestFarmPlan(state) ?? null,
          alerts: farmPlanAlerts(state).length,
        },
      }),
    },
  },
];
