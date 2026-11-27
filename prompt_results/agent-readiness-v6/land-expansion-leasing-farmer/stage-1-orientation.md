# Stage 1 — Orientation

Stage verdict: Fully supported by source — all named read tools are registered and expose borrowing headroom, covenant windows, payable wall, auction windows, water/infrastructure standing, and opportunities; runtime visibility was not probed.

## Scope

`get_credit_status`, `get_lender_status`, `get_upcoming_obligations`, `project_cash_flow`, `get_nav_breakdown`, `get_run_config`, `get_land_auctions`, and `get_observation`.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `#financeCreditToolEntries`; `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`; `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` (`get_nav_breakdown`); `src/farmbench/tools/registry/observe.ts#observeToolEntries` | source-verified |
| Provider schema / fallback / aliases | closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas`; fallback keys via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | read-only handlers; `get_upcoming_obligations` aggregates `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | source-verified |
| Engine mutation | none | source-verified |
| Scheduler / Night caller | payable wall feeds `Observation.cashFlow` each round | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` validates state before trusted reads | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` with finance alerts | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/financial-report.ts#buildCashFlowReport`, `#buildBalanceSheetReport`; `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

Credit and lender reads derive from `src/farmbench/engine/credit.ts#creditDecision` / `src/farmbench/engine/lender.ts#checkLenderCovenants`; `get_land_auctions` exposes opening/closing windows and reserves; `get_run_config` exposes ruleset/opening; `project_cash_flow` reports shortfall.

## Negative / guard path

Read-only tools cannot mutate state or be phase-blocked. Empty optional seams return neutral values.

## Source citations

- `src/farmbench/tools/registry/finance.ts#financeToolEntries`; `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`
- `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`; `src/farmbench/engine/scoring.ts#computeDetailedNav`

## Findings

No stage-specific finding.
