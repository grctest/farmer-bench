# Stage 8 - Products and quality grading

Verdict: **Partially functional.** Eggs accrue at the catalog rate, are floor-converted to
integer units and dozens, carry a persisted grade and origin, and are priced per graded dozen
with the range premium. The weak points are that sale quality is resolved herd-wide rather
than lot-by-lot, warm-storage detection is unreachable for ordinary egg lots, and egg
inventory can be stranded once the last herd is removed.

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
|---|---|---|---|---|
| 8.1 | Layer daily output is 0.85 per head per day | committed-artifact | `animals.json:15`; consumed `livestock-tick.ts:1607` | Confirmed |
| 8.2 | The daily output is split across four ticks and accrues fractionally | source-verified | `livestock-tick-helpers.ts:566-575` (`/4`); `livestock.ts:315-318` | Confirmed |
| 8.3 | Collection converts to integer units and dozens | source-verified | `registry-livestock.ts:458-462,1532-1543`; species chore `species-husbandry.ts:380-397,408` | Confirmed |
| 8.4 | Egg base price is 320 cents/dozen from the catalog | committed-artifact | `catalog/data/products/livestock.json:6-19`; `automation-effects.ts:78-81` derives with a 320 fallback | Confirmed |
| 8.5 | Range eggs carry the 1.12 premium, caged do not | source-verified | `registry-livestock-sales.ts:313-327,737-740,1226-1245` | Confirmed |
| 8.6 | Egg grade is persisted on the lot, not a caller label | source-verified | `registry-livestock.ts:1996-2011` (`eggLotGrade`); chore `species-husbandry.ts:405,429-437`; `grade` caller arg ignored (`registry-livestock-sales.ts:487-516`) | Confirmed |
| 8.7 | Spent-hen grade is persisted on the processing lot | source-verified | `animal-care.ts:1357-1410` (`calfCullGrade` + `processingQuality`) |
| 8.8 | Egg sale price is per graded dozen, not a flat 320 | source-verified | `registry-livestock-sales.ts:612-683,1226-1245` (`settledLotPriceCents` x stage multiplier) | Confirmed |
| 8.9 | A heat-stressed or medicated flock cannot ship a premium egg during withdrawal | source-verified | Sale gate `livestock-sale-gate.ts:648-666`; egg lot withdrawal `registry-livestock-sales.ts:777-795` | Confirmed |
| 8.10 | The range premium is resolved for the actual producing herd | source-verified | `eggHousingPremiumMultiplier` is called with one `eggSourceHerd` = first lot with a resolvable origin, else `welfareHerds[0]` (`registry-livestock-sales.ts:720-740`); automated lots carry `AUTO-EGG` origins (`automation-effects.ts:276-280`) that never resolve | **Medium finding LH-F4** |
| 8.11 | Shell quality is priced per sold lot | source-verified | `eggShellQualityMultiplier` takes the worst over every egg lot plus the live flock average (`registry-livestock-sales.ts:259-307`) | **Medium finding LH-F4** |
| 8.12 | Warm-stored eggs are detected and spoiled | source-verified | `species-husbandry.ts:1039-1051` reads `stored.holdingTempC`; the egg collect path never writes it (`registry-livestock.ts:2007-2010`), so it defaults to the 7 C safe value | **Low finding LH-F11** |
| 8.13 | Cold-stored stale eggs step down a grade | source-verified | `species-husbandry.ts:70,1042-1050` (B at 21 days) | Confirmed |
| 8.14 | Contaminated floor eggs are refused at every sale outlet until disposed | source-verified | `food-safety.ts:544-600,823-880`; `lotFoodSafetyBlock` (`livestock-sale-gate.ts:164-177`); cure `dispose_contaminated_eggs` (`registry/species-husbandry.ts:113-126`) | Confirmed |
| 8.15 | The automatic collector persists a real egg lot | source-verified | `automation-effects.ts:240-348` | Confirmed |
| 8.16 | Egg inventory remains sellable after the last herd is removed | source-verified | `removeHead` deletes a zero-head herd (`animal-care.ts:250-255`); `sell_product` is livestock-gated when no herd exists (`registry.ts:1041-1078`) | **Medium finding LH-F20** |

## Trace

- **Public tools/actions** - `manage_livestock action:collect` (`product`, `unit`,
  `inventoryLotId`, `animalIds`), `perform_species_chore choreId=collect_eggs`,
  `sell_product` (`product`, `qty`/`quantity`, `channel`, `schedulePickup`, `pickupDay`),
  `process_livestock`, `set_automation` (egg collector).
- **Registration/availability** - `manage_livestock` with a herd; `sell_product` in the
  livestock domain (`LIVESTOCK_ONLY_TOOLS`, `registry.ts:1041-1051`); `perform_species_chore`
  always registered.
- **Handler** - `collectLivestock` (`registry-livestock.ts:1194-2080`),
  `performSpeciesChore` (`species-husbandry.ts:275-595`), `sellLivestockProduct`
  (`registry-livestock-sales.ts:476-...`), `autoEggCollect` (`automation-effects.ts:240-348`).
- **Engine mutation** - `productUnits` decrement and inventory lot append; the sale removes
  lot quantity and posts cash.
- **Scheduler/Night caller** - the layer tick accrues eggs; `advanceSpeciesChoresNight`
  decays floor eggs, grades stored lots and runs the automated collector via
  `runNightAutomations`.
- **Persisted state and invariants** - inventory lots with `grade`, `origin`,
  `storageQuality`, `hazardAssay`; `HerdState.productUnits`; `assertInventorySeams`.
- **Observation/alert** - `eggLay` block (`observe-alerts.ts:4240-4262`), `FLOOR_EGG_DEGRADED`,
  `EGG_COLD_CHAIN`, `EGG_STALE`, `AUTOMATION_EGGS_COLLECTED`,
  `AUTOMATION_EGGS_CONTAMINATED`, poultry next-actions collect/sell.
- **Ledger/NAV settlement** - collection debits `inventory` and credits `livestock_sales`;
  sale debits `cash` and credits `inventory` plus margin.
- **Exact source symbols** - `eggLotGrade`, `eggShellQualityMultiplier`,
  `eggHousingPremiumMultiplier`, `settledLotPriceCents`, `collectableEggUnits`,
  `collectableFloorEggUnits`, `EGG_CENTS_PER_DOZEN`, `eggPremiumMultiplierFor`,
  `autoEggCollect`.
- **Evidence class** - source-verified / committed-artifact. No runtime probe.
