# Stage 3 — Colony management

**Question:** Do feed/water/treat/requeen/split/reposition and `stand_upkeep` charge once, calibrate Varroa cost/efficacy, honor withdrawal/condemnation, and recover queenless or stressed colonies?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Chore actions charge labour directly with a per-phase cap | `src/farmbench/tools/livestock/registry-livestock-bees.ts#withApiaryChoreCount`, `DIRECT_CHARGE_CHORE_ACTIONS`; `APIARY_CHORE_PHASE_CAP = 8` (`lat.md/tool-plumbing.md:31`) | source-verified | Pass |
| Varroa cost/efficacy/winter are calibrated | `src/farmbench/engine/calibrated-livestock.ts#calibratedVarroaTreatmentCents` line 350, `#calibratedVarroaEfficacy` line 355, `#apiaryWinterSurvivors` line 326 | source-verified | Pass |
| Forced treatment condemns honey and starts withdrawal | `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` line 516, `#honeyLotHoldUntilTick` line 384; `get_bee_treatment_guard` (`bees.ts`) | source-verified | Pass |
| Split strength/id uniqueness and move stress | `engine/bees.ts#deriveSplitReady` line 252; `registry-apiary-upkeep.ts#withHiveMoveStressNotice` | source-verified | Pass |
| Requeen recovery is an alert with enabling tool | `engine/bees.ts` alert line 798 (`queenless: requeen`) | source-verified | Pass |
| `manageApiaryUpkeep` reports carryover economics | `registry-apiary-upkeep.ts` (650 cents/lb default when no price supplied) | source-verified | Pass |

## Trace

- **Public tools/actions:** `manage_bees action:feed|water|treat|requeen|split|reposition|clean_storage|ventilate_storage`, `manage_apiary_upkeep`, `get_bee_treatment_guard`.
- **Handler:** `manageBees` router charges direct chore labour and records `choreCount`/`choreCapacityBound`; action handlers mutate colony reserves, mite load, queen state and split records.
- **Engine mutation:** colony health/honey/mite fields, withdrawal-until tick, split child ids, move-stress stamp, storage ventilation.
- **Night caller:** apiary tick slot (`engine/tick.ts:33`) plus colony updates through `updateColony`.
- **Observation:** alerts with enabling tools (feed/treat/requeen/reposition/store); treatment guard reports `condemns` before acting.
- **Ledger/NAV:** chore labour and treatment costs post once; colony value in NAV.

## What works

Treatment decisions are genuinely consequential: a forced treatment with supers on condemns honey and starts a withdrawal hold that every sale outlet respects. Varroa economics come from calibrated helpers with live callers, and split/move/requeen paths have enabling-tool alerts.

## What is broken or missing

The chore cap (`APIARY_CHORE_PHASE_CAP = 8`) is a per-phase count, so an apiary with many colonies can exhaust care capacity before the agent reaches the neediest hive; the observation reports `choreCount` only if the agent reads the apiary status. `manageApiaryUpkeep` defaults unsold honey to 650 cents/lb when no price is supplied, an advisory price that may differ from the engine's settled price.

## Fix

Publish `choreCount`/`choreCapacityBound` and a priority-sorted list of needy colonies in `get_apiary_quality`, and label the 650 cents/lb carryover figure as a catalog estimate with `settlementSource: settledLotPriceCents`.

## Regression scenarios

- **Positive:** treat a mite-loaded colony with supers on → withdrawal hold appears in `get_bee_treatment_guard` and blocks honey sale.
- **Negative:** a ninth chore in one phase returns `CHORE_CAP_REACHED` with the next-phase enabling hint and no extra charge.
