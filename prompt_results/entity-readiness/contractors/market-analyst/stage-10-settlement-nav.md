# Stage 10: Settlement, ledger and NAV

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice`, `sell_spot(signalRef)`. |
| Exported schema | No caller-set amounts; fee and multiplier rule-derived. |
| Registration / availability | Registered once. |
| Handler / dispatcher | Fee posts once via `postLedgerEntry` (:544-563); `sell_spot` posts the settled lot price with bounded multiplier (:568-575). |
| Engine mutation | Balanced ledger entries; cash from `accountBalanceCents`. |
| Scheduler / Night caller | Night delivers signal; no fee re-charge. |
| Persisted state / invariants | Ledger + signals survive ticks/year. |
| Observation / alert | `advicePriceMultiplier` echoed in `sell_spot` result (:759). |
| Ledger / NAV settlement | `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav`/`#scoreFarmRun`. |
| Exact source symbols | `info-advice.ts:544-563`; `markets-tool-sell-spot.ts:568-575,759`. |

## Stage-specific reality

The 50,000¢ fee posts once through a balanced entry and cash/NAV reflect it at the same tick. A fresh price signal changes the settled sale only inside the 100 bps cap and the applied multiplier is echoed. Non-price advice posts no sale effect (MA-01). The fee survives `runTick` and the year boundary; no second path recharges the same report.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Fee posts once | `info-advice.ts:544-563` | source-verified | full |
| Price signal bounded and echoed | `sell-spot:568-575,759` | source-verified | full |
| Non-price advice no settlement | `market-advice.ts:438-455` | source-verified | partial — MA-01 |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | partial | full | full | full |

## Findings

- **MA-01 (High)** — Non-price advice has no settlement effect.

## Stage verdict

Fee settlement is single-post and durable; only price advice reaches NAV.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. MA-01 (basis/HTA/options/supply-shock/buyer-reputation advice cannot change settlement) remains High. Post-remediation context: Missing `sourceId` alias, rejection codes and the zero-cost cash gate resolved in `info-advice.ts` / `tool-codes.ts`. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
