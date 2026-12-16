# Stage 6 — Hazard and condition interplay

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do feed hazards (mycotoxin, abrupt switch, species cross-use, copper mismatch) reach condition, mortality and observations without bypassing mineral safeguards?

## Trace

| Element | Value |
|---|---|
| Public tool | `manage_livestock action=feed` (handler in `src/farmbench/tools/livestock/registry-livestock.ts`, `assessFeedHazard` call at 723) |
| Engine | `src/farmbench/engine/livestock-ration.ts#assessFeedHazard` (375), `src/farmbench/engine/livestock-depth.ts#feedHazardTrigger` (91, called by `feedHazard` line 129), `#feedHazard` (205), `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor` (262, live in the tick at `livestock-tick.ts:1464`)
| Live callers | `feedHazard` from `livestock-movements.ts:567` (material lots), `livestock-tick.ts:1437`, `livestock-depth.ts:95`
| Mold risk | max of lot `feedSafetyAssay` and caller `moldRisk`, so a clean lot cannot be relabelled to escape a penalty; a caller label below the assay is echoed as ignored
| Refusals | moldy or copper-toxic lots refused unless `allowHazard: true`, with `FEED_HAZARD_REFUSED`, hazard, assay and enabling tool
| Persisted state | `feedLot`/`feedQuality`, health, condition
| Observation | hazard notice, condition trend
| Ledger/NAV | feed value charged as consumed
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
