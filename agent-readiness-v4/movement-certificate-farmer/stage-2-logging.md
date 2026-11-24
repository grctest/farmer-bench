# Stage 2 — Logging (v4)

**Intended behavior (lat.md).** Appends are bounded and paginated with a hard cap, and purchase movements seed the arrival clock (`lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail#Cohort and animal limits`).

**Works now.** `appendHerdMovement` (`src/farmbench/engine/livestock-movements.ts#appendHerdMovement`) validates input, stamps origin/destination/certificate/animal ids and bounds history to `HERD_MOVEMENT_CAP = 256` by archiving the oldest. `get_livestock_movements` pages correctly via `movementPage`. `buyLivestock` writes a `purchase` movement (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1138-1197`) that drives the arrival block. The 300-append/paging result from v3 was **source-verified, runtime not re-probed**.

**Broken / missing.** The dead duplicate `MOVEMENT_RECORD_CAP = 256` still exists at `src/farmbench/engine/livestock-cohorts.ts:74` with no callers (MVC-9), and `lat.md/nutrient-herd-detail` still links the dead constant.

**Exact fix.** Delete the dead constant or make it the single source used by both append and observation; update the lat.md link.
