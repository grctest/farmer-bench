# Stage 6 — Clean-up

## Question

Are running accumulators and tick weights zeroed after the close so the next day cannot double-count?

## Intended contract (docs)

The kernel contract (`kernels.ts:227-231`) calls `accumulateQualityTick` once per tick and `closeDayCell` once at Night, which implies a per-day reset. `lat.md/spatial-realism.md#Grid truth` (lines 15–17) describes dirty chunks advanced on a fixed cadence, and `#Grid snapshots` (lines 25–29) says snapshots restore exact truth including dirty bits. `grid-tick.ts`'s clean-up block (`630-639`) is the implementation of that day boundary.

## What works

- The reset itself is explicit and complete for the six channels and three weights: after writing `qDay`, `closeNightChunks` sets each `runningDayQ` channel to 0, `tickWeight`, `tickWeightThermal`, `thermalUnweighted` and `thermalCount` to 0, then clears the chunk dirty bit (`grid-tick.ts:630-641`).
- Probe C (cellM 10, staged crop) confirmed post-close `running.water/nutrient/thermal/pest/physical/management` all 0, `weights.plain/thermal/thermalCount/thermalUnweighted` all 0, and `dirtyCount: 0`.
- Probe E (cellM 1) showed the same zeroing after a 52-chunk close, followed by a fresh morning tick starting at `plain0 = 1` — no double-count within that geometry.
- Fallow fields take a separate clean-up (`applyGridTickToState:752`, `entry.dirty.clearAll()`), so unplanted fields also shed stale dirty bits.

## What is broken or missing for an AI agent

- **At cellM 10 the reset happens on a freshly reallocated grid, not on the accumulated one.** Because `ensureFieldGrid` reallocates every tick (F1), the values zeroed at Night are already zero; the M/A/E samples were discarded earlier. Clean-up is therefore correct in isolation but destroys evidence of double-count protection — the agent cannot distinguish "closed and reset" from "never accumulated".
- **The clean-up is invisible.** Nothing in `get_grid_status`/`get_field_status`/`buildObservation` reports post-close accumulator state, so no agent can verify the day boundary was crossed cleanly.
- **Snapshot integrity does not cover the reset state.** `snapshotGrid` persists `tickWeight`, `runningDayQ` and `qDay` (`io.ts:62-65`) but the checksum covers only `LAYER_NAMES` (`71-74`), so tampering with the accumulators or `qDay` passes restore (probe G: qDay `1 → 1.5`, checksum unchanged, no throw).

## Fix

1. After the F1 geometry fix, add a two-day probe asserting `tickWeight[0]` goes 1→2→3 (M/A/E), resets to 0 at Night, then starts at 1 again the next morning, and that `qDay` differs across the two days when channel samples differ.
2. Include `accumulatorZeroed: boolean` and `dirtyClosed` in `GridFieldStats` and `get_grid_status` so the clean-up is observable.
3. Extend the snapshot checksum to cover `qDay`, `runningDayQ`, `tickWeight`, `tickWeightThermal`, `thermalUnweighted` and `thermalCount` (F7), and report a visible warning on legacy snapshots that restore with empty fallback arrays.

## Evidence citations

`src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:610-642` (reset `630-639`, dirty clear `641`), `#applyGridTickToState:751-767` (fallow clean-up), `#snapshotFieldGrid:914-927`; `src/farmbench/engine/spatial/io.ts#snapshotGrid:41-76`, `#restoreGrid:79-130`; `--seed 1` probe C `chronicle[3].entry` (all zero, `dirtyCount: 0`); probe D `entryIdentityPerTick`; probe E `perPhase` (`plain0` 1→2→3 then 0); probe G `checksumUnchangedAfterTamper: true`, `restoreThrew: null`.
