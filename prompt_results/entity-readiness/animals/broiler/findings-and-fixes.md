# Findings and fixes - broiler

Run identity is in `README.md`. Every finding below was re-derived from current source in this checkout; prior reports (including the prior entity-readiness set and `prompt_results/consequences/animals/05-broilers`) are **historical** only and are named only to keep IDs stable. No finding is runtime-probed. Nothing was run: no tests, no dispatcher probe, no provider.

Severity ladder used: **Critical** = core-loop blocker, state corruption, harness crash/fault or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

---

## Critical

### BR-16 - Broiler heat-window alert reads day 366+ and throws a HARNESS_ERROR at year end

- **Where**: `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` (broiler heat-window loop), calling `src/farmbench/engine/weather.ts#weatherForRunDay`; `src/farmbench/engine/weather.ts#dailyWeather` rejects `day > DAYS_PER_CROP_YEAR`.
- **Caller chain**: `buildObservation` -> `buildObservationTail` -> `domainObservationAlerts` -> for each broiler herd with `head > 0`, `weatherForRunDay({yearIndex: clock.yearIndex, day: clock.day + offset})` for `offset` 0..3 until a hot day is found. `weatherForStateRead` swallows the range error and returns `undefined`; `weatherForRunDay` then throws `RangeError('weather could not be resolved for the requested day')`.
- **Persisted before/after**: none - the call fails before any mutation. The dispatcher catches it (`src/farmbench/runner/dispatcher.ts#invokeToolCore`) and classifies it as a harness fault through `src/farmbench/tools/tool-codes.ts#classifyToolError`, pushing a harness error with `pushHarnessError`.
- **Ledger/NAV effect**: none directly, but a harness-classified fault makes the attempt unclean (the benchmark only ranks clean attempts), so the season is effectively lost.
- **Evidence class**: source-verified. Not runtime-probed.
- **Why it is wrong**: on days 363, 364 and 365, the loop necessarily evaluates `clock.day + offset` greater than 365 whenever no hot day is found first; the same loop also keeps the current `yearIndex` when it crosses the year boundary, so even a tolerant day resolver would read the wrong year. Any live broiler herd at year end (a second or third batch is normal in a 365-day run) triggers it.
- **Exact fix**: in `domainObservationAlerts`, wrap the probe: `const probeOrdinal = clock.yearIndex * 365 + clock.day - 1 + offset;` then `weatherForRunDay({seed, climate: state.climate, yearIndex: Math.floor(probeOrdinal / 365), day: (probeOrdinal % 365) + 1})`, or simply skip offsets where `clock.day + offset > 365`. Add a unit test over days 363-365.
- **Positive regression**: seed with a live broiler on day 365 and no hot forecast; `buildObservation` returns normally with no `broiler:heat_window` alert and no harness error.
- **Negative regression**: a hot forecast on day 364 still raises `broiler:heat_window:<herd>` with `enablingTool: manage_livestock`.

---

## High

### BR-01 - The brooder chore stamps a temperature that `assessBrooder` calls cold, and the brooder penalty removes head from the whole flock

- **Where**: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (`check_brooder` branch), `src/farmbench/engine/livestock-ration.ts#assessBrooder`, `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (brooder block).
- **Caller chain**: `perform_species_chore choreId=check_brooder` -> `brooderTempC = max(20, 33 - min(10, daysSinceBirth))` -> Night `advanceHerdForTick` -> `herdDiscipline` -> `assessBrooder(brooderTempC, daysSinceBirth)` -> `headLost += min(newbornHeadFor(herd, herd.head), ceil(head * 0.02))` and `healthPenalty += 3`; `advanceHerdForTick` applies `headLost` at Night and folds the health penalty into `dHealth`.
- **Persisted before/after**: before, no `brooderTempC` and head H; after, e.g. `brooderTempC 26` at day 7, `healthPct` down 3 per Night and `head - ceil(head*0.02)` per Night while the stamp is fresh (7 days).
- **Ledger/NAV effect**: dead birds are written off through `livestockWriteOffEntries`; the 900-cent chore also debits labour/cash.
- **Evidence class**: source-verified. Not runtime-probed.
- **Why it is wrong**: `assessBrooder` targets `max(24, 33 - floor(age/7)*3)` and calls anything below `target - 3` cold. The chore's own curve falls below that band from about day 6 until day 20, so doing the advertised best-practice chore converts a healthy flock into a cold-brooder loss. It also uses `herd.head` as the newborn fallback, so a 2,500-bird flock loses 50 birds a night rather than a chick cohort share.
- **Exact fix**: in the `check_brooder` branch write `brooderTempC = Math.max(24, 33 - Math.floor(age / 7) * 3)` (share one helper with `assessBrooder`), and in `herdDiscipline` pass the young-bird cohort (`sum of poultryCycle batch birdCount with placed age <= 21`, or `newbornHead`, default 0) as the head the brooder mortality applies to instead of `herd.head`.
- **Positive regression**: buy 300 broilers, advance to day 10, perform `check_brooder`; the Night tick asserts `brooderTempC === 30`, no brooder health penalty and no brooder head loss.
- **Negative regression**: `manage_livestock action=microclimate brooderTempC=20` at day 10; the Night tick asserts -3 health and exactly `ceil(chickHead*0.02)` head lost, not 2% of the herd.

### BR-02 - Hatchery placement bypasses the 2,500-head species cap when a housing is assigned

- **Where**: `src/farmbench/engine/poultry.ts#placeChicks`; `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS`.
- **Caller chain**: `manage_poultry action=set_eggs` -> Night `advanceHatcheryNight` -> `manage_poultry action=place` -> `placeChicks`. With `herd.housingId` set, only `checkHousingCapacity(housing, assigned, hatched)` is enforced; `HERD_HOUSING_CAPS['broiler']` is checked only in the no-housing branch.
- **Persisted before/after**: `herd.head` can rise above 2,500 up to the structure capacity. The shipped broiler confinement barn advertises `design_head_capacity: 120000` in `src/farmbench/catalog/data/animals/animals.json`.
- **Ledger/NAV effect**: herd value, feed and water needs scale with the extra head; welfare space score falls to 0; overstock mortality applies; per-head tables switch to sentinels above 2,500.
- **Evidence class**: source-verified. Not runtime-probed.
- **Why it is wrong**: `buyLivestock` enforces the species cap unconditionally before any housing check, so the hatchery is the one path that can raise the published species cap; `lat.md/livestock.md` and `lat.md/livestock-systems.md` describe `HERD_HOUSING_CAPS` as the housing denominator and an agent cannot raise the cap through a tool argument.
- **Exact fix**: in `placeChicks` compute `const speciesCap = HERD_HOUSING_CAPS[herd.speciesId] ?? 0;` and refuse with `HOUSING_FULL` (data: `{ speciesCap, currentHead: herd.head, requested: batch.hatched }`) whenever `herd.head + batch.hatched > speciesCap`, in addition to the housing capacity check.
- **Positive regression**: build `facility_broiler_confinement_barn`, buy 2,000 broilers, set and hatch eggs, place 600 chicks; asserts refusal, unchanged `herd.head` and no ledger entry.
- **Negative regression**: the same setup with 500 chicks places successfully and `herd.head === 2500`.

### BR-03 - Placing chicks resets the whole herd's age and weight to day zero

- **Where**: `src/farmbench/engine/poultry.ts#placeChicks` (broiler branch writing `daysSinceBirth: 0`, `avgWeightKg: weightAtAgeKg('broiler', 0)`); `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` (later overwrites age from the oldest batch).
- **Caller chain**: `manage_poultry action=place` on a broiler herd that already holds older head writes the reset for the entire herd. The Night pass restores `daysSinceBirth` to the oldest placed batch age but never restores `avgWeightKg`.
- **Persisted before/after**: a day-45, ~3.2 kg herd becomes day-0, 0.04 kg; `livestockSaleGate` re-blocks it as `IMMATURE_BATCH`, the ration phase reverts to starter, and processor/ live payouts collapse.
- **Ledger/NAV effect**: large NAV write-down on the older birds and delayed revenue.
- **Evidence class**: source-verified. Not runtime-probed.
- **Why it is wrong**: a placement should add a cohort, not erase the age and weight of birds already on the herd; the herd aggregate is the persisted authority every age-keyed mechanic reads.
- **Exact fix**: apply the reset only when `herd.head === 0` before placement; otherwise keep `daysSinceBirth = max(existing, placed-batch age)` and leave `avgWeightKg` to the weighted aggregate (or recompute a head-weighted average from the existing herd and the new batch's birth weight).
- **Positive regression**: buy 300 broilers, advance 40 days, set and place 200 chicks; asserts `daysSinceBirth >= 40`, `avgWeightKg` does not fall, and `send_to_processing` still accepts the mature head.
- **Negative regression**: a head-0 herd with a registered cycle still starts the placed batch at day 0 and birth weight.

### BR-04 - `process_livestock` drops the sale gate's posted standstill-evasion fine

- **Where**: `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (`process_livestock` invoke: gate at the `livestockSaleGate` call, success path continues from the original `state`); `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (`postEvasionFine` returns `state` with the fine on an allowed gate).
- **Caller chain**: an `unreported` HPAI movement (`manage_livestock action=movement`) persists an evasion marker -> `livestockSaleGate` posts a once-keyed 25,000-cent fine into `gate.state` and returns `allowed: true` -> `process_livestock` continues from the pre-gate `state`, removes head and returns. The marker disappears with the herd, so the fine can no longer be collected.
- **Persisted before/after**: marker present, ledger without the fine -> herd head removed and ledger still without the fine.
- **Ledger/NAV effect**: 25,000 cents of fines/accounts payable avoided.
- **Evidence class**: source-verified. Not runtime-probed. (CHANGELOG records the same fix for `send_to_processing`; this outlet still drops it.)
- **Exact fix**: after a cleared gate assign `state = gate.state;` in `process_livestock`, and base every later mutation and return on that state.
- **Positive regression**: create an unreported HPAI movement, then `process_livestock`; asserts `settlement:livestock-evasion-fine:<movementId>` appears exactly once and cash/AP move 25,000c.
- **Negative regression**: a clean herd processes with unchanged cash and no fine entry.

### BR-10 - Meat-chicken weight basis diverges by ~39% between the processor and the live/processing lot outlets

- **Where**: `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts` (an `lb` product converts live kg to lb); `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (`process_livestock`); `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`send_to_processing` uses `weightLb * 0.72 * priceFor('meat-chicken') * gradeMultiplier`); `src/farmbench/tools/livestock/registry-livestock.ts#liveSaleListedPriceCentsPerHead` with `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_PRICE_CENTS_PER_KG` (`broiler: 287`).
- **Caller chain**: at 3.5 kg/head, `process_livestock` mints 7.716 lb x 130c = 1,003c/head; `sell_product` then prices the lot. `send_to_processing` pays 7.716 x 0.72 x 130 = 722c/head at grade A. The live cull outlet pays 3.5 x 287 x conditionFactor = 1,005c at condition 5.
- **Persisted before/after**: no persisted weight changes; only which outlet is chosen.
- **Ledger/NAV effect**: ~281c/head (~39%) arbitrage between outlets fed by the same persisted weight, and the "graded meat-chicken" outlet is the worst-paying one.
- **Evidence class**: source-verified arithmetic. Not runtime-probed.
- **Why it is wrong**: one bird cannot have three carcass values. The catalog anchor is `meat-chicken` at 130c/lb of meat; applying it to live pounds (live cull and `process_livestock`) without a dressing yield overpays, and the 72% dressing at `send_to_processing` is the only dressed basis.
- **Exact fix**: one shared carcass-weight helper, e.g. `carcassWeightLb(speciesId, liveWeightKg, dressingShare)` in `livestock-processing.ts`, used by `livestockProductLotAmounts` (pass 0.72 for broiler), by `send_to_processing` and by the live cull quote; or document and price the live outlet as a live-weight market with its own explicitly different price. Do not leave three bases.
- **Positive regression**: at identical herd weight, health and welfare, `process_livestock` lot value and `send_to_processing` payout agree within one cent per bird.
- **Negative regression**: a diseased, low-welfare bird still receives the `processing` grade haircut in both outlets.

### BR-17 - A paid vet visit clears HPAI and its 6.2-mile control zone

- **Where**: `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` -> `src/farmbench/engine/livestock-disease.ts#clearHerdDisease`; wired at `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` as action `call_vet`; `src/farmbench/engine/livestock-reportable.ts#orderStandstill`.
- **Caller chain**: `issue_vet_script kind=vet_visit` -> `manage_livestock action=call_vet` posts an 8,000-cent fee and replaces the herd with `{...clearHerdDisease(herd), healthPct: min(100, +10)}`. The disease record carries `pathogen: high_path_ai`, `controlZoneMiles: 6.2` and the quarantine; clearing it removes all of them.
- **Persisted before/after**: before, HPAI disease + quarantine + control zone; after, no disease, no quarantine, no zone, and the flock still alive.
- **Ledger/NAV effect**: 8,000 cents plus the script fee buys out a depopulation and preserves the flock's value.
- **Evidence class**: source-verified. Not runtime-probed.
- **Why it is wrong**: HPAI is a foreign animal disease whose calibrated response is `CALIBRATED_DISEASE_RESPONSE.poultryHpai.depopulate = true`, a 6.2-mile zone and indemnity. A routine vet call must not clear a reportable disease or its zone; `lat.md/livestock-systems.md` documents the vet as clearing disease, which is itself the drift.
- **Exact fix**: in `callVetLivestock`, refuse to clear a reportable pathogen (`isReportablePathogen(herd.disease.pathogen)`), returning e.g. `REPORTABLE_DISEASE_HOLD` with `enablingTool: 'manage_livestock action=report_disease'`; allow clear only for non-reportable pathogens. Keep the fee uncharged on refusal.
- **Positive regression**: HPAI herd + vet script + `call_vet` returns the refusal, cash unchanged, disease and zone intact.
- **Negative regression**: a `respiratory` infection with a script is still cleared for the published fee.

### BR-19 - The 6.2-mile control zone exists only on the infected herd and vanishes when it is depopulated

- **Where**: `src/farmbench/engine/livestock-reportable.ts#orderStandstill` (zone persisted on `herd.disease`), `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (`activeZone` searched over `state.livestock`), `src/farmbench/tools/livestock/registry-livestock-followups.ts#depopulateFollowup` (splices the herd at zero head).
- **Caller chain**: `report_disease high_path_ai` -> zone stamped on the herd -> `depopulate all: true` -> herd removed -> the next `livestockSaleGate` finds no active zone and every other poultry flock is free to sell.
- **Persisted before/after**: before, neighbor flocks blocked with `CONTROL_ZONE_BLOCK`; after depopulation, no block.
- **Ledger/NAV effect**: neighbouring flocks can move and sell inside a zone that should still be active; containment value lost.
- **Evidence class**: source-verified. Not runtime-probed.
- **Why it is wrong**: a regulatory control zone is a premises/area state that outlives the index herd; storing it only on the herd makes the recommended response (depopulate) the action that ends the control.
- **Exact fix**: persist the zone at farm level, e.g. `extendedSystems.reportableControlZone = { pathogen, centerPremisesId, controlZoneMiles, standstillRadiusMiles, expiresYearIndex, expiresDay }`, written by `orderStandstill` and read by `livestockSaleGate` (plus `insideControlZone`), independent of herd lifetime; keep the herd disease for treatment and quarantine.
- **Positive regression**: report HPAI, depopulate the index herd, then attempt a processing sale of a second poultry herd inside the zone; asserts `CONTROL_ZONE_BLOCK` until the zone expiry.
- **Negative regression**: after the published standstill days elapse, the same sale clears.

---

## Medium

### BR-05 - The ammonia consequence is unreachable at legal density, and the litter chore writes a different seam than ammonia reads

- **Where**: `src/farmbench/engine/livestock-husbandry.ts#ammoniaPpmForHerd` (reads `herd.predation?.beddingConditionPct`, crowding only above density 1) and `#AMMONIA_HEALTH_THRESHOLD_PPM` (25); `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (`manage_litter` writes `speciesDetail.litterConditionPct`) and `#advanceSpeciesChoresNight` (decay 2/night, floor via predation Night at 40).
- **Persisted before/after**: litter 60 -> 80 through the chore; ammonia unchanged because the predation bedding field is separate.
- **Ledger/NAV effect**: the 0.5 health and 0.0002 mortality nightly debit never applies at density <= 1: max ammonia is `(90-40)/90*30 = 16.7 ppm < 25`.
- **Evidence class**: source-verified. Not runtime-probed.
- **Exact fix**: derive ammonia from the managed litter seam (`speciesDetail.litterConditionPct` when present, folded with `predation.beddingConditionPct` otherwise) and either allow the decay floor below the 25-ppm threshold or rescale so 40% litter exceeds it.
- **Positive regression**: register species detail, run 14 Nights with no litter management; asserts ammonia >= 25 and the health/mortality debit.
- **Negative regression**: `manage_litter` every 14 days keeps ammonia below 25 with no debit.

### BR-06 - The FCR leg of `meatChickenGrade` is inert

- **Where**: `src/farmbench/engine/livestock-processing.ts#meatChickenGrade` (docks at FCR >= 2.2/2.6); `src/farmbench/engine/livestock-growth.ts#feedConversionAtWeight` = `1.8*(0.8+share*0.4)`, at most 2.16.
- **Persisted before/after**: no achieved FCR is persisted; the grade input is recomputed from weight alone, so a badly converting and a well converting batch at the same weight grade identically.
- **Ledger/NAV effect**: feed-conversion loss never reaches the grade haircut.
- **Evidence class**: source-verified. Not runtime-probed.
- **Exact fix**: persist achieved FCR (cumulative feed consumed / cumulative gain) on the herd or batch and pass it to `meatChickenGrade` at every outlet, or recalibrate the dock bands so market-weight FCR can land inside them.
- **Positive regression**: feed a lot with high intake and little gain; the persisted FCR exceeds 2.2 and both outlets return B/C.
- **Negative regression**: a well-fed market-weight batch keeps grade A.

### BR-07 - The hatchery egg cost is posted to the `livestock` asset account but never capitalized into herd value

- **Where**: `src/farmbench/engine/poultry.ts#setIncubatorEggs` (`pay` debits `livestock`, credits `cash`) and `#placeChicks` (raises head without touching `valueCents`); NAV sums `herd.valueCents` (`src/farmbench/engine/scoring.ts#collectRawSums`).
- **Persisted before/after**: cash falls by `eggs*120`; herd value is unchanged; the `livestock` account keeps a debit balance with no matching herd asset.
- **Ledger/NAV effect**: NAV falls by the egg cost at set time and recovers only through a later sale margin; a failed hatch strands it.
- **Evidence class**: source-verified. Not runtime-probed.
- **Exact fix**: carry the incubator cost on the batch and add it to `herd.valueCents` in `placeChicks` (the account is already debited), or expense it at set time; on a zero-hatch finish post the loss.
- **Positive regression**: NAV before/after set+place differs only by the cash spent, and the `livestock` account equals the sum of herd values.
- **Negative regression**: a failed hatch posts the loss and never raises herd value.

### BR-08 - No observation or alert for broiler finish, processing readiness or the late-sale window

- **Where**: `src/farmbench/engine/poultry.ts#poultryAlerts`, `#poultryNextActions`, `#advanceLayerProgramNight` (rearing -> finish at 63), `src/farmbench/engine/livestock-sale-gate.ts#BROILER_LATE_SALE_AFTER_DAYS`.
- **Persisted before/after**: batch phase `finish`; herd age passes 63 and 77 with no broiler-specific notice. `cohortStatus.readyForMarket` is a passive readout, and `poultryNextActions` has no process action.
- **Ledger/NAV effect**: feed keeps being consumed past the weight plateau, and the late-sale haircut arrives without warning.
- **Evidence class**: source-verified. Not runtime-probed.
- **Exact fix**: add `poultry:next:process:<herd>` when `avgWeightKg >= 0.98 * market` or age >= 63 naming `send_to_processing`, and a late-sale alert at `age > 63 + 14`; remove the layer-only `molt` suggestion for broiler batches in `poultryFlockObservation`.
- **Positive regression**: a day-63 broiler appears with `enablingTool: send_to_processing`; a day-78 broiler raises a late-sale alert.
- **Negative regression**: a day-10 broiler raises neither.

### BR-09 - `mortality_pickup` charges 1,200 cents but does not clear the disposal clock

- **Where**: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (`mortality_pickup` branch is `() => undefined`; the generic tail records only `lastChore*` and health); `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock` / `deadStockDisposalGate` pair death movements with care tasks of task `dispose`.
- **Persisted before/after**: cash -1,200c; `care.recentTasks` unchanged; the disposal clock still stale.
- **Ledger/NAV effect**: double cost (pickup fee plus Night compounding up to `DISPOSAL_COMPOUND_CAP_CENTS`).
- **Evidence class**: source-verified. Not runtime-probed.
- **Exact fix**: in the `mortality_pickup` branch call the disposal care-task writer and refuse when no unsettled death movement exists.
- **Positive regression**: after a death, `mortality_pickup` records a `dispose` task and the next Night posts no compounding.
- **Negative regression**: with no death movements the action is refused without charging.

### BR-18 - A clean full liquidation deletes the herd and with it the incubator, hatchery batches and poultry cycle

- **Where**: `src/farmbench/tools/registry/animal-care.ts` `removeHead` (filters the herd at remaining head <= 0), `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`send_to_processing` splices the herd), `src/farmbench/engine/poultry.ts#registerPoultryCycle` (the cycle lives on `herd.poultryCycle`).
- **Caller chain**: a successful full processing or product sale removes the herd row; the batch list, incubator capacity and molt count are gone. A second hatchery cycle then needs a fresh herd purchase and a fresh `register`, or an undocumented "keeper" bird left unsold.
- **Persisted before/after**: `poultryCycle` with batches -> absent.
- **Ledger/NAV effect**: the 120c/egg incubator investment and any in-pipeline batches are lost with the herd.
- **Evidence class**: source-verified. Not runtime-probed. This is distinct from the previously resolved "functions reusable" note: the functions are reusable, but their persisted state is destroyed by a zero-head sale.
- **Exact fix**: retain a zero-head herd row that owns `poultryCycle` (skip the splice/filter when `poultryCycle !== undefined`, or move the hatch state to a farm-level hatchery), or document the keeper-bird requirement in `lat.md/livestock.md`.
- **Positive regression**: sell the entire flock, then `set_eggs` on the same herd id succeeds and a second batch completes.
- **Negative regression**: a herd with no poultry cycle is still removed at zero head.

### BR-20 - A natural HPAI draw is an ordinary 14-day quarantine, not the calibrated catastrophe, and no alert points to reporting or depopulation

- **Where**: `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (`POULTRY_HPAI_ANNUAL_RISK = 0.001`, sets `{severity: 0.6, daysRemaining: 14, quarantined: true}`), `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE` (`poultryHpai.depopulate = true`, `controlZoneMiles = 6.2`), `src/farmbench/engine/livestock-reportable.ts#orderStandstill` (zone only on an explicit report), `src/farmbench/engine/observe-alerts.ts` (no HPAI alert).
- **Persisted before/after**: disease with no `controlZoneMiles`; after 14 nights the severity decays to the 0.1 floor and the disease clears if not treated.
- **Ledger/NAV effect**: no indemnity, no zone and no depopulation unless the agent already knows to call `report_disease` then `depopulate`; a vet call (BR-17) clears it.
- **Evidence class**: source-verified. Not runtime-probed.
- **Why it is wrong**: the prompt's defining catastrophe (depopulation, 6.2-mile zone, once-only indemnity) is not triggered by the only natural HPAI source; the agent is not told the enabling tool.
- **Exact fix**: in `advanceHerdDisease`, when the HPAI draw fires, stamp `controlZoneMiles` and a standstill exactly as `orderStandstill` does (or emit a `HPAI_REPORT_REQUIRED` alert with `enablingTool: 'manage_livestock action=report_disease'` and auto-depopulate after a grace window); add an observation alert for `pathogen === 'high_path_ai'`.
- **Positive regression**: force the HPAI draw on a broiler herd; asserts a `controlZoneMiles` record, an alert naming `report_disease`, and that a second flock in the zone is blocked.
- **Negative regression**: a respiratory infection raises no HPAI alert and no zone.

### BR-21 - `herdConditionCents` can mark a live_sale_only batch up by up to 20% of herd value before any sale (only when the herd is in the opening state)

- **Where**: `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (herd loop) over `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` (opening condition defaults to 3; condition ratio capped at 1.2).
- **Caller chain**: for a herd present in the opening state, an opening condition fallback of 3 against a market-weight condition of 5 makes `conditionRatio` hit the 1.2 cap, so NAV adds up to 20% of the opening herd value as environmental quality - an unrealized gain, even though `enterpriseDailyOutput` labels the species `live_sale_only`. A broiler bought mid-run has no opening counterpart, so the difference is zero for it; this is reachable only for a broiler-inclusive opening scenario or a snapshot baseline.
- **Persisted before/after**: no state changes; the score's NAV includes the mark while the herd lives and loses it when the herd is sold.
- **Ledger/NAV effect**: score NAV can swing by up to 20% of the herd's book value purely from timing.
- **Evidence class**: source-verified. Not runtime-probed.
- **Exact fix**: in `environmentalQualityBreakdown`, skip herds whose `enterpriseDailyOutput(herd.speciesId, herd.head).unit === 'live_sale_only'` for the positive side of `herdConditionCents` (or mark the value to the lesser of book and opening-adjusted value), so unrealized meat value never lifts NAV.
- **Positive regression**: a broiler-inclusive opening with a market-weight live_sale_only batch contributes `herdConditionCents <= 0`.
- **Negative regression**: a dairy herd's condition-based adjustment is unchanged.

---

## Low

### BR-11 - Product-sale pickup still bypasses the broiler maturity gate

- **Where**: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (gate with `allowImmatureLiveSale: true`).
- **Persisted before/after**: an immature herd's head is removed and written down while a mature lot's pickup is booked.
- **Ledger/NAV effect**: the maturity gate is bypassed for the new herd.
- **Evidence class**: source-verified. Not runtime-probed.
- **Exact fix**: drop `allowImmatureLiveSale: true` from the product pickup gate (keep it on the documented live/auction and cull outlets).
- **Positive regression**: the scenario returns `IMMATURE_BATCH` with days/kg remaining and no head or cash moves.
- **Negative regression**: `cull_livestock`/auction of the same day-40 herd still succeeds at the lighter cull price.

### BR-12 - Poultry `place` and `hatch` alerts omit `enablingTool`

- **Where**: `src/farmbench/engine/poultry.ts#poultryAlerts` (place and hatch-due alerts).
- **Ledger/NAV effect**: none directly; delayed action.
- **Evidence class**: source-verified. Not runtime-probed.
- **Exact fix**: add `enablingTool: 'manage_poultry action=place'` and `'manage_poultry action=status'`.
- **Positive regression**: both alerts carry a resolvable tool.
- **Negative regression**: other alert ids and severities are unchanged.

### BR-13 - Manure handling wage is posted only for swine

- **Where**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (the `MANURE_HANDLING_CENTS_PER_HEAD_DAY` posting is inside `if (night && herd.speciesId === 'swine')`).
- **Persisted before/after**: broiler `manureKg` rises with no labour/cash posting.
- **Ledger/NAV effect**: broiler byproduct carries no handling cost while it can later be sold.
- **Evidence class**: source-verified. Not runtime-probed.
- **Exact fix**: post the published per-head handling charge for every species whose catalog `daily_manure_kg_per_head` is positive, or document the broiler exemption in the catalog.
- **Positive regression**: one Night with 2,500 broilers posts 2,500c labour/cash.
- **Negative regression**: a species with zero manure posts nothing.

### BR-14 - `enableDisposalCompounding` is a declared but dead flag

- **Where**: `src/farmbench/engine/livestock-husbandry.ts` (interface field) and `#advanceDisposalCompounding` (always charges); `lat.md/livestock-systems.md` still calls compounding opt-in.
- **Persisted before/after**: setting the flag changes nothing.
- **Ledger/NAV effect**: standard runs pay compounding contrary to the design doc.
- **Evidence class**: source-verified (code); committed-artifact (lat.md text).
- **Exact fix**: read the flag in `advanceDisposalCompounding` or remove it and update lat.md to "always on".
- **Positive regression**: with the flag false, Night posts no compounding fine and still publishes the preview; with it true, the fine posts once.
- **Negative regression**: absent-flag behaviour is unchanged.

### BR-15 - The 512-key disposal settlement set can lose idempotency on very large death counts

- **Where**: `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` (`MAX_DISPOSAL_SETTLEMENT_KEYS = 512`, keys plus night keys appended then sliced).
- **Persisted before/after**: a Night re-run after roll-off can re-post a compounding fine for the same carcass-night.
- **Ledger/NAV effect**: duplicate fine up to the cap per rolled-off carcass.
- **Evidence class**: source-verified reasoning from the slice logic. Not runtime-probed.
- **Exact fix**: settle per death movement only (the `DISP-...` key) storing the last charged ordinal per key, or raise the cap to at least twice the maximum nightly death count.
- **Positive regression**: 400 deaths over two Nights with a re-run each Night posts each night's charge once.
- **Negative regression**: one death posts one charge per night and stops after disposal.

### BR-22 - The 7-day ration-switch penalty is health-only; it never multiplies gain

- **Where**: `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` (`healthPenaltyPerDay: 0.6`), consumed in `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` as `healthPenalty`, not `gainMultiplier`.
- **Persisted before/after**: `lastRationChange*` stamped on an abrupt switch; health falls 0.6/night for 7 nights. Gain is unaffected by this leg.
- **Ledger/NAV effect**: indirect through health, grade and mortality only.
- **Evidence class**: source-verified. Not runtime-probed.
- **Exact fix**: return a `gainMultiplier` from `rationSwitchPenalty` (e.g. 0.9 while active) and fold it into `herdDiscipline.gainMultiplier`, or change the docs to say the switch costs health, not gain.
- **Positive regression**: an abrupt switch lowers weight gain over the next 7 days measurably versus a 7-day transition.
- **Negative regression**: a full 7-day transition applies no penalty.

### BR-23 - The provider schema omits handler arguments, including `all` for depopulation

- **Where**: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` and `src/farmbench/tools/registry.ts#fallbackInputSchema` (`additionalProperties: false`); `src/farmbench/tools/livestock/registry-livestock-followups.ts#depopulateFollowup` reads `input['all']`; `lat.md`/tool description advertises "depopulate (head or all: true, reason)".
- **Persisted before/after**: none; the model cannot express `all` from the advertised schema.
- **Ledger/NAV effect**: none directly; agent friction and a mismatch between dispatch tolerance and the provider surface.
- **Evidence class**: source-verified. Not runtime-probed.
- **Exact fix**: add `all` (and the other honoured-but-undeclared keys such as `allowIncompleteRation`, `allowHazard`, `rationPolicy`) to the per-tool fallback key list, or remove them from the handler/description.
- **Positive regression**: the exported `manage_livestock` schema contains `all` and `validateToolArgs` accepts `{action:'depopulate', all:true, reason:'...'}`.
- **Negative regression**: an undeclared junk key is still refused.

### BR-24 - `manage_poultry action=set_eggs` drops the engine's cost, batch and placement fields

- **Where**: `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` (`set_eggs` returns only `{id, eggs}`), while `src/farmbench/engine/poultry.ts#setIncubatorEggs` returns `costCents`, `batchesPlanned` and `expectedPlacementDays`.
- **Persisted before/after**: cash is debited; the result does not show the cost or how many batches/placement days were planned.
- **Ledger/NAV effect**: none directly; the agent cannot reconcile the cash drop or plan placement.
- **Evidence class**: source-verified. Not runtime-probed.
- **Exact fix**: spread the engine's `data` into the tool result instead of rebuilding `{id, eggs}`.
- **Positive regression**: the result contains `costCents === eggs*120`, `batchesPlanned` and `expectedPlacementDays`.
- **Negative regression**: no other action's payload changes.

### BR-25 - `manage_poultry` accepts broiler batches on layer-only actions with no broiler consequence

- **Where**: `src/farmbench/engine/poultry.ts#setLayerLightProgram` (eligible `laying` or `rearing`), `#startForcedMolt` (laying only), `#poultryFlockObservation` (`enablingAction` can suggest `molt` for broilers).
- **Persisted before/after**: photoperiod is stamped on a broiler rearing batch; nothing in the broiler tick reads it.
- **Ledger/NAV effect**: none directly; wasted agent effort.
- **Evidence class**: source-verified. Not runtime-probed.
- **Exact fix**: restrict `light`/`molt` to `kind === 'layers'` and make `poultryFlockObservation` suggest `place`/processing for broilers.
- **Positive regression**: `light` on a broiler batch returns `WRONG_SPECIES` (or a specific `NOT_LAYER_BATCH`) and changes nothing.
- **Negative regression**: layer lighting and molt are unchanged.

### B-F3 - Planning prose still describes 0-14/14-28/28-63 broiler phases while the engine uses 21/42

- **Where**: `src/farmbench/engine/livestock-ration.ts#BROILER_PHASES` (authoritative 21/42/10,000) consumed by `#evaluateRation`, `#broilerPhaseForAge`, `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` and `src/farmbench/tools/registry/foundation.ts#broilerPhaseReadout`; the planning document (outside the shipped engine; `docs/issue-registry.json` records it as BR-F01) says 0-14/14-28/28-63.
- **Persisted before/after**: none; documentation only.
- **Ledger/NAV effect**: none directly, but an agent reading the plan would feed the wrong phase and take the 0.6 phase-miss multiplier plus an incomplete-ration multiplier.
- **Evidence class**: source-verified for the engine boundary; historical for the planning prose.
- **Exact fix**: update the planning document to 0-21/21-42/42-63 (matching `BROILER_PHASES` and the `broiler-starter/grower/finisher` catalog notes) and add a cross-reference to `BROILER_PHASES` as the single operative boundary.
- **Positive regression**: the planning text and `BROILER_PHASES` agree in a doc test.
- **Negative regression**: no engine constant changes.
