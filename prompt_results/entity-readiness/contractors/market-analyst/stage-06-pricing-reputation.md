# Stage 6: Pricing and reputation

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice`, `sell_spot(signalRef)`. |
| Exported schema | `costCents` not an input; `publishedCostCents`, `subscriptionWaiver` returned. |
| Registration / availability | Registered once. |
| Handler / dispatcher | `advisedVisitCostCents` returns 0 when `market_news` covers the source (:393-398); cash gate at :409. |
| Engine mutation | Fee posts via `postLedgerEntry` when non-zero (:544-563). |
| Scheduler / Night caller | Night delivers signal; no fee re-charge. |
| Persisted state / invariants | Ledger + subscription record persist. |
| Observation / alert | Fee/fee waiver/accuracy/bias in tool data (:620-646). |
| Ledger / NAV settlement | 50,000¢ posts once (or 0 when covered); `scoreFarmRun` accounts for it. |
| Exact source symbols | `info-network.ts:115-123`; `info-subscriptions.ts:165-175`; `info-advice.ts:393-398,620-622`. |

## Stage-specific reality

The 50,000¢ fee is fixed in the profile but state-contingent in effect: an active `market_news` subscription waives it (MA-02, Medium). A caller cannot set it; forged `costCents` arguments are not admitted by the closed schema. Accuracy 0.60 / bias 0.10 shape the report through `adviceObservation` and fidelity, and the no-conflict flag is honest (`sellsRecommendation:false`). Buyer-reputation guidance reports a real band but cannot override a channel price.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Fixed 50,000¢ is subscription-contingent | `info-subscriptions.ts:165-175`; `info-advice.ts:393-398` | source-verified | partial — MA-02 |
| Caller cannot set fee | closed schema; `:620-622` | source-verified | full |
| No-conflict honest | `info-network.ts:122` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- **MA-02 (Medium)** — Published fixed fee is state-contingent (waiver).

## Stage verdict

Fee is caller-proof; the subscription waiver should be documented rather than treated as a defect.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. MA-01 (basis/HTA/options/supply-shock/buyer-reputation advice cannot change settlement) remains High. Post-remediation context: Missing `sourceId` alias, rejection codes and the zero-cost cash gate resolved in `info-advice.ts` / `tool-codes.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
