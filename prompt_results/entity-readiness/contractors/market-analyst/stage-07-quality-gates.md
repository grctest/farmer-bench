# Stage 7: Service quality and gates

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice`, `sell_spot(signalRef)`. |
| Exported schema | `signalRef` consumed by `sell_spot`; topic-specific data returned. |
| Registration / availability | Registered once. |
| Handler / dispatcher | `adviceQualityMultiplier` and fidelity chain shape the observation (:468-519); `sell_spot` applies multiplier only for price (:568-575). |
| Engine mutation | Signal persisted; memo appended for non-price topics (:148-155). |
| Scheduler / Night caller | `finance-system.ts:146`. |
| Persisted state / invariants | Signals and reads persist; invariant hub validates. |
| Observation / alert | `adviceSignalView` in observe-views (:984). |
| Ledger / NAV settlement | Only price signal changes settled cash. |
| Exact source symbols | `info-advice.ts:468-519`; `market-advice.ts#adviceSalePriceMultiplier:438`; `markets-tool-sell-spot.ts:148-155,568-575`. |

## Stage-specific reality

The 0.60/0.10 draw is applied and a poor roll degrades the observation, but a poor report only changes the bounded price multiplier; there is no gate that turns basis/HTA/options/supply-shock guidance into a different sale path. Price-spike and supply-shock advice therefore feed a memo, not a decision (MA-01). The cap prevents an extreme value from minting an outsized sale.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Draw applied to observation | `info-advice.ts:468-519` | source-verified | full |
| Non-price advice cannot change sale path | `market-advice.ts:438-455` | source-verified | partial — MA-01 |
| Extreme value bounded | cap `:68,451-454` | source-derived | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | partial | full | full | full |

## Findings

- **MA-01 (High)** — Non-price topics are advisory-only.

## Stage verdict

Quality mechanics are live, but most advertised advice cannot become a decision.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. MA-01 (basis/HTA/options/supply-shock/buyer-reputation advice cannot change settlement) remains High. Post-remediation context: Missing `sourceId` alias, rejection codes and the zero-cost cash gate resolved in `info-advice.ts` / `tool-codes.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
