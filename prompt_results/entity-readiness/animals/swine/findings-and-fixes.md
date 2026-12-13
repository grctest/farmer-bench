# Findings and fixes - swine

Severity: **Critical** (core-loop blocker, state corruption, harness crash, money mint),
**High** (advertised capability dead, materially misleading, economically exploitable,
major compliance gap), **Medium** (partial mechanic, hidden state, material agent
friction), **Low** (localized schema/document/helper drift).

Totals: 1 High, 7 Medium, 6 Low. All are source-verified; none was runtime-probed.

---

## High

### SW-H1 - A reportable ASF/PRRS lock is cleared early by a paid vet visit
- **Where:** `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` (calls `clearHerdDisease`), `src/farmbench/engine/livestock-disease.ts#clearHerdDisease`, `src/farmbench/tools/registry/animal-care.ts#issue_vet_script` entry.
- **What:** `report_disease asf|prrs` persists `quarantined`, a 3-mile `standstillRadiusMiles` and a 30-day `daysRemaining`. Nothing refuses a vet script or vet visit for that herd, and `clearHerdDisease` removes the whole record, so an 8,000 c visit ends the lock, radius and quarantine immediately.
- **Exact fix:** in `clearHerdDisease` (or at the vet handler) keep reportable orders (`asf`, `prrs`, `high_path_ai`) until `daysRemaining` reaches 0; return a refusal naming `depopulate`.
- **Positive regression:** `call_vet` on an ASF herd returns a refusal and the standstill/radius remain.
- **Negative regression:** `call_vet` on a respiratory infection still clears it and heals.

---

## Medium

### SW-M1 - Every swine purchase stamps up to 8 sows
- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (`sowHeadForPurchase` when `breedingSpecies === 'sow'`).
- **What:** a finisher-only purchase looks like a breeding herd (`sowHead = min(8, head)`), can breed, and the sow cap is a role field rather than a distinct animal class.
- **Exact fix:** stamp sows only for an explicit breeding purchase (or a separate sow entry); default finishers to `sowHead: 0`.
- **Positive regression:** buying 100 finishers reports 0 sows and `breed` refuses.
- **Negative regression:** a breeding purchase still clamps at 8.

### SW-M2 - Facility stage is descriptive, not enforced
- **Where:** `animals.json` swine facilities; `src/farmbench/tools/registry/housing.ts` facility lookup; `buy_livestock` facility binding.
- **What:** `nursery_15_to_55_lb` vs `finisher_over_55_lb` is ignored; any swine herd binds any facility, and design capacities (1,000-3,500) dwarf the 100-head species cap.
- **Exact fix:** gate binding on herd age/weight stage against the facility stage (or delete `stage` from the catalog row).
- **Positive regression:** a 7 kg weaner cannot bind a finisher barn.
- **Negative regression:** a 120 kg hog binds the finisher.

### SW-M3 - The mycotoxin hazard table never matches a catalog lot
- **Where:** `src/farmbench/engine/livestock-depth.ts#feedHazard`; callers `livestock-tick.ts:1421` and `livestock-movements.ts:567` pass `lot.productId`; `livestock-health.ts#feedHazardHealthFactor` called with `(4|2, 1)`.
- **What:** the table keys on `moldy grain`, `urea`, `whole cottonseed`, `nitrate-rich forage`, none of which is a product id, so DON/moldy-grain caps never fire from real lots; and both hazard levels clamp the health factor to 0, so medium equals high.
- **Exact fix:** key the hazard table on product ids or lot contamination kind, and pass a real tolerance so medium and high differ.
- **Positive regression:** a moldy-assay grain lot is capped and loses health gradually.
- **Negative regression:** a clean lot keeps factor 1.

### SW-M4 - Piglet weaning floor is 2.45 kg, not 7 kg
- **Where:** `src/farmbench/engine/livestock-growth.ts#weanEligibility` (`weanWeightKg * WEAN_MIN_WEIGHT_SHARE` = 7 x 0.35).
- **What:** the documented 7 kg wean weight is reduced to a 35 % floor.
- **Exact fix:** for swine use the species wean weight directly (or publish the 35 % floor as intent).
- **Positive regression:** a 3 kg piglet is refused.
- **Negative regression:** a 7 kg piglet weans.

### SW-M5 - The ASF/PRRS radius fails open for a second swine herd
- **Where:** `src/farmbench/engine/livestock-sale-gate.ts#persistedZoneDistanceMiles` and the `isAvianFlockSpecies` fail-closed branch in `#livestockSaleGate`.
- **What:** distance resolves to 0 only for the same premises or a recorded movement; another swine herd with its own `PREM-<id>` is not blocked by the 3-mile ASF order.
- **Exact fix:** for a swine reportable order, treat an unresolved distance as inside the radius (or resolve all herds on the farm to distance 0).
- **Positive regression:** the second swine herd is refused with `STANDSTILL_BLOCK`.
- **Negative regression:** unrelated species are unchanged.

### SW-M6 - A mature sow cannot re-breed at the 160-day interval
- **Where:** `registry-livestock-husbandry.ts#breedLivestock` (age from `daysSinceBirth`), `livestock-breeding.ts#advanceHerdGestation` (resets it), `BREEDING_WINDOWS.sow.minAgeDays=240`.
- **What:** after farrowing the 240-day age floor overrides the 5-day wait and 160-day target, so the next litter is delayed beyond the published interval.
- **Exact fix:** keep parity/mature age separate from the newborn clock, or apply the age floor only to never-bred sows.
- **Positive regression:** a sow 165 days post-farrowing breeds.
- **Negative regression:** a gilt under 240 days is refused.

### SW-M7 - Buy-to-finish is structurally unprofitable at the anchors (economic calibration)
- **Where:** `animals.json` swine `purchase_price_cents_per_head` (30,000); `products/livestock.json` pork (75 c/lb); `SPECIES_GROWTH_CURVES.swine.marketWeightKg` (140).
- **What:** 140 kg = 308.6 lb x 75 c = 23,149 c, below the 30,000 c purchase before feed; a 5,000 c piglet finished on ~9,000 c feed can clear. The loop the prompt describes (buy stock, finish, sell) loses money by construction.
- **Exact fix:** recalibrate the pork anchor or the purchase price, or publish that swine economics require farrow-to-finish.
- **Positive regression:** a bought finisher can at least break even at market weight.
- **Negative regression:** a bred piglet's margin is unchanged.

---

## Low

### SW-L1 - Advisory reproduction curve uses the wrong maturity gate
- **Where:** `livestock-growth.ts#advanceReproduction` (`ageDays >= curve.gestationDays` = 114).
- **What:** a 115-day gilt is "mature" in the advisory curve vs 240 days live.
- **Exact fix:** read `BREEDING_WINDOWS` for the age floor.
- **Positive regression:** the advisory gate reports 240 for sows.
- **Negative regression:** the sow/cow advisory gates keep their published values.

### SW-L2 - `get_livestock_guide` is dairy-only
- **Where:** `src/farmbench/tools/livestock/livestock.ts#livestockGuide`.
- **What:** a swine buyer gets no pre-purchase swine card (density, 8 L water, heat onset, four-part ration).
- **Exact fix:** parameterise by `species` and publish the swine card.
- **Positive regression:** `species:swine` returns swine facts.
- **Negative regression:** the dairy guide is unchanged.

### SW-L3 - No proactive swine heat alert
- **Where:** `src/farmbench/engine/observe-alerts.ts`.
- **What:** heat is only a generic forecast band; no alert names ventilation/water before a heat wave.
- **Exact fix:** add a swine heat alert above `HEAT_BANDS.intakeOnsetC` naming `microclimate` and `water`.
- **Positive regression:** the alert appears before the heat wave.
- **Negative regression:** no alert in moderate weather.

### SW-L4 - No ventilation-check chore
- **Where:** `care.ts#CARE_TASK_SPECS`; `species-husbandry.ts#SPECIES_CHORES`.
- **What:** ventilation is a paid setting, not a daily chore.
- **Exact fix:** add a `ventilation_check` care task that reads/refreshes airflow and charges its hours.
- **Positive regression:** the chore appears in `get_herd_status`.
- **Negative regression:** other species unchanged.

### SW-L5 - A `head` argument is silently ignored on non-pickup product sales
- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (`ignoredHeadArgs`, head removal only on pickup).
- **What:** a caller supplying `head` without pickup gets no head removed and no `ignoredArgs` echo.
- **Exact fix:** echo `head`/`headCount` when no removal occurs, or refuse the argument.
- **Positive regression:** the caller sees the value was discarded.
- **Negative regression:** the pickup path is unchanged.

### SW-L6 - No swine-specific fixed-seed reference
- **Where:** `docs/reference/scripted-year-baseline.json`.
- **What:** repeatability and economics are unproven for this entity.
- **Exact fix:** add a swine careful-vs-neglect lens to the reference harness.
- **Positive regression:** a published swine NAV delta.
- **Negative regression:** the no-op seed is unchanged.
