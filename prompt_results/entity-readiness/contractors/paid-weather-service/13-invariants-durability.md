# Stage 13 - Invariants, guard paths and 365-day durability

**Gate:** `assertStateInvariants` holds after subscription, advice, work decision and `runTick`, across the year boundary; stale/insufficient-cash/wrong-phase/duplicate paths fail safely; a fixed-seed 365-day run using the service reaches terminal state without harness faults or money minting.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Invariant hub runs on every tick | `runTick` calls `assertSummaryInvariants` and `assertStateInvariants` after systems (`src/farmbench/engine/tick.ts:105-119`) | source-verified |
| Advice-state assertions exist | `assertStateInvariants` delegates `assertAdviceState` (`src/farmbench/engine/state/invariants.ts:64`, `:199`); it caps/bounds `adviceRequestKeys` and `pendingAdviceRequests` and validates `lastPriceSignal` (`src/farmbench/engine/state/invariants-extra.ts:1483-1561`) | source-verified |
| Advice reads are validated | `assertInfoNetworkExtendedState` bounds `infoNetwork.subscriptions` (32), `adviceReads` (16), date fields and finite value/errorBand (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts:582-617`) | source-verified |
| Subscription records validated | `assertSubscriptions` bounds catalog ids, unique records, cost and noise multiplier (`lat.md/invariants.md:29`, committed-artifact) | source-verified |
| Year boundary is 365-day algebra | `addInfoDays` wraps at 365 with inclusive `infoNotExpired`; request keys include `yearIndex` (`src/farmbench/engine/info-state.ts:320-345`; `info-advice.ts:473-480`) | source-verified |
| Guard paths fail safely | stale/insufficient-cash/duplicate/unknown branches all return the unchanged `state` (stage 8) | source-verified |
| **Weather signal state is not validated** | `assertAdviceState` checks `pendingAdviceRequests` and `lastPriceSignal` but never `weatherSignalRequests` or `deliveredSignals`; `assertInfoNetworkExtendedState` checks only `adviceReads`/`subscriptions`/last-forecast date | source-verified |
| **Weather read's `minTempC` is not validated** | `assertInfoNetworkExtendedState` validates `id`, `sourceId`, `topic`, `value`, `errorBand`, `observedAt`, `expiresAt`, but not the optional `minTempC` that the frost gate consumes (`invariants-sensing-marketing-water.ts:603-615`) | source-verified |
| `frostHarvestGateForField` has no caller | Exported authority with parity check but no production invocation (`src/farmbench/engine/water-operations.ts:810-842`) | source-verified |
| 365-day terminal run | Not re-probed; no dispatcher probe or test was run per operator instruction | not re-probed |

## Trace

- **Public tool/action and exact schema:** `get_advice`, `subscribe`, `end_phase`/`end_day` horizon guards (`dispatcher.ts:1397-1439`).
- **Registration/availability predicate:** as stages 1/5.
- **Handler:** purchase/read handlers and their guard branches.
- **Engine mutation:** ledger + info state; all committed only after the dispatcher guard chain.
- **Scheduler/Night caller:** `runTick`, `advanceAdviceNight`, `assertStateInvariants`.
- **Persisted state and invariants:** `adviceReads`, `adviceRequestKeys`, `pendingAdviceRequests`, `weatherSignalRequests`, `deliveredSignals`, ledger, `finance.cashCents`.
- **Observation/alert:** `adviceAlerts`, `workWindowAlerts`, work-order `FROST_RISK`/`LIGHTNING_WINDOW` refusals.
- **Ledger/NAV settlement:** once per read/subscription; no mint found in source.
- **Exact source symbols:** `assertStateInvariants`, `assertAdviceState`, `assertInfoNetworkExtendedState`, `assertSubscriptions`, `runTick`, `addInfoDays`, `infoNotExpired`, `frostHarvestGateForField`.
- **Evidence class:** source-verified for structural claims; 365-day runtime outcome not re-probed.

## Assessment

**Partial.** The structural invariants and fail-safe guard paths are present and the 365-day date algebra is sound, but the weather-signal seam (`weatherSignalRequests`/`deliveredSignals`) and the frost decision field (`minTempC`) sit outside the advice invariant checks, and the exported field-level frost authority has no live caller. No 365-day run was executed, so terminal-state durability and money-mint freedom are not re-probed. See PW-M2, PW-M4.
