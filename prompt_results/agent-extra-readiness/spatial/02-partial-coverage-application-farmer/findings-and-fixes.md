# Findings and fixes — partial-coverage application (re-run)

Verdict **READY-WITH-GAPS**. Deposits and burn stay local to worked zones and pest spillover
is live from zone commits, but the two headline guarantees of this lens — a doubled partial
rate is capped, and setbacks block deposits — are not enforced on the live path.

All findings below are **source-verified** against this checkout. No fixed-seed dispatcher
probe or test command was run (operator constraint); therefore no finding relies on runtime
observation, only on file/symbol pairs and their live-caller chains.

## Severity summary

| Severity | Count | IDs |
|---|---|---|
| High | 2 | H1, H2 |
| Medium | 2 | M1, M2 |
| Low | 4 | L1, L2, L3, L4 |

---

## H1 [High] The partial-pass rate cap is inert in production: a 2× half-field pass deposits double concentration

- **Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#coverageCappedRate`
  (`:488–504`) and its three callers `applyFertilizerToZones:540–543`,
  `applySprayToZones:820–823`, `applyManureToZones:1031`. Caller chain:
  `scheduler/index.ts#runScheduler:1167,2661` → `crop-zone-commit.ts#applyZoneDECommit:754` →
  the appliers.
- **Evidence:** `coverageCappedRate` returns `rate * min(1, workedFraction)`, but on the live
  path `workedFraction` is **never in (0,1)**:
  - `crop-zone-commit.ts#zoneWorkedFraction:167–174` = `order.zoneProgress[zoneId]/100`, and
    `applyZoneDECommit` is called only from `newlyCompletedZones` where
    `work-orders.ts#isZoneComplete:1352` requires `zoneProgress >= 100` → value `1`.
  - The second call site `scheduler/index.ts:2661–2668` is for unzoned D/E orders on zoned
    fields; `zoneProgress` is absent → value `undefined`.
  - Manure's fraction comes only from `effectData['workedFraction']`
    (`crop-zone-commit.ts:1338–1340`), and no tool ever sets it (`workedFraction` is absent from
    `tools/input-schema-fallbacks.ts`, `tools/registry/field-work.ts#ZONE_SCOPE_PROPERTIES`,
    and `tools/registry-work-orders.ts`).
  - `coverage.ts#workedFraction` (worked cells / all cells) is used only for the mask/acres
    cross-check (`work-orders.ts:1272`) and snapshot rollups (`spatial/io.ts:256`), never as
    the rate denominator.
- **Impact:** the docs' promise (`lat.md/spatial-internals.md#Cell nutrient and spray health`:
  "a 2× rate over half a field cannot deposit double concentration on the covered half") is
  false in a tool-driven season. The agent's exact edge — half field at double rate — burns
  and deposits at 2× on the covered half.
- **Fix:** in `crop-zone-commit.ts#applyZoneDECommit`, derive the fraction from the raster mask
  (worked cells / zone cells via `engine/spatial/coverage.ts#workedFraction`) and pass it to
  all appliers, including the unzoned fan-out at `scheduler/index.ts:2661`. Keep
  `coverageCappedRate` as the single capping authority. Add a `workedFraction` tool argument if
  the agent must be able to request a true sub-zone pass.

## H2 [High] Setbacks are advisory, and `bufferMaskBlocked` has no live caller

- **Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#bufferMaskBlocked:991–998`
  (definition only; sole executable callers are
  `tests/unit/engine/spatial-nutrients-spray-health.test.ts:334–336`). The breaching applier is
  `applyManureToZones:1042–1061,1081–1096,1111–1117`; the public tool mirrors the behaviour at
  `tools/registry/manure.ts:559–675` and says unsafe applications are allowed at reduced
  efficacy (`:846`).
- **Evidence:** on `setback.breach`, `applyManureToZones` still calls `applyNutrientFlux` with a
  reduced (not zero) application and only returns `setbackBreach: true`; it never calls
  `bufferMaskBlocked`. The helper also fails open when distance is `undefined` (`:996`).
  `lat.md/spatial-internals.md#Cell nutrient and spray health` claims it "enforces setbacks",
  but exhaustive grep over `src/farmbench` finds no production caller.
- **Impact:** the "respect buffers" half of the lens is cosmetic: breached setbacks spread
  manure/spray at reduced efficacy and are recorded for inspection, not blocked.
- **Fix:** call `bufferMaskBlocked` per target cell/zone from `applyManureToZones` and
  `applySprayToZones` using state-derived `distanceToWaterM`/`distanceToWellM`/
  `distanceToHouseM`/`distanceToSensitiveM`; refuse with a registered domain code
  `SETBACK_BREACH` (add to `src/farmbench/tools/tool-codes.ts`) instead of only reducing
  efficacy. Treat `undefined` distance as a validation error, not `false`. Keep the efficacy
  haircut for compliant-but-marginal cases.

## M1 [Medium] The raster coverage mask is discarded at the application boundary

- **Where:** `engine/crop-zone-commit.ts#applyZoneDECommit:1413,1445,1376,195` passes
  `targetZoneIds` + scalar `workedFraction` to the appliers; the rasterizer is
  `engine/spatial/coverage.ts#rasterizePasses:31` → `work-orders.ts#rasterizeOrderCoverage:1018`
  → `advanceWorkOrder:1224–1290`.
- **Evidence:** the mask marks only worked cells, dirties chunks and is encoded into
  `order.coverage.doneRuns`, with `workedFraction(mask)` cross-checked against acres-exact
  `doneAcres` (`work-orders.ts:1272–1281`). But `applyFertilizerToZones` (`:556–566`),
  `applySprayToZones` (`:835–885`) and `applyManureToZones` (`:1081–1096`) accept only zone ids,
  not a mask or cell indices, and apply the full rate to every cell in the target zone. Polygon
  coverage is opt-in and no live `advanceWorkOrder` caller supplies
  `polygonCoverageMaskingEnabled`/`coverageGeometryFromFieldEnabled` (flags exist only at
  `work-orders.ts:433–434,1238–1242` and `run-config.ts`).
- **Impact:** "only worked cells gain nutrients/burn" holds at zone granularity, not at the
  cell granularity the docs advertise.
- **Fix:** carry the mask (or per-zone worked-cell indices and a true
  `workedCells / zoneCells` fraction) from `advanceWorkOrder` into `applyZoneDECommit` and then
  into the deposit kernels; wire the run-config polygon flags and add a field-boundary polygon
  producer, or scope the docs to zone granularity.

## M2 [Medium] Zone spray settlement ignores wind and downwind drift that the whole-field path uses

- **Where:** `crop-zone-commit.ts#applyZoneDECommit` case `'spray'` (`:1445–1454`) omits
  `windMs`/`driftLossFactor`; `spatial-nutrients-spray-health.ts#applySprayToZones:826–834`
  therefore takes no drift branch; contrast `engine/crop-operations.ts#applySprayWorkOrder:1033–1056`
  which calls `driftSetbackDistanceM`/`driftDepositionFactor`.
- **Evidence:** `sprayDriftTransport` (`:600–643`) is live only at
  `grid-tick.ts#applyZoneCommitDeltas:531–539` (raster deposit haircut) and conditionally inside
  `applySprayToZones`; the live zone commit never supplies `windMs`. Thus `zone.sprayDamage` and
  the zone application log are computed with full retained deposit and no downwind shift,
  while the raster `sprayDeposit` is haircut. `standardCellWeatherFor`
  (`weather-field.ts#standardCellWeatherFor:372`) remains advisory/test-only
  (`src/farmbench/validity/authority-map.ts:112–117`).
- **Impact:** field weather and drift shift which *raster cells* receive spray, but not the
  zone-level burn the agent observes. Hail changes grid `q_day` quality but never a spray
  verdict.
- **Fix:** derive wind/direction from `sprayDecisionWeather`/`fieldWeather` in
  `crop-zone-commit.ts` case `'spray'` and pass `windMs` + state-derived `driftLossFactor` into
  `applySprayToZones`; feed the raster wind-haircut deposit back into `zone.sprayDamage` so the
  two truths agree.

## L1 [Low] Pest spillover is additive rather than a transfer, with a hard-coded wind alignment

- **Where:** `spatial-nutrients-spray-health.ts#spreadPestZoneToZone:1233–1252`;
  `crop-zone-commit.ts#applySpilloverProducer:1744–1787` (live from every D/E commit).
- **Evidence:** the helper only raises destination pressure (`to + hazard*draw*10`, `:1250–1251`);
  the source `pestLevel`/`diseaseLevel` is never debited, and `windAlignment01` is hard-coded to
  `0.5` at `:1766,1775`.
- **Impact:** pressure accumulates in all zones instead of moving; wind cannot redirect it.
- **Fix:** return a transfer pair and debit the source in the same commit; pass a state-derived
  wind alignment from field weather relative to the source→destination bearing.

## L2 [Low] A family of published helpers has no live caller

- **Where (all in `src/farmbench/engine/spatial-nutrients-spray-health.ts`):**
  `applyCropNutrientUptakeToCell:310`, `nutrientQualityByZone:429`,
  `cellSoilAfterWeather:443`, `waterloggingFactorForCell:451`,
  `waterloggingFactorForSoilCell:465`, `waterStressForCell:475`, `zoneLabelCheck:933`,
  `qDayForCell:1169`, `isRowCropId:1257`; plus `weather-field.ts#standardCellWeatherFor:372`.
- **Evidence:** exhaustive grep shows only definitions (and self-internal calls). Their math is
  duplicated in live code: `spatial/kernels.ts#nutrientCellTick:160` imports `burnFactorsForSoil`
  instead of calling `applyCropNutrientUptakeToCell`; `grid-tick.ts:1482` calls `qDayRollup`
  directly. `zoneLabelCheck` appears only as a name in `tools/input-schema-fallbacks.json`.
- **Impact:** docs describe these as participating in settlement; they are advisory and can
  drift from the live kernels.
- **Fix:** wire each into its named consumer (`nutrientCellTick`, `closeNightChunks`,
  `createSprayWorkOrder`) or mark it advisory and remove "live"/"enforces" wording from
  `lat.md/spatial-internals.md` and `lat.md/engine-support.md`.

## L3 [Low] Local nutrient and burn truth is not agent-observable

- **Where:** `tools/registry/observability.ts#getZoneDetail:1336–1371` omits `zoneSoils` N/P/K
  and `sprayDamage`; `tools/registry/observe.ts#get_soil_report:905–994` is lab-test history;
  `tools/registry/grid.ts#liveGridSummary:98–132` exposes moisture/qDay but not the
  zone N/P/K or spray-deposit layer.
- **Evidence:** the state is written (`crop-zone-commit.ts:1616–1660`) but no public read
  projects it. Only zone stress alerts (`zone-observability.ts:595–610`) and `lod.qDayByZone`
  hint at the local effect.
- **Impact:** the agent cannot directly confirm "only the worked half gained N/P/K and burned".
- **Fix:** add `zoneSoils.{nitrogen,phosphorus,potassium}KgHa`, `sprayDamage`, effective
  `workedFraction` and blocked-buffer count to `getZoneDetail` (and a roll-up to
  `get_field_status`).

## L4 [Low] Unknown manure species throws a harness-classified `TypeError`

- **Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyManureToZones:1039–1041`.
- **Evidence:** `throw new TypeError(...)` is classified by `tools/tool-codes.ts#classifyToolError`
  as `HARNESS_ERROR` at the dispatcher boundary rather than an agent validation rejection.
- **Fix:** throw a `FarmBenchValidationError` / registered domain code so the caller gets a
  rejection with a recovery hint.

---

## Verified working (source-verified)

- **Non-target zones keep their soil** — `applyFertilizerToZones:556–566`,
  `applyManureToZones:1081–1096`, `applySprayToZones:835–885` mutate only target zones.
- **Over-rate spray burn is local and settled** — `sprayDamageForDeposit:671–695` via
  `applySprayToZones:740` and `crop-operations.ts:1177`; rolled up by
  `field-zones.ts#rollupZoneScalars:291`.
- **Pest spillover is live** — `applySpilloverProducer` is returned by D/E zone commits
  (`crop-zone-commit.ts:1273,1284,1361,1387,1432,1494,…`).
- **Coverage rasterization is live and acres-exact** — `rasterizeOrderCoverage`
  (`work-orders.ts:1018–1035`) and the `workedFraction` cross-check (`:1272–1281`).
- **Idempotent zone commits and application logs persist** — `work-orders.ts#commitZone`,
  `crop-zone-commit.ts#writeZonePlots:1608–1665`.
- **Per-cell weather and hail are live in the grid tick** — `grid-tick.ts:940–947,1017–1022,1152–1167`.

## Resolved since prior audit

The previous report in this folder (`findings-and-fixes.md`, README dated before this re-run)
ranked six findings F1–F6. Re-verification against current source found **none resolved**:

- Prior F1 (setbacks recorded, not enforced) → still true; now **H2**.
- Prior F2 (`bufferMaskBlocked` test-only, fails open) → still true; folded into **H2**.
- Prior F3 (cell mask discarded at application) → still true; now **M1**.
- Prior F4 (pest spillover additive) → still true; now **L1**.
- Prior F5 (unknown species `TypeError`) → still true; now **L4**.
- Prior F6 (zone deposit helpers ignore weather) → still true; now **M2**.

One prior claim is **corrected** rather than resolved: the earlier report listed "the worked
fraction caps the applied rate" as verified working. Current source shows the fraction is
`1`/absent at every live call site (`crop-zone-commit.ts#zoneWorkedFraction:167–174`,
`scheduler/index.ts:2661`, no `workedFraction` tool argument), so the cap never changes a
production rate. That is now **H1**.

No fix artifacts were found in `src/` (no buffer overlay, no blocked-buffer count, no painted
partial-pass tool); the gap text in
`ux_playwright/specs/extra-prompts/spatial/02-partial-coverage-application-farmer.e2e.ts:62`
is a committed lead, not a source fix.

## Evidence labels

- **source-verified** — read in this checkout.
- **committed-artifact** — prior report / e2e spec, historical lead only.
- **not-runtime-probed** — no dispatcher/test execution (operator constraint).
