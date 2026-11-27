# Stage 5 — Feed reserves and mortality

**Question:** do cover days and drought-driven shortage settle real mortality?

**Design intent:** `lat.md/nutrient-herd-detail.md#Reserves and mortality` pins `reserveCoverageDays`, `conditionDrift`, `dailyMortality` and the 999 unbounded sentinel.

**Source-verified chain:**
- `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` publishes cover days (999 sentinel); `#conditionDrift` starts +0.02/day and subtracts up to 0.35 (water), 0.25 (feed), 0.2 (disease); `#dailyMortality` starts 0.0002/day with cause-specific additions.
- `src/farmbench/engine/livestock.ts:294-302` calls `conditionDrift` with live sufficiency/health/stress and applies `healthDelta`.
- `src/farmbench/engine/livestock-tick.ts:1195-1215` calls `settleMortality` (`livestock-tick-helpers.ts`) with feed/water sufficiency, grazing penalties and drought-inflated need; `advanceHerdForTick` writes integer `mortalityHeadLost` and a carried debt.
- `src/farmbench/engine/observe-views.ts:2230` surfaces `coverDaysRemaining` per herd; `reserveQualityReport` supplies low-cover alerts.

**Assessment:** Reserves, condition, health and integer head loss are all live and share the same sufficiency inputs, so neglect in a drought really kills animals. Observation of cover days exists; the missing piece is the drought-specific alert consistency (F1) and the understated water demand notice (F2).

**Fix:** none beyond F1/F2; optionally add a `droughtMortalityCents` realized-loss readout so the agent can attribute deaths to the drought.
