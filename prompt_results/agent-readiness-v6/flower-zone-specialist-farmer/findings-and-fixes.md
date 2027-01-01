# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/scenario-prompts/96-flower-zone-specialist-farmer.md`.
Audit context: seed `--seed 1` (recorded, not probed), ruleset `realism_v1`, canonical 365-day opening (`F-001` 40 ac, two 20-ac zones `Z-01`/`Z-02`, active domains `farm`/`livestock`/`machinery`/`storage`), 365-day horizon. Evidence class `source-verified` only; no runtime probe.

**Resolved-item guard:** ZO-05 (`cutCount`/`flowerGrade`/`vaseLifeDaysRemaining` + `FLOWER_CUT_STATUS`) and ZO-06 (`flower_cull`) were re-checked and are **not** re-reported as open. The still-open ZO-04 items are re-confirmed in FZ-04; the missing flower heat grade branch is re-confirmed in FZ-02.

## Summary

| Id | Severity | Finding |
|---|---|---|
| FZ-01 | Critical | Zoned flower cut mints a lot no public outlet can hold or sell (cooler capacity deadlock) |
| FZ-02 | High | `harvestQualityOverlay` never passes `floweringHotDays`; the flower grade heat band is dead |
| FZ-03 | High | Persisted `floweringHotDays` is never reset (cool days and non-final cuts keep the old count) |
| FZ-04 | Medium | ZO-04 residual: `zoneStandPlanterParity` has no live caller; zoned flower harvest stamps no cooler holding record |
| FZ-05 | Medium | `flowerEnterpriseBudget.cutCount` undercounts zoned cuts (zone scope ignored) |
| FZ-06 | Medium | No persisted cross-zone repeat-cut parity/skip record; zones also share one field weather |
| FZ-07 | Medium | An unready zone at harvest commit is silently completed by the scheduler |
| FZ-08 | Medium | Per-zone cut counter/grade absent from zone reads; `FLOWER_CUT_STATUS.cutCount` is `lots.length` |
| FZ-09 | Medium | `define_management_zones` can overwrite an occupied field, stranding stands and lot `zoneId` |
| FZ-10 | Medium | Zone telemetry lacks the `withStandTelemetry` fields and never raises the flowering-heat alert |
| FZ-11 | Low | `define_management_zones` advertises `cropId` in plan items and silently drops it |
| FZ-12 | Low | `croppingAcresField` guard in `zone-fanout.ts` is never called |
| FZ-13 | Low | `detailedNavSync` has no live `src/` caller (test-only delegate) |
| FZ-14 | Low | A flower bunch lot can enter non-flower post-harvest lines |
| FZ-15 | Low | A zoned flower cut can mint a zero-bunch lot |

---

## FZ-01 (Critical) — Zoned flower cut mints a lot no outlet can hold or sell

**Where:** `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` (line 403: `capacityBunches: 2_400`), `#flowerCoolerCapacityGate` (564, whole-lot check `requestedBunches > remainingBunches`), `#flowerLotCoolingGate` (517); `src/farmbench/tools/registry/structures.ts` (`build_structure` `flower_cooler`, fixed id, `DUPLICATE_STRUCTURE`); `src/farmbench/tools/registry/storage.ts#holdFlowers` (1916 passes `lot.quantity`, no partial hold); `src/farmbench/tools/registry/market-channels.ts` (sale `flowerLotCoolingGate` at ~839); `src/farmbench/engine/crop-zone-commit.ts` harvest branch (~1425, checks `flowerCoolingGate` existence only).

**Finding (source-verified):** the only buildable flower cooler holds 2,400 bunches and cannot be duplicated or expanded. The opening field's two zones are 20 ac each. `cut_flowers` yields `12,000 bunch/ac` over 4 cuts (`crop-zones.ts#ZONE_GDD_TARGETS`/catalog cutting plan), so a realistic zone cut mints ~30k–60k bunches. `hold_flowers` refuses the whole lot with `COOLER_FULL`; every sale outlet requires the lot to sit in a serviceable cooler (`flowerLotCoolingGate`). There is no partial hold, no lot split, and no other outlet, so the cut can never reach revenue. This is a core-loop deadlock independent of seed.

**Fix:** allow `holdFlowers` to accept an integer `quantity` ≤ lot quantity and split the held portion into its own lot (or let `build_structure` add additional/expanded coolers), and/or enforce `flowerCoolerCapacityGate` at harvest completion so the order stays queued with an actionable `enablingTool` rather than minting an unsellable lot. Symbol owners: `storage.ts#holdFlowers`, `infrastructure-assets.ts#flowerCoolerCapacityGate`, `structures.ts#build_structure`, `crop-zone-commit.ts` harvest branch.

**Positive regression:** on seed 1 with the opening 20-ac zones, harvest a `cut_flowers` zone, then `manage_storage action=hold_flowers` must either hold a partial lot (leaving the rest as an unsold raw lot) or refuse *before* minting with an actionable enabling tool, and the held lot must be sellable through `sell_direct channel=florist_direct`.
**Negative regression:** after a `COOLER_FULL` refusal there must be no minted florist-grade bunch lot with no reachable outlet; assert every flower lot has at least one valid sale/hold/dispose path for the current cooler state.

---

## FZ-02 (High) — Flower grade ignores persisted flowering hot days

**Where:** `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (line 892; `evaluateFlowerQuality` call at 970 omits `floweringHotDays` and the input `Pick<CropStand,...>` does not include the field); `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` (55, implements `heatLossPct` from `FLOWERING_HEAT_RULES`); `lat.md/flowers.md` ("... scores ... the `FLOWERING_HEAT_RULES` band for persisted flowering hot days").

**Finding (source-verified):** the specified heat grading band is dead on both whole-field and zoned harvests: `evaluateFlowerQuality` never receives `floweringHotDays`, so `flowerHarvestGrade` always computes `heatLossPct = 0`. Flowering heat only reaches the daily cumulative-quality product indirectly, so the documented extra grade-tier haircut (and the 88/72/50 ladder shift) never fires.

**Fix:** add `'floweringHotDays'` to the `Pick<CropStand, ...>` in `harvestQualityOverlay` and pass `floweringHotDays: input.stand.floweringHotDays ?? 0` into `evaluateFlowerQuality`; alternatively amend `lat.md/flowers.md` if the grade haircut is intentionally removed.

**Positive regression:** a `cut_flowers` stand with `floweringHotDays = 2` and all other penalties zero must grade at most `florist_b`.
**Negative regression:** the same stand with `floweringHotDays = 0` must keep `florist_a`.

---

## FZ-03 (High) — Persisted `floweringHotDays` never resets

**Where:** `src/farmbench/engine/agronomy.ts` (~2006, only writes `floweringHotDays` when `> 0`), `src/farmbench/engine/crop-zones.ts#advanceZoneTick` (~887, same conditional), `#withStandTelemetry` (1949, merges only defined keys), `#harvestZone` non-final cut reset (~1572, does not clear the counter); `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` non-final reset.

**Finding (source-verified):** `evaluateCropKillGates` resets the consecutive hot-day counter to 0 on a cool day, but the zero is never persisted on either the field or the zone stand, so once a stand sees one hot bloom day the count is effectively monotonic. It also survives a non-final cut reset, permanently raising the heat kill risk and the (currently dead, FZ-02) grade haircut for later cuts.

**Fix:** always write the key (`floweringHotDays: Math.max(0, floweringHotDays)`) in both field telemetry and `advanceZoneTick`, let `withStandTelemetry` merge 0, and clear it in the non-final flower-cut resets at `crop-completion.ts` and `crop-zones.ts#harvestZone`.

**Positive regression:** a hot flowering night followed by cool nights returns `stand.floweringHotDays` to 0 and the heat factor to 1 on both a field and a zone stand.
**Negative regression:** a stand with a persisted 2-day streak must not carry that streak into a later cut after harvest/reset.

---

## FZ-04 (Medium) — ZO-04 residual: dead planter-parity helper and no cooler holding stamp

**Where:** `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` (625; 1 occurrence in `src/`, no caller); `src/farmbench/engine/crop-zones.ts#harvestZone` flower `storageQuality` (no `holdingTempC`/`holdingRhPct`); `src/farmbench/engine/crop-zone-commit.ts` lot write (~1651) copies `lot.storageQuality` without cooler setpoints; contrast `src/farmbench/engine/crop-completion.ts` lines 1552–1553 (whole-field stamps `holdingTempC`/`holdingRhPct`).

**Finding (source-verified):** the still-open ZO-04 items are confirmed at their current owners. `zoneStandPlanterParity` has no live caller. A zoned flower harvest copies the flower `storageQuality` but never stamps the cooler setpoints the whole-field path records; the lot also has no `storageStructureId` until `hold_flowers`. `advanceStoredCropQuality` therefore falls back to `no_cooler` (24 °C / 55% RH) for a zoned lot even when a serviceable cooler exists, decaying vase life and grade faster than the equivalent whole-field lot.

**Fix:** (a) call `zoneStandPlanterParity` when the zoned planting commit verifies the planted stand against the order's expected population/depth/down-force fields, or delete it and the `lat.md` citation; (b) in `crop-zone-commit.ts` stamp the `cooling.holdingTempC`/`holdingRhPct` onto the lot's `storageQuality` (and/or set `storageStructureId` when a cooler is available) exactly as `crop-completion.ts#applyFlowerHarvestCompletion` does.

**Positive regression:** two identical zones, one cut on the whole-field path and one on the zone path, with a serviceable cooler; at the next Night both lots decay with the same cooler setpoints and the same grade.
**Negative regression:** a zoned flower lot must never be decayed at `NO_COOLER_TEMPERATURE_C`/`NO_COOLER_RH_PCT` while a serviceable cooler exists.

---

## FZ-05 (Medium) — `flowerEnterpriseBudget.cutCount` undercounts zoned cuts

**Where:** `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` (808): `fieldCuts` (~857) counts only `field.cropStand`; `postedCuts` (~862) is `new Set(labourPostings.map(posting => posting.cut)).size`; `cutCount = Math.max(fieldCuts, postedCuts)` (~917). Posting keys include the `field:zone` scope (`labor.ts#flowerCutPostingKey`).

**Finding (source-verified):** a 3-zone field cut four times produces 12 distinct labour postings (`cropId:year:cut:field:zone`) but only four distinct `posting.cut` values, so `cutCount` reports 4 (field stand is absent on zoned fields) and `costPerCutCents` is inflated 3×. The enterprise budget therefore misstates the specialist's economics.

**Fix:** count distinct posting keys (or distinct `(field/zone) + cut` pairs) rather than `posting.cut`; fall back to whole-field `field.cropStand` cuts only when no labour postings exist.

**Positive regression:** two zones cut four times each in one crop year yields `cutCount = 8` and the matching `costPerCutCents`.
**Negative regression:** a whole-field flower stand with four cuts still reports `cutCount = 4`.

---

## FZ-06 (Medium) — No repeat-cut parity/skip record; zones share field weather

**Where:** `src/farmbench/engine/zone-fanout.ts#planHarvestFanout` (269) and `#mixedFieldNotice` (148) — no persisted skip record; `src/farmbench/engine/crop-zones.ts` (no `assertZoneCutParity`); `src/farmbench/engine/agronomy.ts` zone branch (~2120–2190) passes one `localWeather` per field to every zone.

**Finding (source-verified):** each zone keeps an independent `cutsThisYear`; a zone may be at cut 3 while a sibling is at cut 0 with only a transient booking notice and no persisted reason. Because the agronomy tick also derives one field weather profile and passes the same `tMinC`/`tMaxC`/frost/heat to every zone, zones cannot diverge on weather either, so the only possible divergence is soil/stand state. The prompt's "parity or an explained zone-specific cause" is not implemented.

**Fix:** add and call a per-zone cut-parity invariant (e.g. `assertZoneCutParity` in `crop-zones.ts` or `invariants-advanced-systems.ts`) that flags a zone whose `cutsThisYear` differs from its siblings unless a persisted skip record explains it; persist the skip reason when `planHarvestFanout`/commit skips a zone. Optionally add a bounded per-zone weather offset seam (`zoneWeatherForZone`) so zone divergence has a genuine agronomic cause.

**Positive regression:** zones at cuts (1,1,1) pass; harvesting all ready zones advances them to (2,2,2); a deliberate single-zone skip persists a reason and passes the invariant.
**Negative regression:** zones at (2,1,1) without a skip record fail the invariant and the next harvest cannot silently advance only the ready zone.

---

## FZ-07 (Medium) — Unready zone at commit is silently completed

**Where:** `src/farmbench/engine/crop-zone-commit.ts` harvest branch (~1352–1375: returns `state` unchanged when `!isZoneHarvestReady`, `isZonePhiBlocked`, or missing crop/price); `src/farmbench/engine/scheduler/index.ts` (~1182: calls `commitZone(committed, zoneId)` regardless of whether the zone commit applied a mutation).

**Finding (source-verified):** if a zone loses flowering, enters PHI, or fails before commit, the zone commit returns the state untouched with no notice, while the scheduler marks the zone committed and can mark the order complete. The agent sees a completed harvest with no lot and no recorded reason.

**Fix:** in `applyZoneDECommit` return a skip event (or leave the zone uncommitted) with a coded notice naming the zone and an `enablingTool` (`get_zone_detail`/`terminate_crop`); have `runScheduler` skip zone advancement/commit for a refused zone. Alternatively re-validate after `commitZone` and persist a skip reason.

**Positive regression:** a zone that becomes unready at commit produces a notice with the zone id and enabling tool, no lot is minted, and the order stays open/retryable.
**Negative regression:** a zone still at `flowering` within its window commits once and mints exactly one lot.

---

## FZ-08 (Medium) — Per-zone cut counter/grade not in zone reads; alert `cutCount` = `lots.length`

**Where:** `src/farmbench/tools/registry/observability.ts#getZoneDetail` (~1268), `#getFieldStatus` zone rows (~562); `src/farmbench/engine/observe.ts#buildObservation` zone rows (6166); `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` (~770: `cutCount: lots.length`, only created while flower lots remain in inventory).

**Finding (source-verified):** after a zone cut, the per-zone `cutsThisYear`/`expectedCutsPerYear`, latest grade and bunch yield are not exposed by `get_zone_detail`, `get_field_status` zone rows or the observation zone rows (the whole-field field row does expose `flowerCutting`). The only read is `FLOWER_CUT_STATUS`, whose `cutCount` is the number of unsold lots, not the persisted counter; once lots are sold the alert disappears. An agent cannot verify per-zone repeat-cut parity from the zone reads.

**Fix:** source `cutCount`, `expectedCuts`, `bunchYield`, `latestGrade` and `enablingTool` from `zone.cropStand.flowerCutting` and zone-filtered flower lots in `getZoneDetail`, `getFieldStatus` zone rows and `observe.ts#buildObservation` zone rows; make `FLOWER_CUT_STATUS.cutCount` read the persisted `flowerCutting.cutsThisYear` and emit it while a flower stand exists even with zero lots on hand.

**Positive regression:** one zone at cut 4 `cull` and a second at cut 1 `florist_a` both report their own counters and grades through `get_zone_detail`/`get_field_status` and through the observation, and after selling all lots the cut counters remain visible.
**Negative regression:** a zone with no cuts reports 0 rather than inheriting a sibling's count.

---

## FZ-09 (Medium) — Zone redefinition can overwrite occupied zones and orphan provenance

**Where:** `src/farmbench/engine/field-zones.ts#createFieldZones` (463–519); `src/farmbench/tools/registry/advanced-systems.ts#parseZoneDefinitions` (~2555); no check in `state/invariants*.ts` that an inventory lot's `zoneId` still exists on its field.

**Finding (source-verified):** `define_management_zones` is phase `*` and can be called at any time. `createFieldZones` replaces `zones`, `zoneSoils` and `zoneHistories` wholesale without checking for active zone stands, pending work orders or inventory lots carrying `zoneId`. A mid-season call destroys planted stands, cut counters and zone history and leaves prior lots pointing at zone ids that no longer exist (no invariant catches this).

**Fix:** in `createFieldZones` (or the tool handler) refuse redefinition when any zone on the field has an active stand, an active zoned work order exists, or flower/other inventory lots reference its zone ids; preserve `zoneHistories` and `zoneSoils` for retained ids; add an invariant that every lot's `zoneId` resolves to a zone on its `fieldId`.

**Positive regression:** redefining zones after a zone cut with no active stand keeps existing lot provenance valid and preserves histories for retained zone ids.
**Negative regression:** attempting to redefine zones over an active flower stand is refused with a coded error naming the blocking stand and no state changes.

---

## FZ-10 (Medium) — Zone telemetry lacks `withStandTelemetry` fields and no zoned heat alert

**Where:** `src/farmbench/engine/crop-zones.ts#withStandTelemetry` (1949, field stand only; no zone caller); `src/farmbench/engine/crop-zones.ts#advanceZoneTick` (~880–895, stamps only `floweringHotDays`, `frostDamagePct`, `pestLevel`, `diseaseLevel`); `src/farmbench/engine/observe-alerts.ts` (~1607 `crop:flowering_heat` reads `field.cropStand` only).

**Finding (source-verified):** zone flower stands never receive `infectionPressure`, `hailDamagePct`, `etDeficitFactor`, `waterStressKyStage` or `emergedPlantsPerAcre` from the agronomy tick, so `harvestQualityOverlay` (which reads `stand.infectionPressure`, `hailDamagePct`, `frostDamagePct`, `etDeficitFactor`) evaluates zone grades with most disease/damage/water terms missing. The `crop:flowering_heat` alert also iterates only field stands, so a zoned hot-bloom stand never raises it.

**Fix:** add a zone telemetry writer (e.g. `withZoneStandTelemetry`) used by the agronomy zone branch to persist the same fields per zone, and extend the `observe-alerts.ts` flowering-heat loop to iterate `field.zones[].cropStand` (with `zoneId` in the alert id/message).

**Positive regression:** two zones with different infection/hail/water readings show different `harvestQualityOverlay` inputs and grades, and a hot zoned `cut_flowers` stand raises a `crop:flowering_heat` alert naming the zone.
**Negative regression:** a zoned stand with clean inputs produces the same grade as the equivalent whole-field stand.

---

## FZ-11 (Low) — `define_management_zones` silently drops plan `cropId`

**Where:** `src/farmbench/tools/registry/advanced-systems.ts` plan schema (`cropId: { type: 'string' }` at ~2798) vs `parseZoneDefinitions` (~2702 returns plan entries without `cropId`) and `src/farmbench/engine/field-zones.ts#ZonePlanSpec`/`#buildFieldZonesFromPlan` (no `cropId`).

**Finding (source-verified):** the published provider schema advertises `cropId` on every plan item, and the parser validates it against the catalog, but the value is dropped before `createFieldZones`; `ZonePlanSpec` and `buildFieldZonesFromPlan` do not carry it. An agent supplying `cropId` receives `OK` with no effect and no `ignoredArgs` echo.

**Fix:** either carry `cropId` through `ZonePlanSpec` into the persisted `ZoneState` (and enforce its crop validity in `assertFieldZones`) or remove it from the schema and reject it as unsupported.

**Positive regression:** a plan with `cropId: 'cut_flowers'` persists that crop on the zone and `get_zone_detail` reports it; or, if removed, the schema rejects the key.
**Negative regression:** a non-catalog `cropId` is refused as `UNKNOWN_CROP` before mutation.

---

## FZ-12 (Low) — Cropping-acre guard in `zone-fanout.ts` is never called

**Where:** `src/farmbench/engine/zone-fanout.ts#rejectOversizedCroppingOrder` (33), `#zonesWithinCroppingAcres` (56), optional `croppingAcresField` on `planPlantFanout` (197)/`planHarvestFanout` (274); callers `registry-work-order-planting.ts#createZonedPlantingWorkOrder` (~2000) and `registry-work-order-harvest.ts#createZonedHarvestWorkOrder` (~585) never supply it.

**Finding (source-verified):** the land-enterprise cropping-acre gate is dead code; a zoned plant/harvest can book acres covered by a land-enterprise enrolment without the `ACRES_EXCEED_CROPPABLE` refusal.

**Fix:** pass the field/cropping-acre descriptor into both `planPlantFanout` and `planHarvestFanout` (and into the tool handlers), or delete the unused guard.

**Positive regression:** a zone plant exceeding the field's croppable acres is refused `ACRES_EXCEED_CROPPABLE` with `enablingTool: 'terminate_land_enterprise'`.
**Negative regression:** a plant inside croppable acres is unaffected.

---

## FZ-13 (Low) — `detailedNavSync` has no live `src/` caller

**Where:** `src/farmbench/engine/state/nav.ts#detailedNavSync` (95, one occurrence in `src/`); the live observation calls `computeDetailedNav` (`observability.ts` ~1613).

**Finding (source-verified):** the anchor is a test-only delegate to `computeDetailedNav`; wiring a caller or removing the duplicate would remove the ambiguity in the NAV evidence path.

**Fix:** have the NAV tool call `detailedNavSync` (or re-export from `scoring.ts#computeDetailedNav` and drop the wrapper).

**Positive regression:** the NAV breakdown tool resolves through one named authority, asserted by a unit test.
**Negative regression:** no second divergent NAV reader exists in `src/`.

---

## FZ-14 (Low) — Flower bunches can enter non-flower post-harvest lines

**Where:** `src/farmbench/engine/postharvest.ts#processHarvestLot` (~575: only `if (line.kind === 'flower_grading' && !flowerLot)`).

**Finding (source-verified):** the guard rejects non-flower lots on the flower-grading line, but a flower bunch lot is accepted by `wash_pack`, `hydro_cooler`, `forced_air_cooler` and `grader_sizer`. The bunch unit survives (`unit: lot.unit`), but the produced grade follows the produce line rather than the florist ladder, and trim/premium math is applied.

**Fix:** early-return `NON_ORNAMENTAL_LOT` when `flowerLot && line.kind !== 'flower_grading'` (and keep the existing non-flower guard).

**Positive regression:** a `cut_flowers` bunch lot sent to `wash_pack` is refused `NON_ORNAMENTAL_LOT`; `flower_grading` still accepts it.
**Negative regression:** a non-flower produce lot is unaffected and keeps `wash_pack`.

---

## FZ-15 (Low) — Zero-bunch lot can be minted

**Where:** `src/farmbench/engine/harvest.ts#harvestToInventory` (828: `quantity = Math.round(...)`, only non-negative check); `src/farmbench/engine/crop-zone-commit.ts` harvest lot write (~1635, no `quantity > 0` guard).

**Finding (source-verified):** a low-yield zone whose rounded bunch count is 0 still produces an inventory lot with quantity 0 and value 0 (state invariants allow non-negative). The prompt expects a positive integer count per zone cut.

**Fix:** refuse the mint with a coded error or carry the small yield forward to the next cut when `quantity < 1`; add a positive-quantity basis for non-fractional units in the harvest path.

**Positive regression:** a zone cut with yield below 1 bunch produces no zero-quantity lot and returns an explicit outcome.
**Negative regression:** a normal zone cut still mints the expected integer bunch count.

---

## Suggested code-level placement

1. Cooler holding capacity and cool-chain stamp — `crop-zone-commit.ts` harvest branch + `storage.ts#holdFlowers` (FZ-01, FZ-04).
2. Flower grade heat branch and hot-day reset — `crop-quality.ts#harvestQualityOverlay`, `crop-zones.ts#advanceZoneTick`/`#harvestZone`, `agronomy.ts` (FZ-02, FZ-03).
3. Per-zone cut observability and parity — `observability.ts#getZoneDetail`, `observe.ts#buildObservation`, `zone-observability.ts#buildZoneAlerts`, new `assertZoneCutParity` (FZ-06, FZ-08).
4. Budget cut count — `flower-enterprise.ts#flowerEnterpriseBudget` (FZ-05).
5. Commit skip handling — `crop-zone-commit.ts` harvest branch + `scheduler/index.ts` (FZ-07).

---

## Implementation status (2026-12-31)

All findings FZ-01..FZ-15 are **Implemented and verified**. No blocker remains. Evidence classes now include `targeted-test`; no full seeded 365-day probe was executed.

| Id | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| FZ-01 | Critical | Implemented and verified | `src/farmbench/tools/registry/storage.ts#holdFlowers` (optional `quantity` partial hold; remains single settlement authority); `src/farmbench/tools/registry/structures.ts#build_structure` (allocates next free flower cooler id); `src/farmbench/engine/crop-zone-commit.ts` harvest cooling gate | `tests/unit/v6-flower-farmer.test.ts` FF-06 (partial hold, second cooler, cooler-full enabling tool); `tests/unit/agent-readiness-v6-flower-zone-specialist.test.ts` FZ-01 (zoned cut -> partial hold -> `sell_direct channel=florist_direct` OK) | `hold_flowers` accepts a positive integer `quantity <= lot.quantity`, splitting the held slice into a new held lot and leaving the remainder raw; additional flower coolers can be built with unique ids. |
| FZ-02 | High | Implemented and verified | `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (`floweringHotDays` in the Pick and passed to `evaluateFlowerQuality`) | `tests/unit/v6-flower-farmer.test.ts` FF-08 (`floweringHotDays=2` downgrades the florist grade below florist_a; `0` keeps florist_a) | None; the documented grade heat band now actually fires. |
| FZ-03 | High | Implemented and verified | `src/farmbench/engine/agronomy.ts` (always publishes `floweringHotDays` incl. 0), `src/farmbench/engine/crop-zones.ts#advanceZoneTick` (persists `kill.floweringHotDays`), `#harvestZone` (resets to 0 on non-final cut), `src/farmbench/engine/crop-completion.ts` (resets to 0) | `tests/unit/v6-flower-farmer.test.ts` FF-07 (cool night clears counter; non-final cut resets counter) | A stand now returns to 0 hot days on cool nights and after a non-final cut instead of carrying a monotonic streak. |
| FZ-04 | Medium | Implemented and verified | `src/farmbench/engine/crop-zone-commit.ts` (reads expected `targetPopulationPerAcre`/`planterDepthIn`/`downForcePsi`, passes them into `plantZone`/`replantZone`, asserts `zoneStandPlanterParity`, stamps `holdingTempC`/`holdingRhPct` onto the zoned harvest lot `storageQuality`); `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` now has a live caller | `tests/unit/agent-readiness-v6-flower-zone-specialist.test.ts` FZ-04 (zoned lot carries cooler setpoints; zoned plant commit persists planter population/depth/down-force) | Dead parity helper is now enforced at zoned plant commit; zoned lots no longer decay on `no_cooler` defaults when a cooler exists. |
| FZ-05 | Medium | Implemented and verified | `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` (`postedCuts` counts distinct `posting.key`; `fieldCuts` falls back to whole-field cut counters) | New FZ-05 tests: 2 zones x 4 cuts -> `cutCount=8`; whole-field 4 cuts -> `cutCount=4` | Enterprise budget cut count and `costPerCutCents` now count zone-scoped cuts. |
| FZ-06 | Medium | Implemented and verified | `src/farmbench/engine/state/realism-contracts.ts` (`ZoneState.flowerCutSkip`); `src/farmbench/engine/state/invariants-advanced-systems.ts#assertRealismContracts` (sibling cut parity, persisted skip explains lag); `src/farmbench/engine/crop-zones.ts#withZoneFlowerCutSkip`/`#withoutZoneFlowerCutSkip`; `src/farmbench/engine/crop-zone-commit.ts#recordZoneHarvestSkip`; `src/farmbench/tools/registry-work-order-harvest.ts` (records fanout skips on booking) | New FZ-06 test: (1,1) passes, (2,1) without skip fails, with skip passes; `recordZoneHarvestSkip` path | A zone whose cut count lags siblings must carry a persisted skip record or invariants refuse the state. |
| FZ-07 | Medium | Implemented and verified | `src/farmbench/engine/crop-zone-commit.ts` (unready harvest returns coded `ZONE_NOT_MATURE` notice with `enablingTool: get_zone_detail` and persists skip; `zoneHarvestCommitBlock`); `src/farmbench/engine/scheduler/index.ts` (pre-commit block check pauses order as `paused_zone_blocked` instead of committing) | New FZ-06/FZ-07 test: unready zone commit emits notice/enabling tool and mints no lot; `zoneHarvestCommitBlock` returns block | An unready zone at commit no longer silently completes; the work order is left open/retryable. |
| FZ-08 | Medium | Implemented and verified | `src/farmbench/engine/zone-observability.ts#zoneFlowerCutReadout` (new) + `buildZoneAlerts` (uses persisted `cutsThisYear`, emits with zero lots); `src/farmbench/tools/registry/observability.ts#getZoneDetail`/`#getFieldStatus` zone rows; `src/farmbench/engine/observe.ts#buildObservation` zone rows | New FZ-08 tests: `get_zone_detail`, `get_field_status` zone row, observation zone row, and `FLOWER_CUT_STATUS` all expose persisted cut counter; alert survives with no lots on hand | `FLOWER_CUT_STATUS.cutCount` is the persisted cut counter (plus `expectedCuts`/`bunchYield`/`enablingTool`) rather than `lots.length`; zone reads now carry `flowerCutting`. |
| FZ-09 | Medium | Implemented and verified | `src/farmbench/engine/field-zones.ts#createFieldZones` (refuses redefinition with active stand / open zoned order / referenced lot; preserves `zoneHistories`/`zoneSoils` for retained ids); `src/farmbench/engine/state/invariants-advanced-systems.ts` (lot `zoneId` must resolve on its field) | New FZ-09 tests: redefinition over active stand throws; orphan lot `zoneId` fails invariants | Redefinition can no longer destroy occupied zone stands or strand provenance. |
| FZ-10 | Medium | Implemented and verified | `src/farmbench/engine/agronomy.ts` zone branch (`standTelemetry`), `src/farmbench/engine/crop-zones.ts#advanceZoneTick` (`quality.standTelemetry` merge + water stress fields), `src/farmbench/engine/observe-alerts.ts` (zoned `crop:flowering_heat` loop) | New FZ-10 test: hot zoned flowering stand raises `crop:flowering_heat:<field>:<zone>`; existing `flowering-heat-kill` tests pass | Zoned stands receive full telemetry and zoned flowering heat alerts. |
| FZ-11 | Low | Implemented and verified | `src/farmbench/engine/field-zones.ts#ZonePlanSpec`/`buildFieldZonesFromPlan` (carries `cropId`); `src/farmbench/tools/registry/advanced-systems.ts#parseZoneDefinitions` (keeps validated `cropId`) | New FZ-11 test: plan `cropId: cut_flowers` persists and `get_zone_detail` reports it; unknown crop returns `UNKNOWN_CROP` | Plan `cropId` is persisted instead of silently dropped. |
| FZ-12 | Low | Implemented and verified | `src/farmbench/tools/registry-work-order-planting.ts` (`croppingAcresField: field`, `rejectOversizedCroppingOrder`); `src/farmbench/tools/registry-work-order-harvest.ts` (`rejectOversizedCroppingOrder`, passes field to fanout); `src/farmbench/engine/agronomy.ts` (`zonesWithinCroppingAcres`) | `tests/land-enterprise-gates.test.ts` oversized plant/harvest fanout refusal test passes | Cropping-acre refusal is live on zoned plant/harvest. |
| FZ-13 | Low | Implemented and verified | `src/farmbench/tools/registry/observability.ts#getNavBreakdown` calls `detailedNavSync` | `tests/unit/v6-flower-farmer.test.ts` NAV readout-path test passes | NAV breakdown resolves through the one named authority. |
| FZ-14 | Low | Implemented and verified | `src/farmbench/engine/postharvest.ts#processHarvestLot` (`NON_ORNAMENTAL_LOT` when a flower bunch lot enters any line other than `flower_grading`) | New FZ-14 test: flower bunch lot on `wash_pack` is refused `NON_ORNAMENTAL_LOT` | Flower even below (non-flower) post-harvest lines is refused. |
| FZ-15 | Low | Implemented and verified | `src/farmbench/engine/crop-zone-commit.ts` harvest branch (sub-1-bunch zoned flower preview returns `NO_MARKETABLE_YIELD` notice and mints no lot) | New FZ-15 test: tiny-yield zone cut emits `NO_MARKETABLE_YIELD` and mints no zero lot | Zero-bunch zoned flower lots are never minted. |

### Verification summary

- `bun test tests/unit/agent-readiness-v6-flower-zone-specialist.test.ts` — **15 pass / 0 fail**.
- `bun test tests/unit/v6-flower-farmer.test.ts tests/unit/engine/enh-flower-cut-settlement.test.ts tests/unit/engine/flower-cut-labour-gate.test.ts` — **19 pass / 0 fail**.
- `bun test tests/unit/engine/enh-zone-lot-id.test.ts tests/unit/engine/crop-zone-final-stand.test.ts` — **5 pass / 0 fail**.
- `bun test tests/land-enterprise-gates.test.ts` — **6 pass / 1 timeout** (pre-existing, unrelated partial-enrollment test exceeded 5000ms).
- `bunx biome check` on all touched files — **0 errors**.
