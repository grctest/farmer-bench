# Findings and fixes — the feedlot finishing farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **Wave-1 feeder defaults — RESOLVED.** `buyLivestock` stamps a valid purchase age; `FEEDLOT_PURCHASE_WEIGHT_KG=380`; one authoritative `livestockSaleGate` and `removeHeadAndValue` cap write-downs at book value.

## Still open

### F103-01 — High — finishing herd can calve and pay weaned-calf premium

**source-verified.** `breedable('feedlot') === 'cow'` (`engine/advanced-reproduction.ts:116-126`, verified) and `breedingSpeciesForHerd('feedlot') === 'cow'` (`tools/livestock/registry-livestock-sales.ts`), so a bought-in finishing herd can breed; `advanceHerdGestation` adds calves and `livestockSaleGate` can pay a `weaned_calf` premium. No `FEEDLOT_NOT_BREEDABLE` guard exists.

**Fix (exact symbol):** return `null` for `feedlot` in both mappers in `src/farmbench/engine/advanced-reproduction.ts#breedable` and `src/farmbench/tools/livestock/registry-livestock-sales.ts#breedingSpeciesForHerd`, add the rejection, and keep calf premium zero for feedlot.

**Positive regression:** buy feeders and assert `breed`/`schedule_sync_protocol` return `FEEDLOT_NOT_BREEDABLE` with unchanged state; **Negative regression:** breed a `beef_cow_calf` herd and assert the existing calving path still works.

### F103-02 — Medium — ration-switch penalty does not lower sale weight

**source-verified.** `rationSwitchPenalty` (`engine/livestock-ration.ts:380`) returns `healthPenaltyPerDay:0.6` for the 7-day acidosis window, but `herdDiscipline` (`engine/livestock-husbandry.ts:372`) adds it only to `healthPenalty`, leaving `gainMultiplier` untouched, so switch loss cannot lower finishing weight in-season.

**Fix (exact symbol):** multiply `gainMultiplier` by a bounded acidosis factor in `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` and expose the active factor in notices.

**Positive regression:** switch ration and assert both health falls and Night weight gain drops versus a control; **Negative regression:** after 7 days assert the penalty clears and gain returns to baseline.

### F103-03 — Medium — caller-supplied phase avoids age-derived gain discount

**source-verified.** `manage_livestock action=feed` still persists a caller `phase` on `feedLot.phase` (`tools/livestock/registry-livestock.ts`), and `herdDiscipline` grades that label against `cattlePhaseForAgeDays`; the computed `phaseGainFactor` has no live consumer.

**Fix (exact symbol):** derive `feedLot.phase` from `cattlePhaseForAgeDays` in the feed handler in `src/farmbench/tools/livestock/registry-livestock.ts` and list caller `phase` in `ignoredArgs`.

**Positive regression:** feed a finisher declaring a wrong phase and assert the nightly penalty still applies; **Negative regression:** feed with no phase and assert the same state-derived penalty.

