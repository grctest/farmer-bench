# Findings and fixes - beef cow-calf (`beef_cow_calf`)

Source-only audit of the current tree. No runtime probe. Severity: Critical / High / Medium / Low.

Summary: **0 Critical, 3 High, 3 Medium, 1 Low.**

---

## C-F01 - High - Calving folds the calf into the dam herd and resets the whole herd's age

**Where**

- `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` (calved branch returns `head: herd.head + litter`, `daysSinceBirth: 0`, `breeding: {status:'open', ...}`).
- `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (computes `nextDaysSinceBirth`, then spreads `...gestation` afterwards, overwriting age).
- `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (retires active individuals in id order when no ids are given).
- `src/farmbench/tools/livestock/registry-livestock-followups.ts#weanFollowup` (wean gate on `herd.daysSinceBirth`).

**Evidence (source-verified)**

A calving adds the litter to the same herd head and sets the herd age to 0. There is no calf cohort, no calf-specific weight and no calf genetics at the herd level (detail-level newborns exist under `individual` detail, but the aggregate herd is one clock). Consequences:

- `wean_calves` is refused for 180 days after any calving (`WEAN_NOT_READY`), even with older calves present.
- The cow's 450-day breeding gate and 2,920-day lifespan cull restart at every calving.
- The whole herd's growth restarts from the calving weight baseline.
- Processing "beef-calf" head removes generic head; without `animalIds` the retirement loop can retire dams.

**Why it matters**

This is the core lifecycle stage: the entity cannot distinguish dam from calf, so timing (wean, breed, cull, sell) is decided from one mashed clock. It is a state-corruption class defect, not a missing flourish.

**Fix**

Persist an offspring cohort seam on the herd (head, birth year/day, weight curve) and never write `daysSinceBirth: 0` onto the dam herd at calving; keep the dam's age monotonic and advance the calf cohort separately. `wean` and calf processing read the cohort; `removeHeadAndValue` retires cohort members for a calf sale. If a cohort seam is out of scope, at minimum stop resetting the dam age and scope calf removals to non-dam individuals.

**Regression scenarios**

- Positive: a cow that calves at 1,000 days is still 1,000 days old afterwards; its calf can be weaned at 180 days; the cow is not marked `open_cow` on day 1.
- Negative: weaning a 10-day calf still fails; processing more "beef-calf" head than the cohort still fails.

---

## C-F02 - High - A purchased "bred" cow is silently open

**Where**

- `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (`const bred = false; const breedingDays = 0;`; the `breeding` patch is written only `...(bred && breedingSpecies !== null ...)`; a forecast-only parturition row is scheduled when `daysBred` is supplied; `daysBred` is not in `ignoredPurchaseArgs`).

**Evidence (source-verified)**

Supplying `daysBred: 200` to `buy_livestock` for `beef_cow_calf` schedules a parturition forecast at 83 days but leaves `herd.breeding` undefined. `advanceHerdGestation` returns early unless `breeding.status === 'bred'`, so no calf is born. The caller has no signal that daysBred was ignored.

**Why it matters**

Buying bred stock is a standard cow-calf entry; the agent pays 150,000c/head and believes it has 83 days to calving, but it has an open cow. The forecast row is explicitly `forecastOnly: true`, so it does not double-count - it simply misleads.

**Fix**

When `daysBred` is a valid non-negative integer and `breedingSpecies !== null`, seed `breeding: {status:'bred', daysBred, species: breedingSpecies}` (and keep the forecast row consistent). Otherwise add `daysBred` to `ignoredPurchaseArgs`. Also consider stamping a purchase age so the 450-day gate is meaningful.

**Regression scenarios**

- Positive: buying with `daysBred: 200` results in `status: 'bred'`, `daysBred: 200`, and a calving 83 days later; buying without it leaves the cow open.
- Negative: an invalid `daysBred: -5` is rejected or ignored visibly, and a feedlot purchase with daysBred is still rejected as not breedable.

---

## C-F03 - High - `daysOpen` has no writer and every open status is an immediate `open_cow` cull

**Where**

- `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` (`const daysOpen = herd.daysOpen ?? 0;` then `open = herd.breeding?.status === 'open' || daysOpen > 90 || condition <= 2`; monthsLate from `(daysOpen - 90)/30`).
- `src/farmbench/engine/state/herd-state.ts#daysOpen` (field declared).
- No engine path assigns `daysOpen` (grep: only reads, the invariant bound and the status readout).

**Evidence (source-verified)**

Post-calving `advanceHerdGestation` sets `status: 'open'`. The cull classifier treats that as `open_cow` immediately; the >90-day intent can never trigger because `daysOpen` is always 0.

**Why it matters**

The quote tells the agent to cull a just-calved productive cow while it can never flag a genuinely open cow that has failed to conceive. That is both a wrong economic signal and a welfare/replacement risk.

**Fix**

Derive `daysOpen` from persisted dates (last calving or last breeding attempt) in the Night tick, and require `status === 'open' && daysOpen > 90` (plus condition <= 2 or a health failure) for the `open_cow` class. Publish daysOpen in status from the same derivation.

**Regression scenarios**

- Positive: 10 days after calving the class is `prime`; at 100 days open it is `open_cow` with monthsLate 0; at 190 days monthsLate 3.
- Negative: a bred cow is never `open_cow`, and a high-condition cow with daysOpen 0 is not culled.

---

## C-F04 - Medium - Calf settlement is flat per head; weight above the wean gate does not price

**Where**

- `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts` (head-priced product: `quantity = headCount`, `valueCents = basePriceCents * quantity`).
- `src/farmbench/catalog/data/products/livestock.json` (`beef-calf` 150,000c/head).
- `src/farmbench/tools/registry/animal-care.ts#process_livestock`.

**Evidence (source-verified)**

A 180-day calf (about 387 kg on the beef curve) and a 500-day calf both mint 150,000c/head before grade. Weight enters only the grade helper's demerits, not the quantity/value.

**Why it matters**

Holding a calf to a heavier weight has no revenue upside, only feed cost - the opposite of the real cow-calf margin and of the prompt's "sell too early forfeits value / too late wastes feed against FCR 6" balance.

**Fix**

Price beef-calf (and other head-priced young stock) from persisted weight against the wean/market curve, e.g. a per-head base scaled by `clamp(weightKg / weanWeightKg, 0.5, 1.2)` with the grade multiplier on top, or convert to a per-kg/lb settlement. Publish the basis in the sale data.

**Regression scenarios**

- Positive: a 250 kg calf settles more than a 180 kg calf and less than a 500 kg calf of the same grade; the payout basis names weight.
- Negative: a below-wean calf is still refused, and a caller-supplied weight is still ignored.

---

## C-F05 - Medium - Sire EPD consequences stop at birth weight/dystocia; `selectionIndex` has no live caller

**Where**

- `src/farmbench/engine/livestock-genetics.ts#selectionIndex` (exported; no caller outside the module).
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#breedLivestock` (uses `sireGrowthEpdKg(..., 'birth_weight')` and `epdAdjustedBirthWeightKg`).
- `src/farmbench/engine/livestock-cohorts.ts#calveAnimals` (newborn genetics record carries only `birth_weight` EPD).

**Evidence (source-verified)**

Choosing sire `beef-001` shifts projected birth weight and dystocia risk, and the calf record stores the expressed birth-weight EPD. Weaning weight, yearling weight and marbling EPDs are banked on the sire record but are not consumed by calf growth or by the calf's own grade; `selectionIndex`/`selectMatings` are advisory only.

**Why it matters**

The prompt's breeding decision is supposed to be multi-trait; in source only birth weight is consequential, so sire choice is mostly a dystocia lever.

**Fix**

Route the calf's expressed weaning/yearling EPDs into the herd/cohort growth multiplier (bounded by `EPD_WEIGHT_EFFECT_CAP_SHARE`) and the marbling EPD into the calf's grade record; or have `breedLivestock` call `selectionIndex` to rank/reject a sire and publish the result. If multi-trait effects are intentionally deferred, document that in the breeding readout.

**Regression scenarios**

- Positive: two sires with different weaning-weight EPDs produce measurably different calf growth or grade, within the 10% cap.
- Negative: an inbreeding-over-limit mating is refused (or warned), and a sire EPD cannot exceed the cap.

---

## C-F06 - Medium - Manure has no herd-to-lot sale outlet

**Where**

- `src/farmbench/engine/livestock-tick.ts` (`manureKg` accrual at 25 kg/head/day / 4).
- `src/farmbench/tools/registry/manure.ts#applyManure`.
- `src/farmbench/tools/livestock/registry-livestock.ts#removeManureLivestock`.
- `src/farmbench/catalog/data/products/livestock.json` (`manure` 2c/kg).

**Evidence (source-verified)**

No path turns herd manure into an inventory lot or cash sale.

**Why it matters**

The byproduct stage's "applied or sold" is only half present, and the catalog price is unreachable.

**Fix**

Add a manure transfer/sale action that mints a `manure` lot at catalog value from `herd.manureKg` under the application gates, or remove the catalog price and document land application as the only outlet.

**Regression scenarios**

- Positive: 100 kg sold at 2c/kg posts 200c once.
- Negative: stale bedding cannot be booked as manure.

---

## C-F07 - Low - Catalog `beef_cow_calf.feed` includes the poultry `layer-ration` SKU

**Where**

- `src/farmbench/catalog/data/animals/animals.json` (beef_cow_calf `feed: ["layer-ration", "hay", "silage", "mineral-mix"]`).
- `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS.beef_cow_calf` (required hay + mineral-mix; substitutes silage, cattle-grain).

**Evidence (source-verified)**

The catalog lists a poultry ration that the engine does not recognize as a beef ration component; an agent that copies the catalog list into `feed` would include a non-ration SKU.

**Why it matters**

Catalog/engine drift can waste an agent's feed purchase and confuse the "required" list.

**Fix**

Replace `layer-ration` with `hay` (already present) or remove it, and add a catalog validation that each animal's `feed` entries are ration products for that species.

**Regression scenarios**

- Positive: the catalog feed list is a subset of `SPECIES_RATIONS` required + substitutes.
- Negative: sheep still cannot be fed cattle `mineral-mix` (forbidden component).
