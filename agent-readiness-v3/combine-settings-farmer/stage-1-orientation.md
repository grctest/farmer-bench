# Stage 1 — Orientation

## Intended behavior

The agent must see machine condition, settings, and harvest readiness before tuning. `lat.md/tool-catalog#Tool catalog#Observation and memory` and `lat.md/tool-domains#Tool domains#Registry groups` describe the observation tools; `lat.md/tools#Agent tools#Observations` states that `buildObservation` projects field and machine truth without leaking hidden state. `lat.md/crop-operations#Crop operations#Harvest losses and field history` frames combine settings, headers, and rocks as the loss inputs.

## What works now

- `get_field_status` is exposed (`phase: '*'`, `src/farmbench/tools/registry/observability.ts:91-205`). On seed 1 it returns `F-001` (40 ac) with `trafficable`, `soilWaterMm`, `soilTempC`, `gddAccrued`, `crop: {id, stage}`, `fieldHistory`, and zone data. A stand at `stage: 'mature'` is the harvest-ready signal (probe-confirmed at run day 173).
- `get_machinery_status` is exposed (`src/farmbench/tools/registry/machinery.ts:143-215`). It returns the real fleet with `condition`, `engineHours`, `hoursUntilService`, `grounded`, `delivered`, `readyTick`, `partsStatus`, `fuelTankL`, `winterDiesel`, `calibrationDays`, `attachmentId`, and `headerId`. `combine_class7` arrives at condition 60.
- `buildObservation` publishes work-window alerts (`src/farmbench/engine/observe.ts:933`) and paused-order recovery notices, so a stalled harvest order has an explicit path.

## What is broken or missing now

- `get_field_status` does **not** return `field.stoneLoad` (rows built at `observability.ts:158-192`). The only place `stoneLoad` reaches an agent is a planting warning in `src/farmbench/tools/registry-work-order-planting.ts:634-637`. A harvest-loss minimalist therefore cannot see rock presence when deciding whether to harvest or engage a trap. (N-02, N-03)
- `get_field_status` returns `crop.stage` and `gddAccrued` but no estimated field harvest moisture or test weight, the two inputs that drive grade and moisture-coupled loss. The agent must infer timing from raw GDD/weather. (N-03)
- `get_machinery_status` returns `headerId` and `calibrationDays` but omits the machine's `combineSettings` seam and `rockTrap.engaged` (`machinery.ts:185-211`; seams declared at `src/farmbench/engine/state/land-state.ts:59-61`). There is no `get_combine_status`-style tool. The agent cannot read back the settings it tuned or whether a trap is engaged. (N-03)
- Work windows are not part of the default observation: `manage_work_windows` is opt-in (`src/farmbench/tools/registry/work-windows.ts:22-61`), and `assessWorkWindow` returns neutral `open` values without the seam (`src/farmbench/engine/work-windows.ts:101-137`). (N-04)

## Exact fixes

1. Add `stoneLoad` and an estimated `harvestMoisturePct`/`testWeight` to the `get_field_status` row object in `src/farmbench/tools/registry/observability.ts:158-192`, reusing `estimateFieldHarvestMoisture*` (`src/farmbench/engine/harvest-moisture.ts:24,130`) so the rock and timing levers have visible inputs.
2. Add `combineSettings` and `rockTrap` (engaged flag) to the `get_machinery_status` machine projection in `src/farmbench/tools/registry/machinery.ts:185-211` so tuning is observable.
3. Either auto-enable the work-window seam for standard runs or surface a clear "work windows disabled" hint; see stage 5.
