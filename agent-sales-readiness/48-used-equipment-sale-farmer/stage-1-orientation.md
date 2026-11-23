# Stage 1 — Orientation

Before selling, the agent needs to see machine condition, book value and a resale estimate so it can decide whether a sale is worthwhile. The read surface for *fields* is healthy, but the machinery view is deliberately thin: neither `buildObservation` nor `get_machinery_status` exposes machine resale value, full-condition basis or book value, and there is no resale-quote tool or sale opportunity with an enabling tool. The agent must sell blind.

## What works

- `get_machinery_status` is registered (`src/farmbench/tools/registry/machinery.ts:154`, order 43) and returns live `condition`, `engineHours`, `grounded`, `hoursUntilService`, fuel/winterisation and contractor quotes (`:209-252`). Seed-1 probe returned `OK` with real machine data. [[lat.md/tool-catalog#Tool catalog#Machinery and labor]]
- `buildObservation` (`src/farmbench/engine/observe.ts`) publishes the aggregate observation including opportunities and alerts (`get_observation` path), and `infrastructure` is a real derived view (`:695-719`, built at `:1054-1068`). Structures *do* expose `resaleValueCents` (`:1064-1068`).
- Ledger reads work: `accountBalanceCents` (`src/farmbench/engine/ledger.ts`) is used by finance tools to report cash and equipment balances; the seed-1 probe read `equipment` = 0 and `other_income` after sale. [[lat.md/enterprise-economics#Chains and sale paths]]
- The registry exposes phase-safe tools and `machinery` is a dry-run domain (`src/farmbench/tools/registry.ts:191-202`), so an agent can preview mutations. [[lat.md/simulation#Phase clock]] [[lat.md/tool-domains#Tool domains#Dry run]]

## What is broken or missing for an AI agent

- **F-04 — resale/book invisible.** `infrastructure.machines` contains only `machineId`, `coldStartRiskPct`, `laidUp`, `freezing`, `mudWorkHours` (`observe.ts:695-703`, `:1054-1063`). There is no `resaleValueCents`, `fullConditionValueCents`, `purchaseCostCents` or `condition` in that view, even though the sell tool needs all of them. [[lat.md/agent-readiness]]
- `get_machinery_status` returns `condition` but **no resale or book estimate** (`tools/registry/machinery.ts:209-252`), so the agent cannot compute the engine quote before committing. The only reader of `fullConditionValueCents` in tools is the repair quote (`tools/registry/machinery-repair.ts:175`), not a resale quote.
- No sale opportunity is published. `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts`) offers `bootstrap_machine → buy_machine` (`:229-232`) but nothing for `sell_machine`; so `buildObservation` gives no `enablingTool` pointing at the sale path. [[lat.md/tool-domains#Tool domains#Registry groups]]
- Because condition is double-counted downstream (F-01), any estimate the agent *could* derive from the state field would still be wrong at settlement.

## How to fix

- Add `condition`, `resaleValueCents`, `fullConditionValueCents`, `purchaseCostCents`, `bookValueCents` and a derived `saleQuoteCents` to `infrastructure.machines` (`observe.ts:695-703`, `:1054-1063`) and to `get_machinery_status` data (`tools/registry/machinery.ts:209-252`).
- Add a read-only `get_resale_quote` tool that calls `resaleValueAtCondition` / `fullConditionValueCents` (`engine/machinery.ts:233,243`) and returns the same figure the sale will honour.
- Publish a `sell_surplus_machine` opportunity in `visibleProfitOpportunities` with `enablingTool: 'sell_machine'`, mirroring `bootstrap_machine`.

## Evidence

Source-verified: `observe.ts:695-703,1054-1068`; `tools/registry/machinery.ts:154,209-252`; `tools/registry/machinery-repair.ts:175`; `profit-opportunities.ts:229-232`; `registry.ts:191-202`; `input-schema-fallbacks.ts:251-309`. Seed-1 probe confirmed `get_machinery_status` `OK` but no resale fields; EIO caveat in folder README.
