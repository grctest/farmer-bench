# Findings and fixes — zone-rollup farmer

**Verdict: READY-WITH-GAPS.** The cell→zone→field→growing-NAV chain is live, deterministic
and acreage-weighted at the field level. It is not yet agentic-ready for this lens: the
named acreage-weighted zone-scalar rollup is computed and discarded, the rollup never reaches
zoned harvest settlement, zone means dilute worked cells with neutral footprint cells, and
the values the agent can read do not reconcile with scored NAV.

**Severity counts: 2 High, 4 Medium, 3 Low (9 findings).** No runtime probe was run (operator
constraint); every finding is **source-verified** with a file/symbol pair and a live-caller
chain or an explicit no-caller ledger.

---

## F1 [High] `rollupZoneScalars` acreage weighting is computed then discarded

- **Where:** `src/farmbench/engine/field-zones.ts#rollupZoneScalars` (`:254-296`) — correct
  acres-weighted `weighted()` (`:258-271`) and progress (`:272-287`).
- **Caller chain:** `describeFieldZones` (`:528-564`, `scalars: rollupZoneScalars(zones)` at
  `:555`) ← `createFieldZones` (`:493-501`, checks only `described.zoneCount`) and
  `tools/registry/advanced-systems.ts#defineManagementZonesTool` (`:2743-2761`, returns only
  `zoneCount`, `headlandAcres`, `zones`). `get_management_zones` (`:2766+`) uses
  `describeManagementZoneSeam` (`crop-zones.ts:1618`) and never calls the helper.
- **Impact:** the exact acreage-weighted scalar rollup the lens asks about has **no consumer**
  and is not exposed through any tool; a small zone cannot dominate in a calculation nobody
  reads. This is the prompt's published-helper-with-no-caller defect.
- **Fix:** in `tools/registry/advanced-systems.ts` add `zoneScalars: described?.scalars` to the
  `defineManagementZonesTool` result, and in `get_management_zones` project a per-field
  `zoneScalars` block from `describeFieldZones(state, fieldId).fields[0].scalars`; or, if no
  consumer is intended, delete `rollupZoneScalars` and its `lat.md/spatial-realism.md#Field
  zones` mention.
- **Evidence:** source-verified file/symbol + chain above.

## F2 [High] Zoned harvest settlement ignores the closed zone quality

- **Where:** `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` (`:307-366`) and
  `src/farmbench/engine/crop-zones.ts#harvestZone` (grep: no `gridQuality`/`qDayByZone`).
- **Caller chain:** quality is committed by `agronomy.ts:2261 → grid-tick.ts#applyGridTickToState:1570
  → #closeNightChunks:1326 → qDayRollup:1482 → state.gridQuality:1733-1740`; scoring reads it
  via `zone-nav.ts#zoneCropValues:50-64 ← scoring.ts:1469 → defaultPricers:306 →
  scoreFarmRun:1291`. The harvest path above is a **separate** chain that never reads it;
  `gridQualityFactorFor` (`grid-tick.ts:274-287`) is only called from whole-field paths
  (`crop-completion.ts:1429`, `crop-completion-harvest.ts:658`, `observe-views.ts:3003`).
- **Impact:** changing a zone's quality moves the *standing* crop NAV but not the *harvested
  lot* value that realises it; the "rollup as an edge" cannot be observed in realised cash at
  the end of a 365-day year.
- **Fix:** import `gridQualityFactorFor` in `crop-zone-commit.ts` (and/or `crop-zones.ts`),
  multiply the zoned harvest quantity/value by
  `gridQualityFactorFor(state, field.id, zone.id)`, and record the factor in the settlement
  receipt; assert in `state/invariants-extra.ts` that the factor is in `[0,1]`.
- **Evidence:** source-verified file/symbol + both chains above.

## F3 [Medium] Zone means are full-footprint arithmetic means, not worked-area means

- **Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1214-1218`
  (plain cell mean) and its live caller `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:1473-1482`
  (`cellsByZone` maps every cell of the zone strip built at `:1354-1380`). `qDay` is prefilled
  with 1 (`spatial/layers.ts:189`) and no-sample cells are skipped (`:1430-1432`).
- **Caller chain:** `agronomy.ts:2261 → applyGridTickToState:1570 → closeNightChunks:1326 →
  qDayRollup:1482 → gridQuality.fields[fieldId].qDayByZone:1733-1740 → zone-nav.ts:50 →
  scoring.ts:1469`. `coverage.ts#workedFraction` / `io.ts#workedMean` exist but have no caller
  in this chain.
- **Impact:** a partially worked zone's quality is diluted toward 1 by untouched cells, so
  the agent cannot conclude that a burned/worked zone was priced at its worked-area quality.
  Field-level acreage weighting is correct; only the zone-level mean is affected.
- **Fix:** add optional `workedCellsByZone`/`weightsByZone` to `qDayRollup` and pass worked
  cells from the coverage mask; or keep the footprint mean but publish `workedFraction`,
  `closedCells`, `totalCells` per zone in `GridQualityField.qDayByZone` and a
  `get_grid_status` zone-quality row. Change the `?? 0` fallback at `grid-tick.ts:1478` to
  `?? 1`.
- **Evidence:** source-verified file/symbol + chain above.

## F4 [Medium] `qDayForCell` is a test-only duplicate with divergent defaults

- **Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1169-1195`;
  defaults `1/6` per channel at `:1181`; live close is
  `spatial/kernels.ts#closeDayCell:290-321` with `DEFAULT_SENSITIVITIES:324-331`
  (`.25/.2/.2/.15/.1/.1`) called at `grid-tick.ts:1433-1437`.
- **Caller chain:** only `tests/unit/engine/spatial-nutrients-spray-health.test.ts:34,435,518`
  and `tests/unit/engine/p1-spatial-realism.test.ts:51,277-296`; no `engine/`/`tools/` caller.
- **Impact:** a documented helper returns a different value than the settled cell quality
  when sensitivities are omitted, and has no live path — a published dead surface.
- **Fix:** make `qDayForCell` default from `DEFAULT_SENSITIVITIES` and delegate to
  `closeDayCell`, or remove the helper and its `lat.md/spatial-internals.md#Cell nutrient and
  spray health` sentence.
- **Evidence:** source-verified file/symbol + no-caller ledger above.

## F5 [Medium] Zone geometry: quality uses row strips, coverage uses column slices

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField:632-688` builds
  full-width **row** strips (`:676-685`); `src/farmbench/engine/scheduler/work-orders.ts#coverageColumnSlices:985-1009`
  builds **column** slices, used by `rasterizeOrderCoverage:1018-1024`.
- **Caller chain:** `zoneStripsForField ← closeNightChunks:1357` (quality means) and
  `coverageColumnSlices ← rasterizeOrderCoverage ← advanceWorkOrder` (worked area /
  `zoneProgress`). Both feed the same field's per-zone state.
- **Impact:** the cells that make a zone's `qDay` are not the cells a zone work order marks as
  worked, so per-zone quality and per-zone coverage/progress cannot be reconciled even with
  correct acreage weights — directly relevant to F3's worked-area question.
- **Fix:** introduce one canonical zone-cell layout in `spatial/grid.ts` used by both
  `zoneStripsForField` and `coverageColumnSlices` (and `zoneSoilRowsForField`/`planZoneOperation`),
  with a single largest-remainder authority; add an invariant that coverage and quality zone
  cell sets agree.
- **Evidence:** source-verified file/symbol + both chains above.

## F6 [Medium] Visible zone values and NAV use different valuation formulas

- **Where:** `src/farmbench/engine/zone-observability.ts#zoneGrowingLines:151-261` values via
  `refusedGrowingValueCents(zoneStand, zone.acres)` (`:138,189,214,230`) with **no** grid
  quality factor; the scored path `realism/zone-nav.ts#zoneCropValues:50-64` multiplies by
  `state.gridQuality.qDayByZone`. `get_grid_status`'s description
  (`tools/registry/grid.ts:143-144`) never names field quality although the response carries
  it (`:118-119`); `get_zone_detail` (`observability.ts:1339-1371`) has no quality/value line.
- **Caller chain:** `get_nav_breakdown:1448-1517 → zoneGrowingLines:1474-1477` (agent-visible)
  vs `scoreFarmRun:1291 → computeNav → defaultPricers.cropValues:306 →
  cropAssetValues:1469 → zoneCropValues` (scored). Also
  `computeDetailedNav:1922-1936` attaches the unadjusted zone lines while its comment claims
  they sum to `growingCrops`.
- **Impact:** the agent cannot reconcile the displayed zone lines with `totalCents`, and no
  preview/receipt shows the field-quality or NAV delta of a zone action. Orientation and
  stage 6 verification fail at the tool boundary even though the engine chain works.
- **Fix:** give `zoneGrowingLines` a `qualityFactor` column computed by
  `gridQualityFactorFor(state, field.id, zone.id)` and make its values match
  `zoneCropValues`; add `qDayByZone`/`zoneValueCents` to `get_zone_detail` and lift quality out
  of `get_grid_status.lod` into a documented top-level block with `asOf: {yearIndex, day}`;
  add a dry-run zone action preview/receipt showing `ΔfieldQDay` and `ΔNAV`.
- **Evidence:** source-verified file/symbol + both chains above.

## F7 [Low] Unvalued zone stand silently contributes zero

- **Where:** `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues:48` (`if (valuation ===
  undefined) continue;`), mirrored in `zone-observability.ts#zoneGrowingLines:169-175`.
- **Caller chain:** `zoneCropValues:17 → scoring.ts:1469 → defaultPricers:306 → scoreFarmRun:1291`.
- **Impact:** a live zone stand with missing valuation is indistinguishable from a zero-value
  zone; no notice/evidence row explains the omission to the agent.
- **Fix:** return a `skippedZones` list or emit a bounded `ZONE_VALUATION_MISSING` notice
  (field/zone/day) and project it into `get_zone_detail`; never label the omitted zone as 0.
- **Evidence:** source-verified file/symbol + chain above.

## F8 [Low] Empty zones are priced at quality 1, not treated as zero contribution

- **Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1215-1216`
  (empty cells → mean 1) and `:1219-1221` (missing acres → 0 weight but no notice);
  `zone-nav.ts:50-54` uses `qDayByZone ?? qDay` and treats non-finite as factor 1.
- **Caller chain:** `qDayRollup:1203 → grid-tick.ts:1482 → gridQuality:1733-1740 →
  zone-nav.ts:50 → scoring.ts:1469`.
- **Impact:** an empty or unsampled zone is valued at full quality rather than excluded; the
  agent sees no neutral-zero marker. `lat.md/spatial-realism.md#Parallel determinism and
  caching` documents the neutral-1 convention, so this is an explicit contract to document
  in the agent-facing tool, not necessarily a math error.
- **Fix:** publish a per-zone `sampled: false` / `neutral: true` flag beside `qDayByZone` in
  `get_grid_status` and `get_zone_detail`, and decide (then document) whether neutral means
  "full quality" or "excluded from the mean".
- **Evidence:** source-verified file/symbol + chain above.

## F9 [Low] Rollup cache is memo-only, bypassed by quality, and not bumped at Night

- **Where:** `src/farmbench/engine/spatial/parallel/rollup-cache.ts#createRollupCache:44-57`,
  `#markRollupDirty:79-85`, `#cachedZoneMean:153-170`, `#cachedFieldRollup:177-194`.
- **Caller chain:** `createRollupCache ← grid-tick.ts:350/globalRollupCache:202`;
  `markRollupDirty ← grid-tick.ts:1854-1857` and `notifyZoneCommits:210 ←
  scheduler/index.ts:1182`; `cachedZoneMean ← tools/registry/grid.ts:72` (moisture only);
  `cachedFieldRollup` has **no** live caller (tests only). The Night `qDay` write
  (`grid-tick.ts:1438`) does not set `rasterChanged` (`:1853`), and `qDayRollup` reads live
  bytes, not the cache.
- **Impact:** memoization does not change the weighting (good), but it also never participates
  in the NAV rollup, and a future quality cache reader would be stale after a Night close.
- **Fix:** either wire `cachedFieldRollup` into `get_grid_status`'s quality block and bump the
  cache after the Night close, or document it as moisture-only telemetry and mark quality
  readers `bypassedRollupCache: true`.
- **Evidence:** source-verified file/symbol + call ledger above.

---

## Verified working (source-verified, not findings)

- `qDayRollup` acreage-weights zone means into the field mean and is live at the Night close
  (`spatial-nutrients-spray-health.ts:1203-1227`; `grid-tick.ts:1482`).
- `zoneCropValues` is a live scoring authority (`authority-map.ts:71-78`; `scoring.ts:1469`)
  and falls back to the field stand on null with no double count (`zone-nav.ts:31-33`).
- `createRollupCache`/`markRollupDirty` are pure memo/invalidation — no math or hash change
  (`rollup-cache.ts:79-85`, `:167`).
- `rollupZoneScalars` *weights correctly*; its problem is no consumer (F1), not arithmetic.
- Non-cropped Night clears accumulators as well as dirty bits (`grid-tick.ts:1755-1766`), so a
  replanted crop does not blend the previous crop's `runningDayQ` into its close.

## Resolved since prior audit

The prior report in this folder (historical lead, re-verified against current source) claimed:

- **Prior F1 (`qDayForCell` test-only/divergent default)** — **still present** → F4 above;
  no fix landed in this checkout.
- **Prior F2 (row vs column zone geometry)** — **still present** → F5 above.
- **Prior F3 (zone quality not exposed to agent)** — **partially resolved**: `get_grid_status`
  now publishes `fieldQDay`/`qDayByZone` (`tools/registry/grid.ts:118-119`) and
  `get_nav_breakdown` publishes a `zones` section (`observability.ts:1474-1477`). Still broken:
  those values are hidden under `lod`, undescribed, and don't reconcile with NAV → F6.
- **Prior F4 (zone mean includes neutral untouched cells)** — **still present** → F3 above.
- **Prior F5 (unvalued zone stand silently zero)** — **still present** → F7 above.
- **Prior "verified working" claims** (live acreage-weighted `qDayRollup`, live
  `zoneCropValues`, memo-only cache) — **re-confirmed** against current source.
- Related historical lead from the cell-kernel e2e spec (non-cropped Night left
  accumulators uncleared) — **resolved** in current source: `grid-tick.ts:1755-1766` zeroes
  all six `runningDayQ` channels, both weight arrays and thermal arrays before clearing dirty
  bits. No finding raised.
