# Gate 3 - Progressive and bounded

**Verdict: Pass.** Litter decay, health debit, lay/shell loss, floor-egg loss and storage aging accumulate over nights under explicit clamps with integer egg units and dozens.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | Repeated omitted chores and collections across nights |
| Registration/availability predicate | Flock live; species detail for litter aging |
| Handler | Night passes `advanceSpeciesChoresNight`, `advanceLayerProgramNight`, `advanceHerdForTick` |
| Engine mutation | `litterConditionPct`, `healthPct`, `productUnits`, `floorEggAgeDays`, `floorEggContaminationPct`, egg-lot `grade`, `poultryCycle.batches[].shellQualityPct` |
| Scheduler/Night caller | Night phase of the daily tick |
| Persisted state | as above |
| Observation/alert | `SPECIES_CHORE_MISSED`, `FLOOR_EGG_DEGRADED`, `EGG_COLD_CHAIN`, `EGG_STALE` |
| Recovery action | Chores, collection, molt, treatment |
| Buyer/disposal gate | Egg grade multipliers and contaminated-lot refusal |
| Ledger/NAV settlement | Chore cost, egg sale value |
| Exact source symbol | `floorEggDegradationFor` (`poultry.ts:731-766`), `collectableEggUnits` (`:800-811`), `broodinessSuppressionFor` (`:773-793`), `advanceSpeciesChoresNight` (`species-husbandry.ts:928`) |
| Evidence class | source-verified |

## Clamps

- Litter condition is bounded to `[0, 100]` by the patch writes (`species-husbandry.ts:338-342,953`).
- Floor-egg broken share is capped at `FLOOR_EGG_MAX_BROKEN_PCT = 60`, contamination at `50`, and the combined `lossPct` is the clamped union so no unit is subtracted twice (`poultry.ts:49-56,753-765`).
- Collectable units never exceed the accrual and never round up (`collectableEggUnits:800-811`).
- Broodiness suppression is at most `0.5` and floors at `1 - 0.5` (`broodinessSuppressionFor:773-793`).
- Egg grade can only step down (`A/free-range A -> B -> C`) and never re-fires for the same age (`species-husbandry.ts:1043-1062`).
- Shell quality is `[0,100]` with molt -6 and recovery +4 (`poultry.ts:624,856`).
- Health is `[0,100]`; mortality is integer and bounded (`livestock.ts:310`, `settleMortality`).

## Progression

Uncollected units age: after the `FLOOR_EGG_GRACE_DAYS = 2` grace, effective age scales with wet litter (`1.5x`) and warmth, driving a union loss that removes units from the flock bucket each Night. Leftover units also suppress lay through a bounded broodiness factor. Stored egg lots step from `A` to `B` at 7 warm / 21 cold days and to `C` at 14 warm days. A molting batch lays at `0.15` multiplier until the 45-day recovery.
