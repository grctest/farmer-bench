# Stage 10 - Settlement, ledger and NAV

**Gate (Settled and durable):** the 2,000¢ subscription posts once through `postLedgerEntry`; cash and NAV reflect it at the same tick; `scoreFarmRun` accounts for it; no second path recharges the same subscription.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Fee posts through the ledger | `postLedgerEntry(state.ledger, state.clock, 'Advice visit: paid_weather_service', [{professional_fees,debit},{cash,credit}])` (`src/farmbench/tools/registry/info-advice.ts:628-647`) | source-verified |
| Cash derived from the ledger at the same call | `finance.cashCents = accountBalanceCents(ledger, 'cash')` (`info-advice.ts:686-691`); cash is an asset so credit reduces it (`src/farmbench/engine/ledger.ts:418-435`) | source-verified |
| Posting is balanced and once-safe | `postLedgerEntry` rejects unbalanced entries and supports an optional `onceKey` (`ledger.ts:150-191`); per-day advice dedupe and dispatcher idempotency provide the once semantics here | source-verified |
| Subscription fee posts once | `subscribe` calls `payCash(state, offer.costCents, ...)` once after the `ALREADY_ACTIVE` guard (`src/farmbench/tools/registry/info-economy.ts:535-558`) | source-verified |
| NAV accounts for the fee | `defaultPricers.accountBalance` reads every ledger account via `accountBalanceCents` (`src/farmbench/engine/scoring.ts:303-310`); `professional_fees` is an expense account (`src/farmbench/engine/ledger.ts:117`), so it reduces retained profit and NAV | source-verified |
| `scoreFarmRun` is the scoring entry | `scoreFarmRun` scores opening vs terminal on the policy basis (`src/farmbench/engine/scoring.ts:1291`) | source-verified |
| Persistence across `runTick` | `runTick` runs systems in canonical order then `assertStateInvariants` (`src/farmbench/engine/tick.ts:83-120`); ledger and `infoNetwork` are ordinary `FarmState` fields | source-verified |
| No second recharge path | Only `get_advice` and `subscribe` post advice-related expenses; grep of `src/farmbench` finds no other `paid_weather_service` posting site | source-verified |
| Signal delivery is a state write, not a post | `advanceAdviceNight` writes `deliveredSignals` without touching the ledger (`src/farmbench/engine/market-advice.ts:433-481`) | source-verified |

## Trace

- **Public tool/action and exact schema:** `get_advice`, `subscribe`, `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`.
- **Registration/availability predicate:** as stages 1 and 5.
- **Handler:** purchase branch `info-advice.ts:628-728`; `subscribe` `info-economy.ts:550-579`.
- **Engine mutation:** one balanced posting per distinct paid read; subscription `payCash` once per year.
- **Scheduler/Night caller:** `advanceAdviceNight` in Finance Night (`finance-system.ts:185`); `closePeriod` and statements derive from the same journal (`lat.md/finance.md:12-15`, committed-artifact).
- **Persisted state and invariants:** `assertLedgerBalanced` (`ledger.ts:437-450`) and the invariant hub check that ledger cash equals `finance.cashCents` (`lat.md/invariants.md:15`, committed-artifact).
- **Observation/alert:** postings visible in observation and financial reports; no separate fee alert.
- **Ledger/NAV settlement:** one debit `professional_fees` / credit `cash` per read; NAV includes the expense once.
- **Exact source symbols:** `postLedgerEntry`, `accountBalanceCents`, `payCash`, `scoreFarmRun`, `defaultPricers`, `runTick`, `assertLedgerBalanced`.
- **Evidence class:** source-verified; no replay.

## Assessment

**Pass.** The 2,000¢ fee posts once through the canonical ledger, cash and NAV both reflect it in the same returned state/tick, scoring reads it through the shared ledger pricers, and no alternative path recharges it. The delivered weather signal is a pure state write.
