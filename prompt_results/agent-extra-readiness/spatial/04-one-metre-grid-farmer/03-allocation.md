# Stage 3 — Allocation

**Question:** drive `allocFieldGrid`; are rasters really allocated per layer, or only described as a no-op
helper?

## What works (source-verified)

- `src/farmbench/engine/spatial/layers.ts#allocFieldGrid` (:161–193) allocates a `Float32Array(grid.cells)`
  for every one of the 18 `LAYER_NAMES` (:35), fills N/P/K/pH/OM/moisture from `AllocSoils`, allocates one
  `Float32Array` per `QUALITY_CHANNELS` (:22) running-day accumulator, plus `tickWeight`,
  `tickWeightThermal` and `qDay` (filled 1). This is real storage, not a helper description.
- **Live caller 1 — the live tick.** `grid-tick#ensureFieldGrid` (:729, call at :768) runs the LOD guard
  (`decideLOD`/`enforceLOD`) then `allocFieldGrid` + `seedSoils`. Its caller
  `grid-tick#applyGridTickToState` (:1570, call at :1603) is invoked from
  `src/farmbench/engine/agronomy.ts:2257–2265`, inside the `agronomy` TickSystem returned state. Chain:
  `facade#endPhase` → `tick#runTick:102–104` → `systems#createStandardSystems` agronomy slot
  (`systems.ts:175–181`, gridWorld passed) → `applyGridTickToState` → `ensureFieldGrid` → `allocFieldGrid`.
- **Live caller 2 — snapshot restore.** `src/farmbench/engine/spatial/io.ts#restoreGrid` calls
  `allocFieldGrid` at :134 before validating/restoring arrays; chain from
  `grid-tick#restoreFieldGrid` / `dispatcher#createSession` grid snapshot replay (:431–434).
- `#seedSoils` (:201–223) then draws per-cell N and moisture noise keyed by `(grid.soil, day 0,
  chunkPhase, cellRngIndex + salt)` — never by iteration order (see `04-deterministic-addressing.md`).
- Confirmed against `lat.md/spatial-realism.md#Grid truth` ("allocates storage", "advanced by
  `applyGridTickToState`") and `lat.md/spatial-internals.md#Grid IO` ("allocates fresh rasters with
  `allocFieldGrid`" on restore).

## What is broken / missing for an AI agent

- **Rasters are not allocated at scenario build.** `scenario.ts#buildGridRefForField` is a ref only
  (:503–505); allocation happens on the first live grid tick. Consequence: `get_grid_status.liveGrid` is
  `null` until the agent ends a phase (see `01-orientation.md`). The prior audit headline "allocFieldGrid
  called by the live tick and restore" is correct and still holds; it is not a defect, but it means the
  agent's first observation cannot verify allocation before acting.
- **Allocation is idempotent per world/seed/LOD** (`ensureFieldGrid` :760–767 returns existing entry when
  `cellM` and cell count match), so repeated ticks do not reallocate — good for determinism, but there is no
  tool-visible "allocated on tick N" stamp; the agent sees only the checksum and `lastNightClosed`.

## How to fix

- If orientation must be authoritative before any action, either call `ensureFieldGrid` from
  `buildStartingState` (with the run seed) or return an explicit `allocated: false, reason:
  'no-grid-tick-yet'` from `liveGridSummary` instead of bare `null`.

## Evidence chain

`agronomy.ts:2261` → `grid-tick.ts#applyGridTickToState:1603` → `#ensureFieldGrid:768` →
`layers.ts#allocFieldGrid:161`; `io.ts#restoreGrid:134`. **source-verified**.
