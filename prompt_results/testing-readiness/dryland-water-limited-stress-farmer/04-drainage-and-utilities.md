# 04 — Drainage and utilities

**Docs:** `lat.md/land-water.md#Tile drainage and farm utilities`. **Source:** `engine/tile-drainage.ts`, `engine/infrastructure-assets.ts#infrastructureBlocksField`, `engine/power-system.ts`, `tools/registry/infrastructure.ts`, `tools/registry/field-work.ts:971-973` (`install_tile`), `tools/registry/water-operations.ts:152` (`setDrainageOutlet`). Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| `install_tile` | registered in `registry/field-work.ts:971`, **not** `registry/infrastructure.ts` (F-3) | reachable |
| `setDrainageOutlet` | reachable via `manage_water_ops` (`water-operations.ts:152`) | guarded |
| Failed well / pump blocking | `infrastructureBlocksField` gates field work | guarded |
| Power / generator availability | `power-system.ts` present and consulted | guarded |

## Verdict

**HELD** functionally. `install_tile` citation drift is recorded in F-3; the tool is reachable.
