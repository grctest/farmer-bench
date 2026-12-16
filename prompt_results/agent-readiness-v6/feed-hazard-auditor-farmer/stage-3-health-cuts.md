# Stage 3 — Health cuts

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do feed-time hazard penalties and the Night active-lot downgrade reach herd health, dairy dumps and named notices through persisted feed state?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor` (262; linear cut past tolerance), `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (feed-hazard probe at 1437, health factor at 1464)
| Dairy | mastitis/milk outlet dump gates read persisted SCC/temperature, not the hazard label
| Notices | hazard notices from `feedHazardLotNotice` where projected; the dairy dump notice is separate
| Persisted state | `feedLot`, `feedQuality`, health
| Ledger/NAV | dairy dump loses value; health loss raises mortality
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass (health factor is applied on the live tick); Settled pass; Repeatable pass.
