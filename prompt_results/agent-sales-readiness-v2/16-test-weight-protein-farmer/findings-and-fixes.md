# Findings and fixes

Severity key: **S1 critical** (the persona cannot complete its core loop), **S2 high** (a documented mechanic
is unreachable or unobservable on the shipped path), **S3 medium** (mechanic works but is miscalibrated,
bypassable or inconsistent), **S4 low** (surface/policy defect), **Info** (probe limitation, not a defect).

Every item cites a `file#symbol` pair with its live-caller chain or a fixed-seed (`--seed 1`) probe. Tests
were not run.

---

## F1 · S1 · Zoned harvest bypasses the entire protein/malting settlement

**Symptom.** On every shipped field, barley protein is never graded, never stamped on the lot, and the malting
premium can never be paid; a malting contract ends in `MALTING_SPEC_REQUIRED`.

**Evidence / chain.**
`engine/scenario.ts:729-750` (`buildOpeningStripZonesForField` + `attachRealismZonesToField`) puts zones on every opening field →
`tools/registry-work-order-planting.ts#createPlantingWorkOrder` :826-840 routes to
`createZonedPlantingWorkOrder` → `engine/crop-zones.ts#plantZone` writes only `zone.cropStand` →
`tools/registry-work-order-harvest.ts#createHarvestWorkOrder` :258-263 routes to
`createZonedHarvestWorkOrder` → `engine/scheduler/index.ts#createSchedulerSystem` :2644-2677 skips
`applyCropWorkOrderCompletion` when `deGated && deZoned` →
`engine/crop-zone-commit.ts#settleZonedHarvest` :307-679 has no protein/malting term →
`engine/crop-zones.ts#harvestZone` :1414-1424 stamps no protein/germination into `harvestReport`.
The only protein reader at harvest is `engine/crop-completion-harvest.ts#applyHarvestCompletion`
:978-1008, reachable only for a harvest order without zones.

**Downstream.** `tools/registry/markets-specialty.ts` malting branch :1410-1455 returns
`MALTING_SPEC_REQUIRED`; `tools/registry/logistics.ts` elevator malting block :1826-1865 is skipped because
the lot grade is never `malting`/`feed`.

**Reachable exception.** A newly leased parcel's field has no zones (`tools/registry/leases.ts:500-513`,
`650-663`), so the whole-field path still works there.

**Fix.** Move the malting settlement inputs into the zoned path: in `crop-zone-commit.ts#settleZonedHarvest`
read the persisted N-program/protein spec, call `crop-quality.ts#maltingBarleyQuality`, fold its grade and
value factor, and pass `proteinPct`/`germinationPct` to `crop-zones.ts#harvestZone`'s `harvestReport`. Keep the
whole-field and zoned paths on one shared helper so they cannot drift.

---

## F2 · S2 · `sales.saleableLots` can never survive the sales budget

**Symptom.** The only observation projection carrying lot protein, test weight, grade discount and payable
quote is always pruned; `get_observation` shows no `sales` on the opening farm.

**Evidence.** `engine/observe-views-slices.ts#SALES_SLICE_CHAR_BUDGET` = 900 (:48),
`#boundSalesSlices` (:82-92), `#SALES_SLICE_PRUNE_ORDER` (:51-69, `saleableLots` seventh, `credentials` never
listed); `engine/observe-views.ts#buildSalesObservationSlices` (:1248-1365, `credentials` at :1706-1745).

Fixed-seed probe (`createRun({seed:'1'})`):
- opening full draft = 6,674 chars; bounded = `undefined`;
- one barley lot: `saleableLots` = 917 chars > 900 → bounded `undefined`.
Dispatcher probe: `play --seed 1` + `get_observation` → no `sales` key.

**Fix.** In `observe-views-slices.ts`: raise `SALES_SLICE_CHAR_BUDGET` (or compact `SaleableLotObservation`
rows), and move `saleableLots` ahead of `credentials` in the prune order / exclude it from pruning while any
crop lot exists. Add a unit invariant that one saleable row always fits.

---

## F3 · S2 · The N-program protein record is never written on zoned fields

**Symptom.** `field.proteinInputs` stays undefined for every zoned barley crop, so even the whole-field harvest
fallback would grade it `feed` (0.7 factor).

**Evidence.** `engine/crop-operations.ts#applyFertilizerWorkOrder` :613-659 is the only writer, requires
`field.cropStand?.cropId === 'barley'`, and is skipped for zoned D/E orders by
`scheduler/index.ts:2677`. Zoned fertilize settles through `engine/crop-zone-commit.ts#applyZoneDECommit`
(`case 'fertilize'` :1286-1432) → `spatial-nutrients-spray-health.ts#applyFertilizerToZones`; neither mentions
`proteinInputs`. A pre-plant N pass also never counts because no stand exists.

**Probe.** `get_field_status` on `play --seed 1` → `projectedGrainProteinPct: null`.

**Fix.** Extract the :618-659 accumulation into a shared helper and call it from both
`applyFertilizerWorkOrder` and the zoned fertilize branch (accumulating on the field record across zones).
Seed the record from pre-plant N history when a barley stand is later planted.

---

## F4 · S2 · `get_malting_n_guidance` cannot express its own handler arguments

**Symptom.** The tool always answers the fixed pre-plant / 20 lb/ac surface; the agent cannot ask about its field, soil N or timing.

**Evidence.** `tools/registry/observability.ts#getMaltingNGuidance` (:2136-2231) reads `fieldId`,
`soilNSupplyLbAc`, `nitrogenTiming`, `seedLotId`. The provider schema is generated by
`tools/registry.ts#fallbackInputSchema` (:435-465) and narrowed by `#readToolArgKeys` (:390-413) to keys named
in the description; `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` has no entry for this tool.

Fixed-seed probe:
`{}` → OK; `{fieldId}` → VALIDATION_ERROR; `{soilNSupplyLbAc}` → VALIDATION_ERROR;
`{nitrogenTiming:'top_dress'}` → VALIDATION_ERROR; `{seedLotId}` → OK.

`tests/unit/runner/malting-n-guidance.test.ts:37-41` invokes `{fieldId, nitrogenTiming:'side_dress', seedLotId}`
and expects OK, a surface the dispatcher rejects.

**Fix.** Add a `get_malting_n_guidance` entry to `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (or a
hand-written `inputSchema`) declaring `fieldId`, `soilNSupplyLbAc`, `nitrogenTiming`, `seedLotId`; remove
`crop` from the scripted call in `runner/scripted.ts:795` or declare it.

---

## F5 · S2 · Pre-harvest quality/protein reads are blind to zone stands

**Symptom.** On zoned fields the agent cannot read the stand's protein, stage, GDD, quality split or harvest
outlook from the normal field reads; the reads return nulls or corn defaults.

**Evidence.** `tools/registry/observability.ts#getFieldStatus` :743-754 (`projectedGrainProteinPct` from
`field.cropStand`); `engine/observe-views.ts#harvestExplainView` :2974-2976 returns `undefined` without a
field stand; `tools/registry/quotes.ts#getFieldHarvestOutlook` :1111-1154 falls back to `corn`/0.7.
`field.cropStand` is never written by `crop-zones.ts#plantZone`.

**Fix.** Project acre-weighted zone stands in these three readers (or return an explicit
`zonedReadUnavailable` + `enablingTool: get_zone_detail`). Add protein/germination to `get_zone_detail`.

---

## F6 · S3 · Test-weight band is near-saturated; `light test weight` is unreachable whole-field

**Symptom.** Test weight moves price only from `US No. 1` to `US No. 2` (−2%) at very low quality.

**Evidence.** `crop-quality.ts#grainTestWeightBand` :2754-2805 derives `46 + 6q` for barley
(catalog band 48/48 in `catalog/data/grain-handling.json`) with `min = 46`, `topGradeFloor = min(58,48) = 48`;
`harvest.ts#harvestGrade` :273-295 checks `< min` before the top-grade floor, but the derived value is always
`≥ min`. At `q ≥ 0.34` the grade is `US No. 1`. Probe: `get_quality_schedule` at `q=0.7` → 50.2 lb/bu.

**Fix.** In `grainTestWeightBand`, derive `minTestWeightLbPerBu` from the published band minimum (not
`base − 2`) and widen the quality span, or make the barley band quality-dependent so the light band is
reachable. Add a test pinning each grade band is reachable for each grain crop.

---

## F7 · S3 · Drying destroys malting eligibility

**Symptom.** A wet `malting`/`high moisture` lot dried to `US No. 1` can no longer settle the malting premium.

**Evidence.** `crop-quality.ts#grainGradeAfterDrying` :2812-2830 maps only `high moisture` to `US No. 1/2/3`;
the elevator/specialty malting branches require `lot.grade === 'malting' || 'feed'` (logistics.ts:1826-1829) or
`lot.grade === 'malting'` (markets-specialty.ts:1478). Callers: `drying.ts:858`, `drying.ts:2210`,
`tools/registry/storage.ts:1320`, `1594`, `automation-effects.ts:697`, `753`.

**Fix.** Preserve a malting claim on the lot through drying when the persisted protein/germination spec is
still in band (e.g. keep `grade:'malting'` or add `maltingSpecMet` that the settlement branches honour), or
allow the branches to accept a valid harvest spec on `US No. 1` lots.

---

## F8 · S3 · Spot sale never pays the malting premium

**Symptom.** Even with a perfect malting lot, `sell_spot` pays only the grade-adjusted market quote.

**Evidence.** `market-sale-paths.ts#settledLotPriceCents` :694-698 caps payable at the grade quote
(`malting` discount 0); `MALTING_PREMIUM_CENTS_PER_BU` is read only by `quotes.ts:394`,
`markets-specialty.ts:1529` and `logistics.ts:1852`. `markets-tool-sell-spot.ts#sellSpotToolEntries` passes
the settled price to `markets.ts#sellSpotLot`.

**Fix.** Either add the engine malting premium to the settled quote for a spec-carrying malting lot, or state
in the observation/programme terms that malting must be sold through `settle_elevator` /
`settle_specialty_contract` and point the opportunity slice there.

---

## F9 · S3 · Zoned harvest writes no harvest-summary row

**Symptom.** `manage_harvest status` shows no protein/test weight/revenue rows for the shipped harvest path.

**Evidence.** `harvest-summary.ts#upsertHarvestSummary` is called only from
`crop-completion-harvest.ts:1707` and `crop-completion.ts:1663` (flowers); zoned harvest never calls
`applyHarvestCompletion` (F1).

**Fix.** Call `upsertHarvestSummary` per zone lot from `crop-zone-commit.ts#settleZonedHarvest`, keyed
`fieldId:cropId:yearIndex` (aggregate zones) and carrying the zone test weight/protein once F1 is fixed.

---

## F10 · S3 · Protein is a function of applied N, not of N supply/uptake

**Symptom.** Two barley stands with the same N cheque but different uptake/soil supply get the same protein.

**Evidence.** `crop-nutrients.ts#barleyProteinPctFromNitrogen` :129-147 uses only
`soilNSupplyLbAc + rate × timing`; `applyCropNutrientUptake` maintains `stand.soilNutrientUptakeKgHa`, which
the formula never reads. `#nutrientCalibrationHooks` :155-185 tags the response provisional.

**Fix.** Add an optional realized-uptake term (prefer persisted `soilNutrientUptakeKgHa.nitrogenKgHa`) and
clamp; keep the current surface as the fallback for legacy state.

---

## F11 · S4 · `cropQualityRefusal` assumes 11% protein when absent

**Symptom.** A `malting`-grade lot with no protein evidence passes the refusal matrix.

**Evidence.** `crop-quality.ts#cropQualityRefusal` :2388 `proteinPct: refusalShare(input.proteinPct ?? 11)`.

**Fix.** Treat missing protein as a soft refusal (`zeroPayable:false`, reason `protein spec missing`) instead of
defaulting into the band.

---

## F12 · S4 · `sell_spot` silently ignores `priceCentsPerBu`

**Symptom.** Inconsistent caller-price policy: `priceCents` is rejected with `CALLER_PRICING_IGNORED`,
`priceCentsPerBu` is dropped without an echo.

**Evidence.** `markets-tool-sell-spot.ts#attemptedSpotPriceArgs` :102-107 filters
`markets.ts#IGNORED_SALE_PRICE_ARGS` :221-236, which lacks `priceCentsPerBu`.

Fixed-seed probe (evening): `{priceCents}` → `INVALID_SALE / CALLER_PRICING_IGNORED`;
`{priceCentsPerBu}` → reached the handler (`no inventory lot for barley`).

**Fix.** Add `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu` to the rejected/echoed set for
`sell_spot` (or echo them in `ignoredArgs` like `settle_elevator` does).

---

## F13 · S4 · `get_quality_schedule.defaultDiscountRate` reports the wrong default

**Symptom.** The field named `defaultDiscountRate` reports 0 (the `US No. 1` rate) while the actual fallback for
an unknown grade is 5%.

**Evidence.** `tools/registry/quotes.ts:392` calls `canonicalGradeDiscountRate('US No. 1')`;
`grade-discounts.ts#DEFAULT_GRADE_DISCOUNT` is 0.05 and `elevator.ts#canonicalGradeDiscountRate` falls back to it.

**Fix.** Publish `DEFAULT_GRADE_DISCOUNT` (imported from `grade-discounts.ts`) and keep the `US No. 1` rate in
its own field if wanted.

---

## F14 · Info · A full 365-day fixed-seed run is not a lightweight probe here

**Observation.** `farmbench run --driver scripted_farm_year --seed 1 --years 1` produced no output after 600 s
(stderr only `run started`) and was terminated. `lat.md/validity.md#Calibration and performance` documents a
1 m-grid Night tick on the order of two seconds versus a 50 ms nominal budget.

**Impact.** Season-level cash/NAV claims for this audit rest on the static accounting trace (stage 8), not on a
completed run. Suggest a reduced-grid or short-horizon audit fixture for future sales-readiness probes.
