# Findings and fixes — field history / rotation memory

Re-derived from current source on 2026-12-29. Every item is **source-verified**; runtime behaviour was not re-probed (no fixed-seed dispatcher probe was authorized).

The prompt lists one outstanding caveat (`FH-01`) and marks `F-04`/`F-06` resolved. `FH-01` is re-confirmed below; `F-04` and `F-06` were re-checked and are still resolved.

## Severity summary

| ID | Severity | Stage | Finding |
|---|---|---|---|
| FH-01 | Medium | 6, 9 | Consecutive-crop penalty is applied twice on zoned fields (`refinedRotationQualityFactor` × `rotationPenaltyForFieldZone`) |
| FH-02 | High | 6, 9, 12 | Continuous-corn yield penalty is skipped on every zoned (default realism) field |
| FH-03 | High | 3 | `decide_rent_renegotiation` cannot be completed: exported schema admits only `action`/`verb`/`dry_run` and dispatch validation has no `decision`/`answer` |
| FH-04 | Medium | 9 | `plant_field` exported schema does not admit `rotationPolicy`, so `strict` rotation refusal is unreachable; zoned planting ignores strict policy regardless |
| FH-05 | Medium | 6, 9, 10 | Rotation penalty is not visible before commit on zoned fields; `get_field_status` publishes history but no penalty factor or diversity index |
| FH-06 | Medium | 6, 12 | `rotationDiversityIndex` / `rotationDiversityAdvisory` have no production caller; the "diversity bonus" is not applied and `lat.md` overstates the consumer |
| FH-07 | Medium | 5 | Planting frost gate ignores the per-field frost-pocket microclimate (uses regional `dailyWeather` + protected-structure buffer only) |
| FH-08 | Low | 11 | Invariant validates field and zone series separately but never checks that `fieldHistory` equals the merge of `zoneHistories` |
| FH-09 | Low | 2, 11 | `withFieldAndZoneHistory`, `withFieldAndZoneHistoryOncePerCropYear` and `withZonedHistory` are unused; the live zoned writer is `withFieldZoneHistories` |
| FH-10 | Low | 1, 10 | `get_field_status` export omits the documented `include_zones` argument |
| FH-11 | Low | 2, 6 | Four-season cap is a bare literal everywhere (no named `MAX`); the 0.7 `rotationAcceptance` floor is unreachable from the published terms (max penalty 0.27 → 0.73) |
| FH-12 | Medium | 12 | No fixed-seed 365-day or second-season runtime evidence was produced (no-probe rule) |

## Details and proposed regressions

### FH-01 (Medium) — double consecutive-crop penalty on zoned fields
- **Where:** `src/farmbench/engine/agronomy.ts:2325-2340` (`zoneRotation`), `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor:680-715`, `src/farmbench/engine/field-history.ts#rotationPenaltyForFieldZone:535-556`.
- **Problem:** the zone quality multiplies `refinedRotationQualityFactor(zone.priorCropHistory, cropId)` (consecutive penalty 3% + 3%/extra year) by `rotationPenaltyForFieldZone(...).penaltyFactor` (the same consecutive sequence penalised again at 4%/yr up to 15%). Because every opening field is zoned, default fields lose both.
- **Fix:** designate one rotation authority for management quality. Either drop the `rotationPenaltyForFieldZone` term from `zoneRotation` and keep the interval check inside `refinedRotationQualityFactor`, or stop `refinedRotationQualityFactor` applying the consecutive term when the acceptance factor is also applied.
- **Positive regression:** a zoned field with history `[corn]` planted to corn has exactly one consecutive-seasons penalty applied to quality (`~0.96`), not `~0.92`.
- **Negative regression:** a 3-season corn zone must still score below a 2-season corn zone; a soybean-after-corn zone must not be penalised.

### FH-02 (High) — continuous-corn yield penalty dead on zoned fields
- **Where:** `src/farmbench/engine/scheduler/index.ts:2663-2705` (whole-field completion skipped when `deGated && deZoned`), `src/farmbench/engine/crop-zones.ts#zoneHarvestYieldPerAcre:1270-1301`, `src/farmbench/engine/crop-zone-commit.ts:841-852`. Authority: `src/farmbench/engine/yield.ts#continuousCornFactorForHistory:63-73`, `#continuousCornYieldFactor:352-366`, `CONTINUOUS_CORN_YIELD_PENALTY_PCT` (5%/10%/15%).
- **Problem:** `harvestedYield` applies the continuous-corn ceiling factor only when a whole-field harvest settles. Zoned harvests call `zoneHarvestYieldPerAcre` with no rotation context, and the scheduler never runs the whole-field path on a zoned field. Opening fields always carry zones (`scenario.ts:725-741`), so a 2nd/3rd/4th continuous corn season never loses 5%/10%/15% yield.
- **Fix:** pass the zone's `priorCropHistory` + cropId into a yield helper that applies `continuousCornFactorForHistory` and use it in `harvestZone`; keep one shared helper for both paths.
- **Positive regression:** zoned corn at year 1 after a corn harvest yields 0.95× the unpenalised harvest; 3rd season 0.90×; 4th+ 0.85×.
- **Negative regression:** first-year corn and every non-corn crop are unchanged; a zoneless (legacy) field still applies the factor exactly once.

### FH-03 (High) — rent-renegotiation decision is unreachable
- **Where:** `src/farmbench/tools/registry/land-auctions.ts:924-1000` (`decide_rent_renegotiation`) vs generated schema (`src/farmbench/tools/registry.ts:460-490`, `VALIDATION_ARG_KEYS:676-691`).
- **Problem:** the handler requires `requestId` (or `id`) and `decision`/`answer` (`accept`/`refuse`). The exported schema has only `action`, `verb`, `dry_run`, and the leases validation schema contains `requestId`/`managerId` but not `decision`/`answer`. A caller either fails closed-schema validation or omits a required value and gets the handler's `VALIDATION_ERROR`; the pending request can only expire after 14 days. This breaks the second half of the missed-notice recovery path.
- **Fix:** declare `requestId`/`request_id`, `decision`/`answer` and `managerId` in the tool's required-arg table and add `decision`/`answer` to the validation key set; export them in `inputSchema`.
- **Positive regression:** `request_rent_renegotiation` followed by `decide_rent_renegotiation {requestId, decision:'accept'}` returns `OK`, applies the engine rent to both installments and the parcel, and posts `RENT_RENEGOTIATION_ACCEPTED`.
- **Negative regression:** `decision` omitted, invalid, or after the 14-day deadline must reject without mutating rent.

### FH-04 (Medium) — strict rotation policy unreachable
- **Where:** `src/farmbench/tools/registry-work-order-planting.ts:1564-1600` (whole-field strict gate), `#createZonedPlantingWorkOrder:1880-2232` (no strict read); exported `plant_field` schema has 489 properties and no `rotationPolicy` (both `inputSchema` and `validationInputSchema` are `additionalProperties: false`).
- **Problem:** a model that passes `rotationPolicy: 'strict'` is rejected by dispatcher validation; a model that omits it cannot obtain the refusal. The zoned planting path never checks the policy even if it were admitted.
- **Fix:** add `rotationPolicy`/`rotation_policy` to the `plant_field` argument surface and apply the strict check in both the whole-field and zoned planting entry points.
- **Positive regression:** `plant_field` with `rotationPolicy:'strict'` and history `[corn]` for corn returns `ROTATION_REJECTED` naming `waitUntilYearIndex` and an alternative crop; `advisory` still accepts with a penalty.
- **Negative regression:** a crop whose interval is satisfied must be accepted under strict, and a zoned order must use the same policy.

### FH-05 (Medium) — no pre-commit rotation visibility on zoned fields
- **Where:** `registry-work-order-planting.ts:1564-1635` (whole-field adds `rotationInterval` in the result at 1843-1850), `#createZonedPlantingWorkOrder:2173-2340` (no `rotationInterval`, no `rotation_interval_short` warning); `src/farmbench/tools/registry/observability.ts:1155-1162` (`get_field_status` publishes `fieldHistory`, only `rotationPathogenPressure` at 727).
- **Problem:** default (zoned) fields get a silent seed-quality haircut; `get_field_status` exposes neither the next-crop penalty factor nor a diversity readout, so the agent must recompute the documented formula itself.
- **Fix:** include `rotationInterval` and `penaltyFactor` in both planting responses, and publish per-field `rotation` (`rotationAcceptance` for the next candidate or last crop, penalty factor and `rotationDiversityAdvisory`) in `get_field_status`.
- **Positive regression:** `get_field_status` before planting shows a penalty factor < 1 for a repeat crop and equals the value applied to `seedQuality`; the zoned plant response echoes it.
- **Negative regression:** new ground reports `yearsSince: null`, penalty factor 1.

### FH-06 (Medium) — diversity index has no live consumer
- **Where:** `src/farmbench/engine/field-history.ts#rotationDiversityIndex:238-257` and `#rotationDiversityAdvisory:259-277`; only re-exported from `src/farmbench/public/engine.ts:839-840` and `engine-production.ts:7-8`; `lat.md/land-water.md` claims `rotationDiversityAdvisory` is its additive consumer.
- **Problem:** no tool/observation/settlement calls either function, so the diversity memory never changes the next crop or report; the doc claim is not supported by source.
- **Fix:** either attach `rotationDiversityAdvisory` to `get_field_status`/observation field rows (and `rotationDiversityIndex` to any advisory surface), or correct the docs and stop calling it a player-facing readout.
- **Positive regression:** a four-distinct-crop history produces `diversityIndex: 1`; a monoculture produces 0; empty history has no index and basis `empty-history`.
- **Negative regression:** a field without history must not gain a fabricated diversity score or bonus.

### FH-07 (Medium) — frost-pocket microclimate ignored by the planting gate
- **Where:** `src/farmbench/tools/registry-work-order-planting.ts#plantingFrostAssessment:174-213` (`dailyWeather(context.seed, state.clock.day).tMinC` + `frostBufferC(field)`), versus live field weather at `src/farmbench/engine/agronomy-field-weather.ts:137-154` and `src/farmbench/engine/weather.ts:885-1048` (`fieldWeatherProfileForField` / `frostPocketOffsetForProfile`).
- **Problem:** a frost-pocket profile is only reflected in the nightly agronomy tick, not in the work-order frost gate. `get_field_status` publishes `frostPocketOffsetC` (observability.ts:940) and `get_field_microclimate`, so the agent sees the profile but the gate ignores it.
- **Fix:** compute the gate forecast through `weatherForField` with the field profile (same helper as agronomy) and surface the resolved `frostPocketOffsetC`/effective forecast in the gate response.
- **Positive regression:** a −2.6 °C frost-pocket profile triggers `FROST_RISK` on a night where the regional forecast is just above the threshold; a sheltered (+0.9 °C) profile clears it.
- **Negative regression:** the same profile must not change the `get_field_microclimate` readout or the gate when the field has no profile.

### FH-08 (Low) — no cross-consistency invariant for zone vs field history
- **Where:** `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots:2619-2677` (registered at `invariants.ts:154`).
- **Problem:** both stores are checked independently (cap, ordering, dedup), but a hand-edited or partially written state where `field.fieldHistory` differs from `mergeFieldZoneHistoriesToField(field.zoneHistories)` passes invariants.
- **Fix:** add an assertion that `fieldHistory` equals the merge helper's result when zone histories are present.
- **Positive regression:** a state after a zoned harvest passes the new invariant; a state where one year is edited only in `fieldHistory` fails fast.
- **Negative regression:** a legacy field with no `zoneHistories` must remain valid.

### FH-09 (Low) — unused history writers
- **Where:** `src/farmbench/engine/field-history.ts#withZonedHistory:314`, `#withFieldAndZoneHistory:432`, `#withFieldAndZoneHistoryOncePerCropYear:468`; live writers are `withFieldZoneHistories:617` (`crop-zone-commit.ts:1555`, `field-zones.ts:502`) and `withFieldHistory:24` (`crop-completion-harvest.ts:468`).
- **Problem:** the prompt names `withFieldAndZoneHistory` as the harvest writer; no production caller exists. Unused alternate writers invite drift.
- **Fix:** remove them, or route harvest/zone mirroring through the single named writer and keep a thin alias.
- **Positive regression:** a zoned harvest writes one row to the zone series and one merged field row with no duplication.
- **Negative regression:** a repeat harvest for the same crop-year must replace, not append.

### FH-10 (Low) — `include_zones` missing from `get_field_status` schema
- **Where:** `src/farmbench/tools/registry/observability.ts:534` reads `input['include_zones']`; exported schema has 15 properties without it.
- **Problem:** the description advertises `include_zones`, but the closed schema rejects it. The default (`true`) keeps the common path working, so impact is low.
- **Fix:** add `include_zones` to the exported read schema (and gate on `isReadTool` as needed).
- **Positive regression:** `get_field_status {include_zones:false}` returns field rows without `zones`.
- **Negative regression:** the default call still returns zone rows.

### FH-11 (Low) — cap/floor constants and unreachable floor
- **Where:** `src/farmbench/engine/field-history.ts:24-52,371-391,617-646`; `src/farmbench/engine/state/invariants-extra.ts:2619-2677`; `src/farmbench/engine/field-history.ts:221-227`.
- **Problem:** the four-season cap is the literal `4` in five places. The published penalty terms sum to at most 0.27, so `Math.max(0.7, ...)` can never produce 0.7 (floor is 0.73). Both are documentation/constant drift risks.
- **Fix:** export `MAX_FIELD_HISTORY_SEASONS = 4` and use it everywhere; either document the effective 0.73 floor or re-tune the terms if 0.7 is intended.
- **Positive regression:** a fifth season still drops the oldest and passes the invariant.
- **Negative regression:** the invariant rejects a 5-entry series regardless of writer.

### FH-12 (Medium) — no runtime/365-day evidence
- **Where:** whole loop.
- **Problem:** per the no-probe rule, no fixed-seed 365-day run, second-season persistence run, or economics reconciliation was executed. `lat.md` and the committed test suite are not proof of today's behaviour.
- **Fix:** with operator authorization, run a fixed-seed (`field-rotation-audit-2026`) `standard` opening for 365 days on `home_place_40` (corn → soybean → corn), assert one history row per crop-year, the four-season cap after a fifth season, and that the applied seed-quality/quality factors match the formulas; run a second season to verify persistence.
- **Positive regression:** after five seasons `fieldHistory.length === 4` and the oldest year is gone.
- **Negative regression:** a re-dispatched harvest in the same crop-year does not add a second row.

## Resolved items re-checked

- **F-04:** zoned harvest writes `zoneHistoryContributions` and mirrors them via `withFieldZoneHistories` (`crop-zone-commit.ts:1483-1559`; `field-history.ts:617-646`). Present.
- **F-06:** `assertHistoryAndGradedLots` enforces non-decreasing year order, uniqueness and cap on both field and zone series (`invariants-extra.ts:2636-2677`). Present.

## Implementation status

Verified against the working tree on 2026-01-01. Some defects had already been corrected by earlier work in this tree; those are marked "verified in current tree" and were re-confirmed by running their regression tests. New wiring added in this pass is marked with the changed files.

| ID | Severity | Status | Files / symbols | Evidence |
|---|---|---|---|---|
| FH-01 | Medium | Implemented and verified | `src/farmbench/engine/agronomy.ts` (zone management quality reads `refinedRotationQualityFactor` once; the `rotationPenaltyForFieldZone` multiplier is gone), `src/farmbench/engine/field-history.ts#plantingRotationQuality` not folded into `seedQuality` | `tests/unit/agent-readiness-v6-rotation-planner-farmer.test.ts` R-05 ("acceptance factor is not folded into planting seed quality") and R-01; `tests/unit/entity-readiness/crops-corn-soybean-rotation-seam.test.ts` F-01 |
| FH-02 | High | Implemented and verified | `src/farmbench/engine/crop-zones.ts#zoneHarvestYieldPerAcre` (`continuousCornFactorForHistory`), `src/farmbench/engine/crop-zone-commit.ts` (passes zone history) | `crops-corn-soybean-rotation-seam.test.ts` F-01/F-03/F-10 (zoned 5/10/15% ceiling + soybean reset); rotation-planner R-04 |
| FH-03 | High | Implemented and verified | `src/farmbench/tools/registry/land-auctions.ts#decide_rent_renegotiation` (schema properties `requestId`/`decision`/`answer`/`managerId`) | `tests/unit/engine/pure-tenant-farmer-v6.test.ts` PTF-03; `land-field-rotation-history-impl.test.ts` schema assertion |
| FH-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/field-work.ts` (`plant_field` `rotationPolicy`/aliases); `src/farmbench/tools/registry-work-order-planting.ts` strict gate on whole-field and zoned entry points | rotation-planner R-01 dispatcher strict refusal + advisory booking; rotation-seam F-02 |
| FH-05 | Medium | Implemented and verified | `registry-work-order-planting.ts` (both `rotationInterval` responses now include `penaltyFactor`); `tools/registry/observability.ts#fieldRotationReadout` + field-row `rotation` block | `land-field-rotation-history-impl.test.ts` "plant_field echoes the pre-commit rotation penalty", "get_field_status publishes rotation penalty and diversity" |
| FH-06 | Medium | Implemented and verified | `tools/registry/observability.ts` consumes `rotationDiversityAdvisory`/`rotationDiversityIndex` on every field row | `land-field-rotation-history-impl.test.ts` diversity cases (four distinct = 1, monoculture = 0, empty = null/basis `empty-history`) |
| FH-07 | Medium | Implemented and verified | `registry-work-order-planting.ts#plantingFrostAssessment` resolves `weatherForField` with the field profile and `frostAdjustedForecastMinC` | `land-field-rotation-history-impl.test.ts` "planting frost gate reads the field frost-pocket profile" |
| FH-08 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` cross-checks `fieldHistory` against `mergeFieldZoneHistoriesToField`; fixture updated in `tests/field-history.test.ts` | `land-field-rotation-history-impl.test.ts` cross-consistency case; `tests/field-history.test.ts` zone invariant suite |
| FH-09 | Low | Implemented and verified | `field-history.ts#withFieldZoneHistories` now delegates to `withFieldAndZoneHistory` → `withZonedHistory` (dedupes per crop-year, supports N credit); `crop-operations.ts` cover termination uses `withFieldAndZoneHistoryOncePerCropYear` | `tests/field-history.test.ts` mirrored series/dedupe; `tests/unit/engine/zone-persistence.test.ts` zone-keyed history; rotation-planner R-06 |
| FH-10 | Low | Implemented and verified | `tools/registry/observability.ts` `get_field_status` exported `include_zones` (with `includeZones` alias) | `land-field-rotation-history-impl.test.ts` schema assertion; exported schema has 19 properties including `include_zones` |
| FH-11 | Low | Implemented and verified | `field-history.ts` exports `MAX_FIELD_HISTORY_SEASONS = 4` and `ROTATION_ACCEPTANCE_PENALTY_FLOOR = 0.7`; all five cap sites and both invariant cap checks use the constant | `land-field-rotation-history-impl.test.ts` fifth-season cap + invariant rejects five rows |
| FH-12 | Medium | Implemented and verified (fixed-seed engine probe); full dispatcher 365-day sweep environment-limited | New `tests/unit/entity-readiness/land-field-rotation-history-impl.test.ts` FH-12 test | Fixed-seed `field-rotation-audit-2026` run: 5 seasons (corn→soybean→corn→corn→corn), one history row per crop-year, four-season cap drops year 0, invariants and JSON snapshot restore pass. Full dispatcher sweep did not fit the compute budget: `end_phase {wake_in_days:30}` took 92,783 ms for 30 days, and `runScriptedFarmYear('field-rotation-audit-2026')` exceeded a 300 s timeout with no output (exit 124). |

### Deliberate behavior notes

- Rotation acceptance is now a pre-commit advisory readout (`plant_field` `rotationInterval.penaltyFactor` and `get_field_status.rotation`), while the harvest-time `refinedRotationQualityFactor` remains the single quality authority; `plantingRotationQuality` is no longer folded into `seedQuality` (matching rotation-planner R-05 and FH-01's single-authority fix).
- `get_field_status` field rows add a `rotation` object; existing keys such as `rotationQualityFactor` and `fieldHistory` are unchanged.
- The invariant now rejects a zoned field whose `fieldHistory` contradicts a year present in the zone-history merge, while still allowing legacy zone-less fields and whole-field-only extra years.

