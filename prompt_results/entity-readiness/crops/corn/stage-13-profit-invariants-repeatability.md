# Stage 13: Profit, invariants and repeatability

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | Full corn work-order and sale tool set. |
| Exported schema | Closed schemas; caller economics ignored. |
| Registration / availability | Registered once; guard paths fail safely. |
| Handler / dispatcher | Late planting, untrafficable field, broken combine and wet bin all return specific non-destructive codes. |
| Engine mutation | Seed/N/P/K/lime/crop protection/fuel/drying/freight/insurance/custom-work costs and graded sale post through the ledger. |
| Scheduler / Night caller | `tick.ts#runTick:80` runs canonical system order and calls `state/invariants.ts#assertStateInvariants:106`. |
| Persisted state / invariants | Lot, quality, receivable and NAV survive tick year boundary. |
| Observation / alert | `observe.ts#buildObservation:2377` publishes state and enabling tools. |
| Ledger / NAV settlement | `postLedgerEntry`/`scoreFarmRun`; balanced postings, no money mint found. |
| Exact source symbols | `tick.ts#runTick`, `state/invariants.ts#assertStateInvariants`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`. |

## Stage-specific reality

A second corn season respects continuous-corn penalty, rotation memory and pathogen/weed pressure through persisted field history. Guard paths fail safely. A full fixed-seed 365-day dispatcher P&L was not run, so profitability is **Not verifiable** — it cannot be inferred from the scripted reference or one seed. Source review found no money mint; invariant wiring is present.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Second season durable | field history + `continuousCornYieldFactor` | source-verified | full |
| Invariants asserted across tick | `tick.ts:80` → `invariants.ts:106` | source-verified | full |
| Guard paths non-destructive | work-order/grade guards | source-verified | full |
| 365-day P&L | not probed | not verifiable | not claimed |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- **CR-03 / CR-08 (Low)** — advisory helper and provenance; not invariant breaches.

## Stage verdict

Invariant wiring and guards are present; full-season profitability is not claimed without a probe.

Legend: **source-verified** = direct read; **source-derived** = consequence; **runtime-probed** = none.
