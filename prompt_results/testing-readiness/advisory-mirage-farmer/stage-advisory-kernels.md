# Stage: advisory kernels and grid summary

Design intent: `lat.md/spatial-internals.md#Cell kernels` distinguishes advisory kernels from live system kernels, and the prompt says a forged grid summary must not produce settlement effects.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `get_grid_status` (`src/farmbench/tools/registry/grid.ts:138`). |
| Reachable | Yes | phase `*`. |
| Executed | Yes | read-only projection. |
| Effective | **Partial** | grid summary is read-only, but `sprayDepositCell` is called live. |
| Observable/recoverable | Yes | status fields. |
| Settled/durable | Yes | grid tick writes layers. |
| Repeatable/economical | Yes | deterministic per tick. |

## Per-stage trace

- **Grid summary:** `get_grid_status` is `readOnly: true` (`src/farmbench/tools/registry/grid.ts:142`) and only reads `gridEntryFor`, `gridLiveChecksum`, `gridMoistureMean` and persisted snapshots (`:61-133`). A forged summary cannot price a settlement.
- **Spatial kernel:** `sprayDepositCell` computes `deposit = rate × nozzleCoverage × driftRetention` and damage above 1.5x label (`src/farmbench/engine/spatial/kernels.ts:201`).
- **Documentation claim:** `lat.md/spatial-internals.md#Cell kernels` says `sprayDepositCell` "is advisory-only — no live engine system calls it".
- **Code reality:** `src/farmbench/engine/spatial/grid-tick.ts:785-794` calls it and writes `layers.sprayDeposit[cellIndex]` and `layers.damage01[cellIndex]`, which feed `physicalQuality` and the quality accumulator (`:795-806`). It is also reached from `reserved-kernels.ts:109`.
- **Ledger/NAV:** the damage layer changes field/crop quality, which feeds yield and therefore sale value.
- **Source symbol:** `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell`, `src/farmbench/engine/spatial/grid-tick.ts`.
- **Evidence class:** source-verified.

## Notes

The grid summary half is fully functional (read-only). The kernel half is not: an advisory-labelled kernel is live. F-M1.
