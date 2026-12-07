# Stage 4 - Hashing

Change one non-moisture layer; does the cell checksum change, proving the hash covers it?

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | `get_grid_status` (`checksum`, `liveChecksum`) |
| Registration/availability | always |
| Handler | `hashCells(grid, LAYER_NAMES.map(...))` |
| Engine mutation | none (hash read) |
| Scheduler/Night caller | `refreshChecksum` at Night; `gridLiveChecksum` on read |
| Persisted state/invariants | archive checksum over rasters; checksumV2 over all persisted arrays |
| Observation/alert | checksum changes when any raster layer changes |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/spatial/grid-tick.ts#refreshChecksum` (line 496), `#gridLiveChecksum` (line 250); `src/farmbench/engine/spatial/io.ts#gridSnapshotChecksumV2` (line 66) |
| Evidence class | source-verified |

## Trace

Both the archive checksum and the live checksum hash every `LAYER_NAMES` raster (`grid-tick.ts:261-264`, `:497-500`), so changing `nitrogenKgHa`, `sprayDeposit`, `damage01`, etc. changes the digest. They do **not** cover `tickWeight`, `runningDayQ` or `qDay`; `checksumV2` (`io.ts:66-79`) covers those but is only produced/consumed in persistence, not exposed live (LI-3).

Result: **functional** for the 18 raster layers; partial for weights/accumulators/qDay.
