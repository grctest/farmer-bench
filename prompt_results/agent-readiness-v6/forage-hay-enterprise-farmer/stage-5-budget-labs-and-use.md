# Stage 5 — Budget, labs and use

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `setForageBudget` persists head-day budget; `testForageLot` stamps a due day; `forageCoverDays` and `dailyForageAllowanceKgPerHead` derive feed coverage without a second feed ledger. | src/farmbench/engine/forage.ts#setForageBudget / #testForageLot; src/farmbench/engine/livestock-nutrition.ts#dailyForageAllowanceKgPerHead | source-verified | Pass |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `manage_forage action=budget|test`, optional `mix_tmr`/`manage_livestock action=feed`.
- **Registration and availability predicate** — Budget needs a stored lot; test needs a lot and started turnaround.
- **Handler** — `setForageBudget`/`testForageLot` persist budget and delayed RFV result.
- **Engine mutation / Night caller** — Delayed result resolves via `FORAGE_TEST_TURNAROUND_DAYS`.
- **Persisted state and invariants** — Inventory consumption posts once; forage state validated.
- **Observation/alert** — Lab due dates published in observation.
- **Ledger/NAV settlement** — Inventory revaluation posted once.
- **Exact source symbol / evidence class** — engine/forage.ts#setForageBudget / #testForageLot, engine/forage-constants.ts#FORAGE_TEST_TURNAROUND_DAYS — source-verified

## Stage verdict

Fully functional.

## Findings touching this stage

None reproduce in current source.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#warehouseReceiptKey`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`. Historical stage analysis above is retained; no runtime probe was run.
