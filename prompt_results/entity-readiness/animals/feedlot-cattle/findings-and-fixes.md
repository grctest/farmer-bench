# Findings and fixes - feedlot (`feedlot`)

Source-only audit of the current tree. No runtime probe. Severity: Critical / High / Medium / Low.

Summary: **0 Critical, 3 High, 4 Medium, 1 Low.**

---

## FF-F01 - High - Advertised `beef_feedlot` alias is rejected by the buy schema and canonicalizer

**Where**

- `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (`buy_livestock` description: "feedlot or alias beef_feedlot"; `inputSchema.species` is `Type.Union(ANIMAL_IDS... )`).
- `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` (contains `feedlot`, not `beef_feedlot`).
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#canonicalSpeciesId` -> `src/farmbench/engine/calibrated-livestock.ts#SPECIES_ID_ALIASES` (has `feeder`, `feeder_cattle`, `feedlot_cattle`, no `beef_feedlot`).
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (`UNKNOWN_SPECIES` when the catalog lookup fails).

**Evidence (source-verified)**

The alias is advertised but cannot pass the schema; even if the schema were bypassed, the canonicalizer would leave it unchanged and the catalog has no `beef_feedlot` animal. `beef_feedlot` is the *calibrated* id; the reverse map to the engine id is missing.

**Why it matters**

The entity's advertised identity is partly dead; an agent following the tool description is rejected.

**Fix**

Add `beef_feedlot: 'feedlot'` to `SPECIES_ID_ALIASES` (calibrated-livestock.ts) and, if the alias must be accepted in the schema, add it as a union member that the dispatcher canonicalizes. Keep `feedlot` as the catalog id.

**Regression scenarios**

- Positive: `buy_livestock {species:'beef_feedlot', head:10}` creates a `feedlot` herd at 120,000c/head.
- Negative: `beef` still resolves to `beef_cow_calf` (not feedlot), and an unknown `feedlotx` still returns `UNKNOWN_SPECIES`.

---

## FF-F02 - High - Age-based phase bands make the finishing sequence unreachable; finisher ration is penalized

**Where**

- `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (feedlot age = `max(WEAN_MIN_AGE_DAYS.feedlot = 180, ageFromWeightDays(feedlot, 380))` = 180).
- `src/farmbench/engine/livestock-ration.ts#cattlePhaseForAgeDays` (starter <= 90, grower <= 365, finisher > 365).
- `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` (`cattlePhaseGainFactor(feedLot.phase, expected)` applied to gain).
- `src/farmbench/tools/livestock/registry-livestock.ts` feed handler (same factor computed and discarded).

**Evidence (source-verified)**

A feeder placed at age 180 and finished over 180 days ends at age 360 - always in `grower` (<=365). Declaring the `finisher` phase costs the one-step gap factor 0.8 for the whole finish; a `starter` declaration costs 0.6. The documented starter->grower->finisher walk is not what the engine assigns.

**Why it matters**

The phase mechanic actively punishes correct finishing behaviour and makes the documented sequence unattainable in the entity's canonical 180-day period.

**Fix**

Derive the expected feedlot phase from days-on-feed or live weight (e.g., a `cattlePhaseForWeightKg` or track `daysOnFeed` from placement), not absolute age. Remove the dead `phaseGainFactor` local in the feed handler. Keep the Night penalty as the single authority.

**Regression scenarios**

- Positive: a 360-day-old pen (180 days on feed) declaring `finisher` has factor 1.
- Negative: a `starter` declaration on the same pen is still 0.6, and a wrong-phase broiler bin is still caught by its own 0.6 rule.

---

## FF-F03 - High - Carcass outlets disagree on weight basis

**Where**

- `src/farmbench/tools/registry/markets.ts` feedlot branch (`weightLb * 0.62 * priceFor('graded-carcass') * gradeMultiplier(carcassGrade)`).
- `src/farmbench/tools/registry/animal-care.ts#process_livestock` -> `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts` (live kg -> lb, no dressing share).

**Evidence (source-verified)**

At 650 kg (1,433 lb): markets pays `1,433 * 0.62 * 210 = 186,577c` before grade; the farm outlet mints `1,433 * 210 = 300,930c` before grade - 61% more - and does not require a weighed pen (it falls back to the 500 kg species default).

**Why it matters**

One bird/steer, two prices; the choice of outlet dominates any management decision, and the unweighed default can settle a zero-information herd.

**Fix**

One `carcassSettlementForHerd` helper (weight, dressing share, catalog price, state grade) used by both outlets; add the weighed-pen gate to the farm outlet for feedlot/swine/broiler.

**Regression scenarios**

- Positive: identical cents at both outlets for the same herd and head.
- Negative: an unweighed feedlot is refused at both; a withdrawn or diseased pen is refused at both.

---

## FF-F04 - Medium - The 180-day growth curve is also the purchase age

**Where**

- `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES.feedlot` (`daysToMarket: 180`).
- `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg` (`day 180 -> marketWeightKg 650`).
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (places 380 kg at age 180).

**Evidence (source-verified)**

`weightAtAgeKg('feedlot', 180)` returns 650 kg, while the purchase contract says a 180-day-old feeder weighs 380 kg. The curve conflates "days to finish" with "age in days".

**Why it matters**

Any readout or initialization from the curve at the purchase age is 270 kg heavy, and the cull/readiness readouts can disagree with the tick's live weight.

**Fix**

Separate age from days-on-feed: either set the growth curve to an age-from-birth basis (e.g., ~540 days to market) and use a finishing-window curve for on-feed gain, or track `daysOnFeed` and use it for the feedlot phase/growth readouts.

**Regression scenarios**

- Positive: at placement (age 180, 380 kg) the curve readout is ~380 kg; after 180 days on feed it is ~650 kg.
- Negative: cull readiness still uses live weight and does not become ready at placement.

---

## FF-F05 - Medium - Grass-only grade can be laundered by one grain feeding

**Where**

- `src/farmbench/engine/livestock-processing.ts#beefCarcassGrade` (`evaluateRation('feedlot', input.feedLotComponents ?? [])`).
- `src/farmbench/engine/livestock-processing.ts#beefCarcassGradeForHerd` (`herd.feedLot?.components`).
- `src/farmbench/tools/livestock/registry-livestock.ts` feed handler (overwrites components each fill; only `lastRationChange` persists).

**Evidence (source-verified)**

The grade reads the current bin only. Hay-only for the whole finish caps at standard, but one grain+hay fill before sale restores a complete ration and the weight-based grade.

**Why it matters**

The prompt's "grass-only finishers must grade lower" can be defeated with one feeding, and the pen's ration history - the real economic story - is not persisted.

**Fix**

Persist cumulative grain inclusion (or a `grassOnlyDays`/`grainDays` counter) on the herd feed seam and have `beefCarcassGrade` consume it, so a predominantly grass-only finish cannot recover prime.

**Regression scenarios**

- Positive: 170 days hay-only + 1 day grain still grades at most select; 170 days grain + 1 day hay grades choice/prime by weight.
- Negative: a caller `grade` label still cannot change the result.

---

## FF-F06 - Medium - No pre-purchase facility/THI/pen-condition brief

**Where**

- `src/farmbench/tools/livestock/livestock.ts#livestockGuide` (publishes dairy cycle/TMR, layer starter and forecast tMax/tMin only).
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (facility capacity enforced only after the call).

**Evidence (source-verified)**

The guide does not list feedlot facilities, their 600/1,000-head capacities or CFO class, nor THI or pen condition. The agent must commit cash before seeing the trade-off.

**Why it matters**

Agent friction and a compliance choice (CFO barn vs open lot) made blind; the facility cap can only be discovered by a rejection.

**Fix**

Add a feedlot planning block to `get_livestock_guide` (species facilities with capacity and `is_cfo`, today's THI from the same weather authority, pen condition band and remediation cost). Keep the purchase check as the enforcement.

**Regression scenarios**

- Positive: the guide lists both facilities and today's THI; a 61-head request is refused against the 60 cap before cash moves.
- Negative: an unknown `facilityId` still returns `UNKNOWN_ID`.

---

## FF-F07 - Medium - Manure has no herd-to-lot sale outlet

**Where**

- `src/farmbench/engine/livestock-tick.ts` (`manureKg` accrual at 20 kg/head/day / 4).
- `src/farmbench/tools/registry/manure.ts#applyManure`.
- `src/farmbench/tools/livestock/registry-livestock.ts#removeManureLivestock`.
- `src/farmbench/catalog/data/products/livestock.json` (`manure` 2c/kg).

**Evidence (source-verified)**

No path converts herd manure into an inventory lot or cash sale.

**Why it matters**

The byproduct stage promises "applied or sold"; only application exists.

**Fix**

Add a manure transfer/sale action minting a `manure` lot at catalog value under the application gates, or remove the catalog price and document application as the only outlet.

**Regression scenarios**

- Positive: 100 kg sold at 2c/kg posts 200c once.
- Negative: stale bedding cannot be booked as manure, and a field is still required for application.

---

## FF-F08 - Low - Feed handler computes `phaseGainFactor` then discards it

**Where**

- `src/farmbench/tools/livestock/registry-livestock.ts` feed handler (`const phaseGainFactor = isCattle ? cattlePhaseGainFactor(...) : 1;` then `const gainCreditedKg = creditedKg;`).

**Evidence (source-verified)**

The local is never read. Behaviour is correct because `herdDiscipline` applies the penalty at Night, but the dead code suggests the feed path enforces it.

**Why it matters**

A future maintainer could double-apply the penalty or trust the local, and a reader cannot tell which path is authoritative.

**Fix**

Delete the unused local (or publish it in the result as `phaseGainFactorAdvisory`), keeping the Night authority as the only multiplier.

**Regression scenarios**

- Positive: the feed result reports the same reserve credit regardless of the declared phase, and the Night penalty still applies once.
- Negative: a wrong phase still costs 0.8/0.6 at Night.
