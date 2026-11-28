# Stage 10: Interaction with the crop and enterprise served

Entity: `forage_cutter` (Forage cutter/mower). This stage is classified from current source only; no dispatcher probe was run in this re-audit.

## Gate verdicts

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | source-only | source-verified |
| Effective | Partial | source-verified |
| Observable/recoverable | Partial | source-verified |
| Settled/durable | Pass | source-verified |
| Repeatable/economical | Not re-probed | runtime-probed (none) |

## Evidence matrix

| Claim | Source symbol | Evidence class | Verdict |
|---|---|---|---|
| Exposed: exactly one catalog row and operation set | `src/farmbench/catalog/data/equipment.json; catalog/equipment.ts#EQUIPMENT_OPERATIONS; tools/registry/machinery.ts#machineryToolEntries` | source-verified | Pass |
| All cited source symbols exist and are live or explicitly annotated | `grep of current src/farmbench/**/*.ts` | source-verified | Pass |

## Complete trace

- `terminateIntercrop` (engine/intercropping.ts) books cover-termination state for biomass N/residue; `applyCropWorkOrderCompletion` books early-cut timing and rain-on-windrow haircuts.
- `baleForage` gates intake by `storageCapacityAvailable` (forage.ts:736-760); no pre-lift storage gate exists (FORAGE-01).
- `CROP_SCOPE_MISMATCH` (machine-capability.ts:392-430) enforces [alfalfa, cover_mix] at activation.

## Findings touching this stage

- FORAGE-01 [Medium] — Full storage blocks bale intake, not the mow/rake order (see `findings-and-fixes.md`).
- FORAGE-02 [Low] — Mower calibration consequence applies to `mow_forage` but not `rake_forage` (see `findings-and-fixes.md`).
