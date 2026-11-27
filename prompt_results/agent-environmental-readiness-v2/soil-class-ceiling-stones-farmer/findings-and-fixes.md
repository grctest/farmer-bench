# Findings and fixes — soil-class ceiling stones farmer

Severity-ranked, source-verified findings.

## H-1 (High) — Stale-lime drag is unreachable in the audited 365-day horizon
**Evidence:** `src/farmbench/engine/soil-grading.ts#limeStaleStatus:347-409` defaults to `LIME_STALE_DAYS_WITHIN_HORIZON = 547.5` (`:312-314`), beyond 365 days; the 3-season rule (`LIME_STALE_SEASONS = 3`, `:301`) is flagged `PAYBACK_BEYOND_HORIZON` (`:362-368`). The only production caller `crop-completion.ts:1756-1772` passes no `staleAfterDays`, so `limeStalenessYieldFactor` (`:412`) never returns 0.97 in one season.
**Fix:** choose a within-season default (e.g. 0.5-0.75 seasons) or have the harvest caller pass an explicit horizon; surface `limeStaleStatus().reason` in `get_field_status`.

## M-1 (Medium-High) — Harvest-time compaction uplift has no implement weight or tyre pressure
**Evidence:** `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor:440-445` calls `compactionUplift` with only `saturation` and `waterFilledPoreSpace`, reducing the term to 0.02 above 0.85 WFPS; the traffic gate blocks work at 0.75 WFPS (`soil.ts#TRAFFICABILITY_MAX_WFPS:408`). The work-order path (`crop-completion.ts:1086-1103`) does pass weight/pressure.
**Fix:** add implement weight/tyre pressure to `SoilGradingQualityInput` and pass it at harvest, or align the wetness threshold with the trafficability band and label the term accordingly.

## M-2 (Medium) — Class ceiling provenance not carried to the agent
**Evidence:** `soil-grading.ts#soilClassYieldTableProvenance:65-75` marks the table `provisional/external-review-pending`, but `observe-views.ts:1691` publishes only the bare `soilClass` and `crop-completion.ts:1123` only `ceilingMult`.
**Fix:** include `soilClassMultiplier`, `evidenceStatus` and `review` in the field observation and valuation row.

## M-3 (Medium) — No grading-awareness profitability proof
**Evidence:** `docs/reference/scripted-year-baseline.json` seed 1 unprofitable; no counterfactual for stone picking / wet-work avoidance.
**Fix:** publish a fixed-seed class-vs-management counterfactual.

## L-1 (Low) — Stone picking reachable only through generic work order
**Evidence:** `stone_pick` is a work-order operation (`crop-operations.ts:1517`, `tools/registry-work-orders.ts:351`) with no dedicated tool, though observation advertises ceilings (`observe-views.ts:1699-1705`).
**Fix:** add a `pick_stones` alias tool (or document `start_work_order{operation:'stone_pick'}` in `lat.md/tool-catalog.md`).

## Verified as working
Class ceiling multiplies settled yield (`crop-completion.ts:750, 947-949`, `yield.ts:17-25`); stone dockage and seeded damage cost are live (`crop-completion.ts:1735-1776, 2447-2460`); work-order wet compaction uses real weight/pressure (`crop-completion.ts:1086-1103`); class/stone/compaction/lime state is exposed (`observe-views.ts:1650-1707, 1831-1833`).
