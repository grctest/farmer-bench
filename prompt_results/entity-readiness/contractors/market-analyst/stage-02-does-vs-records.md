# Stage 2: What it actually does versus what it records

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice` (market topic) → delivered signal → `sell_spot(signalRef)`. |
| Exported schema | `topic`, `signalRef`, `adviceReadId` fallbacks. |
| Registration / availability | Registered once; signal delivered after lag. |
| Handler / dispatcher | `adviceTopicTruth` grounds seven topics (:213-284); `makePendingAdviceRequest` stages a signal (:564-575). |
| Engine mutation | `advanceAdviceNight` stores `deliveredSignals` (`market-advice.ts:368-393`); `sell_spot` applies `adviceSalePriceMultiplier` (:568-575). |
| Scheduler / Night caller | `finance-system.ts:146`. |
| Persisted state / invariants | `deliveredSignals`, `adviceReads` persist. |
| Observation / alert | `adviceSignalView` in observe-views (:984); `decisionUsableAt`/`signalRef` in tool data. |
| Ledger / NAV settlement | Only a `price` signal changes settled cash; others append a memo. |
| Exact source symbols | `market-advice.ts#adviceTopicTruth#adviceSalePriceMultiplier`; `markets-tool-sell-spot.ts:132-155,568-575`. |

## Stage-specific reality

A forecast is produced and persisted, but only the `price` topic changes a marketing outcome: `adviceSalePriceMultiplier` returns 1 for basis/hta/options/supply_shock/buyer_reputation, so those reports are memo-only (MA-01, High). A low-quality price draw changes the bounded multiplier rather than only a label, but the other advertised guidance cannot change a sell/hold decision in settled terms.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Forecast grounded in real state | `market-advice.ts#adviceTopicTruth:213-284` | source-verified | full |
| Only price topic changes settlement | `market-advice.ts:438-455`; `sell-spot:568-575` | source-verified | partial — MA-01 |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | partial | full | full | full |

## Findings

- **MA-01 (High)** — Non-price advice cannot change any settlement.

## Stage verdict

Advice is record-plus-price-effect only; the broader advertised guidance is advisory-only.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. MA-01 (basis/HTA/options/supply-shock/buyer-reputation advice cannot change settlement) remains High. Post-remediation context: Missing `sourceId` alias, rejection codes and the zero-cost cash gate resolved in `info-advice.ts` / `tool-codes.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
