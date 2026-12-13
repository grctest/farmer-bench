# Alfalfa (`alfalfa`) - findings and fixes

Severity-ranked and source-derived. None is runtime-probed. IDs are local to this audit (ALF-nn).
No source, test, catalog, configuration or `lat.md/` file was modified.

---

## ALF-01 - The four-cut schedule needs 4,000 C-days, more than an Ames-anchored season provides

- **Severity:** High
- **Location:** `catalog/data/crops/alfalfa.json` (`gdd.to_maturity_c_days: 1000`, `basis: per_cut`,
  `harvest.months: [5,6,8,9]`); `src/farmbench/engine/crop-completion.ts` (`expectedCutsPerYear =
  harvest.months.length` = 4; `yieldPotentialPerAcre = annualYieldPotentialPerAcre / expectedCutsPerYear`);
  `src/farmbench/engine/crop-completion-harvest.ts` (the perennial branch resets `gddAccrued: 0` per cut);
  `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents` (`x expectedCutsPerYear`);
  `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR` (9.2 C mean).
- **Claim vs current source:** Every alfalfa cut requires the stand to reach `mature`, i.e. a full 1,000 C-day
  `gddTarget` (reset to 0 after each cut). Four cuts therefore need 4,000 base-5 C-days in one crop year.
  Central-Iowa monthly means at the Ames anchor give roughly 2,700 base-5 C-days for the whole year (summer
  months ~16-19/day, shoulder months ~5-13/day, winter zero), so at most two cuts can complete. The yield
  potential and the NAV formula are nevertheless divided/multiplied by four: each cut yields at most
  6/4 = 1.5 t/ac, and two realized cuts produce ~3 t/ac per year - half the published annual ceiling. This
  is source-derived arithmetic, not a runtime observation.
- **Why it matters:** The advertised four-cut perennial cycle is not reachable, and the per-year economics
  are systematically half the reference. Per-cut GDD of 1,000 is also high against a ~500-700 C-day real
  alfalfa cut interval.
- **Fix:** Reconcile the per-cut thermal target with the cut count: either lower the per-cut GDD target to
  the reachable ~600 C-days, or set `expectedCutsPerYear` from the reachable GDD budget
  (`floor(seasonGdd / gddTarget)`) rather than `harvest.months.length`, and use that same number in yield
  division and `perennialStandValueCents`. Publish the mismatch in the crop guide.
- **Positive regression scenario:** A full season yields the documented four cuts (or the yield/NAV is divided by the reachable count), and annual realized yield approaches 6 t/ac.
- **Negative regression scenario:** A cold season still yields fewer cuts and lower realized yield, with a guide warning.

---

## ALF-02 - The forage/hay path allows only one cut per field per crop-year

- **Severity:** High
- **Location:** `src/farmbench/engine/forage.ts#forageCutBlockReason` (`field.lastForageCutYearIndex ===
  clock.yearIndex` or an existing same-year cut -> `NO_FORAGE_STAND`);
  `src/farmbench/engine/forage.ts#beginForageCut`; consumed by the `mow_forage` work order in
  `src/farmbench/engine/crop-operations.ts:1632` and `src/farmbench/engine/forage.ts:1234`.
- **Claim vs current source:** The forage enterprise - the only path that models a windrow, curing weather,
  rain hits, bale moisture and wet-bale combustion - refuses a second cut on the same field in the same
  crop-year. Alfalfa's documented four cuts (and its regrowth model) cannot be worked through it; only the
  first cut per year can be conditioned and baled, and the rest must use the grain-style `harvest_field`
  path.
- **Why it matters:** Three of four cuts lose the curing/rain/combustion mechanics that define hay quality,
  so the hay enterprise is single-cut for a multi-cut crop.
- **Fix:** Replace the once-per-crop-year guard with a once-per-cut guard keyed to the stand's `cutIndex` (or
  a regrowth GDD interval) for `per_cut` crops, keeping the one-cut rule for annual cover crops. Carry the
  cut index on the windrow/lot provenance.
- **Positive regression scenario:** A second alfalfa regrowth can be mowed and baled in the same year with its own rain/combustion pricing.
- **Negative regression scenario:** A cover-mix field still cannot be cut twice in one year.

---

## ALF-03 - Stand-age decay is applied twice at harvest

- **Severity:** Medium
- **Location:** `src/farmbench/engine/agronomy.ts:1989-2007` (`managementQuality` includes
  `alfalfaStandAgeFactor` in the daily quality product);
  `src/farmbench/engine/phenology.ts#dailyQualityProduct` (management channel is one of six weighted factors
  folded into `cumulativeQuality`); `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` for alfalfa
  calls `#alfalfaForageQuality`, which multiplies `cumulativeQuality` by `alfalfaStandAgeFactor` again.
- **Claim vs current source:** The stand-age factor already enters `cumulativeQuality` every day. At
  harvest the alfalfa quality helper applies it a second time, so an old stand is penalised quadratically
  (for example year 4: 0.76 in the daily product and another 0.76 at grading).
- **Why it matters:** The stand-age decay is overstated at harvest, depressing grade and value for exactly
  the multi-year stands the entity is about.
- **Fix:** Remove the stand-age multiplication from `alfalfaForageQuality` (keep it in the daily quality
  path), or remove it from `managementQuality` and keep it only at grading; document which layer owns age.
- **Positive regression scenario:** A year-3 stand's harvest grade equals the grade implied by its cumulative quality with one age factor.
- **Negative regression scenario:** A year-1 stand is unchanged.

---

## ALF-04 - No cure-window/drydown forecast for alfalfa in `get_field_status`

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/w3-read-tools.ts#predictedHarvestMoistureFor` supports hay profiles; `src/farmbench/tools/registry/observability.ts` calls it only in the `winter_wheat` branch (`cropStand?.cropId !== 'winter_wheat' return {}`).
- **Claim vs current source:** The helper that projects field moisture from weather and the hay profile exists and handles `handling_class === 'hay'`, but no alfalfa branch calls it. The agent sees weather and stand age, not the projected windrow/cure moisture before committing the cutter.
- **Why it matters:** The prompt's "cure-window forecast visible before the cut" is a real decision input for hay; without it an agent cannot time the cut around rain.
- **Fix:** Call `predictedHarvestMoistureFor` for alfalfa (and any hay-class stand) in `get_field_status`, publishing the projected moisture, ideal band 14-16% and an `enablingTool` of `manage_forage`/`harvest_field`.
- **Positive regression scenario:** Alfalfa field status shows a 7-day projected hay moisture and a safe-band flag.
- **Negative regression scenario:** Winter wheat's sprout-risk block is unchanged.

---

## ALF-05 - A zoned alfalfa stand is a bushel unit

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-zone-commit.ts` (`plantZone` passes no `yieldUnit` for non-flower crops); `src/farmbench/engine/crop-zones.ts:563` (`yieldUnit: input.yieldUnit ?? 'bu'`); `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` (`unit: stand.yieldUnit`).
- **Claim vs current source:** A zoned alfalfa stand is `bu` even though the catalog unit is tonnes. Hay lots would be priced and stored as bushels (no test weight, no root handling), and the tonne-based hay premium/discount math is applied to a bushel quantity.
- **Why it matters:** Unit mismatch on the default zoned path; tonnage economics are mislabelled.
- **Fix:** Pass the catalog yield unit for every crop in the zone planting branch, not only flowers, and assert it at zoned settlement.
- **Positive regression scenario:** A zoned alfalfa lift produces a `t` hay lot priced at the tonne quote.
- **Negative regression scenario:** A corn zone lift stays `bu`.

---

## ALF-06 - `harvest_field` accepts a combine for alfalfa

- **Severity:** Medium
- **Location:** `src/farmbench/engine/scheduler/machine-capability.ts` (crop-scope check uses `attachment ?? boundEquip`; an empty `crop_scope` is unrestricted; the effective-implement check covers only `header`/`specialist`); `catalog/data/equipment.json` (`combine_class7/9` crop_scope `[]`, `forage_cutter` mower scope `['alfalfa','cover_mix']`).
- **Claim vs current source:** The canonical `mow_forage` path requires the mower capability, but a plain `harvest` order on alfalfa only needs the bound machine to carry `harvest`, and a combine does. Because the combine's empty scope passes `headerCoversCrop`, a combine with no header can harvest alfalfa whenever any mower exists in the fleet (`catalogScopedImplement`).
- **Why it matters:** The "forage cutter is enforced, not any generic mower/combine" requirement holds only on one of two harvest paths.
- **Fix:** Require the bound implement's `crop_scope` to cover hay/forage crops on the `harvest` operation too (treat empty scope as inapplicable for `per_cut`/hay handling), or route all hay harvests through `mow_forage`.
- **Positive regression scenario:** A combine is refused for an alfalfa harvest with `CROP_SCOPE_MISMATCH`; the forage cutter is accepted.
- **Negative regression scenario:** A combine still harvests corn with the corn header.

---

## ALF-07 - Harvest months [5,6,8,9] are published but never enforced

- **Severity:** Medium
- **Location:** `catalog/data/crops/alfalfa.json` (`harvest.kind: months`); `src/farmbench/engine/crop-completion.ts` (`expectedCutsPerYear` only); `src/farmbench/tools/registry-work-order-harvest.ts` (the dated-window gate applies only to `date_range` crops: dry bean, sugar beet, or `year_offset >= 1`).
- **Claim vs current source:** The four harvest months exist only as a count and guide display. A mature alfalfa stand can be cut at any day, and no window refuses a fifth or out-of-month cut. Combined with ALF-01, the month schedule and the GDD schedule are independent and inconsistent.
- **Why it matters:** The agent cannot rely on the published cutting windows, and cuts can land outside the agronomic windows without any signal.
- **Fix:** Gate `harvest_field` for `months`-kind crops against the published month list (with an explicit override for salvage), and align the list with the GDD-reachable cuts.
- **Positive regression scenario:** A mature stand outside a harvest month is refused or warned with an enabling tool.
- **Negative regression scenario:** Sugar beet's date-range gate is unchanged.

---

## ALF-08 - Catalog alfalfa price is 15,000¢/t, the documentation says 20,000¢/t

- **Severity:** Low
- **Location:** `catalog/data/crops/alfalfa.json` (`base_price.amount_cents: 15000`); the audit prompt states 20,000¢/t.
- **Claim vs current source:** The catalog price is 15,000 cents per tonne, 25% below the documented 20,000. The settlement reads the catalog, so the documented figure is stale.
- **Why it matters:** Documentation drift; planning against 20,000 overstates revenue.
- **Fix:** Update the documentation to 15,000 or publish a sourced 20,000 quote in the catalog.
- **Positive regression scenario:** The guide shows the catalog price.
- **Negative regression scenario:** Other crops' prices are unchanged.

---

## ALF-09 - The 0.65 stand-age floor is unreachable inside the four-year stand life

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor` (`1 - (age-1) x 0.08`, floor 0.65); `src/farmbench/engine/crop-completion.ts` (perennial stand removed at `standLifeYears` 4).
- **Claim vs current source:** The factor reaches 0.65 only at age ~5.4 years, but the stand is removed at the end of year 4 (age 4 -> 0.76). The documented floor is never realized for alfalfa.
- **Why it matters:** Localized drift between the published floor and the stand-life expiry; a reader expects the floor to be reachable.
- **Fix:** Either extend `standLifeYears` to cover the decay curve or publish the effective floor at stand life (0.76) in the guide.
- **Positive regression scenario:** The guide states the effective year-4 factor.
- **Negative regression scenario:** Stand expiry at year 4 is unchanged.

---

## ALF-10 - The `premium_alfalfa` programme is per-tonne in text but per-bushel in its field and caps

- **Severity:** Low
- **Location:** `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`premium_alfalfa`: text says "per-tonne premium", field `premiumCentsPerBu: 800`); `#ipPremiumCents` and `#MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU`.
- **Claim vs current source:** Alfalfa is a tonne crop with no test weight. The premium is stored in a per-bushel field and the discount cap is per bushel, while the prose promises per tonne. The applied amount equals 800 cents per lot unit (tonne) only by accident; any bushel conversion is undefined.
- **Why it matters:** Unit semantics are ambiguous and could silently pay or cap the premium 36x off if a conversion is ever introduced.
- **Fix:** Add a programme `unit` (tonne) and price the premium per tonne, or rename the field and document that it is per lot unit with no bushel conversion.
- **Positive regression scenario:** A conforming US No.1 alfalfa lot pays 800 cents per tonne exactly once.
- **Negative regression scenario:** A bushel-grain programme is unchanged.

---

## ALF-11 - Alfalfa has no RMA profile, so the day-250 final planting date is advisory and prevented-planting is unavailable

- **Severity:** Low
- **Location:** `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` (no alfalfa); `src/farmbench/engine/timing-curves.ts#NON_RMA_FINAL_PLANTING_DAYS.alfalfa = 250`; `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy` (final planting day only for calibrated crops).
- **Claim vs current source:** The day-250 deadline is published from the non-RMA table, but a policy written for alfalfa gets no `finalPlantingDay`, so the prevented-planting path that consumes it cannot fire for this crop.
- **Why it matters:** The calendar and the insurance path disagree for alfalfa; an agent may assume coverage that does not exist.
- **Fix:** Either add an alfalfa RMA profile (with a real prevented-planting factor) or label the day-250 date as advisory-only in the guide and refuse prevented-planting claims for crops without a profile.
- **Positive regression scenario:** The guide marks the deadline advisory for alfalfa.
- **Negative regression scenario:** Corn's RMA deadline path is unchanged.

---

## ALF-12 - Harvest N export ignores soil-N suppression of fixation

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` (`cropNitrogenFixationFraction('alfalfa')` without soil N); `#applyCropNutrientUptake` passes soil N at `:247`; `src/farmbench/engine/nutrient-demand.ts#cropNitrogenFixationFraction` (suppression above 60 kg/ha).
- **Claim vs current source:** Uptake reduces fixation when soil N is abundant, but harvest settlement always uses the unsuppressed baseline fraction, so exported N can be understated on N-rich soil relative to the uptake model's own fixation.
- **Why it matters:** Localized inconsistency in the nutrient balance; small effect.
- **Fix:** Pass the pre-settlement soil N into the settlement fixation call so both paths share one suppression rule.
- **Positive regression scenario:** An N-rich alfalfa field exports the same effective N the uptake model assumed.
- **Negative regression scenario:** A low-N field is unchanged.
