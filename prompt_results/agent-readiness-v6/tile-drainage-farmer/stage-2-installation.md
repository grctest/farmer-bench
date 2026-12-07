# Stage 2 - Installation

Install tile on a field, paying the catalog-derived cost and persisting the drainage design.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `install_tile` registered once at order 19. |
| Reachable | Pass | `M/A/E`, real field, not already tiled, soil temperature > 0 C, enough cash. |
| Executed | Pass | Handler calls `installTile` and posts the ledger. |
| Effective | Partial | Tile record and cost persist; caller design args are ignored and the capital has no NAV asset. |
| Observable/recoverable | Pass | Already tiled, frozen ground, bad field and insufficient funds return specific validation codes. |
| Settled/durable | Partial | Ledger/cash agree; NAV does not include the tile capital. |
| Repeatable/economical | Fail for NAV | Full capital cost leaves NAV with no offsetting asset. |

## Trace

- **Tool/schema:** `install_tile` (`M/A/E`, `field_work`), reads `fieldId`/`field_id` (`src/farmbench/tools/registry/field-work.ts:1357-1365`).
- **Registration/availability:** order 19; no `available` predicate. The registry entry is `M/A/E`, not `*` as one prompt line suggests.
- **Handler:** validates field id, existence, not already tiled, soil temperature > 0 C; uses `DEFAULT_TILE_SYSTEM`; reports `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, fractions and conditions as `ignoredArgs` when supplied; prices `tileInstallationCostCents`; checks cash; posts `structures`/cash; writes drainage (`src/farmbench/tools/registry/field-work.ts:1363-1474`).
- **Engine mutation:** `installTile` validates the system and writes `tileInstalled: true` plus the tile design (`src/farmbench/engine/tile-drainage.ts:161-168`). `TILE_DESIGN_BOUNDS` are 5-60 m spacing, 0.3-3 m depth, 1-50 mm/day (`84-92`).
- **Scheduler/Night caller:** none; direct install.
- **Persisted state/invariants:** `field.drainage.tileInstalled`, `tile`, `tileCondition`, fractions and waterway condition; invariants enforce the design bounds (`src/farmbench/engine/state/invariants-extra.ts:1906-1913`).
- **Observation/alert:** status shows installed and next tool; work-window alerts name `install_tile`.
- **Ledger/NAV:** `structures` debit and cash credit (`field-work.ts:1435-1446`). `computeNav` does not read the `structures` ledger account; its structures bucket is `state.structures` + infrastructure + manure facilities (`src/farmbench/engine/scoring.ts:574-590`, `626-647`). The tile capital therefore reduces cash and NAV without an asset.
- **Source symbol:** `src/farmbench/engine/tile-drainage.ts#installTile`; `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`.
- **Evidence class:** source-verified.

## Stage result

Installation is technically live but the design surface is not: the handler always installs the default and only echoes the caller's design keys (IC-63-4). The capital treatment is the larger economic defect (IC-63-3).
