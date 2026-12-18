# Findings and fixes — burn-threshold farmer

Verdict **READY-WITH-GAPS**: the burn math is one shared, per-cell authority and never mean-dilutes
unworked cells, but the agent cannot observe the burn, the partial-coverage cap is inert, and the
realized zoned harvest ignores the per-cell quality debit.

Every finding cites a file/symbol pair and its live-caller chain. Per operator instruction the
fixed-seed dispatcher probe and all tests were **not** run; no runtime behavior was re-probed.
Severity counts: **1 High, 2 Medium, 4 Low** (L4 informational).

---

## H1 [High] Zoned harvest settlement ignores closed per-cell quality

- **Where:** `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` (lines 307+) and the
  harvest case of `#applyZoneDECommit` (lines 1061-1076). No `gridQualityFactorFor` call exists in
  this module; `agronomy.ts#createAgronomySystem` calls `crop-zones.ts#advanceAllZones` (line 2124)
  with no `quality` input, so `#advanceZoneTick` defaults `nutrientQuality: 1` (crop-zones.ts:802).
- **Live-caller chain:** `spray_field`/`fertilise_field` → `scheduler/index.ts#advanceWorkOrder`
  D/E commit → `crop-zone-commit.ts#applyZoneDECommit` → `settleZonedHarvest` → `harvestZone`
  → zone `CommodityLot` → NAV. The grid quality (`state.gridQuality.fields[].qDayByZone`) is
  written by `spatial/grid-tick.ts#closeNightChunks` (line 1482) but never read on this chain.
- **Effect:** a burned cell lowers `qDayByZone` and therefore the growing-book NAV
  (`engine/realism/zone-nav.ts#zoneCropValues`, lines 34-64), but the harvested lot's
  `cumulativeQuality`/`biologicalYieldPerAcre`/grade are unchanged. Whole-field paths
  (`crop-completion-harvest.ts:658`, `crop-completion.ts:1429`) *do* apply `gridQualityFactorFor`,
  so realism and scalar rulesets disagree at settlement. The persona's profit edge from correct burn
  thresholds is invisible in realized revenue.
- **Fix:** in `settleZonedHarvest`, compute
  `const gridFactor = gridQualityFactorFor(state, field.id, zone.id)` and scale the stand used by
  `harvestQualityOverlay`/`harvestZone` exactly as `crop-completion-harvest.ts:658-674` does
  (`cumulativeQuality`, `biologicalYieldPerAcre`). Alternatively pass each zone's closed
  `nutrientQuality` through the `quality` input of `advanceAllZones` so zone stands accumulate the
  burn in-season. Add a fixed-seed regression comparing burned vs unburned zone lot value.
- **Evidence:** source-verified (symbols + live chain above).

---

## M1 [Medium] No agent-visible per-cell burn/nutrient/spray/qDay readout

- **Where:** `src/farmbench/tools/registry/observability.ts#get_zone_detail` (lines 1322-1329)
  fabricates `cells = Array.from({length: totalCells}, (_, i) => ({cellIdx: i, zoneId}))` over the
  whole field; `#get_field_status` (lines 549-599) exposes only whole-field soil scalars + zone
  summaries; `src/farmbench/tools/registry/grid.ts#gridToolEntries` (lines 98-131) exposes cellM,
  strips and `fieldQDay`/`qDayByZone` but no `burn`.
- **Live-caller chain:** `observeToolEntries` / `gridToolEntries` → dispatcher → agent. `buildObservation`
  (`engine/observe.ts#buildObservation`, line 4013) has no spatial cell projection. The burn receipt
  `grid-tick.ts#GridBurnReceipt` has **zero** readers under `src/farmbench/tools/`. The only burn/
  application view is the human dashboard `_elysia/app/src/sessions/observation.ts#applicationReceipts`
  (lines 4843-4884), not an agent tool.
- **Effect:** stage 1 and 8 of the persona ("watch for burn flags", "produce evidence") cannot be
  done through the public tool surface; the guarantee is unobservable to the agent.
- **Fix:** extend `#get_zone_detail` to paginate the zone's real cells (from
  `spatial/grid-tick.ts#zoneStripsForField` / `spatial/coverage.ts#coverageMetadata`) with per-cell
  `nitrogenKgHa/phosphorusKgHa/potassiumKgHa`, `sprayDeposit`, `damage01`, `qDay`, and add a per-zone
  `burn` block (`burnedCells`, `floorCells`, `worstFactor`) from `state.gridQuality` to
  `#get_grid_status`. Add `enablingTool: 'get_zone_detail'/'get_grid_status'` hints.
- **Evidence:** source-verified; partially resolves prior F1/F2, which remain open.

---

## M2 [Medium] Partial-coverage rate cap is inert in tool-driven work orders

- **Where:** `src/farmbench/engine/crop-zone-commit.ts#zoneWorkedFraction` (lines 167-174) returns
  `order.zoneProgress[zoneId]/100`; the D/E commit fires only from `scheduler/index.ts:1140` over
  `work-orders.ts#newlyCompletedZones` (line 1363), i.e. at 100% progress, so the fraction is always 1.
- **Live-caller chain:** work order → `scheduler/index.ts#advanceWorkOrder` → `#applyZoneDECommit`
  (`applyFertilizerToZones:1413`, `applySprayToZones:1445`, `applyManureToZones:195`) →
  `coverageCappedRate` (`spatial-nutrients-spray-health.ts:488`, line 540/820/1031), which receives 1.
  The mask-based `spatial/coverage.ts#workedFraction` (line 156) is used only for
  `work-orders.ts:1272` coverage invariants, not for the application rate.
- **Effect:** the documented "2× rate over half a field is capped at full-rate equivalent on the
  covered half" never fires in production. No-dilution still holds via `targetZoneIds: [zoneId]`
  isolation and neutral qDay=1 on unworked cells (`spatial/layers.ts:189`), so the outcome is safe,
  but the persona cannot reproduce a half-field high-rate pass through tools. The dashboard parity
  view (`_elysia/.../observation.ts:4858-4880`) always reports `parity: 'match'`.
- **Fix:** derive `workedFraction` from `coverageMetadata(order.coverage.mask).workedFraction`
  instead of `zoneProgress/100` in `#applyZoneDECommit`, or document that zone-complete commit makes
  `#coverageCappedRate` a no-op and add a live partial-application tool path if the guarantee is
  intended to be exercised. Add a fixed-seed dispatcher-level parity assertion.
- **Evidence:** source-verified.

---

## L1 [Low] Doc-named helpers have no live caller (dead duplicates)

- **Where:** `spatial-nutrients-spray-health.ts#qDayForCell` (line 1169), `#applyCropNutrientUptakeToCell`
  (line 310), `#nutrientQualityByZone` (line 429). Whole-`src` grep shows only definitions;
  `qDayForCell` is called only in tests (`spatial-nutrients-spray-health.test.ts:435`,
  `p1-spatial-realism.test.ts:277`). The live Night close uses `spatial/kernels.ts#closeDayCell`
  (grid-tick.ts:1433), not `qDayForCell`.
- **Effect:** `lat.md/spatial-internals.md#Cell nutrient and spray health` presents these as live
  ("drawing demand", "aggregate cell quality"), so a source-reading agent could rely on a seam that
  never runs. No numeric divergence today because the live kernel uses the same constants, but it is
  dead surface.
- **Fix:** wire `qDayForCell` into the close or delete it and its doc line; delete or give callers to
  `applyCropNutrientUptakeToCell` and `nutrientQualityByZone`.
- **Evidence:** source-verified (grep of `src/**`).

---

## L2 [Low] `spatialNutrientSprayThresholdTable` is dashboard-only

- **Where:** `spatial-nutrients-spray-health.ts#spatialNutrientSprayThresholdTable` (lines 110-185);
  sole caller `_elysia/app/src/sessions/observation.ts:5166`. No caller in `engine/` or `tools/`.
- **Effect:** the authoritative burn/spray threshold table is not on the agent tool surface; the
  agent can only learn the thresholds from `lat.md` or the human dashboard. The `legacySource`
  strings name `crop-nutrients.ts phosphorusBurn/potassiumBurn`, which no longer exist (the scalar
  path delegates to `burnFactorsForSoil` at `crop-nutrients.ts:284`) — stale provenance prose.
- **Fix:** publish the table through an `observe` tool (or `get_grid_status`); rebuild `legacySource`
  strings from the constants and flag P/K as recalibrated.
- **Evidence:** source-verified (whole-repo grep).

---

## L3 [Low] Agent-facing docs omit the grid-ref+zones gate; internals doc is stale

- **Where:** `tools/registry/field-work.ts#spray_field` (description lines 374-376) and
  `#fertilise_field` (lines 593-595) / `#ZONE_WORK_HINT` (280-281) never state that per-cell burn
  thresholds require a field carrying both a grid ref and zones, or that LOD can downgrade cellM.
  The gate is `spatial/grid-tick.ts#gridTickEnabled` (lines 606-610), documented only in
  `lat.md/spatial-realism.md:5`, `spatial-internals.md:5`, `crops.md:21`.
  Separately, `lat.md/spatial-internals.md:15` claims `sprayDepositCell` is "advisory-only — no live
  engine system calls it", but `grid-tick.ts:1146` calls it and `crop-zone-commit.ts:1599` seeds the
  deposit raster from spray work orders. **Resolved since prior audit** for the call claim; the doc
  text is now wrong.
- **Effect:** agent cannot tell from tool descriptions when the cell guarantee applies; a
  source-reading agent is misled about spray deposit liveness.
- **Fix:** append the gate/LOD sentence to `ZONE_WORK_HINT` and `get_zone_detail` description; update
  `lat.md/spatial-internals.md:15` to describe the live grid-tick call and zone-commit deposit writer.
- **Evidence:** source-verified + committed-artifact (`lat.md`).

---

## L4 [Low / informational] P/K constants are recalibrated, not legacy-identical

- **Where:** `spatial-nutrients-spray-health.ts#PK_BURN_RATIO_TRIGGER` (25) and
  `#PK_BURN_MIN_SOIL_KGHA` (1500) vs the historical whole-field `10x / 2000 kg/ha` pair stated in the
  constant comment (lines 75-79). N (1.4/0.25/0.3) and spray (1.5/0.4/0.5) match the legacy
  magnitudes exactly (`lat.md/spatial-internals.md#Cell nutrient and spray health`).
- **Effect:** no drift — both scalar (`crop-nutrients.ts:284`) and cell (`kernels.ts:160`) paths now
  call the same `burnFactorsForSoil`, and `calibration.json` registers the recalibrated values — but
  a literal "matches legacy scalars exactly" claim is false for P/K. The header's calibration-review
  flag is not enforced anywhere (`validity/authority-map.ts` does not register these constants).
- **Fix:** label the P/K row "recalibrated" in the threshold table and docs; add authority-map /
  calibration-review enforcement if retune governance is required.
- **Evidence:** source-verified + committed-artifact (`calibration.json`).

---

## Verified working (no finding)

- **source-verified** one burn authority: `crop-nutrients.ts#applyCropNutrientUptake:284`,
  `spatial/kernels.ts#nutrientCellTick:160`, `spatial/grid-tick.ts#burnReceiptForZones:1277` all call
  `burnFactorsForSoil`; magnitudes pinned by constants and `calibration.json`.
- **source-verified** tool-reachable cell path: work order → `scheduler/index.ts#advanceWorkOrder` →
  `crop-zone-commit.ts#applyZoneDECommit` → zone application → `queueZoneCommitDelta` → grid tick →
  per-cell burn → `qDayRollup` (`grid-tick.ts:1482`).
- **source-verified** no mean-dilution: target zones only; unworked cells keep `qDay = 1`
  (`spatial/layers.ts#allocFieldGrid:189`). Committed half-field test
  (`tests/unit/engine/zone-commit-grid-delta.test.ts:187`) pins burn on the worked strip and neutral
  untouched zone.
- **source-verified** `sprayDamageForDeposit` (`spatial-nutrients-spray-health.ts:671`) is live via
  `crop-operations.ts:1177` and `sprayOutcomeForCell` → `applySprayToZones` (line 1445), with deposit
  written to cell rasters via `crop-zone-commit.ts:1599`.
- **source-verified** default seed 1 fields carry zones + gridRef (`scenario.ts:729-750`), so the
  grid gate is satisfied without opt-in.

## Resolved since prior audit

- Prior **F5** (no half-field parity test) — resolved: `zone-commit-grid-delta.test.ts` added.
- Prior **F3** (threshold table test only checks presence) — resolved/strengthened:
  `spatial-nutrients-spray-health.test.ts:84-104` pins constants and table values.
- Prior suspected dead seam (zone/cell overloads never reach a tool-driven application) — resolved:
  zone helpers are live via the scheduler D/E commit and write cell rasters.
- Prior **F1/F2/F4** remain open and are re-verified above as M1/L3.
