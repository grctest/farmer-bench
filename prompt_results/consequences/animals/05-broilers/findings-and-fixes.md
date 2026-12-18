# Findings and fixes - broilers

Run identity as `README.md`. Findings are ranked by severity. Every finding is **source-verified** in this checkout unless marked otherwise; none is runtime-probed. Prior reports are **historical** only.

## Resolved since prior audit

The previous report in this folder listed two resolved items and four open findings (BR-01..BR-04). Current source status:

- **Broiler maturity and late-sale gates: RESOLVED.** `src/farmbench/engine/livestock-sale-gate.ts#BROILER_MIN_MARKET_DAYS` (`49`), `#BROILER_LATE_SALE_AFTER_DAYS` (`14`) and `src/farmbench/engine/livestock-processing.ts#applyLateSaleDiscountCents` are live in `#livestockSaleGate` (maturity branch) and in three processor outlets.
- **Broiler phase-ration penalty: RESOLVED.** `src/farmbench/engine/livestock-ration.ts#BROILER_PHASES`, `#broilerPhaseForAge` and `#rationSwitchPenalty` are read from persisted age and `feedLot.components` in `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (lines 278-371).
- **Prior BR-01 (manure handling wage for broilers): STILL OPEN** as BR-13. `src/farmbench/engine/livestock-tick.ts` still posts `MANURE_HANDLING_CENTS_PER_HEAD_DAY` only when `herd.speciesId === 'swine'` (lines 1689-1714).
- **Prior BR-02 (disposal compounding one-shot): RESOLVED with a residual.** `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` now uses night-scoped keys `${key}@${clockOrdinal}` (lines 1685-1688), so each night charges again as `daysLate` grows. Residual cap risk is BR-15.
- **Prior BR-03 (pen-cleaning overdue feedlot-only): RESOLVED.** `src/farmbench/engine/care.ts#penCleaningDueDays` has no species guard, and `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` calls it for every herd.
- **Prior BR-04 (maturity gate skipped on three head-removal paths): STILL OPEN** as BR-11. `allowImmatureLiveSale: true` is still passed by `src/farmbench/tools/livestock/registry-livestock.ts#liveHeadSaleGateBlock`, `src/farmbench/tools/livestock/registry-livestock-depth.ts` (auction) and `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (product pickup). The first two are the documented live/auction bypass; the product pickup is not.

---

## BR-01 (High) - The brooder chore stamps a temperature that is cold from day 4, and the brooder penalty removes head from the whole flock

- **Where**: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (`check_brooder` branch, lines 332-341); `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (brooder block, lines 443-459); `src/farmbench/engine/livestock-ration.ts#assessBrooder`.
- **Caller chain**: `perform_species_chore choreId=check_brooder` -> `performSpeciesChore` -> writes `brooderTempC: max(20, 33 - min(10, daysSinceBirth))` -> `herdUnderManagement` becomes true -> Night `advanceHerdForTick` -> `herdDiscipline` -> `assessBrooder(brooderTempC, daysSinceBirth)` -> `headLost += min(newbornHeadFor(herd, herd.head), ceil(head * mortalityRate))`.
- **Persisted before/after**: before, `brooderTempC` absent and `healthPct H`; after, `brooderTempC` e.g. `29` at day 4 or `23` at day 10, `healthPct H - 3` and `head - ceil(head*0.02)` per Night while the stamp is fresh (7 days).
- **Ledger/NAV effect**: book-value write-off for every brooder-killed bird and NAV loss; 900c chore cost posted to labour/cash.
- **Evidence class**: source-verified.
- **Why it is wrong**: `assessBrooder` targets `max(24, 33 - floor(age/7)*3)`. At day 4 the chore writes `29` against a `33` target (cold below 30), and from day 10 it writes `23` against `30/27/24` targets. It also uses the whole herd as the newborn fallback (`newbornHeadFor(herd, herd.head)`), so a cold brooder kills 2% of 2,500 birds rather than 2% of a chick cohort.
- **Exact fix**: in the `check_brooder` branch set `brooderTempC = Math.max(24, 33 - Math.floor(age/7)*3)` using the same formula as `assessBrooder` (or call a shared helper), and in `herdDiscipline` pass a chick cohort (sum of `poultryCycle` batch bird counts with age <= 21, or `newbornHead`, default 0) instead of `herd.head`.
- **Positive regression**: buy 300 broilers; day 10 `perform_species_chore choreId=check_brooder`; Night asserts `herd.brooderTempC === 30`, `healthPct` unchanged by the brooder leg, and `head` unchanged.
- **Negative regression**: `manage_livestock action=microclimate brooderTempC=20` at day 10; Night asserts health falls 3 and exactly `ceil(chickHead*0.02)` head leave, not 2% of the herd.

## BR-02 (High) - Hatchery placement bypasses the 2,500-head species cap when a housing is assigned

- **Where**: `src/farmbench/engine/poultry.ts#placeChicks` (lines 481-495).
- **Caller chain**: `buy_livestock`/`create_housing` -> `manage_poultry action=register` -> `action=set_eggs` -> Night `advanceHatcheryNight` -> `action=place` -> `placeChicks`. With `herd.housingId` set, only `checkHousingCapacity(housing, assigned, hatched)` runs; `HERD_HOUSING_CAPS[herd.speciesId]` is checked only in the no-housing branch.
- **Persisted before/after**: `herd.head` can exceed 2,500 up to the housing's `capacityHead` - a housing built from `facility_broiler_confinement_barn` has `design_head_capacity` 120,000 (`animals.json`), so `head` can reach six figures.
- **Ledger/NAV effect**: herd value and feed/water needs scale with the extra head; welfare space score goes to 0, overstock health/mortality applies, processor capacity is capped at 500/day for non-largest deliveries, and per-bird claims pass the sentinel cap.
- **Evidence class**: source-verified.
- **Why it is wrong**: `buy_livestock` enforces the species cap unconditionally (lines 1870-1897 of `registry-livestock-sales.ts`) and `HERD_HOUSING_CAPS` is documented as the housing denominator; placement must not be the one path that raises it.
- **Exact fix**: in `placeChicks` always compute `speciesCap = HERD_HOUSING_CAPS[herd.speciesId] ?? 0` and refuse when `herd.head + batch.hatched > speciesCap`, in addition to the housing capacity check.
- **Positive regression**: build housing with `facilityId=facility_broiler_confinement_barn`; buy 2,000 broilers and place 600 chicks; asserts refusal (`HOUSING_FULL`/new cap code), `herd.head` unchanged, no ledger entry.
- **Negative regression**: same setup with 500 chicks places successfully and `herd.head === 2,500`.

## BR-03 (High) - Placing chicks resets the whole herd's age and weight to day zero

- **Where**: `src/farmbench/engine/poultry.ts#placeChicks` (lines 507-517).
- **Caller chain**: `manage_poultry action=place` on a broiler herd that already holds older head (bought or an earlier batch) writes `daysSinceBirth: 0` and `avgWeightKg: weightAtAgeKg('broiler', 0)` for the entire herd. The Night pass `advanceLayerProgramNight` then overwrites `daysSinceBirth` with the oldest placed batch age.
- **Persisted before/after**: a day-45, 3.0 kg herd becomes day-0, 0.04 kg; the sale gate re-blocks it as `IMMATURE_BATCH`, the ration phase reverts to starter, and processing/cull payouts collapse.
- **Ledger/NAV effect**: large NAV write-down on the older birds; delayed revenue.
- **Evidence class**: source-verified.
- **Exact fix**: apply the reset only when the herd had no live head before placement (`herd.head === 0`), or keep the maximum of the existing age/weight and the new batch's, and track per-batch age separately.
- **Positive regression**: buy 300 broilers, advance to day 40, register/set/place 200 chicks; assert `daysSinceBirth >= 40` and `avgWeightKg` does not drop, and `send_to_processing` still accepts the mature head.
- **Negative regression**: a hatchery-only herd (head 0 before placement) still starts at day 0 with birth weight.

## BR-04 (High) - `process_livestock` drops the sale gate's posted standstill-evasion fine

- **Where**: `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` `process_livestock` (gate at lines 1283-1290, success path uses `state` at 1419 and later); `src/farmbench/tools/registry/markets.ts#send_to_processing` returns `state` on post-gate `DELIVERY_REJECTED` (line 1765) and transport rejection (1812); `registry-livestock-depth.ts` processor delivery also returns `state` on rejection (line 687).
- **Caller chain**: an `unreported` HPAI movement (`issueMovementCertificate`) persists `evasionMarker` -> `livestockSaleGate` calls `postEvasionFine` and returns `allowed` with `gate.state.ledger` carrying the 25,000c fine -> `process_livestock` continues from the original `state` and removes head; the marker disappears with the herd, so the fine can never be collected.
- **Persisted before/after**: marker present and ledger without the fine -> herd removed/head reduced and ledger still without the fine.
- **Ledger/NAV effect**: 25,000 cents avoided (cash/fines/accounts payable).
- **Evidence class**: source-verified.
- **Exact fix**: assign `state = gate.state` after an allowed gate in `process_livestock`, and return `gate.state` (not `state`) from every post-gate rejection in `send_to_processing` and processor delivery.
- **Positive regression**: create an unreported HPAI movement, then `process_livestock`; assert the ledger contains the once-keyed `settlement:livestock-evasion-fine:<movementId>` entry exactly once and cash/AP move 25,000c.
- **Negative regression**: a clean herd processes with unchanged cash and no fine entry.

## BR-05 (Medium) - The ammonia consequence is unreachable at the legal density, and the litter chore writes a different seam than ammonia reads

- **Where**: `src/farmbench/engine/livestock-husbandry.ts#ammoniaPpmForHerd` (reads `herd.predation?.beddingConditionPct`, default 90, crowding only above density 1); `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (`manage_litter` writes `speciesDetail.litterConditionPct`) and `#advanceSpeciesChoresNight` (decays it 2/night).
- **Caller chain**: `perform_species_chore choreId=manage_litter` -> `speciesDetail.litterConditionPct`; Night `herdDiscipline` -> `ammoniaPpmForHerd` -> `predation.beddingConditionPct` written only by predation Night decay (floor 40) and pen remediation (95).
- **Persisted before/after**: litter 60 -> 80 by the chore; ammonia unchanged because bedding is a separate field.
- **Ledger/NAV effect**: the `AMMONIA_HEALTH_PENALTY` (0.5/night) and `AMMONIA_MORTALITY_RATE` (0.0002/night) never apply at density <= 1: max ammonia = `(90-40)/90*30 = 16.7 ppm < 25`.
- **Evidence class**: source-verified.
- **Why it is wrong**: the required failure class "wet or ammonia-laden litter" has no reachable engine consequence at the published cap; the chore that is advertised as litter management does not reduce the value the barn-atmosphere model reads.
- **Exact fix**: derive ammonia from the managed litter seam (use `speciesDetail.litterConditionPct` when present, folded with `predation.beddingConditionPct` otherwise), and allow the decay floor to cross the 25 ppm threshold (or scale the ppm coefficient so 40% bedding is above 25).
- **Positive regression**: register species detail, run 14 Nights without litter management (litter 60 -> 32); assert ammonia >= 25 and the 0.5 health / bounded mortality debit applies.
- **Negative regression**: perform `manage_litter` every 14 days; assert ammonia stays below 25 and no ammonia health debit appears.

## BR-06 (Medium) - The broiler FCR leg of `meatChickenGrade` is inert

- **Where**: `src/farmbench/engine/livestock-processing.ts#meatChickenGrade` (lines 920-927); `src/farmbench/engine/livestock-growth.ts#feedConversionAtWeight`.
- **Caller chain**: every broiler processor/processing outlet passes `feedConversionRatio: feedConversionAtWeight('broiler', avgWeightKg)`, which is `1.8*(0.8+share*0.4)` and at most `2.16`; the grade docks only at `>= 2.2` (B) and `>= 2.6` (C).
- **Persisted before/after**: no FCR field is persisted; the grade input is recomputed from weight alone, so a badly converted batch and a well converted one at the same weight grade identically.
- **Ledger/NAV effect**: feed-conversion loss never reaches the grade haircut.
- **Evidence class**: source-verified.
- **Exact fix**: persist achieved FCR on the herd/batch (cumulative feed consumed / gain) and pass it to `meatChickenGrade` at every outlet, or recalibrate `SPECIES_GROWTH_CURVES.broiler.feedConversionRatio`/the dock bands so market-weight FCR is inside the dock band.
- **Positive regression**: feed a batch at high intake with little gain; assert the persisted FCR is > 2.2 and `meatChickenGrade` returns B/C at both processor and product outlets.
- **Negative regression**: a well-fed batch at market weight keeps grade A.

## BR-07 (Medium) - Hatchery egg cost posts to the `livestock` asset account but is never capitalized into herd value or derecognized

- **Where**: `src/farmbench/engine/poultry.ts#setIncubatorEggs` (`pay(state, clock, costCents, ...)` debits `livestock`, credits `cash`); `#placeChicks` raises head without touching `valueCents`.
- **Caller chain**: `manage_poultry action=set_eggs` -> `setIncubatorEggs` -> `postLedgerEntry(livestock debit)`; later `action=place` -> `placeChicks` -> `{ ...herd, head: herd.head + hatched }` with no value change.
- **Persisted before/after**: cash falls by `eggs*120`; herd value is unchanged; the `livestock` account keeps a debit balance with no matching herd asset.
- **Ledger/NAV effect**: NAV (which sums `herd.valueCents`, `src/farmbench/engine/scoring.ts#collectRawSums` lines 797-800) drops by the egg cost at set time and only recovers through a larger sale margin later; if the hatch fails or the birds die, the cost is silently stranded in the asset account.
- **Evidence class**: source-verified.
- **Exact fix**: carry the incubator cost on the batch and add it to `herd.valueCents` in `placeChicks` (crediting `livestock` is already done), or debit `feed`/`losses` at set time instead of `livestock`; on a zero-hatch finish, post the loss.
- **Positive regression**: record NAV before and after `set_eggs`+`place`; assert NAV after equals NAV before minus only the cash already spent plus the capitalized herd value (net zero), and the `livestock` account equals the sum of herd values.
- **Negative regression**: a failed hatch posts the loss and never raises herd value.

## BR-08 (Medium) - No observation or alert for broiler finish, processing readiness, or the late-sale window

- **Where**: `src/farmbench/engine/poultry.ts#poultryAlerts`, `#poultryNextActions`; `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` (rearing -> finish at 63); `src/farmbench/engine/livestock-sale-gate.ts#BROILER_LATE_SALE_AFTER_DAYS`.
- **Caller chain**: Night flips a broiler batch to `finish`; `poultryAlerts` has no branch for it, `poultryNextActions` has no broiler process action, and the only broiler-specific alert is the heat window (`observe-alerts.ts` 3103-3127). `cohortStatus.readyForMarket` is a passive readout.
- **Persisted before/after**: batch phase `finish`; herd age passes 63 and 77 with no notice.
- **Ledger/NAV effect**: the 5% late-sale haircut is applied at sale without prior warning; feed keeps being consumed past the market window.
- **Evidence class**: source-verified.
- **Exact fix**: add a `poultry:next:process:<herd>` action at `avgWeightKg >= 0.98*market` or age >= 63 naming `send_to_processing`, and a late-sale alert at age > 63+14.
- **Positive regression**: a day-63 broiler appears in `poultryNextActions` with `enablingTool: send_to_processing`; a day-78 broiler raises a late-sale alert.
- **Negative regression**: a day-10 broiler raises neither.

## BR-09 (Medium) - `mortality_pickup` charges 1,200 cents but does not clear the disposal clock

- **Where**: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (`mortality_pickup` branch is `() => undefined`; the generic tail records only `speciesDetail.lastChore*`); `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock` pairs death movements with `care.recentTasks` of task `dispose`.
- **Caller chain**: `perform_species_chore choreId=mortality_pickup` -> pays labour/cash -> no `dispose` care task -> Night `advanceDisposalCompounding` keeps charging.
- **Persisted before/after**: cash -1,200c; `care.recentTasks` unchanged; disposal clock still stale.
- **Ledger/NAV effect**: double cost (pickup fee plus nightly compounding up to 30,000c).
- **Evidence class**: source-verified.
- **Exact fix**: call `recordDisposalCareTask` in the `mortality_pickup` branch and refuse when no unsettled death movement exists.
- **Positive regression**: after a death, `mortality_pickup` records a `dispose` task and the next Night posts no compounding charge.
- **Negative regression**: with no death movements the action is refused without charging.

## BR-10 (Medium) - The `meat-chicken` product outlet prices live weight at the full meat price while the processor applies 72% dressing

- **Where**: `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts` (quantity `head*weightKg/KG_PER_LB` for an `lb` product); `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` `process_livestock`; `src/farmbench/tools/registry/markets.ts#send_to_processing` (`weightLb*0.72*priceFor('meat-chicken')*gradeMultiplier`).
- **Caller chain**: `process_livestock` mints the lot at live lb x 130c; `sell_product` then prices the lot; `send_to_processing` pays dressed lb x 130c.
- **Persisted before/after**: same herd weight 3.5 kg -> product lot 7.72 lb x 130 = 1,003c/bird; processor payout 7.72 x 0.72 x 130 = 723c/bird (grade A, before multipliers).
- **Ledger/NAV effect**: ~39% per-bird arbitrage between two outlets fed by the same persisted weight.
- **Evidence class**: source-verified.
- **Exact fix**: apply the published dressing share once in `livestockProductLotAmounts` for carcass products (or use live weight in the processor payout), so both outlets share one weight basis.
- **Positive regression**: at identical herd weight/grade, `process_livestock` lot value and `send_to_processing` payout agree within one cent per bird.
- **Negative regression**: a sick lot still prices at the `processing` grade haircut in both outlets.

## BR-11 (Low) - Product-sale pickup still bypasses the broiler maturity gate

- **Where**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (gate at lines 1392-1397, `allowImmatureLiveSale: true`).
- **Caller chain**: hold a `meat-chicken` lot from a mature batch, buy an immature broiler herd, `sell_product product=meat-chicken head=<n> channel=processor`; head is removed from the immature herd with no `IMMATURE_BATCH` check.
- **Persisted before/after**: immature herd head -n and value written down; processor pickup row booked for the mature lot's value.
- **Ledger/NAV effect**: mature lot value realized against immature head; the maturity gate is effectively bypassed for the new herd.
- **Evidence class**: source-verified (prior BR-04 still open).
- **Exact fix**: drop `allowImmatureLiveSale: true` from the product-sale pickup gate (keep it on the documented live/auction and cull outlets).
- **Positive regression**: the scenario above returns `IMMATURE_BATCH` with days/kg remaining and no head or cash moves.
- **Negative regression**: `cull_livestock`/auction of the same day-40 herd still succeeds at the lighter cull price.

## BR-12 (Low) - Poultry `place` and `hatch` alerts omit `enablingTool`

- **Where**: `src/farmbench/engine/poultry.ts#poultryAlerts` (lines 956-971: the place alert has no `enablingTool`; the hatch-due alert has none).
- **Caller chain**: `observe-views.ts` merges `poultryAlerts` into observation alerts; a text-only agent sees an action without a tool.
- **Persisted before/after**: n/a (notice only).
- **Ledger/NAV effect**: none directly; delayed action.
- **Evidence class**: source-verified.
- **Exact fix**: add `enablingTool: 'manage_poultry action=place'` and `'manage_poultry action=status'` respectively.
- **Positive regression**: both alerts carry a resolvable tool (`enablingToolCoverageReport` has no unresolved entry).
- **Negative regression**: no other alert changes id or severity.

## BR-13 (Low) - Manure handling wage is posted only for swine (prior BR-01 still open)

- **Where**: `src/farmbench/engine/livestock-tick.ts` lines 1689-1714.
- **Caller chain**: Night herd tick adds broiler manure `manureKg += head*0.03/4` but posts `MANURE_HANDLING_CENTS_PER_HEAD_DAY` only for `speciesId === 'swine'`.
- **Persisted before/after**: broiler `manureKg` rises with no labour/cash posting.
- **Ledger/NAV effect**: broiler byproduct carries no handling cost; manure can later be sold via `sell_bulk_lot` at 2c/kg, a small unpriced margin.
- **Evidence class**: source-verified.
- **Exact fix**: post the published per-head handling charge for every species whose catalog `daily_manure_kg_per_head` is positive (or document broiler exemption in the catalog).
- **Positive regression**: one Night with 2,500 broilers posts `2,500c` labour/cash.
- **Negative regression**: a species with zero manure posts nothing.

## BR-14 (Low) - `enableDisposalCompounding` is a declared but dead flag

- **Where**: `src/farmbench/engine/livestock-husbandry.ts` lines 42-56 (interface), `#advanceDisposalCompounding` (always charges); `lat.md/livestock-systems.md` still describes compounding as opt-in.
- **Caller chain**: `finance-system.ts#disposalCompoundingNight` runs unconditionally at Night.
- **Persisted before/after**: no state field is read; setting the flag changes nothing.
- **Ledger/NAV effect**: standard runs pay compounding contrary to the design doc.
- **Evidence class**: source-verified (code); committed-artifact (lat.md text).
- **Exact fix**: either read the flag in `advanceDisposalCompounding` or remove it and update lat.md to "always on".
- **Positive regression**: with the flag false, Night posts no compounding fine and still publishes the preview; with it true, the fine posts once.
- **Negative regression**: the default (absent flag) behavior is unchanged.

## BR-15 (Low) - The 512-key disposal settlement set can lose idempotency on very large death counts

- **Where**: `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` (`MAX_DISPOSAL_SETTLEMENT_KEYS` 512, keys + nightKeys appended then sliced).
- **Caller chain**: mass mortality (e.g., the BR-02 oversized flock) creates >256 death movements; a Night re-run can find some nightKeys already rolled off and re-post the charge.
- **Persisted before/after**: ledger gains a second compounding fine for the same carcass-night.
- **Ledger/NAV effect**: duplicate fine up to 30,000c per rolled-off carcass.
- **Evidence class**: source-verified (reasoned from the slice logic; not runtime-probed).
- **Exact fix**: settle per death movement only (the `DISP-...` key) and store the last charged ordinal per key, or raise the cap to at least 2x the maximum nightly death count.
- **Positive regression**: 400 deaths over two Nights with a re-run each Night posts each night's charge once.
- **Negative regression**: 1 death posts one charge per night and stops after disposal.
