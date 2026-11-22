# Findings and fixes — bloom-calendar farmer

Severity-ranked findings from a source-verified audit of the bloom-calendar honey loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` / `Input/output error` failures on many `src/**` files and on `bun` process launches; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `APIARY_BLOOM_CALENDAR` / `apiaryBloomActive` is observability-only; honey is gated by catalog days 60–240, not by the calibrated wildflower windows. | 1, 3, 5, 7 |
| F-02 | **Critical** | Mowing a blooming crop cannot write the cut stamp read by `FORAGE_CUT_NECTAR_WINDOW_DAYS`; the 45-day nectar blackout is unreachable. | 4, 5, 7 |
| F-03 | **High** | `BLOOM_CROPS` is a flat crop-id list (`hasStand` only); no anthesis/stage check, so the bonus runs from planting to harvest. | 2, 5 |
| F-04 | **High** | `forageIndex` returns 0 when `blooming` is false, turning the documented 0.7 cut factor into zero honey. | 3, 4, 5 |
| F-05 | **High** | No `get_apiary_quality` tool and no field-level bloom/nectar/cut view; `inBloom` is a farm-wide boolean from the wrong calendar. | 1, 2, 4 |
| F-06 | Medium-High | Grade, extraction, forage and storage helpers are advisory or caller-supplied; `CALIBRATED_APIARY` honey economics are dead in production. | 5, 6 |
| F-07 | Medium | Generated `manage_bees` schema omits handler args (`siteKind`, `crystallized`); `get_apiary_quality` survives only as a stale fallback key entry. | 1, 2 |
| F-08 | Medium | Catalog nectar fields are live but provisional; `apiaryBloomActive` uses 30-day months; no wildflower resource or competition is modeled. | 3 |
| F-09 | **Critical** | No fixed seed is profitable; the scripted year has no apiary; `apiary_season_loop` only inspects; no bloom-vs-mow counterfactual exists. | 7 |
| F-10 | Info (works) | Placement factor → honey, bloom bonus → honey, harvest capacity/grade/lot/cash, honey sale path, apiary tick wiring, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — calibrated bloom calendar is observability-only

- **Evidence:** `APIARY_BLOOM_CALENDAR` is defined at `src/farmbench/engine/calibrated-livestock.ts:251-280` and re-exported from `src/farmbench/engine/bees.ts:3-8,20-22`. Its predicate `apiaryBloomActive` (`bees.ts:391-400`) has exactly two production callers: the low-severity `apiary:bloom` alert (`bees.ts:525-563`) and the `inBloom` flag in `src/farmbench/engine/observe.ts:111,749-763,1249`. `createApiarySystem` (`bees.ts:595-...`) does not import or call it; `nectarFlow` uses `inNectarSeason` from catalog days (`bees.ts:626-627,745-759`). Only `tests/unit/engine/calibrated-livestock.test.ts` references the constant directly.
- **Effect:** an agent aligning hives to dandelion/clover/sweetclover/goldenrod windows gets no nectar benefit from those windows; the published [[lat.md/livestock#Livestock and apiary#Apiary]] calendar is decorative for production.
- **Fix:** inside `createApiarySystem` (`bees.ts:718-759`), multiply `nectarFlow` by a bounded `wildflowerWindowFactor(day)` computed from `apiaryBloomActive` (e.g. 1 inside a window, 0.55 in a gap), and add the active window name to `ApiaryObservation` (`observe.ts:212-224`). Make `inBloom` and honey read the same predicate. Add a seeded test where day 100 and day 150 differ in honey purely because of the window.

## F-02 — Critical — mowing blackout is unreachable on a blooming crop

- **Evidence:** `FORAGE_CUT_NECTAR_WINDOW_DAYS = 45` has exactly one reference besides its definition: `bloomBonusForField` at `src/farmbench/engine/apiary-quality.ts:411,427-438`. The stamp fields exist (`src/farmbench/engine/state/field-state.ts:83-86`) and `createApiarySystem` reads them into ordinals (`src/farmbench/engine/bees.ts:683-685,729-731`). But `beginForageCut` writes the stamp only when `field.forageKgHa !== undefined` (`src/farmbench/engine/forage.ts:237-248`), and `manage_pasture assign` refuses any field with `cropStand !== undefined` (`src/farmbench/tools/registry/field-work.ts:1068-1074`). `beginForageCut` also requires `isForageCropId(cropId)` and `standCanBeCut` (`forage.ts:22-65`), rejecting canola/sunflower/pumpkin/potato and any non-mature flowering stand. `applyCoverTermination` removes a cover_mix stand with no stamp (`src/farmbench/engine/crop-operations.ts:875-906`).
- **Effect:** a mowed blooming field still pays the 1.25 bloom multiplier (or pays 0.7 baseline if bare), never the cut blackout. No alert reports the no-op. [[lat.md/land-water#Land, leases, and water#Crop history and rotation]]
- **Fix:** add a `mow_bloom` work-order operation that stamps `lastForageCutYearIndex`/`lastForageCutDay` unconditionally on completion and is accepted for any standing field; factor the stamp write out of the `forageKgHa` branch at `forage.ts:237-248`. Stamp the cut in `applyCoverTermination` for `BLOOM_CROPS` stands (`crop-operations.ts:875-906`). Route both through one helper in `apiary-quality.ts` and assert in a seeded test that mowing lowers the next 45 days of `honeyKg`.

## F-03 — High — bloom is stage-blind, not anthesis-driven

- **Evidence:** `bloomBonusForField` checks `(BLOOM_CROPS as readonly string[]).includes(cropId) && hasStand === true` (`src/farmbench/engine/apiary-quality.ts:439-449`); `BLOOM_CROPS` (`:393-400`) is canola, sunflower, pumpkin, potato, alfalfa, cover_mix — all in `CROP_IDS` (`src/farmbench/catalog/schemas.ts:43-58`) and shipped under `catalog/data/crops/`. The caller passes only `cropId`, `hasStand`, `cutOrdinal`, `clockOrdinal` (`src/farmbench/engine/bees.ts:720-746`) and never `field.cropStand.stage`. `CropStage` does include `flowering` (`src/farmbench/engine/phenology.ts:6-13`) but is unused by the apiary path.
- **Effect:** a day-1 canola seedling and a flowering canola plant earn the same 1.25, so "time harvest to peak honey flow" is impossible; there is no peak, just a plateau from planting to harvest. The six ids are also unweighted — potato earns the same as alfalfa.
- **Fix:** add a `flowering`/anthesis stage check (or a per-crop bloom-offset table) in `bloomBonusForField`, pass `stage` from `bees.ts:720-731`, and return a `bloomWindow` with start/end day in the result data. Publish the qualifying list through `get_apiary_quality` (F-05) and add a test that a planted-but-not-flowering stand earns no bonus.

## F-04 — High — `forageIndex` zeroes honey instead of applying a cut discount

- **Evidence:** `forageIndex` returns exactly 0 when `!input.blooming` (`src/farmbench/engine/apiary-quality.ts:188-189`); `updateColony` multiplies `nectarFlow` by that value (`src/farmbench/engine/bees.ts:183-207`), and `createApiarySystem` passes `blooming` from `bloomBonusForField` (`bees.ts:737-746`). A cut field therefore gets `0.7 * 0 = 0` honey, and a hive briefed to any non-bloom crop gets zero for the season even inside the catalog nectar window. `manage_bees forage` separately calls `forageIndex` with `blooming: input.blooming !== false` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1287-1332`), so its advisory index can look fine while production is zero.
- **Effect:** the documented 0.7 "dearth rations" factor is misleading, and stage 4's blackout — if reached — would be a total outage, not a reduction. [[lat.md/enterprise-economics#Enterprise economics#Apiary quality]]
- **Fix:** replace the early return at `apiary-quality.ts:188` with a bounded dearth floor (e.g. 0.25–0.4) and document it; make `manage_bees forage` derive `blooming` from the colony's seam via `bloomBonusForField` instead of from a caller argument. Add a property test `0 < cutHoney < bareHoney < bloomHoney`.

## F-05 — High — orientation cannot see apiary quality, field bloom or cut state

- **Evidence:** no tool named `get_apiary_quality` is registered (`src/farmbench/tools/livestock/apiary.ts:30-43` registers only `manage_bees`; `src/farmbench/tools/livestock/bees.ts:7-23` adds `get_bee_treatment_guard`). `get_field_status` returns stage/soil but no bloom, nectar window or cut stamp (`src/farmbench/tools/registry/observability.ts:158-207`). `ApiaryObservation` has a single farm-wide `inBloom` boolean (`src/farmbench/engine/observe.ts:212-224,749-763`), and `buildObservation` has no cut/nectar alert source (`observe.ts:930-960`). [[lat.md/tools#Agent tools#Observations]]
- **Effect:** the agent cannot answer "which field is in anthesis and how many days of nectar remain?" from the tool surface, and the only bloom flag it sees comes from the calendar that does not drive honey (F-01).
- **Fix:** register a read-only `get_apiary_quality` tool returning both calendars with resolved run-day bounds, per-colony `placement`/`placementFactor`/`fieldId`, the 45-day cut window and `harvestCapacity` forecast; add `bloomEligible`, `inAnthesis`, `cutBlackoutUntilDay` to `get_field_status`; add a `nectarAlerts()` source to `buildObservation` with `enablingTool: 'manage_bees'`.

## F-06 — Medium-High — advisory apiary helpers and caller-controlled grade

- **Evidence:** `manageBeesGrade` returns grades with unchanged state (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1118-1143`); `manageBeesExtraction` without `quantityKg` is advisory (`:1145-1177`); `manageBeesForage` is advisory (`:1287-1332`); `manageBeesStorage` reports `gradeAfterDays` but only charges cash (`apiary-quality.ts:120-175`; `bees-actions.ts:1227-1285`). `harvestApiaryHoney` accepts caller `moisturePct`/`floralPurityPct` defaults 17.5/92 (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:157-172`), producing grade A by default. `surplusHoneyRevenueCentsPerHive`, `apiaryWinterSurvivors` (`src/farmbench/engine/calibrated-livestock.ts:297-321`) and `forageWeatherFactor` (`src/farmbench/engine/bees.ts:437-452`) have no production callers; `CALIBRATED_APIARY` is only a contract note (`bees.ts:1012,1022-1029`).
- **Effect:** bloom diversity cannot change grade; harvest timing changes quantity only, and the calibrated honey economics never reach settlement. [[lat.md/design-decisions#Design decisions#Evidence over claims]]
- **Fix:** derive purity/moisture from state (seam bloom history, weather/drying), persist or rename advisory actions, wire or delete dead helpers, and add a grade counterfactual test with differing floral source histories.

## F-07 — Medium — generated tool schema does not match the bee handler surface

- **Evidence:** `manage_bees` has no hand-written `inputSchema` (`src/farmbench/tools/livestock/apiary.ts:30-43`), so `TOOL_REGISTRY` builds `fallbackInputSchema` from `fallbackArgKeysFor` (`src/farmbench/tools/input-schema-fallbacks.ts:239-247`; `src/farmbench/tools/registry.ts:234-246,371-405`). The per-tool table lists generic keys and `COMMON_TOOL_ARG_KEYS` adds `site`/`fieldId`/`colonyId` but not `siteKind` or `crystallized` (`input-schema-fallbacks.ts:115-237`). The handler reads both (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts:37-38`; `bees-actions.ts:1118-1120`). `get_apiary_quality` exists only as a key list in `input-schema-fallbacks.json` with no registry entry.
- **Effect:** a native tool caller cannot express stock-route/water-point siting (`siteKind`) or crystallization through the published schema, and calling `get_apiary_quality` returns an unknown tool. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- **Fix:** add `siteKind`, `standId`, `crystallized` and bee-specific args to `COMMON_TOOL_ARG_KEYS` or a hand-written `manage_bees` schema; remove or implement the stale `get_apiary_quality` fallback entry; add a schema-vs-handler parity test over `TOOL_ARG_KEYS_BY_NAME`.

## F-08 — Medium — nectar data is live but provisional and imprecise

- **Evidence:** `nectar_season_start_day`/`end_day`/`daily_nectar_flow_kg` in `src/farmbench/catalog/data/apiary/apiary.json:14-16` are validated (`src/farmbench/catalog/schemas.ts:449-451`) and consumed (`src/farmbench/engine/bees.ts:626-627,745-759`), but the file says `"source": "estimate", "confidence": "low"` (`:32`) and `PROVISIONAL_REGISTER` marks `calibrated-apiary-rules` unverified with note "plan-supplied without an external retrieval" (`src/farmbench/catalog/provisional.ts:782-789`; `src/farmbench/catalog/source-register.ts:1227-1239`). `apiaryBloomActive` maps months with a uniform 30-day factor (`bees.ts:395-397`). No wildflower acreage, resource depletion or hive-density competition exists.
- **Effect:** the calendar is date-bounded but can disagree with real day-of-year by days, and there is no calibration evidence that 0.08 kg/day or the four windows reproduce a real nectar curve. [[lat.md/catalog-domains#Catalog domains#Registers and realism data]]
- **Fix:** resolve window dates through `src/farmbench/core/calendar.ts` helpers; add a bounded per-field nectar resource pool keyed to `BLOOM_CROPS` acreage and colony count; attach an external source or keep the "provisional" warning visible in `get_apiary_quality`.

## F-09 — Critical — no profitable fixed seed and no apiary strategy evidence

- **Evidence:** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 (seeds 1/2/3), `profitable:false` for all, one harvested crop lot. `src/farmbench/runner/scripted.ts` contains no apiary call. `apiary_season_loop` calls only `manage_bees inspect` (`src/farmbench/runner/lifecycle-drivers.ts:605-611`) with a provisional 0.5–2 NAV ratio band (`:229-233`); `apiary-fortnight` runs 14 days (`src/farmbench/runner/scenario-library.ts:113-118`). `README.md:3-7` and [[lat.md/validity-evidence#Validity evidence#Baselines]] say no profitability floor is enforced.
- **Effect:** there is no fixed-seed number showing that bloom alignment pays, and no counterfactual showing that mowing blooming nectar costs money. Even a perfect agent cannot demonstrate profit in the published benchmark.
- **Fix:** after F-01–F-04, add a 365-day `bloom_calendar_apiary` driver (establish → place `near_bloom` with `fieldId` → feed/treat → evening harvest → `sell_product honey_extracted`) on seeds 1–3, publish its band, and assert a bloom-vs-mow NAV gap. Rebalance fixed costs/yields and enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates. Replace the provisional apiary band once real numbers exist.

## F-10 — Info — verified working, no fix required

- `manage_bees place` / `reposition` mutate `placement`, `placementFactor` and the bounded `apiarySeam` field link using the catalog `near_bloom_placement_factor: 1.15` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:41-205,988-1114`; `src/farmbench/engine/bees.ts:50-62`; `apiary.json:28`).
- `bloomBonusForField` reaches `nectarFlow` in `updateColony` (`src/farmbench/engine/bees.ts:719-759,183-207`), and `forageIndex` weather gates the same path (`src/farmbench/engine/apiary-quality.ts:181-215`).
- `harvestCapacity`, `honeyGrade`, extraction labour, graded lot minting, ledger posting and `sell_product honey_extracted` cash settlement are all real (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:87-302`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:454-700`).
- The `apiary` tick system is wired for standard runs (`src/farmbench/engine/systems.ts:128,167-169`; `src/farmbench/engine/facade.ts:242-247`), the phase clock is 1460 ticks/year (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`), and scoring carries both NAV bases (`src/farmbench/engine/scoring.ts#scoreFarmRun`).

## Recommended fix order

1. **F-01, F-02, F-03, F-04** — make the two defining mechanics consequential and stage-aware: wildflower windows gate nectar, mowing writes a reachable cut stamp, bloom requires anthesis, and cutting applies a graded (not zero) dearth factor. Nothing else matters until this loop is live.
2. **F-05, F-07** — expose it: register `get_apiary_quality`, add field bloom/nectar/cut fields to `get_field_status` and `buildObservation`, and align the generated `manage_bees` schema with its handler.
3. **F-06, F-08** — calibrate and de-advisory: state-derived grade, persisted or removed advisory helpers, wired or deleted calibrated apiary helpers, exact calendar dates and a bounded nectar resource.
4. **F-09** — only then publish a 365-day bloom-calendar driver, a bloom-vs-mow counterfactual, a profitability floor, and a real apiary score band; verify with a seeded dispatcher run once the environment stops injecting EIO errors.
