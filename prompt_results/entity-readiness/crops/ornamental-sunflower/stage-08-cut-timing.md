# Stage 08 — Harvest timing: right, too early, too late

**Stage verdict:** Partially functional (F-05 Medium, F-04 Medium, F-03 Medium).
**Evidence class:** source-verified. No runtime probe.

## Scope

Verify that the cut window is derived from persisted GDD/stage, published in
`get_field_status`, that too-early and too-late cuts are priced, and that no
grain moisture / test weight / combine loss is applied.

## Trace

| Element | Detail | Evidence |
|---|---|---|
| Cut gate | `src/farmbench/engine/flower-contract.ts#flowerHarvestReady` = `stage === 'flowering'` AND `cutsThisYear < expectedCutsPerYear` AND in a catalog window; `#flowerCutWindowAllows` converts month/day windows to run days | source-verified |
| Stage gate | `src/farmbench/engine/phenology.ts#stageForStandGdd`, `#flowerStandHarvestReady` | source-verified |
| Booking gate | `src/farmbench/tools/registry-work-order-harvest.ts` uses `flowerStandHarvestReady` for flower stands → `CROP_NOT_MATURE` when not flowering / outside / exhausted | source-verified |
| Completion gate | `crop-completion.ts#applyFlowerHarvestCompletion` re-checks `flowerStandHarvestReady`; throws if the stand has since failed/closed | source-verified |
| Window disclosure | **Not published**: `get_crop_guide` has no `cutting` block; `harvestWindow` is null for `kind: 'months'`; `get_field_status` shows only `flowerCutting` counters and a `gddToNextCut` that uses the full target (F-04, F-05) | source-verified |
| Early cut | Blocked by the stage gate (stand cannot be `flowering` before 360 GDD) | source-verified |
| Late cut | Window closes after each window; `daysDelayed` derives from cumulative `growthGdd` crossing 0.95×target and is passed to `flowerHarvestGrade` (`delayedDays * 4` penalty) | source-verified |
| Forecast | `get_weather_forecast` is a separate tool; not embedded in the cut-window readout | source-verified |
| Moisture / test weight | `harvestQualityOverlay` returns `moisturePct: null`, `testWeight: null`; `harvestToInventory` is called with `moisturePct: null`, `testWeight: null` | source-verified |
| Observation | `get_field_status` `flowerCutting.enablingTool: 'harvest_field'` | source-verified |

## Verified reality

- The bloom gate is persisted-state-derived and shared by booking, zone
  fan-out and completion.
- Cutting too early is structurally impossible; cutting too late is bounded by
  the closing window and a GDD delay penalty once the stand crosses the
  maturity ordinal.
- No grain moisture/test-weight/combine logic touches the cut lot.
- The authoritative cut window dates are hidden from the agent (F-05); the
  "GDD to next cut" readout is off by 2× (F-04); the bloom projection is stale
  after the first cut (F-03).

## Findings

- F-05 (Medium) — cut windows not exposed.
- F-04 (Medium) — `gddToNextCut` basis wrong.
- F-03 (Medium) — projection not recomputed.
