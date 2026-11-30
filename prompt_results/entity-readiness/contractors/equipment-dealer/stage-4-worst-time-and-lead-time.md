# Stage 4: Worst time to engage and lead-time consequences

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `buy_machine` (new/used), `get_advice`. |
| Exported schema | `used` flag, `recommendationId`, catalog machine id. |
| Registration / availability | Registered once; used listings immediate, new queued. |
| Handler / dispatcher | `buy_machine` computes delivery from catalog lead time (:1083); used listings deliver immediately (:799). |
| Engine mutation | Queued order bound to a delivery day; no backdating path in args. |
| Scheduler / Night caller | `tick.ts#runTick` advances queue position. |
| Persisted state / invariants | Pending order and delivery day persisted. |
| Observation / alert | `queuePosition` in result data discloses delivery depth. |
| Ledger / NAV settlement | Purchase posts once; late arrival cannot be relabelled immediate by arg forgery. |
| Exact source symbols | `machinery.ts#buy_machine:799,1083`; `info-advice.ts:291,530`. |

## Stage-specific reality

A tier-6 new machine ordered 42 days late cannot arrive in time; the lead-time queue is real and the agent can see the tradeoff (`queuePosition`) before committing. Used machines arrive immediately at condition 58 / 2,000 hours per catalog. No path backdates a queued order to immediate delivery through caller arguments — lead time is read from catalog state, not the request.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Lead-time queue is real | `machinery.ts:1083`; `tick.ts#runTick` | source-verified | full |
| No backdating by caller arg | handler reads catalog lead time | source-verified | full |
| Tradeoff visible before committing | `buy_machine` result `queuePosition` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Lead-time consequences are real and observable; no immediate-delivery bypass exists.

Legend: **source-verified** = direct read of current `src/`; **source-derived** = consequence of source, not executed.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. M-1 (`equipmentDealerQuote` has no live caller) remains Medium. Post-remediation context: H-1 module — `quote.ts#equipmentDealerQuote` exists with an ignored-caller-price key list. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/quote.ts#equipmentDealerQuote`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
