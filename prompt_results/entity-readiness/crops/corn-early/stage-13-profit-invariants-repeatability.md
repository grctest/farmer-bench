# Stage 13: Profit, invariants and repeatability

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | Full `corn_early` work-order and sale tool set. |
| Exported schema | Closed schemas; caller economics ignored. |
| Registration / availability | Registered once; guard paths fail safely. |
| Handler / dispatcher | Late/voided planting, untrafficable field, broken combine, wet bin return specific non-destructive codes. |
| Engine mutation | −4% premium seed, 150 lb/ac N, P/K, lime, crop protection, 53 L/ha planting, fuel, drying (4–8¢), shrink (1.3–1.4¢), freight, insurance and custom work post through the ledger. |
| Scheduler / Night caller | `tick.ts#runTick:80` runs canonical system order and calls `state/invariants.ts#assertStateInvariants:106`. |
| Persisted state / invariants | Lot, quality, receivable and NAV survive tick year boundary. |
| Observation / alert | `observe.ts#buildObservation:2377` publishes state and enabling tools. |
| Ledger / NAV settlement | `postLedgerEntry`/`scoreFarmRun`; balanced postings, no money mint found. |
| Exact source symbols | `tick.ts#runTick`, `state/invariants.ts#assertStateInvariants`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`. |

## Stage-specific reality

A second season respects the rotation interval of 1, continuous-corn penalty and pathogen/weed pressure through persisted field history. The central economic thesis — a shorter, frost-flexible crop with a 195 bu/ac ceiling, 0.96 yield and 0.55 disease rating earning its place only where frost escape matters — cannot be verified from source: no fixed-seed 365-day `corn_early`-vs-`corn` P&L was run. Guard paths fail safely and invariant wiring is present; source review found no money mint.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Second season durable | field history + `continuousCornYieldFactor` | source-verified | full |
| Invariants asserted across tick | `tick.ts:80` → `invariants.ts:106` | source-verified | full |
| Guard paths non-destructive | work-order/grade guards | source-verified | full |
| 365-day P&L vs corn | not probed | not verifiable | not claimed |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- **CE-02/CE-03/CE-04/CE-05** — alias/calendar/disclosure findings; not invariant breaches.

## Stage verdict

Invariant wiring and guards are present; full-season economic comparison is not claimed without a probe.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.
