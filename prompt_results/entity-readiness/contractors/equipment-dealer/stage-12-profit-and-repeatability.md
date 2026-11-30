# Stage 12: Profit and repeatability

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice`, `buy_machine`, auction/repair tools. |
| Exported schema | No caller-set economics. |
| Registration / availability | Registered once; second cycle uses a new quote and fresh lead time. |
| Handler / dispatcher | New `get_advice` recommendation and catalog lead time on each cycle; financing priced by `creditRateBps`. |
| Engine mutation | Machine asset, options, loan and fees persist. |
| Scheduler / Night caller | `tick.ts#runTick` advances delivery and interest. |
| Persisted state / invariants | Machine inventory and ledger survive ticks. |
| Observation / alert | Quote, rate, term and queue position disclosed. |
| Ledger / NAV settlement | Price + options + kit + interest + fees post once. |
| Exact source symbols | `machinery.ts:799,1091-1100`; `quote.ts:55`; `credit.ts:647`. |

## Stage-specific reality

A second cycle works with a new quote and fresh lead time from source. Economically, reconciling total dealer cost (price, options, kit, interest, auction/relist fees) against the machine's value requires a fixed-seed season A/B, which was not run. The advertised 800 bps term is absent (M-2) and the quote authority is unwired (M-1), so economics cannot be established from a single seed or scripted reference. Technical support and economics are reported separately.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Second cycle uses fresh quote/lead time | `info-advice.ts:456`; `machinery.ts:1083` | source-verified | full |
| Cost components state-derived | `credit.ts:71-75,647`; `machinery.ts:1435` | source-verified | full |
| Profitability not established | no dispatcher probe | not verifiable | not claimed |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | partial | full | full | full |

## Findings

- **M-1 (Medium)** / **M-2 (Medium)** — affect the economic authority/terms; economics **Not verifiable**.

## Stage verdict

Technical repeatability holds; economic viability requires a fixed-seed probe and is not claimed.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. M-1 (`equipmentDealerQuote` has no live caller) remains Medium. Post-remediation context: H-1 module — `quote.ts#equipmentDealerQuote` exists with an ignored-caller-price key list. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/quote.ts#equipmentDealerQuote`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
