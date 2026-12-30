# 1. Identity and prerequisite

## Scope

An outlet action must bind to a real tile system on an existing field; a caller-supplied field id that does not exist, or a caller-supplied coefficient, must not be accepted.

## Gate

**Pass (source-verified).** Runtime path not re-probed; audit configuration seed `scenario-farm-year`, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365 days.

## End-to-end trace

| Trace element | Current source | Evidence class |
|---|---|---|
| Public tool | `manage_water_ops` (`src/farmbench/tools/registry/water-operations.ts:88`), one tool entry covering `action: outlet\|block\|unblock\|status` (`WATER_OPS_ACTIONS`, `:31-40`) | source-verified |
| Schema | `waterOpsInputSchema` adds `action`/`verb` enum and the shared field args; no `drainageCoefficient`, `outletBlocked` or `mode`-free pass-through exists (`:46-54`) | source-verified |
| Handler | `outlet` case validates `mode` is exactly `free` or `controlled` before calling the engine (`:287-294`); `block`/`unblock` map to a boolean (`:302-306`) | source-verified |
| Prerequisite gate | `setDrainageOutlet` rejects `UNKNOWN_FIELD` and, when `field.drainage === undefined`, returns `NOT_FOUND` with `reason: 'tile drainage must be installed before setting an outlet'` and `enablingTool: 'install_tile'` (`src/farmbench/engine/water-operations.ts:748-772`) | source-verified |
| Block prerequisite | `setDrainageBlocked` repeats the same `UNKNOWN_FIELD` / `NOT_FOUND` + `enablingTool: 'install_tile'` gate (`:788-807`) | source-verified |
| Tile creation | `install_tile` is the only creator of a `field.drainage` record; it validates design bounds (`TILE_DESIGN_BOUNDS` spacing 5–60 m, depth 0.3–3 m, coefficient 1–50 mm/day, `src/farmbench/engine/tile-drainage.ts:110-118`) and calls `installTile` (`src/farmbench/tools/registry/field-work.ts:1422-1580`) | source-verified |
| Mutation | Outlet action writes `outletControl` + `outletSetDay` only on the target field record (`water-operations.ts:768-783`); it never writes a coefficient | source-verified |
| Night caller | None needed for the identity gate; the outlet state is read by the Night drainage seam (`src/farmbench/engine/automation.ts:363`, `tile-drainage.ts:905`) | source-verified |
| Observation | `get_drainage_status` returns `tileInstalled: false` and `enablingTool: 'install_tile'` for an untidied field (`src/farmbench/tools/registry/infrastructure.ts:1085-1094`) | source-verified |
| Ledger effect | None on rejection; `costCents: 0` on success (`water-operations.ts:783`) | source-verified |
| Invariants | `assertFieldDrainage` validates acres, fractions, blowout year (`tile-drainage.ts:517-549`); construction is refused, not repaired, on any failure | source-verified |

## Evidence matrix

| Gate item | Required | Observed | Class |
|---|---|---|---|
| Rejects unknown field id | `UNKNOWN_FIELD` | `water-operations.ts:753` | source-verified |
| Rejects outlet before tile exists | `NOT_FOUND` + `install_tile` | `water-operations.ts:755-767` | source-verified |
| Rejects caller-supplied coefficient on the outlet path | No schema parameter | `water-operations.ts:46-54` (only `fieldId`/`mode`) | source-verified |
| Binds to a unique field record | Writes only the matching field id | `water-operations.ts:769-781` | source-verified |
| Tile is the only prerequisite path | `install_tile` is the sole writer of `drainage` | `registry/field-work.ts:1422` | source-verified |

## Verdict for this stage

**Pass** at source level: an outlet cannot be set or blocked without a persisted tile system, the field id is validated, and no coefficient is negotiable through the outlet tool. Runtime not re-probed.
