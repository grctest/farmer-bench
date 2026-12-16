# Findings and fixes — warm-winter vernalization

Verdict **READY-WITH-GAPS**: chilling gates development, but in-horizon harvest and paired evidence are missing.

## F1 [Medium] Winter-wheat harvest is unreachable in a 365-day run

- **Where:** harvest horizon gates `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop`, `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays`, `HARVEST_HORIZON_REQUIREMENTS`.
- **Why:** the prompt notes `OUTSIDE_HARVEST_WINDOW`; a winter crop planted in-year matures next year, so the agent can never settle a successful winter crop.
- **Fix:** open the season with an already-planted winter stand, or extend the harvest horizon for winter crops, and alert when projected harvest > 365.
- **Evidence:** committed-artifact (prompt note) + source-verified horizon helpers referenced in lat.md `crop-operations#Hauling and storage`.

## F2 [Medium] Chilling accrual uses today's soil temperature for every past day

- **Where:** `src/farmbench/engine/agronomy.ts#chillingHoursSincePlanting` (`elapsedDays × 24 × hourlyRate(soilTempC)`).
- **Why:** a warm day read after a cold week retroactively lowers the whole accumulation; the result is path-dependent on read timing.
- **Fix:** accrue daily in the tick and persist `vernalizationHours`.
- **Evidence:** source-verified.

## F3 [Medium] No vernalization counterfactual lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Why:** the yield consequence of a failed winter is unmeasured; the prompt notes no lens exists.
- **Fix:** add `vernalization_met`/`vernalization_failed` with a winter-wheat opening stand and a NAV metric, then regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F4 [Low] Vernalization loss is not itemized in the yield explain block

- **Where:** `src/farmbench/engine/observe-views.ts#harvestExplainView`.
- **Fix:** add a `vernalization` limiter with its loss share.
- **Evidence:** source-verified (explain block reads named helpers only).

## F5 [Low] Requirement is a single constant

- **Where:** `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` re-exported via `agronomy.ts#WINTER_WHEAT_CHILLING_HOURS`.
- **Fix:** read per-crop requirements from the catalog with the constant as fallback.
- **Evidence:** source-verified.

## Verified working

- **source-verified** chilling hours accrue from soil temperature with a warm-night share, year-aware.
- **source-verified** `stageForStandGdd` clamps flowering/grain-fill/mature to vegetative when unsatisfied.
- **source-verified** `effectiveGddForDay` scales thermal time by the vernalization fraction.
- **source-verified** late-planting fitness reaches yield potential and a failed stand can be terminated and replanted.
