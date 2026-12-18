# Stage 3 - Ration and nutrition: good and bad

**Verdict: partial.** Feeding sugar syrup, the winter ration/deficit settlement, starvation ticks and the 45-day mow blackout all reach persisted colony state. The catalog's 15 kg winter target is advisory only - the authoritative ration is the calibrated 60 lb/hive (27.216 kg) - so the prompt's "15 kg target" does not describe settlement.

## Evidence matrix

| Seam | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Syrup feed | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesFeed` | source-verified | consumes a `sugar-syrup` inventory lot, adds `syrupReserveKg`/value, posts apiary debit / inventory credit, resets `forageDearthTicks`; no cash leg |
| Feed ETA | `src/farmbench/engine/operational-rule-helpers.ts#beeFeedTicksRemaining` | source-verified | used by the tool readout and the Night settlement |
| Winter ration | `src/farmbench/engine/bees.ts#winterFeedRationKg` → `calibrated-livestock.ts#calibratedWinterRationKg` (60 lb / 2.20462 = 27.216 kg) | source-verified | catalog `winter_feed_target_kg:15` is ignored by design |
| Daily ration | `bees.ts:1452-1476`: `calibratedRationKg / winterPhaseCount` per tick (winterPhaseCount = (365-181)×4 = 736) ≈ 0.037 kg/tick ≈ 0.148 kg/day | source-verified | consumes colony honey first, then syrup |
| Autumn/spring assessment | `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` (`day===365 && night`, `day===nectarSeasonStartDay && night`) | source-verified | shortfall fraction → health points and proportional population loss, then clears deficit |
| Starvation | `bees-winter-storage.ts` starvation branch; `WINTER_STARVATION_GRACE_TICKS:28`, `WINTER_STARVATION_HEALTH_PER_TICK:0.25` | source-verified | health -0.25 and population ×0.998 per tick after grace, outside nectar season |
| Winter risk readout | `src/farmbench/engine/bees.ts#deriveWinterRisk` (`WINTER_RISK_MITE_THRESHOLD:0.25`, dearth grace) | source-verified | publishes low/medium/high to `ApiaryObservation#winterRisk` and `get_apiary_quality` |
| Mow blackout | `src/farmbench/engine/apiary-quality.ts#bloomBonusForField` (`FORAGE_CUT_NECTAR_WINDOW_DAYS:45`) | source-verified | mown inside window → nectar multiplier 0.3, blooming false |
| Cut writers | `src/farmbench/engine/forage.ts:543`, `src/farmbench/tools/registry/field-work.ts:1669` (`lastForageCutDay`/`lastForageCutYearIndex`) | source-verified | blackout reachable and year-boundary safe via `year*365+day` ordinals |
| Dearth damage | `bees.ts:1328-1338`; `apiary-gates.ts#FORAGE_DEARTH_GRACE_TICKS:28`, `#FORAGE_DEARTH_HEALTH_PER_TICK:0.25` | source-verified | after grace: health -0.25×(1-bloomMultiplier), population ×0.999 |
| Water | `bees.ts#consumeColonyWater` | source-verified | empty reserve: nectar ×0.5, health -0.5 per tick |

## Complete trace

- **Tool/schema.** `manage_bees action=feed` with `colonyId`, `inventoryLotId`, `quantityKg`; `action=water` with `colonyId`, `quantityL`.
- **Handler.** `manageBeesFeed` requires the apiary catalog product `sugar-syrup` (category `bee_supply`, unit `kg`) and a matching lot; rejects an inactive colony; prorates lot value to the kilograms fed; posts `apiary` debit / `inventory` credit. `manageBeesWater` charges `colonyWaterHaulCostCents` (2¢/L, cap 300 L) to `utilities`/`cash`, with a per-colony/day idempotency key.
- **Engine mutation.** `syrupReserveKg`, `syrupReserveValueCents`, `valueCents` (feed); `colony.waterL` (water); `honeyKg`, `winterFeedDeficitKg`, `starvationTicks`, `beeFeedTicksRemaining` (Night).
- **Scheduler/Night caller.** `bees.ts#createApiarySystem` every tick: winter ration consumption outside day 60-240, `settleApiaryWinterAndStorage`, dearth and water debits. `advanceHoneyStorage` only advances the storage climate at Night (`advanceDay: night`).
- **Persisted state/invariants.** `syrupReserveKg`, `winterFeedDeficitKg`, `starvationTicks`, `forageDearthTicks`, `beeFeedTicksRemaining` are bounded non-negative (`invariants-livestock.ts:579-584`, `:709-711`, `:4415-4423`).
- **Observation.** `apiaryAlerts` (`bees.ts:842-966`) raises low feed ETA (<56 ticks), dearth-past-grace (with `manage_bees action=feed`), water stress and winter feed alerts; `bleeding`/`bloomCalendar`/`forageIndex` appear on the apiary block.
- **Ledger/NAV.** Feed moves inventory value into apiary; winter consumption debits `feed` and credits `apiary` (`bees.ts:1656-1675`); water posts `utilities`. Colony value and honey-grade NAV carry the result.

## Stage findings

- None new. The 15 kg catalog-vs-27.2 kg calibrated mismatch is a documented calibration decision (`src/farmbench/catalog/data/apiary/README.md`), not a defect; the agent-facing `winterRationKg` readout reports the calibrated value.
- Note: a day-1 colony with no stores accumulates deficit through day 59 and is assessed at day 60 Night; feeding early is a real survival decision, not a cosmetic one.
