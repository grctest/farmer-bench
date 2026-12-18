# Stage 3 — Zone means (`qDayRollup`)

**Question (prompt §3.3):** drive `qDayRollup`; are zone means weighted by worked area or
acreage rather than a plain arithmetic mean of cells?

**Docs consulted:** `lat.md/spatial-internals.md#Cell nutrient and spray health` —
"`qDayRollup` averages cells per zone then weights zone means by acres, defaulting empty
inputs to 1"; `lat.md/spatial-realism.md#Parallel determinism and caching` — "Empty zone
strips are neutral (1) in `layers.ts#zoneMean`, matching `qDayRollup`";
`lat.md/engine-support.md#Zones and spatial readers`.

## What works (source-verified)

- `qDayRollup` (`src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1203-1227`)
  does exactly what the docs say: for each zone it takes the **arithmetic mean** of the cell
  values (`cells.reduce(...)/cells.length`, `:1214-1217`, rounded to 6 dp at `:1218`), and
  the **field** mean is `Σ(zoneMean × zoneAcres) / Σ zoneAcres` (`:1219-1225`). Empty inputs
  default to 1 (`:1215-1216`, `:1225`), so a small high-quality zone cannot outweigh a large
  low-quality one at the field level — the acreage weighting the persona checks is present.
- It is **live**, not a test helper. Call chain:
  `tick.ts#runTick → agronomy.ts:2261 → grid-tick.ts#applyGridTickToState:1570 →
  closeNightChunks:1326 → qDayRollup:1482`, whose `byZone`/`field` are committed to
  `state.gridQuality.fields[field.id].qDayByZone` / `.qDay` at `grid-tick.ts:1733-1740`.
- The acreage-weighted field mean is also consumed:
  `gridQualityFactorFor(state, fieldId)` (`grid-tick.ts:274-287`) reads `.qDay` and is used by
  settlement explain paths (`crop-completion.ts:1429`, `crop-completion-harvest.ts:658`,
  `observe-views.ts:3003`), while per-zone reads use `.qDayByZone`.

## What is broken or missing for an agent

- **Zone means are full-footprint arithmetic means, not worked-area means.** The live caller
  builds `cellsByZone[zone.id]` by mapping **every cell of the zone strip**
  (`grid-tick.ts:1473-1481`, from `zoneCells` built at `:1354-1380`). Because
  `layers.ts#allocFieldGrid` initialises `qDay` to `1` (`:189`) and the Night close skips
  cells with no samples (`:1430-1432`), untouched cells enter the mean at the neutral value
  1 and dilute the mean of worked cells. The helpers that *could* compute a worked-area mean
  exist — `coverage.ts#workedFraction` / `io.ts#workedMean` (`spatial-internals.md:57-59`) —
  but neither `qDayRollup` nor `closeNightChunks` calls them. A half-worked zone therefore
  reports a quality near 1 regardless of how badly the worked half burned, and the agent
  cannot see a "worked share" with the quality.
- **The `?? 0` fallback at `grid-tick.ts:1478` is misleading.** `qDay` is a `Float32Array`
  always filled with 1, so the fallback never fires in practice; a restored/partial snapshot
  would silently score missing cells as 0, not as the documented neutral 1.
- **Burn and nutrient summaries use the same full zone cells** (`burnReceiptForZones` at
  `grid-tick.ts:1383-1387`, `nutrientSums` at `:1390-1401`), so the "worked fraction" the
  agent could reconcile is not surfaced anywhere in the quality record.

## How to fix

1. Decide and document the contract: either (a) zone means must be worked-area means —
   pass only worked cells (or weights from `workedFraction`) into `qDayRollup`, extending its
   input with an optional `workedCellsByZone`/`weightsByZone`; or (b) keep the footprint mean
   but publish `workedCells`, `totalCells` and `workedFraction` per zone in
   `GridQualityField.qDayByZone` so the dilution is explicit and the agent can reweight.
2. Change `grid-tick.ts:1478` fallback from `?? 0` to `?? 1` (neutral) and add a comment that
   `qDay` is prefilled with 1 by `allocFieldGrid`.
3. Add a `get_grid_status` per-zone quality row carrying `{ qDay, workedFraction,
   burnedCells, closedCells }` so a zone change can be traced to the rollup inputs.

**Evidence:** source-verified — `qDayRollup:1203-1227`, live caller `closeNightChunks:1326 →
cellsByZone:1473-1481 → qDayRollup:1482 → state.gridQuality:1733-1740`, cell init
`layers.ts:189`, worked-area helpers `coverage.ts#workedFraction`, `io.ts#workedMean` (no live
rollup caller). No runtime probe.
