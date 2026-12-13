# Stage: advisory kernels

Design intent: `lat.md/spatial-internals.md#Cell kernels` describes per-cell kernels as pure functions and says `sprayDepositCell` is advisory-only with no live engine caller. The prompt asks that `sprayDepositCell` and a forged grid summary produce no settlement effects.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `get_grid_status` is a read-only tool (`src/farmbench/tools/registry/grid.ts:134-143`). |
| Reachable | Yes | status tool, phase `*`. |
| Executed | Partial | the grid tick calls the spray kernel (`src/farmbench/engine/spatial/grid-tick.ts:858-870`), contrary to the doc. |
| Effective | Advisory from the agent side | no tool accepts a spray deposit or kernel input; the tick derives it from persisted layers. |
| Observable/recoverable | Yes | grid status reports layers, checksum and dirty chunks. |
| Settled/durable | Yes | grid layers persist through the snapshot store (`src/farmbench/persistence/grid-snapshots.ts:160`). |
| Repeatable/economical | Yes | the kernel is deterministic per cell. |

## Per-stage trace

- **Spray kernel:** `sprayDepositCell` computes `deposit = rate × nozzle × drift` and tissue damage above 1.5x label (`src/farmbench/engine/spatial/kernels.ts:201-230`).
- **Live caller:** the grid tick reads the persisted `layers.sprayDeposit`, calls the kernel, writes `layers.sprayDeposit` and `layers.damage01`, and folds physical quality from `damage01` (`src/farmbench/engine/spatial/grid-tick.ts:856-876`).
- **Reserved wrapper:** `advanceSprayDeposit` delegates to the same kernel (`src/farmbench/engine/spatial/reserved-kernels.ts:102-114`); it is used only by the grid tick.
- **Agent surface:** no registry tool writes `sprayDeposit` or passes a kernel rate; the only exposure is `get_grid_status` (`readOnly: true`, `src/farmbench/tools/registry/grid.ts:137-200`).
- **Grid summary:** returns geometry, LOD/checksum telemetry, snapshot ids and dirty-chunk ids as data (`grid.ts:143-260`).
- **Sale redirect:** `cropSaleRedirectFor` returns a routing payload (`src/farmbench/tools/registry/market-sale-redirect.ts:24-70`); the `sell_product` handler uses it only to return `NO_SUCH_LOT`/`VALIDATION_ERROR`, never to post cash (`src/farmbench/tools/registry/markets.ts:967-978`).
- **Ledger/NAV:** none from any status/kernel preview.
- **Source symbol:** `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell`, `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState`.
- **Evidence class:** source-verified.

## Notes

A forged grid summary cannot price a settlement: `get_grid_status` is read-only. The kernel is not advisory in the grid tick (F-L2 doc drift), but the agent cannot supply its inputs, so there is no harvest path.
