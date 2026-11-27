# Stage 3 — Ration and nutrition: good and bad

**Evidence class: `source-verified`. Runtime: `not re-probed`.**

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `manage_livestock action:feed` and `action:minerals`, plus `husbandry_task feed`, all in the phase M/A/E livestock tools. |
| Reachable | PASS | Requires an existing herd; inventory lots and cash gate success. |
| Executed | PASS | Feed handler debits every named lot, sets `feedLot.components`, stamps switch clock; tick consumes reserves. |
| Effective | PARTIAL | Water/feed sufficiency and condition drift are live; **ration completeness only applies to herds with a `feedLot` seam**, and mineral reserve is opt-in (`herd.minerals`). |
| Observable / recoverable | PASS | `INSUFFICIENT_INVENTORY`, `UNKNOWN_PRODUCT`, `FEED_HOLD`, `HERD_HUNGER_THIRST`, `MINERAL_BALANCED` notices. |
| Settled / durable | PASS | Feed inventory credit posted at consumption (`postLedgerEntry` in `finalizeHerdTick`); reserves persist. |
| Repeatable / economical | UNVERIFIED | No probe. |

## Full trace

| Trace element | Reality (source symbol, file:line) |
|---|---|
| Public tool / exact schema | `manage_livestock action:feed` args `inventoryLotId|lotId`, `quantityKg`, `components[]`, `rationId`, `bunkCmPerHead`, `transitionDays|transition_days`, `moldRisk`, `phase` — `tools/livestock/registry-livestock.ts:301-474`; `action:minerals` — followups `mineralsFollowup` at `registry-livestock-followups.ts`; `husbandry_task feed` — `tools/registry/animal-care.ts:219-277`. Exact handler schema for `manage_livestock` is generated/fallback (`tools/registry.ts:393-397`), keys sourced from `tools/input-schema-fallbacks.json`. |
| Registration / availability | `manage_livestock` `available: (state) => state.livestock.length > 0`, `prerequisite:'livestock'` — `tools/livestock/livestock.ts:12-21`; registry — `tools/registry.ts:380-429`, `:498-517`. |
| Dispatch | `invokeTool` — `runner/dispatcher.ts:798`; validation — `runner/tool-validation.ts:39`; alias normalizer — `tools/registry-types.ts:276`. |
| Handler | `feedLivestock` — `registry-livestock.ts:302-599`: validates SKU against catalog `animal.feed` **or** `isRationProduct`, evaluates `evaluateRation`, applies `assessFeedHazard`, `rationSwitchPenalty` clock, `assessBunkSpace`, `sortingWastePct`, debits every component lot (`:474-545`). |
| Engine mutation | `herd.feedReserveKg`, `feedReserveValueCents`, `feedQuality.qualityScore`, `feedLot.components`, `healthPct` — `registry-livestock.ts:550-595`; night/winter top-up `topUpWinterReserve` debits `hay`/`silage` lots — `engine/livestock-nutrition.ts:839-868`; tick consumption and `conditionDrift` — `engine/livestock.ts:229-290`; `herdSufficiency` → condition/health — `engine/livestock-tick-helpers.ts:280-309`. |
| Scheduler / Night caller | `createLivestockSystem.run` (`engine/livestock.ts:338`) → `advanceHerdForTick` (`engine/livestock-tick.ts:536`): winter switchover `:839-884`, feed quality/hazard `:885-942`, reserves/ration consumption `:1050-1091`, `finalizeHerdTick` `:353-513`. |
| Persisted state + invariants | `herd.feedReserveKg`, `feedReserveValueCents`, `feedQuality`, `feedLot`, `minerals`, `waterQuality`; invariant checks — `state/invariants-livestock.ts:24-110,264-278`. |
| Observation / alert | `herdRationStatus` / `evaluateRation` readouts — `livestock-ration.ts:1185-1216`; `get_herd_status` care reasons; `HERD_HUNGER_THIRST` notice — `livestock.ts:540-551`; `MINERAL_BALANCED` — `livestock-tick.ts:255-267`; ration/frozen-water notices — `livestock-husbandry.ts:315-341`. |
| Ledger / NAV | Feed value consumed → debit `feed`, credit `inventory` — `livestock-tick.ts:491-511`; bedding value → `postBedding` — `livestock-nutrition.ts:788-798`; mineral supplement cost handled in `mineralsFollowup` (not audited as a separate settlement here). |

## Assessment of the prompt's specific questions

- **`SPECIES_RATIONS` lists hay + mineral-mix?** Yes — `livestock-ration.ts:68-72`; substitutes `silage`, `cattle-grain`. `evaluateRation` scores complete=1/outputMultiplier=1; hay-only or grain-only → `complete:false`, multiplier 0.7 (substitute) or 0.45 (unbacked) — `:218-230`. `source-verified`.
- **12 kg feed / 50 L water at the tick?** Catalog rates — `animals.json:48-49`; the tick uses **quarter-day** needs (`livestock-tick.ts:831-832`: `daily_feed_kg_per_head / 4`, `waterNeedPerHead = daily_water_l_per_head/4`) because there are 4 ticks/day; correct when integrated over a day. `source-verified`.
- **Ration switch shock via `rationSwitchPenalty`?** Live in `herdDiscipline` — `livestock-husbandry.ts:232-247`; 7-day window, 0.6 health/day; only when `feedLot.lastRationChange*` stamped by the feed handler (`registry-livestock.ts:589-594`). `source-verified`.
- **Intake changes condition and milk?** `conditionDrift` in `updateLivestock` — `livestock.ts:279-290`; `milkFeedFactor` — `livestock-tick-helpers.ts:342-349` (dairy-only; cow-calf has no milk product path). `source-verified`.
- **Thin cow fails breeding BCS gate?** Yes — `BREEDING_WINDOWS.cow.minConditionScore = 2.5` — `livestock-breeding.ts:36-41`, enforced at `registry-livestock-husbandry.ts:281-332`. `source-verified`.
- **50 L/day water through heat?** Water reserve is catalog-backed and freeze/heater-aware (`livestock-tick.ts:943-951`, `livestock-reserves.ts#waterFreezeFraction`), but `husbandry_task water` can credit water for free without a per-tick cap (BC-07). `source-verified`.

## Findings

- **BC-05 (Medium):** catalog feed list omits `mineral-mix` even though the ration card requires it; `feedLivestock` will accept `mineral-mix` as `isRationProduct` but requires a backing inventory lot (`registry-livestock.ts:385-399`), and `evaluateRation` is only consumed when `herd.feedLot.components` exists (`livestock-husbandry.ts:201-248`). A herd fed only from the default winter top-up has no `feedLot` and silently skips completeness scoring. `source-verified`.
- **BC-07 (Medium, cross-stage):** `husbandry_task water` credits a full day of water per call with no inventory/cash debit and no per-tick dedupe (`care.ts:398-405`; `animal-care.ts:267-277`). `source-verified`.

## Regression scenarios

- Positive: feed `components:['hay','mineral-mix']`, `transitionDays:0` → `complete:true`, no acidosis stamp, health unchanged; a subsequent hay-only feed with `transitionDays:0` stamps the switch and yields `complete:false`, output multiplier 0.7. (Proposed.)
- Negative: feed an unbacked `mineral-mix` component → `INSUFFICIENT_INVENTORY`, no lot debited; call `husbandry_task water` five times in one tick → waterReserveL grows fivefold (BC-07 negative case, should be capped after fix). (Proposed.)
