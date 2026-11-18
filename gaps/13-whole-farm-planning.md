# 13 — Whole-farm planning and enterprise budgeting

FarmBench has tool-level planning aids — `recordCropPlan` and `cropPlanBudget` (`lat.md/crops.md#Tillage strategy and field plans`), `createMarketingPlan` (`lat.md/marketing-channels.md#Marketing plans`), succession filing, automation rules, and delegation — but no **integrated whole-farm plan**: an annual budget, enterprise-mix choice, and capital-investment plan that the agent authors and is then held to. This is a strategic-planning gap.

## Implementation status

**Implemented (v1).** `src/farmbench/engine/farm-plan.ts` adds one caller-supplied plan per year with a transparent budget, and a variance report derived from the real ledger, obligations and balance sheet. An unfiled year raises an observation alert. Tools: `record_farm_plan`, `get_farm_plan_variance`, `get_farm_plan_status`. See `lat.md/runner-scripts.md#Whole-farm planning and budgeting` and `tests/unit/engine/farm-plan.test.ts`.

Not yet implemented: expansion of a plan into actual work orders, automatic capital purchase execution, and plan-quality scoring. The budget deliberately contains only caller-supplied assumptions — no hidden yields or prices.

## What exists today

- Per-field crop plans with caller-supplied assumptions and a simple budget — `lat.md/crops.md#Tillage strategy and field plans` (`cropPlanBudget`, `get_field_budget`).
- Marketing plans and forecast submissions — `lat.md/marketing-channels.md#Marketing plans`.
- Financial reports, NAV and obligations — `lat.md/finance.md#Lifecycles and reports`, `lat.md/finance.md#Obligations, tax, and bankruptcy` (`get_upcoming_obligations`).
- Scenario/difficulty configuration and lifecycle drivers — `lat.md/runner-scripts.md#Scripted farm driver`, `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship`.
- Stewardship reports — `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship`.

Missing: a farm-level plan that ties enterprise mix, acreage allocation, capital purchases, labour and financing into one coherent, revisable document with variance tracking.

## The gap

Real farm planning is a whole-farm exercise:

- **Enterprise mix** — how many acres of each crop, which livestock enterprises, and how they share land, labour and capital; `rotationDiversityIndex` (`lat.md/land-water.md#Crop history and rotation`) covers only crop sequence, not portfolio choice.
- **Annual operating budget** — projected revenue, input costs, hired labour, fuel, insurance, rent and debt service; compared to actuals via `profitAndLossCents` and `cashFlowCents` (`lat.md/finance.md#Ledger`).
- **Capital investment planning** — whether to buy land, a machine, a processing line, automation assets or a digester, with financing and payback; the purchase tools exist but there is no planning/approval step.
- **Cash-flow and financing calendar** — matching the payable wall (`get_upcoming_obligations`) to expected receipts and credit lines (`lat.md/finance.md#Credit and debt`).
- **Risk and contingency** — hedging targets, insurance coverage levels, and contingency plans for bad weather years, linked to `lat.md/information-programs.md#Insurance`.
- **Variance review** — comparing plan vs. actual and revising, using memory (`lat.md/agent-memory.md`) and reports (`lat.md/cli-and-operations.md#Replay and reporting`).
- **Delegation of plan execution** — turning a plan into work orders and assigning responsibilities through the hierarchy (`lat.md/scheduler.md#Supervisor hierarchy`).

## Why it matters for an AI agent

Whole-farm planning is the highest-level agentic task: it requires integrating every domain into a coherent strategy under uncertainty, then executing and revising it. A benchmark that only offers per-action tools without a planning artifact cannot measure whether a model can *plan* rather than merely react.

## Implementation sketch

1. **State seam (`lat.md/state-seams.md`, `lat.md/state-model.md#Core and extensions`)**: optional `farmPlan` — planned acreage by enterprise, budget lines, capital-intent list, financing assumptions, target insurance/hedge levels, a revision log, and a plan-vs-actual variance snapshot per period.
2. **Catalog (`lat.md/catalog-domains.md#Products, markets, and finance`)**: reuse economics tables (`grossRevenueCentsPerAcre`, `seedCostCentsPerAcre` in `lat.md/catalog-loaders.md#Economics and events`) plus finance/program tables to supply planning assumptions.
3. **Tool (`lat.md/tool-catalog.md#Money and risk`)**: `record_farm_plan`, `revise_farm_plan`, `get_plan_variance`, `approve_capital_purchase`; validate with closed schemas and dry-run support (`lat.md/tool-domains.md#Dry run`).
4. **Planner system (`lat.md/engine-support.md#Effects and commands`)**: expand a plan into needed capital purchases, insurance policy intents, and work-order templates through `CommandPlan`/`executeCommand`, so planning has real execution consequences.
5. **Variance (`lat.md/finance.md#Lifecycles and reports`)**: nightly or period-end comparison of plan to actual postings via `buildFinancialReport`, emitting alerts into `buildObservation` (`lat.md/tools.md#Observations`).
6. **Capital gating (`lat.md/finance.md#Lender covenants and collateral`)**: planned purchases must respect credit/covenants and `borrowingBaseCents`; unapproved purchases are rejected with result codes (`lat.md/error-model.md#Tool result codes`).
7. **Scoring (`lat.md/scoring.md#NAV and outcomes`, `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship`)**: evaluate plan quality (variance, goal attainment), not just terminal NAV; add validity checks that an empty or copy-pasted plan is not dominant.
8. **Memory (`lat.md/agent-memory.md`)**: planning revisions should be Reflectable so surviving memory mirrors the plan's lifecycle.

## Accelerators

- `lat.md/crops.md#Tillage strategy and field plans` already implements an agent-authored plan with a caller-supplied budget and tools — generalise that exact pattern to whole-farm scope.
- `lat.md/finance.md#Ledger` provides `profitAndLossCents`, `balanceSheetCents` and `cashFlowCents` for variance reporting.
- `lat.md/finance.md#Obligations, tax, and bankruptcy` (`get_upcoming_obligations`) supplies the financing calendar.
- `lat.md/engine-support.md#Effects and commands` (`CommandPlan`, `executeCommand`) provides the auditable plan→action expansion path.
- `lat.md/tool-domains.md#Dry run` lets the agent test a plan before committing.

## Acceptance signals

- An agent that authors and follows a coherent plan beats an equally resourced reactive agent on risk-adjusted NAV and plan attainment.
- Plan variance is observable and actionable, and revising the plan changes subsequent decisions.
- Plans are optional; runs without them preserve current behaviour and hashes.
