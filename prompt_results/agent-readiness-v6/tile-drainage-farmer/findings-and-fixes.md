# Findings and fixes - tile-drainage-farmer

Audit basis: fixed seed (e.g. `--seed 1`), ruleset `realism_v1`, default opening scenario, 365-day horizon. Source-only; runtime not re-probed.

| ID | Severity | Finding | Evidence | Fix | Regression scenarios |
|---|---|---|---|---|---|
| D-01 | Medium | Tile repair cost is capitalized to `structures` instead of expensed to `repairs`. | **source-verified**: `src/farmbench/tools/registry/infrastructure.ts:1066-1080` posts `{accountId:'structures', debit: costCents}` for `repair_tile`; every machinery repair posts to `repairs`. | Post the repair to `repairs` (debit) / `cash` (credit), keeping only the original installation on `structures`. | Positive: a tile repair lowers net income and leaves the structures asset unchanged. Negative: current code increases the structures asset for a repair. |
| TD-01/D-02 | Low | `install_tile` echoes caller design fields as ignored, always installs `DEFAULT_TILE_SYSTEM`, and never validates the caller's design against `TILE_DESIGN_BOUNDS`. | **source-verified**: `src/farmbench/tools/registry/field-work.ts:1423-1432`; `src/farmbench/engine/tile-drainage.ts#validateTileSystem` only sees the default. | Either accept and validate the caller design through `validateTileSystem`/`TILE_DESIGN_BOUNDS`, or remove those keys from the schema so the tool is honestly fixed-design. | Positive: an out-of-envelope `spacingM` returns a specific validation error. Negative: current code silently ignores it. |
| D-08 | Low | The auto-queued blowout repair is an unbound `construct` order. | **source-verified**: `src/farmbench/engine/agronomy-field-weather.ts:233-247` calls `createWorkOrder` with no machine/operator; `repair_tile` completes the matching order exactly once (`infrastructure.ts:1093-1115`). | Bind a capable machine/operator at creation or auto-activate the order, or make `repair_tile` the only advertised path and drop the queue. | Positive: the queued order activates without manual binding. Negative: it stays proposed until the agent repairs directly. |

## Resolved items re-checked (not re-reported)

- L-63-1: `projectFieldBlocks` populates drainage fields from `field.drainage` (stage 1).
- TD-03: `drainageNightEffects` has a live Night caller at `src/farmbench/engine/automation.ts#runNightAutomations` (stage 3).
- M-63-1: no longer reproduces - a direct `repair_tile` completes the blown run and the matching order exactly once (stage 4).
