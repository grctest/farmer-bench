# Stage 4 — Options and futures

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`open_option`, `settle_option`, `buy_futures`, and `close_position`: catalog premiums/strikes, margin, engine marks, exercise/expiry, forced Night liquidation, and balanced cash/NAV settlement.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` (`open_option`, `settle_option`), `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`buy_futures`, `close_position`) | registered once |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `underlyingPriceCents`/`exercise` admitted but ignored by `settle_option` |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | typed validation |
| Handler | `settle_option` invoke in `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` | marks to `marketPrice`, reports `ignoredArgs` |
| Engine mutation | `src/farmbench/engine/options.ts#optionPremiumCentsPerUnit`, `#optionIntrinsicValueCents`, `#shouldExerciseOption`, `#settleOptionPosition`, `src/farmbench/engine/markets.ts#FUTURES_INITIAL_MARGIN_RATE`, `src/farmbench/engine/market-system.ts#futuresSettlementEntries` | premium/margin/mark/P&L postings |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts#createMarketSystem`, `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` | forced liquidation at expiry |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState` | positions/margin bounded |
| Observation | `get_options` | positions and marks visible |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | margin and P&L balanced once |

## Positive path

`open_option` prices premium/strike from catalog; `settle_option` calls `shouldExerciseOption` on the engine mark and settles via `settleOptionPosition`; `buy_futures` posts `FUTURES_INITIAL_MARGIN_RATE`; `close_position`/Night `futuresSettlementEntries` realize P&L with losses beyond margin handled.

## Negative / guard path

`UNKNOWN_POSITION` for bad ids; caller `underlyingPriceCents`/`exercise` are ignored and reported. Insufficient margin and expired positions fail safely with specific codes.

## Findings

No stage-specific finding.
