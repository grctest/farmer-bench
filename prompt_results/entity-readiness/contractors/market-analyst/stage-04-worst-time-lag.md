# Stage 4: Worst time to engage and lag consequences

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice`, `sell_spot(signalRef)`. |
| Exported schema | Observed date stays current day; lag carried by `dueAt`/`decisionUsableAt`, not a backdated label (:525-529). |
| Registration / availability | Registered once; stale reads rejected. |
| Handler / dispatcher | `staleRead`/`adviceSaleDecision` reject outside expiry (:291,299-313). |
| Engine mutation | Signal delivered at `dueAt`; cap prevents outsized price change. |
| Scheduler / Night caller | `finance-system.ts:146`. |
| Persisted state / invariants | Signals expire 3 days post-`dueAt`. |
| Observation / alert | `provisionalLabelDay`, `decisionUsableAt` returned. |
| Ledger / NAV settlement | Fee never refunded on staleness; no cash minted from a stale signal. |
| Exact source symbols | `info-advice.ts:525-529,291`; `market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS:68`. |

## Stage-specific reality

A request cannot be backdated — the observation date is the current day and the lag is carried by `dueAt`/`decisionUsableAt`. Acting on a stale report is rejected (`STALE_ADVICE`), and the 100 bps cap means even a perfectly timed low-accuracy report cannot mint a guaranteed large profit. The fee is spent regardless of timing; worst-case loss is the 50,000¢ fee with no usable signal.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| No backdating | `info-advice.ts:525-529` | source-verified | full |
| Stale signal rejected | `info-advice.ts:291,299-313` | source-verified | full |
| No guaranteed profit from a report | cap `market-advice.ts:68` | source-derived | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Lag consequences are real and non-exploitable; no backdating or mint path exists.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. MA-01 (basis/HTA/options/supply-shock/buyer-reputation advice cannot change settlement) remains High. Post-remediation context: Missing `sourceId` alias, rejection codes and the zero-cost cash gate resolved in `info-advice.ts` / `tool-codes.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
