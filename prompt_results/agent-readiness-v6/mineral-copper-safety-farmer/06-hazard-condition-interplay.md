# Stage 6 — Hazard and condition interplay

**Gate result:** Exposed ✓ / Reachable ✓ / Executed ✓ / Effective ✓ / Observable ✓ / Settled ✓ / Repeatable ✓ — **fully functional**. The prior "hazard helpers have no live tick caller" finding is **refuted** at current source. **source-verified**; no runtime probe.

## Full trace

| Field | Detail |
|---|---|
| Public tool / action | `manage_livestock action=feed` with `components`, `inventoryLotId`, `quantityKg`, `moldRisk`, `rationId`, `transitionDays`, `allowHazard`; `manage_livestock action=manage_feed_safety` (sample/hold/release/dispose/replace); read-only `get_herd_status`, `get_welfare_report`, `track_condition`, `assess_mineral_status`. |
| Exact schema | `manage_livestock` advertises feed args in `livestock.ts#manageLivestock` description (line 97) and provider keys via `fallbackArgKeysFor` (`moldRisk`, `inventoryLotId`, `quantityKg`, `rationId`, `transitionDays`). `allowHazard` is read by the handler (registry-livestock.ts 727, 747) but is **not declared in the provider schema or tool description** (Low drift; it still reaches the handler because undeclared keys pass validation — `tool-validation.ts#unsupportedToolArgs` line 151 skips undeclared keys). Careful balancers do not need it. |
| Registration / availability | Same single `manage_livestock` registry entry; feed handled by `LIVESTOCK_ACTION_HANDLERS['feed'] = feedLivestock` (registry-livestock.ts 3634), with cohort scoping via `parseAnimalScope` (385-397). `manage_feed_safety` is a follow-up/husbandry action. |
| Handler | `feedLivestock` (`registry-livestock.ts` 620-970): validates ration completeness (640-675), checks `feedSafetyAssay(lot)` and `assessFeedHazard` (697-725), refuses moldy/copper hazard unless `allowHazard:true` (726-745), applies copper poisoning on the opt-in hazard path (746-793), stamps `copperDoseStamps` (945-952), sets `feedQuality.sourceId` (962-970). |
| Engine mutation | `livestock-ration.ts#assessFeedHazard` (called at 720) returns `MYCOTOXIN_RISK` / `COPPER_TOXICITY` / `abrupt-switch` outcomes; `livestock-depth.ts#feedHazard`/`#feedSafetyAssay`/`#feedHazardTrigger` (205-240, 468-...) cap nitrate/mold/cottonseed/urea per head and assay contamination at ≥18% moisture or ≤0.4 quality; `livestock-health.ts#feedHazardHealthFactor` (262-276) linearly cuts health contribution above tolerance. |
| Scheduler / Night caller | Confirmed live chain: `livestock-depth.ts#feedHazardTrigger` → `#feedHazardLotNotice` (116-142) called from `livestock-tick.ts` line 1474; `feedHazardHealthFactor` called from `livestock-tick.ts` line 1464; the Night active-feed-lot path (`livestock-tick.ts` 1422-1483) reads the persisted lot, flags copper mismatch for sheep on `mineral-mix`, scales `feedQuality`, and sets `hazardHealthPenalty`/`hazardMortality`. `conditionDrift` (`livestock.ts` 305) and `dailyMortality` (`livestock-tick-helpers.ts` 448) consume the sufficiency/deficiency terms; `nextBcsHistory` appends nightly for tracked herds. |
| Persisted state & invariants | Hazard outcomes are persisted on lots (`storageQuality`, `moisturePct`, `wetHoldingHours`) and herd feed reserve/quality (`feedQuality.sourceId`), never from caller grade labels; `feedReserveKg/ValueCents` finite ≥0; `copperDoseStamps` bounded/unique (invariants-livestock.ts 169-180). |
| Observation / alert | `FEED_HAZARD_LOT` notice on first hazardous Night (`livestock-tick.ts` 1471-1482); refusal data in `feedLivestock` names `manage_feed_safety` (741); `get_herd_status` publishes feed quality/care/reserves and BCS trend; `observe-alerts.ts` publishes copper pre-feed warning (3205-3217). |
| Ledger / NAV | Hazard downgrade reduces production/health/condition and adds mortality, feeding `livestockNavValueCents`; a refused hazard leaves state unchanged; a paid `manage_feed_safety` dispose/replace posts its own once-keyed entry. No gift/label path bypasses the mineral safeguards. |
| Exact source symbols | `registry-livestock.ts#feedLivestock`, `#LIVESTOCK_ACTION_HANDLERS`; `livestock-ration.ts#assessFeedHazard`, `#SPECIES_RATIONS` / `#TMR_COMPONENTS` / `#evaluateRation`; `livestock-depth.ts#feedHazard`, `#feedSafetyAssay`, `#feedHazardTrigger`, `#feedHazardLotNotice`, `#nextBcsHistory`; `livestock-health.ts#feedHazardHealthFactor`; `livestock-reserves.ts#conditionDrift`, `#dailyMortality`, `#reserveQualityReport`; `livestock-tick.ts` 1422-1483, 1464, 1474; `livestock.ts` 305; `livestock-tick-helpers.ts` 448. |
| Evidence class | **source-verified** |

## Evidence matrix

| Material claim | Class | Source | Result |
|---|---|---|---|
| Mycotoxin/abrupt-switch hazards reach feed handler and Night downgrade | source-verified | `assessFeedHazard` caller 720; Night 1422-1483 | Confirmed |
| Species cross-use / copper mismatch flagged for sheep on `mineral-mix` | source-verified | `copperSpeciesTolerance`, `SPECIES_RATIONS.sheep.forbidden`, Night 1451-1460 | Confirmed |
| Hazard helpers have live tick callers | source-verified | `feedHazardTrigger` → `feedHazardLotNotice` → tick 1474; `feedHazardHealthFactor` tick 1464 | Confirmed (refuted prior finding) |
| Hazards reach condition and mortality | source-verified | `hazardHealthPenalty` → `herdSufficiency` 1511; `hazardMortality` → mortality 1577; `conditionDrift`/`dailyMortality` callers | Confirmed |
| Observations disclose the hazard | source-verified | `FEED_HAZARD_LOT` notice + refusal `enablingTool` + herd status | Confirmed |
| Mineral safeguards cannot be bypassed by hazard inputs | source-verified | refusal path 726-745 requires opt-in; caller `moldRisk` only lowers/echoes, lot assay authoritative | Confirmed |

## Stage verdict

Fully functional. The feed/hazard path is live, state-derived and observable. The undeclared `allowHazard` argument is a Low discoverability drift that does not affect the careful trace-mineral path.
