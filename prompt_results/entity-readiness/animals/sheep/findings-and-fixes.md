# Findings and fixes — sheep

Ranked as Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction) or Low (localized schema/document/helper drift).

No Critical finding was confirmed. No runtime probe was performed; every finding below is **source-verified** or **committed-artifact**.

## Summary

| ID | Severity | Title | Primary symbol |
|---|---|---|---|
| SHEEP-01 | High | Sheep herd growth is inert (no age clock, zero growth-potential cap) | `registry-livestock-sales.ts#buyLivestock`; `livestock-tick.ts#finalizeHerdTick`; `livestock-health.ts#cohortGrowthPotentialKg` |
| SHEEP-02 | High | Flat per-head processor payout with no weight or maturity gate | `markets.ts` `send_to_processing` |
| SHEEP-03 | Medium | Breeding age gate falls back to mature when the flock has no age | `registry-livestock-husbandry.ts#breedLivestock` |
| SHEEP-04 | Medium | No pre-purchase siting/heat disclosure | `tools/livestock/livestock.ts#livestockGuide`; `buyLivestock` result |
| SHEEP-05 | Medium | No sheep heat-window or shear opportunity alert | `observe-alerts.ts` |
| SHEEP-06 | Medium | No seasonal lambing window | `livestock-breeding.ts#BREEDING_WINDOWS` |
| SHEEP-07 | Medium | Annual fleece practically never grades A | `livestock-husbandry.ts#fleeceConditionGrade` |
| SHEEP-08 | Medium | Nightly copper dose repeats daily from a non-depleting mineral reserve | `livestock-nutrition.ts#applyNightlyCopperDose` |
| SHEEP-09 | Medium | Two shear authorities with different costs | `crop-animal-expansion.ts` `shear_wool`; `care.ts#CARE_TASK_SPECS` |
| SHEEP-10 | Low | Published wool yield disagrees with the live clip | `animal-enterprises.ts#WOOL_KG_PER_HEAD` |
| SHEEP-11 | Low | Processor weight bounds are vacuous for sheep | `livestock-processing.ts#processorWeightBounds` |
| SHEEP-12 | Low | Range housing promises fox exposure that only applies to poultry | `livestock-tick-helpers.ts#applyFoxRaid` |
| SHEEP-13 | Low | Scrapie tag is herd-level, not per animal | `registry-livestock.ts` scrapie alias |
| SHEEP-14 | Low | Advisory reproduction helper uses gestation days as breeding maturity | `livestock-growth.ts#advanceReproduction` |
| SHEEP-15 | Low | Manure spreading cost and residual N are not modelled | `tools/registry/manure.ts` |

---

## SHEEP-01 (High) — Sheep herd growth is inert

**Evidence (source-verified).** A sheep purchase sets no `daysSinceBirth` (`registry-livestock-sales.ts:1947-1983`: the sheep catalog row has no `purchase_age_days`, no `adult`, no layer/broiler curve, no feedlot weight path). The Night tick only increments an existing age (`livestock-tick.ts:1037-1040`). Aggregate gain is capped by `cohortGrowthPotentialKg`, which returns 0 when `COHORT_DAILY_GAIN_KG` or `COHORT_MARKET_WEIGHT_KG` lacks the species (`livestock-health.ts:324-338`), and neither has sheep (`279-306`). `CALIBRATED_START_WEIGHT_KG.sheep` is the 25 kg wean weight (`livestock.ts:71-84`), so the flock sits at 25 kg against a 55 kg market and 80 kg mature weight (`livestock-growth.ts:113-124`) and never gets there through feeding.

**Impact.** The 150-day lamb growth phase, the weight-based cull value and the 2,190-day lifespan are unreachable. Per-head rows still grow through `advanceAnimalsGrowth`, but the roll-up never feeds `herd.avgWeightKg` back (`livestock-detail-tick.ts:600-665`), so age-gated rules (breeding, aged cull) silently fall through to their "assume mature" defaults.

**Fix.** In `buyLivestock`, seed `daysSinceBirth` for sheep from the species growth curve (wean age, or a new catalog `purchase_age_days`). In `livestock-health.ts`, add sheep rows to `COHORT_DAILY_GAIN_KG` and `COHORT_MARKET_WEIGHT_KG` (or fall back to `dailyGainCeilingKg` in `cohortGrowthPotentialKg`).

**Regression.** Positive: buy 8 sheep, feed a complete ration for 150 days, `avgWeightKg` rises toward 55 kg and `cullClassForHerd` reads `prime`. Negative: a flock with no age stamp must not be silently treated as mature by breeding or cull-age rules.

## SHEEP-02 (High) — Flat per-head processor payout with no weight or maturity gate

**Evidence (source-verified).** For sheep, `send_to_processing` pays `round(20_000 × gradeMultiplier(sheepGrade))` per head (`markets.ts:1712-1714`) with no carcass weight term, unlike swine (`1696-1700`) and feedlot (`1688-1695`), and no `not_ready` refusal, which exists only for feedlot (`1566-1582`). The sale gate admits immature live sheep; only broilers carry a maturity check (`livestock-sale-gate.ts:699-738`). Gestation mints 1.5 lambs per ewe (`livestock-growth.ts:428-433`), so a newborn lamb is free head that settles nearly a full head value.

**Impact.** Economically exploitable: early sale does not forfeit value, and the flat processor price can exceed the live-sale quote for a light sheep (≈ 8,000¢ at 25 kg on the cull curve versus ≥ 18,000¢ at the processor). It also lets a flock with no weighed market readiness clear the processor.

**Fix.** In the sheep branch of `send_to_processing`, price from persisted weight × dressing share × lamb price and `sheepGrade`, and add a sheep readiness refusal using `cullClassForHerd` plus `SPECIES_GROWTH_CURVES.sheep.marketWeightKg`.

**Regression.** Positive: a 55 kg finished lamb pays more than a 4 kg newborn, and the newborn is refused with `NOT_READY`. Negative: a low-grade lame ewe still settles below a prime lamb.

## SHEEP-03 (Medium) — Breeding age gate falls back to mature

**Evidence (source-verified).** `breedLivestock` uses `herd.daysSinceBirth ?? readinessWindow.minAgeDays` and `rebreedingStatus({ daysSinceBirth: herd.daysSinceBirth ?? 9_999 })` (`registry-livestock-husbandry.ts:324-346, 274-279`). Because bought sheep never get an age (SHEEP-01), the catalog 240-day ewe floor is bypassed, and the purchase genetics records are stamped born today (`registry-livestock-sales.ts:2288-2291`).

**Fix.** Seed a real age (SHEEP-01) and make a missing age fail closed with `BREEDING_NOT_READY` instead of assuming maturity.

**Regression.** Positive: a 200-day ewe is refused; a 250-day ewe at BCS 2.5 breeds. Negative: an ageless herd is refused rather than silently bred.

## SHEEP-04 (Medium) — No pre-purchase siting/heat disclosure

**Evidence (source-verified).** `livestockGuide` reads only the `dairy_cow` catalog row (`tools/livestock/livestock.ts:29-84`). The `buyLivestock` result publishes cost, starter feed/water, housing and age but no heat, paddock capacity or worst-siting warning (`registry-livestock-sales.ts:2376-2400`). This confirms the prompt note that SH-04 remains open.

**Fix.** Parameterize `livestockGuide` by species and include the sheep siting facts (pasture/paddock rest, 80-head cap, heat/flystrike window, shear relief) plus a forecast band in the buy result.

**Regression.** Positive: a ≥ 32 °C forecast warns before purchase. Negative: a cool day shows no warning.

## SHEEP-05 (Medium) — No sheep heat-window or shear opportunity alert

**Evidence (source-verified).** Forward heat alerts exist for layers (`observe-alerts.ts:1725-1748`), broilers (`3103-3131`) and feedlot (`3131-3157`) but not sheep; `grep` finds no `shear`/`fly` alert text. Sheep carry the highest strike band (0.4) and the largest shear relief share (0.5) (`livestock-husbandry.ts:735-759`; `livestock-ration.ts:994-1002`).

**Fix.** Add a sheep branch to the heat-window alert with `enablingTool: manage_livestock` (shelter) and a shear opportunity from `husbandry_task`.

**Regression.** Positive: hot forecast + unshorn flock raises the alert and shearing lowers the next day's heat factor. Negative: a shorn flock or a mild day raises nothing.

## SHEEP-06 (Medium) — No seasonal lambing window

**Evidence (source-verified).** `BREEDING_WINDOWS` has no season field (`livestock-breeding.ts:39-44`) and `breedLivestock` checks no day or month (`registry-livestock-husbandry.ts:223-375`). The 147-day gestation is a pure counter, so "breeding too late misses the lambing window" cannot occur.

**Fix.** Add an ewe breeding-season gate (or a priced late-lambing penalty) and publish it in the herd readout.

**Regression.** Positive: in-season breeding lambs normally. Negative: a late breeding is refused or priced with a clear reason.

## SHEEP-07 (Medium) — Annual fleece practically never grades A

**Evidence (source-verified).** `fleeceConditionGrade` gives A only within 120 days of a shear, B to 365 days and B when never shorn (`livestock-husbandry.ts:1956-1964`), then takes the minimum with the health band (`1971`). A healthy annual clip is therefore B (10% price cut) and a never-shorn clip is B.

**Fix.** Decouple the fleece-age band from `SHEAR_RELIEF_DAYS` (e.g. A ≤ 365 days since the last clip, B ≤ 730, C beyond).

**Regression.** Positive: an annual healthy clip grades A at the full 113¢/lb. Negative: a sick or moisture-tainted fleece still grades C.

## SHEEP-08 (Medium) — Nightly copper dose repeats daily

**Evidence (source-verified).** `applyNightlyCopperDose` requires an active copper-bearing feed lot and a positive `herd.minerals.inventoryKg`, applies the full poisoning, and stamps `lotId:year-day` (`livestock-nutrition.ts:926-978`). It never decrements the mineral reserve, and the stamp is per day, so a later day re-applies mortality, health loss and a fresh 112-tick withdrawal with no new dose and no vet charge (the vet charge is booked only by the dose handlers, `registry-livestock.ts:774-793`; `registry-livestock-followups.ts:784-803`).

**Fix.** Consume the daily mineral dose (or gate on a fresh supplementation stamp) and post the vet charge on the Night path with an idempotent once-key.

**Regression.** Positive: one 10 kg copper dose produces exactly one poisoning event and one vet bill. Negative: a sheep-mineral reserve produces no poisoning.

## SHEEP-09 (Medium) — Two shear authorities with different costs

**Evidence (source-verified).** `husbandry_task shear` prices 1.5 h and 2,000¢ (`care.ts:103-109`) while `shear_wool` performs the same clip for free with no crew hours (`crop-animal-expansion.ts:445-470`). Both share the annual gate (good).

**Fix.** Route both through one care-task cost and crew-hour accounting, or retire one entry.

**Regression.** Positive: both paths charge the same. Negative: neither mints a second clip in the same year.

## SHEEP-10 (Low) — Published wool yield disagrees with the live clip

**Evidence (source-verified).** `WOOL_KG_PER_HEAD = 3.5` (`animal-enterprises.ts:33`) has no consumer, while the clip is 8 lb = 3.63 kg (`livestock-husbandry.ts:1775`).

**Fix.** Derive the clip from one constant and delete the duplicate.

## SHEEP-11 (Low) — Processor weight bounds are vacuous for sheep

**Evidence (source-verified).** `processorWeightBounds` bases min/max on the catalog `weight_kg` or the market weight (`livestock-processing.ts:249-277`); sheep has neither (`COHORT_MARKET_WEIGHT_KG` has no sheep), so min = 0.6 × current and max = 1.4 × current average weight, which can never reject.

**Fix.** Publish a sheep `weight_kg`/bounds in the catalog or derive from the sheep growth curve.

## SHEEP-12 (Low) — Range housing fox promise is poultry-only

**Evidence (source-verified).** The buy description promises fox raids for range (`tools/livestock/livestock.ts:110-111`; comment `registry-livestock-sales.ts:1854-1858`), but `applyFoxRaid` only takes layer/broiler ranging flocks (`livestock-tick-helpers.ts:33-78`).

**Fix.** Scope the text to poultry or route sheep range flocks through the predation seam.

## SHEEP-13 (Low) — Scrapie tag is herd-level

**Evidence (source-verified).** The alias writes `animalTag` on the herd (`registry-livestock.ts:371-380`; pinned by `animals-sheep.test.ts:384-393`).

**Fix.** Persist per-animal tags for individual detail and keep the herd field as a summary.

## SHEEP-14 (Low) — Advisory reproduction helper uses gestation as maturity

**Evidence (source-verified).** `advanceReproduction` treats an open ewe as mature at 147 days rather than the 240-day window (`livestock-growth.ts:448-490`). It is documented as advisory with no live caller.

**Fix.** Use `BREEDING_WINDOWS[species].minAgeDays`.

## SHEEP-15 (Low) — Manure spreading cost and residual N are not modelled

**Evidence (source-verified).** `apply_manure` returns `laborMachineryAndSpreadingCost: 'not_modeled'` and `futureOrganicNitrogenRelease: 'not_modeled'` (`tools/registry/manure.ts:818-819`).

**Fix.** Price a spreader pass through the scheduler and publish a residual-N schedule.
