# Stage 4 — State effects

**Stage verdict: partially functional, source-verified.** Litter, brooder, egg, care-stamp and health effects persist and reach live consumers; two defects touch the egg lot (SC-04 missing ledger posting, SC-05 unreachable warm haircut) and one touches `mortality_pickup` (SC-01 no effect).

## Trace of each effect

| Effect | Mutation (source-verified) | Persisted field | Live consumer (source-verified) | Evidence |
|---|---|---|---|---|
| Litter condition | `manage_litter` raises `speciesDetail.litterConditionPct` by 20 to cap 100 (`species-husbandry.ts:342-350`) | `HerdState.speciesDetail.litterConditionPct` | Night decay of 2/night and −2 health under 40% (`species-husbandry.ts:960-969`); herd discipline production path via top-level `litterConditionPct` patch | `lat.md/livestock-systems.md#Welfare and husbandry`, `lat.md/livestock-systems.md#Nutrition and growth` |
| Brooder temperature | `check_brooder` stamps `brooderTempC` (detail + top-level) (`species-husbandry.ts:332-341`) | `speciesDetail.brooderTempC`, `HerdState.brooderTempC` | Night expiry after `check_brooder.intervalDays=7` and −1 health outside 24–35 °C (`species-husbandry.ts:970-986`); `herdDiscipline` production multiplier | `lat.md/livestock-systems.md#Species-specific husbandry` |
| Egg units / graded lot | `collect_eggs` floor-adjusts `productUnits`/bucket, mints `EGG-CHORE-<herd>-<year>-<day>` lot with `quantity = dozens*12`, `valueCents = dozens*EGG_CENTS_PER_DOZEN`, state-derived `grade`, `origin`, `storageQuality` (`species-husbandry.ts:351-450`; `EGG_CENTS_PER_DOZEN` at `automation-effects.ts:78-81`) | `state.inventory` lot + `speciesDetail.eggsCollectedDozens` + cleared floor-egg seams | `sell_product product=eggs` (`registry-livestock-sales.ts:613,652,720-738,1230`); `scoring.ts#collectRawSums:771-775` counts `lot.valueCents` into NAV; Night cold-chain grade step (`species-husbandry.ts:1027-1072`); `food-safety#eggLotContaminationShare` refusal | `lat.md/livestock-systems.md#Species-specific husbandry`, `#Egg grading, cold chain and guardian-dog readiness` |
| Care-ledger stamps | `manage_litter`→`bedding`, `hoof_check`→`foot_trim`, `parasite_check`→`deworm`, `water_yard`→`water` via `recordCareTask` (`species-husbandry.ts:349,455,460,529`; `care.ts#recordCareTask:515-592`) | `HerdState.care.recentTasks` (cap 20) + `lastBedding*`/`lastWaterCheck*`/`lastVet*` | `care.ts#careStatus:399-450` neglect/healthPenaltyPerDay; `get_herd_status` publishes; `welfare` bedding component; `herdIsNeglected` used by `speciesChoreAlerts:702` | `lat.md/community-welfare.md#Animal care`, `lat.md/livestock.md#Herds` |
| Health delta | `performSpeciesChore` adds `profile.healthDelta` capped to 100 (`species-husbandry.ts:551`); Night low-litter/brooder debits (`species-husbandry.ts:967-985`) | `HerdState.healthPct` | `zone-observability.ts#livestockNavValueCents:320-360` scales terminal herd NAV by health ratio; predation guardian health gate (`predation.ts:284-289`); sale/health gates | `lat.md/scoring.md#Single-authority valuation adjustments` |
| Yard siting / water | `repair_yard` and `water_yard` rewrite `yardSiting` and top up `waterReserveL` (`species-husbandry.ts:493-530`) | `HerdState.yardSiting`, `waterReserveL` | `guardianWalkReduction` fail-closed siting/live-water gate (`species-husbandry.ts:626-641`) | `lat.md/livestock-systems.md#Egg grading, cold chain and guardian-dog readiness` |
| Floor eggs | `floorEggNightPatch` ages uncollected layer eggs, clamps broken/contamination shares, deducts lost units, publishes `FLOOR_EGG_DEGRADED` (`species-husbandry.ts:861-934`); `collect_eggs` clears seams (`species-husbandry.ts:407,853-858`) | `floorEggAgeDays`, `floorEggBrokenPct`, `floorEggContaminationPct`, `broodyHead`, `productUnits` | `collectableEggUnits`/`floorEggDegradationFor`/`broodinessSuppressionFor` in `poultry.ts`; contamination stamp on minted lot | `lat.md/livestock-systems.md#Floor eggs and broodiness` |
| Mortality pickup | **none** (empty branch) | nothing | no consumer | SC-01 |

## Stamp-without-consumer checks (prompt §3)

- `eggsCollectedDozens` is a reporting counter; the economic consumer is the minted inventory lot. **Present.**
- `speciesDetail.last*` stamps are consumed by `lastChoreOrdinal` in alerts and Night notices. **Present.**
- `guardianWalkYearIndex/Day` is consumed by `guardianWalkReduction`. **Present** (resolved item, see findings).
- `mortality_pickup` stamp has **no consumer** and the chore mints no disposal effect — SC-01.

## Egg cold-chain reachability (SC-05)

`advanceSpeciesChoresNight` derives `warm` from `stored.holdingTempC ?? EGG_SAFE_STORAGE_TEMP_C` (`species-husbandry.ts:1040`). Neither `collect_eggs` (`species-husbandry.ts:443-446`) nor the nightly automation collector (`automation-effects.ts:294-312`) writes `holdingTempC` to the egg lot, so `warm` is always false for persona-minted lots; the 7-day B and 14-day C warm haircuts are unreachable. The 21-day `EGG_STALE_DAYS` → B step remains reachable. **Source-verified.**

## Ledger/NAV settlement check (SC-04)

The `collect` seam posts `inventory` debit + `livestock_sales` credit at lot creation (`tools/livestock/registry-livestock.ts:1792-1804`), as does the automation collector (`automation-effects.ts:281-293`). `performSpeciesChore` mints the lot with `valueCents` but posts only the chore labour/cash entry (`species-husbandry.ts:553-569`). At sale, `livestockSaleBookValueEntries` credits `inventory` for the lot's book value (`livestock-value.ts:403-408`, `registry-livestock-sales.ts:1487-1497`) that was never debited; balance-sheet reports read the ledger while NAV reads `state.inventory` lot values (`scoring.ts:771-775`). Divergence is **source-verified**.

## Evidence matrix

| Claim | Class | Basis |
|---|---|---|
| Litter/brooder/egg/care/health persist and have live consumers | source-verified | symbols above |
| Egg lot mints graded, origin-stamped, value-bearing lot | source-verified | `species-husbandry.ts:420-449` |
| Warm haircut unreachable for persona lots | source-verified | no `holdingTempC` writer + `species-husbandry.ts:1040` |
| Inventory ledger posting missing on chore-minted lot | source-verified | compare `species-husbandry.ts:420-449` with `registry-livestock.ts:1792-1804` |
| Downstream sale/NAV runtime behavior | not probed | no dispatcher probe |
