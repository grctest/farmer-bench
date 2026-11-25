# Stage 6 — Hazard and condition interplay

## Stage verdict

Partially functional. `manage_livestock action=feed` hazard inputs are assessed at feed time and reduce health/value, while Night ticks consume the active feed lot with hazard and condition effects; no bypass of mineral safeguards was confirmed (source-verified; runtime not re-probed).

## Scope

Trace `manage_livestock action=feed` hazard inputs and the Night active-feed-lot path: mycotoxin, abrupt-switch, species-cross-use and copper-mismatch hazards reach condition, mortality and observations without bypassing mineral safeguards.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `manage_livestock` action `feed` in `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`, phase `M/A/E`. | source-verified |
| Provider schema / fallback / aliases | Fallback admits `inventoryLotId`, `quantityKg`, `moldRisk`, `transitionDays`/`transition_days`, `phase`, `bunkCmPerHead`. | source-verified |
| Dispatcher validation | `validateToolArgs`; lot/product/quantity checks before mutation. | source-verified |
| Handler | `feedLivestock` builds `assessFeedHazard` inputs (:397-405), debits the lot, credits feed reserve with `hazard.valueFactor`, subtracts `hazard.healthPenalty` and zeroes dairy product units on `MYCOTOXIN_RISK` (:449-484). | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-ration.ts#assessFeedHazard` (:261), `#rationSwitchPenalty`; `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor` (:146); `src/farmbench/engine/livestock-tick.ts:852` applies the Night hazard factor; `src/farmbench/engine/livestock-depth.ts#feedHazardTrigger` (:83). | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` Night pass. | source-verified |
| Persisted state / invariants | `herd.feedLot`, `feedReserveKg`, `healthPct`; `assertLivestock` bounds reserves. | source-verified |
| Observation | `get_herd_status` health/condition/feedQuality; hazard notices via `buildObservation`. | source-verified |
| Ledger / NAV / scoring | Lot value moves into herd reserve; health/condition changes reach `livestockNavValueCents`. | source-verified |

## Positive path

Feeding a moldy lot to dairy cows stamps a mycotoxin hazard, zeroes product units and cuts health; a 7-day transition avoids the abrupt-switch penalty.

## Negative / guard path

Unknown lot → `INSUFFICIENT_INVENTORY`; a hazard never upgrades health or creates mineral clearance; copper risk is assessed only by the minerals path.

## Citations

`src/farmbench/tools/livestock/registry-livestock.ts:385-484`; `src/farmbench/engine/livestock-ration.ts#assessFeedHazard`; `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor`; `src/farmbench/engine/livestock-tick.ts:852`; `src/farmbench/engine/livestock-depth.ts#feedHazardTrigger`.

## Stage findings

- No hazard-wiring defect confirmed for this persona.
