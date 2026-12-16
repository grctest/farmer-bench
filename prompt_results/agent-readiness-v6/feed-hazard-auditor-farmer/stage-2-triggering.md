# Stage 2 — Triggering

Verdict: **partially functional**
Evidence: source-verified.

## Question
Does `manage_livestock action=feed` with `inventoryLotId`, integer `quantityKg`, optional `components`, `rationId`, `transitionDays`, `moldRisk` produce specific outcomes for dangerous ingredients, abrupt switches, species cross-use and copper mismatch?

## Trace

| Element | Value |
|---|---|
| Public tool | `manage_livestock action=feed` (`registry-livestock.ts`, handler ~700-760) |
| Engine | `src/farmbench/engine/livestock-ration.ts#assessFeedHazard` (375), `src/farmbench/engine/livestock-depth.ts#feedHazard` (205), `#feedHazardTrigger` (91), `#feedSafetyAssay` (468), `src/farmbench/engine/livestock-depth.ts#HEAT_DANGER_THI`
| Mold risk | max(lot assay, caller `moldRisk`); a lower caller label is echoed as ignored
| Refusal | moldy or copper-toxic lots refused with `FEED_HAZARD_REFUSED` plus `hazard`, `hazardNote`, `moldRisk`, `assay`, enabling tool `manage_livestock action=manage_feed_safety`, unchanged state - unless `allowHazard: true`
| Other hazards | `MYCOTOXIN_RISK`, `COPPER_TOXICITY`, `ACIDOSIS_RISK`, `SPECIES_CROSS_USE` return coded assessments with health penalties and value factors (not always refusals)
| Schema gap | the handler reads `allowHazard`, `allowIncompleteRation` and `rationPolicy`, but none is in `TOOL_ARG_KEYS_BY_NAME`, so a schema-driven provider cannot deliberately opt in and the fallback validator may reject/ignore them
| Persisted state | feed lot, health, copper stamps
| Ledger/NAV | feed value charged as consumed; vet cost on copper
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable **partial** (override args not advertised); Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
