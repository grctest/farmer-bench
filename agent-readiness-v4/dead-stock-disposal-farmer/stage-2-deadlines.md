# Stage 2 — Deadlines (v4, seed 1)

**Fix landed (DS-07).** The "severity-scaled" deadline is now actually scaled by carcass condition. `src/farmbench/engine/livestock-husbandry.ts:1106-1110` computes `severity = deadStockConditionSeverity({healthPct, diseaseSeverity})` and `deadlineDays = deadStockDeadlineHours(severity)/24`, then tests `deadStockCompliance(severity, hoursElapsed)` (`:1111`). The observation slice uses the same severity source (`observe-views.ts:581-589`). `waste-system.ts#deadStockDeadlineHours:167-187` returns 24–72 h by severity, matching `lat.md/environmental-systems.md#Waste handling`.

**Still-open (DS-08).** `LATE_DISPOSAL_FINE_CENTS = 15_000` (`livestock-husbandry.ts:995`) is still charged only inside `husbandry_task dispose` (`src/farmbench/tools/registry/animal-care.ts:425`); there is still no unconditional per-night overdue duty, and the fine is still flat rather than day-/severity-scaled. A standard run that ignores disposal still accrues no late fine.

**Agent impact.** The published deadline is now honest and visible; the penalty for missing it still requires the agent to self-report via the dispose action. Source-verified, runtime not re-probed.
