# Stage 5 — Stale lime ceiling drag

Old lime must stop lifting pH and yield response within the audited season.

**Design intent:** `lat.md/crops.md#Soil` documents the three-season published rule and the within-horizon default; `lat.md/precision-agronomy.md#Variable rate` covers lime prescriptions.

**Previously reported now resolved (source-verified + runtime-probed):** old H-1 ("stale-lime drag unreachable in the 365-day horizon") no longer reproduces. `soil-grading.ts:312-314` defines `LIME_STALE_DAYS_WITHIN_HORIZON = round(365 × 0.75) = 274`; `limeStaleStatus:358` defaults `staleAfterDays` to it, and `crop-completion.ts:1756-1772` passes no override while `soilGradingQualityFactor:461` applies `limeStalenessYieldFactor` (0.97). Runtime probe at clock day 300 with default returned `{stale:true, ceilingDragRetained:true, reason:'lime_stale_within_horizon_without_retest', paybackBeyondHorizon:false}`; the explicit three-season request returned `PAYBACK_BEYOND_HORIZON` disclosure as designed. `get_soil_report` (`observe.ts:1052`) and alerts (`observe-alerts.ts:1975`) surface the status.

**Verdict:** stale-lime drag is reachable and consequential within one season.
