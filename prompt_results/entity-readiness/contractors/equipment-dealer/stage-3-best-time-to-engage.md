# Stage 3: Best time to engage

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `get_advice` (0-day lag, 0¢), `buy_machine` (tier lead-time queue). |
| Exported schema | `topic`, `source`; no caller-set lag/fee. |
| Registration / availability | Registered once; `ADVICE_FRESHNESS_DAYS=3` governs retained reads (`info-advice.ts:69`). |
| Handler / dispatcher | `advisedLagDays(source.lagDays, subscriptions, current, source.id)` (:456-461) resolves lag from state; freshness `expiresAt = current+3` (:530). |
| Engine mutation | `buy_machine` computes `deliveryDay` from catalog lead time (:1083) and queues the machine. |
| Scheduler / Night caller | `tick.ts#runTick` advances queued deliveries. |
| Persisted state / invariants | Pending orders and `AdviceRead.expiresAt` persist. |
| Observation / alert | `get_advice` returns `expiresAt`, `freshnessDays`, lag; `buy_machine` returns `queuePosition` (:799). |
| Ledger / NAV settlement | Advice 0¢ but 0.25 owner-hours; purchase posts at order. |
| Exact source symbols | `info-advice.ts:69,456-461,530`; `machinery.ts#buy_machine:1083`. |

## Stage-specific reality

A 0-day lag and 0¢ fee make advice cheap and fast, but a new machine carries a 7–42 day lead time that the agent can see before ordering (`queuePosition`/lead-time data). `get_advice` freshness is enforced through `expiresAt` and `activeAdviceReads`, not assumed — a stale retained read is rejected via `adviceReadId` (`STALE_ADVICE`, :291). Best practice (advise early, order early) is supportable from source.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Lag 0 and freshness enforced | `info-advice.ts:69,456,530,291` | source-verified | full |
| Lead time visible before order | `machinery.ts:799,1083` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None at this stage.

## Stage verdict

Freshness and lead-time are observable and enforced; advisory timing is not assumed.

Legend: **source-verified** = direct read of current `src/`; **source-derived** = consequence of source, not executed.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. M-1 (`equipmentDealerQuote` has no live caller) remains Medium. Post-remediation context: H-1 module — `quote.ts#equipmentDealerQuote` exists with an ignored-caller-price key list. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/quote.ts#equipmentDealerQuote`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
