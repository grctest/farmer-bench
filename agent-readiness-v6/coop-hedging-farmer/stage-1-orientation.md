# Stage 1 — Orientation

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`get_coop_equity`, `get_reputation`, `get_shared_market`, `manage_markets action=calendar|bid`, `get_options`, `get_negotiation_status`, and `get_profit_levers`: verify actual actions, catalogs, report days, and positions.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` | reads registered once; `manage_markets` actions `calendar`/`bid` |
| Provider schema / fallback / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | no-arg/action reads admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | action enum validated in handler |
| Handler | finance/market/advanced invokes | return state-derived reads |
| Engine mutation | none (read-only) | — |
| Scheduler / Night caller | not applicable | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | positions/equity/reputation validated |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | deadlines and report days published |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeDetailedNav`, `#scoreFarmRun` | co-op equity, margin, receivables buckets |

## Positive path

Reads expose co-op equity, reputation score, shared market, market-rhythm calendar/bid actions, open option positions, and negotiation sessions. `get_profit_levers` lists enabling tools. All are non-destructive.

## Negative / guard path

Absent memberships/positions yield empty reads without side effects; no contract or position is created by orientation.

## Findings

No stage-specific finding.
