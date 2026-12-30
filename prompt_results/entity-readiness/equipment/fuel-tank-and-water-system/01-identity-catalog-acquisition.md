# 1. Identity, catalog and acquisition.

## Scope

`fuel_tank` is 2000 L at condition 80 with 300000c resale; `water_system` is one farmstead unit at condition 70 with 500000c resale. Verify `STRUCTURES` and `StructureState` resolve both as distinct persisted assets, that acquisition or build debits cash and owner hours once, and that they are not aliases.

## Evidence matrix

| Claim | Source | Evidence class | Result |
|---|---|---|---|
| Opening `fuel_tank` is 2000 L, condition 80, 300000c resale | `src/farmbench/engine/scenario.ts#STRUCTURES` (line 111), seeded through `applyStructureConditionWrite` at `scenario.ts:779` | source-verified + in-process source evaluation | Passes. Stamped `fullResaleValueCents = 375000` |
| Opening `water_system` is 1 farmstead, condition 70, 500000c resale | same | source-verified + in-process source evaluation | Passes. Stamped `fullResaleValueCents = 714286` |
| Two distinct persisted assets, not aliases | `src/farmbench/engine/state/storage-state.ts#StructureState` (`id`, `capacity`, `capacityUnit`, `condition`, `resaleValueCents`) | source-verified | Passes. Distinct ids `fuel_tank` / `water_system`, distinct units `L` / `farmstead` |
| Structural invariant on the record | `src/farmbench/engine/state/invariants.ts#assertStructures` | source-verified | Passes (unique id, non-negative capacity, condition 0..100, non-negative resale) |
| Build path for these two | `src/farmbench/tools/registry/structures.ts#build_structure` accepts only `barn`, `machine_shed`, `grain_bin_hopper`, `flower_cooler` | source-verified | **No build/acquisition path for either utility.** They are opening assets only; `STRUCTURE_BUILD_SPECS` has no entry |
| Duplicate guard | `build_structure` (closed `structureKind` enum) and `assertStructures` unique-id check | source-verified | Passes: an agent cannot mint a second `fuel_tank`/`water_system` through the public build tool |
| Sale/rebuild cycle | `sell_structure` removes the entry from `state.structures`; no build path can recreate it | source-verified | Selling a utility is permanent for the run — a real irreversible consequence worth disclosing |
| Observation of both utilities | `get_structure_status` (`src/farmbench/tools/registry/infrastructure.ts:503`) reads `state.structures`; `buildObservation` does not publish a water-status block | source-verified | Partial: tank identity is discoverable through `get_structure_status`, not through `observation` (FTW-11) |

## End-to-end trace

- **Exposed**: both are persisted `StructureState` records from `buildStartingState`; no separate registry entry exists for acquiring them. `get_structure_status` (`operations`, phase `*`) and `sell_structure` (`machinery`, `M/A/E`) are the only public tools that read/dispose them.
- **Reachable**: the structures are present in every standard opening; no availability predicate hides them.
- **Executed**: opening seed applies `applyStructureConditionWrite`, stamping the full-condition basis; there is no acquisition mutation to exercise.
- **Effective**: `fuel_tank` capacity/condition feed `applyYardTankLeak`, but **not** `YARD_TANK_CAPACITY_L` gating (FTW-01); `water_system` condition feeds `waterSystemStatus` only at the `<=0` edge (FTW-02).
- **Observable**: `get_structure_status` returns id, name, condition, capacity, resale, stormDamagePct, floodProtected, cause and enablingTool. It does not publish a net sale quote (FTW-04).
- **Settled**: the opening records carry resale/NAV in `scoreFarmRun` (`structureNavBasisCents` + `structureConditionCents`). No cash moves at opening.
- **Repeatable**: no second acquisition path exists means a disposed utility cannot be restored, only repaired before sale.

## Findings

- FTW-01 (Critical): yard capacity is the constant, not the persisted structure; see [findings-and-fixes.md](findings-and-fixes.md).
- FTW-13 (Low): `water_system.capacity = 1 farmstead` is cosmetic.

## Status

- Evidence class: `source-verified` + in-process source evaluation
- Runtime probe: not performed
- Outcome: **partially functional** — distinct identity and opening values pass; no acquisition path; tank identity does not gate delivery.
