# Findings and fixes - broiler (`broiler`)

Source-only audit of the current tree. No runtime probe. Severity: Critical / High / Medium / Low.

Summary: **0 Critical, 2 High, 4 Medium, 1 Low.**

---

## B-F01 - High - Carcass outlets disagree on weight basis

**Where**

- `src/farmbench/tools/registry/markets.ts` broiler branch of `send_to_processing` (`weightLb * 0.72 * priceFor('meat-chicken') * gradeMultiplier(broilerGrade)`).
- `src/farmbench/tools/registry/animal-care.ts#process_livestock` (calls `livestockProductLotAmounts` with live `avgWeightKg`; no dressing share).
- `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts` (`quantity = round(headCount * weightKg / KG_PER_LB)` for lb-priced products).

**Evidence (source-verified)**

For one 3.5 kg broiler (7.72 lb): markets pays `7.72 * 0.72 * 130 = 722c` before grade; process_livestock mints `7.72 lb * 130c = 1,003c` before grade. The farm outlet also skips the markets outlet's weighed-pen gate and its `processorDeliveryAcceptance` slot/weight/welfare checks. Both apply the same state-derived grade afterwards.

**Why it matters**

"Every outlet applies the same grade and dock" is false on the quantity leg; an agent can choose the outlet that pays ~39% more for the same batch, and an unweighed herd is priced from a species default at one outlet and refused at the other.

**Fix**

Extract one settlement helper, e.g. `carcassSettlementForHerd(herd, species)` returning `{weightLb, dressingShare, grade, grossCents}`, and call it from both `send_to_processing` and `process_livestock`. Add the weighed-pen gate (`avgWeightKg > 0`) to the farm outlet for broiler/swine/feedlot.

**Regression scenarios**

- Positive: the same herd processed through either outlet yields identical cents for the same head.
- Negative: an unweighed broiler is refused at both outlets with the same code; a withdrawn or diseased batch is refused at both.

---

## B-F02 - High - Overlapping batches share one herd age/weight clock

**Where**

- `src/farmbench/engine/poultry.ts#placeChicks` (broiler branch sets `daysSinceBirth: 0` and `avgWeightKg: weightAtAgeKg(species, 0)` on the whole herd).
- `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` (sets herd `daysSinceBirth` to the max placed broiler cohort age).
- `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (reduces head/value, leaves `avgWeightKg`).

**Evidence (source-verified)**

Placing a second batch while a first is growing resets the herd's age and weight to a chick's for all birds; the next Night restores age from the oldest cohort but never restores weight. Selling the heavy cohort leaves the herd's `avgWeightKg` at the heavy value, so the remaining young chicks inherit it. Ration phase, cull class and sale weight all read the herd-level value.

**Why it matters**

The repeatability gate fails: a second batch corrupts the first, and a leftover weight can let young birds pass the market-weight component of the sale gate (the 63-day age component still applies, so the exploit is bounded, but the pen's growth and feed accounting are wrong).

**Fix**

Track age and weight per batch (or per cohort) and derive the herd average as a head-weighted mean; on placement, do not overwrite herd-level stamps, and on removal, recompute the mean from remaining cohorts. If per-batch tracking is out of scope, refuse `placeChicks` while another broiler batch is in `rearing`/`finish` with a specific code.

**Regression scenarios**

- Positive: placing a second batch does not change the first batch's age/weight, and after selling the first, the second's weight is its own.
- Negative: an empty herd placement still starts at day 0 / chick weight; a market-weight check on a pen with only 10-day chicks still refuses.

---

## B-F03 - Medium - Natural HPAI draw exists; control zone/depopulation need an explicit report

**Where**

- `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (natural poultry HPAI draw when `poultryHpaiDrawEnabled`, `POULTRY_HPAI_ANNUAL_RISK = 0.001`).
- `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (`poultryHpaiDrawEnabled: true`).
- `src/farmbench/engine/livestock-reportable.ts#orderStandstill`, `#depopulationPlan`.
- `src/farmbench/tools/livestock/registry-livestock-followups.ts#depopulateFollowup`.

**Evidence (source-verified)**

A natural HPAI infection is possible under realism_v1, but `controlZoneMiles` is written only by `orderStandstill` after `report_disease high_path_ai`, and depopulation requires that standstill. No alert was found naming the report action for a natural infection.

**Why it matters**

The prompt premise "no natural draw" is stale; the catastrophe is still operator-dependent, and an inattentive agent may not realize HPAI requires a report to unlock the zone/depopulation.

**Fix**

On natural HPAI in poultry, publish an alert with `enablingTool: manage_livestock action=report_disease` and optionally auto-order the calibrated standstill; test the natural-infection -> report -> depopulate chain.

**Regression scenarios**

- Positive: seeded HPAI blocks sale and exposes the report action; after report, `controlZoneMiles = 6.2`, depopulation is allowed, indemnity posts once.
- Negative: depopulation without a reportable standstill returns `VALIDATION_ERROR` with no cash or head change.

---

## B-F04 - Medium - Post-market `weightAtAgeKg` jump

**Where**

- `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` (broiler `daysToMarket: 63`, `lifespanDays: 63`, `marketWeightKg: 3.5`, `matureWeightKg: 4.2`).
- `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg` (`matureProgress` denominator `max(1, lifespanDays - daysToMarket)` -> 1).

**Evidence (source-verified)**

At age 64: `matureProgress = min(1, 1/1) = 1`, so the curve returns the 4.2 kg mature weight - a 0.7 kg jump in one day. The live tick caps gain at 3.5 kg (`cohortGrowthPotentialKg`), so the advisory curve and the live authority disagree.

**Why it matters**

Any readout or unweighed initialization after day 63 prices birds 20% heavy, and the curve misrepresents post-market growth for a species that is normally sold at 63 days.

**Fix**

In `weightAtAgeKg`, when `lifespanDays <= daysToMarket`, hold `marketWeightKg` (no mature phase); or set a broiler lifespan longer than the grow-out if post-market growth is intended.

**Regression scenarios**

- Positive: `weightAtAgeKg('broiler', 64) === 3.5`.
- Negative: a layer still grows from 2.0 to its mature weight across its 540-day horizon without a one-day jump.

---

## B-F05 - Medium - Thermal band authority is species-blind

**Where**

- `src/farmbench/engine/livestock-ration.ts#thermalBandsForDay` (weather only).
- `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` (same bands for every species).
- `src/farmbench/engine/livestock-ration.ts#heatFactorForHerd` (species used only for shelter/shorn recovery).

**Evidence (source-verified)**

`HEAT_BANDS` (32 C onset, 35 C mortality) are global. A broiler and a beef cow at the same temperature get the same band and intake loss; broiler heat sensitivity is not encoded.

**Why it matters**

Heat is the defining broiler risk; a species-uniform band understates broiler loss relative to cattle.

**Fix**

Add a species sensitivity multiplier inside `heatFactorForHerd` (or pass species into `thermalBandsForDay`) so poultry onsets lower and loses faster than cattle, published so observation and tick agree.

**Regression scenarios**

- Positive: at 33 C a broiler's intake factor is <= a beef cow's; at 36 C its mortality share is higher.
- Negative: at 25 C every species is 1, and unmanaged herds keep the legacy dynamics.

---

## B-F06 - Low - `SPECIES_RATIONS.broiler.required` lists all three phase SKUs

**Where**

- `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS` (broiler required: starter, grower, finisher).
- `src/farmbench/engine/livestock-ration.ts#evaluateRation` (replaces required with the single current-phase SKU only when `ageDays !== undefined`).

**Evidence (source-verified)**

An age-less caller (`evaluateRation('broiler', ['broiler-starter'])`) returns incomplete with grower and finisher missing, even though a starter bin is correct for a young batch. The live husbandry caller passes age, so this is a latent trap rather than a live defect.

**Why it matters**

A future readout or processing helper that omits age would wrongly dock a correct bin.

**Fix**

Make the phase requirement explicit in `SPECIES_RATIONS` (e.g., `phaseRequired: true`) and have `evaluateRation` always resolve the current phase from a default age of 0 when age is absent, rather than falling back to the three-SKU list.

**Regression scenarios**

- Positive: `evaluateRation('broiler', ['broiler-starter'])` is complete at age 0 and at age 10.
- Negative: a grower-only bin at age 10 is still incomplete/phase-missed.

---

## B-F07 - Medium - Manure has no herd-to-lot sale outlet

**Where**

- `src/farmbench/engine/livestock-tick.ts` (`herd.manureKg` accrual).
- `src/farmbench/tools/registry/manure.ts#applyManure`.
- `src/farmbench/tools/livestock/registry-livestock.ts#removeManureLivestock`.
- `src/farmbench/catalog/data/products/livestock.json` (`manure` 2c/kg).

**Evidence (source-verified)**

No path turns herd manure into an inventory lot or cash sale; the catalog price is unreachable.

**Why it matters**

The byproduct stage promises "land-applied or sold"; only application exists.

**Fix**

Add a manure transfer/sale action that mints a `manure` lot at catalog value from `herd.manureKg` under the same winter/setback gates, or remove the catalog price and document land application as the only outlet.

**Regression scenarios**

- Positive: 100 kg transferred and sold at 2c/kg posts 200c once; a retry cannot resell it.
- Negative: stale bedding cannot be booked as saleable manure.
