# Barley (`barley`) - findings and fixes

Severity-ranked and source-derived. None is runtime-probed. IDs are local to this audit (BAR-nn).
No source, test, catalog, configuration or `lat.md/` file was modified.

---

## BAR-01 - Malting moisture is judged on field harvest moisture and can never be restored after drying

- **Severity:** High
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:776` (`moisturePct: harvestMoisturePct ?? 12`
  passed to `maltingBarleyQuality`); `src/farmbench/engine/crop-quality.ts:1927` (`moisturePct > 13.5` -> feed)
  and `:1866` (`MALTING_PROTEIN_BAND_PCT`); `src/farmbench/engine/crop-quality.ts:2760`
  (`grainGradeAfterDrying` only promotes the literal `'high moisture'` grade);
  `src/farmbench/engine/market-sale-paths.ts:478-520` (`settledLotPriceCents` can only downgrade a malting
  label, never promote feed -> malting); `src/farmbench/tools/registry/markets-specialty.ts:1501`
  (`specsMet` requires `harvestedGrade === 'malting'`).
- **Claim vs current source:** The barley grain-handling profile publishes 16-20% typical harvest moisture,
  a 12.5-13% ideal band, 12-13% safe storage and a 13.5% elevator drying gate
  (`catalog/data/grain-handling.json`, barley profile - source-verified). The malting quality call at
  harvest passes the *field* moisture, which is normally far above 13.5%, so `maltingBarleyQuality` returns
  `feed` with reason "moisture above malting storage limit" for a normally timed harvest. The lot grade is
  merged through `worstGrade`, and no later stage promotes `feed` back to `malting`: drying only upgrades
  `'high moisture'`, and the malting contract settlement requires the harvested grade to already be
  `malting`. The generic harvest grade ceiling is `min(15.5, idealMax)` = 13% for barley
  (`crop-quality.ts#grainMoistureBandsForCrop`), so even a lot harvested at 13.2% - inside the 13.5%
  malting moisture spec - is graded `high moisture` and loses the malting label.
- **Why it matters:** The advertised two-market crop (malting premium vs feed) is effectively unreachable
  for a normal harvest even with perfect protein, germination and DON. The premium is economically material.
- **Fix:** Persist protein, germination and DON on the lot (already done) and promote `feed` -> `malting`
  at settlement, in `settledLotPriceCents`/`cropQualityRefusal`, when the lot's *persisted* moisture is
  <= 13.5% and the other specs pass; alternatively pass the post-drying target moisture only for the
  moisture term at harvest. Keep the harvest grade conservative. Do not pass a drying target that an
  undried bin lot can claim.
- **Positive regression scenario:** 18% field moisture, protein 10.5%, germination 97%, dried to 12.5% ->
  settles `malting` and earns the 150¢/bu contract premium at the malting outlet.
- **Negative regression scenario:** An 18% lot still sitting in the bin does not earn the malting premium,
  and a 13.5% protein or DON >= 50 lot stays feed/sample after drying.

---

## BAR-02 - Malting germination energy comes from the planted seed lot, not the harvested grain

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-completion-harvest.ts:755-758`
  (`resolvedSeedGerminationPct(harvestSeedLot, completedClock)`); `src/farmbench/engine/crop-completion.ts`
  (`resolvedSeedGerminationPct`).
- **Claim vs current source:** Germination energy is a property of the harvested grain, shaped by sprout
  damage, DON, overheating and storage. The source passes the planted seed lot's germination instead. A
  fresh seed lot therefore always clears the >= 95% malting gate, and an old seed lot fails it regardless
  of the crop's actual condition.
- **Why it matters:** The malting gate responds to the wrong state; a sprouted or mouldy lot can pass and a
  sound lot from older seed can fail.
- **Fix:** Derive the malting germination input from harvested-grain state (sprout damage, DON, storage days,
  heat exposure) with a dedicated helper, and keep seed-lot germination for stand establishment only.
- **Positive regression scenario:** High sprout damage fails germination and grades feed.
- **Negative regression scenario:** A sound lot grown from three-year-old seed still grades malting.

---

## BAR-03 - Protein is recorded only by in-season N passes on a standing barley stand

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-operations.ts:580-660` (condition
  `isNitrogen && field.cropStand?.cropId === 'barley'`; the `proteinInputs` write); 
  `src/farmbench/engine/crop-completion-harvest.ts:787-789` (no `proteinInputs` ->
  `maltingFactor = 0.7`, `maltingGrade = 'feed'`); `src/farmbench/tools/registry/observability.ts:743-760`
  (field status *does* fall back to soil N).
- **Claim vs current source:** Pre-plant N is applied before a barley stand exists, so `proteinInputs` is
  never written. A crop that relies on pre-plant N or mineralised soil N then harvests through the "no
  protein spec" branch, is graded feed and takes a 0.7 value factor, even though `get_field_status`
  projects a protein from soil N for the same field.
- **Why it matters:** A well-managed crop is punished for a bookkeeping gap, and the observed projection and
  the settled outcome disagree.
- **Fix:** Record protein inputs for pre-plant N on the field (or fold soil N into a harvest-time
  `barleyProteinPctFromNitrogen` call when `proteinInputs` is absent) instead of hard-defaulting to feed.
- **Positive regression scenario:** Barley with 80 lb/ac pre-plant N and no in-season pass grades on the
  computed protein (~10.4%) rather than feed.
- **Negative regression scenario:** A genuinely under-fertilised crop still grades feed on low protein.

---

## BAR-04 - Barley test-weight grading floor is 46 lb/bu, below the published 48 lb/bu band

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-quality.ts:2702-2752` (`grainTestWeightBand`; the grain branch
  returns `minTestWeightLbPerBu = base - 2`); `:2681` (`topGradeFloorForCrop` returns 48);
  `src/farmbench/engine/harvest.ts:275` (`harvestGrade` returns `light test weight` only below `minTestWeight`).
- **Claim vs current source:** The published barley test weight is 48 lb/bu (`grain-handling.json`), but the
  grading floor is 46, so a 46-47 lb/bu lot grades `US No. 2` instead of `light test weight`, hiding a real
  quality defect from the agent and from the malting/feed gate.
- **Why it matters:** The lot grade understates a defect and disagrees with the catalog band; the malting
  gate may later reject the same lot for a reason the grade never showed.
- **Fix:** When `published.min === published.max`, set the grading floor to `published.min`. This branch is
  shared by corn 56, soybean 60, wheat 60, oats 32 and barley 48, so re-baseline all single-value-band crops
  and add one positive test per crop rather than changing only barley.
- **Positive regression scenario:** A 47 lb/bu barley lot is graded `light test weight`.
- **Negative regression scenario:** A high-quality corn lot (56 lb/bu) is unchanged.

---

## BAR-05 - The documented 43 C malting drying-air ceiling is not enforced

- **Severity:** Medium
- **Location:** `src/farmbench/catalog/data/grain-handling.json` (barley `handling_notes`: "supplied maximum
  drying-air temperature is 43 C"); `src/farmbench/engine/drying.ts:1910` (`maxDryingAirTempCForCrop` only
  special-cases `dry_bean` at 35 C; everything else gets `MAX_DRYING_AIR_TEMP_C` = 60).
- **Claim vs current source:** The profile documents a 43 C limit for malting barley, but the dryer accepts
  up to 60 C with no malting-specific gate. An agent can overheat a malting lot without a distinct refusal,
  destroying a quality the model does not otherwise track.
- **Why it matters:** Silent destruction of the malting premium; the ceiling is published but inert.
- **Fix:** In `planDryerBatch`/`dryGrainLot`, when the lot is barley intended for malting (grade `malting`
  or a malting programme identity), cap the air temperature at 43 C and refuse or flag above it.
- **Positive regression scenario:** A malting barley batch at 50 C is refused with a specific code.
- **Negative regression scenario:** Feed barley can still dry at 60 C.

---

## BAR-06 - `PLANTING_SLOPES.barley` optimum (day 105) disagrees with the catalog optimum window

- **Severity:** Low
- **Location:** `src/farmbench/engine/timing-curves.ts:93-98` (`barley: optimalDay 105`);
  `catalog/data/crops/barley.json` optimal window Mar 25-Apr 10 (Jan days ~84-100);
  `src/farmbench/engine/timing-curves.ts:369-374` (`spring_grain` calibrated optimum Apr 1-25).
- **Claim vs current source:** The legacy slope puts the optimum at Apr 15, outside the catalog's Mar 25-Apr 10
  optimum. Settlement for barley uses the calibrated `spring_grain` window because
  `calibratedPlantingCropForCrop('barley')` resolves, so the legacy optimum is reached only in fallback
  paths (germination min-soil-temp reads and any guide that quotes `PLANTING_SLOPES`).
- **Why it matters:** A guide or fallback can quote an optimum 13+ days later than the catalog, nudging an
  agent past the published optimum. Low because settlement is calibrated.
- **Fix:** Align `PLANTING_SLOPES.barley.optimalDay` with the catalog optimum midpoint (~day 92) or delete
  the dead slope for crops that have calibrated windows.
- **Positive regression scenario:** Any guide quoting the barley slope shows an optimum inside Mar 25-Apr 10.
- **Negative regression scenario:** The 4 C soil-temperature gate is unchanged.

---

## BAR-07 - No grain drill exists; barley plants with a universal row-crop planter

- **Severity:** Low
- **Location:** `src/farmbench/catalog/data/equipment.json` (`planter_8row`/`planter_16row` have empty
  `crop_scope`; there is no drill); `src/farmbench/engine/scheduler/machine-capability.ts:94`
  (`headerCoversCrop` returns true for an empty scope).
- **Claim vs current source:** Spring barley is a drilled small grain, but the catalog has no grain drill, so
  the 8-row/16-row row-crop planter is accepted for it. The loop runs, but the equipment model is not
  barley-realistic and the seed-metering/row-spacing consequences are not distinguished.
- **Why it matters:** Realism gap only; it does not block the loop.
- **Fix:** Add a grain drill with a small-grain `crop_scope` and a drill-specific area rate, or scope the
  row-crop planters away from small grains.
- **Positive regression scenario:** A barley planting binds a drill and gets its published rate.
- **Negative regression scenario:** Corn still binds the row-crop planter.

---

## BAR-08 - The plan's 11.5-13.5% protein spec conflicts with the source 9-12.5% band

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-quality.ts:1866` (`MALTING_PROTEIN_BAND_PCT = {min: 9, max: 12.5}`);
  plan text quoted in the audit prompt states 11.5-13.5%.
- **Claim vs current source:** The source contract is 9-12.5%, published on the guide, the N guidance tool
  and the contract claim. The plan's 11.5-13.5% is stale documentation. This is recorded, not silently
  averaged: the source band is authoritative.
- **Why it matters:** An agent reading the plan would target a band that overshoots the real ceiling by 1
  point and lose the premium.
- **Fix:** Correct the plan text to 9-12.5% (documentation only; no code change).
- **Positive regression scenario:** Guide, N guidance and claim all report [9, 12.5].
- **Negative regression scenario:** A 13% protein lot is still feed.

---

## BAR-09 - Barley's rotation interval is 1 despite sharing the Fusarium/small-grain host group

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-quality.ts:1643` (`ROTATION_INTERVAL_YEARS.barley = 1`);
  `:1612` (`ROTATION_PATHOGEN_HOST_GROUPS.barley = 'sorghum_small_grain'`).
- **Claim vs current source:** Host-group pressure exists, but with a one-year interval `rotationPathogenPressure`
  reads only the last two seasons, so a cereal two seasons back stops counting. FHB management normally wants
  a two-year or longer break from cereal hosts.
- **Why it matters:** Rotation memory for Fusarium is shallower than agronomic guidance; Low because the
  immediately preceding cereal is still priced and harvest DON pressure is independent.
- **Fix:** Publish a barley interval of 2 (matching canola/sunflower) and re-check the `sorghum_small_grain`
  group pressure arithmetic.
- **Positive regression scenario:** Barley after two consecutive cereals shows positive pathogen pressure.
- **Negative regression scenario:** Barley after soybean keeps the +2% legume credit.
