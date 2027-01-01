# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/crops-18-corn-soybean-rotation-seam.md`. Evidence class:
`source-verified` unless marked otherwise. No runtime probe was performed.

Severity scale: Critical / High / Medium / Low.

## Ranked findings

| Id | Severity | Finding | Exact fix | Proposed regression scenarios |
|---|---|---|---|---|
| F-01 | **High** | The continuous-corn 5/10/15% yield ceiling is **bypassed on zoned fields**, which is the only mode in the single realism build. `settleZonedHarvest` calls `zoneHarvestYieldPerAcre(stand, …)` without a rotation context; the scheduler routes every zoned harvest to `applyZoneDECommit`; every opening field has 2 zones (`buildOpeningStripZonesForField`). The documented ladder therefore cannot fire in a canonical 365-day run. (`crop-zone-commit.ts` L841-854; `crop-zones.ts#zoneHarvestYieldPerAcre` L1270-1301; `scheduler/index.ts` L2660-2691; `scenario.ts` L725-741.) | Add a rotation context to `zoneHarvestYieldPerAcre` / `settleZonedHarvest`: pass the zone's pre-harvest history (`zone.priorCropHistory ?? field.fieldHistory`) + `cropId` into `continuousCornFactorForHistory` (import from `yield.ts`) and multiply the settled yield. Mirror in the zoned harvest observation projection. | Positive: zoned field with prior corn zone history → 2nd corn settled yield ×0.95, 3rd ×0.90, 4th+ ×0.85; a soybean year between resets to ×1. Negative: first corn or corn-after-soybean returns ×1; whole-field `harvestedYield` unchanged. |
| F-02 | **High** | The strict rotation refusal (`ROTATION_REJECTED`) is unreachable through the public dispatcher. `createPlantingWorkOrder` reads `strictPolicyFromInput(input, 'rotationPolicy')` (`registry-work-order-planting.ts` L1564), but `plant_field`'s closed schema is built from `fallbackArgKeysFor('plant_field')`, which contains no `rotationPolicy`/`strictPolicy` key (`input-schema-fallbacks.ts` L1584; `schema-extras.ts` L17). Ajv rejects the argument before the handler runs. The zoned planting path also never evaluates the strict policy. | Add `rotationPolicy` / `rotation_policy` (enum `advisory|strict`) and `strictPolicy` to `field-work.ts`'s `plant_field` extras (or `TOOL_ARG_KEYS_BY_NAME['plant_field']`), and evaluate the strict gate in `createZonedPlantingWorkOrder` too. | Positive: `plant_field` with `rotationPolicy:'strict'` on a corn-after-corn field returns `ROTATION_REJECTED` with `waitUntilYearIndex`/`alternativeCropId`, state unchanged. Negative: `rotationPolicy:'advisory'` admits the order; a first corn on new ground is accepted under strict. |
| F-03 | **Medium** | The soybean legume N credit is minted and decoupled from the settled N balance. `settleCropNutrientsAtHarvest` computes fixation only for `alfalfa` (`crop-nutrients.ts` L343-345); soybean's flat 40 lb/ac (≈44.83 kg/ha) is added in the harvest handlers (`crop-completion-harvest.ts` L918-940; `crop-zone-commit.ts` L866-870). In-season fixation already cuts soybean soil demand 60% (`cropNitrogenFixationFraction` L521-552), so the pool does not reconcile (soybean exports ≈30 lb/ac at 60 bu/ac and receives 40 lb/ac). | Make `settleCropNutrientsAtHarvest` the single N authority: compute the credit from `cropNitrogenFixationFraction`, track a fixed-N amount, and return only the fixed surplus not exported; remove the separate flat `legumeCreditKgHa` add from both harvest handlers. | Positive: soybean harvest raises soil N by only the unexported fixed share and never by a constant; a high-soil-N field gets a suppressed credit (fixation factor < 0.6). Negative: corn harvest still debits N/P/K and a consecutive soybean adds no credit. |
| F-04 | **Medium** | On the default zoned path the nutrient hand-off is unobservable: `settleZonedHarvest` writes `field.zoneSoils[zoneId]`, but `get_nutrient_status` reads only `field.soil` (`observability.ts` L2726-2805), `get_zone_detail` returns no soil pools despite its description (`observability.ts` L1268-1505), and `get_field_status` zone rows omit soil (`observability.ts` L563-576). Zoned harvest lots also omit `nitrogenCreditKgHa` (only whole-field sets it at `crop-completion-harvest.ts` L1632). | Add optional `zoneId` to `get_nutrient_status` (resolve `field.zoneSoils?.[zoneId] ?? field.soil`), expose `zoneSoils` soil pools in `get_zone_detail`, and include `nitrogenCreditKgHa`/`nitrogenCreditSource` in the zoned settlement/lot report. | Positive: after a zoned soybean harvest, `get_nutrient_status {fieldId, zoneId}` reports the updated N; the zoned harvest lot reports the credit. Negative: a zone with no `zoneSoils` entry falls back to `field.soil` without error. |
| F-05 | **Medium** | The zoned planting path publishes no rotation telemetry: `collectPlantingWarnings` (which builds `rotationInterval` and rotation warnings) is called only in the whole-field path (`registry-work-order-planting.ts` L1549); `createZonedPlantingWorkOrder` omits it (L1861-2340). The default mode gives the agent no `yearsSince`/`violated` signal or rotation warning at planting. | Call `collectPlantingWarnings` in `createZonedPlantingWorkOrder` and include `rotationInterval` + warnings in the zoned result payload. | Positive: zoned corn-after-corn planting returns `rotationInterval.violated = true` and a `rotation_interval_short` warning. Negative: first planting on an empty history returns `yearsSince: null`, `violated: false`, no warning. |
| F-06 | **Low** | `withPlantingHistoryQuality` (and the `initialQuality` field it writes) has no production caller; only tests call it. The docs' "planting seeds history" behavior is not live for any real planting path. | Either wire `withPlantingHistoryQuality` into `applyPlantCompletion` (or the work-order settle path) at the correct point, or mark it advisory in `field-history.ts` and `lat.md/land-water.md` and delete the dead `initialQuality` seam. | Positive: after a real plant completion, `fieldHistory` has a planting row without `yieldPerAcre` and `initialQuality` reflects rotation. Negative: re-planting the same crop-year does not add a second row. |
| F-07 | **Low** | Same-year cover-crop history is clobbered on the whole-field path: `withFieldHistory` keys on `yearIndex` alone, so a `cover_mix` row written at termination (`crop-operations.ts` L1549) is overwritten by the cash-crop row at harvest (`withHarvestHistoryOncePerCropYear` → `withFieldHistory`). The zoned path (`appendZoneHistory`) keeps both rows, so the modes disagree. | Decide the documented double-crop rule and make both paths match: e.g. retain both rows keyed by `(cropId, yearIndex)` for the zone series and let the field merge keep the latest-per-year with a documented note; do not silently drop the cover-crop row. | Positive: cover termination + cash-crop harvest in the same year yields both rows on both modes; the predecessor credit is preserved or explicitly documented. Negative: a second harvest of the same crop-year still replaces, not duplicates, its row. |
| F-08 | **Low** | The farm observation's `rotation` block advertises `enablingTool: 'check_rotation'`, but `check_rotation` is a livestock paddock-rest tool (`tools/registry/housing.ts` L1155), not a crop-rotation read. | Point the crop rotation view at `get_field_status` (or add a dedicated crop-rotation read tool) and validate the reference via `validateRegisteredToolReference`. | Positive: observation `rotation.enablingTool` resolves to a crop-rotation reader. Negative: the paddock rotation tool is unchanged for paddocks. |
| F-09 | **Low** | `appendZoneHistory` appends without a `(cropId, yearIndex)` dedupe (`crop-zones.ts` L1631-1648). Repeat-cut zoned harvests (e.g. ornamental flowers) append a duplicate pair, which `assertHistoryAndGradedLots` rejects because zone series must have unique `cropId:yearIndex`. | Route zoned harvest history through a once-per-crop-year guard (e.g. replace the existing zone row for `(cropId, yearIndex)` or use `withFieldAndZoneHistoryOncePerCropYear`), matching the whole-field guard. | Positive: two flower cuts in one year leave one zone history row and the invariant passes. Negative: two distinct crops in the same year still produce two ordered rows. |
| F-10 | **Low** | No committed end-to-end test drives two full corn→soybean cycles through the scheduler; existing tests construct mature stands and call completion helpers directly (and use whole-field harvest orders on zoned state, masking F-01). | Add an integration test that walks two cycles on the canonical opening (zones present), asserting history rows, continuous-corn factors, legume credits and invariants at each hand-off. | Positive: two cycles complete with the 5/10/15 ceiling and the 40 lb/ac hand-off on the zoned path. Negative: a missing history row fails non-destructively and leaves state unchanged. |

## Notes

- No source, test, catalog, config or `lat.md/` file was modified during this
  audit.
- Prompt note "rotation establishment quality has no production caller" is
  **outdated** for `plantingRotationQuality` (it has production callers at
  `registry-work-order-planting.ts` L1598 and L2173); it remains true for
  `withPlantingHistoryQuality` (F-06).
- The prompt note "flat 40 lb/ac legume credit is decoupled from the settled N
  balance" is confirmed (F-03).
- The prompt note "same-year cover-crop row is replaced by the cash crop in field
  history" is confirmed for the whole-field path (F-07).
- Runtime behavior (fixed-seed dispatcher run, 365-day terminal state, NAV
  scoring) was **not re-probed**; all economic statements are source-derived.


# Implementation status (2027-01-01)

All findings below were re-checked against the current tree and fixed. The
original audit evidence above is preserved.

## F-01 (High) — zoned continuous-corn yield ceiling

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/engine/crop-zones.ts#harvestZone` — passes the zone's own
    pre-harvest history (`zone.priorCropHistory ?? input.fieldHistory`) into
    `zoneHarvestYieldPerAcre`.
  - `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` — passes
    `zone.priorCropHistory ?? field.fieldHistory` with `cropId` to
    `zoneHarvestYieldPerAcre` (and the flower preview uses the same history).
  - `src/farmbench/engine/observe-views.ts#harvestExplainView` — publishes a
    `continuous-corn` limiter built from
    `yield.ts#continuousCornFactorForHistory`.
  - `src/farmbench/engine/crop-zones.ts#zoneHarvestYieldPerAcre` already
    accepted `fieldHistory`/`cropId` and applies
    `continuousCornFactorForHistory` (verified in current source).
- **Tests / evidence:**
  - `tests/unit/entity-readiness/crops-corn-soybean-rotation-seam.test.ts`
    ("F-01 zoned continuous-corn ceiling" and the two-cycle test) — zoned
    yields settle at ×0.95 / ×0.90 / ×0.85 for 2/3/4 consecutive corn years and
    reset after soybean; the end-to-end zoned harvest sees ×0.95 on year 1.
  - `tests/unit/entity-readiness/crops-corn-soybean-rotation-seam.test.ts`
    "F-01/F-03/F-10 two corn→soybean cycles on the canonical opening" (zones
    present) asserts the factor from the zone's persisted history each cycle.
- **Intentional behavior change:** the zoned harvest yield now prices the
  documented ladder that was previously applied only on legacy zone-less
  fields. Whole-field `harvestedYield` behavior is unchanged.

## F-02 (High) — strict rotation refusal reachable via `plant_field`

- **Status:** Implemented and verified (schema and both planting paths).
- **Files / symbols:**
  - `src/farmbench/tools/registry/field-work.ts` — `plant_field` schema already
    admits `rotationPolicy` / `rotation_policy` (`advisory|strict`) and the
    `strictPolicy` / `strict_policy` / `strict` aliases.
  - `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`
    and `#createZonedPlantingWorkOrder` — both read
    `strictPolicyFromInput(input, 'rotationPolicy')` and return
    `ROTATION_REJECTED` with `waitUntilYearIndex` / `alternativeCropId` before
    any mutation.
- **Tests / evidence:**
  - `tests/unit/agent-readiness-v6-rotation-planner-farmer.test.ts`
    ("R-01 strict rotation gate is reachable from plant_field", 17 pass).
  - `tests/unit/entity-readiness/crops-corn-soybean-rotation-seam.test.ts`
    ("F-05 zoned planting publishes rotation telemetry and F-02 refuses
    strict") — a zoned `plant_field` with `rotationPolicy: 'strict'` on
    continuous corn returns `ROTATION_REJECTED`.
- **Intentional behavior change:** none beyond making the documented refusal
  reachable on the default zoned path.

## F-03 (Medium) — minted legume N credit replaced by tracked fixation

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` — returns
    the tick's `fixedNitrogenKgHa` alongside `soilUptakeKgHa`.
  - `src/farmbench/engine/phenology.ts#CropStand` — new optional cumulative
    `fixedNitrogenKgHa` field.
  - `src/farmbench/engine/crop-completion.ts#advanceFieldCrop` — accumulates
    `fixedNitrogenKgHa` each tick.
  - `src/farmbench/engine/agronomy.ts` — forwards whole-field and per-zone
    fixed N (and accumulates per-zone soil uptake / fixed N into the zone
    stand telemetry so zoned settlement has a real season balance).
  - `src/farmbench/engine/crop-nutrients.ts#settleCropNutrientsAtHarvest` —
    now the single N authority: fixed N covers export first, the unexported
    fixed surplus is credited half nitrate / half ammonium, and
    `fixedNitrogenCreditKgHa` is returned on the settlement.
  - `src/farmbench/engine/crop-completion-harvest.ts` and
    `src/farmbench/engine/crop-zone-commit.ts` — removed the flat 40 lb/ac
    `legumeCreditKgHa` add; both read `fixedNitrogenCreditKgHa` from the
    settlement.
- **Tests / evidence:**
  - `tests/unit/engine/crop-nutrients.test.ts` (9 pass).
  - `tests/unit/entity-readiness/crops-soybean.test.ts` (14 pass; updated
    SB-01 to the conservation contract: no tracked fixation → no credit;
    `fixedNitrogenKgHa: 200` → credit `200 - removal`).
  - `tests/unit/entity-readiness/crops-corn-soybean-rotation-seam.test.ts`
    cycle test — a zoned soybean harvest raises zone soil N by the fixed
    surplus and stamps `nitrogenCreditKgHa` / `nitrogenCreditSource`.
  - `tests/unit/entity-readiness/crops-alfalfa.test.ts` (34 pass; alfalfa
    direct-call default preserves zero soil-N export).
- **Intentional behavior change:** the credit is no longer a constant 40 lb/ac
  and no longer suppressed by a consecutive-soybean predecessor check; it is
  the tracked biological fixation minus export. A soybean stand that never
  tracked fixation banks no credit. The soil pool now reconciles
  (`soil uptake + fixed N = export + returned`).

## F-04 (Medium) — zoned nutrient hand-off observability

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/tools/registry/observability.ts#getNutrientStatus` —
    accepts optional `zoneId` / `zone_id`, resolves
    `field.zoneSoils[zoneId] ?? field.soil`, reads the zone's stand, returns
    `UNKNOWN_ID` for an unknown zone, and declares a schema admitting the
    zone keys.
  - `src/farmbench/engine/crop-zones.ts#ZoneHarvestInput` / `harvestZone` and
    `src/farmbench/engine/crop-zone-commit.ts` — the zoned harvest lot report
    now includes `nitrogenCreditKgHa` / `nitrogenCreditSource`.
  - `get_zone_detail` and `get_field_status` already expose per-zone soil
    pools under the soil-test verification gate (verified in current source).
- **Tests / evidence:**
  - `tests/unit/entity-readiness/crops-corn-soybean-rotation-seam.test.ts`
    "F-04 zoned nutrient observability" — `get_nutrient_status {fieldId,
    zoneId}` returns the zone pool (321 kg/ha), unknown zone → `UNKNOWN_ID`,
    missing `zoneSoils` falls back to `field.soil`.
  - The cycle test asserts the zoned soybean lot's `nitrogenCreditKgHa`.

## F-05 (Medium) — zoned planting rotation telemetry

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder`
    — calls `collectPlantingWarnings` and returns `rotationInterval`
    (`cropId`, `intervalYears`, `yearsSince`, `inoculum`, `violated`) plus the
    shared rotation/agronomy warnings on the zoned result.
- **Tests / evidence:** the seam test asserts a zoned `plant_field` on
  continuous corn returns `rotationInterval.violated = true` and a
  `rotation_interval_short:corn:...` warning.

## F-06 (Low) — orphan `withPlantingHistoryQuality`

- **Status:** Implemented and verified (advisory route chosen; no production
  wiring).
- **Files / symbols changed:**
  - `src/farmbench/engine/field-history.ts#withPlantingHistoryQuality` — explicit
    ADVISORY doc comment: no production caller; the live establishment factor
    is `plantingRotationQuality`, applied at plant-order time on both paths.
  - `lat.md/land-water.md#Crop history and rotation` — documents that planting
    does not write a history row (only the marked-crop carry-over writer does)
    and that `withPlantingHistoryQuality` is advisory.
- **Tests / evidence:** `tests/unit/w2-soil-timing.test.ts` (9 pass) and
  `tests/helper-wiring.test.ts` helper-level assertions remain green; coverage
  re-run.

## F-07 (Low) — same-year double-crop history

- **Status:** Implemented and verified.
- **Files / symbols changed:**
  - `src/farmbench/engine/field-history.ts#mergePriorCropHistoriesToField` —
    the field store is now authoritative for a year it already carries, so a
    stale zone cover row can no longer roll the merged field history back.
    `applySpilloverProducer` → `writeZones` was the path that reverted a
    zoned harvest's `fieldHistory` to the earlier cover row.
  - `lat.md/land-water.md#Crop history and rotation` — documents the rule:
    field history keeps one row per crop year (latest wins), the per-zone
    series keeps both `(cropId, yearIndex)` rows, and the field merge resolves
    the latest for its year.
- **Tests / evidence:** the seam test "F-07 double-crop field history rule"
  checks that after a cover + corn same-year zoned harvest the field history
  has one corn row for that year while the zone series keeps both rows.

## F-08 (Low) — crop rotation enabling tool

- **Status:** Implemented and verified (verified in current source; fixed
  before this pass).
- **Evidence:** `src/farmbench/engine/observe.ts` publishes
  `rotation.enablingTool = 'get_field_status'`;
  `tests/unit/agent-readiness-v6-rotation-planner-farmer.test.ts` R-07 and
  `tests/unit/v6-observation-schema.test.ts` assert it is not `check_rotation`.

## F-09 (Low) — `appendZoneHistory` repeat-cut dedupe

- **Status:** Implemented and verified (verified in current source; fixed
  before this pass).
- **Evidence:** `src/farmbench/engine/crop-zones.ts#appendZoneHistory` dedupes
  on `(cropId, yearIndex)` via `hasHistoryRecordForCropYear`;
  `tests/unit/agent-readiness-v6-rotation-planner-farmer.test.ts` R-06 asserts
  a second cut adds no rotation row.

## F-10 (Low) — end-to-end corn→soybean integration test

- **Status:** Implemented and verified.
- **Files:** `tests/unit/entity-readiness/crops-corn-soybean-rotation-seam.test.ts`
  — runs corn → corn → soybean → corn → soybean on the canonical opening (two
  zones) through the zoned harvest commit, asserting history rows, the
  continuous-corn factor, the legume credit, the zoned soil-N hand-off and
  `assertHistoryAndGradedLots` at every step.
- **Note on golden/reference artifacts:** the conservation-based legume credit
  changes soil-N trajectories for runs that harvest soybean, so any
  golden/reference snapshot that encodes post-soybean soil N or downstream
  yields is now stale. Per the task constraints these were **not**
  regenerated; document the comparability impact when regenerating
  (`bun run golden:update` / `bun run reference:year`).
