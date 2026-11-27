# Used-equipment-sale farmer — agentic readiness audit (v2)

This folder audits FarmBench for agentic readiness under one narrow sales/valuation lens: **resale value scaled by condition with gain/loss posting and work-order binding**. The persona buys and repairs a machine, checks condition-scaled resale helpers, lists and sells it through the public tool, and reconciles gain/loss against cash and NAV. No live model provider was invoked.

## Scope and method

- Grounded in `README.md` plus the non-test `lat.md` docs named by the prompt ([[lat.md/machinery-labor#Machinery wear]], [[lat.md/enterprise-economics#Chains and sale paths]], [[lat.md/scoring#NAV and outcomes]]) and core docs [[lat.md/validity]], [[lat.md/validity-evidence#Baselines]], [[lat.md/marketing-channels]], [[lat.md/events-markets#Markets and prices]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog#Tool catalog#Machinery and labor]], [[lat.md/tool-domains#Dry run]], [[lat.md/agent-readiness]], [[lat.md/simulation#Phase clock]].
- Traced every section-4 symbol to its definition and ALL callers: `sell_machine`, `sellMachine`, `resaleValueCents`, `fullConditionValueCents`, `resaleValueAtCondition`, `withRecomputedResale`, `machineSaleQuoteCents`, `machineBookValueCents`, `MACHINE_IN_USE`, `boundMachineIds`, `collectRawSums`, plus the schema fallbacks and dispatcher registration.
- Runtime probe: one fixed-seed `--seed 1` dispatcher/driver probe was attempted and blocked by injected `Input/output error` on `bun` and `src/**` imports after several retries. **No runtime result is claimed.** Findings rest on source-verified caller chains plus the committed `docs/reference/scripted-year-baseline.json` and its `mechanicScenarios`. The limitation is recorded as F-08.

## Verdict

**Partially ready.** The v1 wiring and economics defects are largely fixed: `sell_machine` settles from a single canonical condition-scaled engine quote (`machineSaleQuoteCents`), uses a stable full-condition basis (`fullConditionValueCents`, `machineBookValueCents`), blocks a machine bound to a live work order (`MACHINE_IN_USE`), calls the previously dead `sellMachine` helper with `cashAlreadyPosted`, and echoes basis/gain/loss/age in result data. The most important remaining gap is that **resale is structurally loss-making by construction** — the engine quote charges a 25% haircut plus hours/age wear and net of 3% commission + 15,000¢ transport, so no buy/repair/resale loop can recover purchase price — compounded by **NAV marking machines at `resaleValueCents` (no hours/age/haircut) while sale proceeds use the lower quote**, so score and cash cannot reconcile.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `get_machinery_status` and `sales.assetSales` now expose quote, book, resale and full-condition basis. |
| 2. Condition scaling | [stage-2-condition-scaling.md](stage-2-condition-scaling.md) | Condition applied exactly once via `resaleValueAtCondition`; v1 double-scaling fixed. |
| 3. Book value | [stage-3-book-value.md](stage-3-book-value.md) | Opening fleet gets a stamped full-condition basis; `machineBookValueCents` no longer resolves to zero. |
| 4. Work-order binding | [stage-4-work-order-binding.md](stage-4-work-order-binding.md) | `MACHINE_IN_USE` blocks sale for a machine bound to a live work order. |
| 5. Sale call | [stage-5-sale-call.md](stage-5-sale-call.md) | Engine quote authoritative; no caller price expressible; previously dead helper now live. |
| 6. Gain/loss posting | [stage-6-gain-loss-posting.md](stage-6-gain-loss-posting.md) | Cash/equipment/other_income/disposal-loss entries balance; basis/gain/loss echoed. |
| 7. NAV reflection | [stage-7-nav-reflection.md](stage-7-nav-reflection.md) | NAV machinery bucket uses `resaleValueCents`, which overstates realizable sale proceeds. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | A `machinery_resale_auction` mechanic scenario is published and loses 363,522¢ on seed 1. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- `fullConditionValueCents` (`src/farmbench/engine/machinery.ts:256-263`), `resaleValueAtCondition` (`:266-278`) and `withRecomputedResale` (`:286-296`) form the canonical stable-basis write path: every condition change recomputes resale from the basis, so repairs no longer compound from a dragged-down resale value. [[lat.md/machinery-labor#Machinery wear]]
- `machineSaleQuoteCents` (`machinery.ts:1132-1139`) = `appraisalResaleCents({appraisalCents: resaleValueAtCondition(machine, condition), engineHours, ageYears, haircutPct:0.25})` (`src/farmbench/engine/transaction-friction.ts:127-145`). Condition is applied once; hours/age/haircut are applied by the shared appraisal helper.
- `auctionSettlement` (`machinery.ts:1286-1305`) nets a 3% commission and a flat 15,000¢ transport; `sell_machine` calls it at `src/farmbench/tools/registry/machinery.ts:551`.
- `machineBookValueCents` (`machinery.ts:1147-1162`) uses `purchaseCostCents` capped by the equipment ledger, or `fullConditionValueCents` for opening-fleet machines with no recorded cost — opening book value is no longer zero.
- Opening fleet stamps both `resaleValueCents` and `fullConditionValueCents` (`src/farmbench/engine/scenario.ts:348-363`); used `buy_machine` stamps condition `USED_MACHINE_CONDITION = 58` and 2,000 engine hours (`src/farmbench/tools/registry/machinery.ts:430-445`; `machinery.ts:316`).
- `MACHINE_IN_USE` (`tool-codes.ts:282`) is returned when `boundMachineIds(state.workOrders)` includes the machine id (`machinery.ts tool:541-546`; `src/farmbench/engine/scheduler/work-orders.ts:1253-1265`).
- `sellMachine` (`src/farmbench/engine/equipment-acquisition.ts:42-63`) is now a live production helper: `tools/registry/machinery.ts:608-610` calls it with `{cashAlreadyPosted:true}`; `buyMachine` is called at `:481-483`. The `@intentional-unwired` header at `equipment-acquisition.ts:1` is stale.
- `collectRawSums` machinery bucket is `sum(machine.resaleValueCents)` (`src/farmbench/engine/scoring.ts:371-386`), while `sales.assetSales.machines[].quoteCents` is `machineSaleQuoteCents(machine)` (`observe-views.ts:810-822`). The two bases differ.
- `docs/reference/scripted-year-baseline.json` publishes a `machinery_resale_auction` mechanic scenario (`profitCents:-363522`, `ledgerBalanced:true`) driven by `list_machine_auction`/`settle_machine_auction` (`src/farmbench/runner/scripted.ts:1139-1155`), not by `sell_machine`. Main-year figures (−470,673 / +883,993 / +1,511,275¢) differ from `README.md:3` and [[lat.md/validity-evidence#Baselines]] prose.
