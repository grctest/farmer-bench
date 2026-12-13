# Stage 3 — Allocation

Question: drive `allocFieldGrid`; are rasters really allocated per layer, or only described as a no-op helper?

## Source evidence

`allocFieldGrid` (`src/farmbench/engine/spatial/layers.ts:101-134`) constructs a `GridRef` and a `Float32Array` for every name in `LAYER_NAMES` (18 layers), fills N/P/K/pH/OM/moisture from `AllocSoils`, allocates `tickWeight`, `tickWeightThermal`, one `runningDayQ` array per quality channel and a `qDay` array initialized to 1.

Live callers:

- `src/farmbench/engine/spatial/grid-tick.ts:481` inside `ensureFieldGrid`, reached from `applyGridTickToState` on the first tick of every grid-enabled field (agronomy tick, `agronomy.ts:2219`).
- `src/farmbench/engine/spatial/io.ts:137` inside `restoreGrid` for snapshot restore.

It is not a no-op helper: allocation happens on the live path. Rasters live in the run-scoped `GridWorld` store keyed by `seed::fieldId` (`grid-tick.ts#storeKey`), not in canonical `FarmState`.

## What is missing

- Allocation seeds from `field.soil`, not from `field.zoneSoils` (`allocSoilsForField`, `grid-tick.ts:355-367`). Zone-specific soil truth is lost at allocation and never resynced (N/P/K), which is the same disconnect found in the burn-threshold audit.
- The grid store is not canonical state; a replay must restore it from snapshots or rebuild it, which is the grid-snapshot audit's concern.

## Assessment

Allocation is live and per-layer. The seed source is the field scalar, not zones.

Runtime behavior: **not re-probed**.
