# Stage 1 — Orientation

## Stage verdict

Partially functional. Price/calendar/bid/weight tools and observation are registered and read persisted market state; observation omits bid/price-path detail (PFM-07) and no runtime proof exists (source-verified; runtime not re-probed).

## Scope

Verify `get_market_prices`, `manage_markets action=calendar|bid|weight` and `get_observation` show current prices, seasonal/report context, noisy bids, weight-class advice, inventory and delivery windows.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `get_market_prices`/`get_observation` in `src/farmbench/tools/registry/observe.ts#observeToolEntries`; `manage_markets` in `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `action` values calendar/bid/weight/enable in fallback keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `marketRhythmToolEntries`, `observeToolEntries` invokes. | source-verified |
| Engine mutation | Read-only; `src/farmbench/engine/market-rhythm.ts#cashBidCents`, `#weightClassAdvice`; `src/farmbench/engine/observe.ts#buildObservation`. | source-verified |
| Scheduler / Night caller | None for reads. | source-verified |
| Persisted state / invariants | Market state, inventory lots; `assertStateInvariants`. | source-verified |
| Observation | `marketReport` at `observe.ts:894-896,1308-1310` exposes only enabled/appliedReports. | source-verified |
| Ledger / NAV / scoring | None for reads. | source-verified |

## Positive path

The agent reads market prices and calendar/bid/weight context, then `get_observation` for inventory and report state.

## Negative / guard path

Unknown crops/actions return validation errors; no hidden state is mutated by read tools.

## Citations

`src/farmbench/tools/registry/observe.ts#observeToolEntries`; `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`; `src/farmbench/engine/market-rhythm.ts#cashBidCents`, `#weightClassAdvice`; `src/farmbench/engine/observe.ts#buildObservation`.

## Stage findings

- **PFM-07 — Low — still-open:** market observation lacks bid/price-path/forecast-variance detail; see findings-and-fixes.md.
