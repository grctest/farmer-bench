# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that all layers
are live, or do most sit at seed values? Does closed quality change a decision?

## Contract (docs)

- `lat.md/spatial-realism.md#Grid truth` (line 23): 4 × 365 = 1,460 slices; Night closes
  quality; "Closed quality reaches scoring through `gridQualityFactorFor`".
- `lat.md/state-model.md#NAV views` (line 53): grid-enabled runs feed per-cell closed
  quality into NAV through `gridQualityFactorFor`.
- `lat.md/tool-plumbing.md#Grid observability tool#get_grid_status entry` (lines 109–113):
  `get_grid_status` pages grid rows and overlays coverage plus persisted dirty chunks.

## What works (source-verified)

- **Quality channels are settlement-live.** `runningDayQ` accumulates all six channels on
  every dirty cell (`grid-tick.ts:1200–1212`), Night `closeDayCell` writes `qDay`
  (1433–1438), and the roll-up is stored in canonical `state.gridQuality` (1733–1740).
  `gridQualityFactorFor` (`grid-tick.ts:274–287`) is called by
  `crop-completion-harvest.ts#applyHarvestCompletion:658`,
  `crop-completion.ts:1429` and `observe-views.ts:3003`, so a changed channel can change
  harvest value/NAV — it is not an advisory-only metric.
- **Bounded evidence exists on the engine side.** Each Night builds a `GridDayCloseReceipt`
  with per-channel means, fallback count, GDD weight, ET/precip totals and three sampled
  cells (`grid-tick.ts:135–169, 1488–1503`); `GridFieldStats` carries `qDayByZone`,
  `nutrientQByZone`, `fieldQDay` and checksums (199–213, 1741–1754). `gridLiveChecksum`
  (295–319) gives an immediate whole-world digest; snapshots are hash-verified
  (stage 5). `get_grid_status` surfaces `fieldQDay`, `qDayByZone`, `liveChecksum`,
  `lastNightClosed`, `lod.*`, `snapshotLayers` and dirty zones (`grid.ts:96–131, 214–241`).

## What is broken or missing

- **H2 (High):** 8 of 18 declared rasters (`emergence01`, `weedSeedbank01`, six `q*`) stay
  at their allocation seed value (0) for the whole default season because their only
  writer is gated behind `enableReservedKernels`, which no public producer sets (stage 3/7).
  A seed-1 year therefore shows "most layers live" only if you count the six *channels*
  (which do advance via `runningDayQ`); the six `q*` *rasters* and two reserved rasters are
  inert. The inventory overstates live coverage.
- **H1 (High):** none of the per-layer field/zone means, channel means or per-layer
  advancing status reaches the tool surface, so an agent cannot tell an advancing layer
  from a frozen one. `lastDayClose.channels` is computed but not returned by
  `liveGridSummary`; `snapshotLayers` returns names + checksums + dirty chunk ids only.
- **L1 (Low):** `liveGridSummary` calls `lastGridTickStats()` with **no world argument**
  (`grid.ts:96`), which returns the process-global `lastStats` (`grid-tick.ts:329–333`,
  assigned at 1859). `applyGridTickToState` also writes `world.lastStats`
  (`grid-tick.ts:1860`), and `lastGridTickStats(world)` exists for exactly this purpose.
  Under a concurrent season (`season/orchestration.ts#orchestrateSeason`,
  `MAX_PARALLEL_RUNS_CAP`), one session can read another run's `fieldQDay`/`qDayByZone`/
  `checksum`/LOD stats through `get_grid_status`.
- `farmbench smoke --seed 1` cannot provide any of this evidence: it is a clock-only test
  that creates no farm state, field or grid (`cli/commands/smoke.ts:31–79`).

## How to fix

1. H1: add the paged layer/channel block described in stage 1, with `advancing` status
   derived from `DEFAULT_ADVANCED_LAYERS` so a seed-only layer is explicitly labelled.
2. H2: enable reserved kernels by default (with a CLI switch) or remove the dormant names
   from `LAYER_NAMES`/hash/snapshot lists.
3. L1: change `grid.ts:96` to `lastGridTickStats(world)` (world is already in scope at
   `grid.ts:60`).

## Evidence note

Runtime behavior was **not re-probed**: no fixed-seed dispatcher/script probe and no tests
were executed per the operator constraint. The 1,460-slice settlement chain above is
source-verified through the cited callers; the "8 seed-only rasters" conclusion is derived
from the opt-in gate at `grid-tick.ts:1582/1223` plus the absence of any producer in
`src/farmbench/**`.
