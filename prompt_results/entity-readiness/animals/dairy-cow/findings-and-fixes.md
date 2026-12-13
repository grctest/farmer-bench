# Findings and fixes - dairy cow

Severity: **Critical** (core-loop blocker, state corruption, harness crash, money mint),
**High** (advertised capability dead, materially misleading, economically exploitable,
major compliance gap), **Medium** (partial mechanic, hidden state, material agent
friction), **Low** (localized schema/document/helper drift).

Totals: 2 High, 6 Medium, 7 Low. All are source-verified; none was runtime-probed.
DC-01 and DC-02 preserve prior caveat ids and are re-derived from current source.

---

## High

### DC-03 - Milk catalog price is 2.2x its documented anchor
- **Where:** `src/farmbench/catalog/data/products/livestock.json` milk row (`amount_cents: 42`, unit `lb`, note "$19/cwt anchor ~42c/lb"); consumed by `src/farmbench/tools/livestock/registry-livestock-sales.ts#livestockProductBaseQuoteCents`.
- **What:** $19/cwt = 19 c/lb; 42 c/lb is 19 c/lb converted to per-kg (19 x 2.2046). Every milk sale pays 2.2x the Class III anchor, while component/SCC adjustments are computed against the 1,850 c/cwt Class III base (`dairy-operations.ts#MILK_CLASS_III_BASE_CENTS_PER_CWT`).
- **Exact fix:** set milk `base_price.amount_cents` to `19` with unit `lb` (or use unit `kg` and convert the lot unit), then have `livestockProductBaseQuoteCents` assert the unit.
- **Positive regression:** 25 lb/day settles at 475 c before quality, matching $19/cwt.
- **Negative regression:** the fat/protein and SCC multipliers still apply on top.

### DC-04 - A mature cow cannot re-breed for 450 days after calving
- **Where:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock` (readinessAge = `daysSinceBirth`), `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` (returns `daysSinceBirth: 0` at calving), `BREEDING_WINDOWS.cow.minAgeDays = 450`; the same gate in `src/farmbench/engine/advanced-reproduction.ts#isBreedingReady`.
- **What:** after calving the herd's age clock restarts, so the 450-day cow floor overrides the 60-day `REBREEDING_WAIT_DAYS.cow`. The next calving is at least 733 days later, not the 365-day cycle the 305+60 model implies, and timed AI is blocked too.
- **Exact fix:** persist a mature age (born date or parity) separate from the newborn clock, or apply the age floor only when the herd has no calving history.
- **Positive regression:** a cow 60 days post-calving at BCS 3 breeds.
- **Negative regression:** a heifer under 450 days is refused with `BREEDING_NOT_READY`.

---

## Medium

### DC-01 - Dry-off authority: day 245 vs the 305-day lactation
- **Where:** `src/farmbench/engine/dairy-operations.ts#DAIRY_DRY_OFF_LACTATION_DAY` (= 305-60 = 245), `#dairyDryOffDue`; `src/farmbench/engine/calibrated-livestock.ts#woodLactationYieldLbPerDay` (zero past 305); `livestock-tick-helpers.ts#productUnitsPerHead` (zero when due).
- **What:** milking stops at 245, so the dry period is 120 days and the published 305-day RHA is unreachable.
- **Exact fix:** dry off relative to the next calving date (due - 60) or document a 245-day milking window and recompute the RHA.
- **Positive regression:** the realized 305-day total matches the RHA band.
- **Negative regression:** a late-bred cow is not dried 60 days before calving.

### DC-02 - Two SCC authorities
- **Where:** `dairy-operations.ts#MILK_SCC_THRESHOLDS` (limit 400k) in `#milkAndBlock`/`#milkGrade` vs `calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt` (penalty 350-500k, reject 750k) in `#milkSettlementMultiplier`.
- **What:** a 450k lot is dumped at collection but would be paid a penalty; a 600k cow passes collection but would be rejected at settlement.
- **Exact fix:** import the calibrated bands into `milkAndBlock` and use one table.
- **Positive regression:** a 450k cow is treated the same at both gates.
- **Negative regression:** a <=100k cow keeps the premium at both.

### DC-05 - Three mastitis-antibiotic withdrawal values
- **Where:** `livestock-husbandry.ts#TREATMENT_PRODUCT_RULES` (`mastitis-antibiotic` 96 ticks), vs `herd-health-programme.ts` and `animal-care.ts` (`(milkDiscardMaxHours/24)*4 = 16` ticks), vs `ANTIBIOTIC_WITHDRAWAL_DAYS.milkDiscard*` (72-96 h).
- **What:** the 96-hour milk discard was copied as 96 *ticks* (24 days) in the product table, 6x the calibrated discard.
- **Exact fix:** add a separate milk withdrawal (hours) beside the meat withdrawal and use it in every mastitis path.
- **Positive regression:** milk returns after ~4 days while meat stays held.
- **Negative regression:** a non-mastitis antibiotic keeps its meat clock.

### DC-06 - Newborn calves count as milking head
- **Where:** `livestock-breeding.ts#advanceHerdGestation` (head += litter) and `livestock-tick-helpers.ts#productUnitsPerHead`/`livestock.ts#updateLivestock` (per-head milk x head).
- **What:** each calving permanently raises the milk base by one head until the calf is sold.
- **Exact fix:** track `milkingHead` separately and multiply yield by it.
- **Positive regression:** a calving does not raise milk.
- **Negative regression:** dry-off still zeroes yield.

### DC-07 - Bulk tank is not a hard prerequisite at collection
- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (capacity checked only when a `bulk_tank` machine is found).
- **What:** a parlor with no tank can collect unbounded milk, and the capacity cap is skipped.
- **Exact fix:** require a delivered bulk tank for dairy milk collection and derive the cold chain only from it.
- **Positive regression:** no tank -> refusal naming `buy_machine`.
- **Negative regression:** with a tank, collection and the cap are unchanged.

### DC-08 - HPAI quarantine clearable by vet
- **Where:** `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` -> `livestock-disease.ts#clearHerdDisease`.
- **What:** a paid vet visit removes the HPAI disease/quarantine (cow sale unblocks) while the milk hold remains; no reportable guard exists.
- **Exact fix:** refuse to clear reportable orders (`high_path_ai`, `asf`, `prrs`) until they expire or a depopulation path runs.
- **Positive regression:** vet refusal keeps both blocks.
- **Negative regression:** a respiratory infection still clears.

---

## Low

### DC-09 - Documented daily lactation curve has no caller
- **Where:** `dairy-operations.ts#lactationCurveFraction` (no callers); `#dailyMilkKg` uses Wood.
- **What:** the docs describe `1 - exp(-5*days/305)` as the daily path, but the live path is Wood.
- **Exact fix:** delete it or correct the documentation.
- **Positive regression:** docs and code name one curve.
- **Negative regression:** no state change.

### DC-10 - RHA band not reached at the peak midpoint
- **Where:** `calibrated-livestock.ts#CALIBRATED_DAIRY.rollingHerdAverageLbPerYear` (24,500-26,500) vs the Wood integral at 92.5 lb peak (~23,453 lb over 305 days).
- **What:** only the top of the 85-100 peak band reaches the published RHA.
- **Exact fix:** raise the Wood scale or narrow the published band.
- **Positive regression:** the midpoint lands inside the band.
- **Negative regression:** the peak-day shape is unchanged.

### DC-11 - The 2,190-day lifespan never fires for a productive cow
- **Where:** `livestock-cohorts.ts#cullClassForHerd` (age from `daysSinceBirth`), reset at calving.
- **What:** the age clock restarts each year, so "aged out" is unreachable while the cow calves.
- **Exact fix:** read a persistent born-date/parity age.
- **Positive regression:** an aged cow is flagged. Negative regression: a young cow is unchanged.

### DC-13 - No dairy-specific heat alert naming the next action
- **Where:** `src/farmbench/engine/observe-alerts.ts`.
- **What:** heat is a generic forecast band; nothing names ventilation/water/cooling ahead of mortality.
- **Exact fix:** add a `dairy:heat:<herd>` alert above `HEAT_BANDS.intakeOnsetC` naming `microclimate` and `water`.
- **Positive regression:** the alert appears before a heat wave. Negative regression: no alert in moderate weather.

### DC-14 - No tank-check chore
- **Where:** `care.ts#CARE_TASK_SPECS`.
- **What:** a warm tank is the largest dairy loss, but there is no care task that reads the tank.
- **Exact fix:** add a `tank_check` care task that reads `tankTempC` and offers `manage_dairy action=service_cooler`.
- **Positive regression:** the chore appears with the current tank temperature. Negative regression: no effect for non-dairy species.

### DC-15 - The calf is not a separate animal record
- **Where:** `advanceHerdGestation` / herd aggregate.
- **What:** a newborn calf is head on the dairy herd, not an individual with its own health/value, so it cannot be tracked until weaned (and it inflates milk, DC-06).
- **Exact fix:** materialise newborn rows on the per-head table (`ageDays: 0`, `status: 'active'`).
- **Positive regression:** the calf appears in herd detail. Negative regression: aggregate head is unchanged.

### DC-16 - No dairy fixed-seed reference
- **Where:** `docs/reference/scripted-year-baseline.json`.
- **What:** repeatability and economics are unproven for this entity.
- **Exact fix:** add a dairy careful-vs-neglect lens.
- **Positive regression:** a published NAV delta. Negative regression: the no-op seed is unchanged.
